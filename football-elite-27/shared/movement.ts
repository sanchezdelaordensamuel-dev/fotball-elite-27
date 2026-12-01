// Modelo de movimiento de futbolistas (compartido para la predicción local del cliente).
import { PITCH } from './constants';

export interface MoveState {
  x: number;
  z: number;
  vx: number;
  vz: number;
  rot: number; // orientación (rad), dirección (cos, sin) en el plano XZ
}

export const MODE_NORMAL = 0;
export const MODE_DRIBBLE = 1;
export const MODE_JOCKEY = 2;
export const MODE_SHIELD = 3;

export function jogSpeed(pac: number): number {
  return 4.6 + pac * 0.016;
}
export function sprintSpeed(pac: number, stamina: number): number {
  return (6.3 + pac * 0.026) * (0.8 + 0.2 * stamina);
}

export function targetSpeed(pac: number, stamina: number, sprint: boolean, mode: number, mag: number): number {
  const m = Math.max(0, Math.min(1, (mag - 0.12) / 0.75));
  let s = (sprint && mag > 0.5 ? sprintSpeed(pac, stamina) : jogSpeed(pac)) * m;
  if (mode === MODE_DRIBBLE) s *= sprint ? 0.9 : 0.93;
  else if (mode === MODE_JOCKEY) s = Math.min(s, 3.3);
  else if (mode === MODE_SHIELD) s = Math.min(s, 2.6);
  return s;
}

export function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Avanza el movimiento de un jugador.
 * dirX/dirZ: dirección deseada (normalizada o cero), mag: intensidad 0..1.
 * faceX/faceZ: si se indican (jockey/proteger), el jugador mira hacia ese punto.
 */
export function stepMove(
  s: MoveState,
  dirX: number,
  dirZ: number,
  mag: number,
  pac: number,
  stamina: number,
  sprint: boolean,
  mode: number,
  dt: number,
  faceX?: number,
  faceZ?: number,
): void {
  const want = mag > 0.05 ? targetSpeed(pac, stamina, sprint, mode, mag) : 0;
  const speed = Math.hypot(s.vx, s.vz);
  const acc = 10 + pac * 0.04;
  const dec = 17;
  let newSpeed: number;
  let dir: number;
  if (want <= 0.01) {
    newSpeed = Math.max(0, speed - dec * dt);
    dir = Math.atan2(s.vz, s.vx);
  } else {
    const desDir = Math.atan2(dirZ, dirX);
    if (speed < 0.8) {
      dir = desDir;
      newSpeed = Math.min(want, speed + acc * dt);
    } else {
      const cur = Math.atan2(s.vz, s.vx);
      const dAng = wrapAngle(desDir - cur);
      const t = Math.min(1, Math.max(0, (speed - 1.5) / 7));
      const maxTurn = (mode === MODE_JOCKEY ? 16 : 12 - 7 * t) * dt;
      if (Math.abs(dAng) > maxTurn) {
        dir = cur + Math.sign(dAng) * maxTurn;
        // giro brusco: frenada
        const brake = Math.abs(dAng) > 1.7 ? dec * 1.1 : Math.abs(dAng) > 0.9 ? dec * 0.35 : 0;
        newSpeed = brake > 0 ? Math.max(0, speed - brake * dt) : moveToward(speed, want, (want > speed ? acc : dec) * dt);
      } else {
        dir = desDir;
        newSpeed = moveToward(speed, want, (want > speed ? acc : dec) * dt);
      }
    }
  }
  s.vx = Math.cos(dir) * newSpeed;
  s.vz = Math.sin(dir) * newSpeed;
  s.x += s.vx * dt;
  s.z += s.vz * dt;
  // límites (zona de juego + banda)
  const LX = PITCH.halfL + 4;
  const LZ = PITCH.halfW + 3;
  if (s.x > LX) { s.x = LX; s.vx = Math.min(0, s.vx); }
  if (s.x < -LX) { s.x = -LX; s.vx = Math.max(0, s.vx); }
  if (s.z > LZ) { s.z = LZ; s.vz = Math.min(0, s.vz); }
  if (s.z < -LZ) { s.z = -LZ; s.vz = Math.max(0, s.vz); }
  // orientación
  let faceAng: number | null = null;
  if (faceX !== undefined && faceZ !== undefined && (mode === MODE_JOCKEY || mode === MODE_SHIELD)) {
    faceAng = Math.atan2(faceZ - s.z, faceX - s.x);
  } else if (newSpeed > 0.5) {
    faceAng = dir;
  } else if (want > 0) {
    faceAng = Math.atan2(dirZ, dirX);
  }
  if (faceAng !== null) {
    const d = wrapAngle(faceAng - s.rot);
    const maxR = 13 * dt;
    s.rot = wrapAngle(s.rot + Math.max(-maxR, Math.min(maxR, d)));
  }
}

function moveToward(v: number, target: number, maxDelta: number): number {
  if (Math.abs(target - v) <= maxDelta) return target;
  return v + Math.sign(target - v) * maxDelta;
}
