import type { ContentStatus } from '../../src/shared/protocol.ts';
import { GAME_IDS, MAX_REPLACEMENTS, MAX_TIEBREAKS, regularRoundCount, type GameId } from '../../src/shared/rules.ts';
import type { CatalogEntry, GameEngine } from '../games/types.ts';

/** Availability and voting use this same rule. It does not approve any content. */
export function eligibleGames(engines: Record<GameId, GameEngine>, allowed: ReadonlySet<ContentStatus>, cardsCount: number): GameId[] {
  return GAME_IDS.filter(game => poolCounts(engines[game].entries(), allowed).regular >= regularRoundCount(game, cardsCount));
}

export function poolCounts(entries: CatalogEntry[], allowed: ReadonlySet<ContentStatus>) {
  const counts = { regular: 0, tiebreak: 0, reserve: 0 };
  for (const entry of entries) if (allowed.has(entry.status)) counts[entry.pool]++;
  return counts;
}

/** Conservative event preparation: enough distinct entries for the maximum tie and recovery path. */
export function preparedPools(counts: ReturnType<typeof poolCounts>, game: GameId, cardsCount: number): boolean {
  return counts.regular >= regularRoundCount(game, cardsCount) && counts.tiebreak >= MAX_TIEBREAKS && counts.reserve >= MAX_REPLACEMENTS;
}
