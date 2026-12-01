// SaveManager: configuración guardada localmente (localStorage).
import type { AssistLevel } from '../../../shared/constants';

export type PadAction = 'cross' | 'circle' | 'square' | 'triangle' | 'l1' | 'r1' | 'l2' | 'r2' | 'options' | 'up' | 'down' | 'left' | 'right';
export type KeyAction = PadAction | 'moveUp' | 'moveDown' | 'moveLeft' | 'moveRight' | 'rsUp' | 'rsDown' | 'rsLeft' | 'rsRight';

export const PAD_ACTIONS: { id: PadAction; label: string; ps: string }[] = [
  { id: 'cross', label: 'Pase corto / Contener', ps: '✕' },
  { id: 'circle', label: 'Disparo / Entrada', ps: '◯' },
  { id: 'square', label: 'Centro, pase largo, despeje / Entrada deslizante', ps: '▢' },
  { id: 'triangle', label: 'Pase al hueco / Salida del portero', ps: '△' },
  { id: 'l1', label: 'Cambio de jugador / Modificador (vaselina, centro temprano, hueco bombeado)', ps: 'L1' },
  { id: 'r1', label: 'Tiro de calidad, pase tenso / Presión de compañero', ps: 'R1' },
  { id: 'l2', label: 'Proteger balón / Jockey', ps: 'L2' },
  { id: 'r2', label: 'Sprint', ps: 'R2' },
  { id: 'options', label: 'Pausa', ps: 'OPTIONS' },
  { id: 'up', label: 'Táctica: más ofensiva', ps: '▲' },
  { id: 'down', label: 'Táctica: más defensiva', ps: '▼' },
  { id: 'left', label: 'Táctica: presión alta', ps: '◀' },
  { id: 'right', label: 'Táctica: equilibrada', ps: '▶' },
];

export const KEY_EXTRA: { id: KeyAction; label: string }[] = [
  { id: 'moveUp', label: 'Mover arriba' },
  { id: 'moveDown', label: 'Mover abajo' },
  { id: 'moveLeft', label: 'Mover izquierda' },
  { id: 'moveRight', label: 'Mover derecha' },
  { id: 'rsUp', label: 'Regate arriba' },
  { id: 'rsDown', label: 'Regate abajo' },
  { id: 'rsLeft', label: 'Regate izquierda' },
  { id: 'rsRight', label: 'Regate derecha' },
];

export interface Settings {
  name: string;
  camera: 'tv' | 'dinamica' | 'lejana';
  quality: 0 | 1 | 2;
  resScale: number;
  showFps: boolean;
  volume: number;
  pass: AssistLevel;
  shot: AssistLevel;
  autoSwitch: boolean;
  vibration: boolean;
  deadzone: number;
  triggerThreshold: number;
  stickOffsets: [number, number, number, number];
  padMap: Record<PadAction, number>;
  keyMap: Record<KeyAction, string>;
  serverUrl: string;
}

export const DEFAULT_PAD: Record<PadAction, number> = {
  cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, options: 9, up: 12, down: 13, left: 14, right: 15,
};
export const DEFAULT_KEYS: Record<KeyAction, string> = {
  cross: 'KeyJ', circle: 'KeyK', square: 'KeyL', triangle: 'KeyI', l1: 'KeyQ', r1: 'KeyE', l2: 'Space', r2: 'ShiftLeft', options: 'Escape',
  up: 'Digit1', down: 'Digit2', left: 'Digit3', right: 'Digit4',
  moveUp: 'KeyW', moveDown: 'KeyS', moveLeft: 'KeyA', moveRight: 'KeyD', rsUp: 'ArrowUp', rsDown: 'ArrowDown', rsLeft: 'ArrowLeft', rsRight: 'ArrowRight',
};

export function defaultSettings(): Settings {
  return {
    name: '',
    camera: 'tv',
    quality: 2,
    resScale: 1,
    showFps: false,
    volume: 0.7,
    pass: 'asistido',
    shot: 'semi',
    autoSwitch: true,
    vibration: true,
    deadzone: 0.15,
    triggerThreshold: 0.3,
    stickOffsets: [0, 0, 0, 0],
    padMap: { ...DEFAULT_PAD },
    keyMap: { ...DEFAULT_KEYS },
    serverUrl: '',
  };
}

const KEY = 'fe27.settings.v1';
type Listener = (s: Settings) => void;

class SaveManagerImpl {
  private s: Settings;
  private listeners = new Set<Listener>();
  constructor() {
    this.s = defaultSettings();
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        this.s = { ...this.s, ...parsed, padMap: { ...DEFAULT_PAD, ...(parsed.padMap ?? {}) }, keyMap: { ...DEFAULT_KEYS, ...(parsed.keyMap ?? {}) } };
      }
    } catch {
      /* configuración corrupta: se usan valores por defecto */
    }
  }
  get(): Settings {
    return this.s;
  }
  update(patch: Partial<Settings>) {
    this.s = { ...this.s, ...patch };
    try {
      localStorage.setItem(KEY, JSON.stringify(this.s));
    } catch {
      /* almacenamiento no disponible */
    }
    for (const l of this.listeners) l(this.s);
  }
  reset() {
    const name = this.s.name;
    this.update({ ...defaultSettings(), name });
  }
  subscribe(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }
}

export const SaveManager = new SaveManagerImpl();
