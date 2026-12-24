// The 32 kitchen cards: Ramiro's approved face over the approved kitchen actions.
// `cocina/` keeps the action drawings as they came from Figma. This takes the old head off each one,
// sets his own head there with a look of its own, and brings skin, cloth and apron to his colours.
//   node scripts/brand/cards.mjs    writes public/art/cards and the digests the tests check
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { figure, INK, markup } from '../../src/art/ramiro/draw/figure.ts';
import { ACTS } from '../../src/art/ramiro/draw/performances.ts';

const at = (p) => new URL(p, import.meta.url);
const IN = 'cocina/';
const OUT = '../../public/art/cards/';
const DIGESTS = at('../../server/test/card-masters.json');

/** What his face does while his hands do that. */
const down = { lidN: 0.42, lidF: 0.42, lowN: 0, lowF: 0, px: -0.55, py: 0.75 };
const LOOK = {
  feliz: {},
  atento: { ...down, open: 0, smile: 0.3, brN: -0.1, brF: 0.1, brNt: 0.2 },
  fino: { ...down, lidF: 1, lidN: 0.35, open: 0.1, smile: 0.6, brN: 0.7, brF: -0.1 },
  susto: { lidN: 0, lidF: 0, lowN: 0, lowF: 0, px: -0.8, py: 0.35, ps: 0.8, brN: 1, brF: 1, open: 0.9, smile: 0.4 },
  orgullo: { ...down, lidN: 0.5, lidF: 0.5, open: 0.45, smile: 1, brN: 0.5, brF: 0.4 },
  fuerza: { lidN: 0.9, lidF: 0.9, lowN: 0.35, lowF: 0.35, open: 0.25, smile: 0.2, brN: -0.5, brF: -0.5, brNt: 0.6, brFt: 0.6 },
  travieso: { lidN: 0.3, lidF: 0.3, lowN: 0.15, lowF: 0.15, px: 0.7, py: 0.1, open: 0.2, smile: 1, brN: 0.6, brF: 0.2 },
};
/**
 * Per card: the look, and what its drawing needs. `flip` he faces right · `dip` how far under the
 * collar the old curls go · `nose` how far the old head reaches on the side of the nose, in faces ·
 * `face` where the old face is, when it was drawn in two pieces.
 */
const CARDS = {
  aderezar: { look: 'fino', dip: 74 }, amasar: { look: 'feliz' }, anadir: { look: 'orgullo', dip: 80 },
  cascar: { look: 'atento' }, cocer: { look: 'feliz' }, desmenuzar: { look: 'atento' }, desmoldar: { look: 'susto' },
  destapar: { look: 'feliz' }, escurrir: { look: 'atento' }, espolvorear: { look: 'fino', nose: 0.45 },
  exprimir: { look: 'fuerza' }, flambear: { look: 'susto', dip: 74 }, glasear: { look: 'atento' },
  guisar: { look: 'orgullo' }, hornear: { look: 'orgullo', flip: true, dip: 60, nose: 0.4 },
  licuar: { look: 'travieso', dip: 70 }, machacar: { look: 'fuerza' }, marinar: { look: 'atento', dip: 74 },
  mezclar: { look: 'feliz' }, pelar: { look: 'atento' }, rallar: { look: 'fuerza' }, rebanar: { look: 'atento' },
  rebozar: { look: 'travieso' }, rellenar: { look: 'fino' },
  revolver: { look: 'feliz', face: { x: 504, y: 105, w: 218, h: 226 } }, saltear: { look: 'orgullo' },
  sellar: { look: 'orgullo' }, sofreir: { look: 'feliz' }, tamizar: { look: 'atento' },
  trocear: { look: 'atento', dip: 6 }, untar: { look: 'travieso', flip: true },
  verter: { look: 'atento', dip: 74, face: { x: 472, y: 110, w: 214, h: 216 } },
};

const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const TONES = [
  ['#FEA790', INK.skin], ['#FDB092', INK.skin], ['#FCB598', INK.skin], ['#FEE3C1', INK.cream], ['#FCDEBD', INK.cream],
  ['#5F5739', '#525a3a'], ['#6D2C45', INK.hair], ['#692A45', INK.hair], ['#642543', INK.hair],
].map(([from, to]) => [rgb(from), to]);
const tone = (c) => TONES.find(([a]) => Math.hypot(...rgb(c).map((v, i) => v - a[i])) < 11)?.[1] ?? c;
const BLOB = /^#E6C[12]EE$/i;

const FRONT = ['head', 'beard', 'mouth', 'eyes', 'nose', 'brows', 'stache', 'hair'];
function head(look) {
  const all = figure({ ...ACTS.approve, lean: 0, hip: 0, sh: 0, hr: -3, ...look }).shapes;
  const neck = all.findIndex((s) => s.part === 'neck');
  return [
    ...all.filter((s, i) => s.part === 'hair' && i < neck),
    ...all.filter((s) => s.part === 'neck' || s.part === 'collar'),
    ...all.filter((s, i) => i > neck && FRONT.includes(s.part)),
  ];
}

const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
const page = await browser.newPage();
/** The box of every shape of a drawing, in the order of the file. */
const measure = async (svg) => {
  await page.setContent(svg);
  return page.evaluate(() => {
    const root = document.querySelector('svg');
    const { width: w, height: h } = root.viewBox.baseVal;
    return { w, h, shapes: [...root.querySelectorAll('path,rect,ellipse,circle')].map((e) => {
      const b = e.getBBox();
      return { fill: e.getAttribute('fill') ?? '', x: b.x, y: b.y, w: b.width, h: b.height };
    }) };
  });
};
await page.setContent(`<svg id="q" viewBox="0 0 1500 1900">${markup(head({}).filter((s) => s.part !== 'neck' && s.part !== 'collar'), 'q')}</svg>`);
const mine = await page.evaluate(() => { const b = document.querySelector('#q').getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });

const digests = JSON.parse(fs.readFileSync(DIGESTS, 'utf8'));
for (const [name, card] of Object.entries(CARDS)) {
  const src = fs.readFileSync(at(`${IN}${name}.svg`), 'utf8');
  const { w, h, shapes } = await measure(src);
  const face = card.face ?? shapes
    .filter((q) => /^#F[CDE][AB]/i.test(q.fill) && q.x > w * 0.18 && q.y < h * 0.27 && q.h > 175 && q.h < 300 && q.w > 170 && q.w < 290)
    .sort((a, b) => a.y - b.y)[0];
  const hair = shapes.filter((q) => q.fill.startsWith('#6') && q.x <= face.x && q.y < face.y).sort((a, b) => a.y - b.y)[0];
  const chin = face.y + face.h;
  const cx = face.x + face.w / 2;
  const dir = card.flip ? -1 : 1;
  const k = ((chin + 22 - hair.y) / mine.h) * 1.13;
  const place = `translate(${(cx - dir * (mine.x + mine.w * 0.47) * k).toFixed(1)} ${(chin + 74 - (mine.y + mine.h) * k).toFixed(1)}) scale(${(dir * k).toFixed(4)} ${k.toFixed(4)})`;

  // where the old head was: from the crown to the collar, on both sides
  const nose = card.nose ?? 0.8;
  const dip = card.dip ?? 34;
  const zone = [[-nose, -80 - chin], [1.4, -80 - chin], [1.4, -34], [1, dip - 26], [0.62, dip], [0, 34], [-0.35, 8], [-nose, -70]]
    .map(([x, y]) => [Math.round(cx + dir * x * face.w), Math.round(chin + y)]);
  const left = Math.min(...zone.map((q) => q[0]));
  const right = Math.max(...zone.map((q) => q[0]));
  // in some cards hair, shoulders and table are one single dark shape: that one is cut, not taken out
  const fused = hair.h > face.h * 2.25 || hair.w > face.w * 2.3;

  let i = 0;
  const ground = [];
  const body = src.replace(/<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<(path|rect|ellipse|circle)\b[^>]*\/>/g, (m) => {
    const q = shapes[i++];
    const blob = BLOB.test(q.fill);
    if (q === hair && !fused) return '';
    if (/^#(D6B9D4|E0BBEA)$/i.test(q.fill) && Math.min(q.w, q.h) < 24) return ''; // slivers of the old trace
    if (blob && q.x < 60 && q.y < 200) return (ground.push(m), '');
    if (q.x >= left - 6 && q.x + q.w <= right + 6 && q.y + q.h <= chin + 60) return '';
    const out = m.replace(/fill="(#[0-9A-Fa-f]{6})"/g, (_, c) => `fill="${tone(c)}"`);
    if (blob) return name === 'trocear' ? out : out.replace(/ ?\/>$/, ` stroke="${q.fill}" stroke-width="5"/>`);
    return q.x < right && q.x + q.w > left && q.y < chin + 79 ? out.replace(/^<(\w+)/, '<$1 clip-path="url(#old)"') : out;
  });
  if (h < 800) { // the wide cards had their ground cut around the old hair
    const e = shapes.filter((q) => BLOB.test(q.fill) && q.h > 200);
    const x0 = Math.min(...e.map((q) => q.x)), x1 = Math.max(w - 26, ...e.map((q) => q.x + q.w));
    const y0 = Math.min(...e.map((q) => q.y)), y1 = Math.max(...e.map((q) => q.y + q.h));
    const m = (x0 + x1) / 2, r = (x1 - x0) * 0.3;
    ground.unshift(`<path d="M${x0} ${y1}C${x0} ${y0 + 90} ${m - r} ${y0} ${m} ${y0}C${m + r} ${y0} ${x1} ${y0 + 90} ${x1} ${y1}Z" fill="#E6C1EE"/>`);
  }
  let ids = 0;
  const known = new Map();
  const drawn = (`<clipPath id="old"><path clip-rule="evenodd" d="M-50 ${-90}H${w + 50}V${h + 50}H-50ZM${zone.map((q) => q.join(' ')).join('L')}Z"/></clipPath>`
    + `${ground.join('')}${body}<g id="ramiro" transform="${place}">${markup(head(LOOK[card.look]), 'r')}</g>`)
    .replace(/ (d|x|y|width|height)="[^"]*"/g, (d) => d.replace(/-?\d+\.\d{2,}/g, (v) => String(+(+v).toFixed(1))))
    .replace(/<clipPath id="([^"]+)"/g, (_, id) => (known.set(id, `c${++ids}`), `<clipPath id="c${ids}"`))
    .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${known.get(id) ?? id})`);
  const file = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h + 40}" viewBox="0 -40 ${w} ${h + 40}" fill="none">${drawn}</svg>\n`;
  fs.writeFileSync(at(`${OUT}${name}.svg`), file);
  const lemma = /id="Illustration \/ Cocina \/ ([^"]+)"/.exec(src)[1];
  digests[lemma].sha256 = createHash('sha256').update(file).digest('hex');
}
fs.writeFileSync(DIGESTS, `${JSON.stringify(digests, null, 2)}\n`);
await browser.close();
console.log(`${Object.keys(CARDS).length} cards`);
