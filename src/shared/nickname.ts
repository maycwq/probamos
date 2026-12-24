import { NICKNAME_MAX_GRAPHEMES, NICKNAME_MIN_GRAPHEMES } from './rules.ts';

export type NicknameProblem = 'too-short' | 'too-long' | 'characters' | 'blocked';

export interface NicknameCheck {
  ok: boolean;
  /** Safe text to display: controls removed, spaces collapsed, NFC. */
  display: string;
  /** Comparison key for duplicates: NFKC, lower case, no accents. */
  key: string;
  problem?: NicknameProblem;
}

const segmenter = new Intl.Segmenter('pt', { granularity: 'grapheme' });
// Letters (any script, with marks), digits, single spaces, hyphen and underscore.
const ALLOWED = /^[\p{L}\p{M}\p{Nd} _-]+$/u;

// A short public-entry filter. It only catches the obvious; staff still watches the stage.
const BLOCKED = [
  'porra', 'caralho', 'buceta', 'puta', 'puto', 'merda', 'cuzao', 'viado', 'arrombad', 'fdp',
  'pendej', 'cabron', 'gilipollas', 'mierda', 'coño', 'concha', 'verga', 'culero',
  'fuck', 'shit', 'bitch', 'cunt', 'nigg', 'fag', 'nazi', 'hitler',
];

export function comparisonKey(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/[\s_-]+/g, ' ')
    .trim();
}

export function graphemeLength(text: string): number {
  let n = 0;
  for (const _ of segmenter.segment(text)) n++;
  return n;
}

/** Whether a text contains one of the obvious offensive words (accents and spacing ignored). */
export function containsBlocked(text: string): boolean {
  const key = comparisonKey(text).replace(/ /g, '');
  return BLOCKED.some((word) => key.includes(comparisonKey(word)));
}

export function checkNickname(raw: string): NicknameCheck {
  const display = raw
    .replace(/\p{C}+/gu, '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
  const key = comparisonKey(display);
  const length = graphemeLength(display);
  let problem: NicknameProblem | undefined;
  if (length < NICKNAME_MIN_GRAPHEMES) problem = 'too-short';
  else if (length > NICKNAME_MAX_GRAPHEMES) problem = 'too-long';
  else if (!ALLOWED.test(display)) problem = 'characters';
  else if (containsBlocked(display)) problem = 'blocked';
  return problem ? { ok: false, display, key, problem } : { ok: true, display, key };
}

export const NICKNAME_MESSAGES: Record<NicknameProblem, string> = {
  'too-short': `use pelo menos ${NICKNAME_MIN_GRAPHEMES} caracteres.`,
  'too-long': `use no máximo ${NICKNAME_MAX_GRAPHEMES} caracteres.`,
  characters: 'use letras, números, espaço, hífen ou sublinhado.',
  blocked: 'escolha outro apelido.',
};
