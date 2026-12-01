// Configuración: controles (reasignación), calibración, juego, gráficos, sonido y red.
import { useEffect, useRef, useState } from 'react';
import type { AssistLevel } from '../../../shared/constants';
import { audio } from '../game/AudioManager';
import { DEFAULT_KEYS, DEFAULT_PAD, KEY_EXTRA, KeyAction, PAD_ACTIONS, PadAction, SaveManager, Settings } from '../game/SaveManager';
import { controller, net, setState, toast, useApp } from './store';

function useSettings(): [Settings, (p: Partial<Settings>) => void] {
  const [s, set] = useState(SaveManager.get());
  useEffect(() => SaveManager.subscribe(set), []);
  return [s, (p) => SaveManager.update(p)];
}

type Tab = 'controles' | 'calibracion' | 'juego' | 'graficos' | 'audio' | 'red';

export function SettingsScreen() {
  const back = useApp((x) => x.back);
  const [tab, setTab] = useState<Tab>('controles');
  useEffect(() => {
    const b = () => setState({ screen: back });
    window.addEventListener('fe27-back', b);
    return () => window.removeEventListener('fe27-back', b);
  }, [back]);
  const tabs: [Tab, string][] = [
    ['controles', 'Controles'],
    ['calibracion', 'Calibración'],
    ['juego', 'Juego'],
    ['graficos', 'Gráficos'],
    ['audio', 'Sonido'],
    ['red', 'Red'],
  ];
  return (
    <main className="settings">
      <header className="settings-head">
        <h2>Configuración</h2>
        <button className="btn ghost" onClick={() => setState({ screen: back })}>
          Volver
        </button>
      </header>
      <div className="tabs">
        {tabs.map(([id, l]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            {l}
          </button>
        ))}
      </div>
      <section className="panel">
        {tab === 'controles' && <Controls />}
        {tab === 'calibracion' && <Calibration />}
        {tab === 'juego' && <Game />}
        {tab === 'graficos' && <Graphics />}
        {tab === 'audio' && <Audio />}
        {tab === 'red' && <Net />}
      </section>
    </main>
  );
}

function Controls() {
  const [s, set] = useSettings();
  const pad = useApp((x) => x.pad);
  const [waiting, setWaiting] = useState<string | null>(null);
  const remapPad = async (a: PadAction) => {
    setWaiting('pad:' + a);
    const idx = (await controller.captureNext('pad')) as number;
    setWaiting(null);
    set({ padMap: { ...SaveManager.get().padMap, [a]: idx } });
    toast(`Asignado al botón ${idx}`);
  };
  const remapKey = async (a: KeyAction) => {
    setWaiting('key:' + a);
    const code = (await controller.captureNext('key')) as string;
    setWaiting(null);
    set({ keyMap: { ...SaveManager.get().keyMap, [a]: code } });
  };
  useEffect(() => () => controller.cancelCapture(), []);
  return (
    <div>
      <div className={`pad-status ${pad.connected ? 'on' : ''}`}>
        {pad.connected ? (
          <>
            <b>🎮 {pad.label}</b> detectado · mapeo {pad.standard ? 'estándar' : 'no estándar (usa reasignación si algún botón no responde)'} · vibración {pad.vibration ? 'disponible' : 'no disponible en este navegador'}
            <div className="muted small">{pad.id}</div>
          </>
        ) : (
          <>Ningún mando detectado. Conecta tu DualShock 4 o DualSense por USB o Bluetooth y pulsa cualquier botón.</>
        )}
      </div>
      <h3>Mando PlayStation</h3>
      <table className="map">
        <tbody>
          {PAD_ACTIONS.map((a) => (
            <tr key={a.id}>
              <td className="ps">{a.ps}</td>
              <td>{a.label}</td>
              <td>Botón {s.padMap[a.id]}</td>
              <td>
                <button className="btn small" onClick={() => remapPad(a.id)} disabled={!pad.connected}>
                  {waiting === 'pad:' + a.id ? 'Pulsa un botón…' : 'Cambiar'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">Stick izquierdo: movimiento · Stick derecho: filigranas (con balón) / cambio dirigido (sin balón).</p>
      <h3>Combinaciones (como en FIFA)</h3>
      <table className="map">
        <tbody>
          {[
            ['R1 + ◯', 'Tiro de calidad (con rosca)'],
            ['L1 + ◯', 'Vaselina'],
            ['L1 + R1 + ◯', 'Tiro potente'],
            ['R1 + ✕', 'Pase raso tenso'],
            ['R1 + ▢', 'Pase largo o centro tenso'],
            ['L1 + ▢', 'Centro temprano (desde lejos)'],
            ['L1 + △', 'Pase al hueco bombeado (con R1: tenso)'],
            ['◯ y luego ✕', 'Amago de tiro'],
            ['▢ y luego ✕', 'Amago de pase'],
            ['◯ / ✕ antes de recibir', 'Primer toque, volea o cabezazo'],
          ].map(([c, d]) => (
            <tr key={c}>
              <td className="ps">{c}</td>
              <td>{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Filigranas (stick derecho con balón)</h3>
      <table className="map">
        <tbody>
          {[
            ['Toque hacia delante', 'Toque largo'],
            ['Toque a un lado', 'Regate lateral'],
            ['Toque hacia atrás', 'Arrastre (cambio de dirección)'],
            ['Un lado y el contrario rápido', 'Elástica'],
            ['Atrás y adelante rápido', 'Sombrero'],
            ['Media vuelta al stick', 'Bicicleta (desequilibra al defensa)'],
            ['Vuelta completa al stick', 'Ruleta (muy difícil de robar)'],
            ['Mantener a un lado', 'Pisada lateral'],
          ].map(([c, d]) => (
            <tr key={c}>
              <td className="ps" style={{ fontFamily: 'var(--font)', width: 220 }}>
                {c}
              </td>
              <td>{d}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">Con teclado: flechas = toques; mantener una flecha = pisada. Las filigranas que salen mejor dependen del regate del jugador.</p>
      <h3>Teclado y ratón</h3>
      <table className="map">
        <tbody>
          {[...PAD_ACTIONS.map((a) => ({ id: a.id as KeyAction, label: a.label })), ...KEY_EXTRA].map((a) => (
            <tr key={a.id}>
              <td>{a.label}</td>
              <td>
                <kbd>{s.keyMap[a.id].replace('Key', '').replace('Digit', '')}</kbd>
              </td>
              <td>
                <button className="btn small" onClick={() => remapKey(a.id)}>
                  {waiting === 'key:' + a.id ? 'Pulsa una tecla…' : 'Cambiar'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">Ratón: clic izquierdo = pase corto, clic derecho = disparo (sobre el campo). Distribución clásica de FIFA: ◯ dispara, ▢ centra.</p>
      <div className="row">
        <button className="btn" onClick={() => set({ padMap: { ...DEFAULT_PAD } })}>
          Restablecer mando
        </button>
        <button className="btn" onClick={() => set({ keyMap: { ...DEFAULT_KEYS } })}>
          Restablecer teclado
        </button>
      </div>
    </div>
  );
}

function Calibration() {
  const [s, set] = useSettings();
  const ref = useRef<HTMLCanvasElement>(null);
  const [btns, setBtns] = useState<number[]>([]);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const c = ref.current;
      const g = c?.getContext('2d');
      if (!c || !g) return;
      const raw = controller.raw();
      g.clearRect(0, 0, c.width, c.height);
      const stick = (cx: number, x: number, y: number, label: string) => {
        g.strokeStyle = '#2a3550';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(cx, 80, 60, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = '#ffb02055';
        g.beginPath();
        g.arc(cx, 80, 60 * SaveManager.get().deadzone, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = '#00e58f';
        g.beginPath();
        g.arc(cx + x * 60, 80 + y * 60, 7, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#9aa6c4';
        g.font = '12px sans-serif';
        g.textAlign = 'center';
        g.fillText(`${label}  x:${x.toFixed(2)} y:${y.toFixed(2)}`, cx, 158);
      };
      const ax = raw?.axes ?? [0, 0, 0, 0];
      stick(90, ax[0] ?? 0, ax[1] ?? 0, 'Stick izq.');
      stick(260, ax[2] ?? 0, ax[3] ?? 0, 'Stick der.');
      const b = raw?.buttons ?? [];
      g.fillStyle = '#9aa6c4';
      g.fillText('L2', 380, 20);
      g.fillText('R2', 420, 20);
      g.fillStyle = '#1a2236';
      g.fillRect(370, 28, 20, 110);
      g.fillRect(410, 28, 20, 110);
      g.fillStyle = '#00e58f';
      g.fillRect(370, 138 - (b[6] ?? 0) * 110, 20, (b[6] ?? 0) * 110);
      g.fillRect(410, 138 - (b[7] ?? 0) * 110, 20, (b[7] ?? 0) * 110);
      setBtns((prev) => (prev.join() === b.map((v) => (v > 0.5 ? 1 : 0)).join() ? prev : b.map((v) => (v > 0.5 ? 1 : 0))));
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  const calibrate = async () => {
    const samples: number[][] = [];
    toast('Suelta los sticks… calibrando');
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 25));
      const raw = controller.raw();
      if (raw) samples.push(raw.axes.slice(0, 4));
    }
    if (!samples.length) {
      toast('No hay ningún mando conectado', 'error');
      return;
    }
    const avg = [0, 1, 2, 3].map((k) => samples.reduce((a, s2) => a + (s2[k] ?? 0), 0) / samples.length);
    set({ stickOffsets: avg.map((v) => (Math.abs(v) < 0.25 ? Math.round(v * 1000) / 1000 : 0)) as [number, number, number, number] });
    toast('Calibración guardada');
  };
  return (
    <div>
      <canvas ref={ref} width={460} height={170} className="calib" />
      <div className="btn-lights">
        {btns.map((v, i) => (
          <span key={i} className={v ? 'on' : ''}>
            {i}
          </span>
        ))}
        {!btns.length && <span className="muted">Conecta un mando para ver sus botones</span>}
      </div>
      <label className="field">
        <span>Zona muerta de los sticks: {s.deadzone.toFixed(2)}</span>
        <input type="range" min={0.04} max={0.35} step={0.01} value={s.deadzone} onChange={(e) => set({ deadzone: Number(e.target.value) })} />
      </label>
      <label className="field">
        <span>Umbral de gatillos L2/R2: {s.triggerThreshold.toFixed(2)}</span>
        <input type="range" min={0.05} max={0.8} step={0.05} value={s.triggerThreshold} onChange={(e) => set({ triggerThreshold: Number(e.target.value) })} />
      </label>
      <p className="muted small">Desviación guardada: {s.stickOffsets.map((v) => v.toFixed(3)).join(' / ')}</p>
      <div className="row">
        <button className="btn primary" onClick={calibrate}>
          Calibrar centro de los sticks
        </button>
        <button className="btn" onClick={() => set({ stickOffsets: [0, 0, 0, 0] })}>
          Quitar calibración
        </button>
        <label className="check">
          <input type="checkbox" checked={s.vibration} onChange={(e) => set({ vibration: e.target.checked })} /> Vibración
        </label>
        <button className="btn" onClick={() => controller.rumble(0.8, 0.8, 400)}>
          Probar vibración
        </button>
      </div>
    </div>
  );
}

function Game() {
  const [s, set] = useSettings();
  const upd = (p: Partial<Settings>) => {
    set(p);
    const n = SaveManager.get();
    net.send({ t: 'prefs', pass: n.pass, shot: n.shot, autoSwitch: n.autoSwitch });
  };
  const sel = (v: AssistLevel, f: (v: AssistLevel) => void) => (
    <select value={v} onChange={(e) => f(e.target.value as AssistLevel)}>
      <option value="asistido">Asistido</option>
      <option value="semi">Semiasistido</option>
      <option value="manual">Manual</option>
    </select>
  );
  return (
    <div className="grid2">
      <label className="field">
        <span>Nombre</span>
        <input maxLength={18} value={s.name} onChange={(e) => set({ name: e.target.value })} />
      </label>
      <label className="field">
        <span>Asistencia en pases</span>
        {sel(s.pass, (v) => upd({ pass: v }))}
      </label>
      <label className="field">
        <span>Asistencia en disparos</span>
        {sel(s.shot, (v) => upd({ shot: v }))}
      </label>
      <label className="field">
        <span>Cambio de jugador automático</span>
        <select value={s.autoSwitch ? '1' : '0'} onChange={(e) => upd({ autoSwitch: e.target.value === '1' })}>
          <option value="1">Asistido (automático)</option>
          <option value="0">Manual (solo L1 / stick derecho)</option>
        </select>
      </label>
      <label className="field">
        <span>Cámara</span>
        <select value={s.camera} onChange={(e) => set({ camera: e.target.value as Settings['camera'] })}>
          <option value="tv">Televisión</option>
          <option value="dinamica">Dinámica (cercana)</option>
          <option value="lejana">Lejana</option>
        </select>
      </label>
    </div>
  );
}

function Graphics() {
  const [s, set] = useSettings();
  return (
    <div className="grid2">
      <label className="field">
        <span>Calidad (sombras, iluminación HDR, antialiasing, público)</span>
        <select value={s.quality} onChange={(e) => set({ quality: Number(e.target.value) as 0 | 1 | 2 })}>
          <option value={2}>Alta</option>
          <option value={1}>Media</option>
          <option value={0}>Baja (sin sombras ni efectos, para ordenadores modestos)</option>
        </select>
      </label>
      <label className="field">
        <span>Resolución de render</span>
        <select value={s.resScale} onChange={(e) => set({ resScale: Number(e.target.value) })}>
          <option value={1}>100 %</option>
          <option value={0.8}>80 %</option>
          <option value={0.6}>60 %</option>
        </select>
      </label>
      <label className="check">
        <input type="checkbox" checked={s.showFps} onChange={(e) => set({ showFps: e.target.checked })} /> Mostrar FPS
      </label>
      <p className="muted small">Los cambios de calidad se aplican en el siguiente partido.</p>
    </div>
  );
}

function Audio() {
  const [s, set] = useSettings();
  return (
    <div>
      <label className="field">
        <span>Volumen: {Math.round(s.volume * 100)} %</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={s.volume}
          onChange={(e) => {
            set({ volume: Number(e.target.value) });
            audio.setVolume(Number(e.target.value));
          }}
        />
      </label>
      <div className="row">
        <button
          className="btn"
          onClick={() => {
            audio.unlock();
            audio.whistle(1);
          }}
        >
          Probar silbato
        </button>
        <button
          className="btn"
          onClick={() => {
            audio.unlock();
            audio.roar(0.7);
          }}
        >
          Probar público
        </button>
      </div>
    </div>
  );
}

function Net() {
  const [s, set] = useSettings();
  const [v, setV] = useState(s.serverUrl);
  return (
    <div>
      <p className="muted">
        Servidor actual: <code>{net.url}</code> · Latencia {Math.round(net.rtt)} ms
      </p>
      <label className="field">
        <span>Servidor personalizado (solo si el juego y el servidor están en sitios distintos)</span>
        <input placeholder="https://mi-servidor.onrender.com" value={v} onChange={(e) => setV(e.target.value)} />
      </label>
      <div className="row">
        <button
          className="btn primary"
          onClick={() => {
            set({ serverUrl: v.trim() });
            location.reload();
          }}
        >
          Guardar y recargar
        </button>
        <button
          className="btn"
          onClick={() => {
            set({ serverUrl: '' });
            location.reload();
          }}
        >
          Usar el servidor por defecto
        </button>
      </div>
    </div>
  );
}
