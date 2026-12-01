// MatchRules: goles, fueras de banda, córners, saques de puerta, faltas, penaltis,
// fuera de juego, descanso y final.
import { AREA, Anim, BALL_R, CENTER_RADIUS, GOAL, PENALTY_SPOT, PITCH } from '../shared/constants';
import { goalCrossed } from '../shared/BallPhysics';
import type { RestartKind } from '../shared/protocol';
import type { Match } from './MatchManager';
import { KickKind, SimPlayer, clamp, dist } from './entities';

const other = (t: 0 | 1): 0 | 1 => (t === 0 ? 1 : 0);

// ---------------- Saque inicial ----------------
export function setupKickoff(m: Match, team: 0 | 1) {
  const b = m.ball;
  Object.assign(b, { x: 0, y: BALL_R, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, owner: -1, held: false, passTarget: -1, kickKind: null });
  m.offside = null;
  m.outT = -1;
  m.pendingRestart = null;
  for (const p of m.players) {
    const t = m.ai.kickoffPosition(p, team);
    p.x = t.x;
    p.z = t.z;
    p.vx = p.vz = 0;
    p.rot = m.attackDir(p.team) > 0 ? 0 : Math.PI;
    p.anim = Anim.Idle;
    p.lock = 0;
    p.pending = null;
    p.tx = p.x;
    p.tz = p.z;
  }
  // sacador: delantero más adelantado del equipo
  const mates = m.teamPlayers(team).filter((p) => p.role !== 'GK');
  mates.sort((a, c) => dist(a.x, a.z, 0, 0) - dist(c.x, c.z, 0, 0));
  const taker = mates[0];
  taker.x = -m.attackDir(team) * 0.45;
  taker.z = 0.1;
  b.owner = taker.i;
  m.restart = { kind: 'kickoff', team, x: 0, z: 0, taker: taker.i, t: 0 };
  m.phase = 'restart';
  m.phaseT = 0;
  m.controller.onRestart();
  m.emit({ k: 'whistle', n: 1 });
}

export function startSecondHalf(m: Match) {
  m.half = 2;
  m.clock = 2700;
  for (const p of m.players) p.stamina = Math.min(1, p.stamina + 0.3);
  setupKickoff(m, other(m.firstKickoff));
}

// ---------------- Reloj ----------------
export function checkClock(m: Match) {
  const limit = m.half === 1 ? 2700 : 5400;
  if (m.clock < limit) return;
  // no cortar una jugada peligrosa ni un penalti
  if (m.phase === 'restart' && m.restart?.kind === 'penalty') return;
  const b = m.ball;
  if (m.phase === 'play' && m.clock < limit + 120) {
    const sp = Math.hypot(b.vx, b.vz);
    const nearGoal = PITCH.halfL - Math.abs(b.x) < 30;
    if (b.owner < 0 && sp > 10 && nearGoal) return;
    if (m.outT >= 0) return;
  }
  m.clock = limit;
  if (m.half === 1) {
    m.phase = 'halftime';
    m.phaseT = 0;
    m.restart = null;
    m.emit({ k: 'whistle', n: 2 });
    m.emit({ k: 'half' });
  } else {
    m.phase = 'fulltime';
    m.phaseT = 0;
    m.restart = null;
    m.emit({ k: 'whistle', n: 3 });
    m.emit({ k: 'full' });
  }
}

// ---------------- Balón: gol y fuera ----------------
export function checkBall(m: Match) {
  const b = m.ball;
  const side = goalCrossed(b.prevX, b);
  if (side !== 0) {
    const scoring: 0 | 1 = m.attackDir(0) === side ? 0 : 1;
    scoreGoal(m, scoring);
    return;
  }
  if (m.outT >= 0) return;
  if (Math.abs(b.z) > PITCH.halfW + BALL_R) {
    const team: 0 | 1 = b.lastTeam === 0 ? 1 : 0;
    stoppage(m, 'throwin', team, clamp(b.x, -PITCH.halfL + 0.5, PITCH.halfL - 0.5), Math.sign(b.z) * (PITCH.halfW + 0.15), 0.8);
    return;
  }
  if (Math.abs(b.x) > PITCH.halfL + BALL_R) {
    const sx = Math.sign(b.x);
    const defending: 0 | 1 = Math.sign(m.ownGoalX(0)) === sx ? 0 : 1;
    if (b.lastTeam === defending) {
      const att = other(defending);
      m.stats.corners[att]++;
      stoppage(m, 'corner', att, sx * (PITCH.halfL - 0.35), (Math.sign(b.z) || 1) * (PITCH.halfW - 0.35), 1.0);
    } else {
      stoppage(m, 'goalkick', defending, sx * (PITCH.halfL - 5.5), (Math.sign(b.z) || 1) * 5, 1.0);
    }
  }
}

function stoppage(m: Match, kind: RestartKind, team: 0 | 1, x: number, z: number, delay: number) {
  m.outT = delay;
  m.pendingRestart = { kind, team, x, z };
  m.emit({ k: 'whistle', n: 1 });
  m.emit({ k: 'out', kind, team });
  m.ball.passTarget = -1;
}

function scoreGoal(m: Match, team: 0 | 1) {
  const b = m.ball;
  m.score[team]++;
  const og = b.lastTeam >= 0 && b.lastTeam !== team;
  const scorer = b.lastTouch >= 0 ? m.players[b.lastTouch] : null;
  if (b.shotTeam === team && !b.shotCounted) {
    m.stats.onTarget[team]++;
    b.shotCounted = true;
  }
  m.scorers.push({ team, name: scorer ? scorer.short : '—', min: Math.min(90, m.minute), og });
  m.emit({ k: 'goal', team, scorer: scorer ? scorer.i : -1, min: Math.min(90, m.minute), ...(og ? { og: 1 as const } : {}) });
  m.phase = 'goal';
  m.phaseT = 0;
  m.lastConceded = other(team);
  m.outT = -1;
  m.pendingRestart = null;
  m.offside = null;
  b.passTarget = -1;
  if (scorer && !og) m.setAnim(scorer, Anim.Celebrate, 3.4, 0);
  m.ai.onGoal(team, scorer && !og ? scorer : null);
}

// ---------------- Reanudaciones ----------------
export function beginRestart(m: Match, kind: RestartKind, team: 0 | 1, x: number, z: number) {
  if (m.phase !== 'play') return;
  const b = m.ball;
  Object.assign(b, { x, y: BALL_R, z, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, held: false, passTarget: -1, kickKind: null });
  m.offside = null;
  m.outT = -1;
  m.pendingRestart = null;
  for (const p of m.players) {
    p.pending = null;
    if (p.anim === Anim.Fall || p.anim === Anim.Slide || p.anim === Anim.Dive) {
      m.setAnim(p, Anim.GetUp, 0.6, 0.6);
    }
  }
  const taker = chooseTaker(m, kind, team, x, z);
  m.ai.arrangeSetPiece(kind, team, x, z, taker);
  placeTaker(m, kind, team, taker, x, z);
  b.owner = taker.i;
  m.restart = { kind, team, x, z, taker: taker.i, t: 0 };
  m.phase = 'restart';
  m.phaseT = 0;
  m.controller.onRestart();
}

function chooseTaker(m: Match, kind: RestartKind, team: 0 | 1, x: number, z: number): SimPlayer {
  const mates = m.teamPlayers(team);
  if (kind === 'goalkick') return m.gk(team);
  if (kind === 'penalty') return [...mates].filter((p) => p.role !== 'GK').sort((a, c) => c.attrs.sho - a.attrs.sho)[0];
  if (kind === 'freekick') {
    const dGoal = Math.hypot(m.oppGoalX(team) - x, z);
    if (dGoal < 32) return [...mates].filter((p) => p.role !== 'GK').sort((a, c) => c.attrs.sho + c.attrs.pas - (a.attrs.sho + a.attrs.pas))[0];
    if (m.inOwnArea(team, x, z, 0)) return m.gk(team);
  }
  if (kind === 'corner') return [...mates].filter((p) => p.role !== 'GK').sort((a, c) => c.attrs.pas - a.attrs.pas)[0];
  let best = mates[1];
  let bd = 1e9;
  for (const p of mates) {
    if (p.role === 'GK') continue;
    const d = dist(p.x, p.z, x, z);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

function placeTaker(m: Match, kind: RestartKind, team: 0 | 1, p: SimPlayer, x: number, z: number) {
  const gx = m.oppGoalX(team);
  let ax: number;
  let az: number;
  if (kind === 'throwin') {
    p.x = x;
    p.z = z + Math.sign(z) * 0.25;
    p.rot = Math.atan2(-Math.sign(z), 0);
    p.vx = p.vz = 0;
    p.anim = Anim.Throw;
    p.animT = 0;
    p.animDur = 99;
    return;
  }
  if (kind === 'goalkick') {
    ax = -m.ownGoalX(team);
    az = 0;
  } else if (kind === 'corner') {
    ax = gx - Math.sign(gx) * 11;
    az = 0;
  } else {
    ax = gx;
    az = 0;
  }
  const a = Math.atan2(az - z, ax - x);
  p.x = x - Math.cos(a) * 0.9;
  p.z = z - Math.sin(a) * 0.9;
  p.rot = a;
  p.vx = p.vz = 0;
  p.anim = Anim.Idle;
}

// ---------------- Fuera de juego ----------------
export function onKick(m: Match, p: SimPlayer, kind: KickKind) {
  if (kind === 'deflect' || kind === 'tackle' || kind === 'save') return;
  const team = p.team;
  const dirA = m.attackDir(team);
  // segundo último defensor (incluido el portero)
  const depths = m.teamPlayers(other(team)).map((o) => o.x * dirA).sort((a, c) => c - a);
  const secondLast = depths[1] ?? 0;
  const ballD = m.ball.x * dirA;
  const line = Math.max(secondLast, ballD, 0);
  const off = new Map<number, { x: number; z: number }>();
  for (const t of m.teamPlayers(team)) {
    if (t === p) continue;
    if (t.x * dirA > line + 0.15) off.set(t.i, { x: t.x, z: t.z });
  }
  m.offside = off.size ? { team, players: off } : null;
}

export function onTouch(m: Match, p: SimPlayer) {
  const o = m.offside;
  if (!o) return;
  if (p.team !== o.team) {
    m.offside = null;
    return;
  }
  const pos = o.players.get(p.i);
  if (pos) {
    m.offside = null;
    m.stats.offsides[p.team]++;
    m.emit({ k: 'offside', p: p.i });
    m.emit({ k: 'whistle', n: 1 });
    m.ball.owner = -1;
    m.ball.vx *= 0.3;
    m.ball.vz *= 0.3;
    m.outT = 0.9;
    m.pendingRestart = { kind: 'freekick', team: other(p.team), x: clamp(pos.x, -PITCH.halfL + 1, PITCH.halfL - 1), z: clamp(pos.z, -PITCH.halfW + 1, PITCH.halfW - 1) };
    return;
  }
  m.offside = null;
}

// ---------------- Faltas ----------------
export function foul(m: Match, offender: SimPlayer, victim: SimPlayer) {
  if (!m.live) return;
  m.stats.fouls[offender.team]++;
  m.setAnim(victim, Anim.Fall, 1.0, 1.0);
  m.emit({ k: 'foul', p: offender.i, v: victim.i });
  m.emit({ k: 'whistle', n: 1 });
  const b = m.ball;
  if (b.owner >= 0) {
    b.owner = -1;
    b.held = false;
    b.vx = victim.vx * 0.4;
    b.vz = victim.vz * 0.4;
  }
  b.passTarget = -1;
  const x = clamp(victim.x, -PITCH.halfL + 0.5, PITCH.halfL - 0.5);
  const z = clamp(victim.z, -PITCH.halfW + 0.5, PITCH.halfW - 0.5);
  m.outT = 1.3;
  if (m.inOwnArea(offender.team, x, z)) {
    const gx = m.ownGoalX(offender.team);
    m.emit({ k: 'penalty', team: victim.team });
    m.pendingRestart = { kind: 'penalty', team: victim.team, x: gx - Math.sign(gx) * PENALTY_SPOT, z: 0 };
  } else {
    m.pendingRestart = { kind: 'freekick', team: victim.team, x, z };
  }
}

export { AREA, CENTER_RADIUS, GOAL };
