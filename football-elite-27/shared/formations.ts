// Formaciones. d = profundidad (0 = línea de gol propia, 1 = línea de gol rival).
// l = lateral (-1..1). l > 0 = banda derecha del equipo (z+ cuando ataca hacia x+).
export type Role = 'GK' | 'DF' | 'MF' | 'FW';
export interface Slot {
  pos: string;
  role: Role;
  d: number;
  l: number;
  num: number;
}

const GK: Slot = { pos: 'POR', role: 'GK', d: 0.03, l: 0, num: 1 };

export const FORMATIONS: Record<string, Slot[]> = {
  '4-3-3': [
    GK,
    { pos: 'LD', role: 'DF', d: 0.25, l: 0.78, num: 2 },
    { pos: 'DFC', role: 'DF', d: 0.2, l: 0.27, num: 4 },
    { pos: 'DFC', role: 'DF', d: 0.2, l: -0.27, num: 5 },
    { pos: 'LI', role: 'DF', d: 0.25, l: -0.78, num: 3 },
    { pos: 'MC', role: 'MF', d: 0.44, l: 0.38, num: 8 },
    { pos: 'MCD', role: 'MF', d: 0.37, l: 0, num: 6 },
    { pos: 'MC', role: 'MF', d: 0.44, l: -0.38, num: 10 },
    { pos: 'ED', role: 'FW', d: 0.66, l: 0.72, num: 7 },
    { pos: 'DC', role: 'FW', d: 0.72, l: 0, num: 9 },
    { pos: 'EI', role: 'FW', d: 0.66, l: -0.72, num: 11 },
  ],
  '4-4-2': [
    GK,
    { pos: 'LD', role: 'DF', d: 0.24, l: 0.78, num: 2 },
    { pos: 'DFC', role: 'DF', d: 0.2, l: 0.27, num: 4 },
    { pos: 'DFC', role: 'DF', d: 0.2, l: -0.27, num: 5 },
    { pos: 'LI', role: 'DF', d: 0.24, l: -0.78, num: 3 },
    { pos: 'MD', role: 'MF', d: 0.46, l: 0.76, num: 7 },
    { pos: 'MC', role: 'MF', d: 0.41, l: 0.22, num: 8 },
    { pos: 'MC', role: 'MF', d: 0.41, l: -0.22, num: 6 },
    { pos: 'MI', role: 'MF', d: 0.46, l: -0.76, num: 11 },
    { pos: 'DC', role: 'FW', d: 0.7, l: 0.18, num: 9 },
    { pos: 'DC', role: 'FW', d: 0.7, l: -0.18, num: 10 },
  ],
  '4-2-3-1': [
    GK,
    { pos: 'LD', role: 'DF', d: 0.25, l: 0.78, num: 2 },
    { pos: 'DFC', role: 'DF', d: 0.2, l: 0.27, num: 4 },
    { pos: 'DFC', role: 'DF', d: 0.2, l: -0.27, num: 5 },
    { pos: 'LI', role: 'DF', d: 0.25, l: -0.78, num: 3 },
    { pos: 'MCD', role: 'MF', d: 0.37, l: 0.2, num: 6 },
    { pos: 'MCD', role: 'MF', d: 0.37, l: -0.2, num: 8 },
    { pos: 'MD', role: 'MF', d: 0.58, l: 0.68, num: 7 },
    { pos: 'MP', role: 'MF', d: 0.58, l: 0, num: 10 },
    { pos: 'MI', role: 'MF', d: 0.58, l: -0.68, num: 11 },
    { pos: 'DC', role: 'FW', d: 0.73, l: 0, num: 9 },
  ],
  '3-5-2': [
    GK,
    { pos: 'DFC', role: 'DF', d: 0.21, l: 0.42, num: 4 },
    { pos: 'DFC', role: 'DF', d: 0.19, l: 0, num: 5 },
    { pos: 'DFC', role: 'DF', d: 0.21, l: -0.42, num: 3 },
    { pos: 'CAD', role: 'MF', d: 0.44, l: 0.86, num: 2 },
    { pos: 'MC', role: 'MF', d: 0.44, l: 0.3, num: 8 },
    { pos: 'MCD', role: 'MF', d: 0.35, l: 0, num: 6 },
    { pos: 'MC', role: 'MF', d: 0.44, l: -0.3, num: 10 },
    { pos: 'CAI', role: 'MF', d: 0.44, l: -0.86, num: 11 },
    { pos: 'DC', role: 'FW', d: 0.7, l: 0.18, num: 9 },
    { pos: 'DC', role: 'FW', d: 0.7, l: -0.18, num: 7 },
  ],
  '3-4-3': [
    GK,
    { pos: 'DFC', role: 'DF', d: 0.21, l: 0.42, num: 4 },
    { pos: 'DFC', role: 'DF', d: 0.19, l: 0, num: 5 },
    { pos: 'DFC', role: 'DF', d: 0.21, l: -0.42, num: 3 },
    { pos: 'MD', role: 'MF', d: 0.43, l: 0.82, num: 2 },
    { pos: 'MC', role: 'MF', d: 0.4, l: 0.22, num: 8 },
    { pos: 'MC', role: 'MF', d: 0.4, l: -0.22, num: 6 },
    { pos: 'MI', role: 'MF', d: 0.43, l: -0.82, num: 11 },
    { pos: 'ED', role: 'FW', d: 0.66, l: 0.6, num: 7 },
    { pos: 'DC', role: 'FW', d: 0.72, l: 0, num: 9 },
    { pos: 'EI', role: 'FW', d: 0.66, l: -0.6, num: 10 },
  ],
};

export const FORMATION_NAMES = Object.keys(FORMATIONS);
