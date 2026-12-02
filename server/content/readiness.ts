import type { ContentStatus } from '../../src/shared/protocol.ts';
import { GAME_IDS, MAX_REPLACEMENTS, MAX_TIEBREAKS, regularRoundCount, type GameId } from '../../src/shared/rules.ts';
import type { CatalogEntry, GameEngine } from '../games/types.ts';

/** Availability and voting use this same rule. It does not approve any content. */
export function eligibleGames(engines: Record<GameId, GameEngine>, allowed: ReadonlySet<ContentStatus>, cardsCount: number): GameId[] {
  return GAME_IDS.filter(game => poolCounts(engines[game].entries(), allowed, regularRoundCount(game, cardsCount)).regular >= regularRoundCount(game, cardsCount));
}

export function poolCounts(entries: CatalogEntry[], allowed: ReadonlySet<ContentStatus>, regularNeed: number) {
  const counts = { regular: 0, tiebreak: 0, reserve: 0 };
  let shared = 0;
  for (const entry of entries) {
    if (!allowed.has(entry.status)) continue;
    if (entry.pool === 'shared') shared++;
    else counts[entry.pool]++;
  }
  // Allocate a shared deck once when checking the longest possible match.
  for (const [pool, need] of [['regular', regularNeed], ['tiebreak', MAX_TIEBREAKS], ['reserve', MAX_REPLACEMENTS]] as const) {
    const take = Math.min(shared, Math.max(0, need - counts[pool]));
    counts[pool] += take;
    shared -= take;
  }
  counts.regular += shared;
  return counts;
}

/** Conservative event preparation: enough distinct entries for the maximum tie and recovery path. */
export function preparedPools(counts: ReturnType<typeof poolCounts>, game: GameId, cardsCount: number): boolean {
  return counts.regular >= regularRoundCount(game, cardsCount) && counts.tiebreak >= MAX_TIEBREAKS && counts.reserve >= MAX_REPLACEMENTS;
}
