import { describe, expect, it } from 'vitest';
import { lineParts, ramiroScene, VOICE } from '../../src/i18n/ramiro.ts';
import { CARDS_CATALOG } from '../content/cards.ts';
import { setup, T } from './harness.ts';

const languages = ['pt', 'es', 'en', 'fr'] as const;

describe('Ramiro follows the reveal', () => {
  it('keeps every performance readable as a static line in each language', () => {
    for (const lang of languages) {
      expect(Object.keys(VOICE[lang]).sort()).toEqual(Object.keys(VOICE.es).sort());
      for (const options of Object.values(VOICE[lang])) {
        expect(new Set(options).size).toBe(options.length);
        for (const line of options) expect(lineParts(line).map(part => part.text).join('')).toEqual(line.replaceAll('*', ''));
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
