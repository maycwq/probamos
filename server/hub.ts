// Every room on this referee. Anyone can start a room from a phone; the room's
// code leads phones in by link, QR or typing, and screens in to watch. The hub owns
// connections and routes them to rooms; each room's Session owns its rules. A room
// never sees another room's messages, and a screen never holds a seat or a command.

import { randomBytes, randomUUID } from 'node:crypto';
import type {
  ClientMessage, CommandEnvelope, ContentStatus, Hello, PlayCommand, Reply, Reset, Role, RoomView,
  Resume, ServerMessage, SessionView, StationView,
} from '../src/shared/protocol.ts';
import { checkPublicUrl, joinUrl } from '../src/shared/publicUrl.ts';
import type { GameId } from '../src/shared/rules.ts';
import type { SeatIndex } from '../src/shared/seats.ts';
import type { Timings } from '../src/shared/timings.ts';
import type { Clock } from './clock.ts';
import type { ContentCatalog } from './content/types.ts';
import { createBancadaEngine } from './games/bancada.ts';
import { createCardsEngine } from './games/cards.ts';
import { createEyesEngine } from './games/eyes.ts';
import type { GameEngine } from './games/types.ts';
import { Room } from './room.ts';
import { Session, shortCode } from './session.ts';

export interface HubLimits {
  /** Rooms alive at once on this process. A new room beyond it is refused politely. */
  rooms: number;
  /** Rooms one network address may start per window (a fair's Wi-Fi shares one address). */
  createsPerAddress: number;
  createWindow: number;
  /** A room nobody sits in and nobody watches is forgotten after this long. */
  roomIdle: number;
  /** How often idle rooms and old tables are swept. */
  sweepEvery: number;
}

export const DEFAULT_LIMITS: HubLimits = {
  rooms: 500,
  createsPerAddress: 40,
  createWindow: 10 * 60_000,
  roomIdle: 3 * 60_000,
  sweepEvery: 60_000,
};

export interface HubOptions {
  timings: Timings;
  cardsCount: number;
  catalog: ContentCatalog;
  allowedContent: ReadonlySet<ContentStatus>;
  clock: Clock;
  random?: () => number;
  finalDrawIndex?: (count: number) => number;
  /**
   * Public origin phones reach (PUBLIC_URL, already validated). Without it, links
   * use the page's own origin, which is only acceptable in development.
   */
  publicUrl?: string | null;
  limits?: Partial<HubLimits>;
}

export interface Connection {
  readonly id: string;
  role: Role | null;
  participantId?: string;
  sessionId?: string;
  /** Phones: the room code they are about to join. Screens: the room code they asked to watch. */
  joinCode?: string;
  /** Screens: their own pairing token. Phones: the token of the screen whose QR they opened. */
  screen?: string;
  /** The room whose updates this connection receives. */
  room?: Room;
  /** The page's origin from the WebSocket handshake; used for links only in development. */
  origin?: string;
  /** The client's network address, for the room creation limit only. */
  address?: string;
  send(message: ServerMessage): void;
}

const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;
const CODE = /^[A-Z]{5}$/;

type Outcome = Omit<Reply, 't' | 'eventId'>;

interface Table {
  session: Session;
  room: Room;
  endedAt?: number;
  /** Seats that moved on from here: the old participant → its old token and its seat at the next table. */
  moves: Map<string, { token: string; to: Resume }>;
}

export class Hub {
  private readonly o: HubOptions;
  private readonly limits: HubLimits;
  private readonly engines: Record<GameId, GameEngine>;
  private readonly connections = new Set<Connection>();
  private readonly rooms = new Map<string, Room>();
  /** Every table still known, so an old credential gets a clear "ended" answer. */
  private readonly sessions = new Map<string, Table>();
  /** The command that took a first seat → that seat, so sending it again after a drop finds it. */
  private readonly arrivals = new Map<string, Resume>();
  /** A screen's pairing token → the room its QR started. */
  private readonly screens = new Map<string, string>();
  private readonly creates = new Map<string, number[]>();
  private readonly queued = new Set<Room>();

  constructor(options: HubOptions) {
    this.o = options;
    this.limits = { ...DEFAULT_LIMITS, ...options.limits };
    this.engines = {
      eyes: createEyesEngine(options.catalog.eyes),
      bancada: createBancadaEngine(options.catalog.bancada),
      cards: createCardsEngine(options.catalog.cards),
    };
    this.scheduleSweep();
  }

  // ---------- rooms and tables ----------

  /** For tests and diagnostics. */
  room(code: string): Room | undefined {
    return this.rooms.get(code.toUpperCase());
  }

  roomCount(): number {
    return this.rooms.size;
  }

  /**
   * Rooms are started by a phone (create), which also takes the first seat. Tests and
   * local tools may open an empty one; nothing on the wire can.
   */
  openRoom(): Room {
    return this.newRoom();
  }

  private newRoom(): Room {
    let code: string;
    do code = shortCode(5);
    while (this.rooms.has(code));
    const room = new Room(code, this.o.clock.now(), this.o.random);
    this.rooms.set(code, room);
    room.current = this.newSession(room);
    return room;
  }

  private newSession(room: Room): Session {
    const sessionId = randomUUID();
    const session: Session = new Session({
      sessionId,
      joinCode: room.code,
      timings: this.o.timings,
      cardsCount: this.o.cardsCount,
      engines: this.engines,
      cardDealer: room.dealer,
      allowedContent: this.o.allowedContent,
      clock: this.o.clock,
      finalDrawIndex: this.o.finalDrawIndex,
      random: this.o.random ?? Math.random,
      notify: () => this.sessionChanged(room, session),
      ended: () => this.sessionEnded(room, session),
      revoke: (participantId, reason, ended) => this.revoke(room, sessionId, participantId, reason, ended),
    });
    this.sessions.set(sessionId, { session, room, moves: new Map() });
    return session;
  }

  private sessionChanged(room: Room, _session: Session): void {
    if (room.removed) return;
    room.lastActivity = this.o.clock.now();
    this.settle(room);
    this.queueBroadcast(room);
  }

  /** The next table has started: the result or the end the screens were showing is over. */
  private settle(room: Room): void {
    if (room.next && room.next.phase !== 'lobby') this.promote(room);
  }

  /** The next table becomes the one every screen presents. */
  private promote(room: Room): void {
    const old = room.current;
    if (!room.next) return;
    room.current = room.next;
    room.next = undefined;
    room.moved.clear();
    if (room.switchTimer !== undefined) this.o.clock.clearTimeout(room.switchTimer);
    room.switchTimer = undefined;
    // A result still on show closes: those who stayed on it are thanked and may come back by code.
    if (!old.isTerminal()) old.close();
    this.queueBroadcast(room);
  }

  /**
   * A table has ended (closed after its result, or cancelled). The room stays: its next
   * table opens now, so anyone can come back by code at once, and screens move to it
   * after showing the end for a moment.
   */
  private sessionEnded(room: Room, session: Session): void {
    const entry = this.sessions.get(session.sessionId);
    if (entry) entry.endedAt = this.o.clock.now();
    if (session !== room.current || room.removed) return;
    room.next ??= this.newSession(room);
    if (this.everyoneDone(room, session)) return this.promote(room);
    if (room.switchTimer !== undefined) this.o.clock.clearTimeout(room.switchTimer);
    room.switchTimer = this.o.clock.setTimeout(() => {
      room.switchTimer = undefined;
      if (room.current === session) this.promote(room);
    }, this.o.timings.nextRoundDelay);
    this.queueBroadcast(room);
  }

  private scheduleSweep(): void {
    this.o.clock.setTimeout(() => {
      this.sweep();
      this.scheduleSweep();
    }, this.limits.sweepEvery);
  }

  /** Forget rooms nobody sits in or watches any more, and tables long over. */
  sweep(): void {
    const now = this.o.clock.now();
    for (const room of [...this.rooms.values()]) {
      if (room.occupied() || room.connections.size > 0) continue;
      if (now - room.lastActivity < this.limits.roomIdle) continue;
      this.removeRoom(room);
    }
    for (const [id, entry] of this.sessions) {
      if (entry.endedAt !== undefined && now - entry.endedAt > 30 * 60_000) this.sessions.delete(id);
    }
    for (const [eventId, seat] of this.arrivals) if (!this.sessions.has(seat.sessionId)) this.arrivals.delete(eventId);
    for (const [address, times] of this.creates) {
      const recent = times.filter((t) => now - t < this.limits.createWindow);
      if (recent.length) this.creates.set(address, recent);
      else this.creates.delete(address);
    }
  }

  /** Only rooms nobody sits in are removed: their tables are empty lobbies or already over. */
  private removeRoom(room: Room): void {
    room.removed = true;
    this.rooms.delete(room.code);
    if (room.switchTimer !== undefined) this.o.clock.clearTimeout(room.switchTimer);
    for (const [id, entry] of this.sessions) if (entry.room === room) this.sessions.delete(id);
    for (const [token, code] of this.screens) if (code === room.code) this.screens.delete(token);
    for (const c of [...room.connections]) {
      this.attach(c, undefined);
      this.sendView(c);
    }
  }

  // ---------- connections ----------

  connect(send: (message: ServerMessage) => void, origin?: string, address?: string): Connection {
    const connection: Connection = { id: randomUUID(), role: null, send, origin, address };
    this.connections.add(connection);
    return connection;
  }

  disconnect(connection: Connection): void {
    this.connections.delete(connection);
    const entry = connection.sessionId ? this.sessions.get(connection.sessionId) : undefined;
    if (entry && connection.participantId && !this.participantOnline(connection.participantId)) {
      entry.session.participantConnection(connection.participantId, false);
    }
    const room = connection.room;
    this.attach(connection, undefined);
    if (room) this.queueBroadcast(room);
  }

  private attach(connection: Connection, room: Room | undefined): void {
    if (connection.room === room) return;
    connection.room?.connections.delete(connection);
    connection.room = room;
    if (room) {
      room.connections.add(connection);
      room.lastActivity = this.o.clock.now();
    }
  }

  private participantOnline(participantId: string): boolean {
    for (const c of this.connections) if (c.participantId === participantId) return true;
    return false;
  }

  receive(connection: Connection, raw: unknown): void {
    const message = raw as ClientMessage;
    if (!message || typeof message !== 'object') return;
    if (message.t === 'ping') {
      connection.send({ t: 'pong', id: typeof message.id === 'number' ? message.id : 0, serverTime: this.o.clock.now() });
      return;
    }
    if (message.t === 'hello') return this.hello(connection, message);
    if (message.t === 'cmd' && connection.role) return this.command(connection, message);
  }

  private hello(connection: Connection, hello: Hello): void {
    if (hello.role !== 'stage' && hello.role !== 'play') return;
    const previous = connection.room;
    connection.role = hello.role;
    const code = typeof hello.joinCode === 'string' ? hello.joinCode.trim().toUpperCase() : '';
    connection.joinCode = CODE.test(code) ? code : undefined;
    connection.screen = typeof hello.screen === 'string' && TOKEN.test(hello.screen) ? hello.screen : undefined;

    if (hello.role === 'stage') {
      // A screen watches the room it was given, or the room its own QR started.
      this.release(connection);
      this.attach(connection, this.watchedRoom(connection));
    } else {
      // A phone asking again (another code, back from the end) is no longer the seat it had,
      // unless it brings that seat's credential.
      this.release(connection);
      let room: Room | undefined;
      if (hello.resume && typeof hello.resume === 'object') {
        // The credential of a seat that already moved on leads to where it moved: the phone may
        // have lost its connection before the new one arrived.
        const resume = this.latestSeat(hello.resume);
        const entry = typeof resume.sessionId === 'string' ? this.sessions.get(resume.sessionId) : undefined;
        const session = entry?.session;
        if (!entry || !session || session.isTerminal()) {
          // A table from before a restart, or one that has ended.
          connection.send({ t: 'reset', reason: session ? 'session-ended' : 'unknown', ended: session?.view().session.endedReason });
        } else if (!session.checkToken(resume.participantId, resume.token)) {
          connection.send({ t: 'reset', reason: 'removed' });
        } else {
          // The same seat, marker and progress: reconnecting never creates a participant.
          connection.participantId = resume.participantId;
          connection.sessionId = session.sessionId;
          room = entry.room;
          if (resume !== hello.resume) connection.send({ t: 'credentials', resume });
          session.participantConnection(resume.participantId, true);
        }
      }
      room ??= connection.joinCode ? this.rooms.get(connection.joinCode) : connection.screen ? this.linkedRoom(connection.screen) : undefined;
      this.attach(connection, room);
    }
    if (previous && previous !== connection.room) this.queueBroadcast(previous);
    if (connection.room) this.queueBroadcast(connection.room);
    this.sendView(connection);
  }

  private latestSeat(resume: Resume): Resume {
    let seat = resume;
    for (;;) {
      const move = this.sessions.get(seat.sessionId)?.moves.get(seat.participantId);
      if (!move || move.token !== seat.token) return seat;
      seat = move.to;
    }
  }

  /** Sits this connection at a seat it already took. False when that seat is gone. */
  private returnTo(connection: Connection, seat: Resume): boolean {
    const resume = this.latestSeat(seat);
    const entry = this.sessions.get(resume.sessionId);
    if (!entry?.session.checkToken(resume.participantId, resume.token)) return false;
    connection.participantId = resume.participantId;
    connection.sessionId = resume.sessionId;
    connection.joinCode = entry.room.code;
    this.attach(connection, entry.room);
    connection.send({ t: 'credentials', resume });
    entry.session.participantConnection(resume.participantId, true);
    this.queueBroadcast(entry.room);
    return true;
  }

  /** This connection stops speaking for the seat it had; the seat sees it as away. */
  private release(connection: Connection): void {
    const { participantId, sessionId } = connection;
    connection.participantId = undefined;
    connection.sessionId = undefined;
    const entry = sessionId ? this.sessions.get(sessionId) : undefined;
    if (entry && participantId && !this.participantOnline(participantId)) entry.session.participantConnection(participantId, false);
  }

  private linkedRoom(token: string): Room | undefined {
    const code = this.screens.get(token);
    return code ? this.rooms.get(code) : undefined;
  }

  private watchedRoom(connection: Connection): Room | undefined {
    if (connection.joinCode) return this.rooms.get(connection.joinCode);
    return connection.screen ? this.linkedRoom(connection.screen) : undefined;
  }

  private command(connection: Connection, envelope: CommandEnvelope): void {
    if (typeof envelope.eventId !== 'string' || !envelope.cmd || typeof envelope.cmd !== 'object') return;
    const reply = (r: Outcome) => connection.send({ t: 'reply', eventId: envelope.eventId, ...r });
    // Screens only watch: nothing they send can change a table.
    if (connection.role !== 'play') return reply({ ok: false, code: 'unauthorized', message: 'a tela grande só acompanha a sala.' });
    const cmd = envelope.cmd as PlayCommand;
    if (cmd.c === 'create' || cmd.c === 'join') {
      const taken = this.arrivals.get(envelope.eventId);
      if (taken && this.returnTo(connection, taken)) return reply({ ok: true });
      const outcome = cmd.c === 'create' ? this.create(connection, cmd) : this.join(connection, cmd);
      const seat = outcome.ok ? this.seatOf(connection) : undefined;
      if (seat) this.arrivals.set(envelope.eventId, seat);
      return reply(outcome);
    }
    const entry = connection.sessionId ? this.sessions.get(connection.sessionId) : undefined;
    if (!entry || !connection.participantId) return reply({ ok: false, code: 'no-session', message: 'você ainda não entrou numa sala.' });
    if (envelope.sessionId && envelope.sessionId !== entry.session.sessionId) return reply({ ok: false, code: 'session-ended', message: 'essa partida já terminou.' });
    if (cmd.c === 'again') return reply(this.again(connection, entry));
    if (cmd.c === 'leave' && entry.session.phase === 'result') return reply(this.leaveResult(connection, entry.session, entry.room));
    connection.send(entry.session.command({ role: 'play', participantId: connection.participantId }, envelope.eventId, cmd));
    this.settle(entry.room);
  }

  private seatOf(connection: Connection): Resume | undefined {
    const { participantId, sessionId } = connection;
    const token = participantId && sessionId ? this.sessions.get(sessionId)?.session.participant(participantId)?.token : undefined;
    return token ? { sessionId: sessionId!, participantId: participantId!, token } : undefined;
  }

  private seatedLive(connection: Connection): boolean {
    const entry = connection.sessionId ? this.sessions.get(connection.sessionId) : undefined;
    return !!entry && !entry.session.isTerminal() && !!connection.participantId;
  }

  private create(connection: Connection, cmd: { nickname: string; screen?: string }): Outcome {
    if (this.seatedLive(connection)) return { ok: false, code: 'bad-request', message: 'este aparelho já está numa sala.' };
    const token = typeof cmd.screen === 'string' && TOKEN.test(cmd.screen) ? cmd.screen : undefined;
    // A second scan of the same screen's QR joins the room the first one started.
    const linked = token ? this.linkedRoom(token) : undefined;
    if (linked?.joinTarget()?.joinOpen) return this.seat(connection, linked, cmd.nickname);
    // An old photo of a screen's QR never takes that screen from a table being played.
    const relink = !!token && !linked?.occupied();
    if (this.rooms.size >= this.limits.rooms || !this.allowCreate(connection.address)) {
      return { ok: false, code: 'busy', message: 'muitas salas abertas agora. tente de novo em alguns minutos.' };
    }
    const room = this.newRoom();
    const outcome = this.seat(connection, room, cmd.nickname);
    if (!outcome.ok) {
      this.removeRoom(room);
      return outcome;
    }
    if (token && relink) {
      room.screen = token;
      this.screens.set(token, room.code);
      // Screens showing that QR now show this room (also one still naming a room that is gone).
      for (const c of this.connections) {
        if (c.role === 'stage' && c.screen === token && (!c.joinCode || !this.rooms.has(c.joinCode))) {
          c.joinCode = undefined;
          this.attach(c, room);
          this.sendView(c);
        }
      }
    }
    return outcome;
  }

  private allowCreate(address: string | undefined): boolean {
    const key = address ?? 'unknown';
    const now = this.o.clock.now();
    const recent = (this.creates.get(key) ?? []).filter((t) => now - t < this.limits.createWindow);
    if (recent.length >= this.limits.createsPerAddress) return false;
    recent.push(now);
    this.creates.set(key, recent);
    return true;
  }

  private join(connection: Connection, cmd: { joinCode: string; nickname: string }): Outcome {
    if (this.seatedLive(connection)) return { ok: false, code: 'bad-request', message: 'este aparelho já está numa sala.' };
    const room = typeof cmd.joinCode === 'string' ? this.rooms.get(cmd.joinCode.trim().toUpperCase()) : undefined;
    if (!room) return { ok: false, code: 'join-code', message: 'este código não abre nenhuma sala agora.' };
    return this.seat(connection, room, cmd.nickname);
  }

  /** Takes a seat at the room's table being formed. */
  private seat(connection: Connection, room: Room, nickname: string, preferredSeat?: SeatIndex): Outcome {
    const target = room.joinTarget();
    if (!target) return { ok: false, code: 'join-closed', message: 'a partida desta sala já começou.' };
    const outcome = target.join(typeof nickname === 'string' ? nickname : '', preferredSeat);
    if (!outcome.ok) return { ok: false, code: outcome.code, message: outcome.message };
    connection.participantId = outcome.participant.participantId;
    connection.sessionId = target.sessionId;
    connection.joinCode = room.code;
    this.attach(connection, room);
    connection.send({ t: 'credentials', resume: { sessionId: target.sessionId, participantId: outcome.participant.participantId, token: outcome.participant.token } });
    target.maybeAutoStart();
    this.settle(room);
    this.queueBroadcast(room);
    return { ok: true };
  }

  /** After a result: the same person, the same name and (when free) the same seat, at the room's next table. */
  private again(connection: Connection, { session, room, moves }: Table): Outcome {
    if (session.phase !== 'result' || room.current !== session) return { ok: false, code: 'wrong-phase', message: 'esta partida ainda não terminou.' };
    const me = session.seated().find((p) => p.participantId === connection.participantId);
    if (!me) return { ok: false, code: 'unauthorized', message: 'esta vaga não existe mais.' };
    // Another tab of this phone, or this one before a drop, already moved: one person, one seat.
    const moved = moves.get(me.participantId);
    if (moved && this.returnTo(connection, moved.to)) return { ok: true };
    room.next ??= this.newSession(room);
    const previous = this.seatOf(connection)!;
    const outcome = this.seat(connection, room, me.nickname, me.seat);
    if (!outcome.ok) return outcome;
    const next = this.seatOf(connection);
    if (next) moves.set(previous.participantId, { token: previous.token, to: next });
    room.moved.add(previous.participantId);
    // Everyone is at the next table: the result has been seen, screens follow them.
    if (room.current === session && this.everyoneDone(room, session)) this.promote(room);
    return outcome;
  }

  /** Leaving after a result: this phone is thanked and freed; the result stays for everyone else. */
  private leaveResult(connection: Connection, session: Session, room: Room): Outcome {
    const participantId = connection.participantId!;
    room.moved.add(participantId);
    this.revoke(room, session.sessionId, participantId, 'session-ended', 'closed');
    if (room.current === session && this.everyoneDone(room, session)) {
      room.next ??= this.newSession(room);
      this.promote(room);
    }
    this.queueBroadcast(room);
    return { ok: true };
  }

  /** Every seat of this table has moved to the next one or left. */
  private everyoneDone(room: Room, session: Session): boolean {
    const seated = session.seated();
    return seated.length > 0 && seated.every((p) => room.moved.has(p.participantId));
  }

  private revoke(room: Room, sessionId: string, participantId: string, reason: Reset['reason'], ended?: SessionView['endedReason']): void {
    for (const c of room.connections) {
      if (c.sessionId === sessionId && c.participantId === participantId) {
        c.send({ t: 'reset', reason, ended });
        c.participantId = undefined;
        c.sessionId = undefined;
      }
    }
  }

  // ---------- views ----------

  private origin(connection: Connection): string | undefined {
    if (this.o.publicUrl) return this.o.publicUrl;
    const check = connection.origin ? checkPublicUrl(connection.origin, false) : undefined;
    return check?.ok ? check.origin : undefined;
  }

  private roomView(room: Room, origin: string | undefined): RoomView {
    const target = room.joinTarget();
    const view: RoomView = {
      code: room.code,
      joinUrl: origin ? joinUrl(origin, room.code) : undefined,
      open: !!target?.joinOpen,
      screens: room.screens(),
    };
    if (room.next && room.current.phase === 'result') {
      view.next = { seats: room.next.seated().map(({ seat, nickname }) => ({ seat, nickname })) };
    }
    return view;
  }

  viewFor(connection: Connection): StationView {
    const role = connection.role ?? 'play';
    const origin = this.origin(connection);

    if (role === 'stage') {
      const room = connection.room;
      if (!room) {
        return {
          role,
          session: null,
          watch: { status: connection.joinCode ? 'unknown' : 'idle', code: connection.joinCode },
          pairUrl: connection.screen && origin ? `${origin}/play?tela=${encodeURIComponent(connection.screen)}` : undefined,
        };
      }
      return { role, session: room.current.view().session, room: this.roomView(room, origin), watch: { status: 'watching', code: room.code } };
    }

    const entry = connection.sessionId ? this.sessions.get(connection.sessionId) : undefined;
    if (entry && connection.participantId) {
      const { session, you } = entry.session.view(connection.participantId);
      return { role, session, you, room: this.roomView(entry.room, origin) };
    }

    const fromScreen = !!connection.screen;
    const room = connection.room;
    if (!room) {
      if (connection.joinCode) return { role, session: null, join: { code: connection.joinCode, status: 'unknown' } };
      return { role, session: null, join: { status: 'new', fromScreen } };
    }
    const target = room.joinTarget();
    const status = !target ? 'closed' : !target.eligibleGames.length ? 'unavailable' : target.joinOpen ? 'open' : 'full';
    // From a screen's QR whose room can't take anyone: start another one instead.
    if (fromScreen && !connection.joinCode && status !== 'open') return { role, session: null, join: { status: 'new', fromScreen } };
    return {
      role,
      session: status === 'open' ? target!.view().session : null,
      room: this.roomView(room, origin),
      join: { code: room.code, status, fromScreen },
    };
  }

  private sendView(connection: Connection): void {
    connection.send({ t: 'state', serverTime: this.o.clock.now(), view: this.viewFor(connection) });
  }

  /** One snapshot per connection of the room per tick, however many changes happened in it. */
  private queueBroadcast(room: Room): void {
    if (this.queued.has(room)) return;
    this.queued.add(room);
    queueMicrotask(() => {
      this.queued.delete(room);
      for (const c of room.connections) if (c.role && this.connections.has(c)) this.sendView(c);
    });
  }

  /** For tests and diagnostics. */
  newEventId(): string {
    return randomBytes(8).toString('hex');
  }
}
