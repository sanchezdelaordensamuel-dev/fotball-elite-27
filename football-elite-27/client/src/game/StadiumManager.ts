// StadiumManager: césped, líneas, porterías con red, gradas con público, vallas LED,
// focos, marcador electrónico, túnel de vestuarios y banquillos.
import { GOAL, PITCH, StadiumId } from '../../../shared/constants';
import { GeoBuilder } from '../render/geometry';
import { Lighting, Mesh, Renderer } from '../render/Renderer';
import { Vec3, hexToRgb, mat4 } from '../render/math';
import { PITCH_TEX, adsTexture, drawScoreboard, netTexture, pitchTexture, scoreboardCanvas, seatsTexture } from '../render/textures';

interface Part {
  mesh: Mesh;
  color: Vec3;
  tex?: WebGLTexture;
  emissive?: Vec3;
  transparent?: boolean;
  alpha?: number;
  noCull?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  unlit?: number;
  scroll?: number;
  spec?: number;
  rough?: number;
  mode?: number;
}

const PRESETS: Record<StadiumId, { time: 'night' | 'day' | 'sunset'; seats: [string, string]; roof: string; tiers: number; light: Lighting }> = {
  elite: {
    time: 'night',
    seats: ['#1d3a8a', '#0d1430'],
    roof: '#171b26',
    tiers: 3,
    light: {
      lightDir: norm([0.25, 1, 0.45]),
      lightColor: [1.9, 1.86, 1.78],
      sky: [0.19, 0.21, 0.29],
      ground: [0.05, 0.07, 0.05],
      fogColor: [0.012, 0.016, 0.032],
      fog: [170, 430],
      skyTop: [0.002, 0.003, 0.012],
      skyHorizon: [0.035, 0.045, 0.1],
      stars: 0.5,
      exposure: 1.0,
      bloom: 0.45,
    },
  },
  costa: {
    time: 'sunset',
    seats: ['#e46c2b', '#2b1c16'],
    roof: '#3a2a22',
    tiers: 2,
    light: {
      lightDir: norm([-0.85, 0.42, 0.3]),
      lightColor: [2.5, 1.65, 1.02],
      sky: [0.3, 0.26, 0.31],
      ground: [0.11, 0.07, 0.045],
      fogColor: [0.5, 0.3, 0.22],
      fog: [190, 540],
      skyTop: [0.05, 0.07, 0.2],
      skyHorizon: [1.5, 0.62, 0.26],
      stars: 0,
      exposure: 1.0,
      bloom: 0.45,
    },
  },
  norte: {
    time: 'day',
    seats: ['#b0182c', '#e9e9ee'],
    roof: '#c9ccd4',
    tiers: 2,
    light: {
      lightDir: norm([0.35, 0.85, 0.4]),
      lightColor: [2.5, 2.4, 2.2],
      sky: [0.38, 0.45, 0.62],
      ground: [0.14, 0.16, 0.11],
      fogColor: [0.55, 0.7, 0.95],
      fog: [230, 680],
      skyTop: [0.1, 0.27, 0.8],
      skyHorizon: [0.62, 0.78, 1.05],
      stars: 0,
      exposure: 0.95,
      bloom: 0.3,
    },
  },
};

function norm(v: number[]): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
}

export class StadiumManager {
  private parts: Part[] = [];
  private I = mat4();
  readonly lighting: Lighting;
  private sbCanvas: HTMLCanvasElement;
  private sbCtx: CanvasRenderingContext2D;
  private sbTex: WebGLTexture;
  private sbKey = '';
  private t = 0;

  constructor(private r: Renderer, stadium: StadiumId, colors: { home: string; away: string; homeShort: string; awayShort: string }, quality: number) {
    const P = PRESETS[stadium] ?? PRESETS.elite;
    this.lighting = P.light;
    const night = P.time === 'night';
    const add = (g: GeoBuilder, color: string | Vec3, o: Omit<Part, 'mesh' | 'color'> = {}) => {
      this.parts.push({ mesh: r.createMesh(g.build()), color: typeof color === 'string' ? hexToRgb(color) : color, ...o });
    };

    // ---- suelo exterior y césped ----
    add(new GeoBuilder().plane(420, 340, 0, -0.02, 0), P.time === 'day' ? '#4a5a44' : '#20281f', { receiveShadow: true });
    const pt = r.createTexture(pitchTexture(quality, P.time));
    add(new GeoBuilder().plane(PITCH_TEX.halfX * 2, PITCH_TEX.halfZ * 2, 0, 0, 0), [1, 1, 1], { tex: pt, receiveShadow: true, mode: 1 });
    // pista perimetral
    const track = new GeoBuilder();
    track.box(PITCH_TEX.halfX * 2 + 14, 0.02, 4, 0, 0.0, -(PITCH_TEX.halfZ + 2));
    track.box(PITCH_TEX.halfX * 2 + 14, 0.02, 4, 0, 0.0, PITCH_TEX.halfZ + 2);
    track.box(7, 0.02, PITCH_TEX.halfZ * 2, -(PITCH_TEX.halfX + 3.5), 0, 0);
    track.box(7, 0.02, PITCH_TEX.halfZ * 2, PITCH_TEX.halfX + 3.5, 0, 0);
    add(track, '#2f6a3a', { receiveShadow: true, mode: 1 });

    // ---- porterías ----
    const posts = new GeoBuilder();
    const nets = new GeoBuilder();
    const D = GOAL.depth;
    for (const s of [-1, 1]) {
      const gx = s * PITCH.halfL;
      const pz = GOAL.halfW + GOAL.postR;
      posts.cylinder(GOAL.postR, GOAL.height + GOAL.postR, 14, gx, 0, -pz);
      posts.cylinder(GOAL.postR, GOAL.height + GOAL.postR, 14, gx, 0, pz);
      posts.cylinder(GOAL.postR, pz * 2, 14, gx, GOAL.height + GOAL.postR, -pz, 'z');
      // estructura trasera
      const bx = gx + s * D;
      posts.cylinder(0.025, 2 * pz, 8, bx, 0.03, -pz, 'z');
      posts.cylinder(0.025, 2 * pz, 8, bx, GOAL.height * 0.75, -pz, 'z');
      for (const sz of [-1, 1]) {
        posts.cylinder(0.025, GOAL.height * 0.75, 8, bx, 0, sz * pz);
        posts.cylinder(0.025, D, 8, Math.min(gx, bx), GOAL.height, sz * pz, 'x');
        posts.cylinder(0.025, D, 8, Math.min(gx, bx), 0.03, sz * pz, 'x');
      }
      // redes (fondo inclinado, laterales y techo)
      const H = GOAL.height;
      const W = GOAL.halfW;
      const backTop = H * 0.75;
      nets.quad([bx, 0, -W], [bx, 0, W], [bx, backTop, W], [bx, backTop, -W], [-s, 0, 0], [0, 4, 8, 4, 8, 0, 0, 0]);
      nets.quad([bx, backTop, -W], [bx, backTop, W], [gx, H, W], [gx, H, -W], [-s, 1, 0], [0, 2, 8, 2, 8, 0, 0, 0]);
      for (const sz of [-1, 1]) {
        nets.quad([gx, 0, sz * W], [bx, 0, sz * W], [bx, backTop, sz * W], [gx, H, sz * W], [0, 0, -sz], [0, 4, 2, 4, 2, 0.6, 0, 0]);
      }
      // banderines de córner
      for (const sz of [-1, 1]) {
        posts.cylinder(0.02, 1.5, 6, gx, 0, sz * PITCH.halfW);
      }
    }
    add(posts, '#f4f6f8', { castShadow: true, receiveShadow: true, spec: 1.0, rough: 0.3 });
    add(nets, '#ffffff', { tex: r.createTexture(netTexture(), { repeat: true }), transparent: true, noCull: true, alpha: 0.9 });
    const flags = new GeoBuilder();
    for (const s of [-1, 1]) for (const sz of [-1, 1]) {
      flags.quad([s * PITCH.halfL, 1.15, sz * PITCH.halfW], [s * PITCH.halfL + s * 0.45, 1.25, sz * PITCH.halfW], [s * PITCH.halfL + s * 0.45, 1.5, sz * PITCH.halfW], [s * PITCH.halfL, 1.5, sz * PITCH.halfW], [0, 0, 1]);
    }
    add(flags, '#ffd21f', { noCull: true, emissive: [0.15, 0.12, 0] });

    // ---- vallas LED ----
    const ads = new GeoBuilder();
    const adZ = PITCH.halfW + 4.2;
    const adX = PITCH.halfL + 5;
    const seg = (x1: number, z1: number, x2: number, z2: number) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const nx = (z2 - z1) / len;
      const nz = -(x2 - x1) / len;
      ads.quad([x1, 0, z1], [x2, 0, z2], [x2, 0.95, z2], [x1, 0.95, z1], [nx, 0, nz], [0, 1, len / 20, 1, len / 20, 0, 0, 0]);
    };
    seg(adX, -adZ, -adX, -adZ);
    seg(-adX, adZ, adX, adZ);
    seg(-adX, -adZ, -adX, -GOAL.halfW - 4);
    seg(-adX, GOAL.halfW + 4, -adX, adZ);
    seg(adX, adZ, adX, GOAL.halfW + 4);
    seg(adX, -GOAL.halfW - 4, adX, -adZ);
    add(ads, night ? [1.45, 1.45, 1.45] : [1.15, 1.15, 1.15], { tex: r.createTexture(adsTexture(), { repeat: true }), noCull: true, scroll: 0.02, unlit: 1 });

    // ---- gradas ----
    const seatsG = new GeoBuilder();
    const roofG = new GeoBuilder();
    const wallG = new GeoBuilder();
    const crowdOff: number[] = [];
    const crowdCol: number[] = [];
    const hc = hexToRgb(colors.home);
    const ac = hexToRgb(colors.away);
    let seed = 99;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const density = quality >= 2 ? 0.9 : quality === 1 ? 0.65 : 0.4;
    const rowsPerTier = 16;
    const stand = (side: 'n' | 's' | 'e' | 'w') => {
      const along = side === 'n' || side === 's' ? 136 : 96;
      const startOut = side === 'n' || side === 's' ? PITCH.halfW + 8 : PITCH.halfL + 9;
      const sgn = side === 'n' || side === 'e' ? 1 : -1;
      const toWorld = (u: number, out: number): [number, number] => (side === 'n' || side === 's' ? [u, sgn * out] : [sgn * out, u]);
      let out = startOut;
      let y = 0.6;
      for (let tier = 0; tier < P.tiers; tier++) {
        if (tier > 0) {
          // palco / anillo intermedio
          const [wx, wz] = toWorld(0, out + 1);
          wallG.box(side === 'n' || side === 's' ? along : 2, 2.4, side === 'n' || side === 's' ? 2 : along, wx, y + 1.2, wz);
          out += 2;
          y += 2.4;
        }
        const rows = tier === 0 ? rowsPerTier : rowsPerTier - 2;
        for (let r2 = 0; r2 < rows; r2++) {
          const [cx, cz] = toWorld(0, out + 0.45);
          const isNS = side === 'n' || side === 's';
          seatsG.box(isNS ? along : 0.9, y, isNS ? 0.9 : along, cx, y / 2, cz, 0, 0.5);
          // público
          const n = Math.floor(along / 0.6);
          for (let k = 0; k < n; k++) {
            if (rnd() > density) continue;
            const u = -along / 2 + (k + 0.5) * 0.6 + (rnd() - 0.5) * 0.12;
            const [px, pz] = toWorld(u, out + 0.45);
            crowdOff.push(px, y, pz, rnd() * 10);
            const t = rnd();
            const c = t < 0.45 ? hc : t < 0.8 ? ac : t < 0.9 ? [0.92, 0.92, 0.92] : [0.12, 0.12, 0.14];
            const sh = 0.75 + rnd() * 0.35;
            crowdCol.push(c[0] * sh, c[1] * sh, c[2] * sh);
          }
          out += 0.9;
          y += 0.42;
        }
      }
      // muro trasero y techo
      const isNS = side === 'n' || side === 's';
      const [bx, bz] = toWorld(0, out + 0.5);
      wallG.box(isNS ? along : 1, y + 4, isNS ? 1 : along, bx, (y + 4) / 2, bz);
      const depth = out - startOut + 4;
      const [rx, rz] = toWorld(0, startOut + depth / 2 + 1);
      roofG.box(isNS ? along + 4 : depth, 0.6, isNS ? depth : along + 4, rx, y + 6, rz);
      // tira de focos en el borde del techo
      const [lx, lz] = toWorld(0, startOut + 2);
      lights.box(isNS ? along : 0.5, 0.35, isNS ? 0.5 : along, lx, y + 5.6, lz);
      // pilares
      for (const u of [-along / 2, -along / 6, along / 6, along / 2]) {
        const [px, pz] = toWorld(u, out + 0.5);
        wallG.box(0.8, y + 6, 0.8, px, (y + 6) / 2, pz);
      }
      return y;
    };
    const lights = new GeoBuilder();
    for (const s of ['n', 's', 'e', 'w'] as const) stand(s);
    const seatTex = r.createTexture(seatsTexture(P.seats[0], P.seats[1]), { repeat: true });
    add(seatsG, [1, 1, 1], { tex: seatTex, receiveShadow: false });
    add(wallG, P.time === 'day' ? '#b8bcc6' : '#2a2f3d');
    add(roofG, P.roof, { spec: 0.3 });
    add(lights, night ? [1, 1, 1] : [0.9, 0.9, 0.85], { emissive: night ? [14, 14, 13] : P.time === 'sunset' ? [5, 4.6, 4] : [0.4, 0.4, 0.4] });
    const count = crowdOff.length / 4;
    r.createCrowd(new Float32Array(crowdOff), new Float32Array(crowdCol), count, crowdAtlas());

    // ---- túnel de vestuarios y banquillos (lado lejano, z negativo) ----
    const tunnel = new GeoBuilder();
    const tz = -(PITCH.halfW + 6.5);
    tunnel.box(4.4, 0.25, 6, 0, 3.1, tz);
    tunnel.box(0.25, 3.1, 6, -2.1, 1.55, tz);
    tunnel.box(0.25, 3.1, 6, 2.1, 1.55, tz);
    add(tunnel, colors.home, { castShadow: true, spec: 0.4 });
    add(new GeoBuilder().box(3.9, 3, 0.2, 0, 1.5, tz - 3), '#050608');
    const dug = new GeoBuilder();
    const glass = new GeoBuilder();
    const subsH = new GeoBuilder();
    const subsA = new GeoBuilder();
    for (const s of [-1, 1]) {
      const cx = s * 14;
      const dz = -(PITCH.halfW + 5.8);
      dug.box(9, 0.45, 1.2, cx, 0.45, dz - 0.4);
      dug.box(9, 2.4, 0.15, cx, 1.2, dz - 1.1);
      glass.box(9.2, 0.08, 2.4, cx, 2.45, dz - 0.2);
      glass.box(0.08, 2.4, 2.4, cx - 4.6, 1.2, dz - 0.2);
      glass.box(0.08, 2.4, 2.4, cx + 4.6, 1.2, dz - 0.2);
      const subs = s < 0 ? subsH : subsA;
      for (let k = 0; k < 6; k++) {
        const x = cx - 3.5 + k * 1.3;
        subs.box(0.45, 0.6, 0.35, x, 0.95, dz - 0.45);
        subs.box(0.22, 0.24, 0.22, x, 1.4, dz - 0.45);
      }
    }
    add(dug, '#1b1f2a', { castShadow: true });
    add(glass, '#9fd8ff', { transparent: true, alpha: 0.28, spec: 1.5, rough: 0.15 });
    add(subsH, colors.home);
    add(subsA, colors.away);

    // ---- torres de iluminación ----
    const towers = new GeoBuilder();
    const lamps = new GeoBuilder();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * (PITCH.halfL + 18);
      const z = sz * (PITCH.halfW + 24);
      towers.box(1.2, 44, 1.2, x, 22, z);
      lamps.box(7, 4, 0.6, x, 45, z, Math.atan2(-z, -x) + Math.PI / 2);
    }
    add(towers, '#3a3f4b');
    add(lamps, [1, 1, 1], { emissive: night ? [22, 22, 20] : P.time === 'sunset' ? [8, 7.5, 6.5] : [0.4, 0.4, 0.4] });

    // ---- marcador electrónico ----
    [this.sbCanvas, this.sbCtx] = scoreboardCanvas();
    drawScoreboard(this.sbCtx, colors.homeShort, colors.awayShort, 0, 0, "00:00", colors.home, colors.away);
    this.sbTex = r.createTexture(this.sbCanvas);
    const sb = new GeoBuilder();
    const sbz = -(PITCH.halfW + 8 + 17 * 0.9 + 12);
    const sbY = 26;
    sb.quad([-10, sbY, sbz], [10, sbY, sbz], [10, sbY + 7.5, sbz], [-10, sbY + 7.5, sbz], [0, 0, 1]);
    add(sb, [1.35, 1.35, 1.35], { tex: this.sbTex, unlit: 1 });
    add(new GeoBuilder().box(21, 8.5, 1, 0, sbY + 3.75, sbz - 0.6).box(1, sbY, 1, -6, sbY / 2, sbz - 0.8).box(1, sbY, 1, 6, sbY / 2, sbz - 0.8), '#0b0d12');
  }

  updateScoreboard(home: string, away: string, sh: number, sa: number, clock: string, c1: string, c2: string) {
    const key = `${sh}-${sa}-${clock}`;
    if (key === this.sbKey) return;
    this.sbKey = key;
    drawScoreboard(this.sbCtx, home, away, sh, sa, clock, c1, c2);
    this.r.updateTexture(this.sbTex, this.sbCanvas);
  }

  draw(dt: number) {
    this.t += dt;
    for (const p of this.parts) {
      this.r.draw(p.mesh, this.I, p.color, {
        tex: p.tex,
        emissive: p.emissive,
        transparent: p.transparent,
        alpha: p.alpha,
        noCull: p.noCull,
        castShadow: p.castShadow,
        receiveShadow: p.receiveShadow,
        unlit: p.unlit,
        spec: p.spec,
        rough: p.rough,
        mode: p.mode,
        uvOffset: p.scroll ? [this.t * p.scroll, 0] : undefined,
      });
    }
  }
}

/** Atlas de aficionados: 4 variantes x 2 poses (normal / brazos arriba).
 *  Canal R = camiseta (color del equipo), G = sombreado, A = recorte. */
function crowdAtlas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 512, 256);
  const skin = (l: number) => `rgb(0,${l},0)`;
  const shirt = (l: number) => `rgb(255,${l},0)`;
  for (let v = 0; v < 4; v++) {
    for (let up = 0; up < 2; up++) {
      const ox = v * 128;
      const oy = up * 128;
      const w = 34 + v * 4;
      const cx = ox + 64;
      // torso
      g.fillStyle = shirt(215);
      g.beginPath();
      g.moveTo(cx - w, oy + 128);
      g.lineTo(cx - w + 4, oy + 62);
      g.quadraticCurveTo(cx, oy + 50, cx + w - 4, oy + 62);
      g.lineTo(cx + w, oy + 128);
      g.fill();
      g.fillStyle = shirt(150);
      g.fillRect(cx - w, oy + 112, w * 2, 16);
      // brazos
      g.strokeStyle = shirt(190);
      g.lineCap = 'round';
      g.lineWidth = 13;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(cx + s * (w - 6), oy + 70);
        if (up) g.lineTo(cx + s * (w + 4), oy + 22);
        else g.lineTo(cx + s * (w + 2), oy + 112);
        g.stroke();
        g.fillStyle = skin(190);
        g.beginPath();
        g.arc(cx + s * (w + (up ? 4 : 2)), oy + (up ? 16 : 116), 7, 0, Math.PI * 2);
        g.fill();
      }
      // bufanda en algunas variantes
      if (v === 1 || v === 3) {
        g.fillStyle = shirt(255);
        g.fillRect(cx - 16, oy + 56, 32, 9);
      }
      // cabeza y pelo / gorra
      g.fillStyle = skin(205);
      g.beginPath();
      g.ellipse(cx, oy + 38, 15, 18, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = v === 2 ? shirt(120) : skin(45);
      g.beginPath();
      g.ellipse(cx, oy + 28, 16, v === 2 ? 10 : 11, 0, Math.PI, Math.PI * 2);
      g.fill();
    }
  }
  return c;
}
