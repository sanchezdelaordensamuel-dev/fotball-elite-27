// ControllerManager: DualShock 4 / DualSense (USB o Bluetooth) mediante Gamepad API,
// teclado y ratón como alternativa, reasignación, calibración y vibración.
import { DEFAULT_PAD, KeyAction, PadAction, Settings } from './SaveManager';

export interface ActionEvent {
  b: PadAction | 'rs';
  e: 'd' | 'u';
  p?: number;
  x?: number;
  y?: number;
  /** gesto del stick derecho */
  k?: 'flick' | 'roll' | 'stepover' | 'roulette';
  /** dirección del toque anterior (combinaciones de dos toques: elástica, sombrero) */
  x2?: number;
  y2?: number;
}
export interface InputSample {
  lx: number; // stick izquierdo (pantalla): x derecha, y abajo
  ly: number;
  rx: number;
  ry: number;
  held: Set<PadAction>;
  events: ActionEvent[];
  source: 'gamepad' | 'keyboard';
}
export interface PadInfo {
  connected: boolean;
  label: string;
  kind: 'dualsense' | 'dualshock4' | 'generic' | 'none';
  index: number;
  id: string;
  standard: boolean;
  vibration: boolean;
}

const KICK: PadAction[] = ['cross', 'circle', 'square', 'triangle'];
const ALL: PadAction[] = ['cross', 'circle', 'square', 'triangle', 'l1', 'r1', 'l2', 'r2', 'options', 'up', 'down', 'left', 'right'];
const MAX_CHARGE: Record<string, number> = { cross: 0.9, circle: 1.05, square: 1.0, triangle: 0.9 };

type GamepadLike = {
  id: string;
  index: number;
  connected: boolean;
  mapping: string;
  axes: readonly number[];
  buttons: readonly { pressed: boolean; value: number }[];
  vibrationActuator?: { playEffect?: (t: string, p: object) => Promise<unknown> } | null;
};

export function detectPad(id: string): PadInfo['kind'] {
  const s = id.toLowerCase();
  if (/054c/.test(s) && /(0ce6|0df2)/.test(s)) return 'dualsense';
  if (/dualsense/.test(s)) return 'dualsense';
  if (/054c/.test(s) && /(05c4|09cc|0ba0)/.test(s)) return 'dualshock4';
  if (/dualshock|wireless controller/.test(s)) return 'dualshock4';
  return 'generic';
}

/** Perfil para mandos PlayStation sin mapeo estándar (p. ej. Firefox). */
const PS_RAW: Record<PadAction, number> = { square: 0, cross: 1, circle: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, options: 9, up: -1, down: -1, left: -1, right: -1 };

export class ControllerManager {
  private keys = new Set<string>();
  private mouse = new Set<number>();
  private prevHeld = new Set<PadAction>();
  private holdStart = new Map<PadAction, number>();
  private rs = { active: false, start: 0, sweep: 0, prevAng: 0, first: [0, 0], last: [0, 0], rollSent: false };
  private lastFlick: { t: number; x: number; y: number } | null = null;
  private now = 0;
  private listeners = new Set<(p: PadInfo) => void>();
  private lastInfo: PadInfo = { connected: false, label: 'Teclado y ratón', kind: 'none', index: -1, id: '', standard: true, vibration: false };
  private capture: { kind: 'pad' | 'key'; resolve: (v: number | string) => void; base: boolean[] } | null = null;
  private lastPadActivity = 0;
  enabledKeyboard = true;
  private detach: (() => void) | null = null;

  constructor(
    private getSettings: () => Settings,
    private getPads: () => (GamepadLike | null)[] = () => (typeof navigator !== 'undefined' && navigator.getGamepads ? (navigator.getGamepads() as unknown as GamepadLike[]) : []),
  ) {}

  start(target: Window | null = typeof window !== 'undefined' ? window : null) {
    if (!target || this.detach) return;
    const kd = (e: KeyboardEvent) => {
      if (this.capture?.kind === 'key') {
        e.preventDefault();
        const c = this.capture;
        this.capture = null;
        c.resolve(e.code);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      this.keys.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && this.inMatch) e.preventDefault();
    };
    const ku = (e: KeyboardEvent) => this.keys.delete(e.code);
    const md = (e: MouseEvent) => {
      if (this.inMatch && (e.target as HTMLElement)?.tagName === 'CANVAS') this.mouse.add(e.button);
    };
    const mu = (e: MouseEvent) => this.mouse.delete(e.button);
    const blur = () => {
      this.keys.clear();
      this.mouse.clear();
    };
    const cm = (e: MouseEvent) => {
      if (this.inMatch) e.preventDefault();
    };
    const gc = () => this.refreshInfo();
    target.addEventListener('keydown', kd);
    target.addEventListener('keyup', ku);
    target.addEventListener('mousedown', md);
    target.addEventListener('mouseup', mu);
    target.addEventListener('blur', blur);
    target.addEventListener('contextmenu', cm);
    target.addEventListener('gamepadconnected', gc);
    target.addEventListener('gamepaddisconnected', gc);
    this.detach = () => {
      target.removeEventListener('keydown', kd);
      target.removeEventListener('keyup', ku);
      target.removeEventListener('mousedown', md);
      target.removeEventListener('mouseup', mu);
      target.removeEventListener('blur', blur);
      target.removeEventListener('contextmenu', cm);
      target.removeEventListener('gamepadconnected', gc);
      target.removeEventListener('gamepaddisconnected', gc);
    };
  }
  stop() {
    this.detach?.();
    this.detach = null;
  }

  inMatch = false;

  onPadChange(fn: (p: PadInfo) => void): () => void {
    this.listeners.add(fn);
    fn(this.lastInfo);
    return () => this.listeners.delete(fn);
  }

  /** Mando activo (prefiere un mando PlayStation). */
  activePad(): GamepadLike | null {
    const pads = this.getPads().filter((p): p is GamepadLike => !!p && p.connected);
    if (!pads.length) return null;
    return pads.find((p) => detectPad(p.id) !== 'generic') ?? pads[0];
  }

  refreshInfo(): PadInfo {
    const p = this.activePad();
    let info: PadInfo;
    if (!p) info = { connected: false, label: 'Teclado y ratón', kind: 'none', index: -1, id: '', standard: true, vibration: false };
    else {
      const kind = detectPad(p.id);
      const label = kind === 'dualsense' ? 'DualSense (PS5)' : kind === 'dualshock4' ? 'DualShock 4 (PS4)' : 'Mando genérico';
      info = { connected: true, label, kind, index: p.index, id: p.id, standard: p.mapping === 'standard', vibration: !!p.vibrationActuator?.playEffect };
    }
    const changed = info.connected !== this.lastInfo.connected || info.id !== this.lastInfo.id;
    this.lastInfo = info;
    if (changed) for (const l of this.listeners) l(info);
    return info;
  }

  get info(): PadInfo {
    return this.lastInfo;
  }

  private padMap(p: GamepadLike): Record<PadAction, number> {
    const s = this.getSettings();
    const custom = JSON.stringify(s.padMap) !== JSON.stringify(DEFAULT_PAD);
    if (!custom && p.mapping !== 'standard' && detectPad(p.id) !== 'generic') return PS_RAW;
    return s.padMap;
  }

  private stick(x: number, y: number, ox: number, oy: number): [number, number] {
    const s = this.getSettings();
    x -= ox;
    y -= oy;
    const m = Math.hypot(x, y);
    const dz = s.deadzone;
    if (m < dz) return [0, 0];
    const k = Math.min(1, (m - dz) / (0.95 - dz)) / m;
    return [x * k, y * k];
  }

  /** Lectura cruda para la pantalla de calibración. */
  raw(): { axes: number[]; buttons: number[] } | null {
    const p = this.activePad();
    if (!p) return null;
    return { axes: [...p.axes], buttons: p.buttons.map((b) => b.value || (b.pressed ? 1 : 0)) };
  }

  captureNext(kind: 'pad' | 'key'): Promise<number | string> {
    return new Promise((resolve) => {
      const p = this.activePad();
      this.capture = { kind, resolve, base: p ? p.buttons.map((b) => b.pressed) : [] };
    });
  }
  cancelCapture() {
    this.capture = null;
  }

  charge(a: PadAction): number {
    const t = this.holdStart.get(a);
    if (t === undefined) return 0;
    return Math.min(1, (this.now - t) / (MAX_CHARGE[a] ?? 1));
  }

  /** Lee mando y teclado. dt en segundos. */
  poll(dt: number): InputSample {
    this.now += dt;
    const s = this.getSettings();
    const held = new Set<PadAction>();
    let lx = 0;
    let ly = 0;
    let rx = 0;
    let ry = 0;
    let source: InputSample['source'] = 'keyboard';
    const pad = this.activePad();
    if (pad?.id !== this.lastInfo.id || !!pad !== this.lastInfo.connected) this.refreshInfo();
    if (pad) {
      const map = this.padMap(pad);
      const b = (i: number) => {
        const btn = pad.buttons[i];
        return !!btn && (btn.pressed || btn.value > s.triggerThreshold);
      };
      if (this.capture?.kind === 'pad') {
        const idx = pad.buttons.findIndex((bt, i) => bt.pressed && !this.capture!.base[i]);
        if (idx >= 0) {
          const c = this.capture;
          this.capture = null;
          c.resolve(idx);
        } else this.capture.base = pad.buttons.map((bt) => bt.pressed);
      }
      for (const a of ALL) if (map[a] >= 0 && b(map[a])) held.add(a);
      // cruceta como eje (perfiles no estándar)
      if (map.up < 0 && pad.axes.length > 9) {
        const hat = pad.axes[9];
        if (hat > -1.05 && hat < 1.05) {
          const dir = Math.round((hat + 1) * 3.5);
          if (dir === 0 || dir === 1 || dir === 7) held.add('up');
          if (dir >= 3 && dir <= 5) held.add('down');
          if (dir >= 5 && dir <= 7) held.add('left');
          if (dir >= 1 && dir <= 3) held.add('right');
        }
      }
      const o = s.stickOffsets;
      [lx, ly] = this.stick(pad.axes[0] ?? 0, pad.axes[1] ?? 0, o[0], o[1]);
      const rxi = map === PS_RAW ? 2 : 2;
      const ryi = map === PS_RAW ? 5 : 3;
      [rx, ry] = this.stick(pad.axes[rxi] ?? 0, pad.axes[ryi] ?? 0, o[2], o[3]);
      if (held.size || Math.hypot(lx, ly) > 0 || Math.hypot(rx, ry) > 0) {
        this.lastPadActivity = this.now;
        source = 'gamepad';
      }
    }
    if (this.enabledKeyboard) {
      const km = s.keyMap;
      const k = (a: KeyAction) => this.keys.has(km[a]);
      for (const a of ALL) if (k(a)) held.add(a);
      if (this.mouse.has(0)) held.add('cross');
      if (this.mouse.has(2)) held.add('circle'); // clic derecho = disparo
      let kx = (k('moveRight') ? 1 : 0) - (k('moveLeft') ? 1 : 0);
      let ky = (k('moveDown') ? 1 : 0) - (k('moveUp') ? 1 : 0);
      if (kx || ky) {
        const l = Math.hypot(kx, ky);
        kx /= l;
        ky /= l;
        if (Math.hypot(lx, ly) < 0.1) {
          lx = kx;
          ly = ky;
          source = 'keyboard';
        }
      }
      const kr = (k('rsRight') ? 1 : 0) - (k('rsLeft') ? 1 : 0);
      const krY = (k('rsDown') ? 1 : 0) - (k('rsUp') ? 1 : 0);
      if ((kr || krY) && Math.hypot(rx, ry) < 0.1) {
        rx = kr;
        ry = krY;
      }
    }
    if (this.now - this.lastPadActivity < 2 && pad) source = 'gamepad';
    const events: ActionEvent[] = [];
    for (const a of held) {
      if (!this.prevHeld.has(a)) {
        events.push({ b: a, e: 'd' });
        if (KICK.includes(a)) this.holdStart.set(a, this.now);
      }
    }
    for (const a of this.prevHeld) {
      if (!held.has(a)) {
        const ev: ActionEvent = { b: a, e: 'u' };
        if (KICK.includes(a)) {
          ev.p = Math.max(0.08, this.charge(a));
          this.holdStart.delete(a);
        }
        events.push(ev);
      }
    }
    this.readSkillGesture(rx, ry, events);
    this.prevHeld = held;
    return { lx, ly, rx, ry, held, events, source };
  }

  /**
   * Gestos del stick derecho: toque rápido (flick), mantener (pisada), media vuelta (bicicleta)
   * y vuelta completa (ruleta). Dos toques seguidos se envían juntos (elástica, sombrero).
   */
  private readSkillGesture(rx: number, ry: number, events: ActionEvent[]) {
    const rs = this.rs;
    const m = Math.hypot(rx, ry);
    if (m > 0.6) {
      const ang = Math.atan2(ry, rx);
      if (!rs.active) {
        rs.active = true;
        rs.start = this.now;
        rs.sweep = 0;
        rs.prevAng = ang;
        rs.first = [rx / m, ry / m];
        rs.rollSent = false;
      } else {
        let d = ang - rs.prevAng;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        rs.sweep += d;
        rs.prevAng = ang;
      }
      rs.last = [rx / m, ry / m];
      if (!rs.rollSent && this.now - rs.start > 0.32 && Math.abs(rs.sweep) < 0.8) {
        events.push({ b: 'rs', e: 'd', k: 'roll', x: rs.last[0], y: rs.last[1] });
        rs.rollSent = true;
        this.lastFlick = null;
      }
    } else if (m < 0.35 && rs.active) {
      rs.active = false;
      if (rs.rollSent) return;
      const sw = Math.abs(rs.sweep);
      const k: ActionEvent['k'] = sw > 4.4 ? 'roulette' : sw > 2.2 ? 'stepover' : 'flick';
      const dir = k === 'flick' ? rs.first : rs.last;
      const ev: ActionEvent = { b: 'rs', e: 'd', k, x: dir[0], y: dir[1] };
      if (k === 'flick' && this.lastFlick && this.now - this.lastFlick.t < 0.45) {
        ev.x2 = this.lastFlick.x;
        ev.y2 = this.lastFlick.y;
        this.lastFlick = null;
      } else this.lastFlick = k === 'flick' ? { t: this.now, x: dir[0], y: dir[1] } : null;
      events.push(ev);
    }
  }

  rumble(strong: number, weak: number, ms: number) {
    if (!this.getSettings().vibration) return;
    const p = this.activePad();
    const act = p?.vibrationActuator;
    if (act?.playEffect) {
      act.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) }).catch(() => undefined);
    }
  }
}
