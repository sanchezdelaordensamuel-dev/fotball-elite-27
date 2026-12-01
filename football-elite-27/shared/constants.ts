// FOOTBALL ELITE 27 — constantes compartidas entre servidor y cliente.
// Sistema de coordenadas: X = largo del campo (-52.5 .. 52.5), Z = ancho (-34 .. 34), Y = altura.

export const TICK_RATE = 60;
export const DT = 1 / TICK_RATE;
export const SNAPSHOT_EVERY = 2; // 30 snapshots por segundo
export const PROTOCOL_VERSION = 3;

export const PITCH = {
  length: 105,
  width: 68,
  halfL: 52.5,
  halfW: 34,
};

export const GOAL = {
  width: 7.32,
  halfW: 3.66,
  height: 2.44,
  depth: 2.0,
  postR: 0.06,
};

export const AREA = { depth: 16.5, halfW: 20.16 };
export const SIX = { depth: 5.5, halfW: 9.16 };
export const PENALTY_SPOT = 11;
export const CENTER_RADIUS = 9.15;
export const BALL_R = 0.11;
export const PLAYER_R = 0.38;

export const MAX_PLAYERS_PER_ROOM = 2;
export const RECONNECT_GRACE_MS = 30_000;
export const EMPTY_ROOM_TTL_MS = 10_000;
export const IDLE_LOBBY_TTL_MS = 45 * 60_000;

export const DURATIONS = [4, 6, 8, 10, 12] as const; // minutos reales por partido
export type Difficulty = 'facil' | 'normal' | 'dificil' | 'leyenda';
export const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: 'facil', label: 'Fácil' },
  { id: 'normal', label: 'Normal' },
  { id: 'dificil', label: 'Difícil' },
  { id: 'leyenda', label: 'Leyenda' },
];

export const STADIUMS = [
  { id: 'elite', name: 'Estadio Elite Arena', time: 'night', capacity: '82.000' },
  { id: 'costa', name: 'Estadio Costa Calma', time: 'sunset', capacity: '41.500' },
  { id: 'norte', name: 'Coliseo del Norte', time: 'day', capacity: '64.200' },
] as const;
export type StadiumId = (typeof STADIUMS)[number]['id'];

export type AssistLevel = 'manual' | 'semi' | 'asistido';

// Códigos de animación enviados en los snapshots
export const Anim = {
  Idle: 0,
  Move: 1, // caminar/correr/sprint (se deriva de la velocidad)
  Kick: 2, // disparo
  Pass: 3,
  Tackle: 4,
  Slide: 5,
  Fall: 6,
  GetUp: 7,
  Celebrate: 8,
  Header: 9,
  Dive: 10,
  GkHold: 11,
  Throw: 12, // saque de banda / saque de portero con la mano
  Jockey: 13,
  Shield: 14,
  Skill: 15,
  Stumble: 16,
  Spin: 17, // ruleta
  StepOver: 18, // bicicleta
  Rainbow: 19, // sombrero / lambretta
  Roll: 20, // pisada lateral
} as const;
export type AnimCode = (typeof Anim)[keyof typeof Anim];

export const BUTTONS = ['cross', 'circle', 'square', 'triangle', 'l1', 'r1', 'l2', 'r2', 'options', 'up', 'down', 'left', 'right'] as const;
export type ButtonName = (typeof BUTTONS)[number];

// Bits del estado continuo de entrada
export const IN_SPRINT = 1;
export const IN_SHIELD = 2; // L2: proteger balón / jockey
export const IN_PRESS = 4; // R1: presión de compañero / disparo colocado
export const IN_CONTAIN = 8; // X mantenido en defensa
export const IN_GKRUSH = 16; // Triángulo mantenido en defensa
export const IN_L1 = 32; // L1 mantenido: modificador (vaselina, centro temprano, pase al hueco bombeado)
