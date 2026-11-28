// Challenge content contracts from the spec. Answer keys live only here, on the
// server; clients receive the public part of a challenge and, after it closes,
// the reveal.

import type { BancadaPiece, BancadaSlot, ContentStatus, EyesVariant } from '../../src/shared/protocol.ts';
import type { SweetId } from '../../src/shared/sweets.ts';

/** regular: main rounds. tiebreak: extras for tied leaders. reserve: replacements after failures. */
export type Pool = 'regular' | 'tiebreak' | 'reserve';

export interface EyesContent {
  id: string;
  status: ContentStatus;
  pool: Pool;
  difficulty: 1 | 2 | 3;
  sweets: [SweetId, SweetId, SweetId];
  target: 0 | 1 | 2;
  variant: EyesVariant;
  note: string;
}

export interface BancadaContent {
  id: string;
  status: ContentStatus;
  pool: Pool;
  difficulty: 1 | 2 | 3;
  assetRevision: string;
  board: { aspect: number; slots: BancadaSlot[] };
  /** Canonical tray order: every phone starts from the same arrangement. */
  pieces: BancadaPiece[];
  answerMap: Record<string, string>;
}

export interface CardContent {
  cardId: string;
  status: ContentStatus;
  pool: Pool;
  lemmaEs: string;
  canonicalPt: string;
  /** Accepted Portuguese answers, compared whole after normalizeGuess. */
  acceptedPt: string[];
  illustrationRef: string | null;
  illustrationStatus: 'approved' | 'pending';
  difficulty: 1 | 2 | 3;
  semanticScope: string;
  contentRevision: string;
  cardPool: 'digital' | 'physical' | 'both';
  approvedBy: string | null;
}

export interface ContentCatalog {
  eyes: EyesContent[];
  bancada: BancadaContent[];
  cards: CardContent[];
}
