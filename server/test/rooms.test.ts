import { ManualClock } from '../clock.ts';
import { describe, expect, it } from 'vitest';
import type { BancadaPublic, EyesPublic, ServerMessage } from '../../src/shared/protocol.ts';
import { BANCADA_CATALOG } from '../content/bancada.ts';
import { expectOk, setup, T, TestClient } from './harness.ts';

const SCREEN = 'screen-token-0123456789abcdef';
const flush = async () => {
  for (let i = 0; i < 4; i++) await Promise.resolve();
};

/** A phone that starts its own room, as anyone can from the home page. */
function creator(env: ReturnType<typeof setup>, nickname: string, extra: Record<string, unknown> = {}, address?: string) {
  const phone = new TestClient(env.hub, 'play', undefined, address).hello(extra);
  return { phone, reply: phone.send({ c: 'create', nickname, ...extra } as never) };
}

describe('anyone can start a room', () => {
  it('seats the creator at once, with one code for the link, the QR and typing; no key anywhere', () => {
    const env = setup({ publicUrl: 'https://probamos.example.org' });
    const { phone, reply } = creator(env, 'Ana');
    expectOk(reply);
    const view = phone.view();
    expect(view.you).toMatchObject({ nickname: 'Ana', seat: 0 });
    expect(view.room!.code).toMatch(/^[A-Z]{5}$/);
    expect(view.room!.code).not.toBe(env.room.code);
    expect(view.room!.joinUrl).toBe(`https://probamos.example.org/play?c=${view.room!.code}`);
    expect(view.room!.open).toBe(true);
    // A friend opens the link: the same room, the next seat.
    const friend = new TestClient(env.hub, 'play').hello({ joinCode: view.room!.code });
    expect(friend.view().join).toMatchObject({ code: view.room!.code, status: 'open' });
    expectOk(friend.send({ c: 'join', joinCode: view.room!.code.toLowerCase(), nickname: 'Bia' }));
    expect(friend.view().you?.seat).toBe(1);
    // A seated phone can't start a second room.
    expect(phone.send({ c: 'create', nickname: 'Ana' }).code).toBe('bad-request');
  });

  it('keeps rooms apart: a table, its commands and its updates never reach another room', async () => {
    const env = setup();
    const first = creator(env, 'Ana').phone;
    const second = creator(env, 'Bia').phone;
    const watcher = new TestClient(env.hub, 'stage').hello({ joinCode: second.view().room!.code });
    expectOk(new TestClient(env.hub, 'play').hello().send({ c: 'join', joinCode: first.view().room!.code, nickname: 'Caio' }));
    await flush();
    const before = watcher.inbox.length;
    expectOk(first.send({ c: 'start' }));
    await flush();
    expect(first.view().session!.phase).toBe('voting');
    expect(second.view().session!.phase).toBe('lobby');
    expect(watcher.inbox.length).toBe(before);
    expect(second.view().session!.seats.map((s) => s.nickname)).toEqual(['Bia']);
    // Codes are per room: a vote in one room is not a vote in the other.
    expect(second.send({ c: 'vote', gameId: 'eyes' }).code).toBe('wrong-phase');
  });

  it('refuses politely when too many rooms are open, or one address starts too many', () => {
    const full = setup({ limits: { rooms: 2 } });
    expectOk(creator(full, 'Ana').reply);
    expect(creator(full, 'Bia').reply.code).toBe('busy');
    const busy = setup({ limits: { createsPerAddress: 2 } });
    expectOk(creator(busy, 'Ana', {}, '203.0.113.9').reply);
    expectOk(creator(busy, 'Bia', {}, '203.0.113.9').reply);
    expect(creator(busy, 'Caio', {}, '203.0.113.9').reply.code).toBe('busy');
    expectOk(creator(busy, 'Duda', {}, '198.51.100.4').reply);
    busy.clock.advance(10 * 60_000);
    expectOk(creator(busy, 'Eva', {}, '203.0.113.9').reply);
  });

  it('forgets a room nobody sits in or watches, and tells a screen that asks for it later', () => {
    const env = setup({ limits: { roomIdle: 60_000, sweepEvery: 10_000 } });
    const { phone } = creator(env, 'Ana');
    const code = phone.view().room!.code;
    expectOk(phone.send({ c: 'leave', from: 'lobby' }));
    phone.disconnect();
    env.clock.advance(50_000);
    expect(env.hub.room(code)).toBeDefined();
    env.clock.advance(30_000);
    expect(env.hub.room(code)).toBeUndefined();
    const late = new TestClient(env.hub, 'stage').hello({ joinCode: code });
    expect(late.view().watch).toEqual({ status: 'unknown', code });
    expect(new TestClient(env.hub, 'play').hello({ joinCode: code }).view().join).toEqual({ code, status: 'unknown' });
  });

  it('keeps a room while someone is seated or a screen is watching it', () => {
    const env = setup({ limits: { roomIdle: 60_000, sweepEvery: 10_000 } });
    env.phone('Ana');
    env.clock.advance(10 * 60_000);
    expect(env.hub.room(env.room.code)).toBe(env.room);
  });
});

describe('big screens only watch', () => {
  it('lets several screens watch one room, each counted, none holding a seat', async () => {
    const env = setup();
    const a = env.phone('Ana');
    const tv = new TestClient(env.hub, 'stage').hello({ joinCode: env.room.code });
    await flush();
    expect(a.view().room!.screens).toBe(2);
    expect(env.room.current.seated()).toHaveLength(1);
    tv.disconnect();
    expect(a.view().room!.screens).toBe(1);
  });

  it('shows a screen exactly the public table every phone has, at every step', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    const same = () => {
      const { session: phone } = a.view();
      expect(env.stage.view().session).toEqual(phone);
    };
    same();
    env.startGame([a, b], 'eyes');
    same();
    env.ackAll([a, b]);
    for (const step of [T.leadIn, T.eyesObserve / 2, T.eyesObserve / 2, T.eyesChange, T.eyesAnswer]) {
      env.clock.advance(step);
      same();
    }
    expect(env.phase()).toBe('reveal');
  });

  it('gives the order to every surface when the assembly starts, never before', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'bancada');
    env.ackAll([a, b]);
    const reference = () => [a, env.stage].map((c) => (c.view().session!.challenge!.data as BancadaPublic).reference);
    expect(reference()).toEqual([undefined, undefined]);
    env.clock.advance(T.leadIn - 1);
    expect(reference()).toEqual([undefined, undefined]);
    env.clock.advance(1);
    const [phone, screen] = reference();
    expect(phone).toEqual(screen);
    const data = a.view().session!.challenge!.data as BancadaPublic;
    expect(phone).toEqual(BANCADA_CATALOG.find((c) => c.pieces.map((p) => p.pieceId).join() === data.pieces.map((p) => p.pieceId).join())!.answerMap);
  });

  it('discloses on time even when a timer fires a moment early', () => {
    // Real timers and the wall clock round differently: a timer may run 1 ms before its instant.
    class EarlyClock extends ManualClock {
      override setTimeout(fn: () => void, ms: number): unknown {
        return super.setTimeout(fn, ms > 1 ? ms - 1 : ms);
      }
    }
    const env = setup({ clock: new EarlyClock() });
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'bancada');
    env.ackAll([a, b]);
    const reference = () => [a, env.stage].map((c) => (c.view().session!.challenge!.data as BancadaPublic).reference);
    env.clock.advance(T.leadIn - 1);
    expect(reference()).toEqual([undefined, undefined]);
    env.clock.advance(1);
    expect(reference()[0]).toBeDefined();
    expect(reference()[1]).toEqual(reference()[0]);
  });

  it('starts a room from a screen\'s QR: the screen shows it, and a second scan joins it', async () => {
    const env = setup({ publicUrl: 'https://probamos.example.org' });
    const tv = new TestClient(env.hub, 'stage').hello({ screen: SCREEN });
    expect(tv.view()).toMatchObject({ session: null, watch: { status: 'idle' }, pairUrl: `https://probamos.example.org/play?tela=${SCREEN}` });
    const first = new TestClient(env.hub, 'play').hello({ screen: SCREEN });
    expect(first.view().join).toEqual({ status: 'new', fromScreen: true });
    expectOk(first.send({ c: 'create', nickname: 'Ana', screen: SCREEN }));
    const code = first.view().room!.code;
    expect(tv.view().watch).toEqual({ status: 'watching', code });
    expect(tv.view().session!.seats.map((s) => s.nickname)).toEqual(['Ana']);
    // Someone else scans the same QR: they see that room and sit at it.
    const second = new TestClient(env.hub, 'play').hello({ screen: SCREEN });
    expect(second.view().join).toMatchObject({ code, status: 'open', fromScreen: true });
    expectOk(second.send({ c: 'create', nickname: 'Bia', screen: SCREEN }));
    expect(second.view().room!.code).toBe(code);
    // A reload of the screen finds its room again.
    const reloaded = new TestClient(env.hub, 'stage').hello({ screen: SCREEN });
    expect(reloaded.view().watch).toEqual({ status: 'watching', code });
    await flush();
    expect(first.view().room!.screens).toBe(2);
  });

  it('never takes a screen away from a table being played when an old photo of its QR is scanned', () => {
    const env = setup();
    const tv = new TestClient(env.hub, 'stage').hello({ screen: SCREEN });
    const a = new TestClient(env.hub, 'play').hello({ screen: SCREEN });
    expectOk(a.send({ c: 'create', nickname: 'Ana', screen: SCREEN }));
    const b = new TestClient(env.hub, 'play').hello({ screen: SCREEN });
    expectOk(b.send({ c: 'create', nickname: 'Bia', screen: SCREEN }));
    expectOk(a.send({ c: 'start' }));
    const code = a.view().room!.code;
    const late = new TestClient(env.hub, 'play').hello({ screen: SCREEN });
    expect(late.view().join).toEqual({ status: 'new', fromScreen: true });
    expectOk(late.send({ c: 'create', nickname: 'Caio', screen: SCREEN }));
    expect(late.view().room!.code).not.toBe(code);
    expect(tv.view().watch).toEqual({ status: 'watching', code });
  });

  it('follows the room when the table changes, without the screen doing anything', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    env.ackAll([a, b]);
    env.clock.advance(T.leadIn + T.eyesObserve + T.eyesChange);
    const challengeId = a.view().session!.challenge!.challengeId;
    const target = (a.view().session!.challenge!.data as EyesPublic).change!.position;
    expectOk(a.send({ c: 'commit', challengeId, payload: { position: target } }));
    expectOk(b.send({ c: 'leave' }));
    expect(env.stage.view().session!.phase).toBe('cancelled');
    env.clock.advance(T.nextRoundDelay);
    expect(env.stage.view().session!.phase).toBe('lobby');
    expect(env.stage.view().room!.code).toBe(env.room.code);
  });
});

describe('phones in a room', () => {
  it('reconnects to the next table with the credential it received when it chose to play again', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    for (let i = 0; i < 6; i++) {
      env.ackAll([a, b]);
      env.clock.advance(T.leadIn + T.eyesObserve + T.eyesChange);
      const challengeId = a.view().session!.challenge!.challengeId;
      const target = (a.view().session!.challenge!.data as EyesPublic).change!.position;
      expectOk(a.send({ c: 'commit', challengeId, payload: { position: target } }));
      expectOk(b.send({ c: 'commit', challengeId, payload: { position: ((target + 1) % 3) as 0 | 1 | 2 } }));
      env.clock.advance(T.revealHold);
    }
    expect(env.phase()).toBe('result');
    expectOk(a.send({ c: 'again' }));
    const credentials = a.inbox.filter((m): m is Extract<ServerMessage, { t: 'credentials' }> => m.t === 'credentials');
    expect(credentials).toHaveLength(2);
    const resume = credentials[1]!.resume;
    expect(resume.sessionId).not.toBe(credentials[0]!.resume.sessionId);
    a.disconnect();
    const back = new TestClient(env.hub, 'play').hello({ resume });
    expect(back.view().you).toMatchObject({ nickname: 'Ana', seat: 0 });
    expect(back.view().session!.phase).toBe('lobby');
  });

  /** Ana and Bruno at a result, with the credential Ana's phone holds there. */
  const atResult = () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    for (let i = 0; i < 6; i++) {
      env.ackAll([a, b]);
      env.clock.advance(T.leadIn + T.eyesObserve + T.eyesChange);
      const challengeId = a.view().session!.challenge!.challengeId;
      const target = (a.view().session!.challenge!.data as EyesPublic).change!.position;
      expectOk(a.send({ c: 'commit', challengeId, payload: { position: target } }));
      expectOk(b.send({ c: 'commit', challengeId, payload: { position: ((target + 1) % 3) as 0 | 1 | 2 } }));
      env.clock.advance(T.revealHold);
    }
    expect(env.phase()).toBe('result');
    return { env, a, b, old: a.resume! };
  };

  it('finds the seat it already took when the connection drops before the new credential arrives', () => {
    const { env, a, b, old } = atResult();
    expectOk(a.send({ c: 'again' }));
    a.disconnect();
    const back = new TestClient(env.hub, 'play').hello({ resume: old });
    expect(back.view().you).toMatchObject({ nickname: 'Ana', seat: 0 });
    expect(back.view().session!.phase).toBe('lobby');
    expect(back.resume!.sessionId).not.toBe(old.sessionId);
    expectOk(b.send({ c: 'again' }));
    expect(b.view().session!.seats.filter((s) => s.participantId).map((s) => s.nickname)).toEqual(['Ana', 'Bruno']);
  });

  it('finds that seat even after everyone moved and the old table closed', () => {
    const { env, a, b, old } = atResult();
    expectOk(a.send({ c: 'again' }));
    a.disconnect();
    expectOk(b.send({ c: 'again' }));
    const back = new TestClient(env.hub, 'play').hello({ resume: old });
    expect(back.resets()).toEqual([]);
    expect(back.view().you).toMatchObject({ nickname: 'Ana', seat: 0 });
  });

  it('follows the move only with the credential of the seat that moved', () => {
    const { env, a, old } = atResult();
    expectOk(a.send({ c: 'again' }));
    const other = new TestClient(env.hub, 'play').hello({ resume: { ...old, token: 'wrong' } });
    expect(other.view().you).toBeUndefined();
    expect(other.resets()).toEqual(['removed']);
  });

  it('keeps one seat when two tabs of the same phone play again', () => {
    const { env, a, old } = atResult();
    const tab = new TestClient(env.hub, 'play').hello({ resume: old });
    expectOk(a.send({ c: 'again' }));
    expectOk(tab.send({ c: 'again' }));
    expect(tab.view().you!.participantId).toBe(a.view().you!.participantId);
    expect(tab.resume).toEqual(a.resume);
  });

  it('takes one seat when a first join or a new room is sent again after a drop', () => {
    const env = setup();
    const first = new TestClient(env.hub, 'play').hello({ joinCode: env.room.code });
    expectOk(first.send({ c: 'join', joinCode: env.room.code, nickname: 'Ana' }, 'join-event-1'));
    first.disconnect();
    const back = new TestClient(env.hub, 'play').hello({ joinCode: env.room.code });
    expectOk(back.send({ c: 'join', joinCode: env.room.code, nickname: 'Ana' }, 'join-event-1'));
    expect(back.resume).toEqual(first.resume);
    expect(env.room.current.seated()).toHaveLength(1);

    const maker = new TestClient(env.hub, 'play').hello();
    expectOk(maker.send({ c: 'create', nickname: 'Bia' }, 'create-event-1'));
    maker.disconnect();
    const rooms = env.hub.roomCount();
    const again = new TestClient(env.hub, 'play').hello();
    expectOk(again.send({ c: 'create', nickname: 'Bia' }, 'create-event-1'));
    expect(env.hub.roomCount()).toBe(rooms);
    expect(again.resume).toEqual(maker.resume);
  });
});
