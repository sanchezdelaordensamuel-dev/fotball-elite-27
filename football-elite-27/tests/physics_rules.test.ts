// Pruebas de físicas del balón, solucionadores de golpeo, reglas e IA (sin red).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BALL_R, GOAL, PITCH } from '../shared/constants';
import { goalCrossed, groundPassSpeed, newBall, solveLob, solveShot, stepBall } from '../shared/BallPhysics';
import { Match } from '../server/MatchManager';
import * as Rules from '../server/MatchRules';
import { TEAMS } from '../shared/teams';
import { getRoster, resolveKits } from '../shared/TeamManager';

const DT = 1 / 60;
const run = (b: ReturnType<typeof newBall>, secs: number) => {
  for (let i = 0; i < secs * 60; i++) stepBall(b, DT);
};

describe('Físicas del balón', () => {
  it('gravedad y rebotes: el balón cae, bota con pérdida de energía y acaba rodando', () => {
    const b = { ...newBall(), y: 5 };
    let maxAfterBounce = 0;
    let bounced = false;
    for (let i = 0; i < 300; i++) {
      const ev = stepBall(b, DT);
      if (ev === 'bounce') bounced = true;
      if (bounced) maxAfterBounce = Math.max(maxAfterBounce, b.y);
    }
    assert.ok(bounced);
    assert.ok(maxAfterBounce < 5 * 0.6, `rebote ${maxAfterBounce.toFixed(2)} m`);
    run(b, 4);
    assert.ok(Math.abs(b.y - BALL_R) < 1e-6 && b.vy === 0, 'reposa en el suelo');
  });

  it('rozamiento: un balón raso se detiene', () => {
    const b = { ...newBall(), vx: 12 };
    run(b, 15);
    assert.equal(b.vx, 0);
    assert.ok(b.x > 30 && b.x < 70, `recorrido ${b.x.toFixed(1)} m`);
  });

  it('el pase raso calculado llega a la distancia pedida con la velocidad pedida', () => {
    for (const d of [8, 20, 35]) {
      const v0 = groundPassSpeed(d, 6);
      const b = { ...newBall(), vx: v0 };
      while (b.x < d && b.vx > 0) stepBall(b, DT);
      assert.ok(Math.abs(b.vx - 6) < 0.4, `d=${d}: llega a ${b.vx.toFixed(2)} m/s`);
    }
  });

  it('efecto Magnus: el giro curva la trayectoria', () => {
    const a = { ...newBall(), y: 1, vx: 25, vy: 3 };
    const c = { ...newBall(), y: 1, vx: 25, vy: 3, wy: 10 };
    run(a, 0.8);
    run(c, 0.8);
    assert.ok(Math.abs(c.z - a.z) > 1.0, `desvío ${Math.abs(c.z - a.z).toFixed(2)} m`);
  });

  it('el centro bombeado cae cerca del objetivo (con y sin rosca)', () => {
    for (const spin of [0, 9]) {
      const from = { x: 30, y: BALL_R, z: 28 };
      const to = { x: 45, z: 0 };
      const sol = solveLob(from, to, 21, 1.4, spin);
      const b = { ...newBall(), ...from, vx: sol.vx, vy: sol.vy, vz: sol.vz, wy: sol.wy };
      let best = 99;
      for (let i = 0; i < 300; i++) {
        stepBall(b, DT, false);
        if (b.vy < 0 && b.y < 2.5) best = Math.min(best, Math.hypot(b.x - to.x, b.z - to.z));
      }
      assert.ok(best < 1.2, `spin=${spin}: error ${best.toFixed(2)} m`);
    }
  });

  it('el disparo calculado pasa por el punto de la portería', () => {
    const from = { x: 35, y: BALL_R, z: 6 };
    const target = { x: PITCH.halfL, y: 1.8, z: -2.8 };
    const sol = solveShot(from, target, 27, 0);
    const b = { ...newBall(), ...from, vx: sol.vx, vy: sol.vy, vz: sol.vz };
    while (b.x < PITCH.halfL) stepBall(b, DT / 4, false);
    assert.ok(Math.abs(b.y - 1.8) < 0.25 && Math.abs(b.z + 2.8) < 0.25, `llega a y=${b.y.toFixed(2)} z=${b.z.toFixed(2)}`);
  });

  it('poste y larguero rechazan el balón; dentro de la portería es gol', () => {
    const post = { ...newBall(), x: 45, y: 1, z: GOAL.halfW + 0.06, vx: 25 };
    let ev: string | null = null;
    for (let i = 0; i < 60 && !ev; i++) ev = stepBall(post, DT) === 'post' ? 'post' : null;
    assert.equal(ev, 'post');
    assert.ok(post.vx < 0, 'rebota hacia el campo');
    const g = { ...newBall(), x: 50, y: 1, z: 0, vx: 20 };
    let side = 0;
    for (let i = 0; i < 60 && !side; i++) {
      const px = g.x;
      stepBall(g, DT);
      side = goalCrossed(px, g);
    }
    assert.equal(side, 1);
    run(g, 2);
    assert.ok(g.x < PITCH.halfL + GOAL.depth && Math.abs(g.z) < GOAL.halfW, 'la red retiene el balón');
  });
});

describe('Equipos', () => {
  it('30 equipos (20 clubes + 10 selecciones) con plantilla, estadísticas y equipaciones', () => {
    assert.equal(TEAMS.length, 30);
    assert.equal(TEAMS.filter((t) => t.national).length, 10);
    for (const t of TEAMS) {
      const r = getRoster(t.id);
      assert.equal(r.starters.length, 11);
      assert.equal(r.starters[0].role, 'GK');
      for (const p of r.starters) assert.ok(p.attrs.ovr > 40 && p.attrs.ovr < 99);
    }
    // los atributos dependen del equipo
    const best = getRoster('mci').starters.reduce((s, p) => s + p.attrs.ovr, 0);
    const low = getRoster('ben').starters.reduce((s, p) => s + p.attrs.ovr, 0);
    assert.ok(best > low);
  });
  it('resolución de choque de colores entre equipaciones', () => {
    const k = resolveKits('mun', 'home', 'liv', 'home'); // rojo contra rojo
    assert.notEqual(k.home.shirt, k.away.shirt);
    assert.equal(k.awayChoice, 'away');
  });
});

function freshMatch() {
  const m = new Match({ home: 'rma', away: 'fcb', homeKit: 'home', awayKit: 'home', difficulty: 'normal', duration: 6, stadium: 'elite', humanNames: [null, null], seed: 42 });
  m.phase = 'play';
  m.restart = null;
  return m;
}

describe('Reglas', () => {
  it('fuera de banda: saque de banda para el rival del último que tocó', () => {
    const m = freshMatch();
    Object.assign(m.ball, { x: 10, z: PITCH.halfW + 0.5, y: BALL_R, owner: -1, lastTeam: 0 });
    Rules.checkBall(m);
    assert.equal(m.pendingRestart?.kind, 'throwin');
    assert.equal(m.pendingRestart?.team, 1);
  });
  it('línea de fondo: córner si la toca el defensor, saque de puerta si la toca el atacante', () => {
    const m = freshMatch();
    const gx0 = m.ownGoalX(0);
    Object.assign(m.ball, { x: gx0 + Math.sign(gx0) * 0.5, z: 10, y: BALL_R, owner: -1, lastTeam: 0 });
    Rules.checkBall(m);
    assert.equal(m.pendingRestart?.kind, 'corner');
    assert.equal(m.pendingRestart?.team, 1);
    const m2 = freshMatch();
    Object.assign(m2.ball, { x: gx0 + Math.sign(gx0) * 0.5, z: 10, y: BALL_R, owner: -1, lastTeam: 1 });
    Rules.checkBall(m2);
    assert.equal(m2.pendingRestart?.kind, 'goalkick');
    assert.equal(m2.pendingRestart?.team, 0);
  });
  it('fuera de juego: el receptor adelantado provoca tiro libre indirecto', () => {
    const m = freshMatch();
    const dir = m.attackDir(0);
    const passer = m.players[5];
    const runner = m.players[9];
    for (const o of m.teamPlayers(1)) {
      o.x = dir * 20;
      o.z = (o.slot - 5) * 4;
    }
    m.gk(1).x = dir * 51;
    passer.x = dir * 5;
    runner.x = dir * 30; // detrás de la defensa
    m.ball.x = passer.x;
    Rules.onKick(m, passer, 'pass');
    Rules.onTouch(m, runner);
    assert.equal(m.pendingRestart?.kind, 'freekick');
    assert.equal(m.pendingRestart?.team, 1);
    assert.equal(m.stats.offsides[0], 1);
  });
  it('sin fuera de juego si el receptor está en línea o por detrás', () => {
    const m = freshMatch();
    const dir = m.attackDir(0);
    for (const o of m.teamPlayers(1)) o.x = dir * 20;
    m.gk(1).x = dir * 51;
    m.players[5].x = dir * 5;
    m.players[9].x = dir * 19;
    m.ball.x = dir * 5;
    Rules.onKick(m, m.players[5], 'pass');
    Rules.onTouch(m, m.players[9]);
    assert.equal(m.pendingRestart, null);
  });
  it('falta dentro del área = penalti; fuera = tiro libre', () => {
    const m = freshMatch();
    const gx1 = m.ownGoalX(1);
    const victim = m.players[9];
    victim.x = gx1 - Math.sign(gx1) * 8;
    victim.z = 2;
    Rules.foul(m, m.players[15], victim);
    assert.equal(m.pendingRestart?.kind, 'penalty');
    assert.equal(m.pendingRestart?.team, 0);
    const m2 = freshMatch();
    m2.players[9].x = 0;
    Rules.foul(m2, m2.players[15], m2.players[9]);
    assert.equal(m2.pendingRestart?.kind, 'freekick');
  });
  it('el portero detiene un disparo flojo al cuerpo', () => {
    let saved = 0;
    for (let k = 0; k < 5; k++) {
      const m = freshMatch();
      const gk = m.gk(1);
      const gx = m.ownGoalX(1);
      gk.x = gx - Math.sign(gx) * 1.5;
      gk.z = 0;
      for (const p of m.players) if (p !== gk) p.x = 0;
      Object.assign(m.ball, { x: gx - Math.sign(gx) * 16, y: 0.5, z: 0, vx: Math.sign(gx) * 18, vy: 1, vz: 0, owner: -1, kickKind: 'shot', shotTeam: 0, lastTeam: 0, kickId: 99 });
      for (let i = 0; i < 90 && m.score[0] === 0; i++) m.step();
      if (m.score[0] === 0) saved++;
    }
    assert.ok(saved >= 4, `paradas ${saved}/5`);
  });
});

describe('IA', () => {
  it('un partido completo IA contra IA termina sin bloquearse y con jugadas reales', () => {
    const m = new Match({ home: 'esp', away: 'fra', homeKit: 'home', awayKit: 'home', difficulty: 'normal', duration: 6, stadium: 'elite', humanNames: [null, null], seed: 7 });
    let stuck = 0;
    let lastClock = -1;
    let maxStuck = 0;
    while (!m.over && m.tick < 6 * 60 * 60 * 2) {
      m.step();
      m.buildSnapshot();
      if (m.clock === lastClock && m.phase !== 'goal' && m.phase !== 'halftime' && m.phase !== 'intro') stuck++;
      else stuck = 0;
      maxStuck = Math.max(maxStuck, stuck);
      lastClock = m.clock;
    }
    assert.ok(m.over, 'el partido termina');
    assert.ok(maxStuck < 60 * 15, `sin bloqueos largos (${maxStuck} ticks)`);
    const s = m.result!.stats;
    assert.ok(s.passes[0] + s.passes[1] > 40, 'hay pases');
    assert.ok(s.passesOk[0] + s.passesOk[1] > 20, 'hay pases completados');
    assert.ok(s.shots[0] + s.shots[1] > 0, 'hay disparos');
    // la IA no se limita a perseguir el balón: los jugadores mantienen una forma
    const dists = m.players.filter((p) => p.role !== 'GK').map((p) => Math.hypot(p.x - m.ball.x, p.z - m.ball.z));
    assert.ok(dists.filter((d) => d > 15).length > 6, 'jugadores repartidos por el campo');
  });
});
