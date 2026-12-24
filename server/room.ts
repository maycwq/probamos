// A room: one code, a group of up to three phones and any number of screens.
// It plays one table at a time. After a result, whoever wants another match sits
// at the room's next table; the room keeps its code, so the link, the QR and any
// screen keep working. Each table is its own Session with its own referee state,
// so one competition never leaks into the next.

import type { Connection } from './hub.ts';
import { CardDealer } from './games/card-dealer.ts';
import type { Session } from './session.ts';

export class Room {
  readonly code: string;
  /** The table every screen presents: the one being played, or the result or end just reached. */
  current!: Session;
  /** The room's next table, open while `current` still shows its result or its end. */
  next?: Session;
  /** Cards are dealt per room, so a group playing again meets new verbs first. */
  readonly dealer: CardDealer;
  /** Phones (seated or about to join) and screens attached to this room. */
  readonly connections = new Set<Connection>();
  /** The screen whose QR started this room, if any: a later scan of that QR joins it. */
  screen?: string;
  /** Participants of `current` who, after its result, moved to `next` or left. */
  readonly moved = new Set<string>();
  lastActivity: number;
  switchTimer?: unknown;
  /** Forgotten by the hub: its tables no longer reach anyone. */
  removed = false;

  constructor(code: string, now: number, random?: () => number) {
    this.code = code;
    this.lastActivity = now;
    this.dealer = new CardDealer(random && ((limit) => Math.floor(random() * limit)));
  }

  /** Where a new phone sits down: the next table if one is open, else the current one while it forms. */
  joinTarget(): Session | undefined {
    if (this.next && this.next.phase === 'lobby') return this.next;
    if (!this.next && this.current.phase === 'lobby') return this.current;
    return undefined;
  }

  /** Someone is seated at a table that is still alive. */
  occupied(): boolean {
    return [this.current, this.next].some((s) => s && !s.isTerminal() && s.seated().length > 0);
  }

  screens(): number {
    let n = 0;
    for (const c of this.connections) if (c.role === 'stage') n++;
    return n;
  }
}
