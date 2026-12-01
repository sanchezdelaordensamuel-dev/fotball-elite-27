// Simula partidos completos IA contra IA en el servidor (sin red) y muestra estadísticas.
// Uso: npx tsx scripts/simulate.ts [partidos] [duracionMin]
import { Match } from '../server/MatchManager';
import { TEAMS } from '../shared/teams';

const n = Number(process.argv[2] ?? 3);
const dur = Number(process.argv[3] ?? 6);
let totalTicks = 0;
let totalMs = 0;
for (let k = 0; k < n; k++) {
  const home = TEAMS[(k * 7) % TEAMS.length].id;
  const away = TEAMS[(k * 7 + 3) % TEAMS.length].id;
  const m = new Match({ home, away, homeKit: 'home', awayKit: 'away', difficulty: 'normal', duration: dur, stadium: 'elite', humanNames: [null, null], seed: 1234 + k });
  const evCount: Record<string, number> = {};
  const t0 = performance.now();
  let stuck = 0;
  let lastClock = -1;
  let maxStuck = 0;
  while (!m.over && m.tick < dur * 60 * 60 * 1.6) {
    m.step();
    const snap = m.buildSnapshot();
    for (const e of snap.ev ?? []) evCount[e.k === 'out' ? 'out_' + e.kind : e.k] = (evCount[e.k === 'out' ? 'out_' + e.kind : e.k] ?? 0) + 1;
    if (m.clock === lastClock && m.phase !== 'goal' && m.phase !== 'halftime' && m.phase !== 'intro') stuck++;
    else stuck = 0;
    maxStuck = Math.max(maxStuck, stuck);
    lastClock = m.clock;
  }
  const ms = performance.now() - t0;
  totalTicks += m.tick;
  totalMs += ms;
  const s = m.result?.stats ?? m.stats;
  console.log(`\n${home.toUpperCase()} ${m.score[0]} - ${m.score[1]} ${away.toUpperCase()}  (over=${m.over}, ticks=${m.tick}, maxStuckTicks=${maxStuck})`);
  console.log('  goles:', m.scorers.map((g) => `${g.name}${g.og ? ' (p.p.)' : ''} ${g.min}'`).join(', ') || '—');
  console.log('  tiros', s.shots, 'a puerta', s.onTarget, 'paradas', s.saves, 'posesión', s.possession);
  console.log('  pases', s.passes, 'completados', s.passesOk, 'faltas', s.fouls, 'córners', s.corners, 'fueras de juego', s.offsides, 'entradas', s.tackles);
  console.log('  eventos', evCount);
}
console.log(`\nRendimiento: ${(totalMs / totalTicks).toFixed(3)} ms por tick (presupuesto 16.7 ms)`);
