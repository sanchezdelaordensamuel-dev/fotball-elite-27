// AIController: posicionamiento táctico, desmarques, apoyos, marcajes, presión, coberturas,
// repliegues, intercepciones, porteros y decisiones con balón de los futbolistas no controlados.
import { AREA, Anim, CENTER_RADIUS, GOAL, PENALTY_SPOT, PITCH } from '../shared/constants';
import { PredPoint, predictBall } from '../shared/BallPhysics';
import { sprintSpeed, wrapAngle } from '../shared/movement';
import type { RestartKind } from '../shared/protocol';
import type { Match } from './MatchManager';
import { SimPlayer, clamp, dist, lerp } from './entities';
import * as Kicks from './Kicks';

const other = (t: 0 | 1): 0 | 1 => (t === 0 ? 1 : 0);

export class AIController {
  interceptTime = new Float32Array(22);
  interceptX = new Float32Array(22);
  interceptZ = new Float32Array(22);
  interceptY = new Float32Array(22);
  private pred: PredPoint[] = [];
  private predTick = -99;
  private decideTick = 0;
  private supportT = new Float32Array(22);
  private supX = new Float32Array(22);
  private supZ = new Float32Array(22);
  private supRole = new Uint8Array(22);
  private thinkT = new Float32Array(22);
  private holdT = 0;
  private lastOwner = -1;
  private celebrate: { team: 0 | 1; scorer: SimPlayer | null } | null = null;
  private shotPlan = new Map<number, { kick: number; t0: number; planned: boolean }>();

  constructor(private m: Match) {}

  // ================= Bucle =================
  update(dt: number) {
    const m = this.m;
    if (m.phase === 'intro' || m.phase === 'halftime' || m.phase === 'fulltime' || m.phase === 'paused') return;
    this.updateIntercepts();
    if (m.phase === 'goal') {
      this.updateCelebration();
      return;
    }
    this.celebrate = null;
    if (m.phase === 'restart') {
      this.updateRestart(dt);
      return;
    }
    // decisiones tácticas a 20 Hz
    if (++this.decideTick % 3 === 0) {
      for (const team of [0, 1] as const) this.decideTeam(team);
    }
    for (const p of m.players) {
      if (m.isHumanCtrl(p)) continue;
      if (p.role === 'GK') this.goalkeeper(p, dt);
      if (m.ball.owner === p.i && m.live) this.onBall(p, dt);
      this.headerDecision(p);
    }
  }

  // ================= Intercepciones =================
  private updateIntercepts() {
    const m = this.m;
    const b = m.ball;
    if (b.owner >= 0) {
      const o = m.players[b.owner];
      for (const p of m.players) {
        const d = dist(p.x, p.z, o.x, o.z);
        this.interceptTime[p.i] = p === o ? 0 : d / Math.max(4, sprintSpeed(p.attrs.pac, p.stamina) * 0.9);
        this.interceptX[p.i] = b.x;
        this.interceptZ[p.i] = b.z;
        this.interceptY[p.i] = b.y;
      }
      return;
    }
    if (m.tick - this.predTick >= 3) {
      this.pred = predictBall(b, 3.5, 1 / 20);
      this.predTick = m.tick;
    }
    const pred = this.pred;
    for (const p of m.players) {
      const sp = Math.max(4, sprintSpeed(p.attrs.pac, p.stamina) * 0.92);
      const reach = p.role === 'GK' && m.inOwnArea(p.team, p.x, p.z, 1) ? 1.0 : 0.6;
      const maxY = p.role === 'GK' && m.inOwnArea(p.team, p.x, p.z, 1) ? 2.4 : 2.2;
      let found = false;
      for (const q of pred) {
        if (q.y > maxY) continue;
        const need = Math.max(0, dist(p.x, p.z, q.x, q.z) - reach) / sp + (p.lock > 0 ? p.lock : 0) + 0.12;
        if (need <= q.t || q === pred[pred.length - 1]) {
          this.interceptTime[p.i] = Math.max(need, q.t);
          this.interceptX[p.i] = q.x;
          this.interceptZ[p.i] = q.z;
          this.interceptY[p.i] = q.y;
          found = true;
          break;
        }
      }
      if (!found) {
        const q = pred[pred.length - 1];
        this.interceptTime[p.i] = 9;
        this.interceptX[p.i] = q.x;
        this.interceptZ[p.i] = q.z;
        this.interceptY[p.i] = q.y;
      }
    }
  }

  // ================= Posición base según formación =================
  basePos(p: SimPlayer, bx: number, bz: number, state: 'att' | 'def' | 'loose'): { x: number; z: number } {
    const m = this.m;
    const slot = m.rosters[p.team].slots[p.slot];
    const dirA = m.attackDir(p.team);
    const ballD = (bx * dirA + PITCH.halfL) / PITCH.length;
    const ballL = (bz * dirA) / PITCH.halfW;
    const ment = m.mentality[p.team] * 0.035;
    let d: number;
    let l: number;
    if (state === 'att') {
      d = slot.d + 0.1 + (ballD - 0.45) * 0.55 + ment;
      l = slot.l * 1.1 + ballL * 0.18;
      if (p.role === 'DF' && Math.abs(slot.l) > 0.6 && m.mentality[p.team] >= 0 && Math.sign(slot.l) === Math.sign(ballL)) d += 0.08;
    } else if (state === 'def') {
      const block = (ballD - 0.5) * 0.48;
      d = 0.42 + (slot.d - 0.42) * 0.75 + block - 0.03 + ment + (m.highPress[p.team] ? 0.06 : 0);
      l = slot.l * 0.7 + ballL * 0.33;
      if (p.role !== 'FW') d = Math.min(d, ballD - 0.02);
    } else {
      d = slot.d + (ballD - 0.5) * 0.5 + ment;
      l = slot.l * 0.9 + ballL * 0.25;
    }
    if (p.role === 'DF') d = clamp(d, 0.06, state === 'att' ? 0.66 : 0.52);
    d = clamp(d, 0.05, 0.94);
    if (state !== 'def') {
      const off = this.offsideLineD(p.team);
      if (d > off - 0.006 && ballD < off) d = off - 0.006;
    }
    l = clamp(l, -0.94, 0.94);
    return { x: (d * PITCH.length - PITCH.halfL) * dirA, z: l * PITCH.halfW * dirA };
  }

  /** Profundidad (0..1, marco del equipo) del penúltimo defensor rival. */
  offsideLineD(team: 0 | 1): number {
    const m = this.m;
    const dirA = m.attackDir(team);
    const ds = m.teamPlayers(other(team)).map((o) => (o.x * dirA + PITCH.halfL) / PITCH.length).sort((a, c) => c - a);
    return Math.max(ds[1] ?? 0.5, 0.5);
  }

  // ================= Decisión de equipo =================
  private decideTeam(team: 0 | 1) {
    const m = this.m;
    const b = m.ball;
    const att = m.attackingTeam();
    const state: 'att' | 'def' | 'loose' = att === team ? 'att' : att === -1 ? 'loose' : 'def';
    const mates = m.teamPlayers(team);
    const free = mates.filter((p) => !m.isHumanCtrl(p) && p.role !== 'GK');
    const assigned = new Set<number>();
    const dirA = m.attackDir(team);
    const ownGx = m.ownGoalX(team);

    // destino base
    const prevSup = new Set(free.filter((p) => this.supRole[p.i] === 1).map((p) => p.i));
    for (const p of free) this.supRole[p.i] = 0;
    for (const p of free) {
      const bp = this.basePos(p, b.x, b.z, state);
      p.tx = bp.x;
      p.tz = bp.z;
      p.tSprint = false;
      p.tFace = false;
      p.aiRole = 'form';
    }
    // repliegue: correr si estamos lejos de la posición defendiendo
    if (state === 'def') {
      for (const p of free) {
        const behind = (p.x - b.x) * dirA > 0; // por delante del balón (mal colocado)
        if (dist(p.x, p.z, p.tx, p.tz) > 9 && (behind || Math.abs(b.x - ownGx) < 40)) p.tSprint = true;
      }
    }
    // línea defensiva coordinada
    if (state !== 'att') {
      const dfs = free.filter((p) => p.role === 'DF');
      if (dfs.length >= 2) {
        const depth = (x: number) => x * dirA;
        const line = Math.min(...dfs.map((p) => depth(p.tx)));
        for (const p of dfs) {
          const slot = m.rosters[team].slots[p.slot];
          p.tx = (line + (Math.abs(slot.l) > 0.6 ? 0.8 : 0)) * dirA;
        }
      }
    }

    if (b.owner < 0) {
      // balón suelto o pase en vuelo
      const passTo = b.passTarget >= 0 && m.players[b.passTarget].team === team ? m.players[b.passTarget] : null;
      if (passTo && !m.isHumanCtrl(passTo)) {
        passTo.tx = this.interceptX[passTo.i];
        passTo.tz = this.interceptZ[passTo.i];
        passTo.tSprint = true;
        passTo.aiRole = 'receive';
        assigned.add(passTo.i);
      }
      if (!passTo) {
        // los dos mejores en llegar van al balón (el segundo con menos prioridad)
        const sorted = [...mates].filter((p) => p.role !== 'GK').sort((a, c) => this.interceptTime[a.i] - this.interceptTime[c.i]);
        const oppBest = Math.min(...m.teamPlayers(other(team)).map((p) => this.interceptTime[p.i]));
        let n = 0;
        for (const p of sorted) {
          if (n >= 2) break;
          n++;
          if (m.isHumanCtrl(p)) continue;
          if (n === 2 && this.interceptTime[p.i] > oppBest + 1.0) break;
          p.tx = this.interceptX[p.i];
          p.tz = this.interceptZ[p.i];
          p.tSprint = this.interceptTime[p.i] < 3 || n === 1;
          p.aiRole = 'chase';
          assigned.add(p.i);
        }
      } else if (state === 'def' || b.lastTeam !== team) {
        // pase rival en vuelo: el mejor defensor intenta interceptar
        let best: SimPlayer | null = null;
        for (const p of free) if (!best || this.interceptTime[p.i] < this.interceptTime[best.i]) best = p;
        if (best && this.interceptTime[best.i] < 2.5 * m.diff.intercept) {
          best.tx = this.interceptX[best.i];
          best.tz = this.interceptZ[best.i];
          best.tSprint = true;
          best.aiRole = 'intercept';
          assigned.add(best.i);
        }
      }
      if (passTo === null && b.passTarget >= 0 && m.players[b.passTarget].team !== team) {
        let best: SimPlayer | null = null;
        for (const p of free) if (!best || this.interceptTime[p.i] < this.interceptTime[best.i]) best = p;
        const recv = m.players[b.passTarget];
        if (best && this.interceptTime[best.i] / m.diff.intercept < this.interceptTime[recv.i] + 0.3) {
          best.tx = this.interceptX[best.i];
          best.tz = this.interceptZ[best.i];
          best.tSprint = true;
          best.aiRole = 'intercept';
          assigned.add(best.i);
        }
      }
    }

    if (state === 'att' && b.owner >= 0) {
      const carrier = m.players[b.owner];
      // apoyos
      const sup = free
        .filter((p) => p !== carrier && !assigned.has(p.i))
        .sort((a, c) => dist(a.x, a.z, carrier.x, carrier.z) - dist(c.x, c.z, carrier.x, carrier.z))
        .slice(0, 2);
      for (const p of sup) {
        this.supportT[p.i] -= 0.05;
        if (this.supportT[p.i] <= 0 || !prevSup.has(p.i)) {
          const s = this.supportSpot(carrier, p);
          this.supportT[p.i] = 0.7;
          this.supX[p.i] = s.x;
          this.supZ[p.i] = s.z;
        }
        this.supRole[p.i] = 1;
        p.tx = this.supX[p.i];
        p.tz = this.supZ[p.i];
        p.aiRole = 'support';
        p.tSprint = dist(p.x, p.z, p.tx, p.tz) > 7;
        assigned.add(p.i);
      }
      // desmarques de ruptura
      const carrierD = carrier.x * dirA;
      if (carrierD > -20) {
        const lineX = (this.offsideLineD(team) * PITCH.length - PITCH.halfL) * dirA;
        for (const p of free) {
          if (assigned.has(p.i) || p === carrier) continue;
          if (p.role !== 'FW' && !(p.role === 'MF' && m.rosters[team].slots[p.slot].d > 0.55)) continue;
          p.runT -= 0.05;
          if (p.runT < -4.5) p.runT = 2.4; // empieza nueva carrera
          if (p.runT > 0) {
            const phase = 2.4 - p.runT;
            const ahead = phase < 0.7 ? -0.6 : 7;
            p.tx = lineX + ahead * dirA;
            p.tz = clamp(p.z + (p.z > 0 ? -1 : 1) * 1.5, -PITCH.halfW + 3, PITCH.halfW - 3);
            if (Math.abs(p.tx) > PITCH.halfL - 3) p.tx = Math.sign(p.tx) * (PITCH.halfL - 3);
            p.tSprint = phase >= 0.7;
            p.aiRole = 'run';
            assigned.add(p.i);
          }
        }
      }
    }

    if (state === 'def' && b.owner >= 0) {
      const carrier = m.players[b.owner];
      const h = m.humans[team];
      const humanCtrl = h.present && h.connected && h.ctrl >= 0 ? m.players[h.ctrl] : null;
      const humanNear = humanCtrl && dist(humanCtrl.x, humanCtrl.z, carrier.x, carrier.z) < 9;
      const byDist = free.filter((p) => !assigned.has(p.i)).sort((a, c) => dist(a.x, a.z, carrier.x, carrier.z) - dist(c.x, c.z, carrier.x, carrier.z));
      let idx = 0;
      const gl = dist(ownGx, 0, carrier.x, carrier.z) || 1;
      const ux = (ownGx - carrier.x) / gl;
      const uz = -carrier.z / gl;
      const pressAllowed = !humanNear || m.teamPress[team];
      const pressDist = (m.highPress[team] ? 40 : 28) * m.diff.press;
      if (pressAllowed && byDist[0] && dist(byDist[0].x, byDist[0].z, carrier.x, carrier.z) < pressDist) {
        const p = byDist[idx++];
        this.press(p, carrier, ux, uz);
        assigned.add(p.i);
      }
      if (m.teamPress[team] && byDist[idx]) {
        const p = byDist[idx++];
        this.press(p, carrier, ux, uz);
        assigned.add(p.i);
      }
      // cobertura
      const cov = byDist.find((p) => !assigned.has(p.i));
      if (cov) {
        cov.tx = carrier.x + ux * 7;
        cov.tz = carrier.z + uz * 7;
        cov.tSprint = dist(cov.x, cov.z, cov.tx, cov.tz) > 6;
        cov.aiRole = 'cover';
        assigned.add(cov.i);
      }
      // marcajes
      const attackers = m
        .teamPlayers(other(team))
        .filter((o) => o !== carrier && o.role !== 'GK' && Math.abs(o.x - ownGx) < 55);
      const markers = free.filter((p) => !assigned.has(p.i) && p.role !== 'FW');
      const pairs: [number, SimPlayer, SimPlayer][] = [];
      for (const mk of markers) for (const o of attackers) {
        const d = dist(mk.tx, mk.tz, o.x, o.z);
        if (d < 15) pairs.push([d, mk, o]);
      }
      pairs.sort((a, c) => a[0] - c[0]);
      const usedM = new Set<number>();
      const usedO = new Set<number>();
      for (const [, mk, o] of pairs) {
        if (usedM.has(mk.i) || usedO.has(o.i)) continue;
        usedM.add(mk.i);
        usedO.add(o.i);
        const ol = dist(ownGx, 0, o.x, o.z) || 1;
        const mx = o.x + ((ownGx - o.x) / ol) * 1.6 + (b.x - o.x) * 0.04;
        const mz = o.z + ((0 - o.z) / ol) * 1.6 + (b.z - o.z) * 0.04;
        const s = m.diff.mark * (Math.abs(o.x - ownGx) < 35 ? 0.9 : 0.6);
        mk.tx = lerp(mk.tx, mx, s);
        mk.tz = lerp(mk.tz, mz, s);
        mk.aiRole = 'mark';
        if (dist(mk.x, mk.z, mk.tx, mk.tz) > 5) mk.tSprint = true;
      }
    }
    // mirar al balón cuando están parados
    for (const p of free) {
      if (dist(p.x, p.z, p.tx, p.tz) < 0.6 && Math.hypot(p.vx, p.vz) < 0.8 && !p.tFace) {
        const a = Math.atan2(b.z - p.z, b.x - p.x);
        p.rot = wrapAngle(p.rot + clamp(wrapAngle(a - p.rot), -0.25, 0.25));
      }
      // no salir del campo
      p.tx = clamp(p.tx, -PITCH.halfL + 0.5, PITCH.halfL - 0.5);
      p.tz = clamp(p.tz, -PITCH.halfW + 0.5, PITCH.halfW - 0.5);
      if (p.stamina < 0.2) p.tSprint = false;
    }
  }

  private press(p: SimPlayer, carrier: SimPlayer, ux: number, uz: number) {
    const m = this.m;
    const b = m.ball;
    const d = dist(p.x, p.z, carrier.x, carrier.z);
    const cs = Math.hypot(carrier.vx, carrier.vz);
    if (d > 5) {
      // cerrar espacio por el lado de la portería
      p.tx = carrier.x + ux * 2 + carrier.vx * 0.45;
      p.tz = carrier.z + uz * 2 + carrier.vz * 0.45;
      p.tSprint = true;
    } else {
      // entrar al balón
      p.tx = b.x + carrier.vx * 0.15 + ux * 0.3;
      p.tz = b.z + carrier.vz * 0.15 + uz * 0.3;
      p.tSprint = cs > 4;
    }
    p.aiRole = 'press';
    if (d < 2.4 && cs < 4) {
      p.tFace = true;
      p.tFaceX = b.x;
      p.tFaceZ = b.z;
    }
    const toB = Math.atan2(b.z - p.z, b.x - p.x);
    const facing = Math.abs(wrapAngle(toB - p.rot)) < 1.0;
    const db = dist(p.x, p.z, b.x, b.z);
    if (db < 1.5 && facing && p.tackleCd <= 0 && p.lock <= 0 && p.unbalT <= 0) {
      const rate = 0.09 * m.diff.press * (p.attrs.def / 80);
      if (m.rng.chance(rate)) Kicks.attemptTackle(m, p);
    } else if (db > 1.6 && db < 2.6 && facing && cs > 3 && p.tackleCd <= 0 && m.rng.chance(0.006 * m.diff.press)) {
      Kicks.startSlide(m, p, Math.cos(toB), Math.sin(toB));
    }
  }

  private supportSpot(carrier: SimPlayer, p: SimPlayer): { x: number; z: number } {
    const m = this.m;
    const dirA = m.attackDir(p.team);
    const angles = [-0.6, 0.6, -1.2, 1.2, -2.0, 2.0];
    const off = (this.offsideLineD(p.team) * PITCH.length - PITCH.halfL) * dirA;
    let best = { x: p.x, z: p.z };
    let bs = -1e9;
    for (const a of angles) {
      for (const r of [10, 15]) {
        const ang = (dirA > 0 ? 0 : Math.PI) + a;
        const x = clamp(carrier.x + Math.cos(ang) * r, -PITCH.halfL + 2, PITCH.halfL - 2);
        const z = clamp(carrier.z + Math.sin(ang) * r, -PITCH.halfW + 1.5, PITCH.halfW - 1.5);
        if (x * dirA > off * dirA - 0.5 && x * dirA > carrier.x * dirA) continue; // fuera de juego
        let open = 9;
        let lane = 9;
        for (const o of m.players) {
          if (o.team === p.team) continue;
          open = Math.min(open, dist(o.x, o.z, x, z));
          const vx = x - carrier.x;
          const vz = z - carrier.z;
          const L2 = vx * vx + vz * vz;
          const t = clamp(((o.x - carrier.x) * vx + (o.z - carrier.z) * vz) / L2, 0, 1);
          lane = Math.min(lane, dist(o.x, o.z, carrier.x + vx * t, carrier.z + vz * t));
        }
        let crowd = 0;
        for (const t of m.teamPlayers(p.team)) if (t !== p && t !== carrier && dist(t.x, t.z, x, z) < 6) crowd += 1;
        const score = open * 0.5 + Math.min(lane, 4) * 0.6 + (x - carrier.x) * dirA * 0.08 - dist(p.x, p.z, x, z) * 0.12 - crowd * 1.2;
        if (score > bs) {
          bs = score;
          best = { x, z };
        }
      }
    }
    return best;
  }

  // ================= Decisiones con balón (IA) =================
  private onBall(p: SimPlayer, dt: number) {
    const m = this.m;
    const b = m.ball;
    if (p.lock > 0) return;
    if (b.held) {
      this.holdT += dt;
      p.tx = p.x;
      p.tz = p.z;
      if (this.holdT > 1.6 + m.rng.float()) {
        this.holdT = 0;
        const t = Kicks.findPassTarget(m, p, m.attackDir(p.team), 0, 'ground', 'asistido');
        const openT = t && this.openness(t) > 6 && dist(t.x, t.z, p.x, p.z) < 30;
        if (openT) Kicks.doPass(m, p, 'ground', 0.5, t!.x - p.x, t!.z - p.z, 'asistido', t, true);
        else Kicks.doPass(m, p, 'lob', 0.9, m.attackDir(p.team), m.rng.range(-0.4, 0.4), 'asistido', undefined, true);
      }
      return;
    }
    this.holdT = 0;
    this.thinkT[p.i] -= dt;
    const dirA = m.attackDir(p.team);
    const gx = m.oppGoalX(p.team);
    const dGoal = Math.hypot(gx - p.x, p.z);
    let nearOpp = 99;
    for (const o of m.players) if (o.team !== p.team) nearOpp = Math.min(nearOpp, dist(o.x, o.z, p.x, p.z));
    if (this.lastOwner !== p.i) {
      // acaba de recibir: control y levantar la cabeza
      this.lastOwner = p.i;
      this.thinkT[p.i] = nearOpp < 1.8 ? 0.12 : 0.35 + m.rng.float() * 0.35;
    }
    if (this.thinkT[p.i] > 0 && nearOpp > 1.6) {
      this.dribble(p);
      return;
    }
    this.thinkT[p.i] = 0.25 + m.rng.float() * 0.25 + m.diff.react * 0.5;
    // despeje en área propia bajo presión
    if (m.inOwnArea(p.team, p.x, p.z, 3) && nearOpp < 3.5) {
      Kicks.doClear(m, p, dirA, p.z > 0 ? 0.5 : -0.5);
      return;
    }
    // disparo
    const lane = this.shotLane(p);
    const angOk = Math.abs(p.z) < 20 || dGoal < 16;
    const shootScore = dGoal < 30 && angOk ? ((32 - dGoal) / 30) * (0.45 + lane * 0.55) * (p.attrs.sho / 82) : 0;
    if (shootScore > 0.33 || (dGoal < 15 && angOk && m.rng.chance(0.75)) || (dGoal < 23 && angOk && lane > 0.5 && m.rng.chance(0.45))) {
      const aimZ = (m.rng.chance(0.5) ? 1 : -1) * 0.7;
      const toG = Math.atan2(-p.z + aimZ * 3, gx - p.x);
      Kicks.doShot(m, p, clamp(0.55 + dGoal / 45, 0.5, 0.95), Math.cos(toG), Math.sin(toG), dGoal < 18 && m.rng.chance(0.4), 'semi');
      return;
    }
    // centro
    const attThird = p.x * dirA > PITCH.halfL - 30;
    if (attThird && Math.abs(p.z) > 14) {
      const inBox = m.teamPlayers(p.team).filter((t) => t !== p && Math.abs(gx - t.x) < 18 && Math.abs(t.z) < 18).length;
      if (inBox >= 1 && (nearOpp < 5 || m.rng.chance(0.5))) {
        Kicks.doCross(m, p, 0.7, 0, -Math.sign(p.z));
        return;
      }
    }
    // pase o conducción
    const opt = this.bestPass(p);
    let spaceAhead = 99;
    for (const o of m.players) {
      if (o.team === p.team) continue;
      const fx = (o.x - p.x) * dirA;
      if (fx > -1 && fx < 12 && Math.abs(o.z - p.z) < fx * 0.8 + 2) spaceAhead = Math.min(spaceAhead, dist(o.x, o.z, p.x, p.z));
    }
    const dribbleScore = (spaceAhead > 9 ? 1.25 : spaceAhead > 5 ? 0.8 : nearOpp > 3 ? 0.5 : 0) + (p.attrs.dri - 75) * 0.015;
    if (opt && (opt.score > dribbleScore || nearOpp < 2.0)) {
      const through = (opt as { through?: boolean }).through;
      Kicks.doPass(m, p, through ? 'through' : opt.kind, opt.kind === 'lob' ? 0.7 : 0.5, opt.t.x - p.x, opt.t.z - p.z, 'asistido', opt.t);
      return;
    }
    this.dribble(p);
  }

  private dribble(p: SimPlayer) {
    const m = this.m;
    const dirA = m.attackDir(p.team);
    const gx = m.oppGoalX(p.team);
    let ax = gx - p.x;
    let az = (Math.abs(p.x - gx) < 30 ? 0 : p.z * 0.3) - p.z;
    const al = Math.hypot(ax, az) || 1;
    ax /= al;
    az /= al;
    let free = true;
    for (const o of m.players) {
      if (o.team === p.team) continue;
      const d = dist(o.x, o.z, p.x, p.z);
      if (d < 7) {
        const w = (7 - d) / 7;
        ax -= ((o.x - p.x) / d) * w * 0.9;
        az -= ((o.z - p.z) / d) * w * 0.9;
        const ahead = ((o.x - p.x) * dirA) > 0;
        if (ahead && d < 5) free = false;
      }
    }
    if (Math.abs(p.z) > PITCH.halfW - 4) az -= Math.sign(p.z) * 0.8;
    const l = Math.hypot(ax, az) || 1;
    p.tx = p.x + (ax / l) * 5;
    p.tz = p.z + (az / l) * 5;
    p.tSprint = free && p.stamina > 0.3;
    p.tFace = false;
  }

  private openness(t: SimPlayer): number {
    let open = 99;
    for (const o of this.m.players) if (o.team !== t.team) open = Math.min(open, dist(o.x, o.z, t.x, t.z));
    return open;
  }

  private shotLane(p: SimPlayer): number {
    const m = this.m;
    const gx = m.oppGoalX(p.team);
    let lane = 1;
    for (const o of m.players) {
      if (o.team === p.team || o.role === 'GK') continue;
      const vx = gx - p.x;
      const vz = -p.z;
      const L2 = vx * vx + vz * vz;
      const t = clamp(((o.x - p.x) * vx + (o.z - p.z) * vz) / L2, 0, 1);
      const d = dist(o.x, o.z, p.x + vx * t, p.z + vz * t);
      if (t > 0.02 && d < 1.5) lane -= 0.4;
    }
    return clamp(lane, 0, 1);
  }

  /** Margen (s) del rival que mejor puede cortar un pase raso; > 0 = se puede interceptar. */
  passRisk(p: SimPlayer, tx: number, tz: number, speed: number): number {
    const m = this.m;
    const vx = tx - p.x;
    const vz = tz - p.z;
    const L = Math.hypot(vx, vz) || 1;
    const ux = vx / L;
    const uz = vz / L;
    let worst = -9;
    for (const o of m.players) {
      if (o.team === p.team) continue;
      const s = clamp((o.x - p.x) * ux + (o.z - p.z) * uz, 0, L);
      const lat = Math.abs(-(o.x - p.x) * uz + (o.z - p.z) * ux);
      const tBall = s / Math.max(6, speed * 0.85);
      const reachSpeed = sprintSpeed(o.attrs.pac, o.stamina) * 0.9 * m.diff.intercept;
      const tOpp = Math.max(0, lat - 0.75) / reachSpeed + 0.22;
      worst = Math.max(worst, tBall - tOpp);
    }
    return worst;
  }

  private bestPass(p: SimPlayer): { t: SimPlayer; kind: 'ground' | 'lob'; score: number } | null {
    const m = this.m;
    const dirA = m.attackDir(p.team);
    const offX = this.offsideLineD(p.team) * PITCH.length - PITCH.halfL;
    let best: { t: SimPlayer; kind: 'ground' | 'lob'; score: number } | null = null;
    for (const t of m.teamPlayers(p.team)) {
      if (t === p) continue;
      const d = dist(t.x, t.z, p.x, p.z);
      if (d < 4 || d > 45) continue;
      const prog = (t.x - p.x) * dirA;
      if (t.x * dirA > offX && prog > 0) continue; // fuera de juego
      const open = this.openness(t);
      const lead = d / 15;
      const tx = t.x + t.vx * lead * 0.8;
      const tz = t.z + t.vz * lead * 0.8;
      const v = Math.min(12 + p.attrs.pas * 0.17, 9 + d * 0.38);
      const risk = this.passRisk(p, tx, tz, v);
      let kind: 'ground' | 'lob' = 'ground';
      let score = prog * 0.03 + Math.min(open, 8) * 0.08 - d * 0.012;
      if (risk > 0) {
        if (d > 18 && open > 5) {
          kind = 'lob';
          score -= 0.35;
        } else score -= 1.5 + risk;
      } else score += Math.min(-risk, 0.6) * 0.5;
      if (open < 2.2) score -= 0.7;
      if (t.role === 'GK') score -= 0.6;
      if (!best || score > best.score) best = { t, kind, score };
    }
    // pase al hueco a un compañero que corre a la espalda de la defensa
    for (const t of m.teamPlayers(p.team)) {
      if (t === p || t.role === 'GK' || t.role === 'DF') continue;
      const fwdV = t.vx * dirA;
      if (fwdV < 3) continue;
      if (t.x * dirA > offX + 0.2) continue;
      const tx = clamp(t.x + dirA * 8 + t.vx * 0.6, -PITCH.halfL + 4, PITCH.halfL - 4);
      const tz = clamp(t.z + t.vz * 0.8, -PITCH.halfW + 2, PITCH.halfW - 2);
      let free = 99;
      for (const o of m.players) if (o.team !== p.team) free = Math.min(free, dist(o.x, o.z, tx, tz) - dist(t.x, t.z, tx, tz) * 0.9);
      const d = dist(p.x, p.z, tx, tz);
      if (free < 1.5 || d > 40) continue;
      const risk = this.passRisk(p, tx, tz, Math.min(24, 9 + d * 0.35));
      if (risk > -0.1) continue;
      const score = 1.0 + (tx - p.x) * dirA * 0.03 + Math.min(free, 6) * 0.08;
      if (!best || score > best.score) best = { t, kind: 'ground', score, through: true } as { t: SimPlayer; kind: 'ground' | 'lob'; score: number };
    }
    return best;
  }

  private headerDecision(p: SimPlayer) {
    const m = this.m;
    const b = m.ball;
    if (b.owner >= 0 || p.pending || p.lock > 0 || !m.live) return;
    const d = dist(p.x, p.z, b.x, b.z);
    if (d > 1.8) return;
    const dirA = m.attackDir(p.team);
    const nearOppGoal = Math.abs(m.oppGoalX(p.team) - b.x) < 17 && Math.abs(b.z) < 14;
    const inOwnBox = m.inOwnArea(p.team, b.x, b.z, 3);
    const ownThird = Math.abs(m.ownGoalX(p.team) - b.x) < 30;
    const approaching = b.vx * (p.x - b.x) + b.vz * (p.z - b.z) > 0;
    if (!approaching) return;
    let contested = false;
    for (const o of m.players) if (o.team !== p.team && dist(o.x, o.z, b.x, b.z) < 2.5) contested = true;
    if (b.y > 1.0 && b.y < 2.5 && b.vy < 2) {
      if (p.role === 'GK' && m.inOwnArea(p.team, p.x, p.z)) return; // el portero la coge con las manos
      let btn: 'square' | 'circle' | 'cross' | null = null;
      if (nearOppGoal && b.lastTeam === p.team) btn = 'square';
      else if (nearOppGoal) btn = contested ? 'square' : null;
      else if (inOwnBox || (ownThird && contested)) btn = 'circle';
      else if (contested && b.y > 1.4) btn = 'cross';
      if (!btn) return; // dejar que caiga y controlar
      p.pending = { btn, power: 0.7, dx: dirA, dz: 0, finesse: false, ttl: 0.5 };
      if (p.anim !== Anim.Header) m.setAnim(p, Anim.Header, 0.6, 0);
    } else if (nearOppGoal && b.y > 0.3 && b.y <= 1.0 && Math.hypot(b.vx, b.vz) > 6 && b.lastTeam === p.team) {
      p.pending = { btn: 'square', power: 0.75, dx: dirA, dz: 0, finesse: false, ttl: 0.4 };
    } else if (inOwnBox && b.lastTeam !== p.team && b.y <= 1.0 && Math.hypot(b.vx, b.vz) > 8 && p.role !== 'GK' && contested) {
      p.pending = { btn: 'circle', power: 0.8, dx: dirA, dz: 0, finesse: false, ttl: 0.4 };
    }
  }

  // ================= Porteros =================
  private goalkeeper(gk: SimPlayer, _dt: number) {
    const m = this.m;
    const b = m.ball;
    if (gk.lock > 0 || b.owner === gk.i) return;
    const team = gk.team;
    const gx = m.ownGoalX(team);
    const sgn = Math.sign(gx);
    gk.tFace = false;
    gk.tSprint = false;
    // balón suelto que puede atrapar antes que nadie
    if (b.owner < 0 && m.live) {
      const myT = this.interceptTime[gk.i];
      const ix = this.interceptX[gk.i];
      const iz = this.interceptZ[gk.i];
      let oppT = 99;
      for (const o of m.teamPlayers(other(team))) oppT = Math.min(oppT, this.interceptTime[o.i]);
      let mateT = 99;
      for (const o of m.teamPlayers(team)) if (o !== gk) mateT = Math.min(mateT, this.interceptTime[o.i]);
      const inBox = m.inOwnArea(team, ix, iz, -0.5);
      const dangerous = b.kickKind !== 'shot' || b.shotTeam === team;
      if (inBox && dangerous && myT < oppT - 0.05 && (myT < mateT + 0.3 || oppT < 1.5)) {
        gk.tx = ix;
        gk.tz = iz;
        gk.tSprint = true;
        gk.aiRole = 'claim';
        return;
      }
    }
    // posicionamiento
    const carrier = b.owner >= 0 ? m.players[b.owner] : null;
    const db = dist(b.x, b.z, gx, 0);
    let out: number;
    if (db > 40) out = clamp(5 + (db - 40) * 0.12, 5, 13);
    else out = clamp(0.9 + db * 0.09, 0.9, 3.5);
    if (carrier && carrier.team !== team && db < 16) out = clamp(db * 0.38, 1.5, 6); // mano a mano
    if (m.gkRush[team] && carrier && carrier.team !== team) out = Math.max(out, db - 2);
    const ux = (b.x - gx) / (db || 1);
    const uz = (b.z - 0) / (db || 1);
    let tx = gx + ux * out;
    let tz = uz * out;
    if (Math.abs(tx - gx) < 0.4) tx = gx - sgn * 0.4;
    tz = clamp(tz, -GOAL.halfW - 1.5, GOAL.halfW + 1.5);
    if (db > 40) tz = clamp(b.z * 0.15, -6, 6);
    gk.tx = tx;
    gk.tz = tz;
    gk.tSprint = dist(gk.x, gk.z, tx, tz) > 5;
    gk.aiRole = 'gk';
    if (dist(gk.x, gk.z, tx, tz) < 1.5 && db < 40) {
      gk.tFace = true;
      gk.tFaceX = b.x;
      gk.tFaceZ = b.z;
    }
  }

  /** Paradas: planificación de estiradas y resolución del contacto. */
  checkSaves() {
    const m = this.m;
    const b = m.ball;
    if (b.owner >= 0 || b.kickKind !== 'shot' || b.shotTeam < 0) return;
    const defTeam = other(b.shotTeam as 0 | 1);
    const gk = m.gk(defTeam);
    if (gk.savedKick === b.kickId || m.testNoGk) return;
    const gx = m.ownGoalX(defTeam);
    const sgn = Math.sign(gx);
    let plan = this.shotPlan.get(gk.i);
    if (!plan || plan.kick !== b.kickId) {
      plan = { kick: b.kickId, t0: m.tick, planned: false };
      this.shotPlan.set(gk.i, plan);
    }
    const elapsed = (m.tick - plan.t0) / 60;
    const react = 0.08 + (1 - gk.attrs.gk / 100) * 0.3 + m.diff.react * 0.25;
    if (!plan.planned && elapsed >= react && gk.lock <= 0 && (b.x - gk.x) * sgn < 0) {
      plan.planned = true;
      // punto en el que el balón cruza el plano del portero
      const pred = predictBall(b, 1.6, 1 / 60);
      let hit: PredPoint | null = null;
      for (const q of pred) {
        if ((q.x - gk.x) * sgn >= 0) {
          hit = q;
          break;
        }
      }
      if (hit) {
        // ¿va a portería?
        const atLine = pred.find((q) => (q.x - gx) * sgn >= 0) ?? hit;
        const onTarget = Math.abs(atLine.z) < GOAL.halfW + 0.4 && atLine.y < GOAL.height + 0.3;
        const lateral = hit.z - gk.z;
        const reach = 1.1 + gk.attrs.gk * 0.022;
        if (onTarget && Math.abs(lateral) > 0.65 && Math.abs(lateral) < reach + 0.8) {
          const tLeft = Math.max(0.18, hit.t);
          const vz = clamp(lateral / tLeft, -7, 7);
          gk.diveX = 0;
          gk.diveZ = vz;
          gk.rot = Math.atan2(0, -sgn);
          m.setAnim(gk, Anim.Dive, 1.1, 1.1);
          gk.jumpY = clamp(hit.y - 0.6, 0, 1.6);
        } else if (onTarget) {
          gk.tx = gk.x;
          gk.tz = hit.z;
        }
      }
    }
    // contacto
    const diving = gk.anim === Anim.Dive && gk.animT < 0.7;
    const reachH = diving ? 1.25 : 0.8;
    const bodyZ = gk.z + (diving ? Math.sign(gk.diveZ) * 0.5 : 0);
    const d = Math.hypot(b.x - gk.x, b.z - bodyZ);
    const maxY = diving ? 0.3 + gk.jumpY + 2.0 : 2.35;
    if (d < reachH && b.y < maxY) {
      gk.savedKick = b.kickId;
      const sp = Math.hypot(b.vx, b.vy, b.vz);
      const edge = diving ? clamp(Math.abs(b.z - gk.z) / (1.1 + gk.attrs.gk * 0.022), 0, 1) : 0;
      let pSave = diving
        ? 0.5 + (gk.attrs.gk - 70) * 0.018 - Math.max(0, sp - 20) * 0.02 - edge * 0.3
        : 0.82 + (gk.attrs.gk - 70) * 0.01 - Math.max(0, sp - 22) * 0.015;
      pSave = clamp(pSave + m.diff.gk, 0.05, 0.96);
      if (m.rng.chance(pSave)) {
        m.stats.saves[defTeam]++;
        if (!b.shotCounted) {
          m.stats.onTarget[b.shotTeam as 0 | 1]++;
          b.shotCounted = true;
        }
        const catchIt = sp < 21 && m.rng.chance(0.35 + gk.attrs.gk * 0.004 - (diving ? 0.25 : 0));
        if (catchIt && m.inOwnArea(defTeam, gk.x, gk.z, 0.5)) {
          m.emit({ k: 'save', p: gk.i, catch: 1 });
          m.gainPossession(gk, true);
          return;
        }
        m.emit({ k: 'save', p: gk.i });
        const out = -sgn; // hacia el campo (a veces se va a córner)
        const side = Math.sign(b.z - gk.z) || (m.rng.chance(0.5) ? 1 : -1);
        b.vx = out * sp * (m.rng.chance(0.35) ? -0.12 : 0.15 + m.rng.float() * 0.2);
        b.vz = side * sp * (0.25 + m.rng.float() * 0.25);
        b.vy = 1.5 + m.rng.float() * 3;
        b.lastTouch = gk.i;
        b.lastTeam = defTeam;
        b.kickKind = 'save';
        b.passTarget = -1;
        gk.kickCd = 0.5;
      }
    }
  }

  penaltyDive() {
    const m = this.m;
    const b = m.ball;
    const defTeam = other(b.lastTeam === 0 ? 0 : 1);
    const gk = m.gk(defTeam);
    const gx = m.ownGoalX(defTeam);
    const sgn = Math.sign(gx);
    // predicción del lado
    const pred = predictBall(b, 1.2, 1 / 60);
    const atLine = pred.find((q) => (q.x - gx) * sgn >= -0.3) ?? pred[pred.length - 1];
    const trueSide = Math.abs(atLine.z) < 0.9 ? 0 : Math.sign(atLine.z);
    let guess: number;
    const h = m.humans[defTeam];
    if (m.isHumanCtrl(gk) && Math.hypot(h.cur[0], h.cur[1]) > 0.4) {
      guess = Math.abs(h.cur[1]) > 0.35 ? Math.sign(h.cur[1]) : 0;
    } else {
      const skill = 0.3 + gk.attrs.gk * 0.002;
      guess = m.rng.chance(skill) ? trueSide : m.rng.pick([-1, 0, 1]);
    }
    plan: {
      if (guess === 0) {
        gk.tx = gk.x;
        gk.tz = 0;
        break plan;
      }
      gk.diveX = 0;
      gk.diveZ = guess * 5.5;
      m.setAnim(gk, Anim.Dive, 1.1, 1.1);
      gk.jumpY = clamp(atLine.y - 0.5, 0, 1.4);
    }
    this.shotPlan.set(gk.i, { kick: b.kickId, t0: m.tick, planned: true });
  }

  // ================= Balón parado =================
  kickoffPosition(p: SimPlayer, kickTeam: 0 | 1): { x: number; z: number } {
    const m = this.m;
    const slot = m.rosters[p.team].slots[p.slot];
    const dirA = m.attackDir(p.team);
    let d = slot.role === 'GK' ? 0.03 : Math.min(slot.d * 0.85, 0.46);
    if (p.team === kickTeam && slot.role === 'FW') d = 0.48;
    let x = (d * PITCH.length - PITCH.halfL) * dirA;
    let z = slot.l * 0.85 * PITCH.halfW * dirA;
    if (p.team !== kickTeam || slot.role !== 'FW') {
      const r = Math.hypot(x, z);
      if (r < CENTER_RADIUS + 0.6) {
        const k = (CENTER_RADIUS + 0.6) / (r || 1);
        x *= k;
        z *= k;
        if (x * dirA > -0.5) x = -dirA * 0.5;
      }
    }
    return { x, z };
  }

  arrangeSetPiece(kind: RestartKind, team: 0 | 1, x: number, z: number, taker: SimPlayer) {
    const m = this.m;
    const att = team;
    const def = other(team);
    const gxAtt = m.oppGoalX(att); // portería que ataca el equipo que saca
    const sA = Math.sign(gxAtt);
    const pos = new Map<number, { x: number; z: number }>();
    for (const p of m.players) {
      if (p === taker) continue;
      const bp = p.role === 'GK' ? this.gkHome(p) : this.basePos(p, x, z, p.team === att ? 'att' : 'def');
      pos.set(p.i, bp);
    }
    const byShooting = (t: 0 | 1) => m.teamPlayers(t).filter((p) => p !== taker && p.role !== 'GK').sort((a, c) => c.attrs.sho + c.attrs.phy - (a.attrs.sho + a.attrs.phy));
    const setSpots = (players: SimPlayer[], spots: [number, number][]) => {
      players.slice(0, spots.length).forEach((p, i) => pos.set(p.i, { x: gxAtt - sA * spots[i][0], z: spots[i][1] }));
    };
    const zSide = Math.sign(z) || 1;
    if (kind === 'corner' || (kind === 'freekick' && Math.abs(gxAtt - x) < 32)) {
      const attackers = byShooting(att);
      setSpots(attackers, [
        [5.5, zSide * 2.5],
        [7, -zSide * 3.5],
        [11, 0.8],
        [9, -zSide * 7],
        [16, zSide * 4],
      ]);
      const defenders = m.teamPlayers(def).filter((p) => p.role !== 'GK').sort((a, c) => c.attrs.def - a.attrs.def);
      // marcaje + zona
      attackers.slice(0, 5).forEach((a, i) => {
        const dpl = defenders[i];
        if (!dpl) return;
        const ap = pos.get(a.i)!;
        pos.set(dpl.i, { x: ap.x - sA * 0.9, z: ap.z + (ap.z > 0 ? -0.4 : 0.4) });
      });
      const zonal: [number, number][] = [
        [4, -1.5],
        [4, 1.5],
        [6, zSide * 5],
      ];
      defenders.slice(5, 8).forEach((dpl, i) => pos.set(dpl.i, { x: gxAtt - sA * zonal[i][0], z: zonal[i][1] }));
      if (kind === 'freekick') {
        // barrera
        const gl = dist(x, z, gxAtt, 0) || 1;
        const ux = (gxAtt - x) / gl;
        const uz = (0 - z) / gl;
        const nWall = gl < 22 ? 4 : gl < 28 ? 3 : 2;
        const wall = defenders.slice(-nWall);
        wall.forEach((w, i) => {
          const off = (i - (nWall - 1) / 2) * 0.7 + 0.35;
          pos.set(w.i, { x: x + ux * 9.15 - uz * off, z: z + uz * 9.15 + ux * off });
        });
      }
    } else if (kind === 'penalty') {
      const spotX = gxAtt - sA * PENALTY_SPOT;
      let ia = 0;
      let id = 0;
      for (const p of m.players) {
        if (p === taker || p.role === 'GK') continue;
        const k = p.team === att ? ia++ : id++;
        const row = k % 5;
        const zz = (row - 2) * 4.5 + (p.team === att ? 1 : -1);
        pos.set(p.i, { x: gxAtt - sA * (AREA.depth + 2 + (k >= 5 ? 3 : 0)), z: clamp(zz, -18, 18) });
      }
      void spotX;
    }
    // porteros
    for (const t of [0, 1] as const) {
      const g = m.gk(t);
      if (g === taker) continue;
      const home = this.gkHome(g);
      if (kind === 'penalty' && t === def) home.x = m.ownGoalX(t) - Math.sign(m.ownGoalX(t)) * 0.2;
      if (kind === 'penalty' && t === def) home.z = 0;
      pos.set(g.i, home);
    }
    // distancias reglamentarias
    const minD = kind === 'throwin' ? 2 : CENTER_RADIUS;
    for (const p of m.teamPlayers(def)) {
      const q = pos.get(p.i);
      if (!q) continue;
      const d = dist(q.x, q.z, x, z);
      if (d < minD && !(kind === 'freekick' && Math.abs(d - 9.15) < 0.6)) {
        const k = (minD + 0.2) / (d || 1);
        q.x = x + (q.x - x) * k;
        q.z = z + (q.z - z) * k;
      }
      if (kind === 'goalkick' && m.inOwnArea(att, q.x, q.z, 1)) {
        q.x = m.ownGoalX(att) - Math.sign(m.ownGoalX(att)) * (AREA.depth + 2);
      }
    }
    for (const p of m.players) {
      if (p === taker) continue;
      const q = pos.get(p.i)!;
      q.x = clamp(q.x, -PITCH.halfL + 0.5, PITCH.halfL - 0.5);
      q.z = clamp(q.z, -PITCH.halfW + 0.5, PITCH.halfW - 0.5);
      p.tx = q.x;
      p.tz = q.z;
      p.tSprint = false;
      p.tFace = false;
      if (kind !== 'throwin') {
        p.x = q.x;
        p.z = q.z;
        p.vx = p.vz = 0;
        p.rot = Math.atan2(z - p.z, x - p.x);
      }
    }
  }

  private gkHome(g: SimPlayer) {
    const gx = this.m.ownGoalX(g.team);
    return { x: gx - Math.sign(gx) * 1.2, z: 0 };
  }

  private updateRestart(_dt: number) {
    const m = this.m;
    const r = m.restart;
    if (!r) return;
    const taker = m.players[r.taker];
    // los jugadores de IA mantienen su sitio (en saques de banda se mueven para ofrecerse)
    if (r.kind === 'throwin' && m.tick % 6 === 0) {
      for (const team of [0, 1] as const) {
        for (const p of m.teamPlayers(team)) {
          if (p === taker || m.isHumanCtrl(p) || p.role === 'GK') continue;
          const bp = this.basePos(p, r.x, r.z, team === r.team ? 'att' : 'def');
          p.tx = bp.x;
          p.tz = bp.z;
          if (team === r.team && dist(p.x, p.z, r.x, r.z) < 18) {
            p.tx = lerp(p.tx, r.x, 0.35);
            p.tz = lerp(p.tz, r.z * 0.7, 0.5);
          }
          if (team !== r.team && dist(p.tx, p.tz, r.x, r.z) < 2.5) p.tz -= Math.sign(r.z) * 2.5;
        }
      }
    }
    const humanTaker = m.isHumanCtrl(taker);
    const wait = humanTaker ? 12 : 1.4 + m.rng.float() * 0.4;
    if (r.t < wait) return;
    // la IA ejecuta el saque
    const gx = m.oppGoalX(taker.team);
    const dirA = m.attackDir(taker.team);
    switch (r.kind) {
      case 'penalty': {
        const zAim = m.rng.pick([-1, 1, 0.3, -0.3]) * 2.6;
        const a = Math.atan2(zAim - r.z, gx - r.x);
        Kicks.executeButton(m, taker, 'square', 0.65, Math.cos(a), Math.sin(a), false, false);
        break;
      }
      case 'freekick': {
        const dGoal = Math.hypot(gx - r.x, r.z);
        if (dGoal < 28 && Math.abs(r.z) < 20) {
          const a = Math.atan2(-r.z + m.rng.range(-2.5, 2.5), gx - r.x);
          Kicks.executeButton(m, taker, 'square', 0.6, Math.cos(a), Math.sin(a), true, false);
        } else if (r.x * dirA > 15) Kicks.executeButton(m, taker, 'circle', 0.7, dirA, -Math.sign(r.z) * 0.5, false, false);
        else this.restartPass(taker, 'cross');
        break;
      }
      case 'corner':
        Kicks.executeButton(m, taker, 'circle', 0.7, 0, -Math.sign(r.z), false, false);
        break;
      case 'goalkick':
        if (m.rng.chance(0.5)) this.restartPass(taker, 'cross');
        else Kicks.executeButton(m, taker, 'circle', 0.85, dirA, m.rng.range(-0.5, 0.5), false, false);
        break;
      case 'throwin':
        this.restartPass(taker, 'cross');
        break;
      default:
        Kicks.executeButton(m, taker, 'cross', 0.4, -dirA, 0.3, false, false);
    }
  }

  private restartPass(taker: SimPlayer, btn: 'cross' | 'circle') {
    const m = this.m;
    let best: SimPlayer | null = null;
    let bs = -1e9;
    for (const t of m.teamPlayers(taker.team)) {
      if (t === taker) continue;
      const d = dist(t.x, t.z, taker.x, taker.z);
      if (d < 5 || d > 30) continue;
      const s = this.openness(t) - d * 0.12 + (t.x - taker.x) * m.attackDir(taker.team) * 0.05;
      if (s > bs) {
        bs = s;
        best = t;
      }
    }
    const tx = best ? best.x - taker.x : m.attackDir(taker.team);
    const tz = best ? best.z - taker.z : 0;
    Kicks.executeButton(m, taker, btn, 0.5, tx, tz, false, false);
  }

  // ================= Celebración =================
  onGoal(team: 0 | 1, scorer: SimPlayer | null) {
    this.celebrate = { team, scorer };
  }

  private updateCelebration() {
    const m = this.m;
    const c = this.celebrate;
    for (const p of m.players) {
      p.tSprint = false;
      p.tFace = false;
      if (c && p.team === c.team && c.scorer) {
        if (p === c.scorer) {
          // carrera hacia el banderín / grada
          p.tx = clamp(p.x + Math.sign(p.x || 1) * 4, -PITCH.halfL + 2, PITCH.halfL - 2);
          p.tz = clamp(p.z + (p.z > 0 ? 1 : -1) * 6, -PITCH.halfW + 1, PITCH.halfW - 1);
          p.tSprint = true;
        } else if (p.role !== 'GK' && dist(p.x, p.z, c.scorer.x, c.scorer.z) < 30) {
          p.tx = c.scorer.x + Math.cos(p.i) * 1.6;
          p.tz = c.scorer.z + Math.sin(p.i) * 1.6;
          p.tSprint = true;
        } else {
          p.tx = p.x;
          p.tz = p.z;
        }
      } else {
        // vuelta lenta al propio campo
        const bp = this.kickoffPosition(p, c ? other(c.team) : 0);
        p.tx = lerp(p.x, bp.x, 0.2);
        p.tz = lerp(p.z, bp.z, 0.2);
      }
    }
  }
}
