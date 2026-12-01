// Stock, reservations, deliveries and the record of every round. This is the only
// state that outlives a session and a server restart: a delivered alfajor must stay
// delivered, and a unit must never be decremented twice. No personal data is stored;
// a winner is kept as seat letter, nickname and check code only.
//
// The ledger itself is synchronous, like the referee. Where it is kept is a store:
// a file, memory (tests), or Postgres (server/pgStore.ts), which writes behind and
// tells the station when every change so far is durable.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { AwardStatus, LedgerStorage, PendingAwardView, StockView } from '../src/shared/protocol.ts';
import type { GameId } from '../src/shared/rules.ts';

export interface AwardRecord {
  resultId: string;
  sessionId: string;
  game: GameId;
  winnerLabel: string;
  checkCode: string;
  finalizedAt: number;
  status: AwardStatus;
  deliveryId?: string;
  deliveredAt?: number;
  reason?: string;
  closedAt?: number;
}

export type RoundOutcome = 'winner' | 'technical-draw' | 'cancelled' | 'back-to-lobby' | 'interrupted';

/** One match, from the moment the group closes to its end. */
export interface RoundRecord {
  sessionId: string;
  openedAt: number;
  players: number;
  prized: boolean;
  game?: GameId;
  outcome?: RoundOutcome;
  /** Why it ended without a winner (the session's ended reason). */
  reason?: string;
  closedAt?: number;
}

/** A staff device (phone or the stage notebook). Only a hash of its credential is kept. */
export interface DeviceRecord {
  deviceId: string;
  label: string;
  tokenHash: string;
  pairedAt: number;
  revokedAt?: number;
  /** 'stage' for a notebook that came in as the stage; phones otherwise. */
  kind?: DeviceKind;
}

export type DeviceKind = 'phone' | 'stage';

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export interface LedgerData {
  version: 1;
  physical: number;
  prizeEnabled: boolean;
  updatedAt: number;
  /** sessionId → reserved at. One unit per prized session. */
  reservations: Record<string, number>;
  awards: Record<string, AwardRecord>;
  rounds?: Record<string, RoundRecord>;
  devices?: Record<string, DeviceRecord>;
  /** Which team link is valid: replacing the link moves to the next one. */
  teamLink?: number;
}

export function emptyLedger(): LedgerData {
  return { version: 1, physical: 0, prizeEnabled: true, updatedAt: Date.now(), reservations: {}, awards: {}, rounds: {}, devices: {}, teamLink: 0 };
}

export interface LedgerStore {
  /** Called after every change with the whole state; the store may finish later. */
  save(data: LedgerData): void;
  /** Resolves once every change saved so far is durable; null when nothing is waiting. */
  settled(): Promise<void> | null;
  /** 'saved', 'saving', or 'retrying' while the storage refuses writes. */
  readonly state: LedgerStorage;
  /** Told whenever state changes, so the staff screen can show it. */
  onState?: (state: LedgerStorage) => void;
}

/** Keeps nothing: tests, and LEDGER_FILE=memory. */
export function memoryStore(): LedgerStore {
  return { save() {}, settled: () => null, state: 'saved' };
}

/** A JSON file written atomically on every change: one machine with a real disk. */
export function fileStore(file: string): { store: LedgerStore; data: LedgerData | null } {
  let data: LedgerData | null = null;
  try {
    data = JSON.parse(readFileSync(file, 'utf8')) as LedgerData;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  const store: LedgerStore = {
    save(current) {
      mkdirSync(dirname(file), { recursive: true });
      const tmp = `${file}.tmp`;
      writeFileSync(tmp, JSON.stringify(current, null, 2));
      renameSync(tmp, file);
    },
    settled: () => null,
    state: 'saved',
  };
  return { store, data };
}

export type DeliveryOutcome =
  | { ok: true; deliveryId: string; deliveredAt: number; repeated: boolean }
  | { ok: false; reason: 'unknown-result' | 'not-pending' };

export class Ledger {
  private data: LedgerData;
  private readonly bootedAt = Date.now();
  readonly store: LedgerStore;

  constructor(store: LedgerStore = memoryStore(), data: LedgerData | null = null) {
    this.store = store;
    this.data = data ?? emptyLedger();
    this.data.rounds ??= {};
    this.data.devices ??= {};
    this.data.teamLink ??= 0;
  }

  /** Resolves once every change so far is durable; null when nothing is waiting. */
  settled(): Promise<void> | null {
    return this.store.settled();
  }

  /**
   * After a restart no round can still be running: sessions live in memory. Rounds
   * that were open are recorded as interrupted, without a winner.
   */
  interruptOpenRounds(): string[] {
    const open = Object.values(this.data.rounds!).filter((r) => !r.outcome);
    const now = Date.now();
    for (const r of open) Object.assign(r, { outcome: 'interrupted', reason: 'restart', closedAt: now });
    if (open.length) this.save();
    return open.map((r) => r.sessionId);
  }

  /**
   * Sessions live in memory, so after a restart no reservation can belong to a
   * live session. Reservations held by a pending award stay: the operator still
   * resolves that award by hand.
   */
  releaseOrphanReservations(): string[] {
    const pendingSessions = new Set(
      Object.values(this.data.awards).filter((a) => a.status === 'pending').map((a) => a.sessionId),
    );
    const released = Object.keys(this.data.reservations).filter((id) => !pendingSessions.has(id));
    for (const id of released) delete this.data.reservations[id];
    if (released.length) this.save();
    return released;
  }

  stock(): StockView {
    const reserved = Object.keys(this.data.reservations).length;
    return {
      physical: this.data.physical,
      reserved,
      available: Math.max(0, this.data.physical - reserved),
      prizeEnabled: this.data.prizeEnabled,
    };
  }

  /** Whether a new session could be prized right now, and why not. */
  prospect(): { prized: true } | { prized: false; reason: 'no-stock' | 'disabled' } {
    if (!this.data.prizeEnabled) return { prized: false, reason: 'disabled' };
    if (this.stock().available < 1) return { prized: false, reason: 'no-stock' };
    return { prized: true };
  }

  reserve(sessionId: string): boolean {
    if (this.data.reservations[sessionId]) return true;
    if (!this.prospect().prized) return false;
    this.data.reservations[sessionId] = Date.now();
    this.save();
    return true;
  }

  release(sessionId: string): void {
    if (!this.data.reservations[sessionId]) return;
    delete this.data.reservations[sessionId];
    this.save();
  }

  setPhysical(physical: number): void {
    this.data.physical = Math.max(0, Math.floor(physical));
    this.save();
  }

  setPrizeEnabled(enabled: boolean): void {
    this.data.prizeEnabled = enabled;
    this.save();
  }

  recordAward(record: Omit<AwardRecord, 'status'>): void {
    this.data.awards[record.resultId] = { ...record, status: 'pending' };
    this.save();
  }

  award(resultId: string): AwardRecord | undefined {
    return this.data.awards[resultId];
  }

  /** One transaction per resultId: repeated confirmations return the first delivery. */
  deliver(resultId: string): DeliveryOutcome {
    const award = this.data.awards[resultId];
    if (!award) return { ok: false, reason: 'unknown-result' };
    if (award.status === 'delivered') {
      return { ok: true, deliveryId: award.deliveryId!, deliveredAt: award.deliveredAt!, repeated: true };
    }
    if (award.status !== 'pending') return { ok: false, reason: 'not-pending' };
    const deliveredAt = Date.now();
    award.status = 'delivered';
    award.deliveryId = randomUUID();
    award.deliveredAt = deliveredAt;
    award.closedAt = deliveredAt;
    this.data.physical = Math.max(0, this.data.physical - 1);
    delete this.data.reservations[award.sessionId];
    this.save();
    return { ok: true, deliveryId: award.deliveryId, deliveredAt, repeated: false };
  }

  /** Declined (not eligible) or not collected: the result stays, the unit goes back. */
  closeWithoutDelivery(resultId: string, status: 'declined' | 'not-collected', reason: string): boolean {
    const award = this.data.awards[resultId];
    if (!award) return false;
    if (award.status === status) return true;
    if (award.status !== 'pending') return false;
    award.status = status;
    award.reason = reason;
    award.closedAt = Date.now();
    delete this.data.reservations[award.sessionId];
    this.save();
    return true;
  }

  /** The group closed: a match starts. Opening it again (after a return to the lobby) starts it over. */
  roundOpened(sessionId: string, players: number, prized: boolean): void {
    this.data.rounds![sessionId] = { sessionId, openedAt: Date.now(), players, prized };
    this.save();
  }

  /** A match ended. Only the first ending counts: a later cancel can't rewrite a result. */
  roundClosed(sessionId: string, outcome: RoundOutcome, details: { game?: GameId; reason?: string } = {}): void {
    const round = this.data.rounds![sessionId];
    if (!round || round.outcome) return;
    Object.assign(round, { outcome, closedAt: Date.now() }, details.game ? { game: details.game } : {}, details.reason ? { reason: details.reason } : {});
    this.save();
  }

  round(sessionId: string): RoundRecord | undefined {
    return this.data.rounds![sessionId];
  }

  /** Adds a staff device: a new credential, returned once and stored only as a hash. */
  addDevice(kind: DeviceKind = 'phone'): { deviceId: string; token: string; label: string } {
    const token = randomBytes(32).toString('base64url');
    const deviceId = randomUUID();
    const same = Object.values(this.data.devices!).filter((d) => (d.kind ?? 'phone') === kind).length;
    const label = `${kind === 'stage' ? 'notebook' : 'celular'} ${same + 1}`;
    this.data.devices![deviceId] = { deviceId, label, tokenHash: hashToken(token), pairedAt: Date.now(), ...(kind === 'stage' ? { kind } : {}) };
    this.save();
    return { deviceId, token, label };
  }

  teamLink(): number {
    return this.data.teamLink!;
  }

  /** The current team link stops working; devices already in stay. */
  replaceTeamLink(): void {
    this.data.teamLink! += 1;
    this.save();
  }

  /** The paired phone a credential belongs to, unless it was removed. */
  deviceByToken(token: string): DeviceRecord | undefined {
    const hash = hashToken(token);
    return Object.values(this.data.devices!).find((d) => d.tokenHash === hash && !d.revokedAt);
  }

  revokeDevice(deviceId: string): boolean {
    const device = this.data.devices![deviceId];
    if (!device || device.revokedAt) return false;
    device.revokedAt = Date.now();
    this.save();
    return true;
  }

  activeDevices(): DeviceRecord[] {
    return Object.values(this.data.devices!).filter((d) => !d.revokedAt).sort((a, b) => a.pairedAt - b.pairedAt);
  }

  /** Awards an operator still has to resolve, plus the latest closed ones for reference. */
  awardsForOps(): PendingAwardView[] {
    return Object.values(this.data.awards)
      .sort((a, b) => b.finalizedAt - a.finalizedAt)
      .filter((a, index) => a.status === 'pending' || index < 5)
      .map((a) => ({
        resultId: a.resultId,
        sessionId: a.sessionId,
        checkCode: a.checkCode,
        winnerLabel: a.winnerLabel,
        status: a.status,
        finalizedAt: a.finalizedAt,
        fromEarlierRun: a.finalizedAt < this.bootedAt,
      }));
  }

  private save(): void {
    this.data.updatedAt = Date.now();
    this.store.save(this.data);
  }
}
