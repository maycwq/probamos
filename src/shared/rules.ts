// Product rules from the official spec (Figma, 07 · game experience).
// These are not operational settings: changing one changes the competition.

export const GAME_IDS = ['eyes', 'bancada', 'cards'] as const;
export type GameId = (typeof GAME_IDS)[number];

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 3;

export const EYES_CHALLENGES = 6;
export const EYES_POSITIONS = 3;
export const BANCADA_ASSEMBLIES = 2;
/** Default from the spec; operators may change it (CARDS_COUNT) without changing the mechanic. */
export const CARDS_DEFAULT_COUNT = 5;

export const MAX_TIEBREAKS = 3;
/** Challenge replacements after failures; the next relevant failure cancels the session. */
export const MAX_REPLACEMENTS = 2;

export const NICKNAME_MIN_GRAPHEMES = 2;
export const NICKNAME_MAX_GRAPHEMES = 16;
export const GUESS_MAX_LENGTH = 60;

export function regularRoundCount(game: GameId, cardsCount: number): number {
  if (game === 'eyes') return EYES_CHALLENGES;
  if (game === 'bancada') return BANCADA_ASSEMBLIES;
  return cardsCount;
}
