// Pruebas de salas: creación, código, entrada, rechazo de terceros, salas inexistentes,
// partida rápida, abandono, cierre de salas vacías y reconexión en el vestíbulo.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { TestClient, bootServer, sleep } from './helpers';

let srv: Awaited<ReturnType<typeof bootServer>>;
before(async () => {
  srv = await bootServer({ graceMs: 1500 });
});
after(async () => {
  await srv.close();
});

describe('Salas', () => {
  it('crea una sala privada con código único de 5 caracteres', async () => {
    const a = new TestClient(srv.url, 'A');
    await a.open();
    a.send({ t: 'create', name: 'Ana' });
    const j = await a.waitType('joined');
    assert.match(j.code, /^[A-Z2-9]{5}$/);
    assert.equal(j.slot, 0);
    assert.equal(j.room.isPublic, false);
    assert.ok(j.token.length >= 32);
    assert.ok(srv.manager.rooms.has(j.code));
    a.close();
  });

  it('el segundo jugador entra con el código y ambos se ven en el vestíbulo', async () => {
    const a = new TestClient(srv.url, 'A');
    const b = new TestClient(srv.url, 'B');
    await a.open();
    await b.open();
    a.send({ t: 'create', name: 'Ana' });
    const j = await a.waitType('joined');
    b.send({ t: 'join', code: j.code.toLowerCase(), name: 'Beto' });
    const jb = await b.waitType('joined');
    assert.equal(jb.slot, 1);
    const r = await a.waitFor((m) => m.t === 'room' && m.room.players.filter(Boolean).length === 2, 3000, 'sala con 2');
    assert.equal(r.t === 'room' && r.room.players[1]?.name, 'Beto');
    assert.equal(r.t === 'room' && r.room.players[1]?.connected, true);
    a.close();
    b.close();
  });

  it('rechaza a una tercera persona (sala llena)', async () => {
    const a = new TestClient(srv.url, 'A');
    const b = new TestClient(srv.url, 'B');
    const c = new TestClient(srv.url, 'C');
    await Promise.all([a.open(), b.open(), c.open()]);
    a.send({ t: 'create', name: 'Ana' });
    const j = await a.waitType('joined');
    b.send({ t: 'join', code: j.code, name: 'Beto' });
    await b.waitType('joined');
    c.send({ t: 'join', code: j.code, name: 'Carla' });
    const e = await c.waitType('error');
    assert.equal(e.code, 'full');
    assert.equal(srv.manager.rooms.get(j.code)!.count, 2);
    for (const x of [a, b, c]) x.close();
  });

  it('informa de salas inexistentes', async () => {
    const c = new TestClient(srv.url, 'C');
    await c.open();
    c.send({ t: 'join', code: 'ZZZZZ', name: 'Carla' });
    const e = await c.waitType('error');
    assert.equal(e.code, 'not_found');
    c.close();
  });

  it('solo el anfitrión cambia los ajustes y se exige que ambos estén preparados', async () => {
    const a = new TestClient(srv.url, 'A');
    const b = new TestClient(srv.url, 'B');
    await a.open();
    await b.open();
    a.send({ t: 'create', name: 'Ana' });
    const j = await a.waitType('joined');
    b.send({ t: 'join', code: j.code, name: 'Beto' });
    await b.waitType('joined');
    b.send({ t: 'settings', duration: 12 });
    await sleep(100);
    assert.equal(srv.manager.rooms.get(j.code)!.settings.duration, 6);
    a.send({ t: 'settings', duration: 4, difficulty: 'dificil', stadium: 'costa' });
    await a.waitFor((m) => m.t === 'room' && m.room.settings.duration === 4 && m.room.settings.stadium === 'costa', 2000, 'ajustes');
    a.send({ t: 'start' });
    const e = await a.waitType('error');
    assert.equal(e.code, 'not_ready');
    b.send({ t: 'lobby', team: 'arg', kit: 'away' });
    const r = await a.waitFor((m) => m.t === 'room' && m.room.players[1]?.team === 'arg', 2000, 'equipo B');
    assert.equal(r.t === 'room' && r.room.players[1]?.kit, 'away');
    a.close();
    b.close();
  });

  it('partida rápida empareja a dos jugadores en una sala pública', async () => {
    const a = new TestClient(srv.url, 'A');
    const b = new TestClient(srv.url, 'B');
    await a.open();
    await b.open();
    a.send({ t: 'quick', name: 'Ana' });
    const ja = await a.waitType('joined');
    b.send({ t: 'quick', name: 'Beto' });
    const jb = await b.waitType('joined');
    assert.equal(ja.code, jb.code);
    assert.equal(ja.room.isPublic, true);
    a.close();
    b.close();
  });

  it('al salir ambos jugadores la sala se cierra', async () => {
    const a = new TestClient(srv.url, 'A');
    const b = new TestClient(srv.url, 'B');
    await a.open();
    await b.open();
    a.send({ t: 'create', name: 'Ana' });
    const j = await a.waitType('joined');
    b.send({ t: 'join', code: j.code, name: 'Beto' });
    await b.waitType('joined');
    b.send({ t: 'leave' });
    await b.waitType('left');
    const r = await a.waitFor((m) => m.t === 'room' && m.room.players[1] === null, 2000, 'B fuera');
    assert.ok(r);
    assert.ok(srv.manager.rooms.has(j.code));
    a.send({ t: 'leave' });
    await a.waitType('left');
    assert.equal(srv.manager.rooms.has(j.code), false);
    a.close();
    b.close();
  });

  it('reconexión en el vestíbulo con el token y cierre tras el periodo de gracia', async () => {
    const a = new TestClient(srv.url, 'A');
    const b = new TestClient(srv.url, 'B');
    await a.open();
    await b.open();
    a.send({ t: 'create', name: 'Ana' });
    const j = await a.waitType('joined');
    b.send({ t: 'join', code: j.code, name: 'Beto' });
    const jb = await b.waitType('joined');
    b.ws.terminate();
    await a.waitFor((m) => m.t === 'room' && m.room.players[1]?.connected === false, 2000, 'B desconectado');
    const b2 = new TestClient(srv.url, 'B2');
    await b2.open();
    b2.send({ t: 'rejoin', code: j.code, token: jb.token });
    const rj = await b2.waitType('joined');
    assert.equal(rj.slot, 1);
    await a.waitFor((m) => m.t === 'room' && m.room.players[1]?.connected === true && m.room.players[1]?.name === 'Beto', 2000, 'B reconectado');
    // token falso
    const x = new TestClient(srv.url, 'X');
    await x.open();
    x.send({ t: 'rejoin', code: j.code, token: 'falso' });
    assert.equal((await x.waitType('error')).code, 'rejoin_failed');
    // desconexión definitiva
    b2.ws.terminate();
    a.clearMsgs();
    await a.waitFor((m) => m.t === 'room' && m.room.players[1] === null, 4000, 'B eliminado tras la gracia');
    a.ws.terminate();
    await sleep(1800);
    assert.equal(srv.manager.rooms.has(j.code), false, 'la sala vacía debe cerrarse');
    x.close();
  });
});
