// Prueba de extremo a extremo con DOS navegadores independientes (contextos separados):
// crear sala, unirse con código, rechazo de un tercero, elegir equipos, preparados, partido 3D,
// teclado (jugador A) y DualSense simulado por la Gamepad API (jugador B), pase, gol,
// marcador sincronizado, pausa por desconexión, reconexión, recarga, final, revancha y salida.
// Uso: npm run build && npm run test:e2e   (CHROME_PATH opcional)
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Falta Playwright. Instálalo con:  npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'test-results');
mkdirSync(out, { recursive: true });
const PORT = 3900 + Math.floor(Math.random() * 500);
const BASE = `http://127.0.0.1:${PORT}`;
const results = [];
const ok = (name, cond, extra = '') => {
  results.push({ name, ok: !!cond, extra });
  console.log(`${cond ? '✅' : '❌'} ${name}${extra ? ' — ' + extra : ''}`);
  if (!cond) process.exitCode = 1;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn(process.execPath, [join(root, 'dist/server.js')], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', FE27_TEST_HOOKS: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((res) => server.stdout.on('data', (d) => String(d).includes('servidor en marcha') && res()));

const launchOpts = { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] };
if (process.env.CHROME_PATH) launchOpts.executablePath = process.env.CHROME_PATH;
const browser = await chromium.launch(launchOpts);

const FAKE_PAD = () => {
  const mk = () => ({ pressed: false, touched: false, value: 0 });
  window.__pad = {
    id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',
    index: 0, connected: true, mapping: 'standard', timestamp: 0,
    axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, mk),
    vibrationActuator: { type: 'dual-rumble', effects: 0, playEffect() { this.effects++; return Promise.resolve('complete'); } },
  };
  navigator.getGamepads = () => [window.__pad, null, null, null];
  window.__press = (i, v = true) => { window.__pad.buttons[i] = { pressed: v, touched: v, value: v ? 1 : 0 }; };
  window.__axes = (a) => { window.__pad.axes = a; };
  addEventListener('load', () => dispatchEvent(new Event('gamepadconnected')));
};

async function newPlayer(label, withPad) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  // el renderizado por software de las pruebas es lento: calidad baja para ganar fotogramas
  await ctx.addInitScript(() => {
    if (!localStorage.getItem('fe27.settings.v1')) localStorage.setItem('fe27.settings.v1', JSON.stringify({ quality: 0, resScale: 0.6 }));
  });
  if (withPad) await ctx.addInitScript(FAKE_PAD);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`[${label}] pageerror:`, e.message));
  await page.goto(BASE + '/');
  await page.waitForSelector('[data-testid=create]');
  await installEventLog(page);
  await page.fill('[data-testid=name]', label);
  return page;
}
const installEventLog = (p) => p.evaluate(() => {
  window.__ev = [];
  window.__fe27net.on((m) => { if (m.t === 's' && m.ev) window.__ev.push(...m.ev); });
});
const snap = (p) => p.evaluate(() => {
  const s = window.__fe27net.snaps;
  const l = s[s.length - 1];
  return l ? { k: l.k, ph: l.ph, sc: l.sc, c: l.c, b: l.b, dir: l.dir, p: l.p, rk: l.rk, rt: l.rt } : null;
});
const events = (p) => p.evaluate(() => window.__ev ?? []);
const debug = (p, m) => p.evaluate((mm) => window.__fe27net.send({ t: 'debug', ...mm }), m);
async function waitSnap(p, fn, ms = 10000, what = '') {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await snap(p);
    if (s && fn(s)) return s;
    await sleep(100);
  }
  throw new Error('tiempo agotado: ' + what);
}
async function tap(page, key, ms = 120) {
  await page.keyboard.down(key);
  await sleep(ms);
  await page.keyboard.up(key);
}
async function padTap(page, i, ms = 150) {
  await page.evaluate((x) => window.__press(x, true), i);
  await sleep(ms);
  await page.evaluate((x) => window.__press(x, false), i);
}
async function kickoff(a, b) {
  const s = await waitSnap(a, (x) => (x.ph === 'restart' && x.rk === 'kickoff') || x.ph === 'play', 15000, 'saque inicial');
  if (s.ph === 'play') return; // la IA ya sacó por inactividad
  await sleep(900);
  if (s.rt === 0) await tap(a, 'KeyJ');
  else await padTap(b, 0);
  await waitSnap(a, (x) => x.ph === 'play', 8000, 'balón en juego');
}

try {
  // ---------- Vestíbulo ----------
  const A = await newPlayer('Samuel', false);
  const B = await newPlayer('Sean', true);
  await A.screenshot({ path: join(out, '01-inicio.png') });
  ok('Pantalla principal con JUGAR ONLINE / CREAR / UNIRSE / CONFIGURACIÓN', (await A.locator('[data-testid=quick]').count()) && (await A.locator('[data-testid=settings]').count()));
  await A.click('[data-testid=create]');
  await A.waitForSelector('[data-testid=room-code]');
  const code = (await A.textContent('[data-testid=room-code]')).trim();
  ok('A crea una sala privada con código', /^[A-Z2-9]{5}$/.test(code), code);
  await B.click('[data-testid=join]');
  await B.fill('[data-testid=code]', code);
  await B.click('[data-testid=join-go]');
  await B.waitForSelector('[data-testid=room-code]');
  await A.waitForSelector('[data-testid=pcard-1]');
  ok('B entra con el código y ambos aparecen en el vestíbulo', (await A.textContent('[data-testid=pcard-1]')).includes('Sean'));
  await B.waitForFunction(() => document.body.textContent.includes('DualSense'), null, { timeout: 4000 }).catch(() => undefined);
  ok('B ve su DualSense simulado detectado', (await B.textContent('body')).includes('DualSense'));
  const C = await newPlayer('Intruso', false);
  await C.click('[data-testid=join]');
  await C.fill('[data-testid=code]', code);
  await C.click('[data-testid=join-go]');
  await C.waitForSelector('.toast');
  ok('Un tercer jugador es rechazado (sala llena)', (await C.textContent('.toast')).includes('llena'));
  await C.fill('[data-testid=code]', 'ZZZZZ');
  await C.click('[data-testid=join-go]');
  await sleep(500);
  ok('Sala inexistente informada', (await C.textContent('body')).includes('no existe'));
  await C.context().close();
  await B.click('[data-testid=tab-nations]');
  await B.click('[data-testid=team-arg]');
  await A.click('[data-testid=team-rma]');
  await sleep(300);
  await A.click('[data-testid=ready]');
  await B.click('[data-testid=ready]');
  await A.waitForSelector('[data-testid=start]:not([disabled])');
  ok('Ambos preparados: el anfitrión puede iniciar', true);
  await A.screenshot({ path: join(out, '02-vestibulo.png') });
  await A.click('[data-testid=start]');
  await A.waitForSelector('[data-testid=game-canvas]');
  await B.waitForSelector('[data-testid=game-canvas]');
  await sleep(3000);
  const fa = await A.evaluate(() => window.__fe27.engine.debugState());
  ok('El motor 3D dibuja el partido en A', fa.frames > 5 && fa.drawCalls > 100, `${fa.frames} fotogramas, ${fa.drawCalls} draw calls`);
  const shot1 = await A.screenshot({ path: join(out, '03-partido-A.png') });
  ok('La imagen del partido tiene contenido (no está en negro)', shot1.length > 100_000, `${Math.round(shot1.length / 1024)} KB`);
  await B.screenshot({ path: join(out, '03-partido-B.png') });

  // ---------- Saque, movimiento y mando ----------
  await kickoff(A, B);
  ok('Saque inicial ejecutado con teclado/mando', true);
  let s;
  let movedA = 0;
  for (let k = 0; k < 2 && movedA <= 2.5; k++) {
    s = await waitSnap(A, (x) => x.ph === 'play', 8000, 'en juego');
    const meA = s.c[0];
    const x0 = s.p[meA * 8];
    const z0 = s.p[meA * 8 + 1];
    await A.keyboard.down('KeyS');
    await sleep(1800);
    await A.keyboard.up('KeyS');
    s = await snap(A);
    movedA = Math.hypot(s.p[meA * 8] - x0, s.p[meA * 8 + 1] - z0);
  }
  ok('A mueve a su futbolista con el teclado', movedA > 2.5, `${movedA.toFixed(1)} m`);
  let movedB = 0;
  for (let k = 0; k < 2 && movedB <= 2.5; k++) {
    s = await waitSnap(B, (x) => x.ph === 'play', 8000, 'en juego');
    const meB = s.c[1];
    const bx0 = s.p[meB * 8 + 1];
    await B.evaluate(() => window.__axes([0, -1, 0, 0]));
    await sleep(1800);
    await B.evaluate(() => window.__axes([0, 0, 0, 0]));
    s = await snap(B);
    movedB = Math.abs(s.p[meB * 8 + 1] - bx0);
  }
  ok('B mueve a su futbolista con el stick del DualSense', movedB > 2.5, `${movedB.toFixed(1)} m`);

  // Pase con ✕ del DualSense
  await debug(B, { cmd: 'clearArea', team: 0 });
  const dirB = -(await snap(B)).dir;
  await debug(B, { cmd: 'giveBall', p: 16, x: -dirB * 12, z: 4, rot: dirB > 0 ? 0 : Math.PI });
  await waitSnap(B, (x) => x.b[6] === 16 && x.c[1] === 16, 4000, 'balón para B');
  await B.evaluate(() => window.__axes([0.0, 0.6, 0, 0]));
  await padTap(B, 0, 200);
  await B.evaluate(() => window.__axes([0, 0, 0, 0]));
  await sleep(2500);
  const evB = await events(B);
  ok('El ✕ del mando ejecuta un pase real', evB.some((e) => e.k === 'kick' && e.p === 16));
  const rumbles = await B.evaluate(() => window.__pad.vibrationActuator.effects);
  ok('Vibración solicitada al mando al golpear el balón', rumbles > 0, `${rumbles} efectos`);

  // Gol de A con disparo (K) y marcador compartido
  await debug(A, { cmd: 'noGk', on: true });
  let scored = false;
  for (let k = 0; k < 3 && !scored; k++) {
    const d = (await snap(A)).dir;
    await debug(A, { cmd: 'clearArea', team: 1 });
    await debug(A, { cmd: 'giveBall', p: 9, x: d * 39, z: 0, rot: d > 0 ? 0 : Math.PI });
    await waitSnap(A, (x) => x.b[6] === 9 && x.ph === 'play', 4000, 'balón para A');
    await tap(A, 'KeyK', 450);
    try {
      await waitSnap(A, (x) => x.sc[0] >= 1, 4000, 'gol');
      scored = true;
    } catch {
      const sx = await snap(A);
      console.log(`   (intento ${k + 1} sin gol: control=${sx.c[0]} dueño=${sx.b[6]} fase=${sx.ph} eventos=${JSON.stringify((await events(A)).slice(-6))})`);
    }
  }
  ok('Disparo de A termina en gol', scored);
  const sb = await waitSnap(B, (x) => x.sc[0] >= 1, 4000, 'gol en B').catch(() => null);
  ok('El marcador está sincronizado en los dos navegadores', !!sb && (await A.textContent('[data-testid=hud-score]')) === (await B.textContent('[data-testid=hud-score]')), await B.textContent('[data-testid=hud-score]'));
  await sleep(600);
  await A.screenshot({ path: join(out, '04-gol.png') });
  await debug(A, { cmd: 'noGk', on: false });

  // ---------- Desconexión y reconexión ----------
  await kickoff(A, B);
  await B.evaluate(() => window.__fe27net.dropConnection());
  const pauseSeen = await A.waitForSelector('[data-testid=pause]', { timeout: 5000 }).then(() => true).catch(() => false);
  const evA = await events(A);
  ok('Si B pierde la conexión, el partido se pausa para A', pauseSeen && evA.some((e) => e.k === 'pause' && e.reason === 'disconnect'));
  await A.waitForSelector('[data-testid=pause]', { state: 'detached', timeout: 10000 });
  ok('B se reconecta solo y el partido continúa', true);
  await B.reload();
  await B.waitForSelector('[data-testid=game-canvas]', { timeout: 10000 });
  await installEventLog(B);
  await A.waitForSelector('[data-testid=pause]', { state: 'detached', timeout: 10000 });
  const scAfter = await waitSnap(B, (x) => !!x.sc, 5000, 'snapshot tras recargar');
  ok('Tras recargar la página, B vuelve al mismo partido con el marcador intacto', scAfter.sc[0] >= 1, JSON.stringify(scAfter.sc));

  // ---------- Final, revancha y salida ----------
  await kickoff(A, B).catch(() => undefined);
  await debug(A, { cmd: 'setClock', clock: 5398, half: 2 });
  await A.waitForSelector('[data-testid=final-score]', { timeout: 15000 });
  await B.waitForSelector('[data-testid=final-score]', { timeout: 15000 });
  const fsA = await A.textContent('[data-testid=final-score]');
  const fsB = await B.textContent('[data-testid=final-score]');
  ok('El partido termina y ambos ven el mismo resultado', fsA === fsB, fsA);
  await A.screenshot({ path: join(out, '05-resultado.png') });
  await A.click('[data-testid=rematch]');
  await B.click('[data-testid=rematch]');
  await A.waitForSelector('[data-testid=game-canvas]', { timeout: 8000 });
  await B.waitForSelector('[data-testid=game-canvas]', { timeout: 8000 });
  ok('Revancha: se vuelve a jugar', true);
  await kickoff(A, B);
  await debug(A, { cmd: 'setClock', clock: 5399, half: 2 });
  await A.waitForSelector('[data-testid=to-menu]', { timeout: 15000 });
  await A.click('[data-testid=to-menu]');
  await A.waitForSelector('[data-testid=create]');
  await B.waitForSelector('[data-testid=pcard-empty]', { timeout: 5000 });
  ok('A vuelve al menú; B queda en el vestíbulo esperando rival', true);
  await B.click('[data-testid=leave]');
  await B.waitForSelector('[data-testid=create]');
  await sleep(300);
  const health = await (await fetch(BASE + '/health')).json();
  ok('Sala vacía cerrada en el servidor', health.rooms === 0, JSON.stringify(health));
} catch (e) {
  ok('Excepción en la prueba', false, e.message);
} finally {
  await browser.close();
  server.kill();
  const pass = results.filter((r) => r.ok).length;
  console.log(`\nE2E: ${pass}/${results.length} comprobaciones superadas. Capturas en test-results/`);
}
