import { ramiroScene } from '../../src/i18n/ramiro.ts';
import { describe, expect, it, vi } from 'vitest';
import type { BancadaPublic, CardsPublic, EyesPublic } from '../../src/shared/protocol.ts';
import { EYES_CATALOG } from '../content/eyes.ts';
import { CARDS_CATALOG } from '../content/cards.ts';
import { expectOk, setup, T, TestClient } from './harness.ts';

type Env = ReturnType<typeof setup>;

const toAnswerWindow = (env: Env) => env.clock.advance(T.leadIn + T.eyesObserve + T.eyesChange);

function eyesTarget(env: Env): 0 | 1 | 2 {
  return (env.stage.view().session!.challenge!.data as EyesPublic).change!.position;
}

/** Plays one eyes challenge: each phone answers correctly or not. */
function playEyesRound(env: Env, phones: TestClient[], correct: boolean[]) {
  env.ackAll(phones);
  toAnswerWindow(env);
  const target = eyesTarget(env);
  phones.forEach((p, i) => {
    const position = (correct[i] ? target : (target + 1) % 3) as 0 | 1 | 2;
    expectOk(p.send({ c: 'commit', challengeId: p.view().session!.challenge!.challengeId, payload: { position } }));
  });
  expect(env.phase()).toBe('reveal');
  env.clock.advance(T.revealHold);
}

function scores(env: Env) {
  return env.stage.view().session!.seats.map((s) => s.score);
}

describe('entry and lobby', () => {
  it('blocks entry and hides the invitation when the approved catalog has no game', () => {
    const { hub, session, stage } = setup({ approvedOnly: true, emptyCatalog: true, publicUrl: 'https://example.org' });
    const phone = new TestClient(hub, 'play').hello({ joinCode: session.joinCode });
    expect(stage.view().session?.eligibleGames).toEqual([]);
    expect(stage.view().room?.open).toBe(false);
    expect(phone.view().join?.status).toBe('unavailable');
    expect(phone.send({ c: 'join', nickname: 'Ana', joinCode: session.joinCode }).code).toBe('not-eligible');
    expect(session.view().session.seats).toHaveLength(0);
  });

  it('opens the fair invitation and seats a phone with only released challenges', () => {
    const env = setup({ approvedOnly: true, publicUrl: 'https://example.org' });
    expect(env.stage.view().session?.eligibleGames).toEqual(['eyes', 'bancada', 'cards']);
    expect(env.stage.view().room?.joinUrl).toBe('https://example.org/play?c=' + env.session.joinCode);
    expect(env.stage.view().room?.open).toBe(true);
    env.phone('Ana');
    expect(env.stage.view().session?.seats).toHaveLength(1);
  });

  it('shares the same partial catalog at entry and voting', () => {
    const env = setup({ cardsCount: 33 });
    expect(env.stage.view().session?.eligibleGames).toEqual(['eyes', 'bancada']);
    const a = env.phone('Ana');
    env.phone('Bruno');
    expectOk(env.lock());
    expect(a.view().session?.vote?.eligible).toEqual(['eyes', 'bancada']);
    expect(a.send({ c: 'leave', from: 'lobby' }).code).toBe('wrong-phase');
    expect(a.send({ c: 'vote', gameId: 'cards' }).code).toBe('not-eligible');
    expect(env.phase()).toBe('voting');
  });

  it('gives each phone a seat, marker letter and a private credential', () => {
    const env = setup();
    const a = env.phone('Ana');
    const b = env.phone('Bruno');
    const seats = env.stage.view().session!.seats;
    expect(seats.map((s) => [s.seat, s.nickname])).toEqual([[0, 'Ana'], [1, 'Bruno']]);
    expect(a.resume?.token).toBeTruthy();
    expect(JSON.stringify(env.stage.view())).not.toContain(a.resume!.token);
    expect(b.view().you?.seat).toBe(1);
  });

  it('replaces a duplicate nickname with the seat fallback and lets it be edited in the lobby', () => {
    const env = setup();
    env.phone('Ana');
    const second = env.phone('  ána ');
    expect(second.view().you).toMatchObject({ nickname: 'jogador 2', nicknameNotice: 'duplicate' });
    expectOk(second.send({ c: 'rename', nickname: 'Bia' }));
    expect(second.view().you?.nickname).toBe('Bia');
  });

  it('recovers the same seat after a reload with a valid credential', () => {
    const env = setup();
    const a = env.phone('Ana');
    const resume = a.resume!;
    a.disconnect();
    expect(env.stage.view().session!.seats[0]!.connected).toBe(false);
    const again = env.hub.connect(() => {});
    env.hub.receive(again, { t: 'hello', role: 'play', resume });
    const view = env.hub.viewFor(again);
    expect(view.you?.seat).toBe(0);
    expect(env.stage.view().session!.seats).toHaveLength(1);
    expect(env.stage.view().session!.seats[0]!.connected).toBe(true);
  });

  it('refuses a fourth phone and any join after the group is closed', () => {
    // Three seats start the round, which closes the group.
    const env = setup();
    env.phone('Ana');
    env.phone('Bruno');
    env.phone('Caio');
    expect(() => env.phone('Duda')).toThrow(/join-closed/);
    // A full lobby that can't start yet (a phone briefly away) is still full.
    const waiting = setup();
    waiting.phone('Ana');
    waiting.phone('Bruno').disconnect();
    waiting.phone('Caio');
    expect(waiting.phase()).toBe('lobby');
    expect(() => waiting.phone('Duda')).toThrow(/full/);
    const two = setup();
    two.phone('Ana');
    two.phone('Bruno');
    expectOk(two.lock());
    expect(() => two.phone('Caio')).toThrow(/join-closed/);
  });

  it('needs at least two people to lock the group', () => {
    const env = setup();
    env.phone('Ana');
    expect(env.lock().code).toBe('need-players');
  });

  it('lets any screen watch a room by its code, without a key, a seat or a single command', () => {
    const env = setup();
    const a = env.phone('Ana');
    const tv = new TestClient(env.hub, 'stage').hello({ joinCode: env.room.code });
    expect(tv.view().room).toMatchObject({ code: env.room.code, screens: 2 });
    expect(tv.view().session!.seats.map((s) => s.nickname)).toEqual(['Ana']);
    expect(tv.view().you).toBeUndefined();
    for (const cmd of [{ c: 'start' }, { c: 'vote', gameId: 'eyes' }, { c: 'join', joinCode: env.room.code, nickname: 'Tela' }, { c: 'create', nickname: 'Tela' }, { c: 'leave' }]) {
      expect(tv.send(cmd as never).code).toBe('unauthorized');
    }
    expect(env.room.current.seated()).toHaveLength(1);
    expect(JSON.stringify(tv.view())).not.toContain(a.resume!.token);
  });
});

describe('vote and introduction', () => {
  it('keeps votes private until the vote closes, then picks the most voted game', () => {
    const env = setup();
    const [a, b, c] = [env.phone('Ana'), env.phone('Bruno'), env.phone('Caio')];
    expectOk(env.lock());
    expectOk(a.send({ c: 'vote', gameId: 'cards' }));
    expectOk(a.send({ c: 'vote', gameId: 'bancada' }));
    expectOk(b.send({ c: 'vote', gameId: 'bancada' }));
    expect(env.stage.view().session!.vote!.tally).toBeUndefined();
    expect(env.stage.view().session!.seats.map((s) => s.voted)).toEqual([true, true, false]);
    expectOk(c.send({ c: 'vote', gameId: 'eyes' }));
    const vote = env.stage.view().session!.vote!;
    expect(vote).toMatchObject({ closed: true, selected: 'bancada', drawn: false });
    expect(env.phase()).toBe('ready');
  });

  it('draws only among the tied games, and among all three when nobody votes', () => {
    for (let seed = 1; seed < 30; seed++) {
      const env = setup({ seed });
      const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
      expectOk(env.lock());
      a.send({ c: 'vote', gameId: 'eyes' });
      b.send({ c: 'vote', gameId: 'cards' });
      const vote = env.stage.view().session!.vote!;
      expect(['eyes', 'cards']).toContain(vote.selected);
      expect(vote.drawn).toBe(true);
    }
    const seen = new Set<string>();
    for (let seed = 1; seed < 40; seed++) {
      const env = setup({ seed });
      env.phone('Ana');
      env.phone('Bruno');
      expectOk(env.lock());
      env.clock.advance(T.voteWindow);
      seen.add(env.stage.view().session!.vote!.selected!);
    }
    expect([...seen].sort()).toEqual(['bancada', 'cards', 'eyes']);
  });

  it('returns to the lobby, clearing votes, when someone leaves before the start', () => {
    const env = setup();
    const [a, b, c] = [env.phone('Ana'), env.phone('Bruno'), env.phone('Caio')];
    expectOk(env.lock());
    for (const p of [a, b, c]) p.send({ c: 'vote', gameId: 'eyes' });
    expectOk(c.send({ c: 'leave' }));
    const view = env.stage.view().session!;
    expect(view.phase).toBe('lobby');
    expect(view.seats.map((s) => [s.nickname, s.voted])).toEqual([['Ana', false], ['Bruno', false]]);
    expect(view.joinOpen).toBe(true);
    expect(c.resets()).toContain('session-ended');
  });

  it('shows how to play after the vote and starts by itself, with nobody tapping "ready"', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    expectOk(env.lock());
    a.send({ c: 'vote', gameId: 'eyes' });
    b.send({ c: 'vote', gameId: 'eyes' });
    expect(env.phase()).toBe('ready');
    expect(env.stage.view().session!.readyDeadlineAt).toBe(env.clock.now() + T.introHold);
    env.clock.advance(T.introHold - 1);
    expect(env.phase()).toBe('ready');
    env.clock.advance(1);
    expect(env.phase()).toBe('preparing');
  });
});

describe('ojos de confitero', () => {
  it('plays six challenges with two players and a third seat left empty', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    expect(env.phase()).toBe('preparing');
    for (let i = 0; i < 6; i++) playEyesRound(env, [a, b], [true, i < 3]);
    expect(scores(env)).toEqual([6, 3]);
    const result = env.stage.view().session!.result!;
    expect(result).toMatchObject({ winnerSeat: 0, technicalDraw: false, tiebreaksUsed: 0, resolution: { method: 'regular-score' } });
    expect(env.phase()).toBe('result');
  });

  it('does not open the clock until every phone in play confirms the assets; screens never hold it', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    const challengeId = env.stage.view().session!.challenge!.challengeId;
    a.send({ c: 'ack', challengeId });
    expect(env.phase()).toBe('preparing');
    expect(env.stage.view().session!.challenge!.startAt).toBeUndefined();
    expect(env.stage.send({ c: 'ack', challengeId }).code).toBe('unauthorized');
    expect(env.phase()).toBe('preparing');
    b.send({ c: 'ack', challengeId });
    expect(env.phase()).toBe('active');
  });

  it('discloses the change to every surface at once, when the covers drop, never earlier', async () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    env.ackAll([a, b]);
    const data = () => [a, env.stage].map((c) => c.view().session!.challenge!.data as EyesPublic);
    env.clock.advance(T.leadIn + T.eyesObserve - 1);
    expect(data().map((d) => d.change)).toEqual([undefined, undefined]);
    expect(JSON.stringify(env.stage.view())).not.toMatch(/"change"|"target"/);
    const before = a.inbox.filter((m) => m.t === 'state').length;
    env.clock.advance(1);
    await Promise.resolve();
    await Promise.resolve();
    // A fresh snapshot carries it; the phone and the screen get the very same change.
    expect(a.inbox.filter((m) => m.t === 'state').length).toBeGreaterThan(before);
    const [phoneData, screenData] = data();
    expect(phoneData!.change).toBeDefined();
    expect(phoneData!.change).toEqual(screenData!.change);
    expect(phoneData!.change!.position).toBe(EYES_CATALOG.find((c) => c.sweets.join() === phoneData!.sweets.join())!.target);
  });

  it('never shows the answer or anyone else\'s choice before the reveal', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    env.ackAll([a, b]);
    toAnswerWindow(env);
    a.send({ c: 'commit', challengeId: a.view().session!.challenge!.challengeId, payload: { position: 0 } });
    expect((b.view().session!.challenge!.data as EyesPublic).reveal).toBeUndefined();
    expect(b.view().you?.committed).toBeUndefined();
    expect(env.stage.view().session!.seats[0]!.committed).toBe(true);
    expect(JSON.stringify(env.stage.view())).not.toContain('"position":0}');
  });

  it('rejects answers before the change ends and after the deadline', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    const challengeId = env.ackAll([a, b]);
    env.clock.advance(T.leadIn + T.eyesObserve);
    expect(a.send({ c: 'commit', challengeId, payload: { position: 1 } }).code).toBe('wrong-phase');
    env.clock.advance(T.eyesChange);
    expectOk(a.send({ c: 'commit', challengeId, payload: { position: 1 } }));
    env.clock.advance(T.eyesAnswer + 1);
    expect(env.phase()).toBe('reveal');
    expect(b.send({ c: 'commit', challengeId, payload: { position: 1 } }).code).toBe('deadline');
    expect(env.stage.view().session!.seats[1]!.score).toBe(0);
  });

  it('keeps the first confirmation: a retransmission gets the same receipt, a different answer is refused', () => {
    const env = setup();
    const [a, b, c] = [env.phone('Ana'), env.phone('Bruno'), env.phone('Caio')];
    env.startGame([a, b, c], 'eyes');
    const challengeId = env.ackAll([a, b, c]);
    toAnswerWindow(env);
    const first = expectOk(a.send({ c: 'commit', challengeId, payload: { position: 2 } }, 'evt-1'));
    const sameEvent = a.send({ c: 'commit', challengeId, payload: { position: 2 } }, 'evt-1');
    const sameAnswer = a.send({ c: 'commit', challengeId, payload: { position: 2 } }, 'evt-2');
    expect(sameEvent.receipt).toEqual(first.receipt);
    expect(sameAnswer.receipt).toEqual(first.receipt);
    expect(a.send({ c: 'commit', challengeId, payload: { position: 0 } }).code).toBe('already-committed');
  });

  it('plays extras only among tied leaders and draws once after three extras', () => {
    const env = setup({ finalDrawIndex: () => 1 });
    const [a, b, c] = [env.phone('Ana'), env.phone('Bruno'), env.phone('Caio')];
    env.startGame([a, b, c], 'eyes');
    for (let i = 0; i < 6; i++) playEyesRound(env, [a, b, c], [true, true, false]);
    expect(scores(env)).toEqual([6, 6, 0]);
    for (let extra = 1; extra <= 3; extra++) {
      expect(env.phase()).toBe('preparing');
      const challenge = env.stage.view().session!.challenge!;
      expect(challenge).toMatchObject({ tiebreak: true, number: extra });
      expect(env.stage.view().session!.seats.map((s) => s.inPlay)).toEqual([true, true, false]);
      playEyesRound(env, [a, b], [true, true]);
    }
    const result = env.stage.view().session!.result!;
    expect(result).toMatchObject({ winnerSeat: 1, technicalDraw: false, tiebreaksUsed: 3, resolution: { method: 'final-draw', candidateSeats: [0, 1], selectedIndex: 1 } });
    expect(ramiroScene('fr', env.stage.view().session!, 'result')?.id).toContain('/final-draw/');
    expect(env.phase()).toBe('result');
  });

  it('resolves a tie with the first extra that separates the leaders', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    for (let i = 0; i < 6; i++) playEyesRound(env, [a, b], [i % 2 === 0, i % 2 === 0]);
    playEyesRound(env, [a, b], [false, true]);
    expect(env.stage.view().session!.result).toMatchObject({ winnerSeat: 1, tiebreaksUsed: 1, resolution: { method: 'extra-score' } });
    const view = env.stage.view().session!;
    expect(ramiroScene('en', view, 'result')?.id).toContain('/win-extra/');
    expect(ramiroScene('en', view, 'result', undefined, view.result!.finalizedAt + 12_000)).toBeNull();
    expect(ramiroScene('en', view, 'result', a.view().you)?.id).toContain('/lost-eyes/');
  });

  it('scores a missing answer as zero', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    env.ackAll([a, b]);
    toAnswerWindow(env);
    a.send({ c: 'commit', challengeId: a.view().session!.challenge!.challengeId, payload: { position: eyesTarget(env) } });
    env.clock.advance(T.eyesAnswer);
    expect(env.phase()).toBe('reveal');
    expect(scores(env)).toEqual([1, 0]);
    expect(b.view().you?.lastPoints).toBe(0);
  });
});

describe('la bancada', () => {
  function bancada(env: Env) {
    return env.stage.view().session!.challenge!.data as BancadaPublic;
  }

  it('scores one point per piece in its exact slot, and finalizes the last draft at the deadline', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'bancada');
    const challengeId = env.ackAll([a, b]);
    expect((a.view().session!.challenge!.data as BancadaPublic).reference).toBeUndefined();
    env.clock.advance(T.leadIn);
    const answer = bancada(env).reference!;
    const slots = Object.keys(answer);
    const halfRight = { [slots[0]!]: answer[slots[0]!]!, [slots[1]!]: answer[slots[1]!]! };
    expectOk(a.send({ c: 'commit', challengeId, payload: { placements: answer } }));
    expectOk(b.send({ c: 'draft', challengeId, placements: halfRight }));
    env.clock.advance(T.bancadaAssemble);
    expect(env.phase()).toBe('reveal');
    expect(scores(env)).toEqual([4, 2]);
    expect(bancada(env).reveal!.correctSlots[1]).toEqual(slots.slice(0, 2));
  });

  it('refuses a piece in two slots and unknown slots', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'bancada');
    const challengeId = env.ackAll([a, b]);
    env.clock.advance(T.leadIn);
    const piece = bancada(env).pieces[0]!.pieceId;
    const [s1, s2] = bancada(env).board.slots;
    expect(a.send({ c: 'commit', challengeId, payload: { placements: { [s1!.slotId]: piece, [s2!.slotId]: piece } } }).code).toBe('invalid-answer');
    expect(a.send({ c: 'commit', challengeId, payload: { placements: { nowhere: piece } } }).code).toBe('invalid-answer');
  });

  it('breaks a tie with extra assemblies decided by correct positions, never speed', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'bancada');
    for (let round = 0; round < 2; round++) {
      const challengeId = env.ackAll([a, b]);
      env.clock.advance(T.leadIn);
      const answer = bancada(env).reference!;
      // Bruno confirms first; both get everything right.
      b.send({ c: 'commit', challengeId, payload: { placements: answer } });
      env.clock.advance(5_000);
      a.send({ c: 'commit', challengeId, payload: { placements: answer } });
      env.clock.advance(T.revealHold);
    }
    expect(env.stage.view().session!.challenge!.tiebreak).toBe(true);
    const challengeId = env.ackAll([a, b]);
    env.clock.advance(T.leadIn);
    const answer = bancada(env).reference!;
    const [first, ...rest] = Object.keys(answer);
    const oneWrong = Object.fromEntries(rest.map((slot) => [slot, answer[slot]!]));
    b.send({ c: 'commit', challengeId, payload: { placements: oneWrong } });
    a.send({ c: 'commit', challengeId, payload: { placements: answer } });
    void first;
    env.clock.advance(T.revealHold);
    expect(env.stage.view().session!.result).toMatchObject({ winnerSeat: 0, tiebreaksUsed: 1 });
  });
});

describe('cartas de verbos culinários', () => {
  const card = (env: Env) => (env.stage.view().session!.challenge!.data as CardsPublic).card;
  const accepted = (cardId: string) => CARDS_CATALOG.find((c) => c.cardId === cardId)!.acceptedPt;

  function playCard(env: Env, phones: TestClient[], guesses: (string | null)[]) {
    const challengeId = env.ackAll(phones);
    env.clock.advance(T.leadIn);
    phones.forEach((p, i) => {
      const g = guesses[i];
      if (g !== null && g !== undefined) expectOk(p.send({ c: 'commit', challengeId, payload: { guess: g } }));
    });
    if (env.phase() === 'active') env.clock.advance(T.cardsGuess);
    expect(env.phase()).toBe('reveal');
    env.clock.advance(T.cardsFlip + T.revealHold);
  }

  it.each([true, false])('reveals immediately after everyone finishes, last player passes: %s', (allPass) => {
    const env = setup();
    const a = env.phone('Ana');
    const b = env.phone('Bruno');
    env.startGame([a, b], 'cards');
    const id = env.ackAll([a, b]);
    env.clock.advance(T.leadIn);
    const guess = accepted(card(env).cardId)![0]!;
    expectOk(a.send({ c: 'draft', challengeId: id, payload: { guess } }));
    const pass = { c: 'commit', challengeId: id, payload: { pass: true } } as const;
    expect(a.send({ ...pass, c: 'draft' }).code).toBe('invalid-answer');
    const receipt = expectOk(a.send(pass)).receipt;
    expect(a.send(pass).receipt).toEqual(receipt);
    expect(a.send({ ...pass, payload: { guess: 'pass' } }).code).toBe('already-committed');
    expect(a.view().you?.committed).toEqual({ pass: true });
    expect(JSON.stringify(b.view())).not.toContain('"pass":true');
    expect(env.phase()).toBe('active');
    expectOk(b.send(allPass ? pass : { ...pass, payload: { guess } }));
    expect(env.phase()).toBe('reveal');
    expect(scores(env)).toEqual([0, allPass ? 0 : 1]);
    env.clock.advance(T.cardsFlip + T.revealHold);
    expect(env.phase()).toBe('preparing');
  });

  it('gives three phones the same verb, keeps guesses private and reveals only after the window closes', () => {
    const env = setup();
    const [a, b, c] = [env.phone('Ana'), env.phone('Bruno'), env.phone('Caio')];
    env.startGame([a, b, c], 'cards');
    const challengeId = env.ackAll([a, b, c]);
    env.clock.advance(T.leadIn);
    const lemma = card(env).lemmaEs;
    expect([a, b, c].map((p) => (p.view().session!.challenge!.data as CardsPublic).card.lemmaEs)).toEqual([lemma, lemma, lemma]);
    expectOk(a.send({ c: 'commit', challengeId, payload: { guess: 'algo secreto' } }));
    expect(JSON.stringify(env.stage.view())).not.toContain('algo secreto');
    expect(JSON.stringify(b.view())).not.toContain('algo secreto');
    expect((env.stage.view().session!.challenge!.data as CardsPublic).reveal).toBeUndefined();
    env.clock.advance(T.cardsGuess);
    const reveal = (env.stage.view().session!.challenge!.data as CardsPublic).reveal!;
    expect(reveal.canonicalPt).toBeTruthy();
    expect(reveal.flipEndsAt).toBeGreaterThan(env.clock.now() - 1);
  });

  it('accepts approved synonyms regardless of accents, case and spaces, and nothing else', () => {
    const env = setup({ cardsCount: 5 });
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'cards');
    for (let i = 0; i < 5; i++) {
      const variant = accepted(card(env).cardId).at(-1)!;
      const shouted = `  ${variant.toUpperCase().replace('A', 'Á')}!! `;
      playCard(env, [a, b], [shouted, 'um palpite errado']);
    }
    expect(scores(env)).toEqual([5, 0]);
  });

  it('fixes the first confirmation, refuses a different second one and late guesses', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'cards');
    const challengeId = env.ackAll([a, b]);
    env.clock.advance(T.leadIn);
    const first = expectOk(a.send({ c: 'commit', challengeId, payload: { guess: 'primeiro' } }));
    expect(a.send({ c: 'commit', challengeId, payload: { guess: 'primeiro' } }).receipt).toEqual(first.receipt);
    expect(a.send({ c: 'commit', challengeId, payload: { guess: 'segundo' } }).code).toBe('already-committed');
    env.clock.advance(T.cardsGuess + 1);
    expect(b.send({ c: 'commit', challengeId, payload: { guess: 'tarde' } }).code).toBe('deadline');
  });

  it('turns the card for every surface at once: no illustration, meaning or line before the guesses close', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'cards');
    env.ackAll([a, b]);
    env.clock.advance(T.leadIn);
    for (const c of [a, env.stage]) {
      expect(JSON.stringify(c.view())).not.toContain('/art/cards/');
      expect((c.view().session!.challenge!.data as CardsPublic).reveal).toBeUndefined();
    }
    const challengeId = a.view().session!.challenge!.challengeId;
    for (const p of [a, b]) expectOk(p.send({ c: 'commit', challengeId, payload: { pass: true } }));
    const [phone, screen] = [a, env.stage].map((c) => (c.view().session!.challenge!.data as CardsPublic).reveal!);
    expect(phone).toEqual(screen);
    const card = CARDS_CATALOG.find((c) => c.cardId === (a.view().session!.challenge!.data as CardsPublic).card.cardId)!;
    expect(phone!.illustration.ref).toBe(card.illustrationRef);
  });

  it('limits guesses to one line of 60 characters', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'cards');
    const challengeId = env.ackAll([a, b]);
    env.clock.advance(T.leadIn);
    expectOk(a.send({ c: 'commit', challengeId, payload: { guess: `linha\num${'x'.repeat(80)}` } }));
    const stored = a.view().you!.committed as { guess: string };
    expect(stored.guess).not.toContain('\n');
    expect(stored.guess.length).toBeLessThanOrEqual(60);
  });

  it('keeps the same private deck across a phone reload and reaches exhaustion without recycling a verb', () => {
    const env = setup({ cardsCount: 32 });
    const a = env.phone('Ana');
    const b = env.phone('Bruno');
    env.startGame([a, b], 'cards');
    const resume = a.resume!;
    const challenge = env.stage.view().session!.challenge!;
    a.disconnect();
    const back = new TestClient(env.hub, 'play').hello({ resume });
    expect(back.view().session!.challenge!.challengeId).toBe(challenge.challengeId);
    const seen = new Set<string>();
    for (let n = 0; n < 32; n++) {
      const current = card(env);
      for (const phone of [back, b]) {
        const data = phone.view().session!.challenge!.data as CardsPublic;
        expect(data).toEqual({ game: 'cards', card: current });
      }
      expect(seen.has(current.cardId)).toBe(false);
      seen.add(current.cardId);
      playCard(env, [back, b], ['?', '?']);
    }
    expect(seen.size).toBe(32);
    expect(env.stage.view().session!.result).toMatchObject({ tiebreaksUsed: 0, resolution: { method: 'final-draw', drawReason: 'extra-content-exhausted' } });
  });

  it('breaks a cards tie with extra cards among the leaders', () => {
    const env = setup();
    const [a, b, c] = [env.phone('Ana'), env.phone('Bruno'), env.phone('Caio')];
    env.startGame([a, b, c], 'cards');
    for (let i = 0; i < 5; i++) {
      const right = accepted(card(env).cardId)[0]!;
      playCard(env, [a, b, c], [right, right, null]);
    }
    expect(env.stage.view().session!.challenge!.tiebreak).toBe(true);
    const right = accepted(card(env).cardId)[0]!;
    playCard(env, [a, b], ['não sei', right]);
    expect(env.stage.view().session!.result).toMatchObject({ winnerSeat: 1, tiebreaksUsed: 1, resolution: { method: 'extra-score' } });
    const view = env.stage.view().session!;
    expect(ramiroScene('en', view, 'result')?.id).toContain('/win-extra/');
    expect(ramiroScene('en', view, 'result', undefined, view.result!.finalizedAt + 12_000)).toBeNull();
    expect(ramiroScene('en', view, 'result', a.view().you)?.id).toContain('/lost-cards/');
  });
});

describe('connection failures', () => {
  it('ignores a blip shorter than the grace period', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    env.ackAll([a, b]);
    env.clock.advance(T.leadIn);
    const resume = a.resume!;
    a.disconnect();
    env.clock.advance(T.disconnectGrace - 100);
    const back = env.hub.connect(() => {});
    env.hub.receive(back, { t: 'hello', role: 'play', resume });
    env.clock.advance(1_000);
    expect(env.phase()).toBe('active');
  });

  it('pauses everyone, invalidates the open challenge and replaces it after reconnection, keeping earlier scores', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    playEyesRound(env, [a, b], [true, false]);
    const firstId = env.ackAll([a, b]);
    env.clock.advance(T.leadIn);
    const resume = b.resume!;
    b.disconnect();
    env.clock.advance(T.disconnectGrace);
    const pause = env.stage.view().session!.pause!;
    expect(env.phase()).toBe('paused');
    expect(pause).toMatchObject({ reason: 'connection', seats: [1], invalidated: true, replacementsLeft: 1 });
    expect(a.send({ c: 'commit', challengeId: firstId, payload: { position: 0 } }).ok).toBe(false);
    const back = env.hub.connect(() => {});
    env.hub.receive(back, { t: 'hello', role: 'play', resume });
    env.clock.advance(T.resumeDelay);
    const challenge = env.stage.view().session!.challenge!;
    expect(env.phase()).toBe('preparing');
    expect(challenge).toMatchObject({ mode: 'replacement', number: 2 });
    expect(challenge.challengeId).not.toBe(firstId);
    expect(scores(env)).toEqual([1, 0]);
  });

  it('does not invalidate when the person who dropped had already confirmed', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    const challengeId = env.ackAll([a, b]);
    toAnswerWindow(env);
    expectOk(a.send({ c: 'commit', challengeId, payload: { position: eyesTarget(env) } }));
    a.disconnect();
    env.clock.advance(T.disconnectGrace + 10);
    expect(env.phase()).toBe('active');
    env.clock.advance(T.eyesAnswer - T.disconnectGrace - 10);
    expect(env.phase()).toBe('reveal');
    expect(scores(env)).toEqual([1, 0]);
  });

  it('cancels without a winner on the third relevant failure', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    let phone = b;
    for (let failure = 1; failure <= 3; failure++) {
      env.ackAll([a, phone]);
      env.clock.advance(T.leadIn);
      const resume = phone.resume!;
      phone.disconnect();
      env.clock.advance(T.disconnectGrace);
      if (failure === 3) break;
      expect(env.phase()).toBe('paused');
      const back = new (phone.constructor as typeof TestClient)(env.hub, 'play');
      back.resume = resume;
      env.hub.receive(back.conn, { t: 'hello', role: 'play', resume });
      phone = back;
      env.clock.advance(T.resumeDelay);
    }
    expect(env.phase()).toBe('cancelled');
    expect(env.stage.view().session!.endedReason).toBe('failures');
    expect(env.stage.view().session!.result).toBeUndefined();
  });

  it('never pauses or ends a match when a screen drops: every phone shows the whole match', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'cards');
    env.ackAll([a, b]);
    env.clock.advance(T.leadIn);
    env.stage.disconnect();
    env.clock.advance(T.disconnectGrace + T.abandonAfter);
    // The guesses closed on time, the card turned and the next one is under way.
    expect(['preparing', 'active', 'reveal']).toContain(env.phase());
    expect(env.room.current.view().session.pause).toBeUndefined();
    expect(env.room.current.view().session.challenge!.number).toBe(2);
    expect(a.view().room?.screens).toBe(0);
  });

  it('cancels the whole match without a winner when someone abandons it', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    playEyesRound(env, [a, b], [true, false]);
    expectOk(b.send({ c: 'leave' }));
    expect(env.phase()).toBe('cancelled');
    expect(env.stage.view().session!.result).toBeUndefined();
  });
});

describe('result', () => {
  function winEyes(env: Env, phones: TestClient[]) {
    env.startGame(phones, 'eyes');
    for (let i = 0; i < 6; i++) playEyesRound(env, phones, phones.map((_, j) => j === 0));
  }

  it('celebrates the winner, then closes and frees the phones by itself: nobody confirms anything', () => {
    const env = setup();
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    winEyes(env, phones);
    expect(env.phase()).toBe('result');
    const view = env.stage.view().session!;
    expect(view.result!.winnerSeat).toBe(0);
    // The app knows nothing about prizes: no code to check, nothing to hand over.
    expect(JSON.stringify(view)).not.toMatch(/prize|award|checkCode/);
    env.clock.advance(T.resultHold - 1);
    expect(env.phase()).toBe('result');
    env.clock.advance(1);
    expect(env.phase()).toBe('closed');
    expect(phones[0]!.resets()).toContain('session-ended');
  });

  it('rejects old credentials and commands after the session ends', () => {
    const env = setup();
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    winEyes(env, phones);
    env.clock.advance(T.resultHold);
    const resume = { ...phones[1]!.inbox.find((m) => m.t === 'credentials')! as { resume: { sessionId: string; participantId: string; token: string } } }.resume;
    const messages: string[] = [];
    const late = env.hub.connect((m) => messages.push(m.t === 'reset' ? `reset:${m.reason}` : m.t));
    env.hub.receive(late, { t: 'hello', role: 'play', resume });
    expect(messages).toContain('reset:session-ended');
    expect(phones[1]!.send({ c: 'commit', challengeId: 'old', payload: { position: 0 } }).ok).toBe(false);
  });

  it('lets a borrowed phone join the room\'s next table with a new nickname, by the same code', () => {
    const env = setup();
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    winEyes(env, phones);
    env.clock.advance(T.resultHold + T.nextRoundDelay);
    const next = env.room.current;
    expect(next.sessionId).not.toBe(env.session.sessionId);
    expect(next.joinCode).toBe(env.session.joinCode);
    const borrowed = phones[1]!;
    const reply = borrowed.send({ c: 'join', joinCode: env.room.code, nickname: 'Carla' });
    expectOk(reply);
    expect(borrowed.view().you).toMatchObject({ nickname: 'Carla', seat: 0 });
  });
});

describe('robustness', () => {
  it('survives malformed messages from any connection without changing state', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    const before = JSON.stringify(env.stage.view().session!.seats);
    const junk: unknown[] = [
      null, 42, 'hello', [], { t: 'hello', role: 'admin' }, { t: 'cmd' }, { t: 'cmd', eventId: 1, cmd: {} },
      { t: 'cmd', eventId: 'x', cmd: 'lock' }, { t: 'cmd', eventId: 'y', cmd: { c: 'commit', challengeId: 5, payload: null } },
      { t: 'cmd', eventId: 'z', cmd: { c: 'vote', gameId: '__proto__' } }, { t: 'cmd', eventId: 'w', cmd: { c: 'join', joinCode: {}, nickname: [] } },
      { t: 'cmd', eventId: 'v', cmd: { c: 'draft', challengeId: 'nope', placements: { a: 1 } } },
    ];
    for (const conn of [a.conn, env.stage.conn, env.hub.connect(() => {})]) {
      for (const message of junk) expect(() => env.hub.receive(conn, message)).not.toThrow();
    }
    // Commands from a role that no longer exists, or meant for another role, change nothing.
    for (const cmd of [{ c: 'lock' }, { c: 'cancel' }, { c: 'set-stock', physical: Number.NaN }, { c: 'deliver', resultId: 'x' }]) {
      expect(() => a.send(cmd as never)).not.toThrow();
      expect(() => env.stage.send(cmd as never)).not.toThrow();
    }
    expect(JSON.stringify(env.stage.view().session!.seats)).toBe(before);
    expect(env.phase()).toBe('preparing');
  });
});

describe('playing again in the same room', () => {
  function winEyes(env: Env, phones: TestClient[]) {
    env.startGame(phones, 'eyes');
    for (let i = 0; i < 6; i++) playEyesRound(env, phones, phones.map((_, j) => j === 0));
  }

  it('keeps the code, the name and the seat: the result stays on screens until everyone is back', () => {
    const env = setup();
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    winEyes(env, phones);
    const result = env.stage.view().session!.result;
    expectOk(phones[1]!.send({ c: 'again' }));
    // Bruno sits at the next table in his own seat; the screen still shows the result.
    expect(phones[1]!.view().session!.phase).toBe('lobby');
    expect(phones[1]!.view().you).toMatchObject({ nickname: 'Bruno', seat: 1 });
    expect(env.stage.view().session!.result).toEqual(result);
    expect(phones[0]!.view().room?.next?.seats).toEqual([{ seat: 1, nickname: 'Bruno' }]);
    expect(phones[1]!.send({ c: 'again' }).code).toBe('wrong-phase');
    expectOk(phones[0]!.send({ c: 'again' }));
    // Everyone is back: the screen follows them to the new table, with the same code.
    const view = env.stage.view();
    expect(view.session!.phase).toBe('lobby');
    expect(view.session!.sessionId).not.toBe(env.session.sessionId);
    expect(view.room!.code).toBe(env.session.joinCode);
    expect(view.session!.seats.map((s) => [s.seat, s.nickname])).toEqual([[0, 'Ana'], [1, 'Bruno']]);
    expect(env.session.phase).toBe('closed');
    expect(phones.every((p) => p.resets().length === 0)).toBe(true);
    expect(env.session.view().session.result).toEqual(result);
  });

  it('starts by itself when a full table of three comes back', () => {
    const env = setup();
    const phones = [env.phone('Ana'), env.phone('Bruno'), env.phone('Caio')];
    winEyes(env, phones);
    for (const p of phones) expectOk(p.send({ c: 'again' }));
    expect(env.phase()).toBe('voting');
    expect(env.room.current.seated().map((p) => p.seat)).toEqual([0, 1, 2]);
  });

  it('moves the screens on as soon as those who came back start, and thanks whoever stayed', () => {
    const env = setup();
    const phones = [env.phone('Ana'), env.phone('Bruno'), env.phone('Caio')];
    winEyes(env, phones);
    expectOk(phones[0]!.send({ c: 'again' }));
    expectOk(phones[2]!.send({ c: 'again' }));
    expect(env.stage.view().session!.phase).toBe('result');
    expectOk(phones[2]!.send({ c: 'start' }));
    expect(env.stage.view().session!.phase).toBe('voting');
    expect(phones[1]!.resets()).toEqual(['session-ended']);
    // Bruno can still come back by code at the following table, not this one.
    expect(phones[1]!.view().join).toMatchObject({ code: env.room.code, status: 'closed' });
  });

  it('closes the result by itself; whoever did not choose may come back by the same code', () => {
    const env = setup();
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    winEyes(env, phones);
    env.clock.advance(T.resultHold);
    expect(env.session.phase).toBe('closed');
    expect(phones[0]!.resets()).toEqual(['session-ended']);
    // The next table is open at once, before the screen moves to it.
    expect(phones[0]!.view().join).toMatchObject({ code: env.room.code, status: 'open' });
    expectOk(phones[0]!.send({ c: 'join', joinCode: env.room.code, nickname: 'Ana' }));
    expect(env.stage.view().session!.phase).toBe('closed');
    env.clock.advance(T.nextRoundDelay);
    expect(env.stage.view().session!.seats.map((s) => s.nickname)).toEqual(['Ana']);
  });

  it('lets a phone leave after the result without ending it for the others', () => {
    const env = setup();
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    winEyes(env, phones);
    expectOk(phones[1]!.send({ c: 'leave', from: 'result' }));
    expect(phones[1]!.resets()).toEqual(['session-ended']);
    expect(phones[1]!.inbox.find((m) => m.t === 'reset')).toMatchObject({ ended: 'closed' });
    expect(env.stage.view().session!.phase).toBe('result');
    expectOk(phones[0]!.send({ c: 'again' }));
    // With everyone either back or gone, the screen shows the next table.
    expect(env.stage.view().session!.phase).toBe('lobby');
  });

  it('opens the room\'s next table after a match someone abandoned', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    expectOk(b.send({ c: 'leave' }));
    const first = env.room.current;
    expect(first.phase).toBe('cancelled');
    expect(a.view().join).toMatchObject({ code: env.room.code, status: 'open' });
    env.clock.advance(T.nextRoundDelay);
    expect(env.room.current).not.toBe(first);
    expect(env.room.current.phase).toBe('lobby');
    expect(env.stage.view().room?.code).toBe(env.session.joinCode);
  });
});

describe('the table starts itself', () => {
  it('starts when the third person sits down', () => {
    const env = setup();
    env.phone('Ana');
    env.phone('Bruno');
    expect(env.phase()).toBe('lobby');
    env.phone('Ceci');
    expect(env.phase()).toBe('voting');
  });

  it('lets any seated phone start with two', () => {
    const env = setup();
    const a = env.phone('Ana');
    expect(a.send({ c: 'start' }).code).toBe('need-players');
    env.phone('Bruno');
    expectOk(a.send({ c: 'start' }));
    expect(env.phase()).toBe('voting');
  });
});

describe('nobody has to run the stand', () => {
  it('frees a lobby seat whose phone stays away, but keeps it through a short screen lock', () => {
    const env = setup();
    const a = env.phone('Ana');
    const b = env.phone('Bruno');
    // A screen lock: back before the grace ends, the seat is still there.
    const resume = b.resume!;
    b.disconnect();
    expect(a.send({ c: 'start' }).code).toBe('not-connected');
    env.clock.advance(T.lobbyGrace - 1);
    const back = new TestClient(env.hub, 'play');
    env.hub.receive(back.conn, { t: 'hello', role: 'play', resume });
    expect(back.view().you?.nickname).toBe('Bruno');
    env.clock.advance(T.lobbyGrace);
    expect(env.stage.view().session!.seats).toHaveLength(2);
    // Walking away for good: the seat opens for someone else.
    back.disconnect();
    env.clock.advance(T.lobbyGrace);
    expect(env.stage.view().session!.seats.map((s) => s.nickname)).toEqual(['Ana']);
    const messages: string[] = [];
    const late = env.hub.connect((m) => messages.push(m.t === 'reset' ? `reset:${m.reason}` : m.t));
    env.hub.receive(late, { t: 'hello', role: 'play', resume });
    expect(messages).toContain('reset:removed');
  });

  it('starts a full table as soon as the seat of someone who left is taken again', () => {
    const env = setup();
    env.phone('Ana');
    const b = env.phone('Bruno');
    b.disconnect();
    env.clock.advance(T.lobbyGrace);
    env.phone('Caio');
    expect(env.phase()).toBe('lobby');
    env.phone('Duda');
    expect(env.phase()).toBe('voting');
  });

  it('ends a match without a winner when someone does not come back, and the next round opens', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    env.ackAll([a, b]);
    env.clock.advance(T.leadIn);
    b.disconnect();
    env.clock.advance(T.disconnectGrace);
    expect(env.phase()).toBe('paused');
    const pause = env.stage.view().session!.pause!;
    expect(pause.giveUpAt).toBe(env.clock.now() + T.abandonAfter);
    env.clock.advance(T.abandonAfter - 1);
    expect(env.phase()).toBe('paused');
    env.clock.advance(1);
    expect(env.phase()).toBe('cancelled');
    expect(env.stage.view().session!.endedReason).toBe('gone');
    expect(a.resets()).toContain('session-ended');
    const gone = env.room.current;
    env.clock.advance(T.nextRoundDelay);
    expect(env.room.current).not.toBe(gone);
    expect(env.room.current.phase).toBe('lobby');
  });

  it('resumes, and does not give up, when everyone is back in time', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    env.ackAll([a, b]);
    env.clock.advance(T.leadIn);
    const resume = b.resume!;
    b.disconnect();
    env.clock.advance(T.disconnectGrace);
    const back = new TestClient(env.hub, 'play');
    env.hub.receive(back.conn, { t: 'hello', role: 'play', resume });
    env.clock.advance(T.resumeDelay);
    expect(env.phase()).toBe('preparing');
    env.clock.advance(T.abandonAfter);
    expect(env.phase()).not.toBe('cancelled');
  });
});

describe('what stands when time runs out counts', () => {
  it('ojos: a chosen position counts at the deadline without "done", and "done" still locks it early', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    const challengeId = env.ackAll([a, b]);
    toAnswerWindow(env);
    const target = eyesTarget(env);
    expectOk(a.send({ c: 'draft', challengeId, payload: { position: ((target + 1) % 3) as 0 | 1 | 2 } }));
    expectOk(a.send({ c: 'draft', challengeId, payload: { position: target } }));
    expect(a.view().you!.pending).toEqual({ position: target });
    expect(JSON.stringify(b.view())).not.toContain('pending');
    expectOk(b.send({ c: 'commit', challengeId, payload: { position: target } }));
    expect(b.send({ c: 'draft', challengeId, payload: { position: 0 } }).code).toBe('already-committed');
    expect(env.phase()).toBe('active');
    env.clock.advance(T.eyesAnswer);
    expect(env.phase()).toBe('reveal');
    expect(scores(env)).toEqual([1, 1]);
    expect(a.view().you!.committed).toEqual({ position: target });
  });

  it('cartas: the typed word counts at the deadline; an emptied field is no answer', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'cards');
    const challengeId = env.ackAll([a, b]);
    env.clock.advance(T.leadIn);
    const right = CARDS_CATALOG.find((c) => c.cardId === (env.stage.view().session!.challenge!.data as CardsPublic).card.cardId)!.acceptedPt[0]!;
    expectOk(a.send({ c: 'draft', challengeId, payload: { guess: right } }));
    expectOk(b.send({ c: 'draft', challengeId, payload: { guess: right } }));
    const clear = { c: 'draft', challengeId, payload: { guess: '' } } as const;
    const receipt = expectOk(b.send(clear, 'clear'));
    expect(receipt.draft).toEqual({ payload: { guess: '' }, receivedAt: env.clock.now(), challengeId });
    expect(a.send({ c: 'draft', challengeId, payload: { position: 0 } }).code).toBe('invalid-answer');
    expect(a.view().you?.pending).toEqual({ guess: right });
    expect(b.send(clear, 'clear')).toEqual(receipt);
    expect(env.stage.view().session?.challenge?.data).not.toHaveProperty('reveal');
    env.clock.advance(T.cardsGuess);
    expect(scores(env)).toEqual([1, 0]);
  });
});

describe('codes', () => {
  it('uses letters only for round codes, without I, L, O or U', () => {
    for (let i = 0; i < 40; i++) {
      const code = setup({ seed: i }).session.joinCode;
      expect(code).toMatch(/^[A-HJKMNP-TV-Z]{5}$/);
    }
  });
});

describe('final resolution', () => {
  function table(size: number, options: Parameters<typeof setup>[0] = {}) {
    const env = setup({ cardsCount: 1, ...options });
    const phones = ['Ana', 'Bruno', 'Ceci'].slice(0, size).map(env.phone);
    env.startGame(phones, 'cards');
    return { env, phones };
  }

  function passRound(env: Env, phones: TestClient[]) {
    const challengeId = env.ackAll(phones);
    env.clock.advance(T.leadIn);
    for (const phone of phones) expectOk(phone.send({ c: 'commit', challengeId, payload: { pass: true } }));
    expect(env.phase()).toBe('reveal');
    expect(env.stage.view().session!.result).toBeUndefined();
    env.clock.advance(T.cardsFlip + T.revealHold);
  }

  it.each([[2,0], [2,1], [3,0], [3,1], [3,2]])('maps each index canonically (%i finalists, index %i) and never redraws', (size, index) => {
    const choose = vi.fn(() => index);
    const { env, phones } = table(size!, { finalDrawIndex: choose });
    const timers = vi.spyOn(env.clock, 'setTimeout');
    passRound(env, phones);
    for (let n = 1; n <= 2; n++) {
      expect(env.stage.view().session!.challenge).toMatchObject({ number: n, of: 2, tiebreak: true });
      expect(choose).not.toHaveBeenCalled();
      // Input enumeration order must have no effect on the index-to-seat mapping.
      env.session['tiebreakGroup'].reverse();
      passRound(env, phones);
    }
    const result = env.stage.view().session!.result!;
    expect(result).toMatchObject({ winnerSeat: index, tiebreaksUsed: 2, technicalDraw: false,
      resolution: { method: 'final-draw', selectedIndex: index, candidateSeats: size === 2 ? [0,1] : [0,1,2], drawReason: 'extra-limit-reached' } });
    expect(Object.values(result.scores)).toEqual(phones.map(() => 0));
    expect(Object.values(result.tiebreakScores)).toEqual(phones.map(() => 0));
    for (const [callback, ms] of timers.mock.calls) if (ms === T.cardsFlip + T.revealHold) callback();
    for (const phone of phones) {
      const resume = phone.resume!;
      phone.disconnect();
      const back = new TestClient(env.hub, 'play').hello({ resume });
      expect(back.view().session!.result).toEqual(result);
    }
    expect(env.stage.view().session!.result).toEqual(result);
    expect(choose.mock.calls).toEqual([[size]]);
  });

  it.each(['throws', 'fraction', 'negative', 'out-of-range'])('ends without a winner when secure selection fails: %s', fault => {
    const finalDrawIndex = () => {
      if (fault === 'throws') throw new Error('entropy unavailable');
      return fault === 'fraction' ? .5 : fault === 'negative' ? -1 : 2;
    };
    const { env, phones } = table(2, { finalDrawIndex });
    for (let i = 0; i < 3; i++) passRound(env, phones);
    expect(env.stage.view().session).toMatchObject({ phase: 'cancelled', endedReason: 'resolution-failed' });
    expect(env.stage.view().session!.result).toBeUndefined();
  });

  it.each(['unknown', 'duplicate', 'changed-seat'])('rejects corrupt finalists: %s', fault => {
    const finalDrawIndex = vi.fn(() => 0);
    const { env, phones } = table(2, { finalDrawIndex });
    passRound(env, phones);
    const ids = phones.map(phone => phone.view().you!.participantId);
    const challengeId = env.ackAll(phones);
    env.clock.advance(T.leadIn);
    for (const p of phones) expectOk(p.send({ c: 'commit', challengeId, payload: { pass: true } }));
    // Fault injection after the challenge closes, before the next decision.
    if (fault === 'changed-seat') env.session.participant(ids[1]!)!.seat = 0;
    else env.session['tiebreakGroup'] = [ids[0]!, fault === 'unknown' ? 'foreign' : ids[0]!];
    env.clock.advance(T.cardsFlip + T.revealHold);
    expect(env.stage.view().session).toMatchObject({ phase: 'cancelled', endedReason: 'resolution-failed' });
    expect(env.stage.view().session!.result).toBeUndefined();
    expect(finalDrawIndex).not.toHaveBeenCalled();
  });

  it.each([false, true])('never readmits a finalist eliminated on the first extra (last extra separates: %s)', separates => {
    const choose = vi.fn(() => 1);
    const env = setup({ finalDrawIndex: choose });
    const phones = ['Ana','Bruno','Ceci'].map(env.phone);
    env.startGame(phones, 'eyes');
    for (let i = 0; i < 6; i++) playEyesRound(env, phones, [true,true,true]);
    playEyesRound(env, phones, [true,false,true]);
    const finalists = [phones[0]!, phones[2]!];
    const challengeId = env.stage.view().session!.challenge!.challengeId;
    expect(phones[1]!.send({ c: 'commit', challengeId, payload: { position: 0 } }).code).toBe('not-in-play');
    playEyesRound(env, finalists, [true,true]);
    playEyesRound(env, finalists, [true,!separates]);
    const result = env.stage.view().session!.result!;
    expect(result.scores).toEqual({ 0: 6, 1: 6, 2: 6 });
    expect(result.tiebreakScores).toEqual({ 0: 3, 1: 0, 2: separates ? 2 : 3 });
    expect(result).toMatchObject(separates ? { winnerSeat: 0, resolution: { method: 'extra-score' } }
      : { winnerSeat: 2, resolution: { candidateSeats: [0,2], selectedIndex: 1 } });
    expect(choose).toHaveBeenCalledTimes(separates ? 0 : 1);
  });

  it('ends bancada after one extra, treating identical partial drafts like identical commitments', () => {
    const env = setup({ finalDrawIndex: () => 0 });
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame(phones, 'bancada');
    for (let n = 0; n < 3; n++) {
      const challengeId = env.ackAll(phones);
      if (n === 2) expect(env.stage.view().session!.challenge).toMatchObject({ tiebreak: true, number: 1, of: 1 });
      env.clock.advance(T.leadIn);
      const reference = (env.stage.view().session!.challenge!.data as BancadaPublic).reference!;
      const placements = Object.fromEntries(Object.entries(reference).slice(0,2));
      expectOk(phones[0]!.send({ c: 'commit', challengeId, payload: { placements } }));
      env.clock.advance(T.bancadaAssemble - 1);
      expectOk(phones[1]!.send({ c: 'draft', challengeId, placements }));
      env.clock.advance(1 + T.revealHold);
    }
    expect(env.stage.view().session!.result).toMatchObject({ tiebreaksUsed: 1, scores: {0:4,1:4}, tiebreakScores: {0:2,1:2},
      resolution: { method: 'final-draw', drawReason: 'extra-limit-reached' } });
  });

  it('uses an approved extra once and draws when only development content remains', () => {
    const cards = CARDS_CATALOG.slice(0,3).map((c,i) => ({ ...c, status: i === 2 ? 'development' as const : 'approved' as const }));
    const { env, phones } = table(2, { approvedOnly: true, catalog: { eyes: [], bancada: [], cards } });
    passRound(env, phones);
    const extra = env.stage.view().session!.challenge!.data as CardsPublic;
    expect(extra.card.cardId).not.toBe(cards[2]!.cardId);
    passRound(env, phones);
    expect(env.stage.view().session!.result).toMatchObject({ tiebreaksUsed: 1, resolution: { drawReason: 'extra-content-exhausted' } });
  });

  it.each([false, true])('does not draw when an interrupted round has no replacement (extra: %s)', extra => {
    const choose = vi.fn(() => 1);
    const { env, phones } = table(2, { finalDrawIndex: choose, catalog: { eyes: [], bancada: [], cards: CARDS_CATALOG.slice(0, extra ? 2 : 1) } });
    if (extra) passRound(env, phones);
    env.ackAll(phones);
    const resume = phones[0]!.resume!;
    phones[0]!.disconnect();
    env.clock.advance(T.disconnectGrace);
    new TestClient(env.hub, 'play').hello({ resume });
    env.clock.advance(T.resumeDelay);
    expect(env.stage.view().session).toMatchObject({ phase: 'cancelled', endedReason: 'no-content' });
    expect(env.stage.view().session!.result).toBeUndefined();
    expect(choose).not.toHaveBeenCalled();
  });

  it('keeps three-seat regular merit independent of the final draw', () => {
    const choose = vi.fn(() => 0);
    const { env, phones } = table(3, { finalDrawIndex: choose });
    const id = env.ackAll(phones);
    env.clock.advance(T.leadIn);
    const card = (env.stage.view().session!.challenge!.data as CardsPublic).card;
    const answer = CARDS_CATALOG.find(c => c.cardId === card.cardId)!.canonicalPt;
    for (const [i,p] of phones.entries()) {
      expectOk(p.send({ c: 'commit', challengeId: id, payload: i === 2 ? { guess: answer } : { pass: true } }));
    }
    env.clock.advance(T.cardsFlip + T.revealHold);
    expect(env.stage.view().session!.result).toMatchObject({ winnerSeat: 2, resolution: { method: 'regular-score' }, tiebreaksUsed: 0 });
    expect(choose).not.toHaveBeenCalled();
  });

  it('accepts two synonyms at different times including the exact deadline; the secure draw ignores arrival order', () => {
    const card = CARDS_CATALOG.find(c => c.acceptedPt.length > 1)!;
    const { env, phones } = table(2, { catalog: { cards: [card], bancada: [], eyes: [] } });
    const challengeId = env.stage.view().session!.challenge!.challengeId;
    // Queue this arrival before the timer registered by the asset acknowledgments.
    env.clock.setTimeout(() => {
      expectOk(phones[1]!.send({ c: 'commit', challengeId, payload: { guess: card.acceptedPt[1]! } }));
    }, T.leadIn + T.cardsGuess);
    env.ackAll(phones);
    env.clock.advance(T.leadIn);
    expectOk(phones[0]!.send({ c: 'commit', challengeId, payload: { guess: card.acceptedPt[0]! } }));
    env.clock.advance(T.cardsGuess);
    expect(scores(env)).toEqual([1,1]);
    const insecure = vi.spyOn(Math, 'random').mockImplementation(() => { throw new Error('unexpected insecure source'); });
    try {
      env.clock.advance(T.cardsFlip + T.revealHold);
      expect(env.stage.view().session!.result).toMatchObject({ resolution: { method: 'final-draw', candidateSeats: [0,1] } });
      expect(insecure).not.toHaveBeenCalled();
    } finally {
      insecure.mockRestore();
    }
  });

  it('cancels on regular content exhaustion before the final regular score exists', () => {
    const eyes = EYES_CATALOG.slice();
    const choose = vi.fn(() => 0);
    const env = setup({ catalog: { eyes, cards: [], bancada: [] }, finalDrawIndex: choose });
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame(phones, 'eyes');
    eyes.splice(0); // Catalog no longer supplies another regular challenge.
    playEyesRound(env, phones, [true,true]);
    expect(env.stage.view().session).toMatchObject({ phase: 'cancelled', endedReason: 'no-content' });
    expect(env.stage.view().session!.result).toBeUndefined();
    expect(choose).not.toHaveBeenCalled();
  });

  it('a replacement referee cannot reconstruct a winner or resume a lost session', () => {
    const { env, phones } = table(2);
    passRound(env, phones);
    const fresh = setup();
    const back = new TestClient(fresh.hub, 'play').hello({ resume: phones[0]!.resume });
    expect(back.resets()).toContain('unknown');
    expect(fresh.session.sessionId).not.toBe(env.session.sessionId);
    expect(fresh.stage.view().session!.result).toBeUndefined();
  });

  it('keeps an old terminal tie recognizable without claiming a winner or running the new policy', () => {
    const { env, phones } = table(2);
    for (let n = 0; n < 3; n++) passRound(env, phones);
    const session = env.stage.view().session!;
    const legacy = { ...session, extraLimit: undefined, result: {
      ...session.result!, resolution: undefined, technicalDraw: true, winnerSeat: null, tiebreaksUsed: 3,
    } };
    for (const lang of ['pt','es','en','fr'] as const) {
      expect(ramiroScene(lang, legacy, 'result')?.id).toContain('/draw/');
      expect(ramiroScene(lang, legacy, 'result', phones[0]!.view().you)?.id).toContain('/draw/');
    }
  });

  it('treats a missing deck as a fault even when the regular phase ends in a tie', () => {
    const choose = vi.fn(() => 0);
    const { env, phones } = table(2, { finalDrawIndex: choose });
    env.session['drawCard'] = undefined;
    passRound(env, phones);
    expect(env.stage.view().session).toMatchObject({ phase: 'cancelled', endedReason: 'resolution-failed' });
    expect(env.stage.view().session!.result).toBeUndefined();
    expect(choose).not.toHaveBeenCalled();
  });

  it('a refreshed stage reads the decided result; late and repeated commands leave it alone', () => {
    const choose = vi.fn(() => 1);
    const { env, phones } = table(2, { finalDrawIndex: choose });
    passRound(env, phones);
    passRound(env, phones);
    // Last extra: both phones lock a pass, one retransmits the same event after the decision.
    const challengeId = env.ackAll(phones);
    env.clock.advance(T.leadIn);
    const eventId = 'retransmitted-pass';
    expectOk(phones[0]!.send({ c: 'commit', challengeId, payload: { pass: true } }, eventId));
    expectOk(phones[1]!.send({ c: 'commit', challengeId, payload: { pass: true } }));
    env.clock.advance(T.cardsFlip + T.revealHold);
    const result = env.stage.view().session!.result!;
    expect(result).toMatchObject({ winnerSeat: 1, technicalDraw: false, resolution: { method: 'final-draw', selectedIndex: 1 } });

    phones[0]!.send({ c: 'commit', challengeId, payload: { pass: true } }, eventId);
    phones[1]!.send({ c: 'commit', challengeId, payload: { guess: 'amassar' } });
    phones[0]!.send({ c: 'start' });
    env.clock.advance(1);
    const refreshed = new TestClient(env.hub, 'stage').hello({ joinCode: env.room.code });
    expect(refreshed.view().session!.result).toEqual(result);
    expect(env.stage.view().session!.result).toEqual(result);
    for (const phone of phones) expect(phone.view().session!.result).toEqual(result);
    expect(choose).toHaveBeenCalledTimes(1);
  });

  it('the real draw gives each remaining finalist an equal chance', () => {
    // No injected index: the referee's own cryptographic draw. Bounds sit about five standard
    // deviations from the expected count, so a fair draw practically never fails them.
    for (const [size, trials, low, high] of [[2, 400, 150, 250], [3, 600, 140, 260]] as const) {
      const wins = new Array<number>(size).fill(0);
      for (let n = 0; n < trials; n++) {
        const { env, phones } = table(size);
        for (let round = 0; round < 3; round++) passRound(env, phones);
        const result = env.stage.view().session!.result!;
        expect(result.resolution).toMatchObject({ method: 'final-draw', drawReason: 'extra-limit-reached' });
        wins[result.winnerSeat!]!++;
      }
      for (const count of wins) {
        expect(count).toBeGreaterThanOrEqual(low);
        expect(count).toBeLessThanOrEqual(high);
      }
    }
  });

  it('the distributed result carries no credential and no private guess', () => {
    const { env, phones } = table(2, { finalDrawIndex: () => 0 });
    const secret = ['pistache-roxo', 'merengue-azul'];
    for (let round = 0; round < 3; round++) {
      const challengeId = env.ackAll(phones);
      env.clock.advance(T.leadIn);
      phones.forEach((phone, i) => expectOk(phone.send({ c: 'commit', challengeId, payload: { guess: secret[i]! } })));
      env.clock.advance(T.cardsFlip + T.revealHold);
    }
    expect(env.stage.view().session!.result).toMatchObject({ resolution: { method: 'final-draw' } });
    const tokens = phones.map(phone => phone.resume!.token);
    const stage = JSON.stringify(env.stage.view());
    for (const value of [...tokens, ...secret]) expect(stage).not.toContain(value);
    phones.forEach((phone, i) => {
      const own = JSON.stringify(phone.view());
      expect(own).not.toContain(tokens[1 - i]!);
      expect(own).not.toContain(secret[1 - i]!);
    });
  });
});
