// Entidades de la simulación del servidor.
import type { AssistLevel } from '../shared/constants';
import type { BallState } from '../shared/BallPhysics';
import type { PlayerAttrs } from '../shared/TeamManager';
import type { Role } from '../shared/formations';

export type KickKind = 'pass' | 'through' | 'lob' | 'cross' | 'shot' | 'header' | 'clear' | 'throw' | 'touch' | 'tackle' | 'deflect' | 'save';

export interface PendingAction {
  btn: 'cross' | 'circle' | 'square' | 'triangle';
  power: number;
  dx: number;
  dz: number;
  finesse: boolean; // R1
  l1?: boolean; // L1
  ttl: number;
}

export interface SimPlayer {
  i: number;
  team: 0 | 1;
  slot: number;
  role: Role;
  pos: string;
  num: number;
  name: string;
  short: string;
  attrs: PlayerAttrs;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rot: number;
  stamina: number;
  anim: number;
  animT: number;
  animDur: number;
  lock: number; // segundos con el movimiento bloqueado
  kickCd: number; // no puede tocar el balón (acaba de golpearlo)
  tackleCd: number;
  slideX: number;
  slideZ: number;
  diveX: number;
  diveZ: number;
  jumpY: number;
  mode: number;
  // objetivo de IA
  tx: number;
  tz: number;
  tSprint: boolean;
  tFaceX: number;
  tFaceZ: number;
  tFace: boolean;
  aiRole: string;
  runT: number; // temporizador de desmarque
  pending: PendingAction | null;
  savedKick: number; // id del último disparo evaluado por el portero
  slideDone: boolean;
  spinT: number; // ruleta en curso: difícil de robar
  unbalT: number; // desequilibrado por una filigrana: no puede entrar bien
}

export interface SimBall extends BallState {
  owner: number;
  held: boolean; // en manos del portero
  lastTouch: number;
  lastTeam: 0 | 1 | -1;
  kickId: number;
  kickKind: KickKind | null;
  kickBy: number;
  passTarget: number;
  passTeam: -1 | 0 | 1;
  shotTeam: -1 | 0 | 1;
  shotCounted: boolean;
  prevX: number;
  dribblePhase: number;
}

export interface HumanState {
  present: boolean; // hay un usuario asignado a este equipo
  connected: boolean;
  name: string;
  ctrl: number;
  queue: number[][];
  cur: [number, number, number];
  ack: number;
  prefs: { pass: AssistLevel; shot: AssistLevel; autoSwitch: boolean };
  pressCtx: Record<string, 'atk' | 'def' | 'cancel'>;
  idleT: number; // tiempo sin entrada de stick
  farT: number;
  pausesLeft: number;
  lastSwitchT: number;
}

export const dist = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
