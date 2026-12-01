import { describe, expect, it } from 'vitest';
import type { BancadaPublic, CardsPublic, EyesPublic, LedgerStorage, Reset } from '../../src/shared/protocol.ts';
import { CARDS_CATALOG } from '../content/cards.ts';
import { Ledger, type LedgerData, type LedgerStore } from '../ledger.ts';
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
    const again = env.station.connect(() => {});
    env.station.receive(again, { t: 'hello', role: 'play', resume });
    const view = env.station.viewFor(again);
    expect(view.you?.seat).toBe(0);
    expect(env.stage.view().session!.seats).toHaveLength(1);
    expect(env.stage.view().session!.seats[0]!.connected).toBe(true);
  });

  it('refuses a fourth phone and any join after the group is locked', () => {
    const env = setup();
    env.phone('Ana');
    env.phone('Bruno');
    env.phone('Caio');
    expect(() => env.phone('Duda')).toThrow(/full/);
    const env2 = setup();
    env2.phone('Ana');
    env2.phone('Bruno');
    expectOk(env2.ops.send({ c: 'lock' }));
    expect(() => env2.phone('Caio')).toThrow(/join-closed/);
  });

  it('needs at least two people to lock the group', () => {
    const env = setup();
    env.phone('Ana');
    expect(env.ops.send({ c: 'lock' }).code).toBe('need-players');
  });

  it('rejects stage and ops connections without the station key', () => {
    const env = setup();
    const intruder = env.station.connect(() => {});
    env.station.receive(intruder, { t: 'hello', role: 'ops', stationKey: 'nope' });
    expect(env.station.viewFor(intruder).denied).toBe(true);
    env.station.receive(intruder, { t: 'cmd', eventId: 'x', cmd: { c: 'lock' } });
    expect(env.phase()).toBe('lobby');
  });
});

describe('vote and readiness', () => {
  it('keeps votes private until the vote closes, then picks the most voted game', () => {
    const env = setup();
    const [a, b, c] = [env.phone('Ana'), env.phone('Bruno'), env.phone('Caio')];
    expectOk(env.ops.send({ c: 'lock' }));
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
      expectOk(env.ops.send({ c: 'lock' }));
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
      expectOk(env.ops.send({ c: 'lock' }));
      env.clock.advance(T.voteWindow);
      seen.add(env.stage.view().session!.vote!.selected!);
    }
    expect([...seen].sort()).toEqual(['bancada', 'cards', 'eyes']);
  });

  it('returns to the lobby, clearing votes and readiness, when someone leaves before the start', () => {
    const env = setup();
    const [a, b, c] = [env.phone('Ana'), env.phone('Bruno'), env.phone('Caio')];
    expectOk(env.ops.send({ c: 'lock' }));
    for (const p of [a, b, c]) p.send({ c: 'vote', gameId: 'eyes' });
    a.send({ c: 'ready' });
    expectOk(c.send({ c: 'leave' }));
    const view = env.stage.view().session!;
    expect(view.phase).toBe('lobby');
    expect(view.seats.map((s) => [s.nickname, s.voted, s.ready])).toEqual([['Ana', false, false], ['Bruno', false, false]]);
    expect(view.joinOpen).toBe(true);
    expect(c.resets()).toContain('session-ended');
  });

  it('shows how to play after the vote and starts by itself, with nobody tapping "ready"', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    expectOk(env.ops.send({ c: 'lock' }));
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
    expect(result).toMatchObject({ winnerSeat: 0, technicalDraw: false, tiebreaksUsed: 0 });
    expect(env.phase()).toBe('award');
  });

  it('does not open the clock until every phone and the stage confirm the assets', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    const challengeId = env.stage.view().session!.challenge!.challengeId;
    a.send({ c: 'ack', challengeId });
    b.send({ c: 'ack', challengeId });
    expect(env.phase()).toBe('preparing');
    expect(env.stage.view().session!.challenge!.startAt).toBeUndefined();
    env.stage.send({ c: 'ack', challengeId });
    expect(env.phase()).toBe('active');
  });

  it('never shows the change or the answer to phones before the reveal', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    env.ackAll([a, b]);
    expect((a.view().session!.challenge!.data as EyesPublic).change).toBeUndefined();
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

  it('plays extras only among tied leaders and declares a technical draw after three', () => {
    const env = setup();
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
    expect(result).toMatchObject({ winnerSeat: null, technicalDraw: true, tiebreaksUsed: 3 });
    expect(env.phase()).toBe('result');
    expect(env.ledger.stock().reserved).toBe(0);
  });

  it('resolves a tie with the first extra that separates the leaders', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    for (let i = 0; i < 6; i++) playEyesRound(env, [a, b], [i % 2 === 0, i % 2 === 0]);
    playEyesRound(env, [a, b], [false, true]);
    expect(env.stage.view().session!.result).toMatchObject({ winnerSeat: 1, tiebreaksUsed: 1 });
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

  it('gives the stage, and only the stage, the illustration to preload before the flip', () => {
    const card = CARDS_CATALOG.find((c) => c.pool === 'regular')!;
    const original = { ref: card.illustrationRef, status: card.illustrationStatus };
    for (const c of CARDS_CATALOG) Object.assign(c, { illustrationRef: `/art/cards/${c.cardId}.svg` });
    try {
      const env = setup();
      const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
      env.startGame([a, b], 'cards');
      const stageData = env.stage.view().session!.challenge!.data as CardsPublic;
      expect(stageData.illustrationPreload).toMatch(/^\/art\/cards\//);
      expect((a.view().session!.challenge!.data as CardsPublic).illustrationPreload).toBeUndefined();
      expect(JSON.stringify(a.view())).not.toContain('/art/cards/');
    } finally {
      for (const c of CARDS_CATALOG) Object.assign(c, { illustrationRef: original.ref });
    }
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
    expect(env.stage.view().session!.result).toMatchObject({ winnerSeat: 1, tiebreaksUsed: 1 });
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
    const back = env.station.connect(() => {});
    env.station.receive(back, { t: 'hello', role: 'play', resume });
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
    const back = env.station.connect(() => {});
    env.station.receive(back, { t: 'hello', role: 'play', resume });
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
      const back = new (phone.constructor as typeof TestClient)(env.station, 'play');
      back.resume = resume;
      env.station.receive(back.conn, { t: 'hello', role: 'play', resume });
      phone = back;
      env.clock.advance(T.resumeDelay);
    }
    expect(env.phase()).toBe('cancelled');
    expect(env.stage.view().session!.endedReason).toBe('failures');
    expect(env.stage.view().session!.result).toBeUndefined();
    expect(env.ledger.stock().reserved).toBe(0);
  });

  it('pauses when the stage drops during a challenge', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'cards');
    env.ackAll([a, b]);
    env.clock.advance(T.leadIn);
    env.stage.disconnect();
    env.clock.advance(T.disconnectGrace);
    expect(env.phase()).toBe('paused');
    expect(env.ops.view().session!.pause!.reason).toBe('stage');
  });

  it('moves a seat to another phone during a pause: old credential dies, seat and points stay', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    playEyesRound(env, [a, b], [false, true]);
    env.ackAll([a, b]);
    expect(env.ops.send({ c: 'handover', seat: 1 }).code).toBe('wrong-phase');
    expectOk(env.ops.send({ c: 'pause' }));
    expectOk(env.ops.send({ c: 'handover', seat: 1 }));
    const code = env.ops.view().ops!.handover!.code;
    const oldResume = b.resume!;
    const borrowed = env.station.connect(() => {});
    env.station.receive(borrowed, { t: 'hello', role: 'play' });
    env.station.receive(borrowed, { t: 'cmd', eventId: 'h1', cmd: { c: 'claim-handover', code } });
    const view = env.station.viewFor(borrowed);
    expect(view.you).toMatchObject({ seat: 1, nickname: 'Bruno' });
    expect(view.session!.seats[1]!.score).toBe(1);
    expect(b.resets()).toContain('replaced');
    const stale = env.station.connect(() => {});
    const messages: string[] = [];
    const probe = env.station.connect((m) => messages.push(m.t === 'reset' ? m.reason : m.t));
    env.station.receive(probe, { t: 'hello', role: 'play', resume: oldResume });
    expect(messages).toContain('replaced');
    void stale;
    expect(env.stage.view().session!.seats).toHaveLength(2);
  });

  it('cancels the whole match without a winner when someone abandons it', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    playEyesRound(env, [a, b], [true, false]);
    expectOk(b.send({ c: 'leave' }));
    expect(env.phase()).toBe('cancelled');
    expect(env.stage.view().session!.result).toBeUndefined();
    expect(env.ledger.stock()).toMatchObject({ physical: 5, reserved: 0 });
  });
});

describe('result and prize', () => {
  function winEyes(env: Env, phones: TestClient[]) {
    env.startGame(phones, 'eyes');
    for (let i = 0; i < 6; i++) playEyesRound(env, phones, phones.map((_, j) => j === 0));
  }

  it('announces an unprized round before voting when there is no stock', () => {
    const env = setup({ stock: 0 });
    env.phone('Ana');
    env.phone('Bruno');
    expect(env.stage.view().session!.prize).toEqual({ mode: 'unprized', reason: 'no-stock' });
    expectOk(env.ops.send({ c: 'lock' }));
    expect(env.ledger.stock().reserved).toBe(0);
  });

  it('reserves one unit for a prized group and delivers it exactly once', () => {
    const env = setup({ stock: 2 });
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    expectOk(env.ops.send({ c: 'lock' }));
    expect(env.ledger.stock()).toMatchObject({ physical: 2, reserved: 1, available: 1 });
    for (const p of phones) p.send({ c: 'vote', gameId: 'eyes' });
    env.clock.advance(T.introHold);
    for (let i = 0; i < 6; i++) playEyesRound(env, phones, [true, false]);
    const award = env.stage.view().session!.award!;
    expect(award.status).toBe('pending');
    expect(phones[0]!.view().session!.award!.checkCode).toBe(award.checkCode);
    const first = expectOk(env.ops.send({ c: 'deliver', resultId: award.resultId }));
    const second = expectOk(env.ops.send({ c: 'deliver', resultId: award.resultId }));
    expect(second.receipt!.receiptId).toBe(first.receipt!.receiptId);
    expect(env.ledger.stock()).toMatchObject({ physical: 1, reserved: 0, available: 1 });
    expect(env.phase()).toBe('closed');
    expect(phones[0]!.resets()).toContain('session-ended');
  });

  it('keeps the result of an ineligible winner and never passes the prize to the runner-up', () => {
    const env = setup({ stock: 1 });
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    winEyes(env, phones);
    const award = env.stage.view().session!.award!;
    expectOk(env.ops.send({ c: 'decline', resultId: award.resultId, reason: 'já recebeu hoje' }));
    const view = env.stage.view().session!;
    expect(view.result!.winnerSeat).toBe(0);
    expect(view.award).toMatchObject({ status: 'declined' });
    expect(env.ledger.stock()).toMatchObject({ physical: 1, reserved: 0 });
    expect(env.ops.send({ c: 'deliver', resultId: award.resultId }).ok).toBe(false);
  });

  it('rejects old credentials and commands after the session ends, leaving score and stock intact', () => {
    const env = setup({ stock: 3 });
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    winEyes(env, phones);
    const award = env.stage.view().session!.award!;
    expectOk(env.ops.send({ c: 'deliver', resultId: award.resultId }));
    const resume = { ...phones[1]!.inbox.find((m) => m.t === 'credentials')! as { resume: { sessionId: string; participantId: string; token: string } } }.resume;
    const messages: string[] = [];
    const late = env.station.connect((m) => messages.push(m.t === 'reset' ? `reset:${m.reason}` : m.t));
    env.station.receive(late, { t: 'hello', role: 'play', resume });
    expect(messages).toContain('reset:session-ended');
    const stock = env.ledger.stock();
    expect(phones[1]!.send({ c: 'commit', challengeId: 'old', payload: { position: 0 } }).ok).toBe(false);
    expect(env.ledger.stock()).toEqual(stock);
  });

  it('lets a borrowed phone join the next round with a new nickname', () => {
    const env = setup();
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    winEyes(env, phones);
    expectOk(env.ops.send({ c: 'not-collected', resultId: env.stage.view().session!.award!.resultId }));
    expectOk(env.ops.send({ c: 'open-session' }));
    const next = env.station.session!;
    const borrowed = phones[1]!;
    const reply = borrowed.send({ c: 'join', joinCode: next.joinCode, nickname: 'Carla' });
    expectOk(reply);
    expect(borrowed.view().you).toMatchObject({ nickname: 'Carla', seat: 0 });
  });

  it('keeps an operator cancel after a final result as "not delivered", never as a new winner', () => {
    const env = setup({ stock: 1 });
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    winEyes(env, phones);
    expectOk(env.ops.send({ c: 'cancel' }));
    const view = env.stage.view().session!;
    expect(view.phase).toBe('closed');
    expect(view.result!.winnerSeat).toBe(0);
    expect(view.award!.status).toBe('not-collected');
    expect(env.ledger.stock()).toMatchObject({ physical: 1, reserved: 0 });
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
    for (const conn of [a.conn, env.stage.conn, env.ops.conn, env.station.connect(() => {})]) {
      for (const message of junk) expect(() => env.station.receive(conn, message)).not.toThrow();
    }
    expect(() => env.ops.send({ c: 'set-stock', physical: Number.NaN })).not.toThrow();
    expect(() => env.ops.send({ c: 'remove', seat: 7 as never })).not.toThrow();
    expect(JSON.stringify(env.stage.view().session!.seats)).toBe(before);
    expect(env.phase()).toBe('preparing');
  });
});

describe('stage language', () => {
  it('lets the team change the stage language in the lobby but never during a match', () => {
    const env = setup();
    expect(env.stage.view().lang).toBe('pt');
    expectOk(env.ops.send({ c: 'set-lang', lang: 'fr' }));
    expect(env.stage.view().lang).toBe('fr');
    const a = env.phone('Ana');
    const b = env.phone('Bia');
    env.startGame([a, b], 'eyes');
    const refused = env.ops.send({ c: 'set-lang', lang: 'es' });
    expect(refused.ok).toBe(false);
    expect(refused.code).toBe('wrong-phase');
    expect(env.stage.view().lang).toBe('fr');
    // Phones never receive the stage language: each one keeps its own.
    expect(a.view().lang).toBeUndefined();
  });

  it('refuses an unknown language', () => {
    const env = setup();
    const reply = env.ops.send({ c: 'set-lang', lang: 'de' as never });
    expect(reply.ok).toBe(false);
    expect(reply.code).toBe('bad-request');
  });
});

/** A store that only becomes durable when the test says so, like a remote database. */
class SlowStore implements LedgerStore {
  state: LedgerStorage = 'saved';
  onState?: (state: LedgerStorage) => void;
  durable: LedgerData | null = null;
  /** Commit at once, like a healthy database, until a test holds the writes. */
  auto = true;
  private latest: LedgerData | null = null;
  private waiters: (() => void)[] = [];

  save(data: LedgerData): void {
    this.latest = structuredClone(data);
    if (this.auto) return this.commit();
    if (this.state === 'saved') this.set('saving');
  }

  settled(): Promise<void> | null {
    return this.state === 'saved' ? null : new Promise((resolve) => this.waiters.push(resolve));
  }

  /** The database answers: everything so far is durable. */
  commit(): void {
    this.durable = structuredClone(this.latest);
    this.set('saved');
    for (const resolve of this.waiters.splice(0)) resolve();
  }

  /** The database stops answering. */
  fail(): void {
    this.set('retrying');
  }

  private set(state: LedgerStorage): void {
    this.state = state;
    this.onState?.(state);
  }
}

const microtasks = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('storage and restarts', () => {
  function winEyes(env: Env, phones: TestClient[]) {
    env.startGame(phones, 'eyes');
    for (let i = 0; i < 6; i++) playEyesRound(env, phones, phones.map((_, j) => j === 0));
  }

  function slowEnv() {
    const store = new SlowStore();
    const env = setup({ stock: 3, ledger: new Ledger(store) });
    return { env, store };
  }

  it('confirms a delivery to the staff only once it is stored', async () => {
    const { env, store } = slowEnv();
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    winEyes(env, phones);
    const award = env.stage.view().session!.award!;
    store.auto = false;
    const reply = env.ops.post({ c: 'deliver', resultId: award.resultId });
    await microtasks();
    expect(reply()).toBeUndefined();
    store.commit();
    await microtasks();
    expect(reply()).toMatchObject({ ok: true });
    expect(store.durable!.awards[award.resultId]!.status).toBe('delivered');
    expect(store.durable!.physical).toBe(2);
  });

  it('tells the staff to hold the prize while the database does not answer, and confirming again is safe', async () => {
    const { env, store } = slowEnv();
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    winEyes(env, phones);
    const award = env.stage.view().session!.award!;
    store.auto = false;
    const first = env.ops.post({ c: 'deliver', resultId: award.resultId });
    store.fail();
    expect(env.ops.view().ops!.storage).toBe('retrying');
    env.clock.advance(8_000);
    expect(first()).toMatchObject({ ok: false, code: 'storage' });
    // The write keeps being retried; once it lands, a second confirmation answers at once.
    store.auto = true;
    store.commit();
    expect(env.ops.view().ops!.storage).toBe('saved');
    await microtasks();
    expect(expectOk(env.ops.send({ c: 'deliver', resultId: award.resultId })).receipt).toBeDefined();
    expect(env.ledger.stock().physical).toBe(2);
    expect(store.durable!.physical).toBe(2);
  });

  it('records each round with its game and outcome', () => {
    const env = setup({ stock: 2 });
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    const sessionId = env.session.sessionId;
    winEyes(env, phones);
    expect(env.ledger.round(sessionId)).toMatchObject({ players: 2, prized: true, game: 'eyes', outcome: 'winner' });
    // A later cancel does not rewrite a result.
    env.station.session!.cancel('operator');
    expect(env.ledger.round(sessionId)!.outcome).toBe('winner');
  });

  it('records a cancelled round without a winner', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    expectOk(b.send({ c: 'leave' }));
    expect(env.ledger.round(env.session.sessionId)).toMatchObject({ outcome: 'cancelled', reason: 'participant-left' });
  });

  it('after a restart, closes the running round without a winner, frees its unit and tells the phones why', () => {
    const store = new SlowStore();
    const before = setup({ stock: 2, ledger: new Ledger(store) });
    const phones = [before.phone('Ana'), before.phone('Bruno')];
    before.startGame(phones, 'eyes');
    playEyesRound(before, phones, [true, false]);
    const resume = phones[0]!.resume!;
    expect(store.durable!.reservations[before.session.sessionId]).toBeDefined();

    // The process stops; a new one boots from what was stored.
    const ledger = new Ledger(store, structuredClone(store.durable));
    expect(ledger.interruptOpenRounds()).toEqual([before.session.sessionId]);
    ledger.releaseOrphanReservations();
    expect(ledger.stock()).toMatchObject({ physical: 2, reserved: 0 });
    expect(ledger.round(before.session.sessionId)).toMatchObject({ outcome: 'interrupted', reason: 'restart' });

    const after = setup({ ledger });
    const phone = new TestClient(after.station, 'play').hello({ resume });
    const reset = phone.inbox.find((m): m is Reset => m.t === 'reset');
    expect(reset).toMatchObject({ reason: 'session-ended', ended: 'restart' });
    expect(after.stage.view().session!.phase).toBe('lobby');
  });
});

describe('next round', () => {
  function winEyes(env: Env, phones: TestClient[]) {
    env.startGame(phones, 'eyes');
    for (let i = 0; i < 6; i++) playEyesRound(env, phones, phones.map((_, j) => j === 0));
  }

  it('opens by itself a few seconds after a delivery, with a new code', () => {
    const env = setup({ stock: 2 });
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    winEyes(env, phones);
    expectOk(env.ops.send({ c: 'deliver', resultId: env.stage.view().session!.award!.resultId }));
    const ended = env.station.session!;
    expect(ended.phase).toBe('closed');
    env.clock.advance(T.nextRoundDelay - 1);
    expect(env.station.session).toBe(ended);
    env.clock.advance(1);
    const next = env.station.session!;
    expect(next).not.toBe(ended);
    expect(next.phase).toBe('lobby');
    expect(next.joinCode).not.toBe(ended.joinCode);
    expect(env.stage.view().joinCode).toBe(next.joinCode);
  });

  it('opens by itself after a cancelled round and after a result without a prize', () => {
    const cancelled = setup();
    cancelled.phone('Ana');
    cancelled.phone('Bruno');
    expectOk(cancelled.ops.send({ c: 'cancel' }));
    const first = cancelled.station.session;
    cancelled.clock.advance(T.nextRoundDelay);
    expect(cancelled.station.session).not.toBe(first);
    expect(cancelled.station.session!.phase).toBe('lobby');

    const unprized = setup({ prize: false });
    const phones = [unprized.phone('Ana'), unprized.phone('Bruno')];
    winEyes(unprized, phones);
    expect(unprized.phase()).toBe('result');
    const done = unprized.station.session;
    unprized.clock.advance(T.resultHold + T.nextRoundDelay);
    expect(unprized.station.session).not.toBe(done);
    expect(unprized.station.session!.phase).toBe('lobby');
  });

  it('opens only once when the staff opens it early', () => {
    const env = setup();
    env.phone('Ana');
    env.phone('Bruno');
    expectOk(env.ops.send({ c: 'cancel' }));
    expectOk(env.ops.send({ c: 'open-session' }));
    const opened = env.station.session;
    env.clock.advance(T.nextRoundDelay * 2);
    expect(env.station.session).toBe(opened);
  });
});

describe('the table starts itself', () => {
  it('starts when the third person sits down', () => {
    const env = setup({ selfStart: true, stock: 2 });
    env.phone('Ana');
    env.phone('Bruno');
    expect(env.phase()).toBe('lobby');
    env.phone('Ceci');
    expect(env.phase()).toBe('voting');
    expect(env.ledger.stock().reserved).toBe(1);
  });

  it('lets any seated phone start with two', () => {
    const env = setup({ selfStart: true });
    const a = env.phone('Ana');
    expect(a.send({ c: 'start' }).code).toBe('need-players');
    env.phone('Bruno');
    expect(a.view().session!.selfStart).toBe(true);
    expectOk(a.send({ c: 'start' }));
    expect(env.phase()).toBe('voting');
  });

  it('leaves the start to the staff when they turn it off, and starts a full table when turned back on', () => {
    const env = setup({ selfStart: true });
    expectOk(env.ops.send({ c: 'set-self-start', enabled: false }));
    const [a] = [env.phone('Ana'), env.phone('Bruno'), env.phone('Ceci')];
    expect(env.phase()).toBe('lobby');
    expect(a.send({ c: 'start' }).code).toBe('wrong-phase');
    expect(a.view().session!.selfStart).toBe(false);
    expectOk(env.ops.send({ c: 'set-self-start', enabled: true }));
    expect(env.phase()).toBe('voting');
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
    expect(b.send({ c: 'draft', challengeId, payload: { guess: '' } }).code).toBe('invalid-answer');
    env.clock.advance(T.cardsGuess);
    expect(scores(env)).toEqual([1, 0]);
  });
});

describe('codes', () => {
  it('uses letters only for round codes, without I, L, O or U, and digits for device swaps', () => {
    const env = setup();
    const codes = new Set<string>();
    for (let i = 0; i < 40; i++) {
      codes.add(env.station.openSession().joinCode);
    }
    for (const code of codes) expect(code).toMatch(/^[ABCDEFGHJKMNPQRSTVWXYZ]{5}$/);
    const swap = setup();
    const [a, b] = [swap.phone('Ana'), swap.phone('Bruno')];
    swap.startGame([a, b], 'eyes');
    expectOk(swap.ops.send({ c: 'pause' }));
    expectOk(swap.ops.send({ c: 'handover', seat: 0 }));
    expect(swap.ops.view().ops!.handover!.code).toMatch(/^[0-9]{8}$/);
  });
});

describe('team link', () => {
  const tokenOf = (c: TestClient) => (c.inbox.find((m) => m.t === 'device') as { token: string } | undefined)?.token;
  const open = (env: ReturnType<typeof setup>, role: 'ops' | 'stage', extra: Record<string, unknown>) =>
    new TestClient(env.station, role).hello({ stationKey: undefined, ...extra });

  it('brings phones and the stage notebook in with one link, each with its own credential', () => {
    const env = setup();
    const code = env.ops.view().ops!.teamCode;
    expect(code.length).toBeGreaterThanOrEqual(20);
    // Only staff screens carry it.
    expect(JSON.stringify(env.stage.view())).not.toContain(code);
    expect(JSON.stringify(env.phone('Ana').view())).not.toContain(code);

    const phone = open(env, 'ops', { teamCode: code });
    expect(phone.view().denied).toBeUndefined();
    const notebook = open(env, 'stage', { teamCode: code });
    expect(notebook.view().denied).toBeUndefined();
    const second = open(env, 'ops', { teamCode: code });
    expect(tokenOf(second)).toBeTruthy();
    expect(tokenOf(second)).not.toBe(tokenOf(phone));
    expect(env.ops.view().ops!.devices.map((d) => d.label)).toEqual(['celular 1', 'notebook 1', 'celular 2']);

    // A device already in that opens the link again stays itself.
    const again = open(env, 'ops', { deviceToken: tokenOf(phone), teamCode: code });
    expect(again.view().ops!.devices.filter((d) => d.current).map((d) => d.label)).toEqual(['celular 1']);
    expect(env.ops.view().ops!.devices).toHaveLength(3);

    // The credential opens both screens, until the device is removed.
    const back = open(env, 'stage', { deviceToken: tokenOf(notebook) });
    expect(back.view().denied).toBeUndefined();
    const notebookId = env.ops.view().ops!.devices.find((d) => d.label === 'notebook 1')!.deviceId;
    expectOk(env.ops.send({ c: 'revoke-device', deviceId: notebookId }));
    expect(back.view().denied).toBe(true);
    expect(notebook.view().denied).toBe(true);
    expect(open(env, 'stage', { deviceToken: tokenOf(notebook) }).view().denied).toBe(true);
  });

  it('never expires; replacing it stops the old link and keeps the devices already in', () => {
    const env = setup();
    const old = env.ops.view().ops!.teamCode;
    const phone = open(env, 'ops', { teamCode: old });
    env.clock.advance(90 * 86_400_000);
    expect(open(env, 'ops', { teamCode: old }).view().denied).toBeUndefined();

    expectOk(env.ops.send({ c: 'replace-team-link' }));
    const fresh = env.ops.view().ops!.teamCode;
    expect(fresh).not.toBe(old);
    expect(open(env, 'ops', { teamCode: old }).view()).toMatchObject({ denied: true, linkFailed: true });
    expect(open(env, 'ops', { teamCode: fresh }).view().denied).toBeUndefined();
    expect(open(env, 'ops', { deviceToken: tokenOf(phone) }).view().denied).toBeUndefined();
    expect(open(env, 'ops', { teamCode: 'not-the-link' }).view()).toMatchObject({ denied: true, linkFailed: true });
  });

});

describe('device swap codes', () => {
  it('refuses device-swap codes after five wrong tries from one phone', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a, b], 'eyes');
    expectOk(env.ops.send({ c: 'pause' }));
    expectOk(env.ops.send({ c: 'handover', seat: 1 }));
    const right = env.ops.view().ops!.handover!.code;
    const guesser = new TestClient(env.station, 'play').hello();
    for (let i = 0; i < 5; i++) expect(guesser.send({ c: 'claim-handover', code: '00000000' }).ok).toBe(false);
    expect(guesser.send({ c: 'claim-handover', code: right }).ok).toBe(false);
    const honest = new TestClient(env.station, 'play').hello();
    expectOk(honest.send({ c: 'claim-handover', code: right }));
  });
});
