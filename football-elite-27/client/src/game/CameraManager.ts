// CameraManager: cámara televisiva lateral que sigue el balón, con modos dinámico y lejano.
import { PITCH } from '../../../shared/constants';
import type { Renderer } from '../render/Renderer';
import { clamp, lerp } from '../render/math';

export type CameraMode = 'tv' | 'dinamica' | 'lejana';

const MODES: Record<CameraMode, { h: number; d: number; fov: number; follow: number; zFollow: number }> = {
  tv: { h: 13.5, d: 21.5, fov: 0.58, follow: 0.95, zFollow: 0.6 },
  dinamica: { h: 9, d: 14, fov: 0.74, follow: 1, zFollow: 0.8 },
  lejana: { h: 26, d: 42, fov: 0.6, follow: 0.85, zFollow: 0.4 },
};

export class CameraManager {
  mode: CameraMode = 'tv';
  private fx = 0;
  private fz = 0;
  private zoom = 1;
  private shake = 0;
  private time = 0;

  constructor(private r: Renderer) {}

  snap(x: number, z: number) {
    this.fx = x;
    this.fz = z;
  }

  addShake(a: number) {
    this.shake = Math.max(this.shake, a);
  }

  /** Vectores de pantalla en el suelo para convertir el stick a coordenadas del mundo. */
  basis(): { rx: number; rz: number; fx: number; fz: number } {
    const cp = this.r.camPos;
    const ct = this.r.camTarget;
    let fx = ct[0] - cp[0];
    let fz = ct[2] - cp[2];
    const l = Math.hypot(fx, fz) || 1;
    fx /= l;
    fz /= l;
    // derecha = adelante x arriba
    return { rx: -fz, rz: fx, fx, fz };
  }

  update(dt: number, focusX: number, focusZ: number, velX: number, wide: boolean) {
    this.time += dt;
    const m = MODES[this.mode];
    const tx = clamp(focusX * m.follow + velX * 0.25, -PITCH.halfL + 8, PITCH.halfL - 8);
    const tz = clamp(focusZ * m.zFollow, -PITCH.halfW * 0.7, PITCH.halfW * 0.7);
    const k = 1 - Math.exp(-dt * 3.2);
    this.fx = lerp(this.fx, tx, k);
    this.fz = lerp(this.fz, tz, k * 0.8);
    this.zoom = lerp(this.zoom, wide ? 1.25 : 1, 1 - Math.exp(-dt * 1.5));
    this.shake = Math.max(0, this.shake - dt * 1.5);
    const sx = Math.sin(this.time * 37) * this.shake * 0.3;
    const sy = Math.cos(this.time * 29) * this.shake * 0.2;
    const h = m.h * this.zoom;
    const d = m.d * this.zoom;
    // la cámara se desplaza algo menos que el foco (efecto de grúa en la grada principal)
    this.r.camPos = [this.fx * 0.9 + sx, h + sy, this.fz * 0.5 + d + PITCH.halfW * 0.5];
    this.r.camTarget = [this.fx, 0, this.fz - 2];
    this.r.fov = m.fov;
  }
}
