import { checkPublicUrl, joinUrl } from '../src/shared/publicUrl.ts';
// The stand has one notebook, so one station runs one session at a time.
// The station owns connections and routes messages; the session owns the rules.

import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import type {
  ClientMessage, Command, CommandEnvelope, ContentStatus, OpsCommand, Reply, Reset, Role,
  ServerMessage, SessionView, StageLang, StationView,
} from '../src/shared/protocol.ts';
import { STAGE_LANGS } from '../src/shared/protocol.ts';
import type { GameId } from '../src/shared/rules.ts';
import type { SeatIndex } from '../src/shared/seats.ts';
import type { Timings } from '../src/shared/timings.ts';
import type { Clock } from './clock.ts';
import type { ContentCatalog } from './content/types.ts';
import { createBancadaEngine } from './games/bancada.ts';
import { createCardsEngine } from './games/cards.ts';
import { createEyesEngine } from './games/eyes.ts';
import type { GameEngine } from './games/types.ts';
import type { Ledger } from './ledger.ts';
import { Session, shortCode, swapCode } from './session.ts';

/** How long the staff waits for the database before being told to hold the prize. */
const STORAGE_WAIT_MS = 8_000;

export interface StationOptions {
  timings: Timings;
  cardsCount: number;
  catalog: ContentCatalog;
  allowedContent: ReadonlySet<ContentStatus>;
  clock: Clock;
  ledger: Ledger;
  stationKey: string;
  random?: () => number;
  /** How long a device handover code stays valid. */
  handoverTtl?: number;
  /** Language of the shared screen at boot. */
  lang?: StageLang;
  /**
   * Public origin phones reach (PUBLIC_URL, already validated). Without it, links
   * use the stage page's own origin, which is only acceptable in development.
   */
  publicUrl?: string | null;
  /** Whether the table may start rounds itself at boot (default on). */
  selfStart?: boolean;
}

export interface Connection {
  readonly id: string;
  role: Role | null;
  authorized: boolean;
  participantId?: string;
  sessionId?: string;
  joinCode?: string;
  /** The page's origin from the WebSocket handshake; used for links only in development. */
  origin?: string;
  /** Staff phones paired by QR. */
  deviceId?: string;
  /** This phone came with a pairing QR that was used or expired. */
  pairFailed?: boolean;
  /** Wrong device-swap codes tried from this connection. */
  failedClaims?: number;
  send(message: ServerMessage): void;
}

interface Pairing {
  code: string;
  expiresAt: number;
  /** Only the screen that asked shows the QR. */
  forConnection: string;
}

/** How long a pairing QR works, and it works once. */
const PAIRING_TTL_MS = 120_000;
/** Wrong device-swap codes a connection may try before it is refused. */
const MAX_FAILED_CLAIMS = 5;

interface Handover {
  code: string;
  sessionId: string;
  participantId: string;
  seat: SeatIndex;
  expiresAt: number;
}

export class Station {
  private readonly o: StationOptions;
  private readonly engines: Record<GameId, GameEngine>;
  private readonly connections = new Set<Connection>();
  /** Ended sessions stay known so an old credential gets a clear "ended" answer. */
  private readonly sessions = new Map<string, Session>();
  private current: Session | null = null;
  private handover?: Handover;
  private nextRoundTimer?: unknown;
  /** The table may start a round itself (full table, or "start" on a phone). The staff can turn it off. */
  private selfStart: boolean;
  private pairing?: Pairing;
  private lang: StageLang;

  constructor(options: StationOptions) {
    this.lang = options.lang ?? 'pt';
    this.selfStart = options.selfStart ?? true;
    this.o = options;
    // The staff sees when stock and deliveries can't be stored.
    options.ledger.store.onState = () => this.broadcastOps();
    this.engines = {
      eyes: createEyesEngine(options.catalog.eyes),
      bancada: createBancadaEngine(options.catalog.bancada),
      cards: createCardsEngine(options.catalog.cards),
    };
  }

  get session(): Session | null {
    return this.current;
  }

  openSession(): Session {
    const sessionId = randomUUID();
    const session: Session = new Session({
      sessionId,
      joinCode: this.uniqueJoinCode(),
      timings: this.o.timings,
      cardsCount: this.o.cardsCount,
      engines: this.engines,
      allowedContent: this.o.allowedContent,
      clock: this.o.clock,
      ledger: this.o.ledger,
      random: this.o.random ?? Math.random,
      isStageConnected: () => this.stageConnected(),
      notify: () => this.broadcast(),
      ended: () => this.scheduleNextRound(session),
      selfStart: () => this.selfStart,
      revoke: (participantId, reason, ended) => this.revoke(sessionId, participantId, reason, ended),
    });
    this.sessions.set(sessionId, session);
    this.current = session;
    this.handover = undefined;
    if (this.nextRoundTimer !== undefined) this.o.clock.clearTimeout(this.nextRoundTimer);
    this.nextRoundTimer = undefined;
    this.broadcast();
    return session;
  }

  /**
   * Once the current round has ended (delivered, closed without a prize, cancelled),
   * the next one opens by itself after a short pause, so the stage always invites
   * the next group. The staff can still open it earlier.
   */
  private scheduleNextRound(session: Session): void {
    if (session !== this.current || !session.isTerminal() || this.nextRoundTimer !== undefined) return;
    this.nextRoundTimer = this.o.clock.setTimeout(() => {
      this.nextRoundTimer = undefined;
      if (this.current === session) this.openSession();
    }, this.o.timings.nextRoundDelay);
  }

  private uniqueJoinCode(): string {
    for (;;) {
      const code = shortCode(5);
      if (![...this.sessions.values()].some((s) => s.joinCode === code)) return code;
    }
  }

  // ---------- connections ----------

  connect(send: (message: ServerMessage) => void, origin?: string): Connection {
    const connection: Connection = { id: randomUUID(), role: null, authorized: false, send, origin };
    this.connections.add(connection);
    return connection;
  }

  disconnect(connection: Connection): void {
    this.connections.delete(connection);
    const session = connection.sessionId ? this.sessions.get(connection.sessionId) : undefined;
    if (connection.role === 'stage' && connection.authorized && !this.stageConnected()) this.current?.stageConnection(false);
    if (session && connection.participantId && !this.participantOnline(connection.participantId)) {
      session.participantConnection(connection.participantId, false);
    }
    this.broadcast();
  }

  private stageConnected(): boolean {
    return [...this.connections].some((c) => c.role === 'stage' && c.authorized);
  }

  private participantOnline(participantId: string): boolean {
    return [...this.connections].some((c) => c.participantId === participantId);
  }

  receive(connection: Connection, raw: unknown): void {
    const message = raw as ClientMessage;
    if (!message || typeof message !== 'object') return;
    if (message.t === 'ping') {
      connection.send({ t: 'pong', id: message.id, serverTime: this.o.clock.now() });
      return;
    }
    if (message.t === 'hello') return this.hello(connection, message);
    if (message.t === 'cmd' && connection.role) return this.command(connection, message);
  }

  /**
   * Staff phones without the station key: a pairing code from a QR shown on a staff
   * screen (once, for two minutes) earns the phone its own credential; that
   * credential opens it from then on, until the staff removes the phone.
   */
  private authorizeDevice(connection: Connection, hello: Extract<ClientMessage, { t: 'hello' }>): void {
    const pairing = this.pairing;
    if (typeof hello.pairCode === 'string' && hello.pairCode) {
      if (pairing && hello.pairCode === pairing.code && this.o.clock.now() <= pairing.expiresAt) {
        this.pairing = undefined;
        const device = this.o.ledger.addDevice();
        connection.authorized = true;
        connection.deviceId = device.deviceId;
        connection.send({ t: 'device', token: device.token });
        this.broadcastOps();
        return;
      }
      connection.pairFailed = true;
    }
    if (typeof hello.deviceToken === 'string' && hello.deviceToken) {
      const device = this.o.ledger.deviceByToken(hello.deviceToken);
      if (device) {
        connection.authorized = true;
        connection.deviceId = device.deviceId;
        connection.pairFailed = false;
      }
    }
  }

  private keyMatches(candidate: string | undefined): boolean {
    if (!candidate) return false;
    const a = Buffer.from(candidate);
    const b = Buffer.from(this.o.stationKey);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  private hello(connection: Connection, hello: Extract<ClientMessage, { t: 'hello' }>): void {
    if (hello.role !== 'stage' && hello.role !== 'ops' && hello.role !== 'play') return;
    connection.role = hello.role;
    if (hello.role === 'stage' || hello.role === 'ops') {
      connection.authorized = this.keyMatches(hello.stationKey);
      connection.pairFailed = false;
      if (hello.role === 'ops' && !connection.authorized) this.authorizeDevice(connection, hello);
      if (hello.role === 'stage' && connection.authorized) this.current?.stageConnection(true);
      this.sendView(connection);
      return;
    }
    connection.joinCode = hello.joinCode?.toUpperCase();
    if (hello.resume) {
      const session = this.sessions.get(hello.resume.sessionId);
      if (!session) {
        // A round from before a restart: say so when it was cut short.
        const interrupted = this.o.ledger.round(hello.resume.sessionId)?.outcome === 'interrupted';
        connection.send({ t: 'reset', reason: 'session-ended', ...(interrupted ? { ended: 'restart' as const } : {}) });
      } else if (session.isTerminal()) {
        connection.send({ t: 'reset', reason: 'session-ended' });
      } else if (!session.checkToken(hello.resume.participantId, hello.resume.token)) {
        connection.send({ t: 'reset', reason: session.participant(hello.resume.participantId) ? 'replaced' : 'removed' });
      } else {
        // The same seat, marker and progress: reconnecting never creates a participant.
        connection.participantId = hello.resume.participantId;
        connection.sessionId = session.sessionId;
        session.participantConnection(hello.resume.participantId, true);
      }
    }
    this.sendView(connection);
  }

  private command(connection: Connection, envelope: CommandEnvelope): void {
    const reply = (r: Omit<Reply, 't' | 'eventId'>) => connection.send({ t: 'reply', eventId: envelope.eventId, ...r });
    const { cmd } = envelope;
    if (typeof envelope.eventId !== 'string' || !cmd || typeof cmd !== 'object') return;

    if (connection.role === 'ops') {
      if (!connection.authorized) return reply({ ok: false, code: 'unauthorized', message: 'Chave da estação inválida.' });
      return this.replyWhenStored(connection, this.opsCommand(envelope.eventId, cmd as OpsCommand, connection));
    }

    if (connection.role === 'stage') {
      if (!connection.authorized || !this.current) return reply({ ok: false, code: 'unauthorized', message: 'Palco não autorizado.' });
      return connection.send(this.current.command({ role: 'stage' }, envelope.eventId, cmd));
    }

    // Phones.
    if (cmd.c === 'join') return this.join(connection, envelope.eventId, cmd);
    if (cmd.c === 'claim-handover') return this.claimHandover(connection, envelope.eventId, cmd.code);
    const session = connection.sessionId ? this.sessions.get(connection.sessionId) : undefined;
    if (!session || !connection.participantId) return reply({ ok: false, code: 'no-session', message: 'Você ainda não entrou numa rodada.' });
    if (envelope.sessionId && envelope.sessionId !== session.sessionId) return reply({ ok: false, code: 'session-ended', message: 'Essa rodada já terminou.' });
    connection.send(session.command({ role: 'play', participantId: connection.participantId }, envelope.eventId, cmd as Command));
  }

  /**
   * The staff hands an alfajor over when the screen confirms the delivery, so a
   * confirmation is only sent once the ledger is durable. If storage doesn't answer
   * in time, the staff is told to wait; the change keeps being retried, and
   * confirming again is safe (a delivery is recorded once per result).
   */
  private replyWhenStored(connection: Connection, reply: Reply): void {
    const settled = this.o.ledger.settled();
    if (!settled || !reply.ok) return connection.send(reply);
    let answered = false;
    const timer = this.o.clock.setTimeout(() => {
      answered = true;
      connection.send({
        t: 'reply', eventId: reply.eventId, ok: false, code: 'storage',
        message: 'O banco de dados ainda não confirmou. Não entregue nada por enquanto; confirme de novo em instantes.',
      });
    }, STORAGE_WAIT_MS);
    void settled.then(() => {
      if (answered) return;
      this.o.clock.clearTimeout(timer);
      connection.send(reply);
    });
  }

  private join(connection: Connection, eventId: string, cmd: { joinCode: string; nickname: string }): void {
    const no = (code: Reply['code'], message: string) => connection.send({ t: 'reply', eventId, ok: false, code, message });
    const session = this.current;
    const live = connection.sessionId ? this.sessions.get(connection.sessionId) : undefined;
    if (live && !live.isTerminal() && connection.participantId) return no('bad-request', 'Este aparelho já está na rodada.');
    if (!session || typeof cmd.joinCode !== 'string' || session.joinCode !== cmd.joinCode.toUpperCase()) {
      return no('join-code', 'Este código não abre nenhuma rodada agora. Leia o QR do palco de novo.');
    }
    const outcome = session.join(typeof cmd.nickname === 'string' ? cmd.nickname : '');
    if (!outcome.ok) return no(outcome.code, outcome.message);
    connection.participantId = outcome.participant.participantId;
    connection.sessionId = session.sessionId;
    connection.send({ t: 'credentials', resume: { sessionId: session.sessionId, participantId: outcome.participant.participantId, token: outcome.participant.token } });
    connection.send({ t: 'reply', eventId, ok: true });
    session.maybeAutoStart();
    this.broadcast();
  }

  private claimHandover(connection: Connection, eventId: string, code: string): void {
    if ((connection.failedClaims ?? 0) >= MAX_FAILED_CLAIMS) {
      connection.send({ t: 'reply', eventId, ok: false, code: 'handover', message: 'Tentativas demais. Peça ajuda à equipe.' });
      return;
    }
    const handover = this.handover;
    const session = handover ? this.sessions.get(handover.sessionId) : undefined;
    const valid = handover && session && typeof code === 'string' && code.toUpperCase() === handover.code
      && this.o.clock.now() <= handover.expiresAt && session.phase === 'paused';
    if (!valid) {
      connection.failedClaims = (connection.failedClaims ?? 0) + 1;
      connection.send({ t: 'reply', eventId, ok: false, code: 'handover', message: 'Código de troca inválido ou vencido. Peça um novo à equipe.' });
      return;
    }
    this.handover = undefined;
    const token = session.rotateCredential(handover.participantId)!;
    connection.participantId = handover.participantId;
    connection.sessionId = session.sessionId;
    connection.send({ t: 'credentials', resume: { sessionId: session.sessionId, participantId: handover.participantId, token } });
    connection.send({ t: 'reply', eventId, ok: true });
    session.participantConnection(handover.participantId, true);
    this.broadcast();
  }

  private opsCommand(eventId: string, cmd: OpsCommand, connection: Connection): Reply {
    const ok: Reply = { t: 'reply', eventId, ok: true };
    const session = this.current;
    switch (cmd.c) {
      case 'open-session':
        if (session && !session.isTerminal() && session.phase !== 'lobby' && session.phase !== 'result') {
          return { t: 'reply', eventId, ok: false, code: 'wrong-phase', message: 'Encerre ou cancele a rodada atual antes.' };
        }
        // A result without a prize can be closed early; an empty or waiting lobby is simply replaced.
        if (session?.phase === 'result') session.close();
        if (session?.phase === 'lobby') session.cancel('operator');
        this.openSession();
        return ok;
      case 'set-lang':
        // The shared screen never switches language during a match.
        if (!STAGE_LANGS.includes(cmd.lang)) return { t: 'reply', eventId, ok: false, code: 'bad-request', message: 'Idioma desconhecido.' };
        if (session && !session.isTerminal() && session.phase !== 'lobby') {
          return { t: 'reply', eventId, ok: false, code: 'wrong-phase', message: 'Troque o idioma do palco entre rodadas.' };
        }
        this.lang = cmd.lang;
        this.broadcast();
        return ok;
      case 'set-stock':
        if (!Number.isFinite(cmd.physical) || cmd.physical < 0) return { t: 'reply', eventId, ok: false, code: 'bad-request', message: 'Quantidade inválida.' };
        this.o.ledger.setPhysical(cmd.physical);
        this.broadcast();
        return ok;
      case 'set-prize':
        this.o.ledger.setPrizeEnabled(!!cmd.enabled);
        this.broadcast();
        return ok;
      case 'pair-start':
        this.pairing = { code: randomBytes(18).toString('base64url'), expiresAt: this.o.clock.now() + PAIRING_TTL_MS, forConnection: connection.id };
        this.broadcastOps();
        return ok;
      case 'pair-cancel':
        this.pairing = undefined;
        this.broadcastOps();
        return ok;
      case 'revoke-device': {
        if (!this.o.ledger.revokeDevice(cmd.deviceId)) return { t: 'reply', eventId, ok: false, code: 'bad-request', message: 'Esse celular já não estava na equipe.' };
        // A removed phone loses access at once, wherever it is connected.
        for (const c of this.connections) {
          if (c.deviceId === cmd.deviceId) {
            c.authorized = false;
            c.deviceId = undefined;
            this.sendView(c);
          }
        }
        this.broadcastOps();
        return ok;
      }
      case 'set-self-start':
        this.selfStart = !!cmd.enabled;
        // Turning it on with a full table starts the round now.
        this.current?.maybeAutoStart();
        this.broadcast();
        return ok;
      case 'handover': {
        if (!session || session.phase !== 'paused') return { t: 'reply', eventId, ok: false, code: 'wrong-phase', message: 'Suspenda a partida antes de trocar o aparelho.' };
        const seat = session.view('ops').session.seats.find((s) => s.seat === cmd.seat);
        if (!seat) return { t: 'reply', eventId, ok: false, code: 'bad-request', message: 'Essa vaga está vazia.' };
        this.handover = {
          code: swapCode(), sessionId: session.sessionId, participantId: seat.participantId, seat: cmd.seat,
          expiresAt: this.o.clock.now() + (this.o.handoverTtl ?? 120_000),
        };
        this.broadcast();
        return ok;
      }
      case 'deliver':
      case 'decline':
      case 'not-collected': {
        // Awards from this session go through it; awards left by an earlier run go straight to the ledger.
        if (session && session.view('ops').session.award?.resultId === cmd.resultId) return session.command({ role: 'ops' }, eventId, cmd);
        if (cmd.c === 'deliver') {
          const outcome = this.o.ledger.deliver(cmd.resultId);
          this.broadcast();
          return outcome.ok
            ? { ...ok, receipt: { receiptId: outcome.deliveryId, challengeId: cmd.resultId, receivedAt: outcome.deliveredAt } }
            : { t: 'reply', eventId, ok: false, code: 'unknown-result', message: 'Este prêmio não está pendente.' };
        }
        const done = this.o.ledger.closeWithoutDelivery(cmd.resultId, cmd.c === 'decline' ? 'declined' : 'not-collected', cmd.c === 'decline' ? cmd.reason : 'não retirado');
        this.broadcast();
        return done ? ok : { t: 'reply', eventId, ok: false, code: 'unknown-result', message: 'Este prêmio não está pendente.' };
      }
      default:
        if (!session) return { t: 'reply', eventId, ok: false, code: 'no-session', message: 'Não há rodada aberta.' };
        return session.command({ role: 'ops' }, eventId, cmd);
    }
  }

  private revoke(sessionId: string, participantId: string, reason: Reset['reason'], ended?: SessionView['endedReason']): void {
    if (this.handover?.participantId === participantId) this.handover = undefined;
    for (const c of this.connections) {
      if (c.sessionId === sessionId && c.participantId === participantId) {
        c.send({ t: 'reset', reason, ended });
        c.participantId = undefined;
        c.sessionId = undefined;
      }
    }
  }

  // ---------- views ----------

  viewFor(connection: Connection): StationView {
    const role = connection.role ?? 'play';
    if ((role === 'stage' || role === 'ops') && !connection.authorized) return { role, denied: true, pairFailed: connection.pairFailed || undefined, session: null };
    const session = this.current;

    if (role === 'play') {
      const own = connection.sessionId ? this.sessions.get(connection.sessionId) : undefined;
      if (own && connection.participantId) {
        const { session: view, you } = own.view('play', connection.participantId);
        return { role, session: view, you };
      }
      if (!connection.joinCode) return { role, session: null, join: { status: 'unknown' } };
      if (!session || session.joinCode !== connection.joinCode) return { role, session: null, join: { status: 'unknown' } };
      const status = session.joinOpen ? 'open' : session.phase === 'lobby' ? 'full' : 'closed';
      return { role, session: status === 'open' ? session.view('play').session : null, join: { status } };
    }

    // One origin for every link the stage and the staff show: the configured public
    // address, or in development the page's own origin.
    const origin = this.o.publicUrl ?? (connection.origin ? checkPublicUrl(connection.origin, false) : undefined);
    const publicOrigin = typeof origin === 'string' ? origin : origin?.ok ? origin.origin : undefined;
    const base: StationView = {
      role,
      session: session ? session.view(role).session : null,
      publicOrigin,
      joinUrl: session && session.joinOpen && publicOrigin ? joinUrl(publicOrigin, session.joinCode) : undefined,
      joinCode: session?.joinCode,
      lang: this.lang,
    };
    if (role === 'ops') {
      const handover = this.handover && this.o.clock.now() <= this.handover.expiresAt ? this.handover : undefined;
      base.ops = {
        joinCode: session?.joinCode,
        stageConnected: this.stageConnected(),
        stock: this.o.ledger.stock(),
        storage: this.o.ledger.store.state,
        devices: this.o.ledger.activeDevices().map((d) => ({ deviceId: d.deviceId, label: d.label, pairedAt: d.pairedAt, current: d.deviceId === connection.deviceId })),
        pairing: this.pairing && this.pairing.forConnection === connection.id && this.o.clock.now() <= this.pairing.expiresAt
          ? { code: this.pairing.code, expiresAt: this.pairing.expiresAt }
          : undefined,
        awards: this.o.ledger.awardsForOps(),
        handover: handover ? { seat: handover.seat, code: handover.code, expiresAt: handover.expiresAt } : undefined,
        developmentContent: this.o.allowedContent.has('development'),
      };
    }
    return base;
  }

  private sendView(connection: Connection): void {
    connection.send({ t: 'state', serverTime: this.o.clock.now(), view: this.viewFor(connection) });
  }

  broadcast(): void {
    for (const c of this.connections) if (c.role) this.sendView(c);
  }

  private broadcastOps(): void {
    for (const c of this.connections) if (c.role === 'ops') this.sendView(c);
  }

  /** For tests and diagnostics. */
  newEventId(): string {
    return randomBytes(8).toString('hex');
  }
}
