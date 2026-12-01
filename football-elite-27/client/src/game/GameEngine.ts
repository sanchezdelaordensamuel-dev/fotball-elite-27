// GameEngine: bucle de juego del cliente. Lee mando/teclado, envía entradas, interpola los
// snapshots del servidor, predice el jugador controlado, dibuja la escena y actualiza el HUD.
import { Anim, IN_CONTAIN, IN_GKRUSH, IN_L1, IN_PRESS, IN_SHIELD, IN_SPRINT, PITCH } from '../../../shared/constants';
import { MODE_DRIBBLE, MODE_JOCKEY, MODE_NORMAL, MODE_SHIELD, MoveState, stepMove } from '../../../shared/movement';
import type { ClientMsg, GameEvent, MatchInit, ServerMsg, Snapshot } from '../../../shared/protocol';
import { PSTRIDE } from '../../../shared/protocol';
import { getTeam } from '../../../shared/TeamManager';
import type { NetworkManager } from '../net/NetworkManager';
import { GeoBuilder } from '../render/geometry';
import { Vec3, clamp, hexToRgb, lerp, lerpAngle, mat4 } from '../render/math';
import { Mesh, Renderer } from '../render/Renderer';
import { ballTexture, kitAtlas } from '../render/textures';
import { audio } from './AudioManager';
import { CameraManager } from './CameraManager';
import type { ControllerManager } from './ControllerManager';
import { PlayerModels, PlayerVisual } from './PlayerModels';
import { SaveManager } from './SaveManager';
import { StadiumManager } from './StadiumManager';

export interface HudRefs {
  homeName: HTMLElement;
  awayName: HTMLElement;
  score: HTMLElement;
  clock: HTMLElement;
  half: HTMLElement;
  radar: HTMLCanvasElement;
  ctrlName: HTMLElement;
  stamina: HTMLElement;
  power: HTMLElement;
  powerFill: HTMLElement;
  banner: HTMLElement;
  toast: HTMLElement;
  net: HTMLElement;
  fps: HTMLElement;
  pad: HTMLElement;
  tags: [HTMLElement, HTMLElement];
  setPill: HTMLElement;
}

export interface EngineCallbacks {
  onPause: (p: { active: boolean; by: string; reason: string; left: number } | null) => void;
  onPhase?: (ph: string) => void;
}

const LOCKED = new Set<number>([Anim.Kick, Anim.Pass, Anim.Tackle, Anim.Slide, Anim.Fall, Anim.GetUp, Anim.Dive, Anim.Header, Anim.Stumble, Anim.Throw, Anim.Celebrate, Anim.GkHold, Anim.Spin, Anim.StepOver, Anim.Rainbow, Anim.Roll]);
const INTERP_TICKS = 6;
const MY_COLOR: Vec3 = [0.18, 0.9, 1.0];
const OPP_COLOR: Vec3 = [1.0, 0.69, 0.13];

export class GameEngine {
  readonly r: Renderer;
  private stadium: StadiumManager;
  private models: PlayerModels;
  private cam: CameraManager;
  private visuals: PlayerVisual[] = [];
  private atlases: WebGLTexture[] = [];
  private ballMesh: Mesh;
  private ballTex: WebGLTexture;
  private ballQ = [0, 0, 0, 1];
  private ballM = mat4();
  private raf = 0;
  private last = 0;
  private lastInputT = 0;
  private acc = 0;
  private running = false;
  private unsub: () => void;
  private myTeam: 0 | 1;
  private pred: MoveState | null = null;
  private predIdx = -1;
  private disp = { x: 0, z: 0, rot: 0, ok: false };
  private hudT = 0;
  private radarT = 0;
  private fpsAcc = 0;
  private fpsN = 0;
  private bannerT = 0;
  private toastT = 0;
  private lastPh = '';
  private pausedShown = false;
  private stickWorld: [number, number] = [0, 0];
  private flags = 0;
  private renderBall = { x: 0, y: 0.11, z: 0, vx: 0, vz: 0, owner: -1 };
  private celebrateIdx = -1;
  private excite = 0;
  fps = 0;
  framesRendered = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    readonly init: MatchInit,
    private net: NetworkManager,
    private ctrl: ControllerManager,
    private hud: HudRefs,
    private cb: EngineCallbacks,
  ) {
    const st = SaveManager.get();
    this.myTeam = init.yourTeam;
    this.r = new Renderer(canvas);
    this.r.shadowQuality = st.quality;
    this.r.pixelRatio = st.resScale;
    this.r.postFx = st.quality > 0;
    const [t0, t1] = init.teams;
    const crest0 = getTeam(t0.id).crest;
    const crest1 = getTeam(t1.id).crest;
    this.stadium = new StadiumManager(this.r, init.stadium, { home: t0.kit.shirt, away: t1.kit.shirt, homeShort: t0.short, awayShort: t1.short }, st.quality);
    this.r.lighting = this.stadium.lighting;
    this.models = new PlayerModels(this.r);
    this.cam = new CameraManager(this.r);
    this.cam.mode = st.camera;
    this.atlases = [
      this.r.createTexture(kitAtlas(t0.kit, t0.gkKit, t0.players, crest0)),
      this.r.createTexture(kitAtlas(t1.kit, t1.gkKit, t1.players, crest1)),
    ];
    for (let i = 0; i < 22; i++) this.visuals.push(PlayerModels.visual(i < 11 ? 0 : 1, i % 11, i * 7.13 + (i < 11 ? t0.id.length : t1.id.length * 3)));
    this.ballMesh = this.r.createMesh(new GeoBuilder().sphere(0.11, 20, 14).build());
    this.ballTex = this.r.createTexture(ballTexture());
    hud.homeName.style.setProperty('--team', t0.kit.shirt);
    hud.awayName.style.setProperty('--team', t1.kit.shirt);
    this.unsub = net.on((m) => this.onNet(m));
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.ctrl.inMatch = true;
    audio.startCrowd();
    this.last = performance.now();
    const loop = (t: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      try {
        this.frame(t);
      } catch (e) {
        console.error('Error en el fotograma', e);
      }
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    this.ctrl.inMatch = false;
    cancelAnimationFrame(this.raf);
    this.unsub();
    audio.stopCrowd();
    const lose = this.r.gl.getExtension('WEBGL_lose_context');
    lose?.loseContext();
  }

  setCameraMode(m: 'tv' | 'dinamica' | 'lejana') {
    this.cam.mode = m;
  }

  // ---------------- Red / eventos ----------------
  private lastMyCtrl = -1;
  private onNet(m: ServerMsg) {
    if (m.t !== 's') return;
    if (m.ev) for (const e of m.ev) this.onEvent(e, m);
    this.lastMyCtrl = m.c[this.myTeam];
  }

  private teamName(t: 0 | 1) {
    return this.init.teams[t].short;
  }
  private playerName(i: number) {
    if (i < 0) return '';
    return this.init.teams[i < 11 ? 0 : 1].players[i % 11].short;
  }

  private onEvent(e: GameEvent, s: Snapshot) {
    const myCtrl = s.c[this.myTeam];
    switch (e.k) {
      case 'kick':
        audio.kick(e.pw, !!e.h);
        if (e.p === myCtrl || e.p === this.lastMyCtrl) this.ctrl.rumble(0.15 + e.pw * 0.35, 0.3 + e.pw * 0.4, 90);
        break;
      case 'whistle':
        audio.whistle(e.n);
        break;
      case 'goal': {
        const mine = e.team === this.myTeam;
        audio.roar(mine ? 1 : 0.8);
        this.banner(`¡GOOOL! ${this.teamName(e.team)}`, `${e.og ? 'p.p. ' : ''}${this.playerName(e.scorer)} ${e.min}'`, mine ? 'goal-mine' : 'goal');
        this.cam.addShake(0.8);
        this.excite = 1;
        this.celebrateIdx = e.og ? -1 : e.scorer;
        this.ctrl.rumble(mine ? 1 : 0.4, mine ? 1 : 0.3, mine ? 700 : 250);
        break;
      }
      case 'post':
      case 'bar':
        audio.post();
        this.toast(e.k === 'post' ? '¡AL POSTE!' : '¡AL LARGUERO!');
        this.ctrl.rumble(0.5, 0.5, 150);
        break;
      case 'net':
        audio.net();
        break;
      case 'save':
        this.toast(`¡Parada de ${this.playerName(e.p)}!`);
        audio.groan();
        break;
      case 'offside':
        this.banner('FUERA DE JUEGO', this.playerName(e.p), 'info');
        break;
      case 'foul':
        this.toast(`Falta de ${this.playerName(e.p)}`);
        if (e.v === myCtrl) this.ctrl.rumble(0.8, 0.6, 250);
        break;
      case 'penalty':
        this.banner('¡PENALTI!', this.teamName(e.team), 'info');
        break;
      case 'out':
        this.toast(e.kind === 'corner' ? `Córner · ${this.teamName(e.team)}` : e.kind === 'goalkick' ? `Saque de puerta · ${this.teamName(e.team)}` : `Saque de banda · ${this.teamName(e.team)}`);
        break;
      case 'tackle':
        if (e.ok && s.b[6] < 0) this.ctrl.rumble(0.35, 0.2, 120);
        break;
      case 'tactic':
        if (e.team === this.myTeam) this.toast(e.txt);
        break;
      case 'half':
        this.banner('DESCANSO', 'Cambio de campo', 'info');
        break;
      case 'full':
        this.banner('FINAL DEL PARTIDO', '', 'info');
        break;
      case 'msg':
        this.toast(e.txt);
        break;
      case 'skill':
        if (e.p === myCtrl || e.p === this.lastMyCtrl || e.p === s.c[this.myTeam === 0 ? 1 : 0]) this.toast(`✨ ${e.name}`);
        break;
      case 'pause':
        this.cb.onPause(e.active ? { active: true, by: e.by, reason: e.reason ?? 'user', left: e.left ?? 0 } : null);
        this.pausedShown = !!e.active;
        break;
    }
  }

  private banner(title: string, sub: string, kind: string) {
    const b = this.hud.banner;
    b.className = `hud-banner show ${kind}`;
    b.innerHTML = `<div class="t">${title}</div>${sub ? `<div class="s">${sub}</div>` : ''}`;
    this.bannerT = 3;
  }
  private toast(txt: string) {
    this.hud.toast.textContent = txt;
    this.hud.toast.classList.add('show');
    this.toastT = 2.2;
  }

  // ---------------- Fotograma ----------------
  private frame(t: number) {
    const dt = Math.min(0.1, (t - this.last) / 1000);
    this.last = t;
    this.r.time += dt;
    this.fpsAcc += dt;
    this.fpsN++;
    if (this.fpsAcc > 0.5) {
      this.fps = this.fpsN / this.fpsAcc;
      this.fpsAcc = 0;
      this.fpsN = 0;
    }
    this.r.resize();
    // la entrada usa el tiempo real (aunque el fotograma tarde) para no perder pulsaciones
    this.handleInput(Math.min(0.5, (t - this.lastInputT) / 1000 || dt));
    this.lastInputT = t;
    const latest = this.net.latest();
    if (!latest) {
      this.renderScene(dt, null);
      return;
    }
    this.interpolate(dt);
    this.updatePrediction(dt, latest);
    this.renderScene(dt, latest);
    this.updateHud(dt, latest);
  }

  private handleInput(dt: number) {
    const s = this.ctrl.poll(dt);
    const b = this.cam.basis();
    // stick (pantalla) -> mundo
    const wx = b.rx * s.lx - b.fx * s.ly;
    const wz = b.rz * s.lx - b.fz * s.ly;
    this.stickWorld = [wx, wz];
    let f = 0;
    if (s.held.has('r2')) f |= IN_SPRINT;
    if (s.held.has('l2')) f |= IN_SHIELD;
    if (s.held.has('r1')) f |= IN_PRESS;
    if (s.held.has('cross')) f |= IN_CONTAIN;
    if (s.held.has('triangle')) f |= IN_GKRUSH;
    if (s.held.has('l1')) f |= IN_L1;
    this.flags = f;
    for (const e of s.events) {
      if (e.b === 'rs') {
        const rx = b.rx * (e.x ?? 0) - b.fx * (e.y ?? 0);
        const rz = b.rz * (e.x ?? 0) - b.fz * (e.y ?? 0);
        const msg: Extract<ClientMsg, { t: 'act' }> = { t: 'act', b: 'rs', e: 'd', x: round(rx), z: round(rz), k: e.k };
        if (e.x2 !== undefined && e.y2 !== undefined) {
          msg.x2 = round(b.rx * e.x2 - b.fx * e.y2);
          msg.z2 = round(b.rz * e.x2 - b.fz * e.y2);
        }
        this.net.send(msg);
      } else this.net.send({ t: 'act', b: e.b, e: e.e, p: e.p, x: round(wx), z: round(wz) });
    }
    this.acc += dt;
    let n = 0;
    while (this.acc >= 1 / 60 && n < 30) {
      this.acc -= 1 / 60;
      this.net.pushInput(wx, wz, f);
      this.stepPrediction(wx, wz, f);
      n++;
    }
    if (this.acc > 0.5) this.acc = 0;
    this.net.flushInputs();
  }

  /** Interpolación de jugadores y balón entre snapshots. */
  private interpolate(dt: number) {
    const snaps = this.net.snaps;
    const rt = this.net.serverTick() - INTERP_TICKS;
    let a = snaps[0];
    let b = snaps[snaps.length - 1];
    for (let i = snaps.length - 1; i > 0; i--) {
      if (snaps[i - 1].k <= rt) {
        a = snaps[i - 1];
        b = snaps[i];
        break;
      }
    }
    let t = b.k === a.k ? 1 : (rt - a.k) / (b.k - a.k);
    let extra = 0;
    if (t > 1) {
      extra = Math.min((rt - b.k) / 60, 0.12);
      t = 1;
    }
    t = clamp(t, 0, 1);
    const pa = a.p;
    const pb = b.p;
    for (let i = 0; i < 22; i++) {
      const o = i * PSTRIDE;
      const v = this.visuals[i];
      const ax = pa[o], az = pa[o + 1], bx = pb[o], bz = pb[o + 1];
      const tele = Math.hypot(bx - ax, bz - az) > 6;
      const x = (tele ? bx : lerp(ax, bx, t)) + pb[o + 2] * extra;
      const z = (tele ? bz : lerp(az, bz, t)) + pb[o + 3] * extra;
      const moved = Math.hypot(x - v.x, z - v.z);
      const vx = lerp(pa[o + 2], pb[o + 2], t);
      const vz = lerp(pa[o + 3], pb[o + 3], t);
      const sp = Math.hypot(vx, vz);
      // fase de zancada según distancia recorrida
      const stride = sp > 6.5 ? 2.25 : sp > 3 ? 1.75 : 1.2;
      v.phase += (moved < 3 ? moved : 0) / stride * Math.PI;
      const prevRot = v.rot;
      v.x = x;
      v.z = z;
      v.rot = tele ? pb[o + 4] : lerpAngle(pa[o + 4], pb[o + 4], t);
      // inclinación en curvas y frenadas
      let dr = v.rot - prevRot;
      while (dr > Math.PI) dr -= Math.PI * 2;
      while (dr < -Math.PI) dr += Math.PI * 2;
      v.turnLean = lerp(v.turnLean, clamp(-dr / Math.max(dt, 1e-3) * sp * 0.012, -0.25, 0.25), 0.15);
      const acc = (sp - v.speed) / Math.max(dt, 1e-3);
      v.lean = lerp(v.lean, clamp(acc * 0.015, -0.15, 0.1), 0.1);
      v.speed = sp;
      const anim = t < 0.5 ? pa[o + 5] : pb[o + 5];
      if (anim !== v.anim) {
        v.prevAnim = v.anim;
        if (anim === Anim.Dive) {
          // lado de la estirada a partir de la velocidad lateral
          const fx = Math.cos(v.rot);
          const fz = Math.sin(v.rot);
          v.diveSide = fx * vz - fz * vx > 0 ? -1 : 1;
        }
      }
      v.anim = anim;
      v.animT = lerp(pa[o + 6], pb[o + 6], t);
      if (pb[o + 6] < pa[o + 6]) v.animT = t < 0.5 ? pa[o + 6] + t / 30 : pb[o + 6];
      v.y = 0;
    }
    const ba = a.b;
    const bb = b.b;
    const tele = Math.hypot(bb[0] - ba[0], bb[2] - ba[2]) > 8;
    this.renderBall.x = (tele ? bb[0] : lerp(ba[0], bb[0], t)) + bb[3] * extra;
    this.renderBall.y = Math.max(0.11, (tele ? bb[1] : lerp(ba[1], bb[1], t)) + bb[4] * extra);
    this.renderBall.z = (tele ? bb[2] : lerp(ba[2], bb[2], t)) + bb[5] * extra;
    this.renderBall.vx = bb[3];
    this.renderBall.vz = bb[5];
    this.renderBall.owner = t < 0.5 ? ba[6] : bb[6];
  }

  // ---------------- Predicción local ----------------
  private predictionAllowed(s: Snapshot, idx: number): boolean {
    if (s.ph !== 'play' || idx < 0) return false;
    if (Math.floor(idx / 11) !== this.myTeam) return false;
    const anim = s.p[idx * PSTRIDE + 5];
    if (LOCKED.has(anim)) return false;
    if (this.flags & IN_CONTAIN && s.b[6] >= 0 && Math.floor(s.b[6] / 11) !== this.myTeam) return false;
    return true;
  }

  private updatePrediction(dt: number, s: Snapshot) {
    const idx = s.c[this.myTeam];
    if (!this.predictionAllowed(s, idx)) {
      this.pred = null;
      this.disp.ok = false;
      this.predIdx = idx;
      return;
    }
    const o = idx * PSTRIDE;
    const base: MoveState = { x: s.p[o], z: s.p[o + 1], vx: s.p[o + 2], vz: s.p[o + 3], rot: s.p[o + 4] };
    for (const inp of this.net.pendingInputs) this.applyMove(base, inp.mx, inp.mz, inp.f, s, idx);
    this.pred = base;
    if (this.predIdx !== idx || !this.disp.ok) {
      this.disp = { x: base.x, z: base.z, rot: base.rot, ok: true };
      this.predIdx = idx;
    } else {
      const k = Math.min(1, dt * 14);
      if (Math.hypot(base.x - this.disp.x, base.z - this.disp.z) > 3) {
        this.disp.x = base.x;
        this.disp.z = base.z;
      } else {
        this.disp.x = lerp(this.disp.x, base.x, k);
        this.disp.z = lerp(this.disp.z, base.z, k);
      }
      this.disp.rot = lerpAngle(this.disp.rot, base.rot, k);
    }
  }

  private stepPrediction(_wx: number, _wz: number, _f: number) {
    /* la predicción se recalcula en cada fotograma a partir del último snapshot */
  }

  private applyMove(st: MoveState, mx: number, mz: number, f: number, s: Snapshot, idx: number) {
    const mag = Math.min(1, Math.hypot(mx, mz));
    const dx = mag > 0.01 ? mx / mag : 0;
    const dz = mag > 0.01 ? mz / mag : 0;
    const owner = s.b[6] === idx;
    const info = this.init.teams[this.myTeam].players[idx % 11];
    const stamina = s.p[idx * PSTRIDE + 7] / 100;
    let mode = owner ? (f & IN_SHIELD ? MODE_SHIELD : MODE_DRIBBLE) : MODE_NORMAL;
    let fx: number | undefined;
    let fz: number | undefined;
    const carrier = s.b[6];
    if (!owner && f & IN_SHIELD && carrier >= 0 && Math.floor(carrier / 11) !== this.myTeam) {
      mode = MODE_JOCKEY;
      fx = s.p[carrier * PSTRIDE];
      fz = s.p[carrier * PSTRIDE + 1];
    }
    stepMove(st, dx, dz, mag, info.attrs.pac, stamina, (f & IN_SPRINT) !== 0, mode, 1 / 60, fx, fz);
  }

  // ---------------- Render ----------------
  private renderScene(dt: number, s: Snapshot | null) {
    const r = this.r;
    r.begin();
    this.stadium.draw(dt);
    const myIdx = s ? s.c[this.myTeam] : -1;
    const oppIdx = s ? s.c[this.myTeam === 0 ? 1 : 0] : -1;
    for (let i = 0; i < 22; i++) {
      const v = this.visuals[i];
      if (i === myIdx && this.disp.ok && this.pred) {
        v.x = this.disp.x;
        v.z = this.disp.z;
        v.rot = this.disp.rot;
        v.speed = Math.hypot(this.pred.vx, this.pred.vz);
      }
      const team = this.init.teams[v.team];
      const isGk = v.slot === 0;
      const kit = isGk ? team.gkKit : team.kit;
      const hl = i === myIdx ? MY_COLOR : i === oppIdx ? OPP_COLOR : null;
      this.models.draw(v, kit, this.atlases[v.team], hl, isGk);
    }
    // balón
    const b = this.renderBall;
    let bx = b.x;
    let bz = b.z;
    if (s && b.owner >= 0 && b.owner === myIdx && this.disp.ok && b.y < 0.5) {
      // balón pegado al pie del jugador predicho
      const sv = s.p;
      const o = myIdx * PSTRIDE;
      const ahead = Math.min(1.1, Math.max(0.42, Math.hypot(b.x - sv[o], b.z - sv[o + 1])));
      bx = this.disp.x + Math.cos(this.disp.rot) * ahead;
      bz = this.disp.z + Math.sin(this.disp.rot) * ahead;
    }
    this.rollBall(dt, b.vx, b.vz, b.y);
    const q = this.ballQ;
    const m = this.ballM;
    const [x, y, z, w] = q;
    m[0] = 1 - 2 * (y * y + z * z); m[1] = 2 * (x * y + z * w); m[2] = 2 * (x * z - y * w); m[3] = 0;
    m[4] = 2 * (x * y - z * w); m[5] = 1 - 2 * (x * x + z * z); m[6] = 2 * (y * z + x * w); m[7] = 0;
    m[8] = 2 * (x * z + y * w); m[9] = 2 * (y * z - x * w); m[10] = 1 - 2 * (x * x + y * y); m[11] = 0;
    m[12] = bx; m[13] = b.y; m[14] = bz; m[15] = 1;
    r.draw(this.ballMesh, m, [1, 1, 1], { tex: this.ballTex, castShadow: true, receiveShadow: true, spec: 0.9, rough: 0.35, rim: 0.3 });
    // cámara
    let fx = bx;
    let fz = bz;
    if (s && (s.ph === 'goal') && this.celebrateIdx >= 0) {
      fx = this.visuals[this.celebrateIdx].x;
      fz = this.visuals[this.celebrateIdx].z;
    } else if (myIdx >= 0 && s && s.ph === 'play') {
      fx = lerp(bx, this.visuals[myIdx].x, 0.18);
      fz = lerp(bz, this.visuals[myIdx].z, 0.18);
    }
    if (!this.framesRendered) this.cam.snap(fx, fz);
    this.cam.update(dt, fx, fz, b.vx, s?.ph === 'restart' && (s.rk === 'corner' || s.rk === 'goalkick'));
    // ambiente
    const nearGoal = Math.max(0, 1 - (PITCH.halfL - Math.abs(bx)) / 30);
    this.excite = Math.max(this.excite - dt * 0.25, nearGoal * 0.5);
    r.excite = this.excite;
    audio.setExcitement(this.excite);
    r.render();
    this.framesRendered++;
  }

  private rollBall(dt: number, vx: number, vz: number, y: number) {
    const sp = Math.hypot(vx, vz);
    if (sp < 0.05) return;
    const ang = (sp * dt) / 0.11 * (y > 0.2 ? 0.6 : 1);
    const ax = vz / sp;
    const az = -vx / sp;
    const s = Math.sin(ang / 2);
    const dq = [ax * s, 0, az * s, Math.cos(ang / 2)];
    const q = this.ballQ;
    const nx = dq[3] * q[0] + dq[0] * q[3] + dq[1] * q[2] - dq[2] * q[1];
    const ny = dq[3] * q[1] - dq[0] * q[2] + dq[1] * q[3] + dq[2] * q[0];
    const nz = dq[3] * q[2] + dq[0] * q[1] - dq[1] * q[0] + dq[2] * q[3];
    const nw = dq[3] * q[3] - dq[0] * q[0] - dq[1] * q[1] - dq[2] * q[2];
    const l = Math.hypot(nx, ny, nz, nw) || 1;
    this.ballQ = [nx / l, ny / l, nz / l, nw / l];
  }

  // ---------------- HUD ----------------
  private updateHud(dt: number, s: Snapshot) {
    const h = this.hud;
    this.hudT -= dt;
    this.radarT -= dt;
    if (this.bannerT > 0) {
      this.bannerT -= dt;
      if (this.bannerT <= 0) h.banner.classList.remove('show');
    }
    if (this.toastT > 0) {
      this.toastT -= dt;
      if (this.toastT <= 0) h.toast.classList.remove('show');
    }
    const t0 = this.init.teams[0];
    const t1 = this.init.teams[1];
    if (s.ph !== this.lastPh) {
      this.lastPh = s.ph;
      this.cb.onPhase?.(s.ph);
      if (s.ph !== 'paused' && this.pausedShown) {
        this.pausedShown = false;
        this.cb.onPause(null);
      }
      if (s.ph === 'paused' && !this.pausedShown) {
        this.pausedShown = true;
        this.cb.onPause({ active: true, by: '', reason: 'user', left: s.pz ?? 0 });
      }
    }
    if (s.ph === 'paused' && s.pz !== undefined) h.setPill.dataset.left = String(s.pz);
    // etiquetas sobre los jugadores controlados
    for (const team of [0, 1] as const) {
      const idx = s.c[team];
      const tag = h.tags[team];
      if (idx < 0 || (s.ph !== 'play' && s.ph !== 'restart')) {
        tag.style.opacity = '0';
        continue;
      }
      const v = this.visuals[idx];
      const [px, py, vis] = this.r.project(v.x, 2.95, v.z);
      tag.style.opacity = vis ? '1' : '0';
      tag.style.transform = `translate(${px.toFixed(0)}px, ${py.toFixed(0)}px) translate(-50%, -100%)`;
    }
    if (this.hudT > 0) return;
    this.hudT = 0.1;
    h.score.textContent = `${s.sc[0]} - ${s.sc[1]}`;
    const mm = Math.floor(s.clk / 60);
    const ss = Math.floor(s.clk % 60);
    const clockTxt = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
    h.clock.textContent = clockTxt;
    h.half.textContent = s.h === 1 ? '1ª PARTE' : '2ª PARTE';
    this.stadium.updateScoreboard(t0.short, t1.short, s.sc[0], s.sc[1], clockTxt.slice(0, 2) + "'", t0.kit.shirt, t1.kit.shirt);
    const idx = s.c[this.myTeam];
    if (idx >= 0) {
      const info = this.init.teams[this.myTeam].players[idx % 11];
      h.ctrlName.textContent = `${info.num} · ${info.short}`;
      h.stamina.style.width = `${s.p[idx * PSTRIDE + 7]}%`;
      for (const team of [0, 1] as const) {
        const ci = s.c[team];
        if (ci >= 0) {
          const pi = this.init.teams[team].players[ci % 11];
          h.tags[team].textContent = `${this.init.teams[team].human.slice(0, 12)} · ${pi.short}`;
        }
      }
    }
    const ch = Math.max(this.ctrl.charge('circle'), this.ctrl.charge('cross'), this.ctrl.charge('square'), this.ctrl.charge('triangle'));
    h.power.style.opacity = ch > 0.02 ? '1' : '0';
    h.powerFill.style.width = `${(ch * 100).toFixed(0)}%`;
    h.net.textContent = `${Math.round(this.net.rtt)} ms`;
    h.net.className = `hud-net ${this.net.rtt > 150 ? 'bad' : this.net.rtt > 80 ? 'mid' : 'good'}`;
    h.fps.textContent = SaveManager.get().showFps ? `${this.fps.toFixed(0)} FPS · ${this.r.drawCalls} dc` : '';
    h.pad.textContent = this.ctrl.info.connected ? `🎮 ${this.ctrl.info.label}` : '⌨️ Teclado';
    if (s.ph === 'restart') {
      const names: Record<string, string> = { kickoff: 'Saque inicial', throwin: 'Saque de banda', corner: 'Córner', goalkick: 'Saque de puerta', freekick: 'Tiro libre', penalty: 'Penalti' };
      const mine = s.rt === this.myTeam;
      h.setPill.textContent = `${names[s.rk ?? ''] ?? ''}${mine ? ' · pulsa ✕/◯/▢ para sacar' : ''}`;
      h.setPill.style.opacity = '1';
    } else h.setPill.style.opacity = '0';
    if (this.radarT <= 0) {
      this.radarT = 0.06;
      this.drawRadar(s);
    }
  }

  private drawRadar(s: Snapshot) {
    const c = this.hud.radar;
    const g = c.getContext('2d');
    if (!g) return;
    const W = c.width;
    const H = c.height;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(8,14,24,0.72)';
    g.fillRect(0, 0, W, H);
    const px = (x: number) => ((x + PITCH.halfL) / PITCH.length) * (W - 12) + 6;
    const pz = (z: number) => ((z + PITCH.halfW) / PITCH.width) * (H - 12) + 6;
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 1;
    g.strokeRect(6, 6, W - 12, H - 12);
    g.beginPath();
    g.moveTo(W / 2, 6);
    g.lineTo(W / 2, H - 6);
    g.stroke();
    g.beginPath();
    g.arc(W / 2, H / 2, (9.15 / PITCH.length) * (W - 12), 0, Math.PI * 2);
    g.stroke();
    const c0 = this.init.teams[0].kit.shirt;
    const c1 = this.init.teams[1].kit.shirt;
    for (let i = 0; i < 22; i++) {
      const v = this.visuals[i];
      g.fillStyle = i < 11 ? c0 : c1;
      g.strokeStyle = 'rgba(0,0,0,0.6)';
      g.beginPath();
      g.arc(px(v.x), pz(v.z), i === s.c[this.myTeam] ? 4.5 : 3.2, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      if (i === s.c[this.myTeam]) {
        g.strokeStyle = '#2ee6ff';
        g.lineWidth = 2;
        g.stroke();
        g.lineWidth = 1;
      }
    }
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(px(this.renderBall.x), pz(this.renderBall.z), 2.6, 0, Math.PI * 2);
    g.fill();
  }

  /** Datos para pruebas automáticas. */
  debugState() {
    return { fps: this.fps, frames: this.framesRendered, drawCalls: this.r.drawCalls, ball: { ...this.renderBall }, ctrl: this.predIdx, pred: this.disp.ok };
  }
}

function round(v: number) {
  return Math.round(v * 1000) / 1000;
}

export { hexToRgb };
