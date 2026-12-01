// BallPhysics: simulación del balón (gravedad, rozamiento con el aire, efecto Magnus,
// rebotes, rodadura, postes, larguero y red) y solucionadores de golpeo.
import { BALL_R, GOAL, PITCH } from './constants';

export interface BallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  wx: number; // spin (rad/s)
  wy: number;
  wz: number;
}

export const G = 9.81;
export const DRAG = 0.0115; // a = -DRAG * |v| * v
export const MAGNUS = 0.019; // a = MAGNUS * (w x v)
export const ROLL = 1.35; // deceleración de rodadura sobre césped (m/s^2)
export const RESTITUTION = 0.6;
export const BOUNCE_FRICTION = 0.86;
const POST_E = 0.62;
const NET_DEPTH = GOAL.depth;

export type CollisionEvent = 'post' | 'bar' | 'net' | 'bounce' | null;

export function newBall(): BallState {
  return { x: 0, y: BALL_R, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0 };
}

export function speed(b: BallState): number {
  return Math.hypot(b.vx, b.vy, b.vz);
}
export function groundSpeed(b: BallState): number {
  return Math.hypot(b.vx, b.vz);
}

/** Avanza el balón dt segundos. Devuelve el último evento de colisión relevante. */
export function stepBall(b: BallState, dt: number, collide = true): CollisionEvent {
  const sp = speed(b);
  const n = Math.max(1, Math.ceil((sp * dt) / 0.07));
  const h = dt / n;
  let ev: CollisionEvent = null;
  for (let i = 0; i < n; i++) {
    const e = substep(b, h, collide);
    if (e && e !== 'bounce') ev = e;
    else if (e && !ev) ev = e;
  }
  return ev;
}

function substep(b: BallState, h: number, collide: boolean): CollisionEvent {
  let ev: CollisionEvent = null;
  const px = b.x;
  const py = b.y;
  const pz = b.z;
  const grounded = b.y <= BALL_R + 0.002 && Math.abs(b.vy) < 0.05;
  const sp = Math.hypot(b.vx, b.vy, b.vz);
  if (grounded) {
    // Rodadura: deceleración constante + aire
    const gs = Math.hypot(b.vx, b.vz);
    if (gs > 0) {
      const dec = (ROLL + DRAG * gs * gs) * h;
      const ns = Math.max(0, gs - dec);
      b.vx *= ns / gs;
      b.vz *= ns / gs;
    }
    b.vy = 0;
    b.y = BALL_R;
    // en el suelo no hay efecto Magnus: el giro visual lo calcula el cliente
    b.wx = 0;
    b.wz = 0;
    b.wy *= Math.exp(-4 * h);
  } else {
    // Vuelo: gravedad + arrastre + Magnus
    const ax = -DRAG * sp * b.vx + MAGNUS * (b.wy * b.vz - b.wz * b.vy);
    const ay = -G - DRAG * sp * b.vy + MAGNUS * (b.wz * b.vx - b.wx * b.vz);
    const az = -DRAG * sp * b.vz + MAGNUS * (b.wx * b.vy - b.wy * b.vx);
    b.vx += ax * h;
    b.vy += ay * h;
    b.vz += az * h;
    const decay = Math.exp(-0.35 * h);
    b.wx *= decay;
    b.wy *= decay;
    b.wz *= decay;
  }
  b.x += b.vx * h;
  b.y += b.vy * h;
  b.z += b.vz * h;

  // Suelo
  if (b.y < BALL_R) {
    b.y = BALL_R;
    if (b.vy < 0) {
      if (-b.vy > 0.9) {
        b.vy = -b.vy * RESTITUTION;
        b.vx *= BOUNCE_FRICTION;
        b.vz *= BOUNCE_FRICTION;
        // el efecto lateral se reduce al botar
        b.wy *= 0.6;
        ev = 'bounce';
      } else {
        b.vy = 0;
      }
    }
  }

  if (collide) {
    const e = collideGoals(b, px, py, pz);
    if (e) ev = e;
    // Muros del estadio (vallas publicitarias lejanas)
    const WX = PITCH.halfL + 7;
    const WZ = PITCH.halfW + 6;
    if (Math.abs(b.x) > WX) {
      b.x = Math.sign(b.x) * WX;
      b.vx = -b.vx * 0.3;
    }
    if (Math.abs(b.z) > WZ) {
      b.z = Math.sign(b.z) * WZ;
      b.vz = -b.vz * 0.3;
    }
  }
  return ev;
}

function reflect(b: BallState, nx: number, ny: number, nz: number, e: number, tangDamp: number) {
  const vn = b.vx * nx + b.vy * ny + b.vz * nz;
  if (vn >= 0) return false;
  // componente normal invertida, tangencial amortiguada
  const tx = b.vx - vn * nx;
  const ty = b.vy - vn * ny;
  const tz = b.vz - vn * nz;
  b.vx = tx * tangDamp - vn * e * nx;
  b.vy = ty * tangDamp - vn * e * ny;
  b.vz = tz * tangDamp - vn * e * nz;
  return true;
}

function collideGoals(b: BallState, px: number, py: number, pz: number): CollisionEvent {
  if (Math.abs(b.x) < PITCH.halfL - 1.5) return null;
  const side = Math.sign(b.x) || 1;
  const gx = side * PITCH.halfL;
  let ev: CollisionEvent = null;
  const rr = GOAL.postR + BALL_R;
  // Postes verticales
  for (const pzc of [-GOAL.halfW - GOAL.postR, GOAL.halfW + GOAL.postR]) {
    const dx = b.x - gx;
    const dz = b.z - pzc;
    const d = Math.hypot(dx, dz);
    if (d < rr && b.y < GOAL.height + GOAL.postR + BALL_R * 0.5) {
      const nx = dx / (d || 1);
      const nz = dz / (d || 1);
      b.x = gx + nx * rr;
      b.z = pzc + nz * rr;
      if (reflect(b, nx, 0, nz, POST_E, 0.9)) ev = 'post';
    }
  }
  // Larguero
  if (Math.abs(b.z) < GOAL.halfW + GOAL.postR) {
    const dx = b.x - gx;
    const dy = b.y - (GOAL.height + GOAL.postR);
    const d = Math.hypot(dx, dy);
    if (d < rr) {
      const nx = dx / (d || 1);
      const ny = dy / (d || 1);
      b.x = gx + nx * rr;
      b.y = GOAL.height + GOAL.postR + ny * rr;
      if (reflect(b, nx, ny, 0, POST_E, 0.9)) ev = 'bar';
    }
  }
  // Red
  const ax = Math.abs(b.x);
  const backX = PITCH.halfL + NET_DEPTH;
  const insideBox = (x: number, y: number, z: number) =>
    Math.abs(x) > PITCH.halfL && Math.abs(x) < backX && Math.abs(z) < GOAL.halfW && y < GOAL.height;
  const wasInside = insideBox(px, py, pz);
  if (wasInside) {
    // dentro de la portería: la red frena el balón
    if (ax > backX - BALL_R) {
      b.x = side * (backX - BALL_R);
      if (reflect(b, -side, 0, 0, 0.12, 0.45)) ev = 'net';
    }
    if (Math.abs(b.z) > GOAL.halfW - BALL_R) {
      const s = Math.sign(b.z);
      b.z = s * (GOAL.halfW - BALL_R);
      if (reflect(b, 0, 0, -s, 0.12, 0.45)) ev = 'net';
    }
    if (b.y > GOAL.height - BALL_R) {
      b.y = GOAL.height - BALL_R;
      if (reflect(b, 0, -1, 0, 0.1, 0.45)) ev = 'net';
    }
  } else if (ax > PITCH.halfL + 0.02 && ax < backX + BALL_R && Math.abs(b.z) < GOAL.halfW + BALL_R && b.y < GOAL.height + BALL_R) {
    // golpea la red desde fuera (lateral, techo o fondo)
    const pax = Math.abs(px);
    if (Math.abs(pz) >= GOAL.halfW + BALL_R - 0.01) {
      const s = Math.sign(pz);
      b.z = s * (GOAL.halfW + BALL_R);
      if (reflect(b, 0, 0, s, 0.2, 0.5)) ev = 'net';
    } else if (py >= GOAL.height + BALL_R - 0.01) {
      b.y = GOAL.height + BALL_R;
      if (reflect(b, 0, 1, 0, 0.2, 0.6)) ev = 'net';
    } else if (pax >= backX + BALL_R - 0.01) {
      b.x = side * (backX + BALL_R);
      if (reflect(b, side, 0, 0, 0.2, 0.5)) ev = 'net';
    }
  }
  return ev;
}

/** Comprueba si el balón ha entrado completamente en la portería (devuelve lado +1/-1 o 0). */
export function goalCrossed(prevX: number, b: BallState): number {
  for (const side of [1, -1]) {
    const line = side * (PITCH.halfL + BALL_R);
    const crossed = side > 0 ? prevX <= line && b.x > line : prevX >= line && b.x < line;
    if (crossed && Math.abs(b.z) < GOAL.halfW && b.y < GOAL.height) return side;
  }
  return 0;
}

// ---------------- Predicción para la IA ----------------
export interface PredPoint {
  t: number;
  x: number;
  y: number;
  z: number;
}
export function predictBall(b: BallState, seconds: number, step = 1 / 30): PredPoint[] {
  const s: BallState = { ...b };
  const out: PredPoint[] = [{ t: 0, x: s.x, y: s.y, z: s.z }];
  for (let t = step; t <= seconds + 1e-6; t += step) {
    stepBall(s, step, false);
    out.push({ t, x: s.x, y: s.y, z: s.z });
  }
  return out;
}

// ---------------- Solucionadores de golpeo ----------------
/** Velocidad inicial (m/s) de un pase raso para recorrer dist y llegar con arriveSpeed. */
export function groundPassSpeed(dist: number, arriveSpeed: number): number {
  const a = ROLL;
  const k = DRAG;
  const v1 = Math.max(0, arriveSpeed);
  const v0sq = ((a + k * v1 * v1) * Math.exp(2 * k * dist) - a) / k;
  return Math.sqrt(Math.max(0, v0sq));
}

function flight(v: { vx: number; vy: number; vz: number }, spin: { wx: number; wy: number; wz: number }, from: { x: number; y: number; z: number }) {
  return { x: from.x, y: from.y, z: from.z, vx: v.vx, vy: v.vy, vz: v.vz, wx: spin.wx, wy: spin.wy, wz: spin.wz } as BallState;
}

/**
 * Simula hasta que el balón recorre horizontalmente `dist` (en la dirección yaw) o desciende
 * por debajo de targetY tras el ápice. Devuelve {reach, yAt, lateral}.
 */
function simulateTo(
  from: { x: number; y: number; z: number },
  yaw: number,
  speedV: number,
  elev: number,
  spinSide: number,
  dist: number,
  mode: 'distance' | 'descend',
  targetY: number,
  refYaw = yaw,
) {
  const ch = Math.cos(elev);
  const v = { vx: Math.cos(yaw) * speedV * ch, vy: Math.sin(elev) * speedV, vz: Math.sin(yaw) * speedV * ch };
  // distancias medidas respecto a la línea al objetivo
  const dx = Math.cos(refYaw);
  const dz = Math.sin(refYaw);
  const s = flight(v, { wx: 0, wy: spinSide, wz: 0 }, from);
  const h = 1 / 120;
  let t = 0;
  let apex = false;
  let prevY = s.y;
  for (let i = 0; i < 900; i++) {
    stepBall(s, h, false);
    t += h;
    const along = (s.x - from.x) * dx + (s.z - from.z) * dz;
    const lateral = -(s.x - from.x) * dz + (s.z - from.z) * dx;
    if (s.y < prevY) apex = true;
    prevY = s.y;
    if (mode === 'distance' && along >= dist) return { reach: along, y: s.y, lateral, t, ok: true };
    if (mode === 'descend' && apex && s.y <= targetY) return { reach: along, y: s.y, lateral, t, ok: true };
    if (s.y <= BALL_R + 0.001 && s.vy === 0 && mode === 'descend') return { reach: along, y: s.y, lateral, t, ok: true };
  }
  return { reach: 0, y: 0, lateral: 0, t, ok: false };
}

export interface KickSolution {
  vx: number;
  vy: number;
  vz: number;
  wx: number;
  wy: number;
  wz: number;
  t: number;
}

/** Pase/centro bombeado: aterriza (a altura targetY) en el objetivo con elevación fija. */
export function solveLob(
  from: { x: number; y: number; z: number },
  to: { x: number; z: number },
  elevDeg: number,
  targetY: number,
  spinSide = 0,
): KickSolution {
  const dist = Math.hypot(to.x - from.x, to.z - from.z);
  const elev = (elevDeg * Math.PI) / 180;
  let yaw = Math.atan2(to.z - from.z, to.x - from.x);
  const baseYaw = yaw;
  let sp = 10;
  let res = { reach: 0, y: 0, lateral: 0, t: 1, ok: true };
  for (let iter = 0; iter < 5; iter++) {
    let lo = 3;
    let hi = 42;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      const r = simulateTo(from, yaw, mid, elev, spinSide, dist, 'descend', targetY, baseYaw);
      if (r.reach < dist) lo = mid;
      else hi = mid;
    }
    sp = (lo + hi) / 2;
    res = simulateTo(from, yaw, sp, elev, spinSide, dist, 'descend', targetY, baseYaw);
    if (Math.abs(res.lateral) < 0.15 || spinSide === 0) break;
    yaw -= Math.atan2(res.lateral, Math.max(dist, 1)) * 0.95;
    if (Math.abs(yaw - baseYaw) > 0.6) break;
  }
  const ch = Math.cos(elev);
  return {
    vx: Math.cos(yaw) * sp * ch,
    vy: Math.sin(elev) * sp,
    vz: Math.sin(yaw) * sp * ch,
    wx: 0,
    wy: spinSide,
    wz: 0,
    t: res.t,
  };
}

/** Disparo: alcanza el punto objetivo (x,y,z) con una velocidad dada. */
export function solveShot(
  from: { x: number; y: number; z: number },
  target: { x: number; y: number; z: number },
  speedV: number,
  spinSide = 0,
): KickSolution {
  const dist = Math.hypot(target.x - from.x, target.z - from.z);
  let yaw = Math.atan2(target.z - from.z, target.x - from.x);
  const baseYaw = yaw;
  let elev = 0;
  let res = { reach: 0, y: 0, lateral: 0, t: 1, ok: true };
  for (let iter = 0; iter < 5; iter++) {
    let lo = -0.12;
    let hi = 0.75;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      const r = simulateTo(from, yaw, speedV, mid, spinSide, dist, 'distance', 0, baseYaw);
      if (!r.ok || r.y < target.y) lo = mid;
      else hi = mid;
    }
    elev = (lo + hi) / 2;
    res = simulateTo(from, yaw, speedV, elev, spinSide, dist, 'distance', 0, baseYaw);
    if (Math.abs(res.lateral - 0) < 0.1 || spinSide === 0) break;
    yaw -= Math.atan2(res.lateral, Math.max(dist, 1)) * 0.95;
    if (Math.abs(yaw - baseYaw) > 0.7) break;
  }
  const ch = Math.cos(elev);
  return {
    vx: Math.cos(yaw) * speedV * ch,
    vy: Math.sin(elev) * speedV,
    vz: Math.sin(yaw) * speedV * ch,
    wx: 0,
    wy: spinSide,
    wz: 0,
    t: res.t,
  };
}
