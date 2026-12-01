// Pruebas de integración del partido con dos clientes WebSocket independientes:
// sincronización, saque inicial, movimiento, pases, disparos, goles, marcador compartido,
// final, revancha, reconexión y abandono.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { IN_SPRINT } from '../shared/constants';
import { PSTRIDE } from '../shared/protocol';
import { TestClient, bootServer, sleep, startMatch } from './helpers';

let srv: Awaited<ReturnType<typeof bootServer>>;
before(async () => {
  srv = await bootServer({ graceMs: 2500 });
});
after(async () => {
  await srv.close();
});

const px = (s: { p: number[] }, i: number) => s.p[i * PSTRIDE];
const pz = (s: { p: number[] }, i: number) => s.p[i * PSTRIDE + 1];

async function kickoff(a: TestClient, b: TestClient) {
  // espera a la fase de saque y saca el equipo al que le toca
  const s = await a.waitSnap((x) => x.ph === 'restart' && x.rk === 'kickoff', 6000, 'saque inicial', true);
  await sleep(800);
  const taker = s.rt === 0 ? a : b;
  taker.send({ t: 'act', b: 'cross', e: 'd', x: 0, z: 0 });
  taker.send({ t: 'act', b: 'cross', e: 'u', p: 0.4, x: 0, z: 0 });
  await a.waitSnap((x) => x.ph === 'play', 4000, 'balón en juego', true);
  return s.rt as 0 | 1;
}

describe('Partido online (dos clientes)', () => {
  it('ambos clientes reciben exactamente el mismo estado (balón, jugadores, marcador, reloj)', async () => {
    const { a, b, initA, initB } = await startMatch(srv.url, { teamA: 'rma', teamB: 'fcb' });
    assert.equal(initA.yourTeam, 0);
    assert.equal(initB.yourTeam, 1);
    assert.equal(initA.teams[0].id, 'rma');
    assert.equal(initB.teams[1].id, 'fcb');
    assert.equal(initA.teams[0].players.length, 11);
    await kickoff(a, b);
    await sleep(2500);
    const ticksA = new Map(a.snaps.map((s) => [s.k, s]));
    let compared = 0;
    for (const sb of b.snaps) {
      const sa = ticksA.get(sb.k);
      if (!sa) continue;
      assert.deepEqual(sa.b, sb.b, `balón distinto en tick ${sb.k}`);
      assert.deepEqual(sa.p, sb.p, `jugadores distintos en tick ${sb.k}`);
      assert.deepEqual(sa.sc, sb.sc);
      assert.equal(sa.clk, sb.clk);
      assert.equal(sa.ph, sb.ph);
      compared++;
    }
    assert.ok(compared > 50, `comparados ${compared} snapshots`);
    // 30 snapshots por segundo aprox.
    const span = (a.latest().k - a.snaps[0].k) / 60;
    assert.ok(a.snaps.length / span > 25, 'frecuencia de snapshots');
    a.close();
    b.close();
  });

  it('el movimiento del mando mueve al futbolista controlado (y el sprint es más rápido)', async () => {
    const { a, b } = await startMatch(srv.url);
    await kickoff(a, b);
    await sleep(300);
    const s0 = a.latest();
    const me = s0.c[0];
    const dir = s0.dir; // dirección de ataque del equipo 0
    const x0 = px(s0, me);
    await a.inputFor(0, dir > 0 ? 1 : -1, 0, 1000); // hacia un lateral durante 1 s (z)
    await sleep(200);
    const s1 = a.latest();
    const me1 = s1.c[0];
    assert.equal(me1, me, 'no debe cambiar de jugador');
    const moved = Math.hypot(px(s1, me) - x0, pz(s1, me) - pz(s0, me));
    assert.ok(moved > 3, `se ha movido ${moved.toFixed(2)} m`);
    // sprint
    const z1 = pz(s1, me);
    await a.inputFor(0, dir > 0 ? -1 : 1, IN_SPRINT, 1000);
    await sleep(200);
    const s2 = a.latest();
    const sprintDist = Math.abs(pz(s2, me) - z1);
    assert.ok(sprintDist > moved * 1.05, `sprint ${sprintDist.toFixed(2)} > trote ${moved.toFixed(2)}`);
    a.close();
    b.close();
  });

  it('pase: el balón sale del jugador controlado y llega a un compañero', async () => {
    const { a, b } = await startMatch(srv.url, { teamA: 'mci', teamB: 'por' });
    await kickoff(a, b);
    let ok = false;
    for (let attempt = 0; attempt < 4 && !ok; attempt++) {
      const s = a.latest();
      const dir = s.dir;
      // el MC (slot 5) recibe el balón en su campo, sin rivales cerca
      a.send({ t: 'debug', cmd: 'clearArea', team: 1 });
      a.send({ t: 'debug', cmd: 'giveBall', p: 5, x: -10 * dir, z: 5, rot: dir > 0 ? 0 : Math.PI });
      await a.waitSnap((x) => x.b[6] === 5 && x.c[0] === 5, 3000, 'posesión del MC');
      a.events = [];
      const mate = a.latest();
      // pase al central (slot 6), con el stick hacia él
      const dx = px(mate, 6) - px(mate, 5);
      const dz = pz(mate, 6) - pz(mate, 5);
      const l = Math.hypot(dx, dz);
      a.send({ t: 'act', b: 'cross', e: 'd', x: dx / l, z: dz / l });
      a.send({ t: 'act', b: 'cross', e: 'u', p: 0.5, x: dx / l, z: dz / l });
      const kick = await a.waitSnap((x) => !!x.ev?.some((e) => e.k === 'kick' && e.p === 5), 2000, 'evento de golpeo');
      assert.ok(kick);
      const rec = await a.waitSnap((x) => x.b[6] >= 0 && x.b[6] !== 5, 4000, 'recepción').catch(() => null);
      if (rec && rec.b[6] < 11) {
        ok = true;
        // el control pasa automáticamente al receptor
        assert.equal(rec.c[0], rec.b[6]);
      }
    }
    assert.ok(ok, 'el pase debe llegar a un compañero');
    a.close();
    b.close();
  });

  it('disparo y gol: el marcador se actualiza igual en los dos clientes', async () => {
    const { a, b } = await startMatch(srv.url);
    await kickoff(a, b);
    a.send({ t: 'debug', cmd: 'noGk', on: true });
    // delantero centro del equipo A, a 14 m de la portería rival, mirando a puerta (hasta 3 intentos)
    for (let k = 0; k < 3 && a.latest().sc[0] === 0; k++) {
      const dir = a.latest().dir;
      a.send({ t: 'debug', cmd: 'giveBall', p: 9, x: dir * 38.5, z: 0, rot: dir > 0 ? 0 : Math.PI });
      await a.waitSnap((x) => x.b[6] === 9 && x.c[0] === 9 && x.ph === 'play', 3000, 'posesión del 9');
      a.send({ t: 'act', b: 'circle', e: 'd', x: dir, z: 0 });
      await sleep(250);
      a.send({ t: 'act', b: 'circle', e: 'u', p: 0.55, x: dir, z: 0 });
      await a.waitSnap((x) => x.sc[0] === 1, 2500, 'gol').catch(() => undefined);
    }
    const ga = await a.waitSnap((x) => x.sc[0] === 1, 5000, 'gol en A', true);
    const gb = await b.waitSnap((x) => x.sc[0] === 1, 5000, 'gol en B', true);
    assert.deepEqual(ga.sc, [1, 0]);
    assert.deepEqual(gb.sc, [1, 0]);
    assert.ok(a.events.some((e) => e.k === 'goal' && e.team === 0));
    assert.ok(b.events.some((e) => e.k === 'goal' && e.team === 0));
    // tras el gol, saque de centro del equipo que encaja
    const ko = await b.waitSnap((x) => x.ph === 'restart' && x.rk === 'kickoff' && x.k > gb.k, 6000, 'saque tras gol');
    assert.equal(ko.rt, 1);
    a.close();
    b.close();
  });

  it('el portero puede parar disparos (con portero activo)', async () => {
    const { a, b } = await startMatch(srv.url, { teamA: 'tot', teamB: 'liv' });
    await kickoff(a, b);
    let saves = 0;
    let goals = 0;
    for (let k = 0; k < 6; k++) {
      const s = a.latest();
      const dir = s.dir;
      a.send({ t: 'debug', cmd: 'giveBall', p: 9, x: dir * 35, z: (k - 3) * 1.5, rot: dir > 0 ? 0 : Math.PI });
      await a.waitSnap((x) => x.b[6] === 9 && x.ph === 'play', 3000, 'posesión');
      a.events = [];
      a.send({ t: 'act', b: 'circle', e: 'd', x: dir, z: 0 });
      a.send({ t: 'act', b: 'circle', e: 'u', p: 0.5, x: dir, z: 0 });
      await sleep(1500);
      if (a.events.some((e) => e.k === 'save')) saves++;
      if (a.events.some((e) => e.k === 'goal')) goals++;
      await sleep(3800);
    }
    assert.ok(saves + goals >= 2, `disparos resueltos: ${saves} paradas, ${goals} goles`);
    assert.ok(saves >= 1, 'el portero debe hacer al menos una parada');
    a.close();
    b.close();
  });

  it('final del partido, resultado compartido y revancha', async () => {
    const { a, b } = await startMatch(srv.url);
    await kickoff(a, b);
    a.send({ t: 'debug', cmd: 'setClock', clock: 5395, half: 2 });
    const ea = await a.waitType('end', 8000);
    const eb = await b.waitType('end', 8000);
    assert.deepEqual(ea.result.score, eb.result.score);
    assert.equal(ea.result.reason, 'time');
    assert.equal(ea.result.stats.possession[0] + ea.result.stats.possession[1], 100);
    await a.waitFor((m) => m.t === 'room' && m.room.phase === 'results', 2000, 'fase resultados');
    a.clearMsgs();
    b.clearMsgs();
    a.send({ t: 'rematch' });
    b.send({ t: 'rematch' });
    const s2 = await a.waitType('start', 4000);
    assert.equal(s2.match.yourTeam, 0);
    await b.waitType('start', 4000);
    // volver al vestíbulo después de otro final
    a.snaps = [];
    await kickoff(a, b);
    a.send({ t: 'debug', cmd: 'setClock', clock: 5399, half: 2 });
    await a.waitSnap((x) => x.ph === 'fulltime', 15000, 'final 2').catch(() => undefined);
    await a.waitType('end', 15000);
    a.send({ t: 'tolobby' });
    await b.waitFor((m) => m.t === 'room' && m.room.phase === 'lobby', 3000, 'vestíbulo');
    a.close();
    b.close();
  });

  it('descanso: los equipos cambian de campo en la segunda parte', async () => {
    const { a, b } = await startMatch(srv.url);
    await kickoff(a, b);
    const dir1 = a.latest().dir;
    a.send({ t: 'debug', cmd: 'setClock', clock: 2698 });
    await a.waitSnap((x) => x.ph === 'halftime', 8000, 'descanso');
    const s2 = await a.waitSnap((x) => x.h === 2 && x.ph === 'restart', 9000, 'segunda parte');
    assert.equal(s2.dir, -dir1);
    a.close();
    b.close();
  });

  it('reconexión durante el partido: pausa, vuelta y continuación', async () => {
    const { a, b, code } = await startMatch(srv.url);
    await kickoff(a, b);
    const tokenB = (b.msgs.find((m) => m.t === 'joined') as { token: string }).token;
    b.ws.terminate();
    const p = await a.waitSnap((x) => x.ph === 'paused', 3000, 'pausa por desconexión');
    assert.ok(p.pz && p.pz > 0);
    assert.ok(a.events.some((e) => e.k === 'pause' && e.reason === 'disconnect'));
    const b2 = new TestClient(srv.url, 'B2');
    await b2.open();
    b2.send({ t: 'rejoin', code, token: tokenB });
    const st = await b2.waitType('start', 3000);
    assert.equal(st.match.yourTeam, 1);
    const back = await a.waitSnap((x) => x.ph !== 'paused' && x.k > p.k, 4000, 'reanudación');
    assert.notEqual(back.ph, 'paused');
    const sb = await b2.waitSnap((x) => x.k > back.k, 2000, 'snapshots en B2');
    assert.ok(sb);
    // las entradas de B2 se aceptan tras reconectar
    b2.input(1, 0, 0, 30);
    await sleep(800);
    assert.ok(b2.latest().a >= 1, 'el servidor confirma entradas nuevas');
    a.close();
    b2.close();
  });

  it('abandono: si un jugador sale, el otro gana por incomparecencia', async () => {
    const { a, b } = await startMatch(srv.url);
    await kickoff(a, b);
    b.send({ t: 'leave' });
    const e = await a.waitType('end', 4000);
    assert.equal(e.result.reason, 'forfeit');
    assert.equal(e.result.forfeitBy, 1);
    assert.ok(e.result.score[0] > e.result.score[1]);
    a.close();
    b.close();
  });

  it('desconexión definitiva: termina tras el periodo de gracia', async () => {
    const { a, b } = await startMatch(srv.url);
    await kickoff(a, b);
    b.ws.terminate();
    const e = await a.waitType('end', 6000);
    assert.equal(e.result.reason, 'forfeit');
    a.close();
  });
});
