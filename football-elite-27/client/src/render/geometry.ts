// Generadores de geometría y combinador para mallas estáticas.
export interface Geometry {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: number[];
}

export class GeoBuilder {
  p: number[] = [];
  n: number[] = [];
  t: number[] = [];
  i: number[] = [];

  private vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number) {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.t.push(u, v);
    return this.p.length / 3 - 1;
  }

  /** Cuadrilátero con 4 esquinas (orden antihorario visto desde la cara). */
  quad(a: number[], b: number[], c: number[], d: number[], n: number[], uv: number[] = [0, 1, 1, 1, 1, 0, 0, 0]) {
    const i0 = this.vert(a[0], a[1], a[2], n[0], n[1], n[2], uv[0], uv[1]);
    const i1 = this.vert(b[0], b[1], b[2], n[0], n[1], n[2], uv[2], uv[3]);
    const i2 = this.vert(c[0], c[1], c[2], n[0], n[1], n[2], uv[4], uv[5]);
    const i3 = this.vert(d[0], d[1], d[2], n[0], n[1], n[2], uv[6], uv[7]);
    this.i.push(i0, i1, i2, i0, i2, i3);
  }

  /** Caja centrada en (x,y,z) con rotación yaw. uvScale>0 repite la textura por metro. */
  box(w: number, h: number, d: number, x = 0, y = 0, z = 0, yaw = 0, uvScale = 0) {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const tr = (px: number, py: number, pz: number) => [x + px * c + pz * s, y + py, z - px * s + pz * c];
    const rn = (nx: number, ny: number, nz: number) => [nx * c + nz * s, ny, -nx * s + nz * c];
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const uv = (a: number, b: number) => (uvScale > 0 ? [0, b * uvScale, a * uvScale, b * uvScale, a * uvScale, 0, 0, 0] : undefined);
    // +z
    this.quad(tr(-hw, -hh, hd), tr(hw, -hh, hd), tr(hw, hh, hd), tr(-hw, hh, hd), rn(0, 0, 1), uv(w, h));
    // -z
    this.quad(tr(hw, -hh, -hd), tr(-hw, -hh, -hd), tr(-hw, hh, -hd), tr(hw, hh, -hd), rn(0, 0, -1), uv(w, h));
    // +x
    this.quad(tr(hw, -hh, hd), tr(hw, -hh, -hd), tr(hw, hh, -hd), tr(hw, hh, hd), rn(1, 0, 0), uv(d, h));
    // -x
    this.quad(tr(-hw, -hh, -hd), tr(-hw, -hh, hd), tr(-hw, hh, hd), tr(-hw, hh, -hd), rn(-1, 0, 0), uv(d, h));
    // +y
    this.quad(tr(-hw, hh, hd), tr(hw, hh, hd), tr(hw, hh, -hd), tr(-hw, hh, -hd), rn(0, 1, 0), uv(w, d));
    // -y
    this.quad(tr(-hw, -hh, -hd), tr(hw, -hh, -hd), tr(hw, -hh, hd), tr(-hw, -hh, hd), rn(0, -1, 0), uv(w, d));
    return this;
  }

  /** Cilindro vertical (eje Y) desde y0 hasta y1, o tumbado si axis = 'x' | 'z'. */
  cylinder(r: number, len: number, seg = 12, x = 0, y = 0, z = 0, axis: 'y' | 'x' | 'z' = 'y', r2 = r, caps = true) {
    const map = (a: number, b: number, c: number): number[] => (axis === 'y' ? [a, b, c] : axis === 'x' ? [b, a, c] : [a, c, b]);
    const base = this.p.length / 3;
    for (let k = 0; k <= seg; k++) {
      const ang = (k / seg) * Math.PI * 2;
      const cx = Math.cos(ang);
      const cz = Math.sin(ang);
      for (const [yy, rr] of [[0, r], [len, r2]] as const) {
        const pp = map(cx * rr, yy, cz * rr);
        const nn = map(cx, (r - r2) / len, cz);
        const nl = Math.hypot(nn[0], nn[1], nn[2]);
        this.vert(x + pp[0], y + pp[1], z + pp[2], nn[0] / nl, nn[1] / nl, nn[2] / nl, k / seg, yy / len);
      }
    }
    const flip = axis !== 'y'; // el cambio de ejes es una reflexión: invertir el orden
    for (let k = 0; k < seg; k++) {
      const a = base + k * 2;
      if (flip) this.i.push(a, a + 3, a + 1, a, a + 2, a + 3);
      else this.i.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
    if (caps) {
      for (const [yy, rr, sgn] of [[0, r, -1], [len, r2, 1]] as const) {
        const nn = map(0, sgn, 0);
        const c0 = this.p.length / 3;
        const cp = map(0, yy, 0);
        this.vert(x + cp[0], y + cp[1], z + cp[2], nn[0], nn[1], nn[2], 0.5, 0.5);
        for (let k = 0; k <= seg; k++) {
          const ang = (k / seg) * Math.PI * 2;
          const pp = map(Math.cos(ang) * rr, yy, Math.sin(ang) * rr);
          this.vert(x + pp[0], y + pp[1], z + pp[2], nn[0], nn[1], nn[2], 0.5 + Math.cos(ang) * 0.5, 0.5 + Math.sin(ang) * 0.5);
        }
        for (let k = 0; k < seg; k++) {
          if ((sgn > 0) !== flip) this.i.push(c0, c0 + 2 + k, c0 + 1 + k);
          else this.i.push(c0, c0 + 1 + k, c0 + 2 + k);
        }
      }
    }
    return this;
  }

  sphere(r: number, seg = 16, rings = 12, x = 0, y = 0, z = 0, sy = 1, top = 1) {
    const base = this.p.length / 3;
    for (let j = 0; j <= rings; j++) {
      const v = (j / rings) * top;
      const th = v * Math.PI;
      for (let k = 0; k <= seg; k++) {
        const u = k / seg;
        const ph = u * Math.PI * 2;
        const nx = Math.sin(th) * Math.cos(ph);
        const ny = Math.cos(th);
        const nz = Math.sin(th) * Math.sin(ph);
        this.vert(x + nx * r, y + ny * r * sy, z + nz * r, nx, ny, nz, u, v);
      }
    }
    for (let j = 0; j < rings; j++) {
      for (let k = 0; k < seg; k++) {
        const a = base + j * (seg + 1) + k;
        const b = a + seg + 1;
        this.i.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    return this;
  }

  /** Plano horizontal (XZ) centrado. */
  plane(w: number, d: number, x = 0, y = 0, z = 0, uvW = 1, uvD = 1) {
    this.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], [0, 1, 0], [0, uvD, uvW, uvD, uvW, 0, 0, 0]);
    return this;
  }

  build(): Geometry {
    return { positions: new Float32Array(this.p), normals: new Float32Array(this.n), uvs: new Float32Array(this.t), indices: this.i };
  }
}

/** Torso troncocónico con UV: frente en u∈[0,0.5], espalda en u∈[0.5,1]. */
export function torsoGeometry(wTop: number, wBot: number, h: number, dTop: number, dBot: number): Geometry {
  const g = new GeoBuilder();
  const y0 = 0;
  const y1 = h;
  const P = (sx: number, sy: number, sz: number) => {
    const w = sy ? wTop / 2 : wBot / 2;
    const d = sy ? dTop / 2 : dBot / 2;
    return [sx * w, sy ? y1 : y0, sz * d];
  };
  const nrm = (a: number[], b: number[], c: number[]) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    return [nx / l, ny / l, nz / l];
  };
  const face = (a: number[], b: number[], c: number[], d: number[], uv: number[]) => g.quad(a, b, c, d, nrm(a, b, c), uv);
  // frente (+z): u 0.02..0.48
  face(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1), [0.02, 1, 0.48, 1, 0.48, 0, 0.02, 0]);
  // espalda (-z): u 0.52..0.98 (dorsal)
  face(P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1), [0.52, 1, 0.98, 1, 0.98, 0, 0.52, 0]);
  // laterales (muestra el borde del frente)
  face(P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1), [0.02, 1, 0.08, 1, 0.08, 0, 0.02, 0]);
  face(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1), [0.42, 1, 0.48, 1, 0.48, 0, 0.42, 0]);
  // hombros y cintura
  face(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), [0.2, 0.05, 0.3, 0.05, 0.3, 0.0, 0.2, 0.0]);
  face(P(-1, 0, -1), P(1, 0, -1), P(1, 0, 1), P(-1, 0, 1), [0.2, 1, 0.3, 1, 0.3, 0.95, 0.2, 0.95]);
  return g.build();
}

// ---------------- Mallas con skinning ----------------
export interface SkinnedGeometry extends Geometry {
  joints: Float32Array;
  weights: Float32Array;
  regions: Float32Array;
}

type V3 = [number, number, number];
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface LoftSpec {
  /** centros de los anillos (pose de referencia) */
  path: V3[];
  /** semiejes (x lateral, z profundidad) en cada anillo */
  radii: [number, number][];
  /** desplazamiento lateral/profundidad opcional de cada anillo */
  offsets?: [number, number][];
  bone: number;
  parent?: number;
  child?: number;
  /** posición de las articulaciones en la referencia, para repartir los pesos */
  proxJoint?: V3;
  distJoint?: V3;
  blend?: number;
  region: number;
  seg?: number;
  sub?: number; // subdivisiones entre anillos
  capStart?: boolean;
  capEnd?: boolean;
  v0?: number;
  v1?: number;
}

/** Constructor de cuerpos por secciones (loft) con pesos de huesos y zonas de material. */
export class SkinBuilder {
  p: number[] = [];
  n: number[] = [];
  t: number[] = [];
  j: number[] = [];
  w: number[] = [];
  r: number[] = [];
  i: number[] = [];

  private vert(pos: V3, nor: V3, u: number, v: number, joints: number[], weights: number[], region: number) {
    this.p.push(...pos);
    this.n.push(...nor);
    this.t.push(u, v);
    this.j.push(joints[0] ?? 0, joints[1] ?? 0, joints[2] ?? 0, joints[3] ?? 0);
    const s = weights.reduce((a, b) => a + b, 0) || 1;
    this.w.push((weights[0] ?? 0) / s, (weights[1] ?? 0) / s, (weights[2] ?? 0) / s, (weights[3] ?? 0) / s);
    this.r.push(region);
    return this.p.length / 3 - 1;
  }

  private tri(a: number, b: number, c: number) {
    // orienta el triángulo según las normales de sus vértices (hacia fuera)
    const P = this.p;
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az;
    const vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const N = this.n;
    const mx = N[a * 3] + N[b * 3] + N[c * 3], my = N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1], mz = N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2];
    if (nx * mx + ny * my + nz * mz >= 0) this.i.push(a, b, c);
    else this.i.push(a, c, b);
  }

  private weightsAt(spec: LoftSpec, pos: V3): [number[], number[]] {
    const bw = spec.blend ?? 0.05;
    const along = (j: V3, dirSign: number) => {
      // distancia con signo a lo largo del eje del tramo
      const a = spec.path[0];
      const b = spec.path[spec.path.length - 1];
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      const L = Math.hypot(dx, dy, dz) || 1;
      return (((pos[0] - j[0]) * dx + (pos[1] - j[1]) * dy + (pos[2] - j[2]) * dz) / L) * dirSign;
    };
    let wSelf = 1;
    let wPar = 0;
    let wChild = 0;
    if (spec.parent !== undefined && spec.proxJoint) {
      const s = along(spec.proxJoint, 1); // positivo hacia dentro del tramo
      const k = smoothstep(-bw, bw, s);
      wPar = 1 - k;
      wSelf = k;
    }
    if (spec.child !== undefined && spec.distJoint) {
      const s = along(spec.distJoint, 1); // positivo pasada la articulación distal
      const k = smoothstep(-bw, bw, s) * 0.5;
      wChild = wSelf * k;
      wSelf -= wChild;
    }
    const joints = [spec.bone, spec.parent ?? 0, spec.child ?? 0, 0];
    return [joints, [wSelf, wPar, wChild, 0]];
  }

  loft(spec: LoftSpec) {
    const seg = spec.seg ?? 14;
    const sub = spec.sub ?? 2;
    // interpolación Catmull-Rom de centros y radios
    const n = spec.path.length;
    const cr = (p0: number, p1: number, p2: number, p3: number, t: number) =>
      0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
    const rings: { c: V3; r: [number, number]; o: [number, number]; v: number }[] = [];
    const total = (n - 1) * sub;
    for (let k = 0; k <= total; k++) {
      const f = k / sub;
      const i = Math.min(n - 2, Math.floor(f));
      const t = f - i;
      const g = (arr: number[][], c: number) => cr(arr[Math.max(0, i - 1)][c], arr[i][c], arr[i + 1][c], arr[Math.min(n - 1, i + 2)][c], t);
      const offs = spec.offsets ?? spec.path.map(() => [0, 0] as [number, number]);
      rings.push({
        c: [g(spec.path, 0), g(spec.path, 1), g(spec.path, 2)],
        r: [Math.max(0.004, g(spec.radii, 0)), Math.max(0.004, g(spec.radii, 1))],
        o: [g(offs, 0), g(offs, 1)],
        v: (spec.v0 ?? 0) + ((spec.v1 ?? 1) - (spec.v0 ?? 0)) * (k / total),
      });
    }
    const base = this.p.length / 3;
    for (const ring of rings) {
      for (let s = 0; s <= seg; s++) {
        const ph = (s / seg) * Math.PI * 2;
        // 0 = lado derecho (-x), PI/2 = frente (+z), PI = izquierdo (+x), 3PI/2 = espalda
        const cx = -Math.cos(ph);
        const cz = Math.sin(ph);
        const pos: V3 = [ring.c[0] + ring.o[0] + cx * ring.r[0], ring.c[1], ring.c[2] + ring.o[1] + cz * ring.r[1]];
        const nl = Math.hypot(cx / ring.r[0], cz / ring.r[1]);
        const nor: V3 = [cx / ring.r[0] / nl, 0, cz / ring.r[1] / nl];
        const [jj, ww] = this.weightsAt(spec, pos);
        this.vert(pos, nor, s / seg, ring.v, jj, ww, spec.region);
      }
    }
    for (let k = 0; k < rings.length - 1; k++) {
      for (let s = 0; s < seg; s++) {
        const a = base + k * (seg + 1) + s;
        const b = a + seg + 1;
        this.tri(a, b, a + 1);
        this.tri(a + 1, b, b + 1);
      }
    }
    const cap = (ri: number, dirY: number) => {
      const ring = rings[ri];
      const c: V3 = [ring.c[0] + ring.o[0], ring.c[1] + dirY * Math.min(ring.r[0], ring.r[1]) * 0.6, ring.c[2] + ring.o[1]];
      const [jj, ww] = this.weightsAt(spec, c);
      const ci = this.vert(c, [0, dirY, 0], 0.5, ring.v, jj, ww, spec.region);
      const start = base + ri * (seg + 1);
      for (let s = 0; s < seg; s++) {
        // normales de los bordes inclinadas para un cierre redondeado
        this.tri(ci, start + s, start + s + 1);
      }
    };
    if (spec.capStart) cap(0, rings[0].c[1] > rings[rings.length - 1].c[1] ? 1 : -1);
    if (spec.capEnd) cap(rings.length - 1, rings[0].c[1] > rings[rings.length - 1].c[1] ? -1 : 1);
    return this;
  }

  /** Elipsoide rígido unido a un hueso (manos, rodillas…). */
  ellipsoid(c: V3, r: V3, bone: number, region: number, seg = 10, rings = 8) {
    const base = this.p.length / 3;
    for (let j = 0; j <= rings; j++) {
      const th = (j / rings) * Math.PI;
      for (let k = 0; k <= seg; k++) {
        const ph = (k / seg) * Math.PI * 2;
        const nx = Math.sin(th) * Math.cos(ph);
        const ny = Math.cos(th);
        const nz = Math.sin(th) * Math.sin(ph);
        const nl = Math.hypot(nx / r[0], ny / r[1], nz / r[2]) || 1;
        this.vert([c[0] + nx * r[0], c[1] + ny * r[1], c[2] + nz * r[2]], [nx / r[0] / nl, ny / r[1] / nl, nz / r[2] / nl], k / seg, j / rings, [bone, 0, 0, 0], [1, 0, 0, 0], region);
      }
    }
    for (let j = 0; j < rings; j++) {
      for (let k = 0; k < seg; k++) {
        const a = base + j * (seg + 1) + k;
        const b = a + seg + 1;
        this.tri(a, a + 1, b);
        this.tri(a + 1, b + 1, b);
      }
    }
    return this;
  }

  build(): SkinnedGeometry {
    return {
      positions: new Float32Array(this.p),
      normals: new Float32Array(this.n),
      uvs: new Float32Array(this.t),
      indices: this.i,
      joints: new Float32Array(this.j),
      weights: new Float32Array(this.w),
      regions: new Float32Array(this.r),
    };
  }
}
