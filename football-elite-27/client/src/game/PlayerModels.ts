// PlayerModels: futbolistas 3D articulados (cabeza, torso con dorsal, brazos, piernas,
// pantalón, medias y botas) con animación procedural integrada con el movimiento.
import { Anim } from '../../../shared/constants';
import type { Kit } from '../../../shared/teams';
import { GeoBuilder, SkinBuilder } from '../render/geometry';
import { Vec3, fromTRS, hexToRgb, mat4, multiply, rotX, rotZ, translation } from '../render/math';
import type { Mesh, Renderer } from '../render/Renderer';

const SKINS = ['#f1c9a5', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#a1665e', '#6b4226'].map(hexToRgb);
const HAIRS = ['#1b1b1b', '#3b2314', '#6b4423', '#b88b4a', '#d9b25f', '#2a2a2a', '#5a3825'].map(hexToRgb);
const BOOTS = ['#111111', '#f4f4f4', '#e63946', '#2ec4b6', '#ffd60a', '#3a86ff', '#ff6b00'].map(hexToRgb);

export interface PlayerVisual {
  team: 0 | 1;
  slot: number;
  skin: Vec3;
  hair: Vec3;
  boot: Vec3;
  hairStyle: number;
  // estado de render
  x: number;
  z: number;
  y: number;
  rot: number;
  speed: number;
  phase: number;
  anim: number;
  animT: number;
  prevAnim: number;
  diveSide: number;
  lean: number;
  turnLean: number;
}

interface Pose {
  spin: number;
  bodyPitch: number;
  bodyRoll: number;
  y: number;
  torsoPitch: number;
  torsoRoll: number;
  twist: number;
  headPitch: number;
  hipL: number;
  hipR: number;
  kneeL: number;
  kneeR: number;
  hipOutL: number;
  hipOutR: number;
  shL: number;
  shR: number;
  armOutL: number;
  armOutR: number;
  elL: number;
  elR: number;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

const J: [number, number, number][] = [
  [0, 0.98, 0], // 0 pelvis
  [0, 1.0, 0], // 1 torso
  [0, 1.55, 0], // 2 cuello/cabeza
  [0.255, 1.5, 0], // 3 hombro izq.
  [0.255, 1.21, 0], // 4 codo izq.
  [-0.255, 1.5, 0], // 5 hombro der.
  [-0.255, 1.21, 0], // 6 codo der.
  [0.1, 0.94, 0], // 7 cadera izq.
  [0.1, 0.5, 0], // 8 rodilla izq.
  [0.1, 0.08, 0], // 9 tobillo izq.
  [-0.1, 0.94, 0], // 10 cadera der.
  [-0.1, 0.5, 0], // 11 rodilla der.
  [-0.1, 0.08, 0], // 12 tobillo der.
];

/** Cuerpo continuo del futbolista (pose de referencia: de pie, brazos caídos). */
function buildBody() {
  const sb = new SkinBuilder();
  // torso (camiseta, zona 1 con textura de dorsal)
  const ty = [0.93, 1.03, 1.17, 1.31, 1.43, 1.5, 1.545, 1.578];
  sb.loft({
    path: ty.map((y) => [0, y, 0] as [number, number, number]),
    radii: [[0.178, 0.118], [0.163, 0.106], [0.18, 0.118], [0.198, 0.128], [0.21, 0.126], [0.214, 0.112], [0.16, 0.09], [0.062, 0.056]],
    offsets: [[0, 0], [0, 0], [0, 0.006], [0, 0.014], [0, 0.01], [0, 0], [0, -0.006], [0, 0]],
    bone: 1, parent: 0, proxJoint: J[1], blend: 0.05, region: 1, seg: 22, sub: 3, capEnd: true, v0: 1, v1: 0,
  });
  // pantalón
  sb.loft({ path: [[0, 0.87, 0], [0, 0.95, 0], [0, 1.03, 0]], radii: [[0.172, 0.114], [0.188, 0.122], [0.176, 0.116]], bone: 0, region: 3, seg: 20, sub: 2, capStart: true });
  // cuello
  sb.loft({ path: [[0, 1.53, 0.004], [0, 1.585, 0.006], [0, 1.65, 0.012]], radii: [[0.053, 0.05], [0.049, 0.047], [0.047, 0.046]], bone: 2, parent: 1, proxJoint: J[2], blend: 0.03, region: 0, seg: 12 });
  for (const side of [1, -1]) {
    const x = side * 0.1;
    const hip = side > 0 ? 7 : 10;
    const knee = hip + 1;
    const ankle = hip + 2;
    // pernera del pantalón
    sb.loft({ path: [[x, 0.98, 0], [x, 0.86, 0], [x, 0.735, 0.004]], radii: [[0.1, 0.104], [0.099, 0.1], [0.093, 0.095]], bone: hip, parent: 0, proxJoint: J[hip], blend: 0.05, region: 3, seg: 16, sub: 2, capEnd: true });
    // muslo
    sb.loft({
      path: [[x, 0.79, 0], [x, 0.67, 0], [x, 0.56, 0], [x, 0.49, 0]],
      radii: [[0.086, 0.09], [0.077, 0.083], [0.063, 0.066], [0.056, 0.057]],
      offsets: [[0, 0.004], [0, 0.012], [0, 0.008], [0, 0.004]],
      bone: hip, parent: 0, child: knee, proxJoint: J[hip], distJoint: J[knee], blend: 0.045, region: 0, seg: 16, sub: 3,
    });
    // pierna con media (gemelo marcado por detrás)
    sb.loft({
      path: [[x, 0.535, 0], [x, 0.45, 0], [x, 0.36, 0], [x, 0.25, 0], [x, 0.15, 0], [x, 0.075, 0]],
      radii: [[0.057, 0.058], [0.059, 0.066], [0.058, 0.066], [0.048, 0.05], [0.039, 0.04], [0.04, 0.043]],
      offsets: [[0, 0], [0, -0.008], [0, -0.012], [0, -0.006], [0, 0], [0, 0.004]],
      bone: knee, parent: hip, child: ankle, proxJoint: J[knee], distJoint: J[ankle], blend: 0.04, region: 4, seg: 16, sub: 3,
    });
    // brazo: manga y bíceps
    const ax = side * 0.255;
    const sh = side > 0 ? 3 : 5;
    const el = sh + 1;
    sb.loft({ path: [[ax, 1.548, 0], [ax, 1.5, 0], [ax, 1.42, 0], [ax, 1.35, 0]], radii: [[0.04, 0.04], [0.07, 0.068], [0.066, 0.063], [0.061, 0.058]], bone: sh, parent: 1, proxJoint: J[sh], blend: 0.04, region: 2, seg: 14, sub: 2, capStart: true, capEnd: true });
    sb.loft({ path: [[ax, 1.375, 0], [ax, 1.3, 0.004], [ax, 1.225, 0]], radii: [[0.05, 0.052], [0.047, 0.05], [0.041, 0.043]], bone: sh, child: el, distJoint: J[el], blend: 0.035, region: 0, seg: 14, sub: 2 });
    // antebrazo y mano
    sb.loft({ path: [[ax, 1.24, 0], [ax, 1.15, 0.004], [ax, 1.04, 0], [ax, 0.955, 0]], radii: [[0.043, 0.044], [0.045, 0.047], [0.036, 0.036], [0.03, 0.028]], bone: el, parent: sh, proxJoint: J[el], blend: 0.035, region: 5, seg: 12, sub: 2 });
    sb.ellipsoid([ax, 0.9, 0.006], [0.031, 0.052, 0.022], el, 6, 10, 8);
  }
  return sb.build();
}

function buildHead() {
  const g = new GeoBuilder().sphere(0.104, 28, 20, 0, 0.12, 0, 1.18);
  const P = g.p;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i];
    const y = P[i + 1] - 0.12;
    const z = P[i + 2];
    let nx = x;
    let nz = z;
    // mandíbula más estrecha y barbilla adelantada
    if (y < 0) {
      const k = Math.min(1, -y / 0.12);
      nx *= 1 - 0.2 * k;
      if (z > 0) nz = z * (1 - 0.05 * k) + 0.008 * k;
    }
    // nariz
    const front = Math.max(0, z / 0.104);
    const nose = Math.exp(-((x / 0.018) ** 2) - (((y + 0.005) / 0.03) ** 2)) * front;
    nz += nose * 0.016;
    // nuca
    if (z < 0 && y > -0.02) nz *= 1.06;
    P[i] = nx;
    P[i + 2] = nz;
  }
  // orejas
  g.sphere(0.022, 8, 6, 0.1, 0.115, -0.005, 1.5).sphere(0.022, 8, 6, -0.1, 0.115, -0.005, 1.5);
  return g.build();
}

function buildHair(style: number) {
  // 0 corto · 1 rapado · 2 rizado · 3 tupé · 4 media melena
  const g = new GeoBuilder();
  const rs = [0.111, 0.107, 0.121, 0.112, 0.113];
  const R = rs[style];
  g.sphere(R, 28, 16, 0, 0.12, 0, 1.17, style === 4 ? 0.86 : 0.74);
  const P = g.p;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i];
    const y = P[i + 1] - 0.12;
    const z = P[i + 2];
    const f = Math.max(0, z / R); // frente
    const b = Math.max(0, -z / R); // nuca
    // línea del pelo: alta en la frente, baja en la nuca
    const line = 0.005 + f * f * 0.06 - b * (style === 4 ? 0.11 : 0.055) + (style === 3 ? 0.006 : 0);
    let k = 1;
    let dy = 0;
    if (y < line) k = 0.84; // por debajo de la línea: queda dentro de la cabeza
    else {
      if (style === 2) k += Math.sin(x * 160) * Math.sin(z * 170) * Math.sin(y * 150) * 0.06;
      if (style === 3 && f > 0.3 && y > 0.05) dy = 0.022 * f;
      if (style === 1) k = 0.985;
    }
    P[i] = x * k;
    P[i + 2] = z * k;
    P[i + 1] = 0.12 + y * (k < 0.9 ? 0.9 : 1) + dy;
  }
  return g.build();
}

export class PlayerModels {
  private body: Mesh;
  private head: Mesh;
  private hairs: Mesh[];
  private boot: Mesh;
  private shadowBlob: Mesh;
  private ring: Mesh;
  private arrow: Mesh;
  private faceTex: WebGLTexture;
  private hairTex: WebGLTexture;
  private B = Array.from({ length: 13 }, () => mat4());
  private skin = new Float32Array(13 * 16);
  private regions = new Float32Array(21);
  private t1 = mat4();
  private t2 = mat4();
  private root = mat4();
  private pose: Pose = {} as Pose;

  constructor(private r: Renderer) {
    this.body = r.createSkinnedMesh(buildBody());
    this.head = r.createMesh(buildHead());
    this.hairs = [0, 1, 2, 3, 4].map((st) => r.createMesh(buildHair(st)));
    const boot = new GeoBuilder().sphere(0.05, 14, 10, 0, -0.04, 0.05, 0.8);
    const BP = boot.p;
    for (let i = 0; i < BP.length; i += 3) BP[i + 2] = 0.05 + (BP[i + 2] - 0.05) * 2.7; // alargada
    boot.box(0.088, 0.016, 0.27, 0, -0.072, 0.05);
    this.boot = r.createMesh(boot.build());
    this.shadowBlob = r.createMesh(new GeoBuilder().plane(1.1, 1.1, 0, 0.015, 0).build());
    const ring = new GeoBuilder();
    const seg = 40;
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI * 2;
      const a1 = ((k + 1) / seg) * Math.PI * 2;
      const R = 0.62;
      const r0 = 0.5;
      ring.quad([Math.cos(a0) * R, 0, Math.sin(a0) * R], [Math.cos(a0) * r0, 0, Math.sin(a0) * r0], [Math.cos(a1) * r0, 0, Math.sin(a1) * r0], [Math.cos(a1) * R, 0, Math.sin(a1) * R], [0, 1, 0]);
    }
    this.ring = r.createMesh(ring.build());
    this.arrow = r.createMesh(new GeoBuilder().cylinder(0.15, 0.3, 3, 0, -0.3, 0, 'y', 0.0).build());
    this.faceTex = r.createTexture(faceTexture());
    this.hairTex = r.createTexture(hairTexture(), { repeat: true });
    this.blobTex = r.createTexture(blobTexture());
  }
  private blobTex: WebGLTexture;

  static visual(team: 0 | 1, slot: number, seed: number): PlayerVisual {
    const h = (n: number) => Math.abs(Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453) % 1;
    return {
      team, slot, skin: SKINS[Math.floor(h(1) * SKINS.length)], hair: HAIRS[Math.floor(h(2) * HAIRS.length)], boot: BOOTS[Math.floor(h(3) * BOOTS.length)], hairStyle: Math.floor(h(4) * 5) % 5,
      x: 0, z: 0, y: 0, rot: 0, speed: 0, phase: h(5) * 6, anim: 0, animT: 0, prevAnim: 0, diveSide: 1, lean: 0, turnLean: 0,
    };
  }

  private computePose(v: PlayerVisual): Pose {
    const p = this.pose;
    const s = v.speed;
    const ph = v.phase;
    const A = Math.min(0.95, s * 0.115);
    const sw = Math.sin(ph);
    const cw = Math.cos(ph);
    // locomoción base
    p.spin = 0;
    p.bodyPitch = Math.min(0.22, s * 0.022) + v.lean;
    p.bodyRoll = v.turnLean;
    p.y = s > 0.3 ? -0.025 + Math.abs(sw) * Math.min(0.06, s * 0.009) : Math.sin(v.animT * 2) * 0.004;
    p.torsoPitch = 0.04 + s * 0.012;
    p.torsoRoll = 0;
    p.twist = sw * A * 0.25;
    p.headPitch = -p.bodyPitch * 0.6;
    p.hipL = A * sw;
    p.hipR = -A * sw;
    p.kneeL = 0.12 + A * 1.5 * Math.max(0, cw) + (s > 0.3 ? 0.1 : 0);
    p.kneeR = 0.12 + A * 1.5 * Math.max(0, -cw) + (s > 0.3 ? 0.1 : 0);
    p.hipOutL = 0.03;
    p.hipOutR = -0.03;
    p.shL = -A * 0.95 * sw;
    p.shR = A * 0.95 * sw;
    p.armOutL = 0.12;
    p.armOutR = -0.12;
    p.elL = 0.35 + s * 0.11;
    p.elR = 0.35 + s * 0.11;
    const t = v.animT;
    switch (v.anim) {
      case Anim.Kick:
      case Anim.Pass: {
        const big = v.anim === Anim.Kick ? 1 : 0.65;
        const k = clamp01(t / (v.anim === Anim.Kick ? 0.45 : 0.38));
        let hip: number;
        let knee: number;
        if (k < 0.35) {
          const q = smooth(k / 0.35);
          hip = -0.7 * big * q;
          knee = 1.3 * big * q;
        } else if (k < 0.55) {
          const q = smooth((k - 0.35) / 0.2);
          hip = -0.7 * big + (1.25 * big + 0.7 * big) * q;
          knee = 1.3 * big * (1 - q) + 0.1;
        } else {
          const q = smooth((k - 0.55) / 0.45);
          hip = 1.25 * big * (1 - q);
          knee = 0.1 + 0.3 * q;
        }
        p.hipR = hip;
        p.kneeR = knee;
        p.hipL = -0.15;
        p.kneeL = 0.35;
        p.armOutL = 0.7 * big;
        p.armOutR = -0.5 * big;
        p.shL = 0.3;
        p.shR = -0.3;
        p.torsoPitch = -0.12 * big + 0.15 * (k > 0.4 ? 1 : 0);
        p.twist = (k < 0.4 ? -0.3 : 0.25) * big;
        p.y = -0.04;
        break;
      }
      case Anim.Header: {
        const k = clamp01(t / 0.6);
        const jump = Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.5;
        p.y = jump;
        p.torsoPitch = k < 0.35 ? -0.35 : 0.45 * (1 - (k - 0.35) / 0.65);
        p.headPitch = k < 0.35 ? -0.3 : 0.5;
        p.shL = p.shR = 1.0;
        p.armOutL = 0.6;
        p.armOutR = -0.6;
        p.kneeL = p.kneeR = 0.6;
        p.hipL = p.hipR = 0.2;
        break;
      }
      case Anim.Tackle: {
        const k = clamp01(t / 0.45);
        const q = Math.sin(k * Math.PI);
        p.hipR = 1.1 * q;
        p.kneeR = 0.15;
        p.hipOutR = -0.35 * q;
        p.kneeL = 0.7 * q;
        p.hipL = -0.2;
        p.bodyPitch = -0.15 * q;
        p.y = -0.12 * q;
        p.armOutL = 0.8;
        p.armOutR = -0.8;
        break;
      }
      case Anim.Slide: {
        const k = clamp01(t / 0.25);
        const end = clamp01((t - 0.75) / 0.2);
        const q = smooth(k) * (1 - end);
        p.bodyPitch = -1.15 * q;
        p.y = -0.55 * q;
        p.hipR = 1.4 * q;
        p.kneeR = 0.05;
        p.hipL = 0.9 * q;
        p.kneeL = 1.5 * q;
        p.shL = p.shR = 0.6 * q;
        p.armOutL = 1.0 * q;
        p.armOutR = -1.0 * q;
        p.torsoPitch = 0.4 * q;
        break;
      }
      case Anim.Fall:
      case Anim.Stumble: {
        const dur = v.anim === Anim.Fall ? 0.4 : 0.5;
        const k = smooth(clamp01(t / dur));
        if (v.anim === Anim.Fall) {
          p.bodyPitch = 1.45 * k;
          p.y = -0.1 * k;
          p.shL = p.shR = 1.6 * k;
          p.armOutL = 0.5;
          p.armOutR = -0.5;
          p.kneeL = p.kneeR = 0.2;
          p.hipL = p.hipR = 0;
        } else {
          const q = Math.sin(clamp01(t / 0.5) * Math.PI);
          p.bodyPitch = 0.35 * q;
          p.shL = -1.5 * q;
          p.shR = 0.8 * q;
          p.armOutL = 0.9;
          p.armOutR = -0.9;
        }
        break;
      }
      case Anim.GetUp: {
        const k = smooth(clamp01(t / 0.75));
        const fromDive = v.prevAnim === Anim.Dive;
        if (fromDive) {
          p.bodyRoll = v.diveSide * 1.35 * (1 - k);
          p.y = -0.2 * (1 - k);
        } else {
          p.bodyPitch = 1.45 * (1 - k);
          p.kneeL = p.kneeR = 1.2 * Math.sin(k * Math.PI);
          p.hipL = p.hipR = 0.9 * Math.sin(k * Math.PI);
          p.y = -0.1 * (1 - k);
        }
        break;
      }
      case Anim.Dive: {
        const k = clamp01(t / 0.35);
        const q = smooth(k);
        const air = Math.sin(clamp01(t / 0.55) * Math.PI) * 0.45;
        p.bodyRoll = v.diveSide * 1.35 * q;
        p.y = air + 0.1;
        p.shL = p.shR = 2.9 * q;
        p.armOutL = 0.25;
        p.armOutR = -0.25;
        p.elL = p.elR = 0.1;
        p.hipL = 0.2;
        p.hipR = -0.1;
        p.kneeL = 0.3;
        p.kneeR = 0.6;
        break;
      }
      case Anim.Celebrate: {
        const j = Math.abs(Math.sin(t * 6)) * 0.28;
        p.y = j;
        p.shL = p.shR = 2.6 + Math.sin(t * 6) * 0.25;
        p.armOutL = 0.45;
        p.armOutR = -0.45;
        p.elL = p.elR = 0.2;
        p.torsoPitch = -0.15;
        p.headPitch = -0.35;
        break;
      }
      case Anim.GkHold:
        p.shL = p.shR = 1.1;
        p.elL = p.elR = 1.2;
        p.armOutL = 0.1;
        p.armOutR = -0.1;
        break;
      case Anim.Throw: {
        const k = clamp01(t / 0.5);
        const wind = v.animT > 5 || k < 0.4;
        p.shL = p.shR = wind ? 3.0 : 3.0 - 2.2 * smooth((k - 0.4) / 0.6);
        p.elL = p.elR = wind ? 1.3 : 1.3 * (1 - smooth((k - 0.4) / 0.6));
        p.torsoPitch = wind ? -0.25 : 0.3;
        p.armOutL = 0.15;
        p.armOutR = -0.15;
        break;
      }
      case Anim.Jockey:
        p.kneeL += 0.45;
        p.kneeR += 0.45;
        p.hipL += 0.3;
        p.hipR += 0.3;
        p.y -= 0.09;
        p.armOutL = 0.55;
        p.armOutR = -0.55;
        p.torsoPitch = 0.25;
        break;
      case Anim.Shield:
        p.armOutL = 0.9;
        p.armOutR = -0.9;
        p.shL = p.shR = 0.4;
        p.torsoPitch = 0.3;
        p.kneeL += 0.3;
        p.kneeR += 0.3;
        p.y -= 0.06;
        break;
      case Anim.Spin: {
        // ruleta: giro completo pisando el balón
        const k = clamp01(t / 0.6);
        p.spin = smooth(k) * Math.PI * 2;
        p.armOutL = 0.7;
        p.armOutR = -0.7;
        p.hipR = 0.3 * Math.sin(k * Math.PI);
        p.kneeR = 0.6 * Math.sin(k * Math.PI);
        p.torsoPitch = 0.15;
        break;
      }
      case Anim.StepOver: {
        // bicicleta: las piernas rodean el balón por fuera
        const k = clamp01(t / 0.55);
        const a = Math.sin(Math.min(1, k * 2) * Math.PI);
        const b2 = Math.sin(Math.max(0, k * 2 - 1) * Math.PI);
        p.hipOutR = -0.55 * a;
        p.hipR = 0.5 * a;
        p.kneeR = 0.4 * a;
        p.hipOutL = 0.55 * b2;
        p.hipL = 0.5 * b2;
        p.kneeL = 0.4 * b2;
        p.bodyRoll = (a - b2) * 0.18;
        p.armOutL = 0.6;
        p.armOutR = -0.6;
        p.torsoPitch = 0.2;
        break;
      }
      case Anim.Rainbow: {
        // sombrero: talón por detrás para elevar el balón
        const k = clamp01(t / 0.5);
        p.hipR = k < 0.4 ? -0.6 * (k / 0.4) : -0.6 + 0.9 * ((k - 0.4) / 0.6);
        p.kneeR = k < 0.4 ? 1.8 * (k / 0.4) : 1.8 * (1 - (k - 0.4) / 0.6);
        p.bodyPitch = 0.25 * Math.sin(k * Math.PI);
        p.armOutL = 0.8;
        p.armOutR = -0.8;
        break;
      }
      case Anim.Roll: {
        // pisada: la suela arrastra el balón hacia un lado
        const k = clamp01(t / 0.5);
        p.hipOutR = -0.35 * Math.sin(k * Math.PI);
        p.hipR = 0.25;
        p.kneeR = 0.35;
        p.kneeL = 0.35;
        p.armOutL = 0.5;
        p.armOutR = -0.5;
        p.torsoPitch = 0.15;
        break;
      }
      case Anim.Skill: {
        const q = Math.sin(clamp01(t / 0.38) * Math.PI);
        p.twist = 0.6 * q;
        p.hipOutR = -0.5 * q;
        p.hipR = 0.4 * q;
        p.armOutL = 0.8 * q + 0.1;
        p.armOutR = -0.8 * q - 0.1;
        break;
      }
    }
    return p;
  }

  draw(v: PlayerVisual, kit: Kit, atlas: WebGLTexture, highlight: Vec3 | null, isGk: boolean) {
    const r = this.r;
    const p = this.computePose(v);
    const B = this.B;
    const t1 = this.t1;
    const t2 = this.t2;
    // huesos en el mundo (misma jerarquía que la pose)
    fromTRS(this.root, v.x, v.y + p.y, v.z, Math.PI / 2 - v.rot + p.spin, p.bodyPitch, p.bodyRoll);
    multiply(B[0], this.root, translation(t1, 0, 0.98, 0));
    multiply(B[1], B[0], fromTRS(t1, 0, 0.02, 0, p.twist, p.torsoPitch, p.torsoRoll));
    multiply(t2, B[1], translation(t1, 0, 0.55, 0));
    multiply(B[2], t2, rotX(t1, p.headPitch * 0.5));
    const arm = (sh: number, side: number, fwd: number, out: number, elb: number) => {
      multiply(t2, B[1], translation(t1, side * 0.255, 0.5, 0));
      multiply(B[sh], t2, rotZ(t1, out));
      multiply(B[sh], B[sh], rotX(t1, -fwd));
      multiply(t2, B[sh], translation(t1, 0, -0.29, 0));
      multiply(B[sh + 1], t2, rotX(t1, -elb));
    };
    arm(3, 1, p.shL, p.armOutL, p.elL);
    arm(5, -1, p.shR, p.armOutR, p.elR);
    const leg = (hip: number, side: number, fwd: number, out: number, knee: number) => {
      multiply(t2, B[0], translation(t1, side * 0.1, -0.04, 0));
      multiply(B[hip], t2, rotZ(t1, out));
      multiply(B[hip], B[hip], rotX(t1, -fwd));
      multiply(t2, B[hip], translation(t1, 0, -0.44, 0));
      multiply(B[hip + 1], t2, rotX(t1, knee));
      multiply(t2, B[hip + 1], translation(t1, 0, -0.42, 0));
      multiply(B[hip + 2], t2, rotX(t1, Math.max(-0.3, -knee * 0.4 + fwd * 0.3)));
    };
    leg(7, 1, p.hipL, p.hipOutL, p.kneeL);
    leg(10, -1, p.hipR, p.hipOutR, p.kneeR);
    for (let i = 0; i < 13; i++) {
      multiply(t2, B[i], translation(t1, -J[i][0], -J[i][1], -J[i][2]));
      this.skin.set(t2, i * 16);
    }
    // colores por zona
    const shirt = hexToRgb(kit.shirt);
    const sleeve = kit.pattern === 'sleeves' ? hexToRgb(kit.shirt2) : shirt;
    const R = this.regions;
    R.set(v.skin, 0);
    R.set([1, 1, 1], 3);
    R.set(sleeve, 6);
    R.set(hexToRgb(kit.shorts), 9);
    R.set(hexToRgb(kit.socks), 12);
    R.set(isGk ? sleeve : v.skin, 15);
    R.set(isGk ? [0.92, 0.95, 0.3] : v.skin, 18);
    const cell = isGk ? 0 : v.slot;
    const uv: [number, number, number, number] = [(cell % 4) * 0.25, Math.floor(cell / 4) * 0.25, 0.25, 0.25];
    r.draw(this.body, this.root, [1, 1, 1], { tex: atlas, uvRect: uv, bones: this.skin, regions: R, castShadow: true, receiveShadow: true, spec: 0.35, rough: 0.62, rim: 0.55 });
    // cabeza con cara y pelo
    multiply(t2, B[2], translation(t1, 0, 0.06, 0.01));
    multiply(t2, t2, rotX(t1, p.headPitch * 0.5));
    r.draw(this.head, t2, v.skin, { tex: this.faceTex, castShadow: true, receiveShadow: true, spec: 0.3, rough: 0.5, rim: 0.5 });
    r.draw(this.hairs[v.hairStyle], t2, v.hair, { tex: this.hairTex, castShadow: false, receiveShadow: true, spec: 0.6, rough: 0.45, rim: 0.4 });
    // botas
    r.draw(this.boot, B[9], v.boot, { receiveShadow: true, spec: 1.2, rough: 0.3, rim: 0.3 });
    r.draw(this.boot, B[12], v.boot, { receiveShadow: true, spec: 1.2, rough: 0.3, rim: 0.3 });
    // sombra de contacto
    fromTRS(t1, v.x, 0, v.z, 0);
    r.draw(this.shadowBlob, t1, [0, 0, 0], { tex: this.blobTex, transparent: true, alpha: 0.55, unlit: 1 });
    // indicador
    if (highlight) {
      fromTRS(t1, v.x, 0.03, v.z, 0);
      r.draw(this.ring, t1, highlight, { emissive: [highlight[0] * 1.6, highlight[1] * 1.6, highlight[2] * 1.6], transparent: true, alpha: 0.9, unlit: 1 });
      fromTRS(t1, v.x, v.y + p.y + 2.35 + Math.sin(v.animT * 5) * 0.05, v.z, 0);
      r.draw(this.arrow, t1, highlight, { emissive: [highlight[0] * 2, highlight[1] * 2, highlight[2] * 2], unlit: 0.6 });
    }
  }
}

/** Cara en escala de grises (se multiplica por el tono de piel). */
function faceTexture(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 512, 256);
  const cx = 128; // u = 0.25 = frente
  // mejillas y sombras suaves
  const grad = g.createRadialGradient(cx, 150, 10, cx, 150, 90);
  grad.addColorStop(0, 'rgba(255,235,230,0.0)');
  grad.addColorStop(1, 'rgba(120,90,80,0.18)');
  g.fillStyle = grad;
  g.fillRect(cx - 120, 60, 240, 180);
  for (const s of [-1, 1]) {
    const ex = cx + s * 27;
    // cejas
    g.strokeStyle = 'rgba(40,25,20,0.95)';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(ex - 14, 104 - (s > 0 ? 0 : 1));
    g.quadraticCurveTo(ex, 97, ex + 14, 103);
    g.stroke();
    // ojos
    g.fillStyle = '#f4efe9';
    g.beginPath();
    g.ellipse(ex, 120, 11, 6, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#3a2a1e';
    g.beginPath();
    g.arc(ex + s * 1, 120, 5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0a0705';
    g.beginPath();
    g.arc(ex + s * 1, 120, 2.4, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(30,20,15,0.8)';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(ex, 120, 11, 6, 0, Math.PI, Math.PI * 2);
    g.stroke();
  }
  // nariz
  g.fillStyle = 'rgba(120,80,70,0.35)';
  g.beginPath();
  g.ellipse(cx, 150, 9, 5, 0, 0, Math.PI * 2);
  g.fill();
  // boca
  g.fillStyle = 'rgba(170,95,90,0.95)';
  g.beginPath();
  g.ellipse(cx, 172, 15, 4.5, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(80,40,35,0.8)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx - 15, 172);
  g.lineTo(cx + 15, 172);
  g.stroke();
  return c;
}

function hairTexture(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    g.strokeStyle = `rgba(0,0,0,${0.08 + Math.random() * 0.2})`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (Math.random() - 0.5) * 4, y + 6 + Math.random() * 8);
    g.stroke();
  }
  return c;
}

function blobTexture(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  grad.addColorStop(0, 'rgba(255,255,255,0.75)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}
