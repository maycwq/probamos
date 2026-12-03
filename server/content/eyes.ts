import type { EyesContent } from './types.ts';

// The fair uses a horizontal flip of the official asymmetric sweet in each
// listed challenge. Its ID stays stable across rehearsal and public play.
const fair = { status: 'approved', variant: { kind: 'mirror' } } as const;

export const EYES_CATALOG: EyesContent[] = [
  { ...fair, id: 'eyes-dev-01', pool: 'regular', difficulty: 1, sweets: ['maicena', 'chocolate', 'king-kong'], target: 1, note: 'bitten side changes' },
  { ...fair, id: 'eyes-dev-02', pool: 'regular', difficulty: 1, sweets: ['santafesino', 'frutas-del-bosque', 'hojarasca'], target: 1, note: 'cut side changes' },
  { ...fair, id: 'eyes-dev-03', pool: 'regular', difficulty: 2, sweets: ['churin', 'principe', 'clasico-blanco'], target: 0, note: 'two pieces swap sides' },
  { ...fair, id: 'eyes-dev-04', pool: 'regular', difficulty: 2, sweets: ['cordobes', 'clasico-negro', 'marmolado'], target: 2, note: 'marble pattern flips' },
  { ...fair, id: 'eyes-dev-05', pool: 'regular', difficulty: 2, sweets: ['king-kong', 'maicena', 'santafesino'], target: 0, note: 'slab perspective flips' },
  { ...fair, id: 'eyes-dev-06', pool: 'regular', difficulty: 3, sweets: ['principe', 'hojarasca', 'chocolate'], target: 2, note: 'bitten side changes' },
  { ...fair, id: 'eyes-dev-07', pool: 'tiebreak', difficulty: 2, sweets: ['frutas-del-bosque', 'clasico-blanco', 'cordobes'], target: 0, note: 'cut side changes' },
  { ...fair, id: 'eyes-dev-08', pool: 'tiebreak', difficulty: 2, sweets: ['clasico-negro', 'churin', 'maicena'], target: 1, note: 'two pieces swap sides' },
  { ...fair, id: 'eyes-dev-09', pool: 'tiebreak', difficulty: 3, sweets: ['marmolado', 'santafesino', 'principe'], target: 0, note: 'marble pattern flips' },
  { ...fair, id: 'eyes-dev-10', pool: 'reserve', difficulty: 2, sweets: ['hojarasca', 'king-kong', 'clasico-blanco'], target: 1, note: 'slab perspective flips' },
  { ...fair, id: 'eyes-dev-11', pool: 'reserve', difficulty: 2, sweets: ['chocolate', 'cordobes', 'clasico-negro'], target: 0, note: 'bitten side changes' },
];
