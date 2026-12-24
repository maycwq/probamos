// Drives a real Hub with a manual clock and in-process connections, so tests
// go through the same routing, rooms, credentials and views as the WebSocket server.

import type { ContentCatalog } from '../content/types.ts';
import { ManualClock } from '../clock.ts';
import { BANCADA_CATALOG } from '../content/bancada.ts';
import { CARDS_CATALOG } from '../content/cards.ts';
import { EYES_CATALOG } from '../content/eyes.ts';
import { Hub, type Connection, type HubLimits } from '../hub.ts';
import type {
  AnswerPayload, Command, Reply, Resume, Role, ServerMessage, StationView,
} from '../../src/shared/protocol.ts';
import type { GameId } from '../../src/shared/rules.ts';
import { DEFAULT_TIMINGS } from '../../src/shared/timings.ts';

export const T = DEFAULT_TIMINGS;

/** Small deterministic PRNG so draws and content picks repeat between runs. */
export function seeded(seed = 7): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class TestClient {
  readonly inbox: ServerMessage[] = [];
  readonly conn: Connection;
  resume?: Resume;
  readonly role: Role;
  private readonly station: Hub;
  private n = 0;

  constructor(station: Hub, role: Role, origin?: string, address?: string) {
    this.station = station;
    this.role = role;
    this.conn = station.connect((m: ServerMessage) => {
      this.inbox.push(m);
      if (m.t === 'credentials') this.resume = m.resume;
      if (m.t === 'reset') this.resume = undefined;
    }, origin, address);
  }

  hello(extra: Record<string, unknown> = {}): this {
    this.station.receive(this.conn, { t: 'hello', role: this.role, resume: this.resume, ...extra });
    return this;
  }

  // Event ids must be unique per participant across devices and reloads, like the real client's.
  /** Sends without expecting the reply now (the station may answer later). */
  post(cmd: Command, eventId = `${this.role}-${++this.n}-${Math.random().toString(36).slice(2)}`): () => Reply | undefined {
    const view = this.view();
    this.station.receive(this.conn, { t: 'cmd', eventId, sessionId: view.session?.sessionId, rev: view.session?.rev, cmd });
    return () => [...this.inbox].reverse().find((m): m is Reply => m.t === 'reply' && m.eventId === eventId);
  }

  send(cmd: Command, eventId = `${this.role}-${++this.n}-${Math.random().toString(36).slice(2)}`): Reply {
    const view = this.view();
    this.station.receive(this.conn, { t: 'cmd', eventId, sessionId: view.session?.sessionId, rev: view.session?.rev, cmd });
    const reply = [...this.inbox].reverse().find((m): m is Reply => m.t === 'reply' && m.eventId === eventId);
    if (!reply) throw new Error(`no reply for ${eventId}`);
    return reply;
  }

  view(): StationView {
    return this.station.viewFor(this.conn);
  }

  disconnect(): void {
    this.station.disconnect(this.conn);
  }

  resets(): string[] {
    return this.inbox.filter((m) => m.t === 'reset').map((m) => (m as { reason: string }).reason);
  }
}

export function setup(options: { catalog?: ContentCatalog; finalDrawIndex?: (count: number) => number; emptyCatalog?: boolean; approvedOnly?: boolean; cardsCount?: number; seed?: number; publicUrl?: string | null; stageOrigin?: string; limits?: Partial<HubLimits>; clock?: ManualClock } = {}) {
  const clock = options.clock ?? new ManualClock();
  const hub = new Hub({
    timings: T,
    cardsCount: options.cardsCount ?? 5,
    finalDrawIndex: options.finalDrawIndex,
    catalog: options.catalog ?? (options.emptyCatalog ? { eyes: [], bancada: [], cards: [] } : { eyes: EYES_CATALOG, bancada: BANCADA_CATALOG, cards: CARDS_CATALOG }),
    allowedContent: new Set(options.approvedOnly ? ['approved'] : ['approved', 'development']),
    clock,
    random: seeded(options.seed),
    publicUrl: options.publicUrl,
    limits: options.limits,
  });
  // One room, opened empty so tests can watch it before anyone sits; a screen follows it.
  const room = hub.openRoom();
  const session = room.current;
  const stage = new TestClient(hub, 'stage', options.stageOrigin).hello({ joinCode: room.code });

  const seated: TestClient[] = [];
  const phone = (nickname: string) => {
    const client = new TestClient(hub, 'play').hello({ joinCode: room.code });
    const reply = client.send({ c: 'join', joinCode: room.code, nickname });
    if (!reply.ok) throw new Error(`join failed: ${reply.code}`);
    seated.push(client);
    return client;
  };

  /** Closes the group the way the table does: a full table already started; otherwise a seated phone taps "start". */
  const lock = (): Reply => {
    if (room.current.phase !== 'lobby') return { t: 'reply', eventId: 'auto-start', ok: true };
    const someone = seated.find((c) => c.view().you) ?? seated[0];
    if (!someone) throw new Error('nobody is seated');
    return someone.send({ c: 'start' });
  };

  /** Starts the round, votes unanimously for a game and lets the introduction run. */
  const startGame = (phones: TestClient[], game: GameId) => {
    expectOk(lock());
    for (const p of phones) expectOk(p.send({ c: 'vote', gameId: game }));
    clock.advance(T.introHold);
  };

  /** Everyone in play confirms the assets; the shared countdown starts. Screens never confirm anything. */
  const ackAll = (phones: TestClient[]) => {
    const challengeId = stage.view().session!.challenge!.challengeId;
    for (const p of phones) if (p.view().session?.seats.find((s) => s.participantId === p.view().you?.participantId)?.inPlay) p.send({ c: 'ack', challengeId });
    return challengeId;
  };

  const phase = () => room.current.phase;

  return { clock, hub, room, session, stage, phone, lock, startGame, ackAll, phase };
}

export function expectOk(reply: Reply): Reply {
  if (!reply.ok) throw new Error(`expected ok, got ${reply.code}: ${reply.message}`);
  return reply;
}

export function eyesAnswerNow(clientsAnswers: [TestClient, AnswerPayload][]): Reply[] {
  return clientsAnswers.map(([client, payload]) => {
    const challengeId = client.view().session!.challenge!.challengeId;
    return client.send({ c: 'commit', challengeId, payload });
  });
}
