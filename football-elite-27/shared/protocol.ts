// Protocolo de red cliente <-> servidor (JSON sobre WebSocket).
import type { AssistLevel, ButtonName, Difficulty, StadiumId } from './constants';
import type { Kit } from './teams';
import type { PlayerAttrs } from './TeamManager';

export type KitChoice = 'home' | 'away';
/** Gestos del stick derecho reconocidos por el cliente. */
export type SkillGesture = 'flick' | 'roll' | 'stepover' | 'roulette';

export interface LobbyPlayer {
  slot: 0 | 1;
  name: string;
  team: string;
  kit: KitChoice;
  ready: boolean;
  connected: boolean;
  controller: string;
}
export interface RoomSettings {
  duration: number;
  difficulty: Difficulty;
  stadium: StadiumId;
}
export interface RoomInfo {
  code: string;
  isPublic: boolean;
  phase: 'lobby' | 'match' | 'results';
  host: 0 | 1;
  players: (LobbyPlayer | null)[];
  settings: RoomSettings;
}

export interface MatchPlayerInfo {
  name: string;
  short: string;
  num: number;
  pos: string;
  role: 'GK' | 'DF' | 'MF' | 'FW';
  attrs: PlayerAttrs;
}
export interface MatchTeamInfo {
  id: string;
  name: string;
  short: string;
  kit: Kit;
  gkKit: Kit;
  formation: string;
  players: MatchPlayerInfo[];
  human: string; // nombre del usuario que controla el equipo
}
export interface MatchInit {
  teams: [MatchTeamInfo, MatchTeamInfo];
  yourTeam: 0 | 1;
  stadium: StadiumId;
  duration: number;
  difficulty: Difficulty;
  tick: number;
}

export type Phase = 'intro' | 'kickoff' | 'play' | 'goal' | 'restart' | 'halftime' | 'fulltime' | 'paused';
export type RestartKind = 'throwin' | 'corner' | 'goalkick' | 'freekick' | 'penalty' | 'kickoff';

export type GameEvent =
  | { k: 'kick'; p: number; pw: number; h?: 1 }
  | { k: 'goal'; team: 0 | 1; scorer: number; min: number; og?: 1 }
  | { k: 'whistle'; n: number }
  | { k: 'out'; kind: RestartKind; team: 0 | 1 }
  | { k: 'foul'; p: number; v: number }
  | { k: 'penalty'; team: 0 | 1 }
  | { k: 'offside'; p: number }
  | { k: 'save'; p: number; catch?: 1 }
  | { k: 'post' }
  | { k: 'bar' }
  | { k: 'net' }
  | { k: 'tackle'; p: number; ok: 0 | 1 }
  | { k: 'tactic'; team: 0 | 1; txt: string }
  | { k: 'half' }
  | { k: 'full' }
  | { k: 'switch'; team: 0 | 1; p: number }
  | { k: 'skill'; p: number; name: string }
  | { k: 'msg'; txt: string }
  | { k: 'pause'; by: string; active: 0 | 1; reason?: string; left?: number };

export interface Snapshot {
  t: 's';
  k: number; // tick del servidor
  ph: Phase;
  rk?: RestartKind;
  rt?: 0 | 1; // equipo que saca
  clk: number; // reloj de partido (segundos de juego)
  sc: [number, number];
  h: 1 | 2;
  dir: 1 | -1; // dirección de ataque del equipo 0
  b: number[]; // x,y,z,vx,vy,vz,owner
  p: number[]; // 22 * PSTRIDE
  c: [number, number]; // jugador controlado por cada equipo
  a: number; // última entrada procesada de este cliente
  ev?: GameEvent[];
  ps?: [number, number]; // posesión en %
  pz?: number; // segundos de pausa restantes
}
export const PSTRIDE = 8; // x, z, vx, vz, rot, anim, animT, stamina

export interface MatchStats {
  shots: [number, number];
  onTarget: [number, number];
  possession: [number, number];
  passes: [number, number];
  passesOk: [number, number];
  fouls: [number, number];
  corners: [number, number];
  offsides: [number, number];
  saves: [number, number];
  tackles: [number, number];
}
export interface MatchResult {
  score: [number, number];
  scorers: { team: 0 | 1; name: string; min: number; og?: boolean }[];
  stats: MatchStats;
  reason: 'time' | 'forfeit';
  forfeitBy?: 0 | 1;
}

export type ClientMsg =
  | { t: 'create'; name: string; isPublic?: boolean }
  | { t: 'join'; code: string; name: string }
  | { t: 'quick'; name: string }
  | { t: 'rejoin'; code: string; token: string }
  | { t: 'leave' }
  | { t: 'lobby'; team?: string; kit?: KitChoice; ready?: boolean; controller?: string; name?: string }
  | { t: 'settings'; duration?: number; difficulty?: Difficulty; stadium?: StadiumId }
  | { t: 'prefs'; pass?: AssistLevel; shot?: AssistLevel; autoSwitch?: boolean }
  | { t: 'start' }
  | { t: 'in'; s: number; i: number[] } // lote de entradas [mx, mz, flags]*
  | { t: 'act'; b: ButtonName | 'rs'; e: 'd' | 'u'; p?: number; x?: number; z?: number; k?: SkillGesture; x2?: number; z2?: number }
  | { t: 'pause' }
  | { t: 'resume' }
  | { t: 'rematch' }
  | { t: 'tolobby' }
  | { t: 'ping'; c: number }
  | { t: 'debug'; cmd: string; [k: string]: unknown };

export type ServerMsg =
  | { t: 'welcome'; v: number; id: string }
  | { t: 'joined'; code: string; token: string; slot: 0 | 1; room: RoomInfo }
  | { t: 'room'; room: RoomInfo }
  | { t: 'error'; code: string; msg: string }
  | { t: 'start'; match: MatchInit }
  | Snapshot
  | { t: 'end'; result: MatchResult }
  | { t: 'pong'; c: number; s: number }
  | { t: 'left'; reason: string };
