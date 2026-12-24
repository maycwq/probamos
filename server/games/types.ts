import type {
  AnswerPayload, ChallengeMode, ChallengePublic, ContentStatus, Receipt,
} from '../../src/shared/protocol.ts';
import type { GameId } from '../../src/shared/rules.ts';
import type { SeatIndex } from '../../src/shared/seats.ts';
import type { Timings } from '../../src/shared/timings.ts';
import type { Pool } from '../content/types.ts';

export interface CommittedAnswer {
  payload: AnswerPayload;
  receipt: Receipt;
  /** Canonical form used to tell a retransmission from a different second answer. */
  key: string;
}

/** One challenge as it runs inside a session. Owned and mutated by the session only. */
export interface ChallengeRun {
  challengeId: string;
  game: GameId;
  contentId: string;
  mode: ChallengeMode;
  tiebreak: boolean;
  number: number;
  of: number;
  inPlay: string[];
  startAt?: number;
  deadlineAt?: number;
  /** Game-specific instants on the server clock (observeEndsAt, changeEndsAt, flipEndsAt). */
  marks: Record<string, number>;
  answers: Map<string, CommittedAnswer>;
  drafts: Map<string, Record<string, string>>;
  /** Eyes and cards: the answer as it stands, counted at the deadline if never marked done. */
  pending: Map<string, { payload: AnswerPayload; key: string; at: number }>;
  closed: boolean;
  invalidated: boolean;
  points?: Map<string, number>;
}

export interface CatalogEntry {
  id: string;
  pool: Pool | 'shared';
  status: ContentStatus;
}

export interface GameEngine {
  game: GameId;
  entries(): CatalogEntry[];
  /** Sets deadlineAt and marks from the shared start. */
  schedule(run: ChallengeRun, startAt: number, timings: Timings): void;
  /** Answers are accepted from this instant until deadlineAt, inclusive. */
  answersOpenAt(run: ChallengeRun): number;
  /** Returns the canonical payload, or null when it doesn't fit this challenge. */
  validate(run: ChallengeRun, payload: unknown): { payload: AnswerPayload; key: string } | null;
  acceptsDrafts: boolean;
  validateDraft?(run: ChallengeRun, placements: unknown): Record<string, string> | null;
  /** Points for one participant. A missing answer scores 0, except where the spec finalizes drafts. */
  score(run: ChallengeRun, participantId: string): number;
  /** Extra reveal time before results show (the card flip). */
  revealLead(timings: Timings): number;
  /**
   * Instants after the start when the public data grows (the change, the order): the
   * session sends a fresh snapshot at each, so no surface learns anything before it is shown.
   */
  disclosures(run: ChallengeRun): number[];
  /** What every surface may know at `now`. Phones and screens get exactly the same. */
  publicData(run: ChallengeRun, now: number, seatOf: (participantId: string) => SeatIndex | undefined): ChallengePublic;
}
