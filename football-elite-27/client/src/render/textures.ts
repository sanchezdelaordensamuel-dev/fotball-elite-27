// Texturas generadas por código (canvas): césped con líneas, camisetas con dorsal,
// balón, red, vallas publicitarias y marcador.
import { AREA, CENTER_RADIUS, GOAL, PENALTY_SPOT, PITCH, SIX } from '../../../shared/constants';
import type { Kit } from '../../../shared/teams';

export const PITCH_TEX = { halfX: PITCH.halfL + 4, halfZ: PITCH.halfW + 4 };

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

export function pitchTexture(quality: number, tint: 'night' | 'day' | 'sunset'): HTMLCanvasElement {
  const W = quality >= 2 ? 4096 : 2048;
  const s = W / (PITCH_TEX.halfX * 2);
  const H = Math.round(PITCH_TEX.halfZ * 2 * s);
  const [c, g] = canvas(W, H);
  const base = tint === 'day' ? [54, 112, 44] : tint === 'sunset' ? [58, 104, 42] : [40, 98, 42];
  // franjas de corte de césped
  const stripes = 20;
  const sw = (PITCH.length / stripes) * s;
  const x0 = (PITCH_TEX.halfX - PITCH.halfL) * s;
  g.fillStyle = `rgb(${base[0] - 6},${base[1] - 10},${base[2] - 6})`;
  g.fillRect(0, 0, W, H);
  for (let i = -2; i < stripes + 2; i++) {
    const k = i % 2 === 0 ? 1.05 : 0.95;
    g.fillStyle = `rgb(${Math.round(base[0] * k)},${Math.round(base[1] * k)},${Math.round(base[2] * k)})`;
    g.fillRect(x0 + i * sw, 0, sw + 1, H);
  }
  // grano del césped
  const img = g.getImageData(0, 0, W, H);
  const d = img.data;
  let seed = 1234567;
  for (let i = 0; i < d.length; i += 4) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const n = ((seed >> 16) & 31) - 15;
    d[i] += n * 0.6;
    d[i + 1] += n;
    d[i + 2] += n * 0.5;
  }
  g.putImageData(img, 0, 0);
  // líneas
  const X = (x: number) => (x + PITCH_TEX.halfX) * s;
  const Z = (z: number) => (z + PITCH_TEX.halfZ) * s;
  g.strokeStyle = 'rgba(245,248,240,0.93)';
  g.lineWidth = 0.12 * s;
  g.lineJoin = 'miter';
  const rect = (x1: number, z1: number, x2: number, z2: number) => g.strokeRect(X(Math.min(x1, x2)), Z(Math.min(z1, z2)), Math.abs(x2 - x1) * s, Math.abs(z2 - z1) * s);
  rect(-PITCH.halfL, -PITCH.halfW, PITCH.halfL, PITCH.halfW);
  g.beginPath();
  g.moveTo(X(0), Z(-PITCH.halfW));
  g.lineTo(X(0), Z(PITCH.halfW));
  g.stroke();
  g.beginPath();
  g.arc(X(0), Z(0), CENTER_RADIUS * s, 0, Math.PI * 2);
  g.stroke();
  const dot = (x: number, z: number, r = 0.2) => {
    g.beginPath();
    g.arc(X(x), Z(z), r * s, 0, Math.PI * 2);
    g.fillStyle = 'rgba(245,248,240,0.95)';
    g.fill();
  };
  dot(0, 0, 0.22);
  for (const sgn of [-1, 1]) {
    const gx = sgn * PITCH.halfL;
    rect(gx, -AREA.halfW, gx - sgn * AREA.depth, AREA.halfW);
    rect(gx, -SIX.halfW, gx - sgn * SIX.depth, SIX.halfW);
    const px = gx - sgn * PENALTY_SPOT;
    dot(px, 0);
    // semicírculo del área
    const edge = gx - sgn * AREA.depth;
    const dx = Math.abs(edge - px);
    const a = Math.acos(dx / CENTER_RADIUS);
    g.beginPath();
    if (sgn > 0) g.arc(X(px), Z(0), CENTER_RADIUS * s, Math.PI - a, Math.PI + a);
    else g.arc(X(px), Z(0), CENTER_RADIUS * s, -a, a);
    g.stroke();
    // arcos de córner
    for (const sz of [-1, 1]) {
      g.beginPath();
      const cx = X(gx);
      const cz = Z(sz * PITCH.halfW);
      const start = sgn > 0 ? (sz > 0 ? Math.PI : Math.PI / 2) : sz > 0 ? (3 * Math.PI) / 2 : 0;
      g.arc(cx, cz, 1 * s, start, start + Math.PI / 2);
      g.stroke();
    }
    // línea de gol dentro de la portería (marca)
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(X(sgn > 0 ? gx : gx - GOAL.depth), Z(-GOAL.halfW), GOAL.depth * s, GOAL.width * s);
  }
  return c;
}

function drawPattern(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, kit: Kit, mirror: boolean) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = kit.shirt;
  g.fillRect(x, y, w, h);
  g.fillStyle = kit.shirt2;
  switch (kit.pattern) {
    case 'stripes': {
      const n = 5;
      const sw = w / (n * 2 - 1);
      for (let i = 0; i < n; i++) g.fillRect(x + (i * 2 + 1) * sw - sw, y, sw, h);
      break;
    }
    case 'hoops':
      for (let i = 0; i < 5; i++) g.fillRect(x, y + (i * 2 + 1) * (h / 10), w, h / 10);
      break;
    case 'center':
      g.fillRect(x + w * 0.38, y, w * 0.24, h);
      break;
    case 'halves':
      if (mirror) g.fillRect(x, y, w / 2, h);
      else g.fillRect(x + w / 2, y, w / 2, h);
      break;
    case 'sash':
      g.beginPath();
      g.moveTo(x + (mirror ? w : 0), y + h * 0.1);
      g.lineTo(x + (mirror ? w : 0), y + h * 0.35);
      g.lineTo(x + (mirror ? 0 : w), y + h);
      g.lineTo(x + (mirror ? 0 : w), y + h * 0.75);
      g.fill();
      break;
    case 'sleeves':
      g.fillRect(x, y, w * 0.08, h);
      g.fillRect(x + w * 0.92, y, w * 0.08, h);
      break;
  }
  // cuello
  g.fillStyle = kit.shirt2 === kit.shirt ? kit.number : kit.shirt2;
  g.fillRect(x + w * 0.35, y, w * 0.3, h * 0.04);
  g.restore();
}

function drawNumber(g: CanvasRenderingContext2D, num: string, cx: number, cy: number, size: number, kit: Kit) {
  g.font = `900 ${size}px "Oswald", "Arial Narrow", Impact, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = Math.max(2, size * 0.08);
  g.strokeStyle = kit.number === '#ffffff' || kit.number.toLowerCase() === '#f7f7f4' ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.35)';
  g.strokeText(num, cx, cy);
  g.fillStyle = kit.number;
  g.fillText(num, cx, cy);
}

/** Atlas 4x4 de camisetas: celda = [frente | espalda]. Celda 0 = portero. */
export function kitAtlas(kit: Kit, gk: Kit, players: { num: number; short: string }[], crest: { c1: string; c2: string }): HTMLCanvasElement {
  const C = 256;
  const [c, g] = canvas(C * 4, C * 4);
  players.forEach((p, i) => {
    const k = i === 0 ? gk : kit;
    const cx = (i % 4) * C;
    const cy = Math.floor(i / 4) * C;
    drawPattern(g, cx, cy, C / 2, C, k, false);
    drawPattern(g, cx + C / 2, cy, C / 2, C, k, true);
    // escudo pequeño en el pecho izquierdo
    g.fillStyle = crest.c1;
    g.beginPath();
    g.arc(cx + C * 0.34, cy + C * 0.22, C * 0.045, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = crest.c2;
    g.lineWidth = 3;
    g.stroke();
    drawNumber(g, String(p.num), cx + C * 0.25, cy + C * 0.42, C * 0.12, k);
    // espalda: nombre + dorsal (estrechos: la espalda es curva)
    g.save();
    g.translate(cx + C * 0.75, 0);
    g.scale(0.7, 1);
    g.font = `700 ${C * 0.06}px "Oswald", "Arial Narrow", sans-serif`;
    g.textAlign = 'center';
    g.fillStyle = k.number;
    g.fillText(p.short.toUpperCase().slice(0, 12), 0, cy + C * 0.25);
    drawNumber(g, String(p.num), 0, cy + C * 0.5, C * 0.3, k);
    g.restore();
  });
  return c;
}

export function ballTexture(): HTMLCanvasElement {
  const [c, g] = canvas(512, 256);
  g.fillStyle = '#f6f6f2';
  g.fillRect(0, 0, 512, 256);
  // paneles de diseño propio
  const cols = ['#1d2b4f', '#00c2a8', '#1d2b4f'];
  for (let i = 0; i < 12; i++) {
    const x = (i % 6) * 85 + (i < 6 ? 20 : 62);
    const y = i < 6 ? 70 : 186;
    g.fillStyle = cols[i % 3];
    g.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + i;
      g.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 18);
    }
    g.fill();
  }
  g.strokeStyle = 'rgba(0,0,0,0.12)';
  g.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    g.beginPath();
    g.moveTo(i * 64, 0);
    g.lineTo(i * 64 + 32, 256);
    g.stroke();
  }
  return c;
}

export function netTexture(): HTMLCanvasElement {
  const [c, g] = canvas(128, 128);
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  g.lineWidth = 3;
  for (let i = 0; i <= 128; i += 32) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 128);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(128, i);
    g.stroke();
  }
  return c;
}

const SPONSORS = ['ELITE 27', 'COSTA CALMA SPORT', 'VOLTA ENERGY', 'NOVA BANK', 'AEROLINEA SOL', 'KICKZONE', 'MAREA DRINKS', 'TECHNO GOL', 'ATLAS MOTORS', 'LUMEN TV'];
const SPONSOR_COLORS = ['#00e58f', '#ffb020', '#2ee6ff', '#ff3d6e', '#ffffff', '#b388ff'];

export function adsTexture(): HTMLCanvasElement {
  const [c, g] = canvas(2048, 64);
  const w = 2048 / SPONSORS.length;
  SPONSORS.forEach((s, i) => {
    g.fillStyle = i % 2 ? '#0b1020' : '#121a33';
    g.fillRect(i * w, 0, w, 64);
    g.fillStyle = SPONSOR_COLORS[i % SPONSOR_COLORS.length];
    g.font = '900 34px "Oswald", Impact, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(s, i * w + w / 2, 33);
  });
  return c;
}

export function seatsTexture(color: string, alt: string): HTMLCanvasElement {
  const [c, g] = canvas(64, 64);
  g.fillStyle = alt;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = color;
  for (let y = 0; y < 64; y += 16) for (let x = 0; x < 64; x += 16) g.fillRect(x + 2, y + 3, 12, 9);
  return c;
}

export function scoreboardCanvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  return canvas(512, 192);
}

export function drawScoreboard(g: CanvasRenderingContext2D, home: string, away: string, sh: number, sa: number, clock: string, c1: string, c2: string) {
  g.fillStyle = '#05070d';
  g.fillRect(0, 0, 512, 192);
  g.fillStyle = c1;
  g.fillRect(16, 30, 12, 70);
  g.fillStyle = c2;
  g.fillRect(484, 30, 12, 70);
  g.fillStyle = '#ffffff';
  g.font = '900 56px "Oswald", Impact, sans-serif';
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillText(home, 40, 66);
  g.textAlign = 'right';
  g.fillText(away, 472, 66);
  g.textAlign = 'center';
  g.fillStyle = '#00e58f';
  g.fillText(`${sh} - ${sa}`, 256, 66);
  g.fillStyle = '#ffb020';
  g.font = '700 44px "Oswald", Impact, sans-serif';
  g.fillText(clock, 256, 150);
}
