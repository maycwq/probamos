import { GUESS_MAX_LENGTH } from './rules.ts';

/** What the phone may send: one line, at most GUESS_MAX_LENGTH characters. */
export function sanitizeGuessInput(raw: string): string {
  return raw.replace(/[\r\n\u2028\u2029]+/g, ' ').slice(0, GUESS_MAX_LENGTH);
}

/**
 * Deterministic comparison form from the spec: Unicode normalization, lower case,
 * no accents, single spaces, no peripheral punctuation. The whole expression is
 * compared; there is no fuzzy or partial matching.
 */
export function normalizeGuess(raw: string): string {
  return raw
    .normalize('NFKC')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[\p{P}\p{S}\s]+|[\p{P}\p{S}\s]+$/gu, '');
}
