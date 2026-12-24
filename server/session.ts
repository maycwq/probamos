// One competition at one table of a room: from the first seat to the winner.
// The session is the referee. Phones send intentions; only this file decides
// phases, deadlines, which answers count, scores and results. Screens only watch:
// they are not part of any rule. Nobody operates it: every wait ends by itself
// (a seat left empty, a pause nobody resolves).

import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { checkNickname, containsBlocked } from '../src/shared/nickname.ts';
import type {
  AnswerPayload, ChallengeMode, ChallengeView, Command, ContentStatus,
  PauseView, Receipt, RejectCode, Reply, Reset, FinalResult, DrawReason, Resolution, CandidateSeats, SessionPhase, SessionView, YouView,
} from '../src/shared/protocol.ts';
import {
  GAME_IDS, MAX_PLAYERS, MAX_REPLACEMENTS, MAX_TIEBREAKS_BY_GAME, MIN_PLAYERS, regularRoundCount, type GameId,
} from '../src/shared/rules.ts';
import { fallbackNickname, SEATS, type SeatIndex } from '../src/shared/seats.ts';
import type { Timings } from '../src/shared/timings.ts';
import type { Clock } from './clock.ts';
import { eligibleGames } from './content/readiness.ts';
import type { Pool } from './content/types.ts';
import type { CardDealer } from './games/card-dealer.ts';
import type { ChallengeRun, GameEngine } from './games/types.ts';

export type Actor = { role: 'play'; participantId: string };

export interface SessionOptions {
  sessionId: string;
  joinCode: string;
  timings: Timings;
  cardsCount: number;
  cardDealer: CardDealer;
  engines: Record<GameId, GameEngine>;
  allowedContent: ReadonlySet<ContentStatus>;
  clock: Clock;
  random: () => number;
  finalDrawIndex?: (count: number) => number;
  notify: () => void;
  revoke: (participantId: string, reason: Reset['reason'], ended?: SessionView['endedReason']) => void;
  /** Told once, synchronously, when the round has ended for good (closed or cancelled). */
  ended?: () => void;
}

interface Participant {
  participantId: string;
  seat: SeatIndex;
  nickname: string;
  nicknameKey: string;
  nicknameNotice?: 'duplicate' | 'invalid';
  token: string;
  connected: boolean;
  vote?: GameId;
  score: number;
  tiebreakScore: number;
  lastPoints?: number;
}

interface VoteState {
  eligible: GameId[];
  deadlineAt: number;
  closed: boolean;
  tally?: Record<GameId, number>;
  selected?: GameId;
  drawn?: boolean;
}

interface PauseState extends PauseView {
  from: SessionPhase;
}

const MATCH_PHASES: ReadonlySet<SessionPhase> = new Set(['preparing', 'active', 'reveal']);
const TERMINAL: ReadonlySet<SessionPhase> = new Set(['closed', 'cancelled']);

// Round codes are read off a screen and typed by hand: letters only, without the ones
// that pass for each other or for digits (I/L/1, O/0, U/V), and never an offensive word.
const LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ';

function shortCode(length: number): string {
  for (;;) {
    const bytes = randomBytes(length);
    const code = Array.from(bytes, (b) => LETTERS[b % LETTERS.length]).join('');
    if (!containsBlocked(code)) return code;
  }
}

function leaveImpact(phase: SessionPhase): 'seat' | 'group' | 'match' | 'finished' {
  if (phase === 'lobby') return 'seat';
  if (phase === 'voting' || phase === 'ready') return 'group';
  if (phase === 'closed' || phase === 'cancelled' || phase === 'result') return 'finished';
  return 'match';
}

export class Session {
  readonly sessionId: string;
  readonly joinCode: string;
  private readonly o: SessionOptions;

  phase: SessionPhase = 'lobby';
  private rev = 0;
  private participants: Participant[] = [];
  private vote?: VoteState;
  private readyDeadlineAt?: number;
  private game?: GameId;

  private stageOfRounds: 'regular' | 'tiebreak' = 'regular';
  private regularDone = 0;
  private regularTotal = 0;
  private tiebreakDone = 0;
  private tiebreakGroup: string[] = [];
  private drawCard?: () => string | undefined;
  private usedContent = new Set<string>();
  private challenge?: ChallengeRun;
  private pendingAcks = new Set<string>();
  private revealUntil?: number;
  private failures = 0;
  private pause?: PauseState;
  private result?: FinalResult;
  private matchSeats = new Map<string, SeatIndex>();
  private endedReason?: SessionView['endedReason'];

  private timer: unknown;
  /** Fresh snapshots at the instants a challenge discloses something or opens answers. */
  private boundaryTimers: unknown[] = [];
  private resumeTimer: unknown;
  private giveUpTimer: unknown;
  private graceTimers = new Map<string, unknown>();
  /** Lobby seats whose phone went away: freed if it doesn't come back in time. */
  private lobbyTimers = new Map<string, unknown>();
  private replies = new Map<string, Reply>();
  private notifyQueued = false;

  readonly eligibleGames: GameId[];

  constructor(options: SessionOptions) {
    this.eligibleGames = eligibleGames(options.engines, options.allowedContent, options.cardsCount);
    this.o = options;
    this.sessionId = options.sessionId;
    this.joinCode = options.joinCode;
  }

  // ---------- reading ----------

  get revision(): number {
    return this.rev;
  }

  isTerminal(): boolean {
    return TERMINAL.has(this.phase);
  }

  get joinOpen(): boolean {
    return this.phase === 'lobby' && this.participants.length < MAX_PLAYERS && this.eligibleGames.length > 0;
  }

  participant(participantId: string): Participant | undefined {
    return this.participants.find((p) => p.participantId === participantId);
  }

  checkToken(participantId: string, token: string): boolean {
    const p = this.participant(participantId);
    return !!p && p.token === token && !this.isTerminal();
  }

  seatOf = (participantId: string): SeatIndex | undefined => this.participant(participantId)?.seat;

  /** The same public view for every surface; a phone also gets its own private part. */
  view(participantId?: string): { session: SessionView; you?: YouView } {
    const run = this.challenge;
    const session: SessionView = {
      sessionId: this.sessionId,
      rev: this.rev,
      phase: this.phase,
      pausedFrom: this.pause?.from,
      joinOpen: this.joinOpen,
      eligibleGames: this.eligibleGames,
      seats: this.participants.map((p) => ({
        seat: p.seat,
        participantId: p.participantId,
        nickname: p.nickname,
        connected: p.connected,
        voted: p.vote !== undefined,
        inPlay: run ? run.inPlay.includes(p.participantId) : true,
        committed: run ? run.answers.has(p.participantId) : false,
        loading: this.phase === 'preparing' && this.pendingAcks.has(p.participantId),
        score: p.score,
        tiebreakScore: p.tiebreakScore,
      })),
      contentStatus: this.o.allowedContent.has('development') ? 'development' : 'approved',
      timings: this.o.timings,
      game: this.game,
      extraLimit: this.game ? MAX_TIEBREAKS_BY_GAME[this.game] : undefined,
      rounds: this.game ? regularRoundCount(this.game, this.o.cardsCount) : undefined,
      revealUntil: this.phase === 'reveal' ? this.revealUntil : undefined,
      readyDeadlineAt: this.phase === 'ready' ? this.readyDeadlineAt : undefined,
      result: this.result,
      endedReason: this.endedReason,
    };
    if (this.vote) {
      // Votes stay private until the vote closes; only who has voted is public.
      session.vote = { eligible: this.vote.eligible, deadlineAt: this.vote.deadlineAt, closed: this.vote.closed };
      if (this.vote.closed) Object.assign(session.vote, { tally: this.vote.tally, selected: this.vote.selected, drawn: this.vote.drawn });
    }
    if (run && !run.invalidated) session.challenge = this.challengeView(run);
    if (this.pause) {
      const { from: _from, ...pause } = this.pause;
      session.pause = pause;
    }
    let you: YouView | undefined;
    const p = participantId ? this.participant(participantId) : undefined;
    if (p) {
      const committed = run?.answers.get(p.participantId);
      you = {
        participantId: p.participantId,
        seat: p.seat,
        nickname: p.nickname,
        nicknameNotice: p.nicknameNotice,
        vote: p.vote,
        receipt: committed?.receipt,
        committed: committed?.payload,
        draft: run?.drafts.get(p.participantId),
        pending: run && !committed ? run.pending.get(p.participantId)?.payload : undefined,
        lastPoints: run?.closed ? p.lastPoints : undefined,
      };
    }
    return { session, you };
  }

  private challengeView(run: ChallengeRun): ChallengeView {
    return {
      challengeId: run.challengeId,
      mode: run.mode,
      number: run.number,
      of: run.of,
      tiebreak: run.tiebreak,
      startAt: run.startAt,
      deadlineAt: run.deadlineAt,
      closed: run.closed,
      data: this.o.engines[run.game].publicData(run, this.o.clock.now(), this.seatOf),
    };
  }

  // ---------- entry ----------

  /** `preferredSeat`: someone coming back for another match keeps their letter and marker when it is free. */
  join(nickname: string, preferredSeat?: SeatIndex): { ok: true; participant: Participant } | { ok: false; code: RejectCode; message: string } {
    if (this.isTerminal()) return { ok: false, code: 'session-ended', message: 'esta rodada já terminou.' };
    if (this.phase !== 'lobby') return { ok: false, code: 'join-closed', message: 'o grupo desta rodada já fechou.' };
    if (!this.eligibleGames.length) return { ok: false, code: 'not-eligible', message: 'nenhum jogo tem conteúdo liberado.' };
    const free = (s: SeatIndex) => !this.participants.some((p) => p.seat === s);
    const seat = preferredSeat !== undefined && SEATS.includes(preferredSeat) && free(preferredSeat) ? preferredSeat : SEATS.find(free);
    if (seat === undefined || this.participants.length >= MAX_PLAYERS) {
      return { ok: false, code: 'full', message: 'a mesa já está completa.' };
    }
    const named = this.resolveNickname(nickname, seat);
    const participant: Participant = {
      participantId: randomUUID(),
      seat,
      ...named,
      token: randomBytes(24).toString('base64url'),
      connected: true,
      score: 0,
      tiebreakScore: 0,
    };
    this.participants.push(participant);
    this.participants.sort((a, b) => a.seat - b.seat);
    this.touch();
    return { ok: true, participant };
  }

  /** Nicknames are public labels, never keys. Duplicates and invalid names get the seat fallback. */
  private resolveNickname(raw: string, seat: SeatIndex, self?: Participant) {
    const check = checkNickname(raw);
    const taken = this.participants.some((p) => p !== self && p.nicknameKey === check.key);
    if (check.ok && !taken) return { nickname: check.display, nicknameKey: check.key, nicknameNotice: undefined };
    const fallback = fallbackNickname(seat);
    return { nickname: fallback, nicknameKey: checkNickname(fallback).key, nicknameNotice: check.ok ? ('duplicate' as const) : ('invalid' as const) };
  }

  // ---------- connections ----------

  participantConnection(participantId: string, connected: boolean): void {
    const p = this.participant(participantId);
    if (!p || p.connected === connected) return;
    p.connected = connected;
    if (connected) this.clearGrace(participantId);
    else this.startGraceIfAffected(participantId);
    this.holdLobbySeat(p);
    this.reconsiderResume();
    // A full table whose last person comes back starts by itself.
    if (connected) this.maybeAutoStart();
    this.touch();
  }

  /**
   * A dropped connection only threatens fairness while a challenge is open and
   * the person still has something to do. A short blip inside the grace period
   * changes nothing. A screen that drops changes nothing at all: every phone
   * shows the whole match.
   */
  private startGraceIfAffected(key: string): void {
    const run = this.challenge;
    if (this.phase !== 'active' || !run || run.closed) return;
    if (!run.inPlay.includes(key) || run.answers.has(key)) return;
    this.clearGrace(key);
    this.graceTimers.set(key, this.o.clock.setTimeout(() => {
      this.graceTimers.delete(key);
      const seat = this.participant(key)?.seat;
      this.pauseMatch('connection', seat === undefined ? [] : [seat]);
    }, this.o.timings.disconnectGrace));
  }

  /**
   * In the lobby a seat is only a promise: one whose phone stays away longer than
   * lobbyGrace is freed, so nobody who walked off can hold the table. A screen lock
   * or a reload shorter than that keeps it.
   */
  private holdLobbySeat(p: Participant): void {
    const handle = this.lobbyTimers.get(p.participantId);
    if (handle !== undefined) this.o.clock.clearTimeout(handle);
    this.lobbyTimers.delete(p.participantId);
    if (p.connected || this.phase !== 'lobby') return;
    this.lobbyTimers.set(p.participantId, this.o.clock.setTimeout(() => {
      this.lobbyTimers.delete(p.participantId);
      if (this.phase !== 'lobby' || p.connected || !this.participant(p.participantId)) return;
      this.removeParticipant(p, 'removed');
      // The ones still here may now be a full table, or enough to start.
      this.maybeAutoStart();
      this.touch();
    }, this.o.timings.lobbyGrace));
  }

  private clearGrace(key: string): void {
    const handle = this.graceTimers.get(key);
    if (handle !== undefined) this.o.clock.clearTimeout(handle);
    this.graceTimers.delete(key);
  }

  // ---------- commands ----------

  command(actor: Actor, eventId: string, cmd: Command): Reply {
    const cacheKey = `${actor.participantId}:${eventId}`;
    const cached = this.replies.get(cacheKey);
    if (cached) return cached;
    const reply = this.apply(actor, eventId, cmd);
    this.replies.set(cacheKey, reply);
    if (this.replies.size > 500) this.replies.delete(this.replies.keys().next().value!);
    return reply;
  }

  private apply(actor: Actor, eventId: string, cmd: Command): Reply {
    const ok = (receipt?: Receipt): Reply => ({ t: 'reply', eventId, ok: true, receipt });
    const no = (code: RejectCode, message: string): Reply => ({ t: 'reply', eventId, ok: false, code, message });

    if (this.isTerminal()) return no('session-ended', 'esta rodada já terminou.');

    {
      const p = this.participant(actor.participantId);
      if (!p) return no('unauthorized', 'esta vaga não existe mais.');
      switch (cmd.c) {
        case 'rename': {
          if (this.phase !== 'lobby') return no('wrong-phase', 'o apelido só muda antes do grupo fechar.');
          const check = checkNickname(cmd.nickname);
          if (!check.ok) return no('bad-request', 'apelido inválido.');
          if (this.participants.some((o) => o !== p && o.nicknameKey === check.key)) return no('bad-request', 'esse apelido já está na mesa.');
          Object.assign(p, { nickname: check.display, nicknameKey: check.key, nicknameNotice: undefined });
          this.touch();
          return ok();
        }
        case 'leave':
          // A queued exit must still have the consequence the person saw in the sheet.
          if (cmd.from && leaveImpact(cmd.from) !== leaveImpact(this.phase)) return no('wrong-phase', 'a rodada mudou.');
          this.leave(p);
          return ok();
        case 'vote': {
          if (this.phase !== 'voting' || !this.vote || this.vote.closed) return no('wrong-phase', 'a votação está fechada.');
          if (!this.vote.eligible.includes(cmd.gameId)) return no('not-eligible', 'esse jogo não está disponível agora.');
          p.vote = cmd.gameId;
          if (this.participants.every((o) => o.vote)) this.closeVote();
          this.touch();
          return ok();
        }
        case 'start':
          return this.lock(eventId);
        case 'ack':
          return this.ack(p.participantId, cmd.challengeId) ? ok() : no('stale-challenge', 'esse desafio não está sendo preparado.');
        case 'commit':
          return this.commit(p, eventId, cmd.challengeId, cmd.payload);
        case 'draft':
          return this.draft(p, eventId, cmd.challengeId, cmd.placements, cmd.payload);
        default:
          return no('bad-request', 'comando desconhecido.');
      }
    }
  }

  private leave(p: Participant, reason: Reset['reason'] = 'session-ended'): void {
    if (this.phase === 'lobby') {
      this.removeParticipant(p, reason);
    } else if (this.phase === 'voting' || this.phase === 'ready') {
      this.removeParticipant(p, reason);
      this.backToLobby();
    } else if (MATCH_PHASES.has(this.phase) || this.phase === 'paused') {
      // No victory by forfeit: an abandoned match ends without a winner for everyone.
      this.cancel('participant-left');
    }
    this.touch();
  }

  private removeParticipant(p: Participant, reason: Reset['reason']): void {
    this.participants = this.participants.filter((o) => o !== p);
    this.clearGrace(p.participantId);
    const handle = this.lobbyTimers.get(p.participantId);
    if (handle !== undefined) this.o.clock.clearTimeout(handle);
    this.lobbyTimers.delete(p.participantId);
    this.o.revoke(p.participantId, reason);
  }

  // ---------- lobby → voting → ready ----------

  private lock(eventId: string): Reply {
    const no = (code: RejectCode, message: string): Reply => ({ t: 'reply', eventId, ok: false, code, message });
    if (this.phase !== 'lobby') return no('wrong-phase', 'o grupo já está fechado.');
    if (this.participants.length < MIN_PLAYERS) return no('need-players', `são precisos pelo menos ${MIN_PLAYERS} participantes.`);
    if (!this.participants.every((p) => p.connected)) return no('not-connected', 'alguém da mesa está desconectado.');
    const eligible = this.eligibleGames;
    if (!eligible.length) return no('not-eligible', 'nenhum jogo tem conteúdo liberado.');
    for (const handle of this.lobbyTimers.values()) this.o.clock.clearTimeout(handle);
    this.lobbyTimers.clear();
    this.phase = 'voting';
    this.vote = { eligible, deadlineAt: this.o.clock.now() + this.o.timings.voteWindow, closed: false };
    this.setTimer(this.o.timings.voteWindow, () => this.closeVote());
    this.touch();
    return { t: 'reply', eventId, ok: true };
  }

  private closeVote(): void {
    if (this.phase !== 'voting' || !this.vote || this.vote.closed) return;
    const tally = Object.fromEntries(GAME_IDS.map((g) => [g, 0])) as Record<GameId, number>;
    for (const p of this.participants) if (p.vote) tally[p.vote]++;
    const max = Math.max(...this.vote.eligible.map((g) => tally[g]));
    // Most votes wins; a tie is a uniform draw among the tied games only.
    // With no votes at all every eligible game is tied at zero.
    const tied = this.vote.eligible.filter((g) => tally[g] === max);
    const selected = tied[Math.floor(this.o.random() * tied.length)]!;
    Object.assign(this.vote, { closed: true, tally, selected, drawn: tied.length > 1 });
    this.game = selected;
    this.startIntro();
    this.touch();
  }

  /**
   * The vote already says everyone is here and choosing: no second confirmation.
   * How to play shows on stage and phones for introHold, then the match starts.
   * Someone who drops in the meantime is handled by the usual disconnection rules.
   */
  private startIntro(): void {
    this.phase = 'ready';
    this.readyDeadlineAt = this.o.clock.now() + this.o.timings.introHold;
    this.setTimer(this.o.timings.introHold, () => {
      if (this.phase === 'ready') this.startMatch();
    });
  }

  /** A full table starts by itself. */
  maybeAutoStart(): void {
    if (this.phase !== 'lobby') return;
    if (this.participants.length < MAX_PLAYERS || !this.participants.every((p) => p.connected)) return;
    this.lock(randomUUID());
  }

  /** Someone left before the start: reopen seats and clear the votes. */
  private backToLobby(): void {
    this.clearTimer();
    this.phase = 'lobby';
    this.vote = undefined;
    this.game = undefined;
    this.readyDeadlineAt = undefined;
    for (const p of this.participants) {
      p.vote = undefined;
      this.holdLobbySeat(p);
    }
  }

  // ---------- the match ----------

  private startMatch(): void {
    const game = this.game!;
    this.clearTimer();
    this.matchSeats = new Map(this.participants.map(p => [p.participantId, p.seat]));
    this.regularTotal = regularRoundCount(game, this.o.cardsCount);
    if (game === 'cards') {
      const eligible = this.o.engines.cards.entries().filter(entry => this.o.allowedContent.has(entry.status));
      this.drawCard = this.o.cardDealer.deal(eligible.map(entry => entry.id));
    }
    this.stageOfRounds = 'regular';
    this.prepareNext('regular');
  }

  private pick(preference: Pool[]): string | undefined {
    const entries = this.o.engines[this.game!].entries().filter((e) => this.o.allowedContent.has(e.status) && !this.usedContent.has(e.id));
    for (const pool of preference) {
      const candidates = entries.filter((e) => e.pool === pool);
      if (candidates.length) return candidates[Math.floor(this.o.random() * candidates.length)]!.id;
    }
    return undefined;
  }

  private prepareNext(mode: ChallengeMode): void {
    const tiebreak = this.stageOfRounds === 'tiebreak';
    const preference: Pool[] =
      mode === 'replacement' ? ['reserve', tiebreak ? 'tiebreak' : 'regular', tiebreak ? 'regular' : 'tiebreak']
      : tiebreak ? ['tiebreak', 'reserve', 'regular'] : ['regular', 'reserve'];
    if (this.game === 'cards' && !this.drawCard) return this.resolutionFailed('missing-deck');
    const contentId = this.drawCard ? this.drawCard() : this.pick(preference);
    if (contentId === undefined) {
      if (mode === 'tiebreak') return this.finishDraw('extra-content-exhausted');
      this.cancel('no-content');
      return;
    }
    if (!contentId || this.usedContent.has(contentId)) return this.resolutionFailed('invalid-content');
    this.usedContent.add(contentId);
    const inPlay = tiebreak ? [...this.tiebreakGroup] : this.participants.map((p) => p.participantId);
    for (const p of this.participants) p.lastPoints = undefined;
    this.challenge = {
      challengeId: randomUUID(),
      game: this.game!,
      contentId,
      mode,
      tiebreak,
      number: tiebreak ? this.tiebreakDone + 1 : this.regularDone + 1,
      of: tiebreak ? MAX_TIEBREAKS_BY_GAME[this.game!] : this.regularTotal,
      inPlay,
      marks: {},
      answers: new Map(),
      drafts: new Map(),
      pending: new Map(),
      closed: false,
      invalidated: false,
    };
    this.enterPreparing();
  }

  /**
   * Assets must be ready on every phone in play before any clock starts. Screens
   * load on their own: a slow or absent screen never holds the table.
   */
  private enterPreparing(): void {
    const run = this.challenge!;
    this.phase = 'preparing';
    this.pendingAcks = new Set(run.inPlay);
    this.setTimer(this.o.timings.preloadTimeout, () => {
      const missing = [...this.pendingAcks].map((pid) => this.participant(pid)?.seat).filter((s): s is SeatIndex => s !== undefined);
      this.pauseMatch('assets', missing);
    });
    this.touch();
  }

  private ack(key: string, challengeId: string): boolean {
    const run = this.challenge;
    if (!run || run.challengeId !== challengeId) return false;
    if (this.phase !== 'preparing') return true;
    this.pendingAcks.delete(key);
    if (this.pendingAcks.size === 0) this.activate();
    this.touch();
    return true;
  }

  private activate(): void {
    const run = this.challenge!;
    const engine = this.o.engines[run.game];
    const startAt = this.o.clock.now() + this.o.timings.leadIn;
    engine.schedule(run, startAt, this.o.timings);
    this.phase = 'active';
    this.setTimer(run.deadlineAt! - this.o.clock.now(), () => this.closeChallenge());
    // Clients follow the timestamps, but a fresh snapshot when something is disclosed or
    // answers open keeps every surface on the same revision even if a device clock drifts,
    // and is the only way the change or the order reaches anyone.
    this.clearBoundary();
    const instants = new Set([startAt, engine.answersOpenAt(run), ...engine.disclosures(run)]);
    // A timer may fire a moment before the clock reads its instant (timers and the wall
    // clock round differently); then the view would still hide what it should show, and
    // nothing else might send it. Such a timer waits out the rest before the snapshot.
    const at = (instant: number) => {
      const wait = instant - this.o.clock.now();
      if (wait > 0) this.boundaryTimers.push(this.o.clock.setTimeout(() => at(instant), wait));
      else this.touch();
    };
    for (const instant of [...instants].sort((a, b) => a - b)) {
      if (Number.isFinite(instant) && instant > this.o.clock.now()) at(instant);
    }
  }

  private commit(p: Participant, eventId: string, challengeId: string, payload: AnswerPayload): Reply {
    const no = (code: RejectCode, message: string): Reply => ({ t: 'reply', eventId, ok: false, code, message });
    const run = this.challenge;
    if (!run || run.challengeId !== challengeId) return no('stale-challenge', 'essa resposta é de um desafio que já passou.');
    if (!run.inPlay.includes(p.participantId)) return no('not-in-play', 'você não está neste desafio.');
    const existing = run.answers.get(p.participantId);
    const engine = this.o.engines[run.game];
    const valid = engine.validate(run, payload);
    if (existing) {
      // The first valid confirmation is final. An identical retransmission gets the same receipt.
      if (valid && valid.key === existing.key) return { t: 'reply', eventId, ok: true, receipt: existing.receipt };
      return no('already-committed', 'sua resposta já estava registrada.');
    }
    if (this.phase !== 'active' || run.closed) return no(run.closed ? 'deadline' : 'wrong-phase', run.closed ? 'o tempo já tinha acabado.' : 'ainda não é hora de responder.');
    const now = this.o.clock.now();
    if (now < engine.answersOpenAt(run)) return no('wrong-phase', 'ainda não é hora de responder.');
    if (now > run.deadlineAt!) return no('deadline', 'o tempo já tinha acabado.');
    if (!valid) return no('invalid-answer', 'resposta incompleta.');
    const receipt: Receipt = { receiptId: randomUUID(), challengeId, receivedAt: now };
    run.answers.set(p.participantId, { ...valid, receipt });
    this.clearGrace(p.participantId);
    if (run.inPlay.every((pid) => run.answers.has(pid))) this.closeChallenge();
    this.touch();
    return { t: 'reply', eventId, ok: true, receipt };
  }

  /**
   * The answer as it stands. In every game, what stands when time runs out counts:
   * "done" only locks it earlier. Drafts are never shown to anyone else.
   */
  private draft(p: Participant, eventId: string, challengeId: string, placements: unknown, payload: unknown): Reply {
    const no = (code: RejectCode, message: string): Reply => ({ t: 'reply', eventId, ok: false, code, message });
    const run = this.challenge;
    if (!run || run.challengeId !== challengeId) return no('stale-challenge', 'esse desafio já passou.');
    const engine = this.o.engines[run.game];
    if (!run.inPlay.includes(p.participantId)) return no('not-in-play', 'você não está neste desafio.');
    if (run.answers.has(p.participantId)) return no('already-committed', 'sua resposta já estava travada.');
    const now = this.o.clock.now();
    if (this.phase !== 'active' || run.closed || now < engine.answersOpenAt(run) || now > run.deadlineAt!) return no('deadline', 'fora do tempo de resposta.');
    if (engine.acceptsDrafts && engine.validateDraft) {
      const clean = engine.validateDraft(run, placements);
      if (!clean) return no('invalid-answer', 'montagem inválida.');
      run.drafts.set(p.participantId, clean);
      return { t: 'reply', eventId, ok: true, draft: { challengeId, receivedAt: now, payload: { placements: clean } } };
    }
    if (run.game === 'cards' && payload && typeof payload === 'object' && 'pass' in payload) {
      return no('invalid-answer', 'passar uma carta exige confirmação.');
    }
    // Clearing a real text draft is accepted; malformed payloads must not erase it.
    if (run.game === 'cards' && typeof (payload as { guess?: unknown } | null)?.guess === 'string' && !(payload as { guess: string }).guess.trim()) {
      run.pending.delete(p.participantId);
      return { t: 'reply', eventId, ok: true, draft: { challengeId, receivedAt: now, payload: { guess: '' } } };
    }
    const valid = engine.validate(run, payload);
    if (!valid) {
      return no('invalid-answer', 'resposta incompleta.');
    }
    run.pending.set(p.participantId, { ...valid, at: now });
    return { t: 'reply', eventId, ok: true, draft: { challengeId, receivedAt: now, payload: valid.payload } };
  }

  private closeChallenge(): void {
    const run = this.challenge;
    if (!run || run.closed || this.phase !== 'active') return;
    const engine = this.o.engines[run.game];
    run.closed = true;
    // Time is up: an answer that stood but wasn't marked "done" counts as given.
    for (const pid of run.inPlay) {
      const pending = run.pending.get(pid);
      if (!run.answers.has(pid) && pending) {
        run.answers.set(pid, { payload: pending.payload, key: pending.key, receipt: { receiptId: randomUUID(), challengeId: run.challengeId, receivedAt: pending.at } });
      }
    }
    run.points = new Map();
    for (const pid of run.inPlay) {
      const p = this.participant(pid);
      const points = engine.score(run, pid);
      run.points.set(pid, points);
      if (!p) continue;
      p.lastPoints = points;
      if (run.tiebreak) p.tiebreakScore += points;
      else p.score += points;
    }
    for (const key of [...this.graceTimers.keys()]) this.clearGrace(key);
    this.clearBoundary();
    const now = this.o.clock.now();
    const lead = engine.revealLead(this.o.timings);
    if (lead) run.marks.flipEndsAt = now + lead;
    this.phase = 'reveal';
    this.revealUntil = now + lead + this.o.timings.revealHold;
    this.setTimer(this.revealUntil - now, () => this.afterReveal(run));
    this.touch();
  }

  private afterReveal(run: ChallengeRun): void {
    if (this.phase !== 'reveal' || this.challenge !== run || !run.closed || run.invalidated || this.result) return;
    if (run.tiebreak) this.tiebreakDone++;
    else this.regularDone++;
    if (this.regularDone < this.regularTotal) return this.prepareNext('regular');

    const ids = run.tiebreak ? this.tiebreakGroup : [...this.matchSeats.keys()];
    const candidates = this.candidates(ids);
    if (!candidates || run.inPlay.length !== ids.length || !ids.every(id => run.inPlay.includes(id))) {
      return this.resolutionFailed('invalid-contenders');
    }
    const points = (p: Participant) => run.tiebreak ? p.tiebreakScore : p.score;
    const best = Math.max(...candidates.map(points));
    const leaders = candidates.filter(p => points(p) === best);
    if (leaders.length === 1) {
      return this.finalize(leaders[0]!.seat, { method: run.tiebreak ? 'extra-score' : 'regular-score' });
    }

    this.stageOfRounds = 'tiebreak';
    this.tiebreakGroup = leaders.map(p => p.participantId);
    if (this.tiebreakDone >= MAX_TIEBREAKS_BY_GAME[run.game]) return this.finishDraw('extra-limit-reached');
    this.prepareNext('tiebreak');
  }

  // A seat orders the audit record. It never breaks a tie.
  private candidates(ids: string[]): Participant[] | undefined {
    if (ids.length < MIN_PLAYERS || ids.length > MAX_PLAYERS || new Set(ids).size !== ids.length) return;
    const players: Participant[] = [];
    for (const id of ids) {
      const p = this.participant(id);
      if (!p || this.matchSeats.get(id) !== p.seat || !SEATS.includes(p.seat)
        || !Number.isSafeInteger(p.score) || p.score < 0 || !Number.isSafeInteger(p.tiebreakScore) || p.tiebreakScore < 0) return;
      players.push(p);
    }
    if (new Set(players.map(p => p.seat)).size !== players.length) return;
    return players.sort((a, b) => a.seat - b.seat);
  }

  private resolutionFailed(problem: string): void {
    console.error('competition resolution failed', { sessionId: this.sessionId, problem });
    this.cancel('resolution-failed');
  }

  private finishDraw(drawReason: DrawReason): void {
    if (this.result || this.phase !== 'reveal') return;
    const players = this.candidates(this.tiebreakGroup);
    if (!players || this.regularTotal < 1 || this.regularDone !== this.regularTotal ||
      this.stageOfRounds !== 'tiebreak' || !this.challenge?.closed || this.challenge.invalidated) {
      return this.resolutionFailed('invalid-draw');
    }
    const seats = players.map(p => p.seat);
    const candidateSeats: CandidateSeats = seats.length === 2 ? [seats[0]!, seats[1]!] : [seats[0]!, seats[1]!, seats[2]!];
    let selectedIndex: number;
    try {
      selectedIndex = (this.o.finalDrawIndex ?? randomInt)(candidateSeats.length);
    } catch {
      return this.resolutionFailed('entropy-unavailable');
    }
    if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= candidateSeats.length) {
      return this.resolutionFailed('invalid-draw-index');
    }
    this.finalize(candidateSeats[selectedIndex]!, {
      method: 'final-draw', candidateSeats: Object.freeze(candidateSeats), drawReason, selectedIndex,
    });
  }

  private finalize(winnerSeat: SeatIndex, resolution: Resolution): void {
    if (this.result || this.phase !== 'reveal') return;
    this.clearTimer();
    const scores: FinalResult['scores'] = {};
    const tiebreakScores: FinalResult['tiebreakScores'] = {};
    for (const p of this.participants) {
      scores[p.seat] = p.score;
      if (this.tiebreakDone) tiebreakScores[p.seat] = p.tiebreakScore;
    }
    let resultId: string;
    try {
      resultId = randomUUID();
    } catch {
      return this.resolutionFailed('result-id-unavailable');
    }
    this.result = Object.freeze({
      resultId,
      game: this.game!,
      winnerSeat,
      resolution: Object.freeze(resolution),
      technicalDraw: false,
      tiebreaksUsed: this.tiebreakDone,
      scores: Object.freeze(scores),
      tiebreakScores: Object.freeze(tiebreakScores),
      finalizedAt: this.o.clock.now(),
    });
    // The winner is celebrated on every phone and screen. Whoever wants another match
    // takes a seat at the room's next table; this one closes by itself.
    this.phase = 'result';
    this.setTimer(this.o.timings.resultHold, () => this.close());
    this.touch();
  }

  // ---------- pause, resume, cancel ----------

  private pauseMatch(reason: PauseView['reason'], seats: SeatIndex[]): void {
    if (this.phase === 'paused' || this.isTerminal()) return;
    const from = this.phase;
    this.clearTimer();
    this.clearBoundary();
    let invalidated = false;
    const run = this.challenge;
    // An open challenge that someone could not fully play no longer counts for anyone.
    if (from === 'active' && run && !run.closed && !run.inPlay.every((pid) => run.answers.has(pid))) {
      run.invalidated = true;
      invalidated = true;
      this.failures++;
    }
    const now = this.o.clock.now();
    this.phase = 'paused';
    this.pause = {
      from, reason, seats, since: now, invalidated, giveUpAt: now + this.o.timings.abandonAfter,
      replacementsLeft: Math.max(0, MAX_REPLACEMENTS - this.failures),
    };
    if (this.failures > MAX_REPLACEMENTS) {
      this.cancel('failures');
      return;
    }
    // Nobody operates the stand: whoever doesn't come back in time ends the match for everyone.
    this.giveUpTimer = this.o.clock.setTimeout(() => {
      this.giveUpTimer = undefined;
      if (this.phase === 'paused') this.cancel('gone');
    }, this.o.timings.abandonAfter);
    this.reconsiderResume();
    this.touch();
  }

  private everyoneConnected(): boolean {
    const needed = this.challenge && this.pause && MATCH_PHASES.has(this.pause.from)
      ? this.challenge.inPlay
      : this.participants.map((p) => p.participantId);
    return needed.every((pid) => this.participant(pid)?.connected);
  }

  /** Automatic resume once everyone is back. */
  private reconsiderResume(): void {
    if (this.phase !== 'paused' || !this.pause) return;
    if (this.resumeTimer !== undefined) this.o.clock.clearTimeout(this.resumeTimer);
    this.resumeTimer = undefined;
    this.pause.resumeAt = undefined;
    if (!this.everyoneConnected()) return;
    this.pause.resumeAt = this.o.clock.now() + this.o.timings.resumeDelay;
    this.resumeTimer = this.o.clock.setTimeout(() => {
      this.resumeTimer = undefined;
      if (this.phase === 'paused' && this.everyoneConnected()) this.resume();
    }, this.o.timings.resumeDelay);
  }

  private resume(): void {
    const pause = this.pause!;
    this.pause = undefined;
    if (this.resumeTimer !== undefined) this.o.clock.clearTimeout(this.resumeTimer);
    this.resumeTimer = undefined;
    if (this.giveUpTimer !== undefined) this.o.clock.clearTimeout(this.giveUpTimer);
    this.giveUpTimer = undefined;
    switch (pause.from) {
      case 'voting':
        this.phase = 'voting';
        this.vote!.deadlineAt = this.o.clock.now() + this.o.timings.voteWindow;
        this.setTimer(this.o.timings.voteWindow, () => this.closeVote());
        break;
      case 'ready':
        // The introduction starts over after a pause, so nobody misses how to play.
        this.startIntro();
        break;
      case 'preparing':
        this.enterPreparing();
        break;
      case 'reveal':
        this.phase = 'reveal';
        this.afterReveal(this.challenge!);
        break;
      case 'active':
        if (this.challenge?.invalidated) {
          this.prepareNext('replacement');
        } else {
          // Everyone had already answered when the pause came: nothing was compromised.
          this.phase = 'active';
          this.closeChallenge();
        }
        break;
      default:
        this.phase = pause.from;
    }
    this.touch();
  }

  cancel(reason: NonNullable<SessionView['endedReason']>): void {
    if (this.isTerminal()) return;
    this.clearAllTimers();
    // A result already reached stays; anything still running ends here without a winner.
    if (this.phase === 'result') {
      this.close();
      return;
    }
    this.phase = 'cancelled';
    this.endedReason = reason;
    this.revokeAll();
    this.touch();
    this.o.ended?.();
  }

  /** Ends the session for good: credentials die, borrowed phones are free again. */
  close(): void {
    if (this.isTerminal()) return;
    this.clearAllTimers();
    this.phase = 'closed';
    this.endedReason = 'closed';
    this.revokeAll();
    this.touch();
    this.o.ended?.();
  }

  private revokeAll(): void {
    for (const p of this.participants) this.o.revoke(p.participantId, 'session-ended', this.endedReason);
  }

  // ---------- plumbing ----------

  private setTimer(ms: number, fn: () => void): void {
    this.clearTimer();
    const timer = this.o.clock.setTimeout(() => {
      if (this.timer !== timer) return;
      this.timer = undefined;
      fn();
    }, ms);
    this.timer = timer;
  }

  private clearTimer(): void {
    if (this.timer !== undefined) this.o.clock.clearTimeout(this.timer);
    this.timer = undefined;
  }

  private clearBoundary(): void {
    for (const handle of this.boundaryTimers) this.o.clock.clearTimeout(handle);
    this.boundaryTimers = [];
  }

  private clearAllTimers(): void {
    this.clearTimer();
    this.clearBoundary();
    if (this.resumeTimer !== undefined) this.o.clock.clearTimeout(this.resumeTimer);
    this.resumeTimer = undefined;
    if (this.giveUpTimer !== undefined) this.o.clock.clearTimeout(this.giveUpTimer);
    this.giveUpTimer = undefined;
    for (const key of [...this.graceTimers.keys()]) this.clearGrace(key);
    for (const handle of this.lobbyTimers.values()) this.o.clock.clearTimeout(handle);
    this.lobbyTimers.clear();
  }

  /** Every state change bumps the revision once; broadcasts are coalesced per tick. */
  private touch(): void {
    this.rev++;
    if (this.notifyQueued) return;
    this.notifyQueued = true;
    queueMicrotask(() => {
      this.notifyQueued = false;
      this.o.notify();
    });
  }

  /** Everyone seated, in seat order: who may follow into the room's next table. */
  seated(): readonly { participantId: string; seat: SeatIndex; nickname: string; connected: boolean }[] {
    return this.participants;
  }
}

export { shortCode };
