// Utilidades de prueba: servidor real en un puerto libre y clientes WebSocket independientes.
import WebSocket from 'ws';
import { startServer } from '../server/index';
import type { ClientMsg, ServerMsg, Snapshot } from '../shared/protocol';

export async function bootServer(opts: { graceMs?: number } = {}) {
  const s = startServer({ port: 0, host: '127.0.0.1', quiet: true, testHooks: true, graceMs: opts.graceMs ?? 3000, publicDir: 'dist/public' });
  await new Promise<void>((res) => (s.server.listening ? res() : s.server.once('listening', () => res())));
  const addr = s.server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  return { ...s, port, url: `ws://127.0.0.1:${port}/ws` };
}

export class TestClient {
  ws!: WebSocket;
  msgs: ServerMsg[] = [];
  snaps: Snapshot[] = [];
  events: { k: string; [x: string]: unknown }[] = [];
  private waiters: { pred: (m: ServerMsg) => boolean; res: (m: ServerMsg) => void; rej: (e: Error) => void; t: NodeJS.Timeout }[] = [];
  seq = 0;
  constructor(public url: string, public label = 'cliente') {}

  open(): Promise<void> {
    return new Promise((res, rej) => {
      this.ws = new WebSocket(this.url);
      this.ws.on('open', () => res());
      this.ws.on('error', rej);
      this.ws.on('message', (d: Buffer) => {
        const m = JSON.parse(d.toString()) as ServerMsg;
        if (m.t === 's') {
          this.snaps.push(m);
          if (this.snaps.length > 2000) this.snaps.shift();
          for (const e of m.ev ?? []) this.events.push(e as never);
        } else this.msgs.push(m);
        for (const w of [...this.waiters]) {
          if (w.pred(m)) {
            clearTimeout(w.t);
            this.waiters.splice(this.waiters.indexOf(w), 1);
            w.res(m);
          }
        }
      });
    });
  }
  send(m: ClientMsg | Record<string, unknown>) {
    this.ws.send(JSON.stringify(m));
  }
  waitFor<T extends ServerMsg = ServerMsg>(pred: (m: ServerMsg) => boolean, ms = 5000, what = 'mensaje'): Promise<T> {
    const found = this.msgs.find(pred);
    if (found) return Promise.resolve(found as T);
    return new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error(`${this.label}: tiempo agotado esperando ${what}`)), ms);
      this.waiters.push({ pred, res: res as (m: ServerMsg) => void, rej, t });
    });
  }
  waitType<T extends ServerMsg['t']>(t: T, ms = 5000) {
    return this.waitFor<Extract<ServerMsg, { t: T }>>((m) => m.t === t, ms, t);
  }
  /** Espera un snapshot que cumpla la condición. */
  waitSnap(pred: (s: Snapshot) => boolean, ms = 8000, what = 'snapshot', includeOld = false): Promise<Snapshot> {
    const found = includeOld ? [...this.snaps].reverse().find(pred) : undefined;
    if (found) return Promise.resolve(found);
    return new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error(`${this.label}: tiempo agotado esperando ${what}`)), ms);
      this.waiters.push({ pred: (m) => m.t === 's' && pred(m as Snapshot), res: res as never, rej, t });
    });
  }
  latest(): Snapshot {
    return this.snaps[this.snaps.length - 1];
  }
  clearMsgs() {
    this.msgs = [];
  }
  /** Envía `ticks` entradas con el mismo stick y flags. */
  input(mx: number, mz: number, f: number, ticks: number) {
    const arr: number[] = [];
    const start = this.seq + 1;
    for (let i = 0; i < ticks; i++) arr.push(mx, mz, f);
    this.seq += ticks;
    this.send({ t: 'in', s: start, i: arr });
  }
  /** Envía entradas en tiempo real (2 por mensaje cada ~33 ms), como un cliente de verdad. */
  async inputFor(mx: number, mz: number, f: number, ms: number) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      this.input(mx, mz, f, 2);
      await sleep(33);
    }
  }
  close() {
    this.ws.close();
  }
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Crea una sala con dos clientes listos y arranca el partido. */
export async function startMatch(url: string, opts: { teamA?: string; teamB?: string; duration?: number } = {}) {
  const a = new TestClient(url, 'A');
  const b = new TestClient(url, 'B');
  await a.open();
  await b.open();
  a.send({ t: 'create', name: 'Ana' });
  const ja = await a.waitType('joined');
  b.send({ t: 'join', code: ja.code, name: 'Beto' });
  await b.waitType('joined');
  if (opts.teamA) a.send({ t: 'lobby', team: opts.teamA });
  if (opts.teamB) b.send({ t: 'lobby', team: opts.teamB });
  if (opts.duration) a.send({ t: 'settings', duration: opts.duration });
  await sleep(50);
  a.send({ t: 'lobby', ready: true });
  b.send({ t: 'lobby', ready: true });
  await a.waitFor((m) => m.t === 'room' && !!m.room.players[0]?.ready && !!m.room.players[1]?.ready, 3000, 'ambos preparados');
  a.send({ t: 'start' });
  const sa = await a.waitType('start');
  const sb = await b.waitType('start');
  return { a, b, code: ja.code, initA: sa.match, initB: sb.match };
}
