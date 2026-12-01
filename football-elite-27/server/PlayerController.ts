// PlayerController: aplica la entrada de cada usuario a su futbolista controlado,
// resuelve acciones contextuales (ataque/defensa) y gestiona el cambio de jugador.
import { Anim, BUTTONS, IN_CONTAIN, IN_GKRUSH, IN_L1, IN_PRESS, IN_SHIELD, IN_SPRINT } from '../shared/constants';
import { MODE_DRIBBLE, MODE_JOCKEY, MODE_NORMAL, MODE_SHIELD } from '../shared/movement';
import type { Match } from './MatchManager';
import { KickKind, SimPlayer, clamp, dist } from './entities';
import * as Kicks from './Kicks';

const KICK_BTNS = new Set(['cross', 'circle', 'square', 'triangle']);
type KickBtn = 'cross' | 'circle' | 'square' | 'triangle';
/**
 * Distribución clásica de FIFA en ataque: ◯ dispara y ▢ centra / pase largo / despeje.
 * Internamente 'square' = disparo y 'circle' = balón largo, así que se traduce aquí.
 * En defensa no cambia nada: ◯ entrada, ▢ entrada deslizante.
 */
const ATTACK_MAP: Record<KickBtn, KickBtn> = { cross: 'cross', circle: 'square', square: 'circle', triangle: 'triangle' };
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

export interface Desired {
  dx: number;
  dz: number;
  mag: number;
  sprint: boolean;
  mode: number;
  faceX?: number;
  faceZ?: number;
}

export class PlayerController {
  private switchOrder: [number[], number[]] = [[], []];
  private lastL1: [number, number] = [-99, -99];

  constructor(private m: Match) {}

  // ---------- Entrada ----------
  onInputs(team: 0 | 1, seqStart: number, arr: number[]) {
    const h = this.m.humans[team];
    if (!Array.isArray(arr) || arr.length % 3 !== 0 || arr.length > 180) return;
    let seq = num(seqStart, 0);
    const lastQueued = h.queue.length ? h.queue[h.queue.length - 1][3] : h.ack;
    for (let i = 0; i < arr.length; i += 3, seq++) {
      if (seq <= lastQueued) continue;
      let mx = clamp(num(arr[i]), -1, 1);
      let mz = clamp(num(arr[i + 1]), -1, 1);
      const l = Math.hypot(mx, mz);
      if (l > 1) {
        mx /= l;
        mz /= l;
      }
      h.queue.push([mx, mz, num(arr[i + 2]) | 0, seq]);
    }
  }

  consumeInputs() {
    for (const team of [0, 1] as const) {
      const h = this.m.humans[team];
      if (!h.present) continue;
      if (h.queue.length > 8) h.queue.splice(0, h.queue.length - 3);
      const f = h.queue.shift();
      if (f) {
        h.cur = [f[0], f[1], f[2]];
        h.ack = f[3];
      }
      if (Math.hypot(h.cur[0], h.cur[1]) > 0.2) h.idleT = 0;
      else h.idleT += 1 / 60;
    }
  }

  onAction(team: 0 | 1, b: string, e: string, power: unknown, x: unknown, z: unknown, extra: { k?: unknown; x2?: unknown; z2?: unknown } = {}) {
    const m = this.m;
    const h = m.humans[team];
    if (!h.present) return;
    if (!(BUTTONS as readonly string[]).includes(b) && b !== 'rs') return;
    const pw = clamp(num(power, 0.5), 0, 1);
    let dx = clamp(num(x), -1, 1);
    let dz = clamp(num(z), -1, 1);
    if (b === 'options' && e === 'd') {
      if (m.phase === 'paused') m.resume();
      else m.requestPause(team);
      return;
    }
    if (m.phase === 'paused' || m.over) return;
    if (e === 'd') {
      if (b === 'up' || b === 'down') {
        m.mentality[team] = clamp(m.mentality[team] + (b === 'up' ? 1 : -1), -2, 2);
        const names = ['Ultradefensiva', 'Defensiva', 'Equilibrada', 'Ofensiva', 'Ataque total'];
        m.emit({ k: 'tactic', team, txt: `Mentalidad: ${names[m.mentality[team] + 2]}` });
        return;
      }
      if (b === 'left') {
        m.highPress[team] = !m.highPress[team];
        m.emit({ k: 'tactic', team, txt: m.highPress[team] ? 'Presión alta: ACTIVADA' : 'Presión alta: DESACTIVADA' });
        return;
      }
      if (b === 'right') {
        m.mentality[team] = 0;
        m.highPress[team] = false;
        m.emit({ k: 'tactic', team, txt: 'Táctica: Equilibrada' });
        return;
      }
    }
    const ctrl = h.ctrl >= 0 ? m.players[h.ctrl] : null;
    if (!ctrl) return;
    const ball = m.ball;
    if (b === 'l1' && e === 'd') {
      if (m.phase === 'play') this.manualSwitch(team);
      return;
    }
    if (b === 'rs' && e === 'd') {
      const l = Math.hypot(dx, dz);
      if (l < 0.3) return;
      dx /= l;
      dz /= l;
      const kind = typeof extra.k === 'string' && ['flick', 'roll', 'stepover', 'roulette'].includes(extra.k) ? (extra.k as Kicks.SkillKind) : 'flick';
      const px = num(extra.x2, NaN);
      const pz = num(extra.z2, NaN);
      if (ball.owner === ctrl.i) Kicks.skillMove(m, ctrl, kind, dx, dz, Number.isFinite(px) ? clamp(px, -1, 1) : undefined, Number.isFinite(pz) ? clamp(pz, -1, 1) : undefined);
      else if (m.phase === 'play' && kind === 'flick') this.directionalSwitch(team, dx, dz);
      return;
    }
    if (!KICK_BTNS.has(b)) return;
    const btn = b as 'cross' | 'circle' | 'square' | 'triangle';
    const isTaker = m.phase === 'restart' && m.restart?.taker === ctrl.i;
    if (e === 'd') {
      // amago de tiro (◯ + ✕) o de pase/centro (▢ + ✕): se cancela el golpeo y se recorta
      if (btn === 'cross' && ball.owner === ctrl.i && m.live && (h.pressCtx.circle === 'atk' || h.pressCtx.square === 'atk')) {
        const fake = h.pressCtx.circle === 'atk' ? 'Amago de tiro' : 'Amago de pase';
        h.pressCtx.circle = h.pressCtx.circle === 'atk' ? 'cancel' : h.pressCtx.circle;
        h.pressCtx.square = h.pressCtx.square === 'atk' ? 'cancel' : h.pressCtx.square;
        h.pressCtx.cross = 'cancel';
        Kicks.feint(m, ctrl, h.cur[0], h.cur[1], fake);
        return;
      }
      const atk = isTaker || ball.owner === ctrl.i || this.attackContext(ctrl);
      h.pressCtx[btn] = atk ? 'atk' : 'def';
      if (!atk && m.live) {
        if (btn === 'circle') Kicks.attemptTackle(m, ctrl);
        else if (btn === 'square') Kicks.startSlide(m, ctrl, h.cur[0], h.cur[1]);
      }
      return;
    }
    // soltar botón
    const ctx = h.pressCtx[btn];
    delete h.pressCtx[btn];
    if (ctx !== 'atk') return;
    const finesse = (h.cur[2] & IN_PRESS) !== 0; // R1
    const l1 = (h.cur[2] & IN_L1) !== 0; // L1
    if (Math.hypot(dx, dz) < 0.2) {
      dx = h.cur[0];
      dz = h.cur[1];
    }
    const action = ATTACK_MAP[btn];
    if (isTaker) {
      Kicks.executeButton(m, ctrl, action, pw, dx, dz, finesse, false, false, l1);
      return;
    }
    if (!m.live) return;
    if (ball.owner === ctrl.i) {
      Kicks.executeButton(m, ctrl, action, pw, dx, dz, finesse, false, false, l1);
    } else if (ball.owner < 0 && dist(ctrl.x, ctrl.z, ball.x, ball.z) < 7) {
      // primer toque / volea / cabezazo cuando llegue el balón
      ctrl.pending = { btn: action, power: pw, dx, dz, finesse, l1, ttl: 1.0 };
    }
  }

  private attackContext(p: SimPlayer): boolean {
    const m = this.m;
    const b = m.ball;
    if (b.owner >= 0) return m.players[b.owner].team === p.team;
    if (b.passTarget >= 0 && m.players[b.passTarget].team === p.team) return true;
    const d = dist(p.x, p.z, b.x, b.z);
    return d < 3.5 || (b.lastTeam === p.team && d < 8);
  }

  // ---------- Actualización por tick ----------
  update(dt: number) {
    const m = this.m;
    for (const team of [0, 1] as const) {
      const h = m.humans[team];
      if (!h.present || !h.connected) {
        m.teamPress[team] = false;
        m.gkRush[team] = false;
        continue;
      }
      if (h.ctrl < 0 || m.players[h.ctrl].team !== team) this.setCtrl(team, this.nearestToBall(team, -1, false).i, false);
      const ctrl = m.players[h.ctrl];
      const f = h.cur[2];
      const b = m.ball;
      const oppHas = b.owner >= 0 && m.players[b.owner].team !== team;
      m.teamPress[team] = (f & IN_PRESS) !== 0 && oppHas;
      m.gkRush[team] = (f & IN_GKRUSH) !== 0 && b.owner < 0 ? true : (f & IN_GKRUSH) !== 0 && oppHas;
      if (ctrl.pending) {
        ctrl.pending.ttl -= dt;
        if (ctrl.pending.ttl <= 0) ctrl.pending = null;
      }
      if (!m.live) continue;
      if (b.owner >= 0) {
        const o = m.players[b.owner];
        if (o.team === team) {
          if (o.i !== h.ctrl) this.setCtrl(team, o.i, true);
        } else if (h.prefs.autoSwitch) {
          const d = dist(ctrl.x, ctrl.z, b.x, b.z);
          // no se cambia de jugador mientras el usuario lo está moviendo
          if (d > 24 && h.idleT > 0.3) h.farT += dt;
          else h.farT = 0;
          if (h.farT > 0.7) {
            h.farT = 0;
            const n = this.nearestToBall(team, -1, false);
            if (n.i !== h.ctrl) this.setCtrl(team, n.i, true);
          }
        }
      } else {
        h.farT = 0;
        if (b.passTarget >= 0 && m.players[b.passTarget].team === team) {
          if (b.passTarget !== h.ctrl && h.prefs.autoSwitch) this.setCtrl(team, b.passTarget, true);
        } else if (h.prefs.autoSwitch && b.lastTeam !== team) {
          const it = m.ai.interceptTime;
          let best = -1;
          let bt = 1e9;
          for (const p of m.teamPlayers(team)) {
            if (p.role === 'GK' && !m.inOwnArea(team, b.x, b.z, 4)) continue;
            if (it[p.i] < bt) {
              bt = it[p.i];
              best = p.i;
            }
          }
          const sinceSwitch = (m.tick - h.lastSwitchT) / 60;
          if (best >= 0 && best !== h.ctrl && it[h.ctrl] - bt > 0.55 && sinceSwitch > 0.9 && h.idleT > 0.15) {
            this.setCtrl(team, best, true);
          }
        }
      }
    }
  }

  desired(p: SimPlayer): Desired {
    const m = this.m;
    const h = m.humans[p.team];
    const [mx, mz, f] = h.cur;
    let mag = Math.min(1, Math.hypot(mx, mz));
    let dx = mag > 0.01 ? mx / mag : 0;
    let dz = mag > 0.01 ? mz / mag : 0;
    let sprint = (f & IN_SPRINT) !== 0;
    const b = m.ball;
    const owner = b.owner === p.i;
    let mode = owner ? ((f & IN_SHIELD) !== 0 ? MODE_SHIELD : MODE_DRIBBLE) : MODE_NORMAL;
    let faceX: number | undefined;
    let faceZ: number | undefined;
    if (!owner) {
      const carrier = b.owner >= 0 && m.players[b.owner].team !== p.team ? m.players[b.owner] : null;
      if ((f & IN_CONTAIN) !== 0) {
        if (carrier) {
          const gx = m.ownGoalX(p.team);
          const gl = dist(gx, 0, carrier.x, carrier.z) || 1;
          const tx = carrier.x + ((gx - carrier.x) / gl) * 1.7;
          const tz = carrier.z + ((0 - carrier.z) / gl) * 1.7;
          const d = dist(p.x, p.z, tx, tz);
          let ax = (tx - p.x) / (d || 1);
          let az = (tz - p.z) / (d || 1);
          ax = ax * 0.85 + dx * mag * 0.35;
          az = az * 0.85 + dz * mag * 0.35;
          const al = Math.hypot(ax, az) || 1;
          dx = ax / al;
          dz = az / al;
          mag = d < 0.3 ? 0 : clamp(d / 2, 0.45, 1);
          sprint = d > 6;
          if (d < 4) {
            mode = MODE_JOCKEY;
            faceX = carrier.x;
            faceZ = carrier.z;
          }
        } else if (b.owner < 0) {
          const d = dist(p.x, p.z, b.x, b.z);
          dx = (b.x - p.x) / (d || 1);
          dz = (b.z - p.z) / (d || 1);
          mag = 1;
        }
      } else if ((f & IN_SHIELD) !== 0 && carrier) {
        mode = MODE_JOCKEY;
        faceX = carrier.x;
        faceZ = carrier.z;
      }
    }
    return { dx, dz, mag, sprint, mode, faceX, faceZ };
  }

  aimTaker(p: SimPlayer) {
    const m = this.m;
    if (!m.isHumanCtrl(p)) return;
    const [mx, mz] = m.humans[p.team].cur;
    if (Math.hypot(mx, mz) < 0.35) return;
    let a = Math.atan2(mz, mx);
    if (m.restart?.kind === 'throwin') {
      // siempre hacia dentro del campo
      const inward = -Math.sign(p.z);
      if (Math.sin(a) * inward < 0.1) a = Math.atan2(inward * 0.2, Math.cos(a) || 1);
    }
    p.rot = a;
  }

  // ---------- Cambios de jugador ----------
  setCtrl(team: 0 | 1, idx: number, announce: boolean) {
    const h = this.m.humans[team];
    if (h.ctrl === idx) return;
    if (h.ctrl >= 0) this.m.players[h.ctrl].pending = null;
    h.ctrl = idx;
    h.lastSwitchT = this.m.tick;
    h.pressCtx = {};
    if (announce) this.m.emit({ k: 'switch', team, p: idx });
  }

  private nearestToBall(team: 0 | 1, exclude: number, allowGk: boolean): SimPlayer {
    const m = this.m;
    let best: SimPlayer | null = null;
    let bd = 1e9;
    for (const p of m.teamPlayers(team)) {
      if (p.i === exclude) continue;
      if (p.role === 'GK' && !allowGk) continue;
      const d = dist(p.x, p.z, m.ball.x, m.ball.z);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    return best ?? m.teamPlayers(team)[1];
  }

  private manualSwitch(team: 0 | 1) {
    const m = this.m;
    const h = m.humans[team];
    if (m.ball.owner >= 0 && m.players[m.ball.owner].team === team) return; // con balón no se cambia
    const nearGoal = Math.abs(m.ball.x - m.ownGoalX(team)) < 22 && Math.abs(m.ball.z) < 22;
    const now = m.tick;
    if (now - this.lastL1[team] > 40 || this.switchOrder[team].length === 0) {
      const cands = m.teamPlayers(team).filter((p) => p.i !== h.ctrl && (p.role !== 'GK' || nearGoal));
      const it = m.ai.interceptTime;
      const loose = m.ball.owner < 0;
      cands.sort((a, c) => (loose ? it[a.i] - it[c.i] : dist(a.x, a.z, m.ball.x, m.ball.z) - dist(c.x, c.z, m.ball.x, m.ball.z)));
      this.switchOrder[team] = cands.slice(0, 4).map((p) => p.i);
    }
    this.lastL1[team] = now;
    const next = this.switchOrder[team].shift();
    if (next !== undefined) {
      this.switchOrder[team].push(h.ctrl);
      this.setCtrl(team, next, true);
    }
  }

  private directionalSwitch(team: 0 | 1, dx: number, dz: number) {
    const m = this.m;
    const h = m.humans[team];
    const c = m.players[h.ctrl];
    let best: SimPlayer | null = null;
    let bs = 1e9;
    for (const p of m.teamPlayers(team)) {
      if (p.i === h.ctrl || p.role === 'GK') continue;
      const vx = p.x - c.x;
      const vz = p.z - c.z;
      const d = Math.hypot(vx, vz) || 1;
      const cos = (vx * dx + vz * dz) / d;
      if (cos < 0.5) continue;
      const s = d * (1.6 - cos);
      if (s < bs) {
        bs = s;
        best = p;
      }
    }
    if (best) this.setCtrl(team, best.i, true);
  }

  // ---------- Eventos del partido ----------
  onPossession(p: SimPlayer, _prevTeam: number) {
    const h = this.m.humans[p.team];
    if (h.present && h.connected && h.ctrl !== p.i) this.setCtrl(p.team, p.i, true);
    p.pending = null;
  }

  onKick(p: SimPlayer, kind: KickKind, target: number) {
    const m = this.m;
    const h = m.humans[p.team];
    if (h.present && h.connected && h.ctrl === p.i && target >= 0 && kind !== 'shot' && h.prefs.autoSwitch) {
      this.setCtrl(p.team, target, true);
    } else if (h.present && h.connected && h.ctrl === p.i && target >= 0) {
      this.setCtrl(p.team, target, true);
    }
  }

  onRestart() {
    const m = this.m;
    const r = m.restart;
    if (!r) return;
    for (const team of [0, 1] as const) {
      const h = m.humans[team];
      if (!h.present) continue;
      h.pressCtx = {};
      if (r.team === team) this.setCtrl(team, r.taker, false);
      else this.setCtrl(team, this.nearestToBall(team, -1, r.kind === 'penalty').i, false);
      if (r.kind === 'penalty' && r.team !== team) this.setCtrl(team, m.gk(team).i, false);
    }
  }
}

export { Anim, MODE_NORMAL };
