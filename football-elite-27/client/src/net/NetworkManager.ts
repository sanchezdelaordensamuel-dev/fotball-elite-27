// NetworkManager: conexión WebSocket con el servidor autoritativo, reconexión automática,
// envío de entradas por lotes, búfer de snapshots y sincronización de reloj.
import { PROTOCOL_VERSION } from '../../../shared/constants';
import type { ClientMsg, ServerMsg, Snapshot } from '../../../shared/protocol';

type Handler = (m: ServerMsg) => void;
export type NetState = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed';

const SESSION_KEY = 'fe27.session';

export function defaultServerUrl(custom?: string): string {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('server') : null;
  const w = typeof window !== 'undefined' ? (window as unknown as { FE27_SERVER?: string }).FE27_SERVER : undefined;
  const base = q || custom || w;
  if (base) {
    const u = base.replace(/\/$/, '');
    if (/^wss?:\/\//.test(u)) return u.endsWith('/ws') ? u : u + '/ws';
    return u.replace(/^http/, 'ws') + '/ws';
  }
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/ws`;
}

export class NetworkManager {
  ws: WebSocket | null = null;
  state: NetState = 'idle';
  private handlers = new Set<Handler>();
  private stateHandlers = new Set<(s: NetState) => void>();
  private retry = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private wantOpen = false;
  private reconnectDeadline = 0;
  session: { code: string; token: string } | null = null;
  rtt = 0;
  // snapshots
  snaps: Snapshot[] = [];
  private tickOffset = 0; // tick_servidor ≈ ms_local * 0.06 + offset
  private offsetInit = false;
  // entradas
  inputSeq = 0;
  private outBatch: number[] = [];
  private batchStart = 1;
  pendingInputs: { seq: number; mx: number; mz: number; f: number }[] = [];
  bytesIn = 0;

  constructor(public url: string) {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) this.session = JSON.parse(raw);
    } catch {
      /* sin sessionStorage */
    }
  }

  on(h: Handler): () => void {
    this.handlers.add(h);
    return () => this.handlers.delete(h);
  }
  onState(h: (s: NetState) => void): () => void {
    this.stateHandlers.add(h);
    h(this.state);
    return () => this.stateHandlers.delete(h);
  }
  private setState(s: NetState) {
    this.state = s;
    for (const h of this.stateHandlers) h(s);
  }

  connect(): Promise<void> {
    this.wantOpen = true;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      if (this.ws.readyState === WebSocket.OPEN) return Promise.resolve();
      const ws = this.ws;
      return new Promise((res) => ws.addEventListener('open', () => res(), { once: true }));
    }
    return new Promise((resolve, reject) => {
      this.setState(this.state === 'reconnecting' ? 'reconnecting' : 'connecting');
      let ws: WebSocket;
      try {
        ws = new WebSocket(this.url);
      } catch (e) {
        reject(e);
        return;
      }
      this.ws = ws;
      let opened = false;
      ws.onopen = () => {
        opened = true;
        this.retry = 0;
        this.setState('open');
        this.startPing();
        if (this.session && this.reconnectDeadline > 0) this.send({ t: 'rejoin', code: this.session.code, token: this.session.token });
        this.reconnectDeadline = 0;
        resolve();
      };
      ws.onmessage = (ev) => {
        this.bytesIn += (ev.data as string).length;
        let msg: ServerMsg;
        try {
          msg = JSON.parse(ev.data as string);
        } catch {
          return;
        }
        this.onMessage(msg);
      };
      ws.onclose = () => {
        this.stopPing();
        if (!opened) reject(new Error('No se pudo conectar con el servidor'));
        if (this.ws !== ws) return;
        this.ws = null;
        if (this.wantOpen) this.scheduleReconnect();
        else this.setState('closed');
      };
      ws.onerror = () => {
        /* se gestiona en onclose */
      };
    });
  }

  private scheduleReconnect() {
    if (!this.session) {
      // sin sala: reintento simple
      this.setState('reconnecting');
    } else {
      if (!this.reconnectDeadline) this.reconnectDeadline = Date.now() + 30_000;
      if (Date.now() > this.reconnectDeadline) {
        this.reconnectDeadline = 0;
        this.clearSession();
        this.setState('closed');
        for (const h of this.handlers) h({ t: 'left', reason: 'connection_lost' });
        return;
      }
      this.setState('reconnecting');
    }
    const delay = Math.min(3000, 300 * 2 ** this.retry++);
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => {
      if (!this.reconnectDeadline && this.session) this.reconnectDeadline = Date.now() + 30_000;
      this.connect().catch(() => undefined);
    }, delay);
  }

  /** Simula una caída de red (para pruebas y para el botón de diagnóstico). */
  dropConnection() {
    this.ws?.close();
  }

  disconnect() {
    this.wantOpen = false;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.ws?.close();
  }

  private startPing() {
    this.stopPing();
    const ping = () => this.send({ t: 'ping', c: performance.now() });
    ping();
    this.pingTimer = setInterval(ping, 2000);
  }
  private stopPing() {
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.pingTimer = null;
  }

  send(msg: ClientMsg) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  saveSession(code: string, token: string) {
    this.session = { code, token };
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(this.session));
    } catch {
      /* ignorar */
    }
  }
  clearSession() {
    this.session = null;
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignorar */
    }
  }

  private onMessage(msg: ServerMsg) {
    switch (msg.t) {
      case 'welcome':
        if (msg.v !== PROTOCOL_VERSION) console.warn('Versión de protocolo distinta', msg.v);
        break;
      case 'pong':
        this.rtt = this.rtt ? this.rtt * 0.7 + (performance.now() - msg.c) * 0.3 : performance.now() - msg.c;
        break;
      case 'joined':
        this.saveSession(msg.code, msg.token);
        break;
      case 'left':
        this.clearSession();
        break;
      case 'start':
        this.snaps = [];
        this.offsetInit = false;
        this.pendingInputs = [];
        this.outBatch = [];
        this.batchStart = this.inputSeq + 1;
        break;
      case 's':
        this.addSnapshot(msg);
        break;
      case 'error':
        if (msg.code === 'rejoin_failed') this.clearSession();
        break;
    }
    for (const h of this.handlers) h(msg);
  }

  private addSnapshot(s: Snapshot) {
    const now = performance.now();
    const target = s.k - now * 0.06;
    if (!this.offsetInit || Math.abs(target - this.tickOffset) > 30) {
      this.tickOffset = target;
      this.offsetInit = true;
    } else if (target > this.tickOffset) this.tickOffset += (target - this.tickOffset) * 0.25;
    else this.tickOffset += (target - this.tickOffset) * 0.02;
    const last = this.snaps[this.snaps.length - 1];
    if (last && s.k <= last.k) return;
    this.snaps.push(s);
    if (this.snaps.length > 40) this.snaps.splice(0, this.snaps.length - 40);
    // entradas ya confirmadas
    while (this.pendingInputs.length && this.pendingInputs[0].seq <= s.a) this.pendingInputs.shift();
  }

  /** Tick de servidor estimado para el momento actual. */
  serverTick(now = performance.now()): number {
    return now * 0.06 + this.tickOffset;
  }

  latest(): Snapshot | null {
    return this.snaps[this.snaps.length - 1] ?? null;
  }

  /** Registra una entrada (60 Hz) y la añade al lote que se enviará. */
  pushInput(mx: number, mz: number, f: number) {
    const seq = ++this.inputSeq;
    const r = (v: number) => Math.round(v * 1000) / 1000;
    if (!this.outBatch.length) this.batchStart = seq;
    this.outBatch.push(r(mx), r(mz), f);
    this.pendingInputs.push({ seq, mx, mz, f });
    if (this.pendingInputs.length > 240) this.pendingInputs.shift();
  }

  flushInputs() {
    if (!this.outBatch.length) return;
    this.send({ t: 'in', s: this.batchStart, i: this.outBatch });
    this.outBatch = [];
  }
}
