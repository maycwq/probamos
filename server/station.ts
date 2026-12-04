import { checkPublicUrl, joinUrl } from '../src/shared/publicUrl.ts';
// One stage, one round at a time. Nobody operates it: the table starts a round,
// the referee ends it, and the next one opens by itself. The station owns
// connections and routes messages; the session owns the rules.

import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import type {
  ClientMessage, Command, CommandEnvelope, ContentStatus, Reply, Reset, Role,
  ServerMessage, SessionView, StageLang, StationView,
} from '../src/shared/protocol.ts';
import { STAGE_LANGS } from '../src/shared/protocol.ts';
import type { GameId } from '../src/shared/rules.ts';
import type { Timings } from '../src/shared/timings.ts';
import type { Clock } from './clock.ts';
import type { ContentCatalog } from './content/types.ts';
import { createBancadaEngine } from './games/bancada.ts';
import { CardDealer } from './games/card-dealer.ts';
import { createCardsEngine } from './games/cards.ts';
import { createEyesEngine } from './games/eyes.ts';
import type { GameEngine } from './games/types.ts';
import { Session, shortCode } from './session.ts';

export interface StationOptions {
  timings: Timings;
  cardsCount: number;
  catalog: ContentCatalog;
  allowedContent: ReadonlySet<ContentStatus>;
  clock: Clock;
  stationKey: string;
  random?: () => number;
  finalDrawIndex?: (count: number) => number;
  /** Language of the shared screen at boot. */
  lang?: StageLang;
  /**
   * Public origin phones reach (PUBLIC_URL, already validated). Without it, links
   * use the stage page's own origin, which is only acceptable in development.
   */
  publicUrl?: string | null;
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
  send(message: ServerMessage): void;
}

export class Station {
  private readonly o: StationOptions;
  private readonly cardDealer: CardDealer;
  private readonly engines: Record<GameId, GameEngine>;
  private readonly connections = new Set<Connection>();
  /** Ended sessions stay known so an old credential gets a clear "ended" answer. */
  private readonly sessions = new Map<string, Session>();
  private current: Session | null = null;
  private nextRoundTimer?: unknown;
  private lang: StageLang;

  constructor(options: StationOptions) {
    this.lang = options.lang ?? 'pt';
    this.o = options;
    const random = options.random;
    this.cardDealer = new CardDealer(random && (limit => Math.floor(random() * limit)));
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
      cardDealer: this.cardDealer,
      allowedContent: this.o.allowedContent,
      clock: this.o.clock,
      finalDrawIndex: this.o.finalDrawIndex,
      random: this.o.random ?? Math.random,
      isStageConnected: () => this.stageConnected(),
      notify: () => this.broadcast(),
      ended: () => this.scheduleNextRound(session),
      revoke: (participantId, reason, ended) => this.revoke(sessionId, participantId, reason, ended),
    });
    this.sessions.set(sessionId, session);
    this.current = session;
    if (this.nextRoundTimer !== undefined) this.o.clock.clearTimeout(this.nextRoundTimer);
    this.nextRoundTimer = undefined;
    this.broadcast();
    return session;
  }

  /**
   * Once the current round has ended (a result, or cancelled), the next one opens by
   * itself after a short pause, so the stage always invites the next group.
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

  private keyMatches(candidate: string | undefined): boolean {
    if (!candidate) return false;
    const a = Buffer.from(candidate);
    const b = Buffer.from(this.o.stationKey);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  private hello(connection: Connection, hello: Extract<ClientMessage, { t: 'hello' }>): void {
    if (hello.role !== 'stage' && hello.role !== 'play') return;
    connection.role = hello.role;
    if (hello.role === 'stage') {
      // The stage shows the round's code: only the stand's notebook may open it.
      connection.authorized = this.keyMatches(hello.stationKey);
      if (connection.authorized) this.current?.stageConnection(true);
      this.sendView(connection);
      return;
    }
    connection.joinCode = hello.joinCode?.toUpperCase();
    if (hello.resume) {
      const session = this.sessions.get(hello.resume.sessionId);
      if (!session || session.isTerminal()) {
        // A round from before a restart, or one that has ended.
        connection.send({ t: 'reset', reason: session ? 'session-ended' : 'unknown', ended: session?.view('play').session.endedReason });
      } else if (!session.checkToken(hello.resume.participantId, hello.resume.token)) {
        connection.send({ t: 'reset', reason: 'removed' });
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

    if (connection.role === 'stage') {
      if (!connection.authorized || !this.current) return reply({ ok: false, code: 'unauthorized', message: 'palco não autorizado.' });
      if (cmd.c === 'next-round') {
        if (cmd.sessionId !== this.current.sessionId || this.current.phase !== 'result') {
          return reply({ ok: false, code: 'wrong-phase', message: 'a mesa já mudou.' });
        }
        this.current.close();
        this.openSession();
        return reply({ ok: true });
      }
      if (cmd.c === 'set-lang') return reply(this.setLang(cmd.lang));
      return connection.send(this.current.command({ role: 'stage' }, envelope.eventId, cmd));
    }

    // Phones.
    if (cmd.c === 'join') return this.join(connection, envelope.eventId, cmd);
    const session = connection.sessionId ? this.sessions.get(connection.sessionId) : undefined;
    if (!session || !connection.participantId) return reply({ ok: false, code: 'no-session', message: 'você ainda não entrou numa rodada.' });
    if (envelope.sessionId && envelope.sessionId !== session.sessionId) return reply({ ok: false, code: 'session-ended', message: 'essa rodada já terminou.' });
    connection.send(session.command({ role: 'play', participantId: connection.participantId }, envelope.eventId, cmd as Command));
  }

  /** The shared screen never switches language during a match. Phones choose their own. */
  private setLang(lang: StageLang): Omit<Reply, 't' | 'eventId'> {
    if (!STAGE_LANGS.includes(lang)) return { ok: false, code: 'bad-request', message: 'idioma desconhecido.' };
    const session = this.current;
    if (session && !session.isTerminal() && session.phase !== 'lobby') return { ok: false, code: 'wrong-phase', message: 'troque o idioma entre rodadas.' };
    this.lang = lang;
    this.broadcast();
    return { ok: true };
  }

  private join(connection: Connection, eventId: string, cmd: { joinCode: string; nickname: string }): void {
    const no = (code: Reply['code'], message: string) => connection.send({ t: 'reply', eventId, ok: false, code, message });
    const session = this.current;
    const live = connection.sessionId ? this.sessions.get(connection.sessionId) : undefined;
    if (live && !live.isTerminal() && connection.participantId) return no('bad-request', 'este aparelho já está na rodada.');
    if (!session || typeof cmd.joinCode !== 'string' || session.joinCode !== cmd.joinCode.toUpperCase()) {
      return no('join-code', 'este código não abre nenhuma rodada agora. leia o QR do palco de novo.');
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

  private revoke(sessionId: string, participantId: string, reason: Reset['reason'], ended?: SessionView['endedReason']): void {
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
    if (role === 'stage' && !connection.authorized) return { role, denied: true, session: null };
    const session = this.current;

    if (role === 'play') {
      const own = connection.sessionId ? this.sessions.get(connection.sessionId) : undefined;
      if (own && connection.participantId) {
        const { session: view, you } = own.view('play', connection.participantId);
        return { role, session: view, you };
      }
      if (!connection.joinCode) return { role, session: null, join: { status: 'unknown' } };
      if (!session || session.joinCode !== connection.joinCode) return { role, session: null, join: { code: connection.joinCode, status: 'unknown' } };
      const status = session.phase === 'lobby' && !session.eligibleGames.length ? 'unavailable' : session.joinOpen ? 'open' : session.phase === 'lobby' ? 'full' : 'closed';
      return { role, session: status === 'open' ? session.view('play').session : null, join: { code: connection.joinCode, status } };
    }

    // One origin for every link the stage shows: the configured public address, or in
    // development the page's own origin.
    const origin = this.o.publicUrl ?? (connection.origin ? checkPublicUrl(connection.origin, false) : undefined);
    const publicOrigin = typeof origin === 'string' ? origin : origin?.ok ? origin.origin : undefined;
    return {
      role,
      session: session ? session.view('stage').session : null,
      publicOrigin,
      joinUrl: session && session.joinOpen && publicOrigin ? joinUrl(publicOrigin, session.joinCode) : undefined,
      joinCode: session?.joinOpen ? session.joinCode : undefined,
      lang: this.lang,
    };
  }

  private sendView(connection: Connection): void {
    connection.send({ t: 'state', serverTime: this.o.clock.now(), view: this.viewFor(connection) });
  }

  broadcast(): void {
    for (const c of this.connections) if (c.role) this.sendView(c);
  }

  /** For tests and diagnostics. */
  newEventId(): string {
    return randomBytes(8).toString('hex');
  }
}
