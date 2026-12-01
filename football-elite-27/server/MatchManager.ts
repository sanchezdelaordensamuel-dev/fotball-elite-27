// MatchManager: simulación autoritativa de un partido 11 contra 11.
import { AREA, Anim, BALL_R, DT, Difficulty, PITCH, PLAYER_R, StadiumId, TICK_RATE } from '../shared/constants';
import { newBall, stepBall } from '../shared/BallPhysics';
import { MODE_DRIBBLE, MODE_NORMAL, MODE_SHIELD, stepMove } from '../shared/movement';
import { getRoster, resolveKits, MatchKits, TeamRoster } from '../shared/TeamManager';
import { Rng } from '../shared/rng';
import type { GameEvent, MatchInit, MatchResult, MatchStats, Phase, RestartKind, Snapshot } from '../shared/protocol';
import { PSTRIDE } from '../shared/protocol';
import type { AssistLevel } from '../shared/constants';
import { HumanState, SimBall, SimPlayer, clamp, dist } from './entities';
import * as Rules from './MatchRules';
import { PlayerController } from './PlayerController';
import { AIController } from './AIController';
import * as Kicks from './Kicks';

export interface MatchConfig {
  home: string;
  away: string;
  homeKit: 'home' | 'away';
  awayKit: 'home' | 'away';
  difficulty: Difficulty;
  duration: number; // minutos reales
  stadium: StadiumId;
  humanNames: [string | null, string | null];
  seed?: number;
}

export interface RestartState {
  kind: RestartKind;
  team: 0 | 1;
  x: number;
  z: number;
  taker: number;
  t: number;
}

export const DIFF = {
  facil: { react: 0.3, gk: -0.1, press: 0.65, mark: 0.6, tackle: -0.08, err: 1.35, intercept: 0.75 },
  normal: { react: 0.21, gk: -0.03, press: 0.85, mark: 0.8, tackle: 0, err: 1.1, intercept: 0.9 },
  dificil: { react: 0.15, gk: 0.03, press: 1.0, mark: 0.92, tackle: 0.05, err: 0.92, intercept: 1.0 },
  leyenda: { react: 0.1, gk: 0.08, press: 1.12, mark: 1.0, tackle: 0.08, err: 0.8, intercept: 1.1 },
};

const LOOP_ANIMS = new Set<number>([Anim.Idle, Anim.Move, Anim.Jockey, Anim.Shield, Anim.GkHold, Anim.Celebrate]);

export class Match {
  readonly rosters: [TeamRoster, TeamRoster];
  readonly kits: MatchKits;
  readonly cfg: MatchConfig;
  readonly diff: (typeof DIFF)['normal'];
  readonly rng: Rng;
  players: SimPlayer[] = [];
  ball: SimBall;
  humans: [HumanState, HumanState];
  tick = 0;
  clock = 0; // segundos de juego (0..5400)
  half: 1 | 2 = 1;
  score: [number, number] = [0, 0];
  phase: Phase = 'intro';
  phaseT = 0;
  prevPhase: Phase = 'play';
  restart: RestartState | null = null;
  firstKickoff: 0 | 1 = 0;
  lastConceded: 0 | 1 = 0;
  outT = -1;
  pendingRestart: { kind: RestartKind; team: 0 | 1; x: number; z: number } | null = null;
  events: GameEvent[] = [];
  stats: MatchStats;
  scorers: MatchResult['scorers'] = [];
  mentality: [number, number] = [0, 0];
  highPress: [boolean, boolean] = [false, false];
  teamPress: [boolean, boolean] = [false, false];
  gkRush: [boolean, boolean] = [false, false];
  offside: { team: 0 | 1; players: Map<number, { x: number; z: number }> } | null = null;
  pause: { by: string; reason: 'user' | 'disconnect'; left: number; team: 0 | 1 } | null = null;
  over = false;
  result: MatchResult | null = null;
  possT: [number, number] = [0, 0];
  readonly controller: PlayerController;
  readonly ai: AIController;
  readonly clockRate: number;
  testNoGk = false;

  constructor(cfg: MatchConfig) {
    this.cfg = cfg;
    this.diff = DIFF[cfg.difficulty] ?? DIFF.normal;
    this.rng = new Rng(cfg.seed ?? (Date.now() & 0xffffffff));
    this.rosters = [getRoster(cfg.home), getRoster(cfg.away)];
    this.kits = resolveKits(cfg.home, cfg.homeKit, cfg.away, cfg.awayKit);
    this.clockRate = 5400 / (Math.max(1, cfg.duration) * 60);
    this.ball = {
      ...newBall(),
      owner: -1,
      held: false,
      lastTouch: -1,
      lastTeam: -1,
      kickId: 0,
      kickKind: null,
      kickBy: -1,
      passTarget: -1,
      passTeam: -1,
      shotTeam: -1,
      shotCounted: false,
      prevX: 0,
      dribblePhase: 0,
    };
    const z2 = (): [number, number] => [0, 0];
    this.stats = {
      shots: z2(), onTarget: z2(), possession: [50, 50], passes: z2(), passesOk: z2(), fouls: z2(), corners: z2(), offsides: z2(), saves: z2(), tackles: z2(),
    };
    for (const t of [0, 1] as const) {
      this.rosters[t].starters.forEach((rp, slot) => {
        this.players.push({
          i: this.players.length, team: t, slot, role: rp.role, pos: rp.pos, num: rp.num, name: rp.name, short: rp.short, attrs: rp.attrs,
          x: 0, z: 0, vx: 0, vz: 0, rot: 0, stamina: 1, anim: Anim.Idle, animT: 0, animDur: 0, lock: 0, kickCd: 0, tackleCd: 0,
          slideX: 0, slideZ: 0, diveX: 0, diveZ: 0, jumpY: 0, mode: MODE_NORMAL, tx: 0, tz: 0, tSprint: false, tFaceX: 0, tFaceZ: 0, tFace: false,
          aiRole: '', runT: 0, pending: null, savedKick: -1, slideDone: false, spinT: 0, unbalT: 0,
        });
      });
    }
    const mkHuman = (name: string | null): HumanState => ({
      present: !!name, connected: !!name, name: name ?? 'CPU', ctrl: -1, queue: [], cur: [0, 0, 0], ack: 0,
      prefs: { pass: 'asistido', shot: 'semi', autoSwitch: true }, pressCtx: {}, idleT: 0, farT: 0, pausesLeft: 3, lastSwitchT: 0,
    });
    this.humans = [mkHuman(cfg.humanNames[0]), mkHuman(cfg.humanNames[1])];
    this.controller = new PlayerController(this);
    this.ai = new AIController(this);
    this.firstKickoff = this.rng.chance(0.5) ? 0 : 1;
    Rules.setupKickoff(this, this.firstKickoff);
    this.phase = 'intro';
  }

  // ---------- Utilidades de geometría del partido ----------
  attackDir(team: 0 | 1): 1 | -1 {
    const base = team === 0 ? 1 : -1;
    return (this.half === 1 ? base : -base) as 1 | -1;
  }
  oppGoalX(team: 0 | 1): number {
    return this.attackDir(team) * PITCH.halfL;
  }
  ownGoalX(team: 0 | 1): number {
    return -this.attackDir(team) * PITCH.halfL;
  }
  teamPlayers(team: 0 | 1): SimPlayer[] {
    return team === 0 ? this.players.slice(0, 11) : this.players.slice(11, 22);
  }
  gk(team: 0 | 1): SimPlayer {
    return this.players[team * 11];
  }
  inOwnArea(team: 0 | 1, x: number, z: number, margin = 0): boolean {
    const gx = this.ownGoalX(team);
    return Math.abs(z) < AREA.halfW + margin && Math.abs(x - gx) < AREA.depth + margin && Math.sign(x) === Math.sign(gx);
  }
  possessionTeam(): 0 | 1 | -1 {
    if (this.ball.owner >= 0) return this.players[this.ball.owner].team;
    return -1;
  }
  /** Equipo que "tiene" el balón incluyendo pases en vuelo hacia un compañero. */
  attackingTeam(): 0 | 1 | -1 {
    if (this.ball.owner >= 0) return this.players[this.ball.owner].team;
    if (this.ball.passTarget >= 0) return this.players[this.ball.passTarget].team;
    return -1;
  }
  /** El balón está en juego (no hay una parada pendiente). */
  get live(): boolean {
    return this.phase === 'play' && this.outT < 0;
  }
  isHumanCtrl(p: SimPlayer): boolean {
    const h = this.humans[p.team];
    return h.present && h.connected && h.ctrl === p.i;
  }
  emit(e: GameEvent) {
    this.events.push(e);
  }
  setAnim(p: SimPlayer, anim: number, dur: number, lock = 0) {
    p.anim = anim;
    p.animT = 0;
    p.animDur = dur;
    if (lock > 0) p.lock = Math.max(p.lock, lock);
  }
  get minute(): number {
    return Math.floor(this.clock / 60) + 1;
  }

  // ---------- Bucle principal ----------
  step(): void {
    this.tick++;
    if (this.phase === 'paused') {
      this.stepPause();
      return;
    }
    this.phaseT += DT;
    this.controller.consumeInputs();
    switch (this.phase) {
      case 'intro':
        if (this.phaseT > 2.5) {
          this.phase = 'restart';
          this.phaseT = 0;
          this.emit({ k: 'whistle', n: 1 });
        }
        break;
      case 'goal':
        if (this.phaseT > 3.6) Rules.setupKickoff(this, this.lastConceded);
        break;
      case 'halftime':
        if (this.phaseT > 4.5) Rules.startSecondHalf(this);
        break;
      case 'fulltime':
        if (this.phaseT > 2.0 && !this.over) this.finish('time');
        break;
    }
    if (this.phase === 'restart' && this.restart) this.restart.t += DT;
    this.controller.update(DT);
    this.ai.update(DT);
    this.movePlayers(DT);
    this.updateBall(DT);
    if (this.live) Kicks.checkSlides(this);
    if (this.live) Rules.checkBall(this);
    if (this.outT >= 0) {
      this.outT -= DT;
      if (this.outT < 0 && this.pendingRestart) {
        const r = this.pendingRestart;
        this.pendingRestart = null;
        Rules.beginRestart(this, r.kind, r.team, r.x, r.z);
      }
    }
    if (this.phase === 'play' || (this.phase === 'restart' && this.restart?.kind !== 'kickoff')) {
      this.clock += DT * this.clockRate;
      Rules.checkClock(this);
    }
    const pt = this.possessionTeam();
    if (pt >= 0 && this.phase === "play") this.possT[pt as 0 | 1] += DT;
  }

  private stepPause() {
    if (!this.pause) {
      this.phase = this.prevPhase;
      return;
    }
    this.pause.left -= DT;
    if (this.pause.left <= 0) {
      if (this.pause.reason === 'disconnect') {
        const team = this.pause.team;
        this.pause = null;
        this.phase = this.prevPhase;
        this.finish('forfeit', team);
      } else this.resume();
    }
  }

  requestPause(team: 0 | 1): boolean {
    if (this.phase === 'paused' || this.phase === 'fulltime' || this.over) return false;
    const h = this.humans[team];
    if (h.pausesLeft <= 0) {
      this.emit({ k: 'msg', txt: `${h.name} no tiene más pausas` });
      return false;
    }
    h.pausesLeft--;
    this.prevPhase = this.phase;
    this.phase = 'paused';
    this.pause = { by: h.name, reason: 'user', left: 90, team };
    this.emit({ k: 'pause', by: h.name, active: 1, reason: 'user', left: 90 });
    return true;
  }
  disconnectPause(team: 0 | 1) {
    if (this.over || this.phase === 'fulltime') return;
    if (this.phase !== 'paused') this.prevPhase = this.phase;
    this.phase = 'paused';
    this.pause = { by: this.humans[team].name, reason: 'disconnect', left: 30, team };
    this.emit({ k: 'pause', by: this.humans[team].name, active: 1, reason: 'disconnect', left: 30 });
  }
  resume() {
    if (this.phase !== 'paused') return;
    if (this.pause?.reason === 'disconnect' && this.humans.some((h) => h.present && !h.connected)) return;
    this.pause = null;
    this.phase = this.prevPhase;
    this.emit({ k: 'pause', by: '', active: 0 });
    this.emit({ k: 'whistle', n: 1 });
  }

  finish(reason: 'time' | 'forfeit', forfeitBy?: 0 | 1) {
    if (this.over) return;
    this.over = true;
    if (reason === 'forfeit' && forfeitBy !== undefined) {
      // el que abandona pierde 0-3 si iba ganando o empatando
      const w = forfeitBy === 0 ? 1 : 0;
      if (this.score[w] <= this.score[forfeitBy]) this.score[w] = this.score[forfeitBy] + 3;
    }
    this.phase = 'fulltime';
    const tot = this.possT[0] + this.possT[1] || 1;
    this.stats.possession = [Math.round((this.possT[0] / tot) * 100), 100 - Math.round((this.possT[0] / tot) * 100)];
    this.result = { score: [...this.score] as [number, number], scorers: this.scorers, stats: this.stats, reason, forfeitBy };
  }

  // ---------- Movimiento ----------
  private movePlayers(dt: number) {
    const frozen = this.phase === 'intro' || this.phase === 'halftime';
    const taker = this.phase === 'restart' && this.restart ? this.restart.taker : -1;
    for (const p of this.players) {
      p.animT += dt;
      p.lock = Math.max(0, p.lock - dt);
      p.kickCd = Math.max(0, p.kickCd - dt);
      p.tackleCd = Math.max(0, p.tackleCd - dt);
      p.spinT = Math.max(0, p.spinT - dt);
      p.unbalT = Math.max(0, p.unbalT - dt);
      if (p.jumpY > 0 || p.anim === Anim.Header) {
        const t = p.animT;
        p.jumpY = p.anim === Anim.Header && t < 0.5 ? Math.max(0, Math.sin((t / 0.5) * Math.PI) * 0.55) : 0;
      }
      if (!LOOP_ANIMS.has(p.anim) && p.animT >= p.animDur) {
        if (p.anim === Anim.Fall) this.setAnim(p, Anim.GetUp, 0.75, 0.75);
        else if (p.anim === Anim.Dive) this.setAnim(p, Anim.GetUp, 0.6, 0.6);
        else p.anim = Anim.Idle;
      }
      if (frozen || p.i === taker || (this.phase === 'restart' && this.isHumanCtrl(p))) {
        p.vx = 0;
        p.vz = 0;
        if (p.i === taker) this.controller.aimTaker(p);
        if (LOOP_ANIMS.has(p.anim) && p.anim !== Anim.Celebrate) p.anim = Anim.Idle;
        continue;
      }
      const speedNow = Math.hypot(p.vx, p.vz);
      // Resistencia
      if (speedNow > 6.2) p.stamina = Math.max(0, p.stamina - dt * (0.05 - p.attrs.phy * 0.00022));
      else p.stamina = Math.min(1, p.stamina + dt * (speedNow < 3 ? 0.03 : 0.012));

      if (p.lock > 0) {
        if (p.anim === Anim.Slide) {
          const s = Math.max(0, 7.5 - p.animT * 9);
          p.vx = p.slideX * s;
          p.vz = p.slideZ * s;
        } else if (p.anim === Anim.Spin || p.anim === Anim.Roll || p.anim === Anim.StepOver) {
          // filigranas: el jugador conserva su impulso mientras la ejecuta
        } else if (p.anim === Anim.Dive && p.animT < 0.45) {
          p.vx = p.diveX;
          p.vz = p.diveZ;
        } else {
          p.vx *= Math.max(0, 1 - dt * 8);
          p.vz *= Math.max(0, 1 - dt * 8);
        }
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        continue;
      }
      let dx = 0;
      let dz = 0;
      let mag = 0;
      let sprint = false;
      let mode = MODE_NORMAL;
      let faceX: number | undefined;
      let faceZ: number | undefined;
      const owner = this.ball.owner === p.i;
      if (this.isHumanCtrl(p) && this.phase === 'play') {
        const d = this.controller.desired(p);
        dx = d.dx;
        dz = d.dz;
        mag = d.mag;
        sprint = d.sprint;
        mode = d.mode;
        faceX = d.faceX;
        faceZ = d.faceZ;
      } else {
        const ddx = p.tx - p.x;
        const ddz = p.tz - p.z;
        const d = Math.hypot(ddx, ddz);
        if (d > 0.25) {
          dx = ddx / d;
          dz = ddz / d;
          mag = clamp(d / 2.2, 0.3, 1);
        }
        sprint = p.tSprint && d > 2.5;
        if (owner) mode = MODE_DRIBBLE;
        if (p.tFace) {
          faceX = p.tFaceX;
          faceZ = p.tFaceZ;
          if (!owner) mode = 2; // jockey
          if (owner) mode = MODE_SHIELD;
        }
      }
      if (owner && mode === MODE_NORMAL) mode = MODE_DRIBBLE;
      p.mode = mode;
      if (p.unbalT > 0) {
        // desequilibrado por una filigrana: reacciona tarde
        mag *= 0.35;
        sprint = false;
      }
      if (this.ball.held && owner) {
        // portero con el balón en las manos: se mueve despacio dentro del área
        mag = Math.min(mag, 0.5);
        sprint = false;
      }
      stepMove(p, dx, dz, mag, p.attrs.pac, p.stamina, sprint, mode, dt, faceX, faceZ);
      if (this.ball.held && owner) {
        // no puede salir del área con el balón en las manos
        const gx = this.ownGoalX(p.team);
        const maxX = AREA.depth - 0.6;
        if (Math.abs(p.x - gx) > maxX) p.x = gx + Math.sign(p.x - gx) * maxX;
        if (Math.abs(p.z) > AREA.halfW - 0.6) p.z = Math.sign(p.z) * (AREA.halfW - 0.6);
      }
      // Animación locomoción
      if (LOOP_ANIMS.has(p.anim) && p.anim !== Anim.Celebrate) {
        const sp = Math.hypot(p.vx, p.vz);
        if (owner && this.ball.held) p.anim = Anim.GkHold;
        else if (mode === 2 && sp < 3.6) p.anim = Anim.Jockey;
        else if (mode === MODE_SHIELD) p.anim = Anim.Shield;
        else p.anim = sp > 0.3 ? Anim.Move : Anim.Idle;
      }
    }
    if (!frozen) this.separatePlayers();
  }

  private separatePlayers() {
    const ps = this.players;
    const minD = PLAYER_R * 2;
    for (let a = 0; a < ps.length; a++) {
      const A = ps[a];
      for (let b = a + 1; b < ps.length; b++) {
        const B = ps[b];
        const dx = B.x - A.x;
        const dz = B.z - A.z;
        if (Math.abs(dx) > minD || Math.abs(dz) > minD) continue;
        const d = Math.hypot(dx, dz);
        if (d >= minD || d < 1e-5) continue;
        const pen = (minD - d) / 2;
        const nx = dx / d;
        const nz = dz / d;
        // el más fuerte empuja más
        const wa = 0.5 + (B.attrs.phy - A.attrs.phy) * 0.004;
        const wb = 1 - wa;
        A.x -= nx * pen * 2 * wa;
        A.z -= nz * pen * 2 * wa;
        B.x += nx * pen * 2 * wb;
        B.z += nz * pen * 2 * wb;
        // duelo físico con el poseedor del balón
        if (this.phase === 'play' && A.team !== B.team && this.ball.owner >= 0 && !this.ball.held) {
          const owner = this.ball.owner === A.i ? A : this.ball.owner === B.i ? B : null;
          if (owner) {
            const other = owner === A ? B : A;
            const rel = Math.hypot(other.vx - owner.vx, other.vz - owner.vz);
            if (rel > 4.5 && owner.mode !== MODE_SHIELD && this.rng.chance(0.04 + (other.attrs.phy - owner.attrs.phy) * 0.002)) {
              Kicks.looseBall(this, owner, other, 3.5);
            }
          }
        }
      }
    }
  }

  // ---------- Balón ----------
  private updateBall(dt: number) {
    const b = this.ball;
    b.prevX = b.x;
    if (b.owner >= 0) {
      const p = this.players[b.owner];
      if (this.phase === 'restart' && this.restart) {
        if (this.restart.kind === 'throwin') {
          b.x = p.x + Math.cos(p.rot) * 0.1;
          b.z = p.z + Math.sin(p.rot) * 0.1;
          b.y = 2.1;
        } else {
          b.x = this.restart.x;
          b.z = this.restart.z;
          b.y = BALL_R;
        }
        b.vx = b.vy = b.vz = 0;
        return;
      }
      if ((p.anim === Anim.Fall || p.anim === Anim.Stumble) && !b.held) {
        Kicks.looseBall(this, p, null, 1.5);
      } else if (b.held) {
        b.x = p.x + Math.cos(p.rot) * 0.32;
        b.z = p.z + Math.sin(p.rot) * 0.32;
        b.y = 1.05;
        b.vx = p.vx;
        b.vz = p.vz;
        b.vy = 0;
        return;
      } else {
        const sp = Math.hypot(p.vx, p.vz);
        b.dribblePhase += dt * (1.4 + sp * 0.32);
        const touch = b.dribblePhase % 1;
        let ax = Math.cos(p.rot);
        let az = Math.sin(p.rot);
        let ahead = 0.42 + sp * 0.05 + touch * sp * 0.035;
        if (p.mode === MODE_SHIELD) {
          // balón al lado contrario del rival más cercano
          const opp = this.nearestOpponent(p);
          if (opp) {
            const d = dist(p.x, p.z, opp.x, opp.z) || 1;
            ax = (p.x - opp.x) / d;
            az = (p.z - opp.z) / d;
            ahead = 0.45;
          }
        }
        const tx = p.x + ax * ahead;
        const tz = p.z + az * ahead;
        b.vx = p.vx + (tx - b.x) * 12;
        b.vz = p.vz + (tz - b.z) * 12;
        b.x = tx;
        b.z = tz;
        b.y = BALL_R;
        b.vy = 0;
        b.wx = b.wy = b.wz = 0;
        return;
      }
    }
    // balón libre
    const ev = stepBall(b, dt);
    if (ev === 'post' || ev === 'bar') this.emit({ k: ev });
    else if (ev === 'net' && this.phase === 'goal' && this.phaseT < 0.5) this.emit({ k: 'net' });
    if (!this.live) return;
    this.ai.checkSaves();
    if (b.owner >= 0) return;
    this.checkBallControl();
  }

  nearestOpponent(p: SimPlayer): SimPlayer | null {
    let best: SimPlayer | null = null;
    let bd = 1e9;
    for (const o of this.players) {
      if (o.team === p.team) continue;
      const d = dist(o.x, o.z, p.x, p.z);
      if (d < bd) {
        bd = d;
        best = o;
      }
    }
    return best;
  }

  private checkBallControl() {
    const b = this.ball;
    if (b.y > 2.9) return;
    let best: SimPlayer | null = null;
    let bestD = 1e9;
    let bestHeader = false;
    for (const p of this.players) {
      if (p.kickCd > 0) continue;
      if (p.lock > 0) continue;
      if (p.role === 'GK' && b.kickKind === 'shot' && p.savedKick === b.kickId) continue; // batido
      const d = dist(p.x, p.z, b.x, b.z);
      if (d > 1.3) continue;
      const gkHands = p.role === 'GK' && this.inOwnArea(p.team, p.x, p.z) && !this.testNoGk;
      const reach = gkHands ? 1.05 : 0.5 + p.attrs.dri * 0.0035;
      const maxY = gkHands ? 2.5 : 0.95;
      let ok = d < reach && b.y < maxY;
      let header = false;
      // control con el pecho/muslo de balones a media altura
      if (!ok && !gkHands && !p.pending && d < reach + 0.1 && b.y >= 0.95 && b.y < 1.65) {
        const rel = Math.hypot(b.vx - p.vx, b.vy, b.vz - p.vz);
        if (rel < 13) {
          b.vx = b.vx * 0.15 + p.vx * 0.6;
          b.vz = b.vz * 0.15 + p.vz * 0.6;
          b.vy = Math.min(b.vy, -0.5);
          continue;
        }
      }
      if (!ok && p.pending && d < 0.95 && b.y >= 0.95 && b.y < 2.35) {
        ok = true;
        header = true;
      }
      if (ok && d < bestD) {
        best = p;
        bestD = d;
        bestHeader = header;
      }
    }
    if (best) this.handleTouch(best, bestHeader);
  }

  handleTouch(p: SimPlayer, header: boolean) {
    const b = this.ball;
    const relV = Math.hypot(b.vx - p.vx, b.vy, b.vz - p.vz);
    const gkHands = p.role === 'GK' && this.inOwnArea(p.team, p.x, p.z) && !this.testNoGk;
    if (p.pending && !gkHands) {
      const pa = p.pending;
      p.pending = null;
      Rules.onTouch(this, p);
      if (this.phase !== 'play') return;
      Kicks.executeButton(this, p, pa.btn, pa.power, pa.dx, pa.dz, pa.finesse, true, header, !!pa.l1);
      return;
    }
    if (gkHands) {
      if (b.lastTeam !== p.team && b.kickKind === 'shot' && b.shotTeam !== p.team) {
        // parada sencilla (balón que llega a las manos)
        this.stats.saves[p.team]++;
        if (!b.shotCounted && b.shotTeam >= 0) {
          this.stats.onTarget[b.shotTeam as 0 | 1]++;
          b.shotCounted = true;
        }
        this.emit({ k: 'save', p: p.i, catch: 1 });
      }
      Rules.onTouch(this, p);
      if (this.phase !== 'play') return;
      this.gainPossession(p, true);
      return;
    }
    const maxCtrl = 8.5 + p.attrs.dri * 0.12;
    Rules.onTouch(this, p);
    if (this.phase !== 'play') return;
    if (relV < maxCtrl) {
      const heavy = clamp((relV / maxCtrl - 0.55) * 0.8, 0, 0.35) * (1.25 - p.attrs.dri / 100);
      if (this.rng.chance(heavy)) {
        const sp = 2.5 + relV * 0.22;
        b.vx = Math.cos(p.rot) * sp + this.rng.range(-1, 1);
        b.vz = Math.sin(p.rot) * sp + this.rng.range(-1, 1);
        b.vy = 0.5;
        b.lastTouch = p.i;
        b.lastTeam = p.team;
        b.kickKind = 'touch';
        b.passTarget = -1;
        p.kickCd = 0.18;
        return;
      }
      this.gainPossession(p, false);
    } else {
      // rebote en el jugador
      const d = dist(p.x, p.z, b.x, b.z) || 1;
      const nx = (b.x - p.x) / d;
      const nz = (b.z - p.z) / d;
      const vn = b.vx * nx + b.vz * nz;
      if (vn < 0) {
        b.vx -= 1.4 * vn * nx;
        b.vz -= 1.4 * vn * nz;
      }
      b.vx = b.vx * 0.38 + this.rng.range(-1.5, 1.5);
      b.vz = b.vz * 0.38 + this.rng.range(-1.5, 1.5);
      b.vy = Math.abs(b.vy) * 0.3 + this.rng.range(0, 1.5);
      b.lastTouch = p.i;
      b.lastTeam = p.team;
      b.kickKind = 'deflect';
      b.passTarget = -1;
      p.kickCd = 0.3;
    }
  }

  gainPossession(p: SimPlayer, held: boolean) {
    const b = this.ball;
    const prevTeam = b.lastTeam;
    if (b.passTeam === p.team) this.stats.passesOk[p.team]++;
    b.passTeam = -1;
    b.owner = p.i;
    b.held = held;
    b.lastTouch = p.i;
    b.lastTeam = p.team;
    b.passTarget = -1;
    b.kickKind = null;
    b.dribblePhase = 0;
    b.vx = p.vx;
    b.vz = p.vz;
    b.vy = 0;
    if (held) {
      b.y = 1.05;
      this.setAnim(p, Anim.GkHold, 0, 0);
    }
    this.controller.onPossession(p, prevTeam);
  }

  // ---------- Sincronización ----------
  buildSnapshot(): Omit<Snapshot, 'a'> {
    const r2 = (v: number) => Math.round(v * 100) / 100;
    const r1 = (v: number) => Math.round(v * 10) / 10;
    const p: number[] = new Array(this.players.length * PSTRIDE);
    let o = 0;
    for (const pl of this.players) {
      p[o++] = r2(pl.x);
      p[o++] = r2(pl.z);
      p[o++] = r1(pl.vx);
      p[o++] = r1(pl.vz);
      p[o++] = r2(pl.rot);
      p[o++] = pl.anim;
      p[o++] = r2(pl.animT);
      p[o++] = Math.round(pl.stamina * 100);
    }
    const b = this.ball;
    const snap: Omit<Snapshot, 'a'> = {
      t: 's',
      k: this.tick,
      ph: this.phase,
      clk: Math.floor(this.clock),
      sc: [this.score[0], this.score[1]],
      h: this.half,
      dir: this.attackDir(0),
      b: [r2(b.x), r2(b.y), r2(b.z), r1(b.vx), r1(b.vy), r1(b.vz), b.owner],
      p,
      c: [this.humans[0].ctrl, this.humans[1].ctrl],
    };
    if (this.restart && (this.phase === 'restart')) {
      snap.rk = this.restart.kind;
      snap.rt = this.restart.team;
    }
    const tot = this.possT[0] + this.possT[1];
    if (tot > 0) {
      const a = Math.round((this.possT[0] / tot) * 100);
      snap.ps = [a, 100 - a];
    }
    if (this.pause) snap.pz = Math.ceil(this.pause.left);
    if (this.events.length) {
      snap.ev = this.events;
      this.events = [];
    }
    return snap;
  }

  initFor(team: 0 | 1): MatchInit {
    const mk = (t: 0 | 1) => {
      const r = this.rosters[t];
      return {
        id: r.team.id,
        name: r.team.name,
        short: r.team.short,
        kit: t === 0 ? this.kits.home : this.kits.away,
        gkKit: t === 0 ? this.kits.homeGk : this.kits.awayGk,
        formation: r.team.formation,
        players: r.starters.map((s) => ({ name: s.name, short: s.short, num: s.num, pos: s.pos, role: s.role, attrs: s.attrs })),
        human: this.humans[t].name,
      };
    };
    return {
      teams: [mk(0), mk(1)],
      yourTeam: team,
      stadium: this.cfg.stadium,
      duration: this.cfg.duration,
      difficulty: this.cfg.difficulty,
      tick: this.tick,
    };
  }

  setPrefs(team: 0 | 1, prefs: Partial<{ pass: AssistLevel; shot: AssistLevel; autoSwitch: boolean }>) {
    Object.assign(this.humans[team].prefs, prefs);
  }
}

export { TICK_RATE };
