// The Postgres ledger store against a real database. Runs when TEST_DATABASE_URL
// points to a database the tests may wipe, e.g.
//   TEST_DATABASE_URL=postgres://probamos:probamos@localhost/probamos_test npm test

import pg from 'pg';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { Ledger } from '../ledger.ts';
import { openPgStore, poolConfig } from '../pgStore.ts';

const url = process.env.TEST_DATABASE_URL;
const quiet = () => {};

describe.skipIf(!url)('postgres ledger store', () => {
  const admin = new pg.Pool({ connectionString: url, max: 1 });
  afterAll(() => admin.end());
  beforeEach(async () => {
    await admin.query('drop table if exists probamos_state, probamos_awards, probamos_rounds, probamos_devices, held_state');
  });

  const reopen = async () => {
    const { store, data } = await openPgStore(url!, quiet);
    return new Ledger(store, data);
  };

  it('starts empty, then keeps stock, deliveries and rounds across a restart', async () => {
    const first = await openPgStore(url!, quiet);
    expect(first.data).toBeNull();
    const ledger = new Ledger(first.store, first.data);
    ledger.setPhysical(4);
    expect(ledger.reserve('s1')).toBe(true);
    ledger.roundOpened('s1', 3, true);
    ledger.recordAward({ resultId: 'r1', sessionId: 's1', game: 'cards', winnerLabel: 'A · Ana', checkCode: 'K7Q2', finalizedAt: 1 });
    ledger.roundClosed('s1', 'winner', { game: 'cards' });
    expect(ledger.deliver('r1')).toMatchObject({ ok: true, repeated: false });
    ledger.reserve('s2');
    ledger.roundOpened('s2', 2, true);
    const phone = ledger.addDevice();
    const lost = ledger.addDevice();
    ledger.revokeDevice(lost.deviceId);
    ledger.replaceTeamLink();
    await ledger.settled();
    expect(first.store.state).toBe('saved');

    const after = await reopen();
    expect(after.stock()).toMatchObject({ physical: 3, reserved: 1 });
    expect(after.award('r1')).toMatchObject({ status: 'delivered', checkCode: 'K7Q2' });
    expect(after.deliver('r1')).toMatchObject({ ok: true, repeated: true });
    expect(after.round('s1')).toMatchObject({ outcome: 'winner', game: 'cards', players: 3 });
    // A paired staff phone still opens after a restart; a removed one doesn't.
    expect(after.deviceByToken(phone.token)?.deviceId).toBe(phone.deviceId);
    expect(after.deviceByToken(lost.token)).toBeUndefined();
    expect(after.activeDevices().map((d) => d.label)).toEqual(['celular 1']);
    // A replaced team link stays replaced.
    expect(after.teamLink()).toBe(1);
    // s2 was running when the process stopped.
    expect(after.interruptOpenRounds()).toEqual(['s2']);
    expect(after.releaseOrphanReservations()).toEqual(['s2']);
    await after.settled();
    const third = await reopen();
    expect(third.round('s2')).toMatchObject({ outcome: 'interrupted', reason: 'restart' });
    expect(third.stock()).toMatchObject({ physical: 3, reserved: 0, available: 3 });
  });

  it('writes one batch at a time in order, and the last state wins', async () => {
    const ledger = await reopen();
    for (let n = 1; n <= 30; n++) ledger.setPhysical(n);
    await ledger.settled();
    expect((await reopen()).stock().physical).toBe(30);
  });

  it('keeps retrying while the database refuses writes, and says so', async () => {
    const { store, data } = await openPgStore(url!, quiet);
    const ledger = new Ledger(store, data);
    const states: string[] = [];
    store.onState = (state) => states.push(state);
    ledger.setPhysical(2);
    await ledger.settled();
    // The table disappears from under the server (as if the database were unreachable).
    await admin.query('alter table probamos_state rename to held_state');
    ledger.setPhysical(5);
    const settled = ledger.settled()!;
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(store.state).toBe('retrying');
    await admin.query('alter table held_state rename to probamos_state');
    await settled;
    expect(store.state).toBe('saved');
    expect(states).toEqual(['saving', 'saved', 'saving', 'retrying', 'saved']);
    expect((await reopen()).stock().physical).toBe(5);
  });
});

describe('postgres connection settings', () => {
  it("reads Neon's libpq-style URL the way node-postgres expects", () => {
    const config = poolConfig('postgresql://owner:secret@ep-example-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require');
    expect(config.enableChannelBinding).toBe(true);
    const url = new URL(config.connectionString!);
    expect(url.searchParams.get('sslmode')).toBe('verify-full');
    expect(url.searchParams.has('channel_binding')).toBe(false);
    expect(url.hostname).toBe('ep-example-pooler.us-east-1.aws.neon.tech');
    expect(url.password).toBe('secret');
  });

  it('leaves a plain local URL alone', () => {
    const config = poolConfig('postgres://probamos:probamos@localhost/probamos_test');
    expect(config.enableChannelBinding).toBe(false);
    expect(config.connectionString).toBe('postgres://probamos:probamos@localhost/probamos_test');
    expect(config.max).toBe(1);
  });
});
