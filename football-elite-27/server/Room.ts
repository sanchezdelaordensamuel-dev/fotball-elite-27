// Room: sala privada/pública de dos jugadores (vestíbulo, partido y resultados).
import { randomBytes } from 'crypto';
import type { WebSocket } from 'ws';
import { AssistLevel, DIFFICULTIES, DURATIONS, Difficulty, STADIUMS, StadiumId } from '../shared/constants';
import type { ClientMsg, KitChoice, LobbyPlayer, RoomInfo, RoomSettings, ServerMsg } from '../shared/protocol';
import { isValidTeam } from '../shared/TeamManager';
import { Match } from './MatchManager';

export interface Client {
  id: string;
  ws: WebSocket | null;
  name: string;
  token: string;
  slot: 0 | 1;
  team: string;
  kit: KitChoice;
  ready: boolean;
  connected: boolean;
  controller: string;
  prefs: { pass: AssistLevel; shot: AssistLevel; autoSwitch: boolean };
  rematch: boolean;
  dropTimer: NodeJS.Timeout | null;
}

const ASSISTS: AssistLevel[] = ['manual', 'semi', 'asistido'];
export const cleanName = (n: unknown) =>
  (typeof n === 'string' ? n : '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 18) || 'Jugador';

export class Room {
  clients: [Client | null, Client | null] = [null, null];
  host: 0 | 1 = 0;
  phase: RoomInfo['phase'] = 'lobby';
  settings: RoomSettings = { duration: 6, difficulty: 'normal', stadium: 'elite' };
  match: Match | null = null;
  lastActivity = Date.now();
  endSent = false;
  snapCounter = 0;
  closed = false;

  constructor(
    public readonly code: string,
    public readonly isPublic: boolean,
    private readonly onEmpty: (room: Room) => void,
    private readonly testHooks: boolean,
  ) {}

  get count(): number {
    return this.clients.filter(Boolean).length;
  }

  info(): RoomInfo {
    const lp = (c: Client | null): LobbyPlayer | null =>
      c ? { slot: c.slot, name: c.name, team: c.team, kit: c.kit, ready: c.ready, connected: c.connected, controller: c.controller } : null;
    return { code: this.code, isPublic: this.isPublic, phase: this.phase, host: this.host, players: [lp(this.clients[0]), lp(this.clients[1])], settings: { ...this.settings } };
  }

  send(c: Client | null, msg: ServerMsg) {
    if (c?.ws && c.connected && c.ws.readyState === 1) c.ws.send(JSON.stringify(msg));
  }
  broadcast(msg: ServerMsg) {
    const s = JSON.stringify(msg);
    for (const c of this.clients) if (c?.ws && c.connected && c.ws.readyState === 1) c.ws.send(s);
  }
  broadcastRoom() {
    this.broadcast({ t: 'room', room: this.info() });
  }

  addClient(ws: WebSocket, id: string, name: string): Client | null {
    const slot = this.clients[0] ? (this.clients[1] ? -1 : 1) : 0;
    if (slot < 0) return null;
    const other = this.clients[slot === 0 ? 1 : 0];
    const defaultTeam = slot === 0 ? 'rma' : other?.team === 'fcb' ? 'mci' : 'fcb';
    const c: Client = {
      id, ws, name: cleanName(name), token: randomBytes(16).toString('hex'), slot: slot as 0 | 1, team: defaultTeam, kit: 'home',
      ready: false, connected: true, controller: '', prefs: { pass: 'asistido', shot: 'semi', autoSwitch: true }, rematch: false, dropTimer: null,
    };
    this.clients[slot as 0 | 1] = c;
    if (!this.clients[this.host]) this.host = c.slot;
    this.lastActivity = Date.now();
    return c;
  }

  removeClient(c: Client, reason: string) {
    if (this.clients[c.slot] !== c) return;
    if (c.dropTimer) clearTimeout(c.dropTimer);
    this.clients[c.slot] = null;
    if (this.match && !this.match.over) {
      this.match.humans[c.slot].connected = false;
      this.match.finish('forfeit', c.slot);
      this.sendEnd();
    }
    if (this.phase !== 'lobby') {
      this.phase = 'lobby';
      this.match = null;
    }
    for (const o of this.clients) if (o) o.ready = false;
    const other = this.clients[c.slot === 0 ? 1 : 0];
    if (other) this.host = other.slot;
    if (c.ws && c.connected) this.send(c, { t: 'left', reason });
    if (this.count === 0) this.onEmpty(this);
    else this.broadcastRoom();
  }

  /** Conexión perdida: se guarda el hueco durante el periodo de gracia. */
  disconnect(c: Client, graceMs: number) {
    if (this.clients[c.slot] !== c) return;
    c.connected = false;
    c.ws = null;
    if (this.match && !this.match.over) {
      this.match.humans[c.slot].connected = false;
      this.match.disconnectPause(c.slot);
    }
    if (c.dropTimer) clearTimeout(c.dropTimer);
    c.dropTimer = setTimeout(() => {
      c.dropTimer = null;
      if (!c.connected) this.removeClient(c, 'timeout');
    }, graceMs);
    this.broadcastRoom();
  }

  reconnect(c: Client, ws: WebSocket) {
    if (c.dropTimer) clearTimeout(c.dropTimer);
    c.dropTimer = null;
    if (c.ws && c.ws !== ws) {
      try {
        c.ws.close(4000, 'replaced');
      } catch {
        /* ignorar */
      }
    }
    c.ws = ws;
    c.connected = true;
    this.lastActivity = Date.now();
    this.send(c, { t: 'joined', code: this.code, token: c.token, slot: c.slot, room: this.info() });
    if (this.match && this.phase === 'match') {
      const h = this.match.humans[c.slot];
      h.connected = true;
      h.queue = [];
      h.ack = 0; // el cliente puede haber recargado la página y reiniciado su numeración
      this.send(c, { t: 'start', match: this.match.initFor(c.slot) });
      if (this.match.pause?.reason === 'disconnect' && this.match.humans.every((h) => !h.present || h.connected)) this.match.resume();
    } else if (this.phase === 'results' && this.match?.result) {
      this.send(c, { t: 'end', result: this.match.result });
    }
    this.broadcastRoom();
  }

  handle(c: Client, msg: ClientMsg) {
    this.lastActivity = Date.now();
    const m = this.match;
    switch (msg.t) {
      case 'lobby': {
        if (this.phase !== 'lobby') return;
        let changed = false;
        if (msg.team !== undefined && isValidTeam(msg.team) && msg.team !== c.team) {
          c.team = msg.team;
          changed = true;
        }
        if (msg.kit === 'home' || msg.kit === 'away') {
          if (msg.kit !== c.kit) changed = true;
          c.kit = msg.kit;
        }
        if (typeof msg.controller === 'string') c.controller = msg.controller.slice(0, 40);
        if (msg.name !== undefined) c.name = cleanName(msg.name);
        if (changed) c.ready = false;
        if (typeof msg.ready === 'boolean') c.ready = msg.ready;
        this.broadcastRoom();
        return;
      }
      case 'settings': {
        if (this.phase !== 'lobby' || c.slot !== this.host) return;
        if (typeof msg.duration === 'number' && (DURATIONS as readonly number[]).includes(msg.duration)) this.settings.duration = msg.duration;
        if (msg.difficulty && DIFFICULTIES.some((d) => d.id === msg.difficulty)) this.settings.difficulty = msg.difficulty as Difficulty;
        if (msg.stadium && STADIUMS.some((s) => s.id === msg.stadium)) this.settings.stadium = msg.stadium as StadiumId;
        for (const o of this.clients) if (o) o.ready = false;
        this.broadcastRoom();
        return;
      }
      case 'prefs': {
        if (msg.pass && ASSISTS.includes(msg.pass)) c.prefs.pass = msg.pass;
        if (msg.shot && ASSISTS.includes(msg.shot)) c.prefs.shot = msg.shot;
        if (typeof msg.autoSwitch === 'boolean') c.prefs.autoSwitch = msg.autoSwitch;
        if (m) m.setPrefs(c.slot, c.prefs);
        return;
      }
      case 'start': {
        if (this.phase !== 'lobby' || c.slot !== this.host) return;
        const [a, b] = this.clients;
        if (!a || !b || !a.connected || !b.connected) {
          this.send(c, { t: 'error', code: 'not_ready', msg: 'Falta el segundo jugador' });
          return;
        }
        if (!a.ready || !b.ready) {
          this.send(c, { t: 'error', code: 'not_ready', msg: 'Los dos jugadores deben estar preparados' });
          return;
        }
        this.startMatch();
        return;
      }
      case 'rematch': {
        if (this.phase !== 'results') return;
        c.rematch = true;
        this.broadcast({ t: 'error', code: 'info', msg: `${c.name} quiere la revancha` });
        if (this.clients.every((o) => o && o.rematch && o.connected)) this.startMatch();
        return;
      }
      case 'tolobby': {
        if (this.phase !== 'results') return;
        this.phase = 'lobby';
        this.match = null;
        for (const o of this.clients) if (o) {
          o.ready = false;
          o.rematch = false;
        }
        this.broadcastRoom();
        return;
      }
      case 'in':
        if (m && this.phase === 'match') m.controller.onInputs(c.slot, msg.s, msg.i);
        return;
      case 'act':
        if (m && this.phase === 'match') m.controller.onAction(c.slot, msg.b, msg.e, msg.p, msg.x, msg.z, { k: msg.k, x2: msg.x2, z2: msg.z2 });
        return;
      case 'pause':
        if (m && this.phase === 'match') m.requestPause(c.slot);
        return;
      case 'resume':
        if (m && this.phase === 'match') m.resume();
        return;
      case 'debug':
        if (this.testHooks && m) this.debug(m, msg);
        return;
    }
  }

  startMatch() {
    const [a, b] = this.clients as [Client, Client];
    this.match = new Match({
      home: a.team,
      away: b.team,
      homeKit: a.kit,
      awayKit: b.kit,
      difficulty: this.settings.difficulty,
      duration: this.settings.duration,
      stadium: this.settings.stadium,
      humanNames: [a.name, b.name],
    });
    this.match.setPrefs(0, a.prefs);
    this.match.setPrefs(1, b.prefs);
    this.phase = 'match';
    this.endSent = false;
    for (const c of this.clients) if (c) {
      c.rematch = false;
      c.ready = false;
    }
    this.broadcastRoom();
    for (const c of this.clients) if (c) this.send(c, { t: 'start', match: this.match.initFor(c.slot) });
  }

  /** Un tick de simulación; devuelve true si hay que enviar snapshot. */
  step() {
    const m = this.match;
    if (!m || this.phase !== 'match') return;
    m.step();
    if (++this.snapCounter % 2 === 0) {
      const snap = m.buildSnapshot();
      const body = JSON.stringify(snap).slice(1);
      for (const c of this.clients) {
        if (!c?.ws || !c.connected || c.ws.readyState !== 1) continue;
        if (c.ws.bufferedAmount > 512 * 1024) continue; // cliente saturado: se salta este snapshot
        c.ws.send('{"a":' + m.humans[c.slot].ack + ',' + body);
      }
    }
    if (m.over && m.result && !this.endSent) this.sendEnd();
  }

  private sendEnd() {
    const m = this.match;
    if (!m?.result || this.endSent) return;
    this.endSent = true;
    this.phase = 'results';
    this.broadcast({ t: 'end', result: m.result });
    this.broadcastRoom();
  }

  private debug(m: Match, msg: { cmd: string; [k: string]: unknown }) {
    const n = (k: string, d = 0) => (typeof msg[k] === 'number' ? (msg[k] as number) : d);
    switch (msg.cmd) {
      case 'giveBall': {
        const p = m.players[n('p')];
        if (!p) return;
        if (msg.x !== undefined) {
          p.x = n('x');
          p.z = n('z');
        }
        if (msg.rot !== undefined) p.rot = n('rot');
        m.phase = 'play';
        m.restart = null;
        m.outT = -1;
        m.pendingRestart = null;
        for (const pl of m.players) pl.lock = 0;
        m.ball.owner = -1;
        m.ball.x = p.x + Math.cos(p.rot) * 0.4;
        m.ball.z = p.z + Math.sin(p.rot) * 0.4;
        m.ball.y = 0.11;
        m.gainPossession(p, false);
        return;
      }
      case 'setBall':
        Object.assign(m.ball, { x: n('x'), y: n('y', 0.11), z: n('z'), vx: n('vx'), vy: n('vy'), vz: n('vz'), owner: -1, held: false });
        m.ball.prevX = m.ball.x;
        if (msg.kick) {
          m.ball.kickId++;
          m.ball.kickKind = 'shot';
          m.ball.shotTeam = n('team') as 0 | 1;
          m.ball.lastTeam = n('team') as 0 | 1;
        }
        m.phase = 'play';
        m.restart = null;
        return;
      case 'setClock':
        m.clock = n('clock');
        if (msg.half === 2) m.half = 2;
        return;
      case 'noGk':
        m.testNoGk = !!msg.on;
        return;
      case 'clearArea': {
        // aparta a los jugadores de una zona (para pruebas deterministas)
        const team = n('team') as 0 | 1;
        const gx = m.ownGoalX(team);
        for (const p of m.teamPlayers(team)) {
          if (p.i === n('keep', -1)) continue;
          // a los lados del área (nadie en el carril central, donde se colocan los disparos de prueba)
          p.x = gx - Math.sign(gx) * (6 + p.slot * 1.5);
          p.z = (p.slot % 2 ? 1 : -1) * (14 + p.slot * 0.8);
          p.vx = p.vz = 0;
        }
        return;
      }
    }
  }
}
