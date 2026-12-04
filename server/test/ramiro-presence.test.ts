import { describe, expect, it } from 'vitest';
import { ASIDES, HOME_TOPICS, idleCue } from '../../src/i18n/ramiro-presence.ts';
import { lineParts } from '../../src/i18n/ramiro.ts';

describe('Ramiro makes conversation only in quiet scenes', () => {
  const languages = ['pt', 'es', 'en', 'fr'] as const;
  const places = Object.keys(ASIDES) as (keyof typeof ASIDES)[];

  it('gives every surface every language with a finite sequence', () => {
    for (const place of places) {
      for (const lang of languages) {
        const items = ASIDES[place][lang];
        expect(items.length).toBeGreaterThanOrEqual(2);
        expect(items.length).toBeLessThanOrEqual(3);
        expect(new Set(items.map(cue => cue.line)).size).toBe(items.length);
        expect(idleCue(place, lang, items.length)).toBeNull();
        for (const [i, cue] of items.entries()) {
          expect(idleCue(place, lang, i)).toEqual(cue);
          expect(cue.line.length).toBeLessThan(210);
          expect(lineParts(cue.line).map(part => part.text).join('')).toBe(cue.line.replaceAll('*', ''));
        }
      }
    }
  });

  it('never leaks a Spanish segment on a Spanish screen or forces translation', () => {
    for (const place of places) for (const cue of ASIDES[place].es) {
      expect(cue.line).not.toContain('*');
    }
    for (const cue of Object.values(HOME_TOPICS)) {
      expect(cue.line.length).toBeLessThan(170);
      expect(cue.line).not.toMatch(/resposta correta|posição certa|tradução do verbo/);
    }
  });

  it('keeps game-critical words and answers out of these optional lines', () => {
    for (const place of places) for (const lang of languages) {
      for (const cue of ASIDES[place][lang]) {
        expect(cue.line).not.toMatch(/\{sweet\}|\{answer\}|\{guess\}|\{solution\}/);
      }
    }
  });
});
