// Golpeos: pases, centros, disparos, cabeceos, despejes, entradas y regates.
import { AREA, Anim, AssistLevel, BALL_R, GOAL, PITCH } from '../shared/constants';
import { KickSolution, groundPassSpeed, solveLob, solveShot } from '../shared/BallPhysics';
import { wrapAngle } from '../shared/movement';
import type { Match } from './MatchManager';
import { KickKind, SimPlayer, clamp, dist } from './entities';
import * as Rules from './MatchRules';

type Btn = 'cross' | 'circle' | 'square' | 'triangle';

function pressure(m: Match, p: SimPlayer): number {
  let s = 0;
  for (const o of m.players) {
    if (o.team === p.team) continue;
    const d = dist(o.x, o.z, p.x, p.z);
    if (d < 3) s += 1 - d / 3;
  }
  return clamp(s, 0, 1.5);
}

function isAI(m: Match, p: SimPlayer) {
  return !m.isHumanCtrl(p);
}

function kickBall(m: Match, p: SimPlayer, sol: KickSolution, kind: KickKind, power: number, target = -1) {
  const b = m.ball;
  b.owner = -1;
  b.held = false;
  b.vx = sol.vx;
  b.vy = sol.vy;
  b.vz = sol.vz;
  b.wx = sol.wx;
  b.wy = sol.wy;
  b.wz = sol.wz;
  if (b.y < BALL_R) b.y = BALL_R;
  b.lastTouch = p.i;
  b.lastTeam = p.team;
  b.kickId++;
  b.kickKind = kind;
  b.kickBy = p.i;
  b.passTarget = target;
  b.shotTeam = kind === 'shot' ? p.team : -1;
  if (kind === 'pass' || kind === 'through' || kind === 'lob' || kind === 'cross' || kind === 'throw') b.passTeam = p.team;
  else if (kind !== 'header') b.passTeam = -1;
  b.shotCounted = false;
  p.kickCd = kind === 'header' ? 0.35 : 0.28;
  p.pending = null;
  const ang = Math.atan2(sol.vz, sol.vx);
  if (kind === 'shot') m.setAnim(p, Anim.Kick, 0.45, 0.25);
  else if (kind === 'header') m.setAnim(p, Anim.Header, 0.6, 0.4);
  else if (kind === 'throw') m.setAnim(p, Anim.Throw, 0.5, 0.3);
  else if (kind !== 'tackle' && kind !== 'deflect') m.setAnim(p, Anim.Pass, 0.38, 0.14);
  if (kind !== 'header') p.rot = wrapAngle(p.rot + wrapAngle(ang - p.rot) * 0.7);
  m.emit({ k: 'kick', p: p.i, pw: Math.round(power * 100) / 100, ...(kind === 'header' ? { h: 1 as const } : {}) });
  if (kind === 'pass' || kind === 'through' || kind === 'lob' || kind === 'cross' || kind === 'throw') m.stats.passes[p.team]++;
  if (kind === 'shot') m.stats.shots[p.team]++;
  Rules.onKick(m, p, kind);
  m.controller.onKick(p, kind, target);
}

function applyError(sol: KickSolution, angSigma: number, speedSigma: number, rng: Match['rng']): KickSolution {
  const a = rng.gauss() * angSigma;
  const s = 1 + rng.gauss() * speedSigma;
  const c = Math.cos(a);
  const sn = Math.sin(a);
  return { ...sol, vx: (sol.vx * c - sol.vz * sn) * s, vz: (sol.vx * sn + sol.vz * c) * s, vy: sol.vy * s };
}

function bodyPenalty(p: SimPlayer, ang: number): number {
  const d = Math.abs(wrapAngle(ang - p.rot));
  return d > 1.9 ? 0.05 : d > 1.2 ? 0.025 : 0;
}

// ---------------- Pases ----------------
export function findPassTarget(m: Match, p: SimPlayer, dx: number, dz: number, kind: 'ground' | 'lob' | 'through', assist: AssistLevel): SimPlayer | null {
  if (assist === 'manual') return null;
  let ddx = dx;
  let ddz = dz;
  if (Math.hypot(ddx, ddz) < 0.2) {
    ddx = Math.cos(p.rot);
    ddz = Math.sin(p.rot);
  }
  const dl = Math.hypot(ddx, ddz);
  ddx /= dl;
  ddz /= dl;
  const cone = assist === 'asistido' ? 1.0 : 0.6;
  const [minD, maxD] = kind === 'ground' ? [2.5, 45] : kind === 'lob' ? [8, 70] : [5, 55];
  let best: SimPlayer | null = null;
  let bestScore = 1e9;
  const bx = m.ball.x;
  const bz = m.ball.z;
  for (const t of m.teamPlayers(p.team)) {
    if (t === p) continue;
    const vx = t.x - bx;
    const vz = t.z - bz;
    const d = Math.hypot(vx, vz);
    if (d < minD || d > maxD) continue;
    const ang = Math.acos(clamp((vx * ddx + vz * ddz) / d, -1, 1));
    if (ang > cone) continue;
    let lane = 99;
    let open = 99;
    for (const o of m.players) {
      if (o.team === p.team) continue;
      open = Math.min(open, dist(o.x, o.z, t.x, t.z));
      if (kind === 'ground') {
        const proj = clamp(((o.x - bx) * vx + (o.z - bz) * vz) / (d * d), 0, 1);
        lane = Math.min(lane, dist(o.x, o.z, bx + vx * proj, bz + vz * proj));
      }
    }
    const fwd = (t.x - bx) * m.attackDir(p.team);
    let score = ang * 2.6 + d * 0.015 - Math.min(lane, 4) * 0.16 - Math.min(open, 6) * 0.08 - fwd * 0.006;
    if (t.role === 'GK') score += 1.2;
    if (kind === 'through' && t.role === 'FW') score -= 0.3;
    if (score < bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

function clampToPitch(x: number, z: number): [number, number] {
  return [clamp(x, -PITCH.halfL + 1, PITCH.halfL - 1), clamp(z, -PITCH.halfW + 1, PITCH.halfW - 1)];
}

export function doPass(
  m: Match,
  p: SimPlayer,
  kindIn: 'ground' | 'lob' | 'through' | 'lobthrough',
  power: number,
  dx: number,
  dz: number,
  assist: AssistLevel,
  forced?: SimPlayer | null,
  fromHands = false,
  driven = false,
) {
  const b = m.ball;
  const lofted = kindIn === 'lobthrough';
  const kind: 'ground' | 'lob' | 'through' = lofted ? 'through' : kindIn;
  const target = forced !== undefined ? forced : findPassTarget(m, p, dx, dz, kind, assist);
  const pas = p.attrs.pas;
  const ai = isAI(m, p);
  let tx: number;
  let tz: number;
  let dir = Math.atan2(dz, dx);
  if (Math.hypot(dx, dz) < 0.2) dir = p.rot;
  if (target) {
    const d0 = dist(b.x, b.z, target.x, target.z);
    if (kind === 'through') {
      let rx = target.vx;
      let rz = target.vz;
      const rs = Math.hypot(rx, rz);
      if (rs > 2) {
        rx /= rs;
        rz /= rs;
      } else {
        rx = m.attackDir(p.team);
        rz = 0;
      }
      const lead = 4 + power * 7 + Math.min(rs, 8) * 0.4;
      [tx, tz] = clampToPitch(target.x + rx * lead, target.z + rz * lead);
    } else {
      const travel = kind === 'lob' ? d0 / 16 + 0.6 : d0 / 13;
      [tx, tz] = clampToPitch(target.x + target.vx * travel * 0.85, target.z + target.vz * travel * 0.85);
    }
  } else {
    const len = kind === 'ground' ? 7 + power * 26 : kind === 'lob' ? 16 + power * 40 : 10 + power * 22;
    [tx, tz] = clampToPitch(b.x + Math.cos(dir) * len, b.z + Math.sin(dir) * len);
  }
  const d = Math.max(1, dist(b.x, b.z, tx, tz));
  const ang = Math.atan2(tz - b.z, tx - b.x);
  const pr = pressure(m, p);
  let angSigma = 0.008 + (1 - pas / 100) * 0.06 + pr * 0.02 + bodyPenalty(p, ang);
  let speedSigma = 0.02 + (1 - pas / 100) * 0.06;
  if (ai) {
    angSigma *= m.diff.err;
    speedSigma *= m.diff.err;
  }
  let sol: KickSolution;
  let kk: KickKind = kind === 'ground' ? 'pass' : kind === 'lob' ? 'lob' : 'through';
  if (lofted) {
    // pase al hueco bombeado (L1 + △); tenso con L1 + R1 + △
    sol = solveLob({ x: b.x, y: Math.max(b.y, BALL_R), z: b.z }, { x: tx, z: tz }, driven ? 17 : 30, 0.4, 0);
    angSigma += 0.015;
    speedSigma += 0.03;
  } else if (kind === 'lob') {
    const elev = driven ? 17 : d > 35 ? 30 : 34;
    sol = solveLob({ x: b.x, y: Math.max(b.y, BALL_R), z: b.z }, { x: tx, z: tz }, elev, 0.6, 0);
    angSigma += 0.012;
    speedSigma += 0.03;
    if (assist === 'manual' || !target) {
      const s = 0.85 + power * 0.3;
      sol = { ...sol, vx: sol.vx * s, vy: sol.vy * s, vz: sol.vz * s };
    }
  } else {
    let arrive = kind === 'through' ? 4 + d * 0.06 : 7.5 + d * 0.1;
    if (assist === 'semi') arrive = kind === 'through' ? 2.5 + power * 4 : 4.5 + power * 7;
    if (driven) arrive = kind === 'through' ? 8 + d * 0.12 : 12 + d * 0.16; // pase tenso (R1 + ✕)
    let v0 = groundPassSpeed(d, arrive);
    if (assist === 'manual' || !target) v0 = groundPassSpeed(d * (0.9 + power * 0.25), driven ? 11 : 5);
    v0 = Math.min(v0, (driven ? 15 : 12) + pas * (driven ? 0.2 : 0.17));
    if (driven) {
      angSigma *= 1.2;
      speedSigma *= 1.2;
    }
    if (fromHands) v0 = Math.min(v0, 18);
    sol = { vx: Math.cos(ang) * v0, vy: fromHands ? 1.5 : 0, vz: Math.sin(ang) * v0, wx: 0, wy: 0, wz: 0, t: 0 };
  }
  sol = applyError(sol, angSigma, speedSigma, m.rng);
  if (fromHands && kind !== 'lob') kk = 'throw';
  if (fromHands) m.setAnim(p, kind === 'lob' ? Anim.Kick : Anim.Throw, 0.5, 0.3);
  kickBall(m, p, sol, kk, power, target ? target.i : -1);
}

export function doCross(m: Match, p: SimPlayer, power: number, dx: number, dz: number, low = false) {
  const b = m.ball;
  const dirA = m.attackDir(p.team);
  const gx = m.oppGoalX(p.team);
  // objetivo: compañero mejor situado en el área o zona de remate
  let best: SimPlayer | null = null;
  let bestS = 1e9;
  for (const t of m.teamPlayers(p.team)) {
    if (t === p || t.role === 'GK') continue;
    const depth = (gx - t.x) * dirA;
    if (depth < 0 || depth > 18 || Math.abs(t.z) > 16) continue;
    let open = 99;
    for (const o of m.players) if (o.team !== p.team) open = Math.min(open, dist(o.x, o.z, t.x, t.z));
    const s = Math.abs(depth - 8) * 0.2 + Math.abs(t.z) * 0.08 - Math.min(open, 5) * 0.3;
    if (s < bestS) {
      bestS = s;
      best = t;
    }
  }
  const sideZ = Math.sign(b.z) || 1;
  // el stick decide primer o segundo palo
  let tz = -sideZ * 2.5;
  if (Math.abs(dz) > 0.4) tz = Math.sign(dz) === sideZ ? sideZ * 2 : -sideZ * 4;
  let tx = gx - dirA * (7 + power * 4);
  if (best) {
    tx = best.x + best.vx * 0.5;
    tz = best.z + best.vz * 0.5;
  }
  const from = { x: b.x, y: Math.max(b.y, BALL_R), z: b.z };
  const vzSign = Math.sign(tz - b.z) || 1;
  const spin = 9 * vzSign * dirA; // centro con rosca hacia la portería
  let sol = solveLob(from, { x: tx, z: tz }, low ? 12 : 21, 1.4, spin);
  sol = applyError(sol, 0.02 + (1 - p.attrs.pas / 100) * 0.05 + pressure(m, p) * 0.02, 0.04 + (1 - p.attrs.pas / 100) * 0.05, m.rng);
  kickBall(m, p, sol, 'cross', power, best ? best.i : -1);
}

// ---------------- Disparos ----------------
export function doShot(
  m: Match,
  p: SimPlayer,
  power: number,
  dx: number,
  dz: number,
  finesse: boolean,
  assist: AssistLevel,
  header = false,
  volley = false,
  powerShot = false,
) {
  const b = m.ball;
  const dirA = m.attackDir(p.team);
  const gx = m.oppGoalX(p.team);
  const from = { x: b.x, y: Math.max(b.y, BALL_R), z: b.z };
  const distGoal = Math.hypot(gx - b.x, b.z);
  const toGoal = Math.atan2(-b.z, gx - b.x);
  let stickAng = Math.hypot(dx, dz) > 0.3 ? Math.atan2(dz, dx) : toGoal;
  let aimZ: number;
  const edge = GOAL.halfW - 0.45;
  if (assist === 'manual') {
    const t = (gx - b.x) / (Math.cos(stickAng) || 1e-3);
    aimZ = Math.cos(stickAng) * dirA > 0.05 ? b.z + Math.sin(stickAng) * t : b.z + Math.sign(Math.sin(stickAng)) * 30;
  } else {
    const rel = wrapAngle(stickAng - toGoal);
    if (Math.hypot(dx, dz) < 0.3 || Math.abs(rel) < 0.08) {
      aimZ = Math.abs(b.z) > 3 ? -Math.sign(b.z) * edge : (m.rng.chance(0.5) ? 1 : -1) * edge;
    } else if (assist === 'asistido') {
      aimZ = Math.sign(rel) * Math.sign(Math.cos(toGoal)) * edge;
    } else {
      aimZ = clamp(Math.tan(rel) * distGoal * Math.sign(Math.cos(toGoal)), -GOAL.halfW - 1, GOAL.halfW + 1);
    }
  }
  const sho = p.attrs.sho;
  let speed: number;
  let ty: number;
  if (header) {
    speed = 10 + power * 5 + p.attrs.phy * 0.03;
    ty = 0.4 + m.rng.float() * 1.2;
  } else if (finesse) {
    speed = 15 + power * 8 + sho * 0.035;
    ty = 0.9 + power * 0.7;
  } else {
    speed = 15 + power * (9 + sho * 0.11);
    ty = 0.3 + power * 1.05;
  }
  if (volley) speed += 2;
  if (powerShot) {
    // tiro potente (L1 + R1 + ◯): más rápido y raso, menos preciso
    speed += 5 + p.attrs.phy * 0.02;
    ty = 0.3 + power * 0.65;
  }
  speed = Math.min(speed, powerShot ? 37 : 34);
  const pr = pressure(m, p);
  let angSigma = 0.006 + (1 - sho / 100) * 0.06 + pr * 0.022 + Math.max(0, power - 0.85) * 0.12 + bodyPenalty(p, toGoal);
  if (volley) angSigma += 0.025;
  if (header) angSigma += 0.02;
  if (finesse) angSigma *= 0.75;
  if (powerShot) angSigma *= 1.3;
  if (isAI(m, p)) angSigma *= m.diff.err;
  let ySigma = 0.18 + Math.max(0, power - 0.78) * 2.2 + (volley ? 0.45 : 0);
  const zErr = m.rng.gauss() * angSigma * distGoal;
  const yErr = Math.abs(m.rng.gauss()) * ySigma * (power > 0.8 ? 1 : 0.5) * (m.rng.chance(0.8) ? 1 : -0.6);
  const target = { x: gx + dirA * 0.3, y: clamp(ty + yErr, 0.12, 6), z: aimZ + zErr };
  const spin = finesse ? 11 * Math.sign(aimZ || 1) * dirA : (m.rng.float() - 0.5) * 3;
  const sol = solveShot(from, target, speed, spin);
  kickBall(m, p, sol, header ? 'header' : 'shot', power);
  // un cabezazo a puerta cuenta como disparo
  if (header) {
    m.ball.kickKind = 'shot';
    m.ball.shotTeam = p.team;
    m.stats.shots[p.team]++;
  }
}

/** Vaselina (L1 + ◯): balón por encima del portero que cae bajo el larguero. */
export function doChip(m: Match, p: SimPlayer, power: number, dx: number, dz: number, assist: AssistLevel) {
  const b = m.ball;
  const gx = m.oppGoalX(p.team);
  const toGoal = Math.atan2(-b.z, gx - b.x);
  let aimZ = 0;
  if (Math.hypot(dx, dz) > 0.3) {
    const rel = wrapAngle(Math.atan2(dz, dx) - toGoal);
    aimZ = clamp(Math.sin(rel) * 6 * Math.sign(Math.cos(toGoal)), -2.6, 2.6);
  }
  const distGoal = Math.hypot(gx - b.x, b.z);
  const err = (0.02 + (1 - p.attrs.sho / 100) * 0.05 + pressure(m, p) * 0.02) * (assist === 'manual' ? 1.2 : 1);
  const tz = aimZ + m.rng.gauss() * err * distGoal;
  const elev = clamp(32 + distGoal * 0.6 + power * 6, 34, 55);
  let sol = solveLob({ x: b.x, y: Math.max(b.y, BALL_R), z: b.z }, { x: gx, z: tz }, elev, 1.2 + (power - 0.5) * 1.4, 0);
  sol = applyError(sol, 0.004, 0.03 + Math.max(0, power - 0.7) * 0.15, m.rng);
  kickBall(m, p, sol, 'shot', power);
  m.emit({ k: 'skill', p: p.i, name: 'Vaselina' });
}

export function doClear(m: Match, p: SimPlayer, dx: number, dz: number, header = false) {
  const b = m.ball;
  const dirA = m.attackDir(p.team);
  let ang = Math.hypot(dx, dz) > 0.3 ? Math.atan2(dz, dx) : Math.atan2(Math.sign(b.z || 1) * 0.6, dirA);
  // nunca despejar hacia la propia portería
  if (Math.cos(ang) * dirA < 0.2) ang = Math.atan2(Math.sign(Math.sin(ang) || b.z || 1) * 0.8, dirA * 0.6);
  const len = header ? 14 + m.rng.float() * 8 : 35 + m.rng.float() * 15;
  const [tx, tz] = clampToPitch(b.x + Math.cos(ang) * len, b.z + Math.sin(ang) * len);
  let sol = header
    ? solveLob({ x: b.x, y: b.y, z: b.z }, { x: tx, z: tz }, 25, 0.5, 0)
    : solveLob({ x: b.x, y: Math.max(b.y, BALL_R), z: b.z }, { x: tx, z: tz }, 38, 0.5, 0);
  sol = applyError(sol, 0.12, 0.08, m.rng);
  kickBall(m, p, sol, header ? 'header' : 'clear', 1);
}

// ---------------- Acciones por botón ----------------
export function executeButton(
  m: Match,
  p: SimPlayer,
  btn: Btn,
  power: number,
  dx: number,
  dz: number,
  finesse: boolean,
  _oneTouch: boolean,
  header = false,
  l1 = false,
) {
  if (m.phase === 'restart' && m.restart && m.restart.taker === p.i) {
    takeRestart(m, p, btn, power, dx, dz, finesse, l1);
    return;
  }
  if (m.phase !== 'play') return;
  const b = m.ball;
  const prefs = m.humans[p.team].prefs;
  const isHuman = m.isHumanCtrl(p);
  const passAssist: AssistLevel = isHuman ? prefs.pass : 'asistido';
  const shotAssist: AssistLevel = isHuman ? prefs.shot : 'asistido';
  const inAir = b.y > 0.95;
  const volley = !inAir && b.y > 0.35;
  const isHeader = header || inAir;
  if (b.held && b.owner === p.i) {
    // portero con el balón en las manos
    if (btn === 'circle' || btn === 'triangle') doPass(m, p, 'lob', Math.max(power, 0.7), dx, dz, passAssist, undefined, true);
    else doPass(m, p, 'ground', power, dx, dz, passAssist, undefined, true);
    return;
  }
  const dirA = m.attackDir(p.team);
  const attThird = b.x * dirA > PITCH.halfL - 32;
  const crossZone = attThird && Math.abs(b.z) > 12.5;
  const ownArea = m.inOwnArea(p.team, b.x, b.z, 2);
  const r1 = finesse;
  switch (btn) {
    case 'square': // disparo (◯ en el mando)
      if (isHeader) doShot(m, p, power, dx, dz, false, shotAssist, true);
      else if (l1 && r1) doShot(m, p, power, dx, dz, false, shotAssist, false, volley, true); // tiro potente
      else if (l1) doChip(m, p, power, dx, dz, shotAssist); // vaselina
      else doShot(m, p, power, dx, dz, r1, shotAssist, false, volley); // R1: tiro de calidad
      break;
    case 'cross': // pase raso (✕)
      if (isHeader) {
        if (ownArea) doClear(m, p, dx, dz, true);
        else doHeaderPass(m, p, dx, dz, passAssist);
      } else doPass(m, p, 'ground', power, dx, dz, passAssist, undefined, false, r1); // R1: pase tenso
      break;
    case 'triangle': // pase al hueco (△)
      if (isHeader) doHeaderPass(m, p, dx, dz, passAssist);
      else if (l1) doPass(m, p, 'lobthrough', power, dx, dz, passAssist, undefined, false, r1); // L1: bombeado
      else doPass(m, p, 'through', power, dx, dz, passAssist, undefined, false, r1);
      break;
    case 'circle': // centro / pase largo (▢)
      if (ownArea || (isHeader && (b.x - m.ownGoalX(p.team)) * dirA < 30)) doClear(m, p, dx, dz, isHeader);
      else if (isHeader) doHeaderPass(m, p, dx, dz, passAssist);
      else if (crossZone || (l1 && b.x * dirA > 0)) doCross(m, p, power, dx, dz, r1); // L1: centro temprano · R1: centro tenso
      else doPass(m, p, 'lob', power, dx, dz, passAssist, undefined, false, r1); // R1: pase largo tenso
      break;
  }
}

function doHeaderPass(m: Match, p: SimPlayer, dx: number, dz: number, assist: AssistLevel) {
  const t = findPassTarget(m, p, dx, dz, 'lob', assist === 'manual' ? 'semi' : assist) ?? findPassTarget(m, p, dx, dz, 'ground', 'asistido');
  const b = m.ball;
  let tx: number;
  let tz: number;
  if (t) {
    tx = t.x;
    tz = t.z;
  } else {
    const a = Math.hypot(dx, dz) > 0.3 ? Math.atan2(dz, dx) : p.rot;
    tx = b.x + Math.cos(a) * 12;
    tz = b.z + Math.sin(a) * 12;
  }
  // cabezazo hacia abajo, al pie del compañero
  const dd = dist(b.x, b.z, tx, tz);
  let sol = dd > 14 ? solveLob({ x: b.x, y: b.y, z: b.z }, { x: tx, z: tz }, 12, 0.2, 0) : solveShot({ x: b.x, y: b.y, z: b.z }, { x: tx, y: 0.15, z: tz }, clamp(5 + dd * 0.45, 6, 13), 0);
  sol = applyError(sol, 0.06, 0.08, m.rng);
  kickBall(m, p, sol, 'header', 0.5, t ? t.i : -1);
}

// ---------------- Balón a balón suelto ----------------
export function looseBall(m: Match, owner: SimPlayer, by: SimPlayer | null, speed: number) {
  const b = m.ball;
  let ang: number;
  if (by) ang = Math.atan2(owner.z - by.z, owner.x - by.x) + m.rng.range(-0.8, 0.8);
  else ang = owner.rot + m.rng.range(-1, 1);
  b.owner = -1;
  b.held = false;
  b.vx = Math.cos(ang) * speed + owner.vx * 0.3;
  b.vz = Math.sin(ang) * speed + owner.vz * 0.3;
  b.vy = 0.8;
  b.lastTouch = by ? by.i : owner.i;
  b.lastTeam = by ? by.team : owner.team;
  b.kickKind = 'deflect';
  b.passTarget = -1;
  owner.kickCd = 0.45;
  if (by) by.kickCd = 0.08;
}

// ---------------- Defensa ----------------
export function attemptTackle(m: Match, p: SimPlayer) {
  if (p.tackleCd > 0 || p.lock > 0 || m.phase !== 'play') return;
  m.setAnim(p, Anim.Tackle, 0.45, 0.3);
  p.tackleCd = 0.75;
  const b = m.ball;
  const carrier = b.owner >= 0 ? m.players[b.owner] : null;
  const d = dist(p.x, p.z, b.x, b.z);
  const toBall = Math.atan2(b.z - p.z, b.x - p.x);
  if (Math.abs(wrapAngle(toBall - p.rot)) > 1.5 && d > 0.6) {
    m.emit({ k: 'tackle', p: p.i, ok: 0 });
    return;
  }
  if (carrier && carrier.team !== p.team && !b.held && d < 1.7) {
    const behind = Math.abs(wrapAngle(Math.atan2(p.z - carrier.z, p.x - carrier.x) - carrier.rot)) > 2.3;
    const aiBonus = m.isHumanCtrl(p) ? 0 : m.diff.tackle;
    const succ = clamp(
      0.5 + (p.attrs.def - carrier.attrs.dri) * 0.013 + (carrier.mode === 3 ? -0.18 : 0) + aiBonus - (d > 1.3 ? 0.15 : 0) - (carrier.spinT > 0 ? 0.45 : 0) - (p.unbalT > 0 ? 0.3 : 0),
      0.05,
      0.9,
    );
    if (behind && m.rng.chance(0.5)) {
      Rules.foul(m, p, carrier);
      return;
    }
    if (m.rng.chance(succ)) {
      m.stats.tackles[p.team]++;
      m.emit({ k: 'tackle', p: p.i, ok: 1 });
      Rules.onTouch(m, p);
      if (m.phase !== 'play') return;
      if (m.rng.chance(0.55)) {
        b.owner = -1;
        m.gainPossession(p, false);
      } else looseBall(m, carrier, p, 3.5 + m.rng.float() * 2);
      if (m.rng.chance(0.3)) m.setAnim(carrier, Anim.Stumble, 0.5, 0.35);
    } else {
      m.emit({ k: 'tackle', p: p.i, ok: 0 });
      m.setAnim(p, Anim.Stumble, 0.55, 0.45);
      if (m.rng.chance(0.1)) Rules.foul(m, p, carrier);
    }
  } else if (b.owner < 0 && d < 1.5 && b.y < 0.7) {
    // toque al balón suelto
    Rules.onTouch(m, p);
    if (m.phase !== 'play') return;
    const s = 6 + m.rng.float() * 2;
    kickBall(m, p, { vx: Math.cos(p.rot) * s, vy: 0.5, vz: Math.sin(p.rot) * s, wx: 0, wy: 0, wz: 0, t: 0 }, 'tackle', 0.3);
  } else {
    m.emit({ k: 'tackle', p: p.i, ok: 0 });
  }
}

export function startSlide(m: Match, p: SimPlayer, dx: number, dz: number) {
  if (p.tackleCd > 0 || p.lock > 0 || m.phase !== 'play') return;
  let a = p.rot;
  if (Math.hypot(dx, dz) > 0.3) a = Math.atan2(dz, dx);
  p.rot = a;
  p.slideX = Math.cos(a);
  p.slideZ = Math.sin(a);
  p.slideDone = false;
  m.setAnim(p, Anim.Slide, 0.95, 0.9);
  p.tackleCd = 1.3;
}

export function checkSlides(m: Match) {
  const b = m.ball;
  for (const p of m.players) {
    if (p.anim !== Anim.Slide || p.slideDone || p.animT > 0.65) continue;
    const fx = p.x + p.slideX * 0.85;
    const fz = p.z + p.slideZ * 0.85;
    const carrier = b.owner >= 0 ? m.players[b.owner] : null;
    if (b.y < 0.55 && dist(fx, fz, b.x, b.z) < 0.85 && !(carrier && carrier.team === p.team) && !b.held) {
      if (carrier && carrier.spinT > 0 && m.rng.chance(0.6)) {
        p.slideDone = true; // la ruleta esquiva la entrada
        continue;
      }
      p.slideDone = true;
      m.stats.tackles[p.team]++;
      m.emit({ k: 'tackle', p: p.i, ok: 1 });
      Rules.onTouch(m, p);
      if (m.phase !== 'play') return;
      const s = 6 + m.rng.float() * 2;
      const prevOwner = carrier;
      b.owner = -1;
      b.held = false;
      b.vx = p.slideX * s + m.rng.range(-1.5, 1.5);
      b.vz = p.slideZ * s + m.rng.range(-1.5, 1.5);
      b.vy = 0.6;
      b.lastTouch = p.i;
      b.lastTeam = p.team;
      b.kickKind = 'tackle';
      b.passTarget = -1;
      if (prevOwner) {
        prevOwner.kickCd = 0.4;
        if (m.rng.chance(0.35)) m.setAnim(prevOwner, Anim.Fall, 0.9, 0.9);
      }
      continue;
    }
    for (const o of m.players) {
      if (o.team === p.team || o.anim === Anim.Fall) continue;
      if (dist(fx, fz, o.x, o.z) < 0.7 || dist(p.x, p.z, o.x, o.z) < 0.6) {
        p.slideDone = true;
        Rules.foul(m, p, o);
        return;
      }
    }
  }
}

// ---------------- Filigranas ----------------
export type SkillKind = 'flick' | 'roll' | 'stepover' | 'roulette';

/** Los rivales cercanos quedan desequilibrados (entran peor y reaccionan más tarde). */
function unbalance(m: Match, p: SimPlayer, radius: number, t: number) {
  for (const o of m.players) {
    if (o.team === p.team) continue;
    if (dist(o.x, o.z, p.x, p.z) < radius) o.unbalT = Math.max(o.unbalT, t * (1.15 - o.attrs.def / 200) * (0.6 + p.attrs.dri / 250));
  }
}

function knock(m: Match, p: SimPlayer, a: number, s: number, burst: number, vy = 0) {
  const b = m.ball;
  b.owner = -1;
  b.vx = Math.cos(a) * s + p.vx * 0.4;
  b.vz = Math.sin(a) * s + p.vz * 0.4;
  b.vy = vy;
  if (vy > 0) b.y = Math.max(b.y, 0.4);
  b.lastTouch = p.i;
  b.lastTeam = p.team;
  b.kickKind = 'touch';
  b.passTarget = -1;
  p.kickCd = vy > 0 ? 0.35 : 0.14;
  p.vx += Math.cos(a) * burst;
  p.vz += Math.sin(a) * burst;
}

/**
 * Filigranas con el stick derecho (estilo FIFA):
 * - toque (flick) adelante: toque largo · a un lado: regate lateral · atrás: arrastre
 * - lado y lado contrario rápido: elástica · atrás y adelante rápido: sombrero
 * - media vuelta del stick: bicicleta · vuelta completa: ruleta · mantener a un lado: pisada
 */
export function skillMove(m: Match, p: SimPlayer, kind: SkillKind, dx: number, dz: number, px?: number, pz?: number) {
  const b = m.ball;
  if (b.owner !== p.i || b.held || p.lock > 0) return;
  const a = Math.atan2(dz, dx);
  const rel = (x: number, z: number) => wrapAngle(Math.atan2(z, x) - p.rot);
  const q = p.attrs.dri / 100;
  const say = (name: string) => m.emit({ k: 'skill', p: p.i, name });
  if (kind === 'roulette') {
    m.setAnim(p, Anim.Spin, 0.6, 0.6);
    p.spinT = 0.5 + q * 0.25;
    const s = 2.4 + q * 1.8;
    p.rot = a;
    p.vx = Math.cos(a) * s;
    p.vz = Math.sin(a) * s;
    unbalance(m, p, 2.6, 0.5);
    say('Ruleta');
    return;
  }
  if (kind === 'stepover') {
    m.setAnim(p, Anim.StepOver, 0.55, 0.45);
    const side = Math.sign(rel(dx, dz)) || 1;
    const sp = Math.hypot(p.vx, p.vz) * 0.5;
    const la = p.rot + side * Math.PI * 0.5;
    p.vx = Math.cos(p.rot) * sp + Math.cos(la) * 1.4;
    p.vz = Math.sin(p.rot) * sp + Math.sin(la) * 1.4;
    unbalance(m, p, 4, 0.75);
    say('Bicicleta');
    return;
  }
  if (kind === 'roll') {
    const side = rel(dx, dz) > 0 ? 1 : -1;
    const la = p.rot + side * Math.PI * 0.5;
    m.setAnim(p, Anim.Roll, 0.5, 0.45);
    const s = 2.2 + q * 1.2;
    p.vx = Math.cos(la) * s;
    p.vz = Math.sin(la) * s;
    unbalance(m, p, 2.5, 0.35);
    say('Pisada');
    return;
  }
  // toques rápidos y combinaciones de dos toques
  if (px !== undefined && pz !== undefined) {
    const r0 = rel(px, pz);
    const r1 = rel(dx, dz);
    if (Math.abs(r0) > 2.2 && Math.abs(r1) < 0.9) {
      m.setAnim(p, Anim.Rainbow, 0.5, 0.25);
      knock(m, p, p.rot, 5 + q * 2, 0.8, 5.2);
      unbalance(m, p, 3, 0.55);
      say('Sombrero');
      return;
    }
    if (Math.abs(r0) > 0.5 && Math.abs(r0) < 2.6 && Math.abs(r1) > 0.5 && Math.abs(r1) < 2.6 && Math.sign(r0) !== Math.sign(r1)) {
      m.setAnim(p, Anim.Skill, 0.4, 0.1);
      knock(m, p, a, 4.6 + q * 2.2, 2.2);
      unbalance(m, p, 3.5, 0.65);
      say('Elástica');
      return;
    }
  }
  const r = Math.abs(rel(dx, dz));
  m.setAnim(p, Anim.Skill, 0.38, 0.1);
  if (r > 2.4) {
    // arrastre hacia atrás (cambio de dirección)
    p.rot = wrapAngle(p.rot + Math.PI);
    p.vx *= 0.1;
    p.vz *= 0.1;
    say('Arrastre');
    return;
  }
  knock(m, p, a, 4 + p.attrs.dri * 0.025, 1.6);
  if (r < 0.6) say('Toque largo');
  else {
    unbalance(m, p, 2.2, 0.3);
    say('Regate lateral');
  }
}

/** Amago de tiro (◯ + ✕) o de pase (▢ + ✕): recorte sin soltar el balón. */
export function feint(m: Match, p: SimPlayer, dx: number, dz: number, name: string) {
  if (m.ball.owner !== p.i || p.lock > 0) return;
  let a: number;
  if (Math.hypot(dx, dz) > 0.3) a = Math.atan2(dz, dx);
  else {
    const opp = m.nearestOpponent(p);
    const away = opp ? Math.sign(wrapAngle(Math.atan2(p.z - opp.z, p.x - opp.x) - p.rot)) || 1 : 1;
    a = p.rot + away * 1.2;
  }
  m.setAnim(p, Anim.Kick, 0.3, 0.12);
  p.rot = a;
  const s = Math.max(2.5, Math.hypot(p.vx, p.vz) * 0.6);
  p.vx = Math.cos(a) * s;
  p.vz = Math.sin(a) * s;
  unbalance(m, p, 3.2, 0.6);
  m.emit({ k: 'skill', p: p.i, name });
}

// ---------------- Jugadas a balón parado ----------------
export function takeRestart(m: Match, p: SimPlayer, btn: Btn, power: number, dx: number, dz: number, finesse: boolean, l1 = false) {
  const r = m.restart;
  if (!r || r.taker !== p.i) return;
  if (r.t < 0.7) return; // aún colocándose
  const b = m.ball;
  b.owner = -1;
  b.held = false;
  m.phase = 'play';
  m.phaseT = 0;
  const kind = r.kind;
  m.restart = null;
  for (const pl of m.players) pl.lock = 0;
  const human = m.isHumanCtrl(p);
  const prefs = m.humans[p.team].prefs;
  const passAssist: AssistLevel = human ? (prefs.pass === 'manual' ? 'semi' : prefs.pass) : 'asistido';
  switch (kind) {
    case 'kickoff': {
      // pase hacia atrás/lateral a un compañero cercano
      const mates = m.teamPlayers(p.team).filter((t) => t !== p && t.role !== 'GK');
      mates.sort((a, c) => dist(a.x, a.z, b.x, b.z) - dist(c.x, c.z, b.x, b.z));
      const t = btn === 'cross' || !human ? (findPassTarget(m, p, dx, dz, 'ground', 'asistido') ?? mates[0]) : null;
      if (btn === 'square' && human) doShot(m, p, power, dx, dz, false, 'semi');
      else if (btn === 'circle' && human) doPass(m, p, 'lob', power, dx, dz, passAssist);
      else doPass(m, p, 'ground', 0.4, dx, dz, 'asistido', t ?? mates[0]);
      break;
    }
    case 'throwin': {
      b.y = 2.1;
      const target = findPassTarget(m, p, dx, dz, 'lob', 'asistido') ?? findPassTarget(m, p, dx, dz, 'ground', 'asistido');
      const ang = Math.hypot(dx, dz) > 0.3 ? Math.atan2(dz, dx) : p.rot;
      const len = btn === 'circle' ? 18 + power * 12 : 9 + power * 6;
      let tx = b.x + Math.cos(ang) * len;
      let tz = b.z + Math.sin(ang) * len;
      if (target && dist(target.x, target.z, b.x, b.z) < (btn === 'circle' ? 32 : 22)) {
        tx = target.x + target.vx * 0.4;
        tz = target.z + target.vz * 0.4;
      }
      [tx, tz] = clampToPitch(tx, tz);
      let sol = solveLob({ x: b.x, y: 2.1, z: b.z }, { x: tx, z: tz }, 18, 0.6, 0);
      sol = applyError(sol, 0.04, 0.05, m.rng);
      kickBall(m, p, sol, 'throw', power, target ? target.i : -1);
      break;
    }
    case 'corner':
      if (btn === 'cross' || btn === 'triangle') doPass(m, p, 'ground', 0.4, dx, dz, 'asistido');
      else doCross(m, p, Math.max(0.6, power), dx, dz, btn === 'square');
      break;
    case 'goalkick':
      if (btn === 'cross') doPass(m, p, 'ground', power, dx, dz, 'asistido');
      else doPass(m, p, 'lob', Math.max(0.75, power), dx, dz, 'asistido');
      break;
    case 'freekick': {
      const dGoal = Math.hypot(m.oppGoalX(p.team) - b.x, b.z);
      if (btn === 'square' && dGoal < 38) {
        if (l1 && finesse) doShot(m, p, power, dx, dz, false, human ? (prefs.shot === 'manual' ? 'manual' : 'semi') : 'asistido', false, false, true);
        else doShot(m, p, power, dx, dz, true, human ? (prefs.shot === 'manual' ? 'manual' : 'semi') : 'asistido');
      }
      else if (btn === 'circle') {
        const attThird = b.x * m.attackDir(p.team) > 15;
        if (attThird) doCross(m, p, Math.max(power, 0.6), dx, dz);
        else doPass(m, p, 'lob', power, dx, dz, passAssist);
      } else if (btn === 'triangle') doPass(m, p, 'through', power, dx, dz, passAssist);
      else doPass(m, p, 'ground', power, dx, dz, passAssist);
      break;
    }
    case 'penalty':
      if (l1 && !finesse) doChip(m, p, Math.max(0.35, power), dx, dz, 'semi'); // penalti a lo Panenka
      else doShot(m, p, Math.max(0.35, power), dx, dz, finesse, human ? 'semi' : 'asistido', false, false, l1 && finesse);
      m.ai.penaltyDive();
      break;
  }
  // saques sin fuera de juego
  if (kind === 'throwin' || kind === 'corner' || kind === 'goalkick') m.offside = null;
}

export { AREA };
