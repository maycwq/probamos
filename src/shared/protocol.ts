// Wire contract between the referee and the surfaces of a room.
// The server sends a complete, role-filtered snapshot on every revision, so a
// client that missed a message never has to rebuild state from deltas.
// Phones play; screens ('stage') only watch a room: no seat, no command, and the
// same public information every phone has at the same moment.

import type { GameId } from './rules.ts';
import type { SeatIndex } from './seats.ts';
import type { SweetId } from './sweets.ts';
import type { Timings } from './timings.ts';

export type Role = 'stage' | 'play';

export type SessionPhase =
  | 'lobby' | 'voting' | 'ready' | 'preparing' | 'active' | 'reveal'
  | 'result' | 'paused' | 'closed' | 'cancelled';

export type ChallengeMode = 'regular' | 'tiebreak' | 'replacement';
export type ContentStatus = 'approved' | 'development';

// ---------- client → server ----------

export interface Resume {
  sessionId: string;
  participantId: string;
  token: string;
}

export interface Hello {
  t: 'hello';
  role: Role;
  resume?: Resume;
  /**
   * The room code. Phones that haven't joined yet: to learn whether that room has a seat.
   * Screens: the room to watch.
   */
  joinCode?: string;
  /**
   * A big screen's own random token, kept on that screen. A phone that opens the
   * screen's QR sends it back, so the room it starts appears on that screen.
   */
  screen?: string;
}

export type EyesAnswer = { position: 0 | 1 | 2 };
export type BancadaAnswer = { placements: Record<string, string> };
export type CardsAnswer = { guess: string } | { pass: true };
export type AnswerPayload = EyesAnswer | BancadaAnswer | CardsAnswer;

export type PlayCommand =
  /** Anyone may start a room and take its first seat. From a screen's QR, the room appears on that screen. */
  | { c: 'create'; nickname: string; screen?: string }
  | { c: 'join'; joinCode: string; nickname: string }
  /** After a result: take a seat at the room's next table, with the same name and, when free, the same seat. */
  | { c: 'again' }
  | { c: 'rename'; nickname: string }
  | { c: 'leave'; from?: SessionPhase }
  | { c: 'vote'; gameId: GameId }
  | { c: 'ack'; challengeId: string }
  | { c: 'commit'; challengeId: string; payload: AnswerPayload }
  /** The answer as it stands, sent on every change: it counts if time runs out before "done". */
  | { c: 'draft'; challengeId: string; placements?: Record<string, string>; payload?: AnswerPayload }
  /** In the lobby, any seated phone may start the round once enough people are in. */
  | { c: 'start' };

/** Every surface chooses its own language; the referee keeps none. Card lines come in all four. */
export type StageLang = 'pt' | 'es' | 'en' | 'fr';
export const STAGE_LANGS: readonly StageLang[] = ['pt', 'es', 'en', 'fr'];

/** Screens send no commands: they cannot start, answer, vote or end anything. */
export type Command = PlayCommand;

export interface CommandEnvelope {
  t: 'cmd';
  /** Idempotency key chosen by the client; a retransmission returns the same reply. */
  eventId: string;
  sessionId?: string;
  /** Revision the client was looking at when it acted. */
  rev?: number;
  cmd: Command;
}

export interface Ping {
  t: 'ping';
  id: number;
}

export type ClientMessage = Hello | CommandEnvelope | Ping;

// ---------- server → client ----------

export type RejectCode =
  | 'bad-request' | 'unauthorized' | 'no-session' | 'session-ended' | 'join-closed'
  | 'join-code' | 'full' | 'wrong-phase' | 'not-in-play' | 'stale-challenge'
  | 'deadline' | 'already-committed' | 'invalid-answer' | 'not-eligible'
  | 'need-players' | 'not-connected' | 'busy';

export interface Receipt {
  receiptId: string;
  challengeId: string;
  receivedAt: number;
}

export interface Reply {
  t: 'reply';
  eventId: string;
  ok: boolean;
  code?: RejectCode;
  message?: string;
  receipt?: Receipt;
  /** Private acknowledgement of the normalized draft, including an empty cards guess. */
  draft?: { challengeId: string; receivedAt: number; payload: AnswerPayload };
}

export interface Pong {
  t: 'pong';
  id: number;
  serverTime: number;
}

export interface Credentials {
  t: 'credentials';
  resume: Resume;
}

/** The credential is no longer valid; the phone must clear everything it kept. */
export interface Reset {
  t: 'reset';
  /** 'removed': the phone was away from the lobby too long and its seat was freed. */
  reason: 'session-ended' | 'removed' | 'unknown';
  /** Why the session ended, when it did: the phone may never see the final snapshot. */
  ended?: SessionView['endedReason'];
}

export interface Snapshot {
  t: 'state';
  serverTime: number;
  view: StationView;
}

export type ServerMessage = Reply | Pong | Credentials | Reset | Snapshot;

// ---------- views ----------

export interface SeatView {
  seat: SeatIndex;
  participantId: string;
  nickname: string;
  connected: boolean;
  voted: boolean;
  /** Part of the current challenge (tiebreaks only include the tied leaders). */
  inPlay: boolean;
  /** Committed an answer to the current challenge. Never says what. */
  committed: boolean;
  /** Still loading the assets of the challenge being prepared. */
  loading: boolean;
  /** Published score: only changes at a reveal. */
  score: number;
  tiebreakScore: number;
}

export interface VoteView {
  eligible: GameId[];
  deadlineAt: number;
  closed: boolean;
  tally?: Record<GameId, number>;
  selected?: GameId;
  /** The selection came from a server draw among tied options. */
  drawn?: boolean;
}

/**
 * How the target sweet looks after the change.
 * - asset: a derived SVG produced from the master.
 * - mirror: the master flipped horizontally, as used in the first fair edition.
 */
export type EyesVariant = { kind: 'asset'; ref: string } | { kind: 'mirror' };

export interface EyesPublic {
  game: 'eyes';
  sweets: [SweetId, SweetId, SweetId];
  observeEndsAt: number;
  changeEndsAt: number;
  /**
   * Every surface, from the moment the change starts (observeEndsAt): the swap lands
   * halfway through the change, under the covers, on the shared clock.
   */
  change?: { position: 0 | 1 | 2; variant: EyesVariant };
  reveal?: {
    correct: 0 | 1 | 2;
    variant: EyesVariant;
    answers: Partial<Record<SeatIndex, 0 | 1 | 2 | null>>;
  };
}

export interface BancadaSlot {
  slotId: string;
  /** Normalized 0..1 board coordinates of the slot center and size. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BancadaPiece {
  pieceId: string;
  sweet: SweetId;
}

export interface BancadaPublic {
  game: 'bancada';
  board: { aspect: number; slots: BancadaSlot[] };
  pieces: BancadaPiece[];
  /** Every surface, from the start of the assembly: the order to rebuild. */
  reference?: Record<string, string>;
  reveal?: {
    answerMap: Record<string, string>;
    placements: Partial<Record<SeatIndex, Record<string, string>>>;
    correctSlots: Partial<Record<SeatIndex, string[]>>;
  };
}

export interface CardsPublic {
  game: 'cards';
  card: { cardId: string; lemmaEs: string };
  /** The back of the card exists only once the guesses close, on every surface at once. */
  reveal?: {
    canonicalPt: string;
    illustration: { ref: string | null; status: 'approved' | 'pending'; descriptionPt?: string };
    /** Ramiro's line for this verb, in every language: each surface picks its own. */
    stageLine?: Record<StageLang, string>;
    flipEndsAt: number;
    accepted: Partial<Record<SeatIndex, boolean>>;
  };
}

export type ChallengePublic = EyesPublic | BancadaPublic | CardsPublic;

export interface ChallengeView {
  challengeId: string;
  mode: ChallengeMode;
  /** Regular rounds: 1-based position among regular rounds. Tiebreaks: 1..3. */
  number: number;
  of: number;
  tiebreak: boolean;
  startAt?: number;
  deadlineAt?: number;
  closed: boolean;
  data: ChallengePublic;
}

export interface PauseView {
  reason: 'connection' | 'assets';
  seats: SeatIndex[];
  since: number;
  invalidated: boolean;
  resumeAt?: number;
  /** Without everyone back by then, the match ends without a winner and the next round opens. */
  giveUpAt: number;
  replacementsLeft: number;
}

export type DrawReason = 'extra-limit-reached' | 'extra-content-exhausted';
export type CandidateSeats = readonly [SeatIndex, SeatIndex] | readonly [SeatIndex, SeatIndex, SeatIndex];
export type Resolution =
  | { method: 'regular-score' | 'extra-score' }
  | { method: 'final-draw'; candidateSeats: CandidateSeats; selectedIndex: number; drawReason: DrawReason };

interface ScoreRecord {
  resultId: string;
  game: GameId;
  tiebreaksUsed: number;
  scores: Partial<Record<SeatIndex, number>>;
  tiebreakScores: Partial<Record<SeatIndex, number>>;
  finalizedAt: number;
}

export type FinalResult = ScoreRecord & { winnerSeat: SeatIndex; technicalDraw: false; resolution: Resolution };
// A separately deployed older referee may still send a terminal tie.
export type ResultView = FinalResult | (ScoreRecord & { winnerSeat: SeatIndex | null; technicalDraw: boolean; resolution?: never });

export interface SessionView {
  sessionId: string;
  rev: number;
  phase: SessionPhase;
  /** Phase before a pause, so clients can describe what was interrupted. */
  pausedFrom?: SessionPhase;
  joinOpen: boolean;
  /** Same catalog predicate used to open voting; no answer keys. */
  eligibleGames: GameId[];
  seats: SeatView[];
  contentStatus: ContentStatus;
  /** The server's current durations, so displays can draw proportions; deadlines still come as timestamps. */
  timings: Timings;
  vote?: VoteView;
  readyDeadlineAt?: number;
  game?: GameId;
  /** Regular rounds of the selected game (cards is configurable). */
  rounds?: number;
  /** Present when the referee supports the final draw policy. */
  extraLimit?: number;
  challenge?: ChallengeView;
  revealUntil?: number;
  pause?: PauseView;
  result?: ResultView;
  /** 'gone': someone didn't come back before the pause gave up. */
  endedReason?: 'closed' | 'participant-left' | 'gone' | 'failures' | 'no-content' | 'resolution-failed';
}

export interface YouView {
  participantId: string;
  seat: SeatIndex;
  nickname: string;
  /** Set when the server replaced the requested nickname. */
  nicknameNotice?: 'duplicate' | 'invalid';
  vote?: GameId;
  receipt?: Receipt;
  committed?: AnswerPayload;
  draft?: Record<string, string>;
  /** Eyes and cards: the answer as it stands, before "done". */
  pending?: AnswerPayload;
  /** Own score for the challenge, only after its reveal. */
  lastPoints?: number;
}

export interface RoomView {
  /** One code for the link, the QR and typing. It stays the room's for every table it plays. */
  code: string;
  /** Where phones join this room: the QR, the shared link and the code all lead here. */
  joinUrl?: string;
  /** A seat can be taken now, at the table being formed. */
  open: boolean;
  /** Big screens watching this room right now. They never hold a seat. */
  screens: number;
  /** After a result: the room's next table, and who has already sat down at it. */
  next?: { seats: { seat: SeatIndex; nickname: string }[] };
}

export interface StationView {
  role: Role;
  /** Phones: their own table. Screens: the table the room is presenting. */
  session: SessionView | null;
  room?: RoomView;
  /**
   * Phones before joining: what the code leads to. 'new': no code, the phone may start a room
   * (from a screen's QR, the room will appear on that screen).
   */
  join?: { code?: string; status: 'open' | 'full' | 'closed' | 'unknown' | 'unavailable' | 'new'; fromScreen?: boolean };
  /** Screens: what they follow. 'idle': no room yet; 'unknown': no room has that code (or it has closed). */
  watch?: { status: 'idle' | 'watching' | 'unknown'; code?: string };
  /** Screens with no room: the link a phone opens to start a room that this screen then shows. */
  pairUrl?: string;
  you?: YouView;
}
