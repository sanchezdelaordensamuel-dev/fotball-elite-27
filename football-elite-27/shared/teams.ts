// Datos de equipos. Escudos originales (generados); las plantillas están en realRosters.ts
// (jugadores reales con el apellido cambiado). Las valoraciones de aquí se recalculan a partir de ellas.
export type Pattern = 'solid' | 'stripes' | 'hoops' | 'center' | 'sleeves' | 'sash' | 'halves';
export interface Kit {
  shirt: string;
  shirt2: string; // color secundario del patrón
  pattern: Pattern;
  shorts: string;
  socks: string;
  number: string; // color del dorsal
}
export interface CrestDef {
  shape: 'shield' | 'round' | 'diamond' | 'classic' | 'badge';
  c1: string;
  c2: string;
  c3: string;
  initials: string;
  stars: number;
}
export interface TeamDef {
  id: string;
  name: string;
  short: string;
  national: boolean;
  locale: string; // pool de nombres
  ovr: number;
  att: number;
  mid: number;
  def: number;
  gk: number;
  formation: string;
  home: Kit;
  away: Kit;
  gkKit: Kit;
  crest: CrestDef;
}

const k = (shirt: string, shirt2: string, pattern: Pattern, shorts: string, socks: string, number = '#ffffff'): Kit => ({
  shirt,
  shirt2,
  pattern,
  shorts,
  socks,
  number,
});
const gkk = (c: string, n = '#111111'): Kit => k(c, c, 'solid', c, c, n);
const crest = (shape: CrestDef['shape'], c1: string, c2: string, c3: string, initials: string, stars = 0): CrestDef => ({
  shape,
  c1,
  c2,
  c3,
  initials,
  stars,
});

export const TEAMS: TeamDef[] = [
  // ---------------- CLUBES ----------------
  {
    id: 'rma', name: 'REAL MADRID', short: 'RMA', national: false, locale: 'es', ovr: 87, att: 89, mid: 86, def: 84, gk: 88, formation: '4-3-3',
    home: k('#f7f7f4', '#d9b75c', 'solid', '#f7f7f4', '#f7f7f4', '#1b2a4a'), away: k('#1b2a4a', '#d9b75c', 'solid', '#1b2a4a', '#1b2a4a', '#d9b75c'),
    gkKit: gkk('#5d2e8c', '#ffffff'), crest: crest('round', '#f7f7f4', '#d9b75c', '#3a2b7a', 'RM', 0),
  },
  {
    id: 'fcb', name: 'FC BARCELONA', short: 'BAR', national: false, locale: 'es', ovr: 86, att: 88, mid: 87, def: 82, gk: 85, formation: '4-3-3',
    home: k('#a50044', '#004d98', 'stripes', '#004d98', '#a50044', '#f2c94c'), away: k('#f0c84c', '#a50044', 'solid', '#f0c84c', '#f0c84c', '#7a0030'),
    gkKit: gkk('#25b36b'), crest: crest('classic', '#a50044', '#004d98', '#f2c94c', 'FCB'),
  },
  {
    id: 'atm', name: 'ATLÉTICO DE MADRID', short: 'ATM', national: false, locale: 'es', ovr: 83, att: 82, mid: 82, def: 83, gk: 86, formation: '4-4-2',
    home: k('#cb3524', '#ffffff', 'stripes', '#1c2c5b', '#cb3524'), away: k('#1c2c5b', '#cb3524', 'solid', '#1c2c5b', '#1c2c5b'),
    gkKit: gkk('#f2e33a'), crest: crest('shield', '#1c2c5b', '#cb3524', '#ffffff', 'ATM'),
  },
  {
    id: 'mci', name: 'MANCHESTER CITY', short: 'MCI', national: false, locale: 'en', ovr: 87, att: 87, mid: 89, def: 85, gk: 87, formation: '4-3-3',
    home: k('#6cabdd', '#ffffff', 'solid', '#ffffff', '#6cabdd', '#1c2c5b'), away: k('#1c2c5b', '#6cabdd', 'solid', '#1c2c5b', '#1c2c5b'),
    gkKit: gkk('#f28c28'), crest: crest('round', '#6cabdd', '#1c2c5b', '#f2c94c', 'MC'),
  },
  {
    id: 'mun', name: 'MANCHESTER UNITED', short: 'MUN', national: false, locale: 'en', ovr: 81, att: 81, mid: 80, def: 80, gk: 82, formation: '4-2-3-1',
    home: k('#da291c', '#000000', 'solid', '#ffffff', '#111111'), away: k('#f4f4f4', '#da291c', 'solid', '#f4f4f4', '#f4f4f4', '#da291c'),
    gkKit: gkk('#2a9d8f'), crest: crest('shield', '#da291c', '#f2c94c', '#111111', 'MU'),
  },
  {
    id: 'liv', name: 'LIVERPOOL', short: 'LIV', national: false, locale: 'en', ovr: 86, att: 87, mid: 84, def: 85, gk: 89, formation: '4-3-3',
    home: k('#c8102e', '#c8102e', 'solid', '#c8102e', '#c8102e'), away: k('#f1ece0', '#00a398', 'solid', '#f1ece0', '#f1ece0', '#00a398'),
    gkKit: gkk('#e3e33a'), crest: crest('classic', '#c8102e', '#f6eb61', '#00a398', 'LFC'),
  },
  {
    id: 'ars', name: 'ARSENAL', short: 'ARS', national: false, locale: 'en', ovr: 85, att: 84, mid: 85, def: 86, gk: 84, formation: '4-3-3',
    home: k('#ef0107', '#ffffff', 'sleeves', '#ffffff', '#ef0107'), away: k('#f6d52c', '#063672', 'solid', '#063672', '#f6d52c', '#063672'),
    gkKit: gkk('#3fa34d'), crest: crest('badge', '#ef0107', '#063672', '#f2c94c', 'AFC'),
  },
  {
    id: 'che', name: 'CHELSEA', short: 'CHE', national: false, locale: 'en', ovr: 82, att: 82, mid: 82, def: 80, gk: 81, formation: '4-2-3-1',
    home: k('#034694', '#034694', 'solid', '#034694', '#ffffff'), away: k('#f2f2f2', '#034694', 'solid', '#f2f2f2', '#f2f2f2', '#034694'),
    gkKit: gkk('#f28c28'), crest: crest('round', '#034694', '#dba111', '#ffffff', 'CFC'),
  },
  {
    id: 'tot', name: 'TOTTENHAM', short: 'TOT', national: false, locale: 'en', ovr: 80, att: 81, mid: 79, def: 78, gk: 80, formation: '4-2-3-1',
    home: k('#f8f8f8', '#132257', 'solid', '#132257', '#f8f8f8', '#132257'), away: k('#132257', '#f8f8f8', 'solid', '#132257', '#132257'),
    gkKit: gkk('#29b34a'), crest: crest('shield', '#132257', '#f8f8f8', '#9bb3e0', 'THF'),
  },
  {
    id: 'bay', name: 'BAYERN MÚNICH', short: 'BAY', national: false, locale: 'de', ovr: 86, att: 88, mid: 85, def: 83, gk: 85, formation: '4-2-3-1',
    home: k('#dc052d', '#ffffff', 'solid', '#dc052d', '#dc052d'), away: k('#1a1a1a', '#dc052d', 'solid', '#1a1a1a', '#1a1a1a'),
    gkKit: gkk('#36c26a'), crest: crest('round', '#dc052d', '#0066b2', '#ffffff', 'BM', 0),
  },
  {
    id: 'bvb', name: 'BORUSSIA DORTMUND', short: 'BVB', national: false, locale: 'de', ovr: 81, att: 82, mid: 80, def: 79, gk: 81, formation: '4-2-3-1',
    home: k('#fde100', '#111111', 'solid', '#111111', '#fde100', '#111111'), away: k('#111111', '#fde100', 'solid', '#111111', '#111111', '#fde100'),
    gkKit: gkk('#3b82f6'), crest: crest('round', '#fde100', '#111111', '#fde100', 'BVB'),
  },
  {
    id: 'b04', name: 'BAYER LEVERKUSEN', short: 'B04', national: false, locale: 'de', ovr: 82, att: 82, mid: 83, def: 80, gk: 80, formation: '3-4-3',
    home: k('#111111', '#e32221', 'halves', '#111111', '#e32221'), away: k('#e32221', '#111111', 'solid', '#e32221', '#e32221'),
    gkKit: gkk('#25b36b'), crest: crest('diamond', '#e32221', '#111111', '#ffffff', 'B04'),
  },
  {
    id: 'psg', name: 'PSG', short: 'PSG', national: false, locale: 'fr', ovr: 85, att: 86, mid: 84, def: 83, gk: 86, formation: '4-3-3',
    home: k('#004170', '#da291c', 'center', '#004170', '#004170'), away: k('#f4f4f4', '#004170', 'solid', '#f4f4f4', '#f4f4f4', '#004170'),
    gkKit: gkk('#f2e33a'), crest: crest('round', '#004170', '#da291c', '#ffffff', 'PSG'),
  },
  {
    id: 'int', name: 'INTER', short: 'INT', national: false, locale: 'it', ovr: 84, att: 83, mid: 84, def: 85, gk: 84, formation: '3-5-2',
    home: k('#0068a8', '#111111', 'stripes', '#111111', '#111111'), away: k('#f4f4f4', '#0068a8', 'solid', '#f4f4f4', '#f4f4f4', '#0068a8'),
    gkKit: gkk('#f28c28'), crest: crest('round', '#111111', '#0068a8', '#f2c94c', 'IM'),
  },
  {
    id: 'acm', name: 'AC MILAN', short: 'MIL', national: false, locale: 'it', ovr: 82, att: 82, mid: 81, def: 81, gk: 83, formation: '4-2-3-1',
    home: k('#fb090b', '#111111', 'stripes', '#ffffff', '#111111'), away: k('#f4f4f4', '#fb090b', 'solid', '#f4f4f4', '#f4f4f4', '#fb090b'),
    gkKit: gkk('#2a9d8f'), crest: crest('classic', '#fb090b', '#111111', '#ffffff', 'ACM'),
  },
  {
    id: 'juv', name: 'JUVENTUS', short: 'JUV', national: false, locale: 'it', ovr: 81, att: 79, mid: 80, def: 83, gk: 83, formation: '3-5-2',
    home: k('#f4f4f4', '#111111', 'stripes', '#111111', '#f4f4f4', '#c9a227'), away: k('#f5a3c7', '#111111', 'solid', '#111111', '#f5a3c7', '#111111'),
    gkKit: gkk('#36c26a'), crest: crest('badge', '#111111', '#f4f4f4', '#c9a227', 'JV'),
  },
  {
    id: 'ata', name: 'ATALANTA', short: 'ATA', national: false, locale: 'it', ovr: 80, att: 80, mid: 80, def: 78, gk: 78, formation: '3-4-3',
    home: k('#1e71b8', '#111111', 'stripes', '#111111', '#111111'), away: k('#f4f4f4', '#1e71b8', 'solid', '#f4f4f4', '#f4f4f4', '#1e71b8'),
    gkKit: gkk('#e3e33a'), crest: crest('round', '#1e71b8', '#111111', '#ffffff', 'ATA'),
  },
  {
    id: 'ben', name: 'BENFICA', short: 'BEN', national: false, locale: 'pt', ovr: 78, att: 78, mid: 78, def: 77, gk: 78, formation: '4-4-2',
    home: k('#e30613', '#ffffff', 'solid', '#ffffff', '#e30613'), away: k('#111111', '#e30613', 'solid', '#111111', '#111111'),
    gkKit: gkk('#36c26a'), crest: crest('round', '#e30613', '#ffffff', '#f2c94c', 'SLB'),
  },
  {
    id: 'por', name: 'PORTO', short: 'POR', national: false, locale: 'pt', ovr: 78, att: 77, mid: 78, def: 78, gk: 78, formation: '4-4-2',
    home: k('#00428c', '#ffffff', 'stripes', '#00428c', '#00428c'), away: k('#f37021', '#00428c', 'solid', '#00428c', '#f37021', '#00428c'),
    gkKit: gkk('#e3e33a'), crest: crest('shield', '#00428c', '#ffffff', '#f2c94c', 'FCP'),
  },
  {
    id: 'nap', name: 'NAPOLI', short: 'NAP', national: false, locale: 'it', ovr: 82, att: 82, mid: 81, def: 82, gk: 81, formation: '4-3-3',
    home: k('#12a0d7', '#ffffff', 'solid', '#ffffff', '#12a0d7'), away: k('#f4f4f4', '#12a0d7', 'solid', '#f4f4f4', '#f4f4f4', '#12a0d7'),
    gkKit: gkk('#f28c28'), crest: crest('round', '#12a0d7', '#ffffff', '#0a4f8a', 'N'),
  },
  // ---------------- SELECCIONES ----------------
  {
    id: 'esp', name: 'ESPAÑA', short: 'ESP', national: true, locale: 'es', ovr: 86, att: 85, mid: 88, def: 84, gk: 84, formation: '4-3-3',
    home: k('#c60b1e', '#ffc400', 'solid', '#1f2a44', '#c60b1e', '#ffc400'), away: k('#f3efe2', '#c60b1e', 'solid', '#f3efe2', '#f3efe2', '#c60b1e'),
    gkKit: gkk('#2a9d8f'), crest: crest('shield', '#c60b1e', '#ffc400', '#1f2a44', 'ESP', 1),
  },
  {
    id: 'arg', name: 'ARGENTINA', short: 'ARG', national: true, locale: 'ar', ovr: 85, att: 87, mid: 84, def: 83, gk: 86, formation: '4-4-2',
    home: k('#75aadb', '#ffffff', 'stripes', '#111111', '#f4f4f4', '#111111'), away: k('#2b2d5c', '#75aadb', 'solid', '#2b2d5c', '#2b2d5c'),
    gkKit: gkk('#36c26a'), crest: crest('classic', '#75aadb', '#ffffff', '#f2c94c', 'AFA', 3),
  },
  {
    id: 'fra', name: 'FRANCIA', short: 'FRA', national: true, locale: 'fr', ovr: 87, att: 88, mid: 86, def: 85, gk: 86, formation: '4-2-3-1',
    home: k('#21304f', '#21304f', 'solid', '#ffffff', '#d72638'), away: k('#f4f4f4', '#21304f', 'solid', '#f4f4f4', '#f4f4f4', '#21304f'),
    gkKit: gkk('#f2e33a'), crest: crest('round', '#21304f', '#ffffff', '#d72638', 'FFF', 2),
  },
  {
    id: 'eng', name: 'INGLATERRA', short: 'ENG', national: true, locale: 'en', ovr: 85, att: 86, mid: 85, def: 83, gk: 82, formation: '4-2-3-1',
    home: k('#f6f6f6', '#1d2b4f', 'solid', '#1d2b4f', '#f6f6f6', '#1d2b4f'), away: k('#c8102e', '#1d2b4f', 'solid', '#c8102e', '#c8102e'),
    gkKit: gkk('#36c26a'), crest: crest('shield', '#f6f6f6', '#1d2b4f', '#c8102e', 'ENG', 1),
  },
  {
    id: 'bra', name: 'BRASIL', short: 'BRA', national: true, locale: 'br', ovr: 84, att: 87, mid: 82, def: 82, gk: 86, formation: '4-2-3-1',
    home: k('#f9dd16', '#009b3a', 'solid', '#1e3f8a', '#f4f4f4', '#009b3a'), away: k('#1e3f8a', '#f9dd16', 'solid', '#f4f4f4', '#1e3f8a', '#f9dd16'),
    gkKit: gkk('#111111', '#f9dd16'), crest: crest('shield', '#1e3f8a', '#f9dd16', '#009b3a', 'CBF', 5),
  },
  {
    id: 'prt', name: 'PORTUGAL', short: 'PRT', national: true, locale: 'pt', ovr: 84, att: 85, mid: 85, def: 82, gk: 82, formation: '4-3-3',
    home: k('#a50021', '#00664f', 'solid', '#00664f', '#a50021', '#f2c94c'), away: k('#f3efe2', '#00664f', 'solid', '#f3efe2', '#f3efe2', '#00664f'),
    gkKit: gkk('#f2e33a'), crest: crest('shield', '#a50021', '#00664f', '#f2c94c', 'FPF'),
  },
  {
    id: 'ger', name: 'ALEMANIA', short: 'GER', national: true, locale: 'de', ovr: 84, att: 83, mid: 85, def: 83, gk: 85, formation: '4-2-3-1',
    home: k('#f6f6f6', '#111111', 'solid', '#111111', '#f6f6f6', '#111111'), away: k('#1c1c1c', '#c8102e', 'solid', '#1c1c1c', '#1c1c1c', '#f2c94c'),
    gkKit: gkk('#36c26a'), crest: crest('round', '#f6f6f6', '#111111', '#c8102e', 'DFB', 4),
  },
  {
    id: 'ned', name: 'PAÍSES BAJOS', short: 'NED', national: true, locale: 'nl', ovr: 83, att: 81, mid: 83, def: 85, gk: 80, formation: '4-3-3',
    home: k('#ff6c00', '#ff6c00', 'solid', '#ff6c00', '#ff6c00', '#111111'), away: k('#1d2b4f', '#ff6c00', 'solid', '#1d2b4f', '#1d2b4f', '#ff6c00'),
    gkKit: gkk('#36c26a'), crest: crest('diamond', '#ff6c00', '#1d2b4f', '#ffffff', 'KNVB'),
  },
  {
    id: 'mar', name: 'MARRUECOS', short: 'MAR', national: true, locale: 'ma', ovr: 80, att: 79, mid: 80, def: 82, gk: 82, formation: '4-3-3',
    home: k('#c1272d', '#006233', 'solid', '#006233', '#c1272d'), away: k('#f4f4f4', '#c1272d', 'solid', '#f4f4f4', '#f4f4f4', '#c1272d'),
    gkKit: gkk('#f2e33a'), crest: crest('round', '#c1272d', '#006233', '#f2c94c', 'FRMF'),
  },
  {
    id: 'bel', name: 'BÉLGICA', short: 'BEL', national: true, locale: 'be', ovr: 80, att: 82, mid: 80, def: 77, gk: 80, formation: '4-2-3-1',
    home: k('#ed2939', '#111111', 'solid', '#ed2939', '#ed2939', '#fae042'), away: k('#e8eef2', '#ed2939', 'solid', '#e8eef2', '#e8eef2', '#ed2939'),
    gkKit: gkk('#36c26a'), crest: crest('shield', '#ed2939', '#111111', '#fae042', 'RBFA'),
  },
];

// ---------------- Nombres ficticios ----------------
export const NAME_POOLS: Record<string, { first: string[]; last: string[] }> = {
  es: {
    first: ['Álex', 'Bruno', 'Carlos', 'Dani', 'Enrique', 'Fermín', 'Gonzalo', 'Héctor', 'Íñigo', 'Javi', 'Lucas', 'Mario', 'Nacho', 'Óscar', 'Pablo', 'Rubén', 'Samuel', 'Tomás', 'Unai', 'Víctor', 'Adrián', 'Marcos'],
    last: ['Arenas', 'Bermejo', 'Castaño', 'Dueñas', 'Echeverri', 'Fuentes', 'Galindo', 'Herrera', 'Ibarra', 'Lozano', 'Montoya', 'Nieto Ruiz', 'Olmedo', 'Peralta', 'Quintero', 'Robledo', 'Salcedo', 'Toribio', 'Urrutia', 'Velasco Mora', 'Zamora', 'Ledesma', 'Cuadrado Gil', 'Barrios'],
  },
  en: {
    first: ['Jack', 'Oliver', 'Harry', 'George', 'Charlie', 'Tom', 'Callum', 'Ethan', 'Mason', 'Reece', 'Liam', 'Ryan', 'Ben', 'Sam', 'Lewis', 'Owen', 'Dylan', 'Kieran', 'Aaron', 'Jordan'],
    last: ['Ashford', 'Bramley', 'Carver', 'Dunmore', 'Ellison', 'Fairley', 'Gatling', 'Holloway', 'Ingram', 'Jessop', 'Kingsley', 'Langford', 'Merriman', 'Norcott', 'Oakley', 'Pennock', 'Radley', 'Stanton', 'Thornbury', 'Whitlock', 'Yardley', 'Bexley'],
  },
  de: {
    first: ['Lukas', 'Jonas', 'Felix', 'Leon', 'Niklas', 'Tim', 'Moritz', 'Jan', 'Paul', 'Florian', 'Max', 'Julian', 'Tobias', 'Fabian', 'Kai', 'Elias', 'Malte', 'Noah'],
    last: ['Albrecht', 'Brandt', 'Dietrich', 'Engel', 'Falkner', 'Gerlach', 'Hartwig', 'Jansen', 'Kessler', 'Lindner', 'Marquardt', 'Nowak', 'Oswald', 'Pfeiffer', 'Reinhardt', 'Seidel', 'Thalmann', 'Vogt', 'Winkler', 'Ziegler'],
  },
  it: {
    first: ['Alessandro', 'Davide', 'Federico', 'Gianluca', 'Lorenzo', 'Matteo', 'Nicolò', 'Riccardo', 'Simone', 'Tommaso', 'Andrea', 'Fabio', 'Luca', 'Marco', 'Stefano', 'Pietro', 'Giacomo', 'Emanuele'],
    last: ['Albani', 'Bellucci', 'Caruso', 'D\'Amico', 'Esposti', 'Ferrandi', 'Galletti', 'Lombardi', 'Marchetti', 'Negri', 'Orsini', 'Pellegrino', 'Rinaldi', 'Sartori', 'Testa', 'Vitale', 'Zanetto', 'Bonfanti', 'Colombo', 'Moretti'],
  },
  fr: {
    first: ['Antoine', 'Baptiste', 'Clément', 'Damien', 'Étienne', 'Florian', 'Hugo', 'Julien', 'Kévin', 'Louis', 'Mathis', 'Nathan', 'Quentin', 'Rayan', 'Théo', 'Yanis', 'Moussa', 'Ibrahim'],
    last: ['Arnaud', 'Bertrand', 'Chevalier', 'Delorme', 'Fabre', 'Garnier', 'Hébert', 'Joubert', 'Lacroix', 'Marchal', 'Noël', 'Perrin', 'Renaud', 'Sauvage', 'Tessier', 'Vidal', 'Diallo Mercier', 'Koné Lebrun', 'Bonnet', 'Fournier'],
  },
  pt: {
    first: ['João', 'Rui', 'Tiago', 'Diogo', 'Gonçalo', 'André', 'Bruno', 'Nuno', 'Pedro', 'Rafael', 'Vítor', 'Hugo', 'Fábio', 'Miguel', 'Ricardo', 'Dueñas'],
    last: ['Antunes', 'Barbosa', 'Cardoso', 'Domingues', 'Esteves', 'Figueira', 'Gaspar', 'Lacerda', 'Machado', 'Nunes Prata', 'Pinheiro', 'Quintela Lopes', 'Rebelo', 'Simões', 'Teixeira', 'Valente', 'Moura', 'Correia'],
  },
  nl: {
    first: ['Daan', 'Sem', 'Bram', 'Lars', 'Thijs', 'Jesse', 'Ruben', 'Stijn', 'Joost', 'Wout', 'Milan', 'Niels', 'Teun', 'Koen', 'Floris', 'Jurriën'],
    last: ['Bakker', 'de Graaf', 'Dekker', 'Hendriks', 'Jansma', 'Koster', 'van Leeuwen', 'Meijer', 'Mulder', 'Postma', 'van Rijn', 'Smit', 'Verbeek', 'Visser', 'de Wit', 'Zwart'],
  },
  ma: {
    first: ['Youssef', 'Hamza', 'Anas', 'Ayoub', 'Mehdi', 'Ilias', 'Soufiane', 'Zakaria', 'Omar', 'Adam', 'Bilal', 'Karim', 'Nabil', 'Rachid', 'Walid', 'Tarik'],
    last: ['Alaoui', 'Bennani', 'Chraibi', 'El Fassi', 'Idrissi', 'Kettani', 'Lahlou', 'Mansouri', 'Naciri', 'Ouazzani', 'Rami', 'Sebti', 'Tazi', 'Bouziane', 'El Amrani', 'Berrada'],
  },
  be: {
    first: ['Arthur', 'Lucas', 'Jules', 'Louis', 'Mathis', 'Victor', 'Wout', 'Thibault', 'Senne', 'Jarne', 'Brecht', 'Nordin', 'Cédric', 'Maxime', 'Robin', 'Siebe'],
    last: ['Claes', 'Peeters', 'Maes', 'Jacobs', 'Willems', 'Wouters', 'Goossens', 'Dubois', 'Lambert', 'Martens', 'Michiels', 'Vermeulen', 'Pauwels', 'Desmet', 'Leclercq', 'Hermans'],
  },
  br: {
    first: ['Gabriel', 'Matheus', 'Thiago', 'Rafael', 'Lucas', 'Felipe', 'Guilherme', 'Caio', 'Douglas', 'Everton', 'Igor', 'Murilo', 'Renan', 'Vinícius', 'Wesley', 'Danilo'],
    last: ['Araújo', 'Bastos', 'Carvalho', 'Damasceno', 'Fagundes', 'Guimarães', 'Lemos', 'Macedo', 'Nogueira', 'Pacheco', 'Queiroz', 'Rangel', 'Siqueira', 'Toledo', 'Vasconcelos', 'Brandão'],
  },
  ar: {
    first: ['Facundo', 'Nahuel', 'Gonzalo', 'Matías', 'Lautaro', 'Franco', 'Joaquín', 'Ezequiel', 'Thiago', 'Agustín', 'Valentín', 'Santiago', 'Mauro', 'Leandro', 'Emiliano', 'Tomás'],
    last: ['Acosta', 'Benítez', 'Cabral', 'Domínguez', 'Escobar', 'Ferreyra', 'Godoy', 'Ibáñez', 'Juárez', 'Luna', 'Maidana', 'Ojeda', 'Peralta Villar', 'Quiroga', 'Sosa', 'Vera'],
  },
};
