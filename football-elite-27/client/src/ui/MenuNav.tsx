// Navegación de menús con el mando: cruceta/stick para moverse, ✕ para aceptar, ◯ para volver.
import { useEffect } from 'react';
import { controller } from './store';

function focusables(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('button:not([disabled]), [data-nav], input, select')).filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  });
}

function move(dx: number, dy: number) {
  const els = focusables();
  if (!els.length) return;
  const cur = document.activeElement as HTMLElement | null;
  if (!cur || !els.includes(cur)) {
    els[0].focus();
    return;
  }
  const r0 = cur.getBoundingClientRect();
  const cx = r0.left + r0.width / 2;
  const cy = r0.top + r0.height / 2;
  let best: HTMLElement | null = null;
  let bs = Infinity;
  for (const el of els) {
    if (el === cur) continue;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2 - cx;
    const y = r.top + r.height / 2 - cy;
    const along = x * dx + y * dy;
    if (along <= 4) continue;
    const across = Math.abs(x * dy - y * dx);
    const s = along + across * 2.2;
    if (s < bs) {
      bs = s;
      best = el;
    }
  }
  if (best) {
    best.focus();
    best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

export function MenuNav() {
  useEffect(() => {
    let raf = 0;
    const prev: Record<string, boolean> = {};
    let repeatT = 0;
    let lastDir = '';
    let infoT = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const now0 = performance.now();
      if (now0 > infoT) {
        infoT = now0 + 500;
        controller.refreshInfo(); // detecta mandos conectados también en los menús
      }
      const pad = controller.activePad();
      if (!pad || pad.mapping !== 'standard') return;
      const b = (i: number) => !!pad.buttons[i]?.pressed;
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      const dir = b(12) || ay < -0.6 ? 'u' : b(13) || ay > 0.6 ? 'd' : b(14) || ax < -0.6 ? 'l' : b(15) || ax > 0.6 ? 'r' : '';
      const now = performance.now();
      if (dir && (dir !== lastDir || now > repeatT)) {
        repeatT = now + (dir !== lastDir ? 380 : 140);
        const [dx, dy] = dir === 'u' ? [0, -1] : dir === 'd' ? [0, 1] : dir === 'l' ? [-1, 0] : [1, 0];
        move(dx, dy);
      }
      lastDir = dir;
      const cross = b(0);
      const circle = b(1);
      if (cross && !prev.cross) {
        const el = document.activeElement as HTMLElement | null;
        if (el && el !== document.body) el.click();
        else move(0, 1);
      }
      if (circle && !prev.circle) window.dispatchEvent(new CustomEvent('fe27-back'));
      prev.cross = cross;
      prev.circle = circle;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return null;
}
