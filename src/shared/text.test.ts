import { describe, expect, it } from 'vitest';
import { normalizeGuess, sanitizeGuessInput } from './guess.ts';
import { checkNickname } from './nickname.ts';

describe('nicknames', () => {
  it('accepts letters with accents, digits, single spaces, hyphen and underscore', () => {
    expect(checkNickname('  José   María_2 ')).toMatchObject({ ok: true, display: 'José María_2' });
    expect(checkNickname('Ñandú-7').ok).toBe(true);
  });

  it('counts graphemes, not code units', () => {
    expect(checkNickname('Zoë').ok).toBe(true);
    expect(checkNickname('a').problem).toBe('too-short');
    expect(checkNickname('abcdefghijklmnopq').problem).toBe('too-long');
  });

  it('rejects symbols and strips control characters', () => {
    expect(checkNickname('ana!').problem).toBe('characters');
    expect(checkNickname('an\u0000a').display).toBe('ana');
  });

  it('compares duplicates without case, accents or compatibility forms', () => {
    expect(checkNickname('ÁNA').key).toBe(checkNickname('ana').key);
    expect(checkNickname('ｊｏｓｅ').key).toBe(checkNickname('José').key);
  });

  it('blocks obvious offensive names', () => {
    expect(checkNickname('Merda').problem).toBe('blocked');
  });
});

describe('guess normalization', () => {
  it('ignores case, accents, repeated spaces and peripheral punctuation', () => {
    expect(normalizeGuess('  Pôr   no FORNO!! ')).toBe('por no forno');
    expect(normalizeGuess('¿rechear?')).toBe('rechear');
  });

  it('keeps the whole expression: no partial or fuzzy matching', () => {
    expect(normalizeGuess('assar no forno')).not.toBe(normalizeGuess('assar'));
    expect(normalizeGuess('asar')).not.toBe(normalizeGuess('assar'));
  });

  it('keeps one line of at most 60 characters', () => {
    const raw = `uma\nlinha ${'x'.repeat(80)}`;
    const clean = sanitizeGuessInput(raw);
    expect(clean).not.toContain('\n');
    expect(clean.length).toBe(60);
  });
});
