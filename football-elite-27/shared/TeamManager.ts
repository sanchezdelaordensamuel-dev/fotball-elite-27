// TeamManager: equipos, plantillas (reales con nombres cambiados), atributos y resolución de equipaciones.
import { FORMATIONS, Role, Slot } from './formations';
import { Rng, hashString } from './rng';
import { Kit, NAME_POOLS, TEAMS, TeamDef } from './teams';
import { REAL_FORMATIONS, REAL_ROSTERS } from './realRosters';

export interface PlayerAttrs {
  pac: number; // velocidad
  sho: number; // disparo
  pas: number; // pase
  dri: number; // regate / control
  def: number; // defensa
  phy: number; // físico
  gk: number; // portero (estiradas/reflejos/colocación)
  ovr: number;
}
export interface RosterPlayer {
  name: string;
  short: string;
  num: number;
  pos: string;
  role: Role;
  attrs: PlayerAttrs;
}
export interface TeamRoster {
  team: TeamDef;
  starters: RosterPlayer[];
  subs: RosterPlayer[];
  slots: Slot[];
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function getTeam(id: string): TeamDef {
  return TEAMS.find((t) => t.id === id) ?? TEAMS[0];
}
export function isValidTeam(id: unknown): id is string {
  return typeof id === 'string' && TEAMS.some((t) => t.id === id);
}

function makeName(rng: Rng, locale: string, used: Set<string>): { name: string; short: string } {
  for (let tries = 0; tries < 40; tries++) {
    const pool = NAME_POOLS[locale] ?? NAME_POOLS.es;
    const first = rng.pick(pool.first);
    const last = rng.pick(pool.last);
    const name = `${first} ${last}`;
    if (!used.has(last)) {
      used.add(last);
      return { name, short: last };
    }
  }
  const pool = NAME_POOLS[locale] ?? NAME_POOLS.es;
  const last = rng.pick(pool.last) + ' ' + String.fromCharCode(65 + rng.int(0, 25)) + '.';
  return { name: `${rng.pick(pool.first)} ${last}`, short: last };
}

function genAttrs(rng: Rng, team: TeamDef, slot: Slot): PlayerAttrs {
  const r = (base: number, spread = 4) => clamp(Math.round(base + rng.range(-spread, spread)), 30, 96);
  const wide = Math.abs(slot.l) > 0.6;
  let a: PlayerAttrs;
  switch (slot.role) {
    case 'GK':
      a = { pac: r(55, 6), sho: r(40), pas: r(team.gk - 18), dri: r(45), def: r(40), phy: r(team.gk - 10), gk: r(team.gk, 2), ovr: 0 };
      break;
    case 'DF':
      a = {
        pac: r(wide ? 81 : 73, 5),
        sho: r(50, 6),
        pas: r(team.mid - (wide ? 6 : 10)),
        dri: r(team.mid - (wide ? 6 : 12)),
        def: r(team.def + 2, 3),
        phy: r(team.def - (wide ? 6 : 0)),
        gk: 20,
        ovr: 0,
      };
      break;
    case 'MF':
      a = {
        pac: r(wide ? 82 : 74, 5),
        sho: r(team.att - (slot.d > 0.5 ? 4 : 10)),
        pas: r(team.mid + 2, 3),
        dri: r(team.mid + (slot.d > 0.5 ? 2 : -2)),
        def: r(team.def - (slot.d < 0.4 ? 2 : 14)),
        phy: r(74, 6),
        gk: 20,
        ovr: 0,
      };
      break;
    default:
      a = {
        pac: r(team.att + (wide ? 3 : -1), 4),
        sho: r(team.att + (wide ? -2 : 3), 3),
        pas: r(team.mid - 5),
        dri: r(team.att + (wide ? 2 : -1)),
        def: r(40, 6),
        phy: r(wide ? 68 : 80, 6),
        gk: 20,
        ovr: 0,
      };
  }
  a.ovr = computeOvr(slot.role, a);
  return a;
}

export function computeOvr(role: Role, a: PlayerAttrs): number {
  let v: number;
  if (role === 'GK') v = a.gk * 0.9 + a.phy * 0.05 + a.pas * 0.05;
  else if (role === 'DF') v = a.def * 0.45 + a.phy * 0.2 + a.pac * 0.15 + a.pas * 0.1 + a.dri * 0.1;
  else if (role === 'MF') v = a.pas * 0.35 + a.dri * 0.25 + a.def * 0.1 + a.sho * 0.12 + a.pac * 0.1 + a.phy * 0.08;
  else v = a.sho * 0.38 + a.pac * 0.22 + a.dri * 0.25 + a.phy * 0.1 + a.pas * 0.05;
  return Math.round(v);
}

// --------- Plantillas reales (nombres cambiados) ---------
type Profile = 'GK' | 'CB' | 'FB' | 'WB' | 'DM' | 'CM' | 'AM' | 'WM' | 'W' | 'ST';
const PROFILE_BY_POS: Record<string, Profile> = {
  POR: 'GK', DFC: 'CB', LD: 'FB', LI: 'FB', CAD: 'WB', CAI: 'WB', MCD: 'DM', MC: 'CM', MP: 'AM', MD: 'WM', MI: 'WM', ED: 'W', EI: 'W', DC: 'ST',
};
// Desviación de cada atributo respecto a la media del jugador, según su puesto
const OFFSETS: Record<Profile, Omit<PlayerAttrs, 'ovr'>> = {
  GK: { pac: -32, sho: -45, pas: -22, dri: -30, def: -45, phy: -12, gk: 1 },
  CB: { pac: -9, sho: -32, pas: -14, dri: -16, def: 3, phy: 1, gk: 0 },
  FB: { pac: 1, sho: -24, pas: -7, dri: -6, def: -3, phy: -9, gk: 0 },
  WB: { pac: 3, sho: -18, pas: -4, dri: -3, def: -7, phy: -10, gk: 0 },
  DM: { pac: -12, sho: -14, pas: 1, dri: -3, def: -2, phy: -2, gk: 0 },
  CM: { pac: -8, sho: -6, pas: 2, dri: 1, def: -16, phy: -8, gk: 0 },
  AM: { pac: -4, sho: -2, pas: 2, dri: 3, def: -40, phy: -18, gk: 0 },
  WM: { pac: 3, sho: -5, pas: -2, dri: 2, def: -40, phy: -16, gk: 0 },
  W: { pac: 3, sho: -3, pas: -6, dri: 2, def: -50, phy: -18, gk: 0 },
  ST: { pac: -2, sho: 3, pas: -14, dri: -3, def: -52, phy: -8, gk: 0 },
};
const TRAIT: Record<string, [keyof PlayerAttrs, number]> = { r: ['pac', 5], t: ['sho', 5], p: ['pas', 5], g: ['dri', 4], d: ['def', 5], f: ['phy', 6] };
// Peso de cada atributo en la media según el puesto (como en los juegos de fútbol: a un extremo
// no se le valora por defender ni a un central por regatear)
type W = Partial<Record<keyof PlayerAttrs, number>>;
const WEIGHTS: Record<Profile, W> = {
  GK: { gk: 0.9, phy: 0.05, pas: 0.05 },
  CB: { def: 0.5, phy: 0.2, pac: 0.12, pas: 0.1, dri: 0.08 },
  FB: { def: 0.3, pac: 0.25, pas: 0.2, dri: 0.15, phy: 0.1 },
  WB: { def: 0.25, pac: 0.25, pas: 0.2, dri: 0.2, phy: 0.1 },
  DM: { def: 0.3, pas: 0.35, phy: 0.15, dri: 0.1, pac: 0.05, sho: 0.05 },
  CM: { pas: 0.4, dri: 0.25, sho: 0.12, def: 0.1, phy: 0.08, pac: 0.05 },
  AM: { pas: 0.3, dri: 0.3, sho: 0.25, pac: 0.1, phy: 0.05 },
  WM: { pac: 0.25, dri: 0.35, sho: 0.2, pas: 0.15, phy: 0.05 },
  W: { pac: 0.25, dri: 0.35, sho: 0.2, pas: 0.15, phy: 0.05 },
  ST: { sho: 0.45, pac: 0.2, dri: 0.15, phy: 0.15, pas: 0.05 },
};
const weighted = (w: W, a: PlayerAttrs) => Object.entries(w).reduce((s, [k, v]) => s + a[k as keyof PlayerAttrs] * (v as number), 0);

export function realAttrs(slot: Slot, ovr: number, traits: string): PlayerAttrs {
  const prof = PROFILE_BY_POS[slot.pos] ?? (slot.role === 'GK' ? 'GK' : slot.role === 'DF' ? 'CB' : slot.role === 'MF' ? 'CM' : 'ST');
  const off = OFFSETS[prof];
  const w = WEIGHTS[prof];
  const a: PlayerAttrs = { pac: 0, sho: 0, pas: 0, dri: 0, def: 0, phy: 0, gk: 20, ovr };
  for (const k of ['pac', 'sho', 'pas', 'dri', 'def', 'phy'] as const) a[k] = ovr + off[k];
  if (prof === 'GK') a.gk = ovr + off.gk;
  for (const ch of traits) {
    const t = TRAIT[ch];
    if (t) a[t[0]] += t[1];
  }
  for (const k of ['pac', 'sho', 'pas', 'dri', 'def', 'phy', 'gk'] as const) a[k] = clamp(Math.round(a[k]), 25, 99);
  // Ajusta solo los atributos que cuentan para su puesto hasta que su media ponderada sea la indicada
  const keys = Object.keys(w) as (keyof PlayerAttrs)[];
  for (let it = 0; it < 8; it++) {
    const diff = Math.round(ovr - weighted(w, a));
    if (diff === 0) break;
    for (const k of keys) a[k] = clamp(a[k] + diff, 25, 99);
  }
  a.ovr = ovr;
  return a;
}

const SUB_SLOTS: Slot[] = [
  { pos: 'POR', role: 'GK', d: 0.03, l: 0, num: 13 },
  { pos: 'DFC', role: 'DF', d: 0.2, l: 0.2, num: 15 },
  { pos: 'MC', role: 'MF', d: 0.45, l: 0.1, num: 16 },
  { pos: 'ED', role: 'FW', d: 0.66, l: 0.7, num: 17 },
  { pos: 'DC', role: 'FW', d: 0.72, l: 0, num: 19 },
];

function realRoster(team: TeamDef, slots: Slot[], data: string): { starters: RosterPlayer[]; subs: RosterPlayer[] } {
  const lines = data.trim().split('\n').map((l) => l.trim()).filter(Boolean);
  const mk = (line: string, slot: Slot): RosterPlayer => {
    const [num, first, last, ovr, traits = ''] = line.split('|');
    return {
      name: first ? `${first} ${last}` : last,
      short: last,
      num: Number(num),
      pos: slot.pos,
      role: slot.role,
      attrs: realAttrs(slot, Number(ovr), traits),
    };
  };
  if (lines.length !== slots.length + SUB_SLOTS.length) throw new Error(`Plantilla de ${team.id}: ${lines.length} jugadores`);
  return {
    starters: slots.map((s, i) => mk(lines[i], s)),
    subs: SUB_SLOTS.map((s, i) => mk(lines[slots.length + i], s)),
  };
}

const rosterCache = new Map<string, TeamRoster>();

export function getRoster(teamId: string): TeamRoster {
  const cached = rosterCache.get(teamId);
  if (cached) return cached;
  const team = getTeam(teamId);
  const rng = new Rng(hashString('fe27-' + team.id));
  const slots = FORMATIONS[team.formation] ?? FORMATIONS['4-3-3'];
  const real = REAL_ROSTERS[team.id];
  if (real) {
    const roster = { team, ...realRoster(team, slots, real), slots };
    rosterCache.set(teamId, roster);
    return roster;
  }
  const used = new Set<string>();
  const locales = Object.keys(NAME_POOLS);
  const pickLocale = () => (team.national || rng.chance(0.55) ? team.locale : rng.pick(locales));
  const starters: RosterPlayer[] = slots.map((slot) => {
    const n = makeName(rng, pickLocale(), used);
    return { ...n, num: slot.num, pos: slot.pos, role: slot.role, attrs: genAttrs(rng, team, slot) };
  });
  const subSlots: Slot[] = [
    { pos: 'POR', role: 'GK', d: 0.03, l: 0, num: 13 },
    { pos: 'DFC', role: 'DF', d: 0.2, l: 0.2, num: 15 },
    { pos: 'MC', role: 'MF', d: 0.45, l: 0.1, num: 16 },
    { pos: 'ED', role: 'FW', d: 0.66, l: 0.7, num: 17 },
    { pos: 'DC', role: 'FW', d: 0.72, l: 0, num: 19 },
  ];
  const subs = subSlots.map((slot) => {
    const n = makeName(rng, pickLocale(), used);
    const attrs = genAttrs(rng, { ...team, att: team.att - 3, mid: team.mid - 3, def: team.def - 3, gk: team.gk - 4 }, slot);
    return { ...n, num: slot.num, pos: slot.pos, role: slot.role, attrs };
  });
  const roster = { team, starters, subs, slots };
  rosterCache.set(teamId, roster);
  return roster;
}

// Formación y valoraciones de cada equipo calculadas a partir de su plantilla real
for (const t of TEAMS) {
  if (!REAL_ROSTERS[t.id]) continue;
  if (REAL_FORMATIONS[t.id]) t.formation = REAL_FORMATIONS[t.id];
  const r = getRoster(t.id);
  const avg = (ps: RosterPlayer[]) => Math.round(ps.reduce((s, p) => s + p.attrs.ovr, 0) / Math.max(1, ps.length));
  const att = r.starters.filter((p, i) => p.role === 'FW' || (p.role === 'MF' && r.slots[i].d >= 0.55));
  const mid = r.starters.filter((p, i) => p.role === 'MF' && r.slots[i].d < 0.55);
  t.gk = r.starters[0].attrs.ovr;
  t.def = avg(r.starters.filter((p) => p.role === 'DF'));
  t.mid = mid.length ? avg(mid) : avg(att);
  t.att = avg(att);
  t.ovr = avg(r.starters);
}

// --------- Equipaciones ---------
function hexToRgb(h: string): [number, number, number] {
  const v = parseInt(h.replace('#', ''), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
export function colorDistance(a: string, b: string): number {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const rm = (r1 + r2) / 2;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
}
function kitDistance(a: Kit, b: Kit): number {
  // Combina camiseta (peso alto) y color secundario
  return Math.min(colorDistance(a.shirt, b.shirt), (colorDistance(a.shirt, b.shirt) + colorDistance(a.shirt2, b.shirt2)) / 2) * 0.75 +
    colorDistance(a.shorts, b.shorts) * 0.25;
}

const ALT_GK = ['#36c26a', '#f2e33a', '#f28c28', '#5d2e8c', '#111111', '#2a9d8f', '#ff4fa3'];

export interface MatchKits {
  home: Kit;
  away: Kit;
  homeGk: Kit;
  awayGk: Kit;
  homeChoice: 'home' | 'away';
  awayChoice: 'home' | 'away';
}

export function resolveKits(homeId: string, homePref: 'home' | 'away', awayId: string, awayPref: 'home' | 'away'): MatchKits {
  const ht = getTeam(homeId);
  const at = getTeam(awayId);
  let hc = homePref;
  let ac = awayPref;
  const tries: ['home' | 'away', 'home' | 'away'][] = [
    [hc, ac],
    [hc, ac === 'home' ? 'away' : 'home'],
    [hc === 'home' ? 'away' : 'home', ac],
    [hc === 'home' ? 'away' : 'home', ac === 'home' ? 'away' : 'home'],
  ];
  let best = tries[0];
  let bestD = -1;
  for (const t of tries) {
    const d = kitDistance(ht[t[0]], at[t[1]]);
    if (d > 260) {
      best = t;
      bestD = d;
      break;
    }
    if (d > bestD) {
      best = t;
      bestD = d;
    }
  }
  [hc, ac] = best;
  const home = ht[hc];
  const away = at[ac];
  const pickGk = (gk: Kit, avoid: Kit[]): Kit => {
    const ok = (c: string) => avoid.every((k) => colorDistance(c, k.shirt) > 200 && colorDistance(c, k.shirt2) > 120);
    if (ok(gk.shirt)) return gk;
    for (const c of ALT_GK) if (ok(c)) return { ...gk, shirt: c, shirt2: c, shorts: c, socks: c, number: c === '#111111' ? '#ffffff' : '#111111' };
    return gk;
  };
  const homeGk = pickGk(ht.gkKit, [home, away]);
  const awayGk = pickGk(at.gkKit, [home, away, homeGk]);
  return { home, away, homeGk, awayGk, homeChoice: hc, awayChoice: ac };
}

export { TEAMS };
