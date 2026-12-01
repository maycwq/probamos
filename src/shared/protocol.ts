// Wire contract between the server and the three surfaces.
// The server sends a complete, role-filtered snapshot on every revision, so a
// client that missed a message never has to rebuild state from deltas.

import type { GameId } from './rules.ts';
import type { SeatIndex } from './seats.ts';
import type { SweetId } from './sweets.ts';
import type { Timings } from './timings.ts';

export type Role = 'stage' | 'play' | 'ops';

export type SessionPhase =
  | 'lobby' | 'voting' | 'ready' | 'preparing' | 'active' | 'reveal'
  | 'result' | 'award' | 'paused' | 'closed' | 'cancelled';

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
  stationKey?: string;
  /** A staff device's own credential (from the team link) instead of the station key. */
  deviceToken?: string;
  /** The code from the team link: brings this device into the staff, with its own credential. */
  teamCode?: string;
  resume?: Resume;
  /** Phones that haven't joined yet: the code from the QR, to learn whether that room is open. */
  joinCode?: string;
}

export type EyesAnswer = { position: 0 | 1 | 2 };
export type BancadaAnswer = { placements: Record<string, string> };
export type CardsAnswer = { guess: string };
export type AnswerPayload = EyesAnswer | BancadaAnswer | CardsAnswer;

export type PlayCommand =
  | { c: 'join'; joinCode: string; nickname: string }
  | { c: 'claim-handover'; code: string }
  | { c: 'rename'; nickname: string }
  | { c: 'leave' }
  | { c: 'vote'; gameId: GameId }
  | { c: 'ready' }
  | { c: 'ack'; challengeId: string }
  | { c: 'commit'; challengeId: string; payload: AnswerPayload }
  /** The answer as it stands, sent on every change: it counts if time runs out before "done". */
  | { c: 'draft'; challengeId: string; placements?: Record<string, string>; payload?: AnswerPayload }
  /** In the lobby, any seated phone may start the round once enough people are in. */
  | { c: 'start' };

export type StageCommand = { c: 'ack'; challengeId: string };

/** Language of the shared screen, set by the team between rounds. Phones choose their own. */
export type StageLang = 'pt' | 'es' | 'en' | 'fr';
export const STAGE_LANGS: readonly StageLang[] = ['pt', 'es', 'en', 'fr'];

export type OpsCommand =
  | { c: 'open-session' }
  | { c: 'set-lang'; lang: StageLang }
  | { c: 'lock' }
  | { c: 'remove'; seat: SeatIndex }
  | { c: 'pause' }
  | { c: 'resume' }
  | { c: 'cancel' }
  | { c: 'handover'; seat: SeatIndex }
  | { c: 'set-stock'; physical: number }
  | { c: 'set-prize'; enabled: boolean }
  /** Whether the table may start a round by itself (full table, or "start" on a phone). */
  | { c: 'set-self-start'; enabled: boolean }
  /** Show a single-use QR on this staff screen to pair another phone. */
  | { c: 'revoke-device'; deviceId: string }
  | { c: 'replace-team-link' }
  | { c: 'deliver'; resultId: string }
  | { c: 'decline'; resultId: string; reason: string }
  | { c: 'not-collected'; resultId: string };

export type Command = PlayCommand | StageCommand | OpsCommand;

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
  | 'need-players' | 'not-connected' | 'unknown-result' | 'handover' | 'storage';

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
  reason: 'session-ended' | 'removed' | 'replaced' | 'unknown';
  /** Why the session ended, when it did: the phone may never see the final snapshot. */
  ended?: SessionView['endedReason'];
}

export interface Snapshot {
  t: 'state';
  serverTime: number;
  view: StationView;
}

/** A staff phone was just paired: the credential it keeps from now on. */
export interface DeviceCredential {
  t: 'device';
  token: string;
}

export type ServerMessage = Reply | Pong | Credentials | Reset | Snapshot | DeviceCredential;

// ---------- views ----------

export interface SeatView {
  seat: SeatIndex;
  participantId: string;
  nickname: string;
  connected: boolean;
  ready: boolean;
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

export interface PrizeView {
  mode: 'prized' | 'unprized';
  reason?: 'no-stock' | 'disabled';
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
 * - asset: an approved derived SVG produced from the master (the production path).
 * - mirror: the master flipped horizontally. Development stand-in only, so the
 *   engine can run before any derived variant exists; it is never approved content.
 */
export type EyesVariant = { kind: 'asset'; ref: string } | { kind: 'mirror' };

export interface EyesPublic {
  game: 'eyes';
  sweets: [SweetId, SweetId, SweetId];
  observeEndsAt: number;
  changeEndsAt: number;
  /** Stage only, from preparation, so the swap lands exactly on the shared clock. */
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
  /** Stage only during assembly: the target composition. */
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
  /** Stage only, before the flip: the action illustration to preload. Phones never get it early. */
  illustrationPreload?: string;
  reveal?: {
    canonicalPt: string;
    illustration: { ref: string | null; status: 'approved' | 'pending' };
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
  reason: 'connection' | 'stage' | 'assets' | 'operator' | 'server';
  seats: SeatIndex[];
  since: number;
  invalidated: boolean;
  resumeAt?: number;
  replacementsLeft: number;
}

export interface ResultView {
  resultId: string;
  game: GameId;
  winnerSeat: SeatIndex | null;
  technicalDraw: boolean;
  tiebreaksUsed: number;
  scores: Partial<Record<SeatIndex, number>>;
  tiebreakScores: Partial<Record<SeatIndex, number>>;
  finalizedAt: number;
}

export type AwardStatus = 'pending' | 'delivered' | 'declined' | 'not-collected' | 'none';

export interface AwardView {
  resultId: string;
  status: AwardStatus;
  /** Short code the winner's phone and the ops screen both show. */
  checkCode: string;
  deliveredAt?: number;
  reason?: string;
}

export interface SessionView {
  sessionId: string;
  rev: number;
  phase: SessionPhase;
  /** Phase before a pause, so clients can describe what was interrupted. */
  pausedFrom?: SessionPhase;
  joinOpen: boolean;
  seats: SeatView[];
  /** The stage still has to confirm the assets of the challenge being prepared. */
  stageLoading: boolean;
  prize: PrizeView;
  /** The table starts the round itself: by itself when full, or with "start" on a phone. */
  selfStart: boolean;
  contentStatus: ContentStatus;
  /** The server's current durations, so displays can draw proportions; deadlines still come as timestamps. */
  timings: Timings;
  vote?: VoteView;
  readyDeadlineAt?: number;
  game?: GameId;
  /** Regular rounds of the selected game (cards is configurable). */
  rounds?: number;
  challenge?: ChallengeView;
  revealUntil?: number;
  pause?: PauseView;
  result?: ResultView;
  award?: AwardView;
  /** 'restart': the game server restarted while the round was running. */
  endedReason?: 'closed' | 'participant-left' | 'operator' | 'failures' | 'no-content' | 'restart';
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

export interface StockView {
  physical: number;
  reserved: number;
  available: number;
  prizeEnabled: boolean;
}

export interface PendingAwardView {
  resultId: string;
  sessionId: string;
  checkCode: string;
  winnerLabel: string;
  status: AwardStatus;
  finalizedAt: number;
  fromEarlierRun: boolean;
}

/** Whether stock and deliveries are durably stored: 'retrying' means the database is not answering. */
export type LedgerStorage = 'saved' | 'saving' | 'retrying';

export interface StaffDeviceView {
  deviceId: string;
  label: string;
  pairedAt: number;
  /** This very phone. */
  current: boolean;
}

export interface OpsExtras {
  joinCode?: string;
  /** Staff devices that came in through the team link; each can be removed on its own. */
  devices: StaffDeviceView[];
  /** The team link's code: `/equipe#<code>` brings a phone or the stage notebook in. */
  teamCode: string;
  stageConnected: boolean;
  stock: StockView;
  storage: LedgerStorage;
  awards: PendingAwardView[];
  handover?: { seat: SeatIndex; code: string; expiresAt: number };
  developmentContent: boolean;
}

export interface StationView {
  role: Role;
  /** Stage and ops: no valid key, device credential or team link. */
  denied?: boolean;
  /** A staff device that came with a team link that has been replaced. */
  linkFailed?: boolean;
  session: SessionView | null;
  /** Phones before joining: what the scanned code leads to. */
  join?: { status: 'open' | 'full' | 'closed' | 'unknown' };
  /** Stage and ops only: the public origin phones reach (PUBLIC_URL; the page's own origin only in development). */
  publicOrigin?: string;
  /** Stage and ops only: where phones join the open round. The QR code, the link shown and the code all lead here. */
  joinUrl?: string;
  joinCode?: string;
  /** Stage and ops: the language of the shared screen. */
  lang?: StageLang;
  you?: YouView;
  ops?: OpsExtras;
}
