import { describe, expect, it } from 'vitest';
import { lineParts, ramiroScene, VOICE } from '../../src/i18n/ramiro.ts';
import { plainLine } from '../../src/i18n/ramiro-mind.ts';
import { CARDS_CATALOG } from '../content/cards.ts';
import { setup, T, TestClient } from './harness.ts';

const languages = ['pt', 'es', 'en', 'fr'] as const;

describe('Ramiro follows the reveal', () => {
  it('keeps every performance readable as a static line in each language', () => {
    for (const lang of languages) {
      expect(Object.keys(VOICE[lang]).sort()).toEqual(Object.keys(VOICE.es).sort());
      for (const options of Object.values(VOICE[lang])) {
        expect(new Set(options).size).toBe(options.length);
        for (const line of options) expect(lineParts(line).map(part => part.text).join('')).toEqual(plainLine(line));
      }
    }
  });

  it('waits for the flip and keeps private guesses out of public performances', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a,b], 'cards');
    const id = env.ackAll([a,b]);
    env.clock.advance(T.leadIn);
    const initial = env.stage.view().session!;
    const data = initial.challenge!.data;
    if (data.game !== 'cards') throw new Error('expected a card');
    const word = CARDS_CATALOG.find(card => card.cardId === data.card.cardId)!.acceptedPt[0]!;
    a.send({ c: 'commit', challengeId: id, payload: { guess: word } });
    b.send({ c: 'commit', challengeId: id, payload: { guess: 'palpite privado' } });
    const reveal = env.stage.view().session!;
    for (const lang of languages) {
      expect(ramiroScene(lang, initial, 'reveal')).toBeNull();
      expect(ramiroScene(lang, reveal, 'reveal', undefined, env.clock.now())).toBeNull();
      const afterFlip = env.clock.now() + T.cardsFlip;
      const publicReaction = ramiroScene(lang, reveal, 'reveal', undefined, afterFlip);
      expect(publicReaction?.act).toBe('idea');
      expect(publicReaction?.line).not.toContain('palpite privado');
      expect(ramiroScene(lang, reveal, 'reveal', a.view().you, afterFlip)?.act).toBe('approve');
      expect(ramiroScene(lang, reveal, 'reveal', b.view().you, afterFlip)?.act).toBe('encourage');
      expect(ramiroScene(lang, { ...reveal, phase: 'paused' }, 'reveal')).toBeNull();
    }
  });
});

describe('performances belong to one event on one surface', () => {
  it('recognizes seats and a closed vote, keeping the same cue on a reconnect', () => {
    const env = setup();
    const lobby = () => ramiroScene('pt', env.stage.view().session!, 'lobby');
    expect(lobby()?.id).toContain('/reception/');
    const first = env.phone('María da Luz');
    const one = lobby();
    expect(one?.id).toContain('/lobby-one/');
    first.disconnect();
    expect(lobby()).toEqual(one);
    const returned = new TestClient(env.hub, 'play').hello({ resume: first.resume });
    const second = env.phone('Bruno');
    expect(lobby()?.id).toContain('/lobby-pair/');
    env.lock();
    returned.send({ c: 'vote', gameId: 'eyes' });
    expect(ramiroScene('en', env.stage.view().session!, 'choice')).toBeNull();
    second.send({ c: 'vote', gameId: 'cards' });
    const ready = env.stage.view().session!;
    expect(ramiroScene('en', ready, 'choice')?.id).toContain('/vote-tie/');
    expect(ramiroScene('fr', { ...ready, vote: { ...ready.vote!, eligible: [ready.game!] } }, 'choice')?.id).toContain('/vote-only/');
    expect(ramiroScene('pt', setup({ emptyCatalog: true }).stage.view().session!, 'lobby')).toBeNull();
  });

  it.each([0, 1, 2, 3])('recognizes %i correct eyes in a three-seat reveal', hits => {
    const env = setup();
    const phones = ['Sol','Luz','Flor'].map(env.phone);
    env.startGame(phones, 'eyes');
    const challengeId = env.ackAll(phones);
    env.clock.advance(T.leadIn + T.eyesObserve + T.eyesChange);
    const data = env.stage.view().session!.challenge!.data;
    if (data.game !== 'eyes') throw new Error('expected eyes');
    const correct = data.change!.position;
    phones.forEach((p, index) => p.send({ c: 'commit', challengeId, payload: { position: index < hits ? correct : (correct + 1) % 3 as 0 | 1 | 2 } }));
    const view = env.stage.view().session!;
    const start = env.clock.now();
    expect(ramiroScene('es', view, 'reveal', undefined, start)).toBeNull();
    const reaction = ramiroScene('es', view, 'reveal', undefined, start + 820)!;
    expect(reaction.id).toContain('/' + ['eyes-missed','eyes-one','eyes-found','eyes-all'][hits] + '/');
    expect(ramiroScene('es', { ...view, rev: view.rev+1 }, 'reveal', undefined, start + 920)).toEqual(reaction);
    const next = { ...view, challenge: { ...view.challenge!, number: 2, challengeId: 'next' } };
    expect(ramiroScene('es', next, 'reveal', undefined, start+820)?.line).not.toBe(reaction.line);
    expect(ramiroScene('es', { ...view, phase: 'preparing' }, 'reveal', undefined, start+820)).toBeNull();
  });

  it.each([0, 1, 2, 3, 4])('gives proportional private feedback for %i correct placements', count => {
    const env = setup();
    const a = env.phone('Ana'), b = env.phone('Sol');
    env.startGame([a,b], 'bancada');
    const challengeId = env.ackAll([a,b]);
    env.clock.advance(T.leadIn);
    const data = env.stage.view().session!.challenge!.data;
    if (data.game !== 'bancada') throw new Error('expected bancada');
    const entries = Object.entries(data.reference!);
    const placements = count ? Object.fromEntries(entries.slice(0,count)) : { [entries[0]![0]]: entries[1]![1] };
    a.send({ c: 'draft', challengeId, placements });
    env.clock.advance(T.bancadaAssemble);
    const view = a.view();
    expect(view.you?.lastPoints).toBe(count);
    expect(ramiroScene('pt', view.session!, 'reveal', view.you, env.clock.now())).toBeNull();
    const reaction = ramiroScene('pt', view.session!, 'reveal', view.you, env.clock.now()+600)!;
    expect(reaction.id).toContain(count === 4 ? '/bancada-right/' : count ? '/bancada-part/' : '/bancada-miss/');
    expect(ramiroScene('pt', view.session!, 'reveal', b.view().you, env.clock.now()+600)?.id).toContain('/bancada-empty/');
  });
});

describe('localized functional and optional text', () => {
  it('keeps the same functional keys and preserves interpolated names, letters and codes', async () => {
    const { UI } = await import('../../src/i18n/ui.ts');
    function keys(value: object): string[] {
      return Object.entries(value).flatMap(([key, item]) => typeof item === 'object'
        ? keys(item).map(nested => key+'.'+nested) : [key]).sort();
    }
    for (const lang of languages) {
      const t = UI[lang];
      expect(keys(t)).toEqual(keys(UI.pt));
      expect(t.outcome.someoneWon('MaRía da LUZ')).toContain('MaRía da LUZ');
      expect(t.shell.marker('B','square')).toContain('B');
      expect(t.stage.lobby.code('Q Z F E C')).toContain('Q Z F E C');
      expect(t.stage.ready.tie(2)).toContain('2');
      expect(t.bancada.result(3,4)).toMatch(/3.*4/);
      for (const variants of Object.values(VOICE[lang])) for (const line of variants) {
        expect(lineParts(line).every(part => !/[*~|]/.test(part.text))).toBe(true);
        // English I and proper names retain their normal spelling.
        const words: string[] = line.match(/\p{L}+/gu) ?? [];
        expect(words.filter(word => word !== word.toLowerCase() && !['I','Ramiro','Migas','Spanish','Portuguese'].includes(word))).toEqual([]);
      }
    }
  });
});
