import type { CardContent } from './types.ts';

// Development deck. The verbs come from the official maicena recipe card
// (04 · applications) and the examples in the spec; meanings and accepted
// answers are a first proposal under linguistic review, and no action
// illustration exists yet. Nothing here is approved for a prized match.

const dev = {
  status: 'development',
  illustrationRef: null,
  illustrationStatus: 'pending',
  contentRevision: 'dev-1',
  cardPool: 'both',
  approvedBy: null,
} as const;

export const CARDS_CATALOG: CardContent[] = [
  { ...dev, cardId: 'card-amasar', pool: 'regular', lemmaEs: 'amasar', canonicalPt: 'sovar a massa', acceptedPt: ['sovar', 'sovar a massa', 'sovar massa', 'amassar', 'amassar a massa', 'amassar massa'], difficulty: 2, semanticScope: 'trabalhar a massa com as mãos' },
  { ...dev, cardId: 'card-hornear', pool: 'regular', lemmaEs: 'hornear', canonicalPt: 'assar no forno', acceptedPt: ['assar', 'assar no forno', 'levar ao forno', 'por no forno', 'pôr no forno', 'forno'], difficulty: 1, semanticScope: 'cozinhar no forno' },
  { ...dev, cardId: 'card-rellenar', pool: 'regular', lemmaEs: 'rellenar', canonicalPt: 'rechear', acceptedPt: ['rechear', 'recheio', 'colocar recheio', 'por recheio', 'pôr recheio'], difficulty: 1, semanticScope: 'colocar recheio entre as tapas' },
  { ...dev, cardId: 'card-mezclar', pool: 'regular', lemmaEs: 'mezclar', canonicalPt: 'misturar', acceptedPt: ['misturar', 'mesclar', 'misturar os ingredientes'], difficulty: 1, semanticScope: 'juntar ingredientes' },
  { ...dev, cardId: 'card-estirar', pool: 'regular', lemmaEs: 'estirar', canonicalPt: 'abrir a massa', acceptedPt: ['abrir a massa', 'abrir massa', 'esticar', 'esticar a massa', 'estender a massa', 'estender', 'esticar massa'], difficulty: 3, semanticScope: 'abrir a massa com rolo' },
  { ...dev, cardId: 'card-rallar', pool: 'tiebreak', lemmaEs: 'rallar', canonicalPt: 'ralar', acceptedPt: ['ralar', 'ralado'], difficulty: 2, semanticScope: 'passar no ralador' },
  { ...dev, cardId: 'card-enfriar', pool: 'tiebreak', lemmaEs: 'enfriar', canonicalPt: 'esfriar', acceptedPt: ['esfriar', 'deixar esfriar', 'resfriar'], difficulty: 1, semanticScope: 'deixar perder calor' },
  { ...dev, cardId: 'card-cortar', pool: 'tiebreak', lemmaEs: 'cortar', canonicalPt: 'cortar', acceptedPt: ['cortar', 'recortar', 'cortar os discos'], difficulty: 1, semanticScope: 'cortar os discos de massa' },
  { ...dev, cardId: 'card-refrigerar', pool: 'reserve', lemmaEs: 'refrigerar', canonicalPt: 'refrigerar', acceptedPt: ['refrigerar', 'gelar', 'levar a geladeira', 'levar à geladeira', 'colocar na geladeira', 'por na geladeira', 'pôr na geladeira'], difficulty: 1, semanticScope: 'deixar na geladeira' },
  { ...dev, cardId: 'card-untar', pool: 'reserve', lemmaEs: 'untar', canonicalPt: 'untar', acceptedPt: ['untar', 'passar manteiga', 'engordurar'], difficulty: 3, semanticScope: 'passar gordura na forma' },
];
