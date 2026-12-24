// The 32 kitchen cards, one composition per verb, drawn in `kitchen.js`.
//   node scripts/brand/cards.mjs    writes public/art/cards and the digests the tests check
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { card, NAMES, VIEW as v } from './kitchen.js';
import { CARDS_CATALOG } from '../../server/content/cards.ts';

const at = (p) => new URL(p, import.meta.url);
const DIGESTS = at('../../server/test/card-masters.json');
const digests = JSON.parse(fs.readFileSync(DIGESTS, 'utf8'));

for (const { illustrationRef, lemmaEs } of CARDS_CATALOG) {
  const name = illustrationRef.split('/').pop().replace('.svg', '');
  if (!NAMES.includes(name)) throw new Error(`no drawing for ${name}`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${v.w}" height="${v.h}" viewBox="${v.x} ${v.y} ${v.w} ${v.h}" fill="none"><g id="Illustration / Cocina / ${lemmaEs}">${card(name)}</g></svg>\n`;
  fs.writeFileSync(at(`../../public/art/cards/${name}.svg`), svg);
  digests[lemmaEs].sha256 = createHash('sha256').update(svg).digest('hex');
}
fs.writeFileSync(DIGESTS, `${JSON.stringify(digests, null, 2)}\n`);
