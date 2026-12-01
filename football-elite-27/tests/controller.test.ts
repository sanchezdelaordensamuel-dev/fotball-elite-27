// Pruebas de ControllerManager con mandos simulados (DualSense / DualShock 4).
// Nota: esto valida la lógica de lectura con la Gamepad API; no sustituye la prueba con un mando físico.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ControllerManager, detectPad } from '../client/src/game/ControllerManager';
import { PadAction, defaultSettings } from '../client/src/game/SaveManager';

function fakePad(id: string, mapping = 'standard') {
  return {
    id,
    index: 0,
    connected: true,
    mapping,
    axes: [0, 0, 0, 0] as number[],
    buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })),
    vibrationActuator: { calls: 0, playEffect(_t: string, _p: object) { this.calls++; return Promise.resolve(); } },
  };
}

const DUALSENSE = 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)';
const DS4 = 'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)';

describe('Mando PlayStation (Gamepad API simulada)', () => {
  it('detecta DualSense, DualShock 4 y mandos genéricos', () => {
    assert.equal(detectPad(DUALSENSE), 'dualsense');
    assert.equal(detectPad(DS4), 'dualshock4');
    assert.equal(detectPad('054c-05c4-Wireless Controller'), 'dualshock4');
    assert.equal(detectPad('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), 'generic');
    const pad = fakePad(DUALSENSE);
    const cm = new ControllerManager(() => defaultSettings(), () => [pad]);
    const info = cm.refreshInfo();
    assert.equal(info.connected, true);
    assert.equal(info.label, 'DualSense (PS5)');
    assert.equal(info.vibration, true);
  });

  it('todos los botones producen acciones (pulsar y soltar)', () => {
    const s = defaultSettings();
    const pad = fakePad(DS4);
    const cm = new ControllerManager(() => s, () => [pad]);
    const actions = Object.keys(s.padMap) as PadAction[];
    for (const a of actions) {
      const idx = s.padMap[a];
      pad.buttons[idx] = { pressed: true, value: 1 };
      const d = cm.poll(1 / 60);
      assert.ok(d.events.some((e) => e.b === a && e.e === 'd'), `pulsar ${a}`);
      assert.ok(d.held.has(a));
      pad.buttons[idx] = { pressed: false, value: 0 };
      const u = cm.poll(1 / 60);
      assert.ok(u.events.some((e) => e.b === a && e.e === 'u'), `soltar ${a}`);
    }
  });

  it('la potencia de pase/disparo depende del tiempo pulsado', () => {
    const pad = fakePad(DUALSENSE);
    const cm = new ControllerManager(() => defaultSettings(), () => [pad]);
    pad.buttons[1] = { pressed: true, value: 1 }; // círculo = disparo
    cm.poll(1 / 60);
    for (let i = 0; i < 30; i++) cm.poll(1 / 60); // ~0,5 s
    assert.ok(cm.charge('circle') > 0.4 && cm.charge('circle') < 0.6);
    pad.buttons[1] = { pressed: false, value: 0 };
    const ev = cm.poll(1 / 60).events.find((e) => e.b === 'circle' && e.e === 'u');
    assert.ok(ev && ev.p! > 0.4 && ev.p! < 0.6, `potencia ${ev?.p}`);
    // toque rápido = potencia mínima
    pad.buttons[0] = { pressed: true, value: 1 };
    cm.poll(1 / 60);
    pad.buttons[0] = { pressed: false, value: 0 };
    const tap = cm.poll(1 / 60).events.find((e) => e.b === 'cross' && e.e === 'u');
    assert.ok(tap && tap.p! <= 0.1);
  });

  it('sticks con zona muerta, calibración y gatillos analógicos', () => {
    const s = defaultSettings();
    const pad = fakePad(DUALSENSE);
    const cm = new ControllerManager(() => s, () => [pad]);
    pad.axes = [0.08, -0.05, 0, 0];
    let r = cm.poll(1 / 60);
    assert.equal(r.lx, 0);
    assert.equal(r.ly, 0);
    pad.axes = [1, 0, 0, 0];
    r = cm.poll(1 / 60);
    assert.ok(r.lx > 0.99);
    // deriva corregida por calibración
    s.stickOffsets = [0.2, 0, 0, 0];
    pad.axes = [0.2, 0, 0, 0];
    r = cm.poll(1 / 60);
    assert.equal(r.lx, 0);
    // R2 analógico por encima del umbral = sprint
    pad.buttons[7] = { pressed: false, value: 0.6 };
    r = cm.poll(1 / 60);
    assert.ok(r.held.has('r2'));
    pad.buttons[7] = { pressed: false, value: 0.1 };
    r = cm.poll(1 / 60);
    assert.ok(!r.held.has('r2'));
  });

  it('filigranas: toque, dos toques, pisada, bicicleta y ruleta con el stick derecho', () => {
    const pad = fakePad(DUALSENSE);
    const cm = new ControllerManager(() => defaultSettings(), () => [pad]);
    const rsEvents = () => cm.poll(1 / 60).events.filter((x) => x.b === 'rs');
    const flick = (x: number, y: number) => {
      pad.axes = [0, 0, x, y];
      const a = rsEvents();
      pad.axes = [0, 0, 0, 0];
      return [...a, ...rsEvents()];
    };
    // toque simple: se reconoce al soltar
    let ev = flick(0.95, 0);
    assert.equal(ev.length, 1);
    assert.equal(ev[0].k, 'flick');
    assert.ok(ev[0].x! > 0.9 && ev[0].x2 === undefined);
    // segundo toque rápido: lleva la dirección del anterior (elástica / sombrero)
    ev = flick(-0.95, 0);
    assert.equal(ev[0].k, 'flick');
    assert.ok(ev[0].x2! > 0.9, 'incluye el toque anterior');
    for (let i = 0; i < 40; i++) cm.poll(1 / 60);
    // mantener a un lado = pisada
    pad.axes = [0, 0, 0, 0.95];
    const held: string[] = [];
    for (let i = 0; i < 30; i++) held.push(...rsEvents().map((e) => e.k!));
    pad.axes = [0, 0, 0, 0];
    held.push(...rsEvents().map((e) => e.k!));
    assert.deepEqual(held, ['roll']);
    // giros: media vuelta = bicicleta, vuelta completa = ruleta
    const rotate = (turns: number) => {
      const out: string[] = [];
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const a = Math.PI / 2 + (i / steps) * turns * Math.PI * 2;
        pad.axes = [0, 0, Math.cos(a), Math.sin(a)];
        out.push(...rsEvents().map((e) => e.k!));
      }
      pad.axes = [0, 0, 0, 0];
      out.push(...rsEvents().map((e) => e.k!));
      return out;
    };
    assert.deepEqual(rotate(0.5), ['stepover']);
    assert.deepEqual(rotate(0.95), ['roulette']);
  });

  it('reasignación de botones y perfil no estándar (p. ej. Firefox)', async () => {
    const s = defaultSettings();
    const pad = fakePad(DUALSENSE);
    const cm = new ControllerManager(() => s, () => [pad]);
    const p = cm.captureNext('pad');
    cm.poll(1 / 60);
    pad.buttons[11] = { pressed: true, value: 1 };
    cm.poll(1 / 60);
    assert.equal(await p, 11);
    s.padMap = { ...s.padMap, square: 11 };
    pad.buttons[11] = { pressed: false, value: 0 };
    cm.poll(1 / 60);
    pad.buttons[11] = { pressed: true, value: 1 };
    assert.ok(cm.poll(1 / 60).held.has('square'));
    // perfil PlayStation sin mapeo estándar: cuadrado = 0, equis = 1
    const raw = fakePad(DUALSENSE, '');
    const s2 = defaultSettings();
    const cm2 = new ControllerManager(() => s2, () => [raw]);
    raw.buttons[1] = { pressed: true, value: 1 };
    assert.ok(cm2.poll(1 / 60).held.has('cross'));
  });

  it('vibración cuando el navegador la soporta (y se puede desactivar)', () => {
    const s = defaultSettings();
    const pad = fakePad(DUALSENSE);
    const cm = new ControllerManager(() => s, () => [pad]);
    cm.rumble(0.5, 0.5, 100);
    assert.equal(pad.vibrationActuator.calls, 1);
    s.vibration = false;
    cm.rumble(0.5, 0.5, 100);
    assert.equal(pad.vibrationActuator.calls, 1);
  });
});
