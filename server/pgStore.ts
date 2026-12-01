// Stock, deliveries and rounds kept in Postgres (DATABASE_URL), for hosts whose disk
// is erased on every restart, such as Render's free plan. Tables are created on the
// first boot.
//
// The referee stays synchronous: each change is written behind it, in order, one
// transaction per batch, and only the records that changed. settled() resolves once
// everything so far is durable, and the station waits for it before confirming
// anything to the staff, so a confirmed delivery can never be lost to a restart and
// handed out twice. While the database refuses writes, the store keeps retrying the
// latest state and says so (state 'retrying').

import pg from 'pg';
import type { LedgerStorage } from '../src/shared/protocol.ts';
import type { AwardRecord, DeviceRecord, LedgerData, LedgerStore, RoundRecord } from './ledger.ts';

const SCHEMA = `
create table if not exists probamos_state (
  id smallint primary key check (id = 1),
  physical integer not null,
  prize_enabled boolean not null,
  reservations jsonb not null,
  updated_at bigint not null
);
create table if not exists probamos_awards (result_id text primary key, record jsonb not null);
create table if not exists probamos_rounds (session_id text primary key, record jsonb not null);
create table if not exists probamos_devices (device_id text primary key, record jsonb not null);
alter table probamos_state add column if not exists team_link integer not null default 0;
`;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Snapshot {
  state: string;
  awards: Map<string, string>;
  rounds: Map<string, string>;
  devices: Map<string, string>;
}

function snapshot(data: LedgerData): Snapshot {
  return {
    state: JSON.stringify([data.physical, data.prizeEnabled, data.reservations, data.teamLink ?? 0]),
    awards: new Map(Object.entries(data.awards).map(([id, a]) => [id, JSON.stringify(a)])),
    rounds: new Map(Object.entries(data.rounds ?? {}).map(([id, r]) => [id, JSON.stringify(r)])),
    devices: new Map(Object.entries(data.devices ?? {}).map(([id, d]) => [id, JSON.stringify(d)])),
  };
}

function changed(next: Map<string, string>, written: Map<string, string>): [string[], string[]] {
  const ids: string[] = [];
  const records: string[] = [];
  for (const [id, json] of next) {
    if (written.get(id) === json) continue;
    ids.push(id);
    records.push(json);
  }
  return [ids, records];
}

class PgStore implements LedgerStore {
  state: LedgerStorage = 'saved';
  onState?: (state: LedgerStorage) => void;
  private current: LedgerData | null = null;
  private dirty = false;
  private running: Promise<void> | null = null;
  private waiters: (() => void)[] = [];
  private written: Snapshot;
  private readonly pool: pg.Pool;
  private readonly log: (line: string) => void;

  constructor(pool: pg.Pool, loaded: LedgerData | null, log: (line: string) => void) {
    this.pool = pool;
    this.log = log;
    this.written = loaded ? snapshot(loaded) : { state: '', awards: new Map(), rounds: new Map(), devices: new Map() };
  }

  save(data: LedgerData): void {
    this.current = data;
    this.dirty = true;
    if (this.state === 'saved') this.setState('saving');
    this.running ??= this.loop();
  }

  settled(): Promise<void> | null {
    if (!this.running) return null;
    return new Promise((resolve) => this.waiters.push(resolve));
  }

  private setState(state: LedgerStorage): void {
    if (this.state === state) return;
    this.state = state;
    this.onState?.(state);
  }

  private async loop(): Promise<void> {
    let delay = 500;
    while (this.dirty) {
      this.dirty = false;
      const next = snapshot(this.current!);
      const updatedAt = this.current!.updatedAt;
      try {
        await this.write(next, updatedAt);
        this.written = next;
        delay = 500;
        if (!this.dirty) this.setState('saved');
      } catch (error) {
        this.dirty = true;
        this.setState('retrying');
        this.log(`ledger: database write failed, retrying in ${delay} ms (${(error as Error).message})`);
        await wait(delay);
        delay = Math.min(delay * 2, 15_000);
      }
    }
    this.running = null;
    const waiters = this.waiters;
    this.waiters = [];
    for (const resolve of waiters) resolve();
  }

  private async write(next: Snapshot, updatedAt: number): Promise<void> {
    const [awardIds, awardRecords] = changed(next.awards, this.written.awards);
    const [roundIds, roundRecords] = changed(next.rounds, this.written.rounds);
    const [deviceIds, deviceRecords] = changed(next.devices, this.written.devices);
    if (next.state === this.written.state && !awardIds.length && !roundIds.length && !deviceIds.length) return;
    const client = await this.pool.connect();
    let broken: Error | undefined;
    try {
      await client.query('begin');
      if (next.state !== this.written.state) {
        const [physical, prizeEnabled, reservations, teamLink] = JSON.parse(next.state) as [number, boolean, Record<string, number>, number];
        await client.query(
          `insert into probamos_state (id, physical, prize_enabled, reservations, updated_at, team_link) values (1, $1, $2, $3, $4, $5)
           on conflict (id) do update set physical = excluded.physical, prize_enabled = excluded.prize_enabled,
             reservations = excluded.reservations, updated_at = excluded.updated_at, team_link = excluded.team_link`,
          [physical, prizeEnabled, JSON.stringify(reservations), updatedAt, teamLink],
        );
      }
      if (awardIds.length) {
        await client.query(
          `insert into probamos_awards (result_id, record) select * from unnest($1::text[], $2::jsonb[])
           on conflict (result_id) do update set record = excluded.record`,
          [awardIds, awardRecords],
        );
      }
      if (roundIds.length) {
        await client.query(
          `insert into probamos_rounds (session_id, record) select * from unnest($1::text[], $2::jsonb[])
           on conflict (session_id) do update set record = excluded.record`,
          [roundIds, roundRecords],
        );
      }
      if (deviceIds.length) {
        await client.query(
          `insert into probamos_devices (device_id, record) select * from unnest($1::text[], $2::jsonb[])
           on conflict (device_id) do update set record = excluded.record`,
          [deviceIds, deviceRecords],
        );
      }
      await client.query('commit');
    } catch (error) {
      broken = error as Error;
      await client.query('rollback').catch(() => undefined);
      throw error;
    } finally {
      // A connection that failed mid-transaction is dropped, not reused.
      client.release(broken);
    }
  }
}

async function load(pool: pg.Pool): Promise<LedgerData | null> {
  const state = await pool.query<{ physical: number; prize_enabled: boolean; reservations: Record<string, number>; updated_at: string; team_link: number }>(
    'select physical, prize_enabled, reservations, updated_at, team_link from probamos_state where id = 1',
  );
  const awards = await pool.query<{ record: AwardRecord }>('select record from probamos_awards');
  const rounds = await pool.query<{ record: RoundRecord }>('select record from probamos_rounds');
  const devices = await pool.query<{ record: DeviceRecord }>('select record from probamos_devices');
  const row = state.rows[0];
  if (!row && !awards.rowCount && !rounds.rowCount && !devices.rowCount) return null;
  return {
    version: 1,
    physical: row?.physical ?? 0,
    prizeEnabled: row?.prize_enabled ?? true,
    updatedAt: Number(row?.updated_at ?? Date.now()),
    reservations: row?.reservations ?? {},
    awards: Object.fromEntries(awards.rows.map(({ record }) => [record.resultId, record])),
    rounds: Object.fromEntries(rounds.rows.map(({ record }) => [record.sessionId, record])),
    devices: Object.fromEntries(devices.rows.map(({ record }) => [record.deviceId, record])),
    teamLink: row?.team_link ?? 0,
  };
}

/**
 * Neon's connection strings speak libpq: `sslmode=require&channel_binding=require`.
 * node-postgres already verifies the certificate for `require` and asks for
 * `verify-full` to say so (or it warns on every connection), and takes channel
 * binding (SCRAM-SHA-256-PLUS) as a client option instead of a URL parameter.
 */
export function poolConfig(url: string): pg.PoolConfig {
  const parsed = new URL(url);
  const channelBinding = parsed.searchParams.get('channel_binding');
  parsed.searchParams.delete('channel_binding');
  if (parsed.searchParams.get('sslmode') === 'require') parsed.searchParams.set('sslmode', 'verify-full');
  return {
    connectionString: parsed.toString(),
    enableChannelBinding: channelBinding === 'require' || channelBinding === 'prefer',
    // One connection: writes are serialized anyway, and Neon's free plan counts connections.
    max: 1,
    // Let the database scale to zero between writes (Neon suspends after 5 idle minutes).
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 20_000,
  };
}

/**
 * Connects, creates the tables if needed and loads the ledger. A database that
 * is waking up (Neon scales to zero) or a network blip at boot is retried for
 * about a minute before giving up.
 */
export async function openPgStore(url: string, log: (line: string) => void = console.log): Promise<{ store: LedgerStore; data: LedgerData | null }> {
  const pool = new pg.Pool(poolConfig(url));
  // An idle connection dropped by the server must not take the referee down.
  pool.on('error', (error) => log(`ledger: idle database connection closed (${error.message})`));
  let delay = 1_000;
  for (let attempt = 1; ; attempt++) {
    try {
      await pool.query(SCHEMA);
      const data = await load(pool);
      return { store: new PgStore(pool, data, log), data };
    } catch (error) {
      if (attempt >= 6) throw new Error(`could not reach the database: ${(error as Error).message}`);
      log(`ledger: database not ready (${(error as Error).message}), retrying in ${delay} ms`);
      await wait(delay);
      delay *= 2;
    }
  }
}
