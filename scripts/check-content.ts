// Local catalog evidence, never a check of deployment settings or editorial approval.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { sweetUrl } from '../src/shared/sweets.ts';
import { EYES_CATALOG } from '../server/content/eyes.ts';
import { BANCADA_CATALOG } from '../server/content/bancada.ts';
import { CARDS_CATALOG } from '../server/content/cards.ts';
import { eligibleGames, poolCounts, preparedPools } from '../server/content/readiness.ts';
import { createEyesEngine } from '../server/games/eyes.ts';
import { createBancadaEngine } from '../server/games/bancada.ts';
import { createCardsEngine } from '../server/games/cards.ts';
import type { ContentStatus } from '../src/shared/protocol.ts';
import { CARDS_DEFAULT_COUNT, GAME_IDS, MAX_TIEBREAKS_BY_GAME, regularRoundCount } from '../src/shared/rules.ts';

const development = process.argv.includes('--development');
const allowed = new Set<ContentStatus>(development ? ['approved', 'development'] : ['approved']);
const cardsCount = Number(process.env.CARDS_COUNT ?? CARDS_DEFAULT_COUNT);
if (!Number.isSafeInteger(cardsCount) || cardsCount < 1) throw new Error('CARDS_COUNT must be a positive integer');
const engines = { eyes: createEyesEngine(EYES_CATALOG), bancada: createBancadaEngine(BANCADA_CATALOG), cards: createCardsEngine(CARDS_CATALOG) };
const eligible = eligibleGames(engines, allowed, cardsCount);
let ready = true;
console.log(development ? 'Local rehearsal policy: development content admitted. Not fair approval.' : 'Local approved-only catalog. Does not inspect production.');
for (const game of GAME_IDS) {
  const entries = engines[game].entries();
  const regular = regularRoundCount(game, cardsCount);
  const counts = poolCounts(entries, allowed, game, regular);
  const pools = preparedPools(counts, game, cardsCount);
  const supply = game === 'cards'
    ? `${entries.filter(entry => allowed.has(entry.status)).length} shared verbs for ${regular} regular, up to ${MAX_TIEBREAKS_BY_GAME[game]} tiebreaks and 2 replacements`
    : `regular ${counts.regular}/${regular}, tiebreak ${counts.tiebreak}/${MAX_TIEBREAKS_BY_GAME[game]}, reserve ${counts.reserve}/2`;
  console.log(`${game}: ${eligible.includes(game) ? 'can start' : 'blocked'}; ${supply}`);
  ready &&= pools;
}
const localAsset = (ref: string | null) => !!ref && ref.startsWith('/art/') && existsSync(resolve('public', ref.slice(1)));
for (const c of EYES_CATALOG.filter(c => allowed.has(c.status))) {
  const ref = c.variant.kind === 'asset' ? c.variant.ref : sweetUrl(c.sweets[c.target]);
  if (!localAsset(ref)) {
    console.log(`${c.id}: changed sweet artwork missing`); ready = false;
  }
}
for (const c of CARDS_CATALOG.filter(c => allowed.has(c.status))) {
  if (c.illustrationStatus !== 'approved' || !localAsset(c.illustrationRef)) {
    console.log(`${c.cardId}: approved action illustration missing`); ready = false;
  }
  if (c.status === 'approved' && (!c.approvedBy || !c.canonicalPt || !c.acceptedPt.length)) {
    console.log(`${c.cardId}: approval record or answer key missing`); ready = false;
  }
}
console.log(ready ? 'Catalog preparation checks passed. Editorial, language and real-device rehearsal remain separate.' : 'Content preparation incomplete. No approvals or settings were changed.');
process.exitCode = ready ? 0 : 1;
