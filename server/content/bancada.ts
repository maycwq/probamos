import type { BancadaContent } from './types.ts';
import type { BancadaSlot } from '../../src/shared/protocol.ts';

// Development assemblies. Pieces are whole official masters, which the spec allows
// for the MVP; compositions, slot areas and difficulty still need validation on
// real phones. The difficulty comes from look-alike pairs (chocolate / clásico
// negro, santafesino / príncipe) and one extra piece that belongs nowhere.

// Board coordinates are normalized: x and w relative to width, y and h to height.
const PLATE: BancadaSlot[] = [
  { slotId: 'centro', x: 0.5, y: 0.56, w: 0.34, h: 0.62 },
  { slotId: 'alto-esquerda', x: 0.165, y: 0.3, w: 0.27, h: 0.4 },
  { slotId: 'baixo-esquerda', x: 0.165, y: 0.76, w: 0.27, h: 0.4 },
  { slotId: 'direita', x: 0.835, y: 0.53, w: 0.27, h: 0.5 },
];

const SHELF: BancadaSlot[] = [
  { slotId: 'alto', x: 0.5, y: 0.25, w: 0.5, h: 0.4 },
  { slotId: 'baixo-esquerda', x: 0.17, y: 0.72, w: 0.3, h: 0.44 },
  { slotId: 'baixo-centro', x: 0.5, y: 0.74, w: 0.26, h: 0.4 },
  { slotId: 'baixo-direita', x: 0.83, y: 0.72, w: 0.3, h: 0.44 },
];

const dev = { status: 'development', assetRevision: 'figma-2026-11-28' } as const;

export const BANCADA_CATALOG: BancadaContent[] = [
  {
    ...dev, id: 'bancada-dev-01', pool: 'regular', difficulty: 2,
    board: { aspect: 1.5, slots: PLATE },
    pieces: [
      { pieceId: 'p-maicena', sweet: 'maicena' },
      { pieceId: 'p-chocolate', sweet: 'chocolate' },
      { pieceId: 'p-principe', sweet: 'principe' },
      { pieceId: 'p-clasico-negro', sweet: 'clasico-negro' },
      { pieceId: 'p-santafesino', sweet: 'santafesino' },
    ],
    answerMap: { centro: 'p-maicena', 'alto-esquerda': 'p-clasico-negro', 'baixo-esquerda': 'p-santafesino', direita: 'p-chocolate' },
  },
  {
    ...dev, id: 'bancada-dev-02', pool: 'regular', difficulty: 2,
    board: { aspect: 1.5, slots: SHELF },
    pieces: [
      { pieceId: 'p-churin', sweet: 'churin' },
      { pieceId: 'p-king-kong', sweet: 'king-kong' },
      { pieceId: 'p-hojarasca', sweet: 'hojarasca' },
      { pieceId: 'p-cordobes', sweet: 'cordobes' },
      { pieceId: 'p-frutas', sweet: 'frutas-del-bosque' },
    ],
    answerMap: { alto: 'p-king-kong', 'baixo-esquerda': 'p-churin', 'baixo-centro': 'p-frutas', 'baixo-direita': 'p-cordobes' },
  },
  {
    ...dev, id: 'bancada-dev-03', pool: 'tiebreak', difficulty: 2,
    board: { aspect: 1.5, slots: PLATE },
    pieces: [
      { pieceId: 'p-clasico-blanco', sweet: 'clasico-blanco' },
      { pieceId: 'p-marmolado', sweet: 'marmolado' },
      { pieceId: 'p-santafesino', sweet: 'santafesino' },
      { pieceId: 'p-cordobes', sweet: 'cordobes' },
      { pieceId: 'p-principe', sweet: 'principe' },
    ],
    answerMap: { centro: 'p-marmolado', 'alto-esquerda': 'p-principe', 'baixo-esquerda': 'p-cordobes', direita: 'p-clasico-blanco' },
  },
  {
    ...dev, id: 'bancada-dev-04', pool: 'tiebreak', difficulty: 2,
    board: { aspect: 1.5, slots: SHELF },
    pieces: [
      { pieceId: 'p-hojarasca', sweet: 'hojarasca' },
      { pieceId: 'p-maicena', sweet: 'maicena' },
      { pieceId: 'p-clasico-negro', sweet: 'clasico-negro' },
      { pieceId: 'p-chocolate', sweet: 'chocolate' },
      { pieceId: 'p-frutas', sweet: 'frutas-del-bosque' },
    ],
    answerMap: { alto: 'p-hojarasca', 'baixo-esquerda': 'p-chocolate', 'baixo-centro': 'p-maicena', 'baixo-direita': 'p-clasico-negro' },
  },
  {
    ...dev, id: 'bancada-dev-05', pool: 'tiebreak', difficulty: 3,
    board: { aspect: 1.5, slots: PLATE },
    pieces: [
      { pieceId: 'p-king-kong', sweet: 'king-kong' },
      { pieceId: 'p-churin', sweet: 'churin' },
      { pieceId: 'p-principe', sweet: 'principe' },
      { pieceId: 'p-santafesino', sweet: 'santafesino' },
      { pieceId: 'p-clasico-blanco', sweet: 'clasico-blanco' },
    ],
    answerMap: { centro: 'p-king-kong', 'alto-esquerda': 'p-santafesino', 'baixo-esquerda': 'p-churin', direita: 'p-principe' },
  },
  {
    ...dev, id: 'bancada-dev-06', pool: 'reserve', difficulty: 2,
    board: { aspect: 1.5, slots: SHELF },
    pieces: [
      { pieceId: 'p-marmolado', sweet: 'marmolado' },
      { pieceId: 'p-cordobes', sweet: 'cordobes' },
      { pieceId: 'p-king-kong', sweet: 'king-kong' },
      { pieceId: 'p-maicena', sweet: 'maicena' },
      { pieceId: 'p-chocolate', sweet: 'chocolate' },
    ],
    answerMap: { alto: 'p-king-kong', 'baixo-esquerda': 'p-marmolado', 'baixo-centro': 'p-cordobes', 'baixo-direita': 'p-maicena' },
  },
  {
    ...dev, id: 'bancada-dev-07', pool: 'reserve', difficulty: 2,
    board: { aspect: 1.5, slots: PLATE },
    pieces: [
      { pieceId: 'p-frutas', sweet: 'frutas-del-bosque' },
      { pieceId: 'p-hojarasca', sweet: 'hojarasca' },
      { pieceId: 'p-clasico-negro', sweet: 'clasico-negro' },
      { pieceId: 'p-chocolate', sweet: 'chocolate' },
      { pieceId: 'p-clasico-blanco', sweet: 'clasico-blanco' },
    ],
    answerMap: { centro: 'p-frutas', 'alto-esquerda': 'p-chocolate', 'baixo-esquerda': 'p-clasico-blanco', direita: 'p-clasico-negro' },
  },
];
