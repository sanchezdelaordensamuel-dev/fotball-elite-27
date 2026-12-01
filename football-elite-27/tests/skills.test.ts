// Combinaciones tipo FIFA y filigranas, probadas sobre la simulación del servidor.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Anim, IN_L1, IN_PRESS } from '../shared/constants';
import { Match } from '../server/MatchManager';

/** Partido con dos humanos; el 9 del equipo 0 tiene el balón en campo rival y sin rivales cerca. */
function setup(seed = 3) {
  const m = new Match({ home: 'rma', away: 'fcb', homeKit: 'home', awayKit: 'home', difficulty: 'normal', duration: 6, stadium: 'elite', humanNames: ['A', 'B'], seed });
  m.phase = 'play';
  m.restart = null;
  const dir = m.attackDir(0);
  for (const o of m.teamPlayers(1)) {
    o.x = -dir * 30;
    o.z = (o.slot - 5) * 4;
  }
  m.gk(1).x = dir * 51;
  const p = m.players[9];
  p.x = dir * 20;
  p.z = 0;
  p.rot = dir > 0 ? 0 : Math.PI;
  m.ball.owner = -1;
  m.ball.x = p.x;
  m.ball.z = p.z;
  m.gainPossession(p, false);
  m.humans[0].ctrl = 9;
  return { m, p, dir };
}
function press(m: Match, btn: string, flags: number, dx: number, dz: number, power = 0.5) {
  m.humans[0].cur = [0, 0, flags];
  m.controller.onAction(0, btn, 'd', 0, dx, dz);
  m.controller.onAction(0, btn, 'u', power, dx, dz);
}
const speed = (m: Match) => Math.hypot(m.ball.vx, m.ball.vy, m.ball.vz);
const evs = (m: Match) => m.buildSnapshot().ev ?? [];

describe('Combinaciones de botones', () => {
  it('◯ dispara; R1 + ◯ es un tiro de calidad con rosca', () => {
    let { m, dir } = setup();
    press(m, 'circle', 0, dir, 0);
    assert.equal(m.ball.kickKind, 'shot');
    ({ m, dir } = setup());
    press(m, 'circle', IN_PRESS, dir, 0);
    assert.equal(m.ball.kickKind, 'shot');
    assert.ok(Math.abs(m.ball.wy) > 5, 'efecto de rosca');
  });
  it('L1 + R1 + ◯ (tiro potente) sale más rápido que un tiro normal', () => {
    let { m, dir } = setup();
    press(m, 'circle', 0, dir, 0, 0.7);
    const normal = speed(m);
    ({ m, dir } = setup());
    press(m, 'circle', IN_L1 | IN_PRESS, dir, 0, 0.7);
    assert.equal(m.ball.kickKind, 'shot');
    assert.ok(speed(m) > normal + 2, `${speed(m).toFixed(1)} > ${normal.toFixed(1)}`);
  });
  it('L1 + ◯ es una vaselina (balón alto)', () => {
    const { m, dir } = setup();
    press(m, 'circle', IN_L1, dir, 0);
    assert.equal(m.ball.kickKind, 'shot');
    assert.ok(m.ball.vy > 6, `vy ${m.ball.vy.toFixed(1)}`);
    assert.ok(evs(m).some((e) => e.k === 'skill' && e.name === 'Vaselina'));
  });
  it('R1 + ✕ es un pase raso más tenso que el normal', () => {
    let { m, dir } = setup();
    const mate = m.players[10];
    mate.x = m.players[9].x - dir * 2;
    mate.z = 15;
    press(m, 'cross', 0, 0, 1);
    const normal = speed(m);
    assert.equal(m.ball.kickKind, 'pass');
    ({ m, dir } = setup());
    m.players[10].x = m.players[9].x - dir * 2;
    m.players[10].z = 15;
    press(m, 'cross', IN_PRESS, 0, 1);
    assert.equal(m.ball.kickKind, 'pass');
    assert.ok(m.ball.vy === 0 && speed(m) > normal + 2, `${speed(m).toFixed(1)} > ${normal.toFixed(1)}`);
  });
  it('▢ = pase largo bombeado; R1 + ▢ más bajo; L1 + △ = pase al hueco bombeado', () => {
    let { m, dir } = setup();
    press(m, 'square', 0, -dir, 0.3, 0.7);
    const highVy = m.ball.vy;
    assert.ok(highVy > 4);
    ({ m, dir } = setup());
    press(m, 'square', IN_PRESS, -dir, 0.3, 0.7);
    assert.ok(m.ball.vy < highVy, 'el tenso va más bajo');
    ({ m, dir } = setup());
    press(m, 'triangle', IN_L1, dir, 0);
    assert.equal(m.ball.kickKind, 'through');
    assert.ok(m.ball.vy > 3, 'bombeado');
  });
  it('amago de tiro (◯ y luego ✕): no dispara, recorta y conserva el balón', () => {
    const { m, p } = setup();
    m.humans[0].cur = [0, 1, 0];
    m.controller.onAction(0, 'circle', 'd', 0, 0, 1);
    m.controller.onAction(0, 'cross', 'd', 0, 0, 1);
    m.controller.onAction(0, 'circle', 'u', 0.6, 0, 1);
    m.controller.onAction(0, 'cross', 'u', 0.2, 0, 1);
    assert.equal(m.ball.owner, p.i);
    assert.ok(evs(m).some((e) => e.k === 'skill' && e.name === 'Amago de tiro'));
  });
});

describe('Filigranas', () => {
  const rs = (m: Match, k: string, dx: number, dz: number, extra: Record<string, number> = {}) =>
    m.controller.onAction(0, 'rs', 'd', 0, dx, dz, { k, ...extra });

  it('ruleta: conserva el balón, gira y es muy difícil de robar', () => {
    let robbed = 0;
    for (let k = 0; k < 20; k++) {
      const { m, p, dir } = setup(100 + k);
      rs(m, 'roulette', dir, 0);
      assert.equal(p.anim, Anim.Spin);
      assert.equal(m.ball.owner, p.i);
      const d = m.players[13];
      d.x = p.x + dir * 1;
      d.z = p.z;
      d.rot = dir > 0 ? Math.PI : 0;
      d.tackleCd = 0;
      d.lock = 0;
      m.humans[1].ctrl = 13;
      m.ball.x = p.x + dir * 0.4;
      // entrada directa (◯) del rival durante la ruleta
      const before = m.ball.owner;
      m.controller.onAction(1, 'circle', 'd', 0, 0, 0);
      if (before === p.i && m.ball.owner !== p.i) robbed++;
    }
    assert.ok(robbed <= 6, `robos durante la ruleta: ${robbed}/20`);
  });
  it('bicicleta y elástica desequilibran al defensor cercano', () => {
    for (const kind of ['stepover', 'elastico'] as const) {
      const { m, p, dir } = setup();
      const d = m.players[14];
      d.x = p.x + dir * 2.5;
      d.z = p.z + 0.5;
      if (kind === 'stepover') rs(m, 'stepover', 0, 1);
      else rs(m, 'flick', 0, -1, { x2: 0, z2: 1 });
      assert.ok(d.unbalT > 0, `${kind}: defensor desequilibrado`);
      const names = evs(m).filter((e) => e.k === 'skill').map((e) => (e as { name: string }).name);
      assert.ok(names.includes(kind === 'stepover' ? 'Bicicleta' : 'Elástica'), names.join(','));
    }
  });
  it('sombrero: levanta el balón por encima del rival', () => {
    const { m, dir } = setup();
    rs(m, 'flick', dir, 0, { x2: -dir, z2: 0 });
    assert.equal(m.ball.owner, -1);
    assert.ok(m.ball.vy > 4);
    assert.ok(evs(m).some((e) => e.k === 'skill' && e.name === 'Sombrero'));
  });
  it('toque largo, arrastre y pisada', () => {
    let { m, p, dir } = setup();
    rs(m, 'flick', dir, 0);
    assert.equal(m.ball.owner, -1, 'toque largo suelta el balón hacia delante');
    ({ m, p, dir } = setup());
    const rot0 = p.rot;
    rs(m, 'flick', -dir, 0);
    assert.equal(m.ball.owner, p.i);
    assert.ok(Math.abs(Math.cos(p.rot - rot0) + 1) < 0.01, 'arrastre: media vuelta');
    ({ m, p } = setup());
    rs(m, 'roll', 0, 1);
    assert.equal(p.anim, Anim.Roll);
    assert.equal(m.ball.owner, p.i);
  });
});
