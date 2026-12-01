// RoomManager: creación de salas con código, entrada, partida rápida, reconexión y limpieza.
import { randomBytes } from 'crypto';
import type { WebSocket } from 'ws';
import { DT, IDLE_LOBBY_TTL_MS, PROTOCOL_VERSION, RECONNECT_GRACE_MS } from '../shared/constants';
import type { ClientMsg, ServerMsg } from '../shared/protocol';
import { Client, Room, cleanName } from './Room';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

interface Conn {
  id: string;
  ws: WebSocket;
  room: Room | null;
  client: Client | null;
  msgCount: number;
  msgWindow: number;
  alive: boolean;
}

export interface RoomManagerOptions {
  graceMs?: number;
  testHooks?: boolean;
}

export class RoomManager {
  rooms = new Map<string, Room>();
  private conns = new Set<Conn>();
  private loopHandle: NodeJS.Timeout | null = null;
  private sweepHandle: NodeJS.Timeout | null = null;
  private heartbeat: NodeJS.Timeout | null = null;
  private nextTick = 0;
  readonly graceMs: number;
  readonly testHooks: boolean;
  ticks = 0;

  constructor(opts: RoomManagerOptions = {}) {
    this.graceMs = opts.graceMs ?? RECONNECT_GRACE_MS;
    this.testHooks = !!opts.testHooks;
  }

  start() {
    this.nextTick = performance.now();
    const loop = () => {
      const now = performance.now();
      let steps = 0;
      while (now >= this.nextTick && steps < 6) {
        for (const r of this.rooms.values()) {
          try {
            r.step();
          } catch (e) {
            console.error(`[sala ${r.code}] error en la simulación`, e);
          }
        }
        this.ticks++;
        this.nextTick += DT * 1000;
        steps++;
      }
      if (now - this.nextTick > 250) this.nextTick = now; // evita espiral si el proceso se bloqueó
      this.loopHandle = setTimeout(loop, Math.max(1, this.nextTick - performance.now()));
    };
    loop();
    this.sweepHandle = setInterval(() => this.sweep(), 30_000);
    this.heartbeat = setInterval(() => {
      for (const c of this.conns) {
        if (!c.alive) {
          c.ws.terminate();
          continue;
        }
        c.alive = false;
        try {
          c.ws.ping();
        } catch {
          /* ignorar */
        }
      }
    }, 10_000);
  }

  stop() {
    if (this.loopHandle) clearTimeout(this.loopHandle);
    if (this.sweepHandle) clearInterval(this.sweepHandle);
    if (this.heartbeat) clearInterval(this.heartbeat);
  }

  private newCode(): string {
    for (;;) {
      const bytes = randomBytes(5);
      let code = '';
      for (const b of bytes) code += ALPHABET[b % ALPHABET.length];
      if (!this.rooms.has(code)) return code;
    }
  }

  createRoom(isPublic: boolean): Room {
    const code = this.newCode();
    const room = new Room(code, isPublic, (r) => this.closeRoom(r), this.testHooks);
    this.rooms.set(code, room);
    return room;
  }

  closeRoom(r: Room) {
    r.closed = true;
    this.rooms.delete(r.code);
  }

  private sweep() {
    const now = Date.now();
    for (const r of this.rooms.values()) {
      const active = r.clients.some((c) => c?.connected);
      if (!active && now - r.lastActivity > this.graceMs + 5000) this.closeRoom(r);
      else if (r.phase !== 'match' && now - r.lastActivity > IDLE_LOBBY_TTL_MS) {
        for (const c of r.clients) if (c) r.removeClient(c, 'inactividad');
        this.closeRoom(r);
      }
    }
  }

  // ---------- Conexiones ----------
  handleConnection(ws: WebSocket) {
    const conn: Conn = { id: randomBytes(6).toString('hex'), ws, room: null, client: null, msgCount: 0, msgWindow: Date.now(), alive: true };
    this.conns.add(conn);
    this.sendRaw(ws, { t: 'welcome', v: PROTOCOL_VERSION, id: conn.id });
    ws.on('pong', () => (conn.alive = true));
    ws.on('message', (data: Buffer, isBinary: boolean) => {
      conn.alive = true;
      if (isBinary) return;
      const now = Date.now();
      if (now - conn.msgWindow > 1000) {
        conn.msgWindow = now;
        conn.msgCount = 0;
      }
      if (++conn.msgCount > 400) return; // limitador de mensajes
      let msg: ClientMsg;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return;
      try {
        this.onMessage(conn, msg);
      } catch (e) {
        console.error('error procesando mensaje', msg.t, e);
      }
    });
    ws.on('close', () => {
      this.conns.delete(conn);
      if (conn.room && conn.client && conn.client.ws === ws) conn.room.disconnect(conn.client, this.graceMs);
    });
    ws.on('error', () => {
      /* el cierre se gestiona en 'close' */
    });
  }

  private sendRaw(ws: WebSocket, msg: ServerMsg) {
    if (ws.readyState === 1) ws.send(JSON.stringify(msg));
  }

  private leaveCurrent(conn: Conn) {
    if (conn.room && conn.client) conn.room.removeClient(conn.client, 'leave');
    conn.room = null;
    conn.client = null;
  }

  private enter(conn: Conn, room: Room, name: string) {
    const c = room.addClient(conn.ws, conn.id, name);
    if (!c) {
      this.sendRaw(conn.ws, { t: 'error', code: 'full', msg: 'La sala está llena' });
      return;
    }
    conn.room = room;
    conn.client = c;
    this.sendRaw(conn.ws, { t: 'joined', code: room.code, token: c.token, slot: c.slot, room: room.info() });
    room.broadcastRoom();
  }

  private onMessage(conn: Conn, msg: ClientMsg) {
    switch (msg.t) {
      case 'ping':
        this.sendRaw(conn.ws, { t: 'pong', c: typeof msg.c === 'number' ? msg.c : 0, s: Date.now() });
        return;
      case 'create': {
        this.leaveCurrent(conn);
        const room = this.createRoom(!!msg.isPublic);
        this.enter(conn, room, cleanName(msg.name));
        return;
      }
      case 'quick': {
        this.leaveCurrent(conn);
        let room: Room | undefined;
        for (const r of this.rooms.values()) {
          if (r.isPublic && r.phase === 'lobby' && r.count === 1 && r.clients.some((c) => c?.connected)) {
            room = r;
            break;
          }
        }
        this.enter(conn, room ?? this.createRoom(true), cleanName(msg.name));
        return;
      }
      case 'join': {
        const code = String(msg.code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        const room = this.rooms.get(code);
        if (!room || room.closed) {
          this.sendRaw(conn.ws, { t: 'error', code: 'not_found', msg: 'La sala no existe o ya se ha cerrado' });
          return;
        }
        if (conn.room === room) return;
        if (room.count >= 2) {
          this.sendRaw(conn.ws, { t: 'error', code: 'full', msg: 'La sala está llena' });
          return;
        }
        if (room.phase !== 'lobby') {
          this.sendRaw(conn.ws, { t: 'error', code: 'in_progress', msg: 'El partido ya ha comenzado' });
          return;
        }
        this.leaveCurrent(conn);
        this.enter(conn, room, cleanName(msg.name));
        return;
      }
      case 'rejoin': {
        const code = String(msg.code ?? '').toUpperCase();
        const room = this.rooms.get(code);
        const c = room?.clients.find((x) => x && x.token === msg.token) ?? null;
        if (!room || !c) {
          this.sendRaw(conn.ws, { t: 'error', code: 'rejoin_failed', msg: 'No se pudo recuperar la sesión' });
          return;
        }
        if (conn.room && conn.room !== room) this.leaveCurrent(conn);
        conn.room = room;
        conn.client = c;
        room.reconnect(c, conn.ws);
        return;
      }
      case 'leave':
        this.leaveCurrent(conn);
        this.sendRaw(conn.ws, { t: 'left', reason: 'leave' });
        return;
      default:
        if (conn.room && conn.client) conn.room.handle(conn.client, msg);
    }
  }

  stats() {
    let matches = 0;
    for (const r of this.rooms.values()) if (r.phase === 'match') matches++;
    return { rooms: this.rooms.size, matches, connections: this.conns.size };
  }
}
