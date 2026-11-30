// One competition round on the stand: from the QR on the stage to the alfajor.
// The session is the referee. Clients send intentions; only this file decides
// phases, deadlines, which answers count, scores, results and awards.

import { randomBytes, randomUUID } from 'node:crypto';
import { checkNickname, containsBlocked } from '../src/shared/nickname.ts';
import type {
  AnswerPayload, AwardView, ChallengeMode, ChallengeView, Command, ContentStatus,
  PauseView, Receipt, RejectCode, Reply, Reset, ResultView, SessionPhase, SessionView, YouView,
} from '../src/shared/protocol.ts';
import {
  GAME_IDS, MAX_PLAYERS, MAX_REPLACEMENTS, MAX_TIEBREAKS, MIN_PLAYERS, regularRoundCount, type GameId,
} from '../src/shared/rules.ts';
import { fallbackNickname, MARKERS, SEATS, type SeatIndex } from '../src/shared/seats.ts';
import type { Timings } from '../src/shared/timings.ts';
import type { Clock } from './clock.ts';
import type { Pool } from './content/types.ts';
import type { Audience, ChallengeRun, GameEngine } from './games/types.ts';
import type { Ledger } from './ledger.ts';

export type Actor = { role: 'play'; participantId: string } | { role: 'stage' } | { role: 'ops' };

export interface SessionOptions {
  sessionId: string;
  joinCode: string;
  timings: Timings;
  cardsCount: number;
  engines: Record<GameId, GameEngine>;
  allowedContent: ReadonlySet<ContentStatus>;
  clock: Clock;
  ledger: Ledger;
  random: () => number;
  isStageConnected: () => boolean;
  notify: () => void;
  revoke: (participantId: string, reason: Reset['reason'], ended?: SessionView['endedReason']) => void;
  /** Told once, synchronously, when the round has ended for good (closed or cancelled). */
  ended?: () => void;
  /** Whether the table may start the round itself; the staff can turn it off. Default on. */
  selfStart?: () => boolean;
}

interface Participant {
  participantId: string;
  seat: SeatIndex;
  nickname: string;
  nicknameKey: string;
  nicknameNotice?: 'duplicate' | 'invalid';
  token: string;
  connected: boolean;
  ready: boolean;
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
  byOperator: boolean;
}

const MATCH_PHASES: ReadonlySet<SessionPhase> = new Set(['preparing', 'active', 'reveal']);
const TERMINAL: ReadonlySet<SessionPhase> = new Set(['closed', 'cancelled']);
const STAGE = 'stage';

// Round codes are read off a screen and typed by hand: letters only, without the ones
// that pass for each other or for digits (I/L/1, O/0, U/V), and never an offensive word.
const LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ';
// Device-swap codes are digits, so the same field tells the two apart.
const DIGITS = '0123456789';

function shortCode(length: number, alphabet = LETTERS): string {
  for (;;) {
    const bytes = randomBytes(length);
    const code = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
    if (!containsBlocked(code)) return code;
  }
}

export function swapCode(): string {
  return shortCode(8, DIGITS);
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
  private prize: SessionView['prize'];
  private reserved = false;

  private stageOfRounds: 'regular' | 'tiebreak' = 'regular';
  private regularDone = 0;
  private regularTotal = 0;
  private tiebreakDone = 0;
  private tiebreakGroup: string[] = [];
  private usedContent = new Set<string>();
  private challenge?: ChallengeRun;
  private pendingAcks = new Set<string>();
  private revealUntil?: number;
  private failures = 0;
  private pause?: PauseState;
  private result?: ResultView;
  private award?: AwardView;
  private endedReason?: SessionView['endedReason'];

  private timer: unknown;
  private boundaryTimer: unknown;
  private resumeTimer: unknown;
  private graceTimers = new Map<string, unknown>();
  private replies = new Map<string, Reply>();
  private notifyQueued = false;

  constructor(options: SessionOptions) {
    this.o = options;
    this.sessionId = options.sessionId;
    this.joinCode = options.joinCode;
    const prospect = options.ledger.prospect();
    this.prize = prospect.prized ? { mode: 'prized' } : { mode: 'unprized', reason: prospect.reason };
  }

  // ---------- reading ----------

  get revision(): number {
    return this.rev;
  }

  isTerminal(): boolean {
    return TERMINAL.has(this.phase);
  }

  get joinOpen(): boolean {
    return this.phase === 'lobby' && this.participants.length < MAX_PLAYERS;
  }

  participant(participantId: string): Participant | undefined {
    return this.participants.find((p) => p.participantId === participantId);
  }

  checkToken(participantId: string, token: string): boolean {
    const p = this.participant(participantId);
    return !!p && p.token === token && !this.isTerminal();
  }

  seatOf = (participantId: string): SeatIndex | undefined => this.participant(participantId)?.seat;

  view(audience: Audience, participantId?: string): { session: SessionView; you?: YouView } {
    // Before the roster is locked the prize condition follows stock and settings live,
    // so the lobby always announces what would happen if the group started now.
    if (this.phase === 'lobby') {
      const prospect = this.o.ledger.prospect();
      this.prize = prospect.prized ? { mode: 'prized' } : { mode: 'unprized', reason: prospect.reason };
    }
    const run = this.challenge;
    const session: SessionView = {
      sessionId: this.sessionId,
      rev: this.rev,
      phase: this.phase,
      pausedFrom: this.pause?.from,
      joinOpen: this.joinOpen,
      seats: this.participants.map((p) => ({
        seat: p.seat,
        participantId: p.participantId,
        nickname: p.nickname,
        connected: p.connected,
        ready: p.ready,
        voted: p.vote !== undefined,
        inPlay: run ? run.inPlay.includes(p.participantId) : true,
        committed: run ? run.answers.has(p.participantId) : false,
        loading: this.phase === 'preparing' && this.pendingAcks.has(p.participantId),
        score: p.score,
        tiebreakScore: p.tiebreakScore,
      })),
      stageLoading: this.phase === 'preparing' && this.pendingAcks.has(STAGE),
      prize: this.prize,
      selfStart: this.selfStart(),
      contentStatus: this.o.allowedContent.has('development') ? 'development' : 'approved',
      timings: this.o.timings,
      game: this.game,
      rounds: this.game ? regularRoundCount(this.game, this.o.cardsCount) : undefined,
      revealUntil: this.phase === 'reveal' ? this.revealUntil : undefined,
      readyDeadlineAt: this.phase === 'ready' ? this.readyDeadlineAt : undefined,
      result: this.result,
      award: this.award,
      endedReason: this.endedReason,
    };
    if (this.vote) {
      // Votes stay private until the vote closes; only who has voted is public.
      session.vote = { eligible: this.vote.eligible, deadlineAt: this.vote.deadlineAt, closed: this.vote.closed };
      if (this.vote.closed) Object.assign(session.vote, { tally: this.vote.tally, selected: this.vote.selected, drawn: this.vote.drawn });
    }
    if (run && !run.invalidated) session.challenge = this.challengeView(run, audience);
    if (this.pause) {
      const { from: _from, byOperator: _by, ...pause } = this.pause;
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

  private challengeView(run: ChallengeRun, audience: Audience): ChallengeView {
    return {
      challengeId: run.challengeId,
      mode: run.mode,
      number: run.number,
      of: run.of,
      tiebreak: run.tiebreak,
      startAt: run.startAt,
      deadlineAt: run.deadlineAt,
      closed: run.closed,
      data: this.o.engines[run.game].publicData(run, audience, this.seatOf),
    };
  }

  // ---------- entry ----------

  join(nickname: string): { ok: true; participant: Participant } | { ok: false; code: RejectCode; message: string } {
    if (this.isTerminal()) return { ok: false, code: 'session-ended', message: 'Esta rodada já terminou.' };
    if (this.phase !== 'lobby') return { ok: false, code: 'join-closed', message: 'O grupo desta rodada já fechou.' };
    const seat = SEATS.find((s) => !this.participants.some((p) => p.seat === s));
    if (seat === undefined || this.participants.length >= MAX_PLAYERS) {
      return { ok: false, code: 'full', message: 'A mesa já está completa.' };
    }
    const named = this.resolveNickname(nickname, seat);
    const participant: Participant = {
      participantId: randomUUID(),
      seat,
      ...named,
      token: randomBytes(24).toString('base64url'),
      connected: true,
      ready: false,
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

  /** Device handover: the seat keeps everything, the old credential stops working. */
  rotateCredential(participantId: string): string | undefined {
    const p = this.participant(participantId);
    if (!p || this.isTerminal()) return undefined;
    p.token = randomBytes(24).toString('base64url');
    this.o.revoke(participantId, 'replaced');
    this.touch();
    return p.token;
  }

  // ---------- connections ----------

  participantConnection(participantId: string, connected: boolean): void {
    const p = this.participant(participantId);
    if (!p || p.connected === connected) return;
    p.connected = connected;
    if (connected) this.clearGrace(participantId);
    else this.startGraceIfAffected(participantId);
    this.reconsiderResume();
    // A full table whose last person comes back starts by itself.
    if (connected) this.maybeAutoStart();
    this.touch();
  }

  stageConnection(connected: boolean): void {
    if (connected) this.clearGrace(STAGE);
    else this.startGraceIfAffected(STAGE);
    this.reconsiderResume();
    this.touch();
  }

  /**
   * A dropped connection only threatens fairness while a challenge is open and
   * the person (or the stage everyone watches) still has something to do.
   * A short blip inside the grace period changes nothing.
   */
  private startGraceIfAffected(key: string): void {
    const run = this.challenge;
    if (this.phase !== 'active' || !run || run.closed) return;
    if (key !== STAGE && (!run.inPlay.includes(key) || run.answers.has(key))) return;
    if (key === STAGE && run.inPlay.every((pid) => run.answers.has(pid))) return;
    this.clearGrace(key);
    this.graceTimers.set(key, this.o.clock.setTimeout(() => {
      this.graceTimers.delete(key);
      const seat = key === STAGE ? undefined : this.participant(key)?.seat;
      this.pauseMatch(key === STAGE ? 'stage' : 'connection', seat === undefined ? [] : [seat], false);
    }, this.o.timings.disconnectGrace));
  }

  private clearGrace(key: string): void {
    const handle = this.graceTimers.get(key);
    if (handle !== undefined) this.o.clock.clearTimeout(handle);
    this.graceTimers.delete(key);
  }

  // ---------- commands ----------

  command(actor: Actor, eventId: string, cmd: Command): Reply {
    const cacheKey = `${actor.role === 'play' ? actor.participantId : actor.role}:${eventId}`;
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

    if (this.isTerminal() && cmd.c !== 'deliver' && cmd.c !== 'decline' && cmd.c !== 'not-collected') {
      return no('session-ended', 'Esta rodada já terminou.');
    }

    if (actor.role === 'play') {
      const p = this.participant(actor.participantId);
      if (!p) return no('unauthorized', 'Esta vaga não existe mais.');
      switch (cmd.c) {
        case 'rename': {
          if (this.phase !== 'lobby') return no('wrong-phase', 'O apelido só muda antes do grupo fechar.');
          const check = checkNickname(cmd.nickname);
          if (!check.ok) return no('bad-request', 'Apelido inválido.');
          if (this.participants.some((o) => o !== p && o.nicknameKey === check.key)) return no('bad-request', 'Esse apelido já está na mesa.');
          Object.assign(p, { nickname: check.display, nicknameKey: check.key, nicknameNotice: undefined });
          this.touch();
          return ok();
        }
        case 'leave':
          this.leave(p);
          return ok();
        case 'vote': {
          if (this.phase !== 'voting' || !this.vote || this.vote.closed) return no('wrong-phase', 'A votação está fechada.');
          if (!this.vote.eligible.includes(cmd.gameId)) return no('not-eligible', 'Esse jogo não está disponível agora.');
          p.vote = cmd.gameId;
          if (this.participants.every((o) => o.vote)) this.closeVote();
          this.touch();
          return ok();
        }
        case 'ready': {
          // Older phones still send it; the introduction runs on its own clock.
          if (this.phase !== 'ready') return no('wrong-phase', 'Não é hora de confirmar.');
          p.ready = true;
          this.touch();
          return ok();
        }
        case 'start':
          if (!this.selfStart()) return no('wrong-phase', 'A equipe começa esta rodada.');
          return this.lock(eventId);
        case 'ack':
          return this.ack(p.participantId, cmd.challengeId) ? ok() : no('stale-challenge', 'Esse desafio não está sendo preparado.');
        case 'commit':
          return this.commit(p, eventId, cmd.challengeId, cmd.payload);
        case 'draft':
          return this.draft(p, eventId, cmd.challengeId, cmd.placements, cmd.payload);
        default:
          return no('bad-request', 'Comando desconhecido.');
      }
    }

    if (actor.role === 'stage') {
      if (cmd.c !== 'ack') return no('bad-request', 'Comando desconhecido.');
      return this.ack(STAGE, cmd.challengeId) ? ok() : no('stale-challenge', 'Esse desafio não está sendo preparado.');
    }

    switch (cmd.c) {
      case 'lock':
        return this.lock(eventId);
      case 'remove': {
        const p = this.participants.find((o) => o.seat === cmd.seat);
        if (!p) return no('bad-request', 'Essa vaga está vazia.');
        if (!['lobby', 'voting', 'ready'].includes(this.phase)) return no('wrong-phase', 'Durante a disputa, cancele a partida.');
        this.leave(p, 'removed');
        return ok();
      }
      case 'pause':
        if (!['voting', 'ready', 'preparing', 'active', 'reveal'].includes(this.phase)) return no('wrong-phase', 'Não há o que suspender agora.');
        this.pauseMatch('operator', [], true);
        return ok();
      case 'resume':
        if (this.phase !== 'paused') return no('wrong-phase', 'A partida não está suspensa.');
        if (!this.everyoneConnected()) return no('not-connected', 'Ainda falta alguém conectar.');
        this.resume();
        return ok();
      case 'cancel':
        this.cancel('operator');
        return ok();
      case 'deliver':
        return this.deliver(eventId);
      case 'decline':
      case 'not-collected':
        return this.closeAward(eventId, cmd.c === 'decline' ? 'declined' : 'not-collected', cmd.c === 'decline' ? cmd.reason : 'não retirado');
      default:
        return no('bad-request', 'Comando desconhecido.');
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
    this.o.revoke(p.participantId, reason);
  }

  // ---------- lobby → voting → ready ----------

  private lock(eventId: string): Reply {
    const no = (code: RejectCode, message: string): Reply => ({ t: 'reply', eventId, ok: false, code, message });
    if (this.phase !== 'lobby') return no('wrong-phase', 'O grupo já está fechado.');
    if (this.participants.length < MIN_PLAYERS) return no('need-players', `São precisos pelo menos ${MIN_PLAYERS} participantes.`);
    if (!this.participants.every((p) => p.connected)) return no('not-connected', 'Alguém da mesa está desconectado.');
    const eligible = this.eligibleGames();
    if (!eligible.length) return no('not-eligible', 'Nenhum jogo tem conteúdo liberado.');
    // The reservation is taken when the group closes, the moment the prize condition
    // is announced to them, so what they were told before voting still holds at the start.
    const prospect = this.o.ledger.prospect();
    this.prize = prospect.prized ? { mode: 'prized' } : { mode: 'unprized', reason: prospect.reason };
    if (this.prize.mode === 'prized') {
      this.reserved = this.o.ledger.reserve(this.sessionId);
      if (!this.reserved) this.prize = { mode: 'unprized', reason: 'no-stock' };
    }
    this.o.ledger.roundOpened(this.sessionId, this.participants.length, this.prize.mode === 'prized');
    this.phase = 'voting';
    this.vote = { eligible, deadlineAt: this.o.clock.now() + this.o.timings.voteWindow, closed: false };
    this.setTimer(this.o.timings.voteWindow, () => this.closeVote());
    this.touch();
    return { t: 'reply', eventId, ok: true };
  }

  private eligibleGames(): GameId[] {
    return GAME_IDS.filter((game) => {
      const needed = regularRoundCount(game, this.o.cardsCount);
      const usable = this.o.engines[game].entries().filter((e) => e.pool === 'regular' && this.o.allowedContent.has(e.status));
      return usable.length >= needed;
    });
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

  private selfStart(): boolean {
    return this.o.selfStart?.() ?? true;
  }

  /** A full table starts by itself when the staff lets the table start. */
  maybeAutoStart(): void {
    if (this.phase !== 'lobby' || !this.selfStart()) return;
    if (this.participants.length < MAX_PLAYERS || !this.participants.every((p) => p.connected)) return;
    this.lock(randomUUID());
  }

  /** Someone left or didn't confirm before the start: reopen seats, clear votes and readiness. */
  private backToLobby(): void {
    this.clearTimer();
    this.o.ledger.roundClosed(this.sessionId, 'back-to-lobby');
    this.phase = 'lobby';
    this.vote = undefined;
    this.game = undefined;
    this.readyDeadlineAt = undefined;
    for (const p of this.participants) {
      p.vote = undefined;
      p.ready = false;
    }
    if (this.reserved) {
      this.o.ledger.release(this.sessionId);
      this.reserved = false;
    }
  }

  // ---------- the match ----------

  private startMatch(): void {
    const game = this.game!;
    this.clearTimer();
    this.regularTotal = regularRoundCount(game, this.o.cardsCount);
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
    const contentId = this.pick(preference);
    if (!contentId) {
      this.cancel('no-content');
      return;
    }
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
      of: tiebreak ? MAX_TIEBREAKS : this.regularTotal,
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

  /** Assets must be ready on every phone in play and on the stage before any clock starts. */
  private enterPreparing(): void {
    const run = this.challenge!;
    this.phase = 'preparing';
    this.pendingAcks = new Set([...run.inPlay, STAGE]);
    this.setTimer(this.o.timings.preloadTimeout, () => {
      const missing = [...this.pendingAcks].filter((k) => k !== STAGE).map((pid) => this.participant(pid)?.seat).filter((s): s is SeatIndex => s !== undefined);
      this.pauseMatch('assets', missing, false);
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
    // Clients follow the timestamps, but a fresh snapshot when answers open keeps
    // every surface on the same revision even if a device clock drifts.
    const opensAt = engine.answersOpenAt(run);
    this.clearBoundary();
    if (opensAt > startAt) this.boundaryTimer = this.o.clock.setTimeout(() => this.touch(), opensAt - this.o.clock.now());
  }

  private commit(p: Participant, eventId: string, challengeId: string, payload: AnswerPayload): Reply {
    const no = (code: RejectCode, message: string): Reply => ({ t: 'reply', eventId, ok: false, code, message });
    const run = this.challenge;
    if (!run || run.challengeId !== challengeId) return no('stale-challenge', 'Essa resposta é de um desafio que já passou.');
    if (!run.inPlay.includes(p.participantId)) return no('not-in-play', 'Você não está neste desafio.');
    const existing = run.answers.get(p.participantId);
    const engine = this.o.engines[run.game];
    const valid = engine.validate(run, payload);
    if (existing) {
      // The first valid confirmation is final. An identical retransmission gets the same receipt.
      if (valid && valid.key === existing.key) return { t: 'reply', eventId, ok: true, receipt: existing.receipt };
      return no('already-committed', 'Sua resposta já estava registrada.');
    }
    if (this.phase !== 'active' || run.closed) return no(run.closed ? 'deadline' : 'wrong-phase', run.closed ? 'O tempo já tinha acabado.' : 'Ainda não é hora de responder.');
    const now = this.o.clock.now();
    if (now < engine.answersOpenAt(run)) return no('wrong-phase', 'Ainda não é hora de responder.');
    if (now > run.deadlineAt!) return no('deadline', 'O tempo já tinha acabado.');
    if (!valid) return no('invalid-answer', 'Resposta incompleta.');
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
    if (!run || run.challengeId !== challengeId) return no('stale-challenge', 'Esse desafio já passou.');
    const engine = this.o.engines[run.game];
    if (!run.inPlay.includes(p.participantId)) return no('not-in-play', 'Você não está neste desafio.');
    if (run.answers.has(p.participantId)) return no('already-committed', 'Sua resposta já estava travada.');
    const now = this.o.clock.now();
    if (this.phase !== 'active' || run.closed || now < engine.answersOpenAt(run) || now > run.deadlineAt!) return no('deadline', 'Fora do tempo de resposta.');
    if (engine.acceptsDrafts && engine.validateDraft) {
      const clean = engine.validateDraft(run, placements);
      if (!clean) return no('invalid-answer', 'Montagem inválida.');
      run.drafts.set(p.participantId, clean);
      return { t: 'reply', eventId, ok: true };
    }
    const valid = engine.validate(run, payload);
    if (!valid) {
      // An emptied answer is no answer.
      run.pending.delete(p.participantId);
      return no('invalid-answer', 'Resposta incompleta.');
    }
    run.pending.set(p.participantId, { ...valid, at: now });
    return { t: 'reply', eventId, ok: true };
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
    this.setTimer(this.revealUntil - now, () => this.afterReveal());
    this.touch();
  }

  private afterReveal(): void {
    const run = this.challenge!;
    if (run.tiebreak) this.tiebreakDone++;
    else this.regularDone++;

    if (this.stageOfRounds === 'regular') {
      if (this.regularDone < this.regularTotal) return this.prepareNext('regular');
      const all = this.participants.map((p) => p.participantId);
      const leaders = this.leaders(all, (p) => p.score);
      if (leaders.length === 1) return this.finalize(leaders[0]!);
      // Only the tied leaders play extras; everyone else is out of contention.
      this.stageOfRounds = 'tiebreak';
      this.tiebreakGroup = leaders;
      return this.prepareNext('tiebreak');
    }
    const leaders = this.leaders(this.tiebreakGroup, (p) => p.tiebreakScore);
    if (leaders.length === 1) return this.finalize(leaders[0]!);
    if (this.tiebreakDone >= MAX_TIEBREAKS) return this.finalize(null);
    this.tiebreakGroup = leaders;
    this.prepareNext('tiebreak');
  }

  private leaders(ids: string[], value: (p: Participant) => number): string[] {
    const scored = ids.map((id) => ({ id, v: value(this.participant(id)!) }));
    const max = Math.max(...scored.map((s) => s.v));
    return scored.filter((s) => s.v === max).map((s) => s.id);
  }

  // ---------- result and award ----------

  private finalize(winnerId: string | null): void {
    this.clearTimer();
    const now = this.o.clock.now();
    const winner = winnerId ? this.participant(winnerId) : undefined;
    const scores: ResultView['scores'] = {};
    const tiebreakScores: ResultView['tiebreakScores'] = {};
    for (const p of this.participants) {
      scores[p.seat] = p.score;
      if (this.tiebreakDone) tiebreakScores[p.seat] = p.tiebreakScore;
    }
    this.result = {
      resultId: randomUUID(),
      game: this.game!,
      winnerSeat: winner ? winner.seat : null,
      technicalDraw: !winner,
      tiebreaksUsed: this.tiebreakDone,
      scores,
      tiebreakScores,
      finalizedAt: now,
    };
    this.o.ledger.roundClosed(this.sessionId, winner ? 'winner' : 'technical-draw', { game: this.game });
    if (winner && this.reserved) {
      const checkCode = shortCode(4);
      this.o.ledger.recordAward({
        resultId: this.result.resultId,
        sessionId: this.sessionId,
        game: this.game!,
        winnerLabel: `${MARKERS[winner.seat].letter} · ${winner.nickname}`,
        checkCode,
        finalizedAt: now,
      });
      this.award = { resultId: this.result.resultId, status: 'pending', checkCode };
      this.phase = 'award';
    } else {
      // A technical draw or an unprized match never creates a right to a prize.
      if (this.reserved) this.o.ledger.release(this.sessionId);
      this.reserved = false;
      this.award = { resultId: this.result.resultId, status: 'none', checkCode: '' };
      this.phase = 'result';
      this.setTimer(this.o.timings.resultHold, () => this.close());
    }
    this.touch();
  }

  private deliver(eventId: string): Reply {
    if (!this.award || this.award.status === 'none') return { t: 'reply', eventId, ok: false, code: 'unknown-result', message: 'Esta rodada não tem prêmio.' };
    const outcome = this.o.ledger.deliver(this.award.resultId);
    if (!outcome.ok) return { t: 'reply', eventId, ok: false, code: 'unknown-result', message: 'Este prêmio não está pendente.' };
    this.award = { ...this.award, status: 'delivered', deliveredAt: outcome.deliveredAt };
    this.reserved = false;
    if (!this.isTerminal()) this.close();
    this.touch();
    // A repeated confirmation gets the first delivery back, never a second one.
    const receipt: Receipt = { receiptId: outcome.deliveryId, challengeId: this.award.resultId, receivedAt: outcome.deliveredAt };
    return { t: 'reply', eventId, ok: true, receipt };
  }

  private closeAward(eventId: string, status: 'declined' | 'not-collected', reason: string): Reply {
    if (!this.award || this.award.status === 'none') return { t: 'reply', eventId, ok: false, code: 'unknown-result', message: 'Esta rodada não tem prêmio.' };
    if (!this.o.ledger.closeWithoutDelivery(this.award.resultId, status, reason)) {
      return { t: 'reply', eventId, ok: false, code: 'unknown-result', message: 'Este prêmio não está pendente.' };
    }
    this.award = { ...this.award, status, reason };
    this.reserved = false;
    if (!this.isTerminal()) this.close();
    this.touch();
    return { t: 'reply', eventId, ok: true };
  }

  // ---------- pause, resume, cancel ----------

  private pauseMatch(reason: PauseView['reason'], seats: SeatIndex[], byOperator: boolean): void {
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
    this.phase = 'paused';
    this.pause = {
      from, byOperator, reason, seats, since: this.o.clock.now(), invalidated,
      replacementsLeft: Math.max(0, MAX_REPLACEMENTS - this.failures),
    };
    if (this.failures > MAX_REPLACEMENTS) {
      this.cancel('failures');
      return;
    }
    this.reconsiderResume();
    this.touch();
  }

  private everyoneConnected(): boolean {
    const needed = this.challenge && this.pause && MATCH_PHASES.has(this.pause.from)
      ? this.challenge.inPlay
      : this.participants.map((p) => p.participantId);
    return needed.every((pid) => this.participant(pid)?.connected) && this.o.isStageConnected();
  }

  /** Automatic resume once everyone is back; an operator pause waits for the operator. */
  private reconsiderResume(): void {
    if (this.phase !== 'paused' || !this.pause) return;
    if (this.resumeTimer !== undefined) this.o.clock.clearTimeout(this.resumeTimer);
    this.resumeTimer = undefined;
    this.pause.resumeAt = undefined;
    if (this.pause.byOperator || !this.everyoneConnected()) return;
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
        this.afterReveal();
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
    // A result already recorded stays; anything still running ends here without a winner.
    this.o.ledger.roundClosed(this.sessionId, 'cancelled', { game: this.game, reason });
    if (this.phase === 'award' && this.award?.status === 'pending') {
      // The result was already final: keep it, record the prize as not handed out.
      this.o.ledger.closeWithoutDelivery(this.award.resultId, 'not-collected', 'rodada encerrada pela equipe');
      this.award = { ...this.award, status: 'not-collected', reason: 'rodada encerrada pela equipe' };
      this.reserved = false;
      this.close();
      return;
    }
    if (this.phase === 'result') {
      this.close();
      return;
    }
    if (this.reserved) this.o.ledger.release(this.sessionId);
    this.reserved = false;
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
    this.timer = this.o.clock.setTimeout(() => {
      this.timer = undefined;
      fn();
    }, ms);
  }

  private clearTimer(): void {
    if (this.timer !== undefined) this.o.clock.clearTimeout(this.timer);
    this.timer = undefined;
  }

  private clearBoundary(): void {
    if (this.boundaryTimer !== undefined) this.o.clock.clearTimeout(this.boundaryTimer);
    this.boundaryTimer = undefined;
  }

  private clearAllTimers(): void {
    this.clearTimer();
    this.clearBoundary();
    if (this.resumeTimer !== undefined) this.o.clock.clearTimeout(this.resumeTimer);
    this.resumeTimer = undefined;
    for (const key of [...this.graceTimers.keys()]) this.clearGrace(key);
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

  /** Pending ACK keys, for the ops screen. */
  pendingAckSeats(): SeatIndex[] {
    return [...this.pendingAcks].filter((k) => k !== STAGE).map((pid) => this.participant(pid)?.seat).filter((s): s is SeatIndex => s !== undefined);
  }

  stagePending(): boolean {
    return this.phase === 'preparing' && this.pendingAcks.has(STAGE);
  }
}

export { shortCode };
