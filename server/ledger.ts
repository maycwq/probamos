// Stock, reservations and deliveries. This is the only state that outlives a
// session and a server restart: a delivered alfajor must stay delivered, and a
// unit must never be decremented twice. No personal data is stored; a winner is
// kept as seat letter and check code only.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { AwardStatus, PendingAwardView, StockView } from '../src/shared/protocol.ts';
import type { GameId } from '../src/shared/rules.ts';

interface AwardRecord {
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

interface LedgerData {
  version: 1;
  physical: number;
  prizeEnabled: boolean;
  updatedAt: number;
  /** sessionId → reserved at. One unit per prized session. */
  reservations: Record<string, number>;
  awards: Record<string, AwardRecord>;
}

export type DeliveryOutcome =
  | { ok: true; deliveryId: string; deliveredAt: number; repeated: boolean }
  | { ok: false; reason: 'unknown-result' | 'not-pending' };

export class Ledger {
  private data: LedgerData;
  private readonly file: string | null;
  private readonly bootedAt = Date.now();

  constructor(file: string | null) {
    this.file = file;
    this.data = { version: 1, physical: 0, prizeEnabled: true, updatedAt: Date.now(), reservations: {}, awards: {} };
    if (file) {
      try {
        this.data = JSON.parse(readFileSync(file, 'utf8')) as LedgerData;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
    }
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
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    renameSync(tmp, this.file);
  }
}
