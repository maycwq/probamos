// Draws the brand: node scripts/brand/build.mjs [masters|kit]
// masters: what the app uses, in public/art (and the measures of them in src/art). kit: docs/identity/svg.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import './kit.mjs';
import { figure, FRAME, markup } from '../../src/art/ramiro/draw/figure.ts';
import { ACTS, PORTRAITS, SCENES } from '../../src/art/ramiro/draw/performances.ts';

const ROOT = new URL('../../', import.meta.url).pathname;
const only = process.argv[2];
const { N } = PZ;

/** A drawing as a file: quoted attributes, one decimal, ids of its own. */
function file(to, box, body, size = [box[2], box[3]]) {
  let n = 0;
  const ids = new Map();
  const clean = body
    .replace(/ ([a-z-]+)=([^"\s>/]+)(?=[\s>/])/g, ' $1="$2"')
    .replace(/ d="[^"]*"/g, (d) => d.replace(/-?\d+\.\d{2,}/g, (v) => String(+(+v).toFixed(1))))
    .replace(/<clipPath id="([^"]+)"/g, (m, id) => (ids.set(id, `c${++n}`), `<clipPath id="c${n}"`))
    .replace(/url\(#([^)]+)\)/g, (m, id) => `url(#${ids.get(id) ?? id})`);
  const at = path.join(ROOT, to);
  fs.mkdirSync(path.dirname(at), { recursive: true });
  fs.writeFileSync(at, `<svg xmlns="http://www.w3.org/2000/svg" width="${size[0]}" height="${size[1]}" viewBox="${box.join(' ')}" fill="none">${clean}</svg>\n`);
}
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f¿?]/g, '').trim().replace(/\s+/g, '-').toLowerCase();

const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
const page = await browser.newPage({ viewport: { width: 1600, height: 1280 } });
/** The painted box of a drawing (at a quarter of a unit), and its lowest painted row in each twentieth of the width. */
async function measure(body, w, h, k = 2) {
  return page.evaluate(async ([body, w, h, k]) => {
    const img = new Image();
    img.src = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}">${body}</svg>`], { type: 'image/svg+xml' }));
    await img.decode();
    const c = new OffscreenCanvas(w * k, h * k).getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 0, 0);
    const px = c.getImageData(0, 0, w * k, h * k).data;
    const on = (x, y) => px[(y * w * k + x) * 4 + 3] > 40;
    const low = [];
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let x = 0; x < w * k; x++) {
      low[x] = -1;
      for (let y = 0; y < h * k; y++) if (on(x, y)) { low[x] = y; x0 = Math.min(x0, x); x1 = x; y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
    const bottom = Array.from({ length: 20 }, (_, i) => {
      let m = y0;
      for (let x = Math.floor(x0 + ((x1 - x0 + 1) * i) / 20); x < x0 + ((x1 - x0 + 1) * (i + 1)) / 20; x++) m = Math.max(m, low[x] ?? 0);
      return Math.round(((m + 1 - y0) / (y1 + 1 - y0)) * 100) / 100;
    });
    return { x: Math.floor(x0 / k), y: Math.floor(y0 / k), x1: Math.ceil((x1 + 1) / k), y1: Math.ceil((y1 + 1) / k), bottom };
  }, [body.replace(/ ([a-z-]+)=([^"\s>/]+)(?=[\s>/])/g, ' $1="$2"'), w, h, k]);
}
/** Rewrites the measures an app source holds about a master. */
function note(source, edits) {
  const at = path.join(ROOT, source);
  let s = fs.readFileSync(at, 'utf8');
  for (const [find, put] of edits) {
    if (!find.test(s)) throw Error(`${source}: ${find}`);
    s = s.replace(find, put);
  }
  fs.writeFileSync(at, s);
}

const SIGNED = [-6, -4, 1432, 364];

async function masters() {
  // the alfajor in Ramiro's hand is the maicena master, with only the coconut that reads at that size
  alfajor();

  for (const [tone, c] of [['ink', N.ink], ['cream', N.cream]]) file(`public/art/brand/wordmark-${tone}.svg`, SIGNED, WORD.svg(c));
  file('public/art/brand/favicon-guava.svg', [0, 0, 512, 512], PZ.icono());
  file('public/art/brand/avatar-ramiro.svg', [0, 0, 512, 512], PZ.iconoRamiro());
  await page.setViewportSize({ width: 180, height: 180 });
  // (the system rounds the corners of a home screen icon itself)
  await page.setContent(`<style>body{margin:0}</style><svg width="180" height="180" viewBox="0 0 512 512" style="display:block">${PZ.icono().replace(/ rx="?\d+"?/, '')}</svg>`);
  await page.screenshot({ path: path.join(ROOT, 'public/art/brand/apple-touch-icon.png') });

  file('public/art/scene/casa.svg', [0, 0, 1920, 1080], SCENES_.casa());

  const shapes = [];
  const sizes = [];
  for (const [name, draw] of Object.entries(SWEETS)) {
    const id = slug(name);
    const body = draw();
    const m = await measure(body, 800, 700);
    const [w, h] = [m.x1 - m.x, m.y1 - m.y];
    file(`public/art/sweets/${id}.svg`, [m.x, m.y, w, h], body);
    const key = id.includes('-') ? `'${id}'` : id;
    shapes.push([new RegExp(`${key}: \\{ aspect: [^}]*\\}`), `${key}: { aspect: ${Math.round((w / h) * 1000) / 1000}, bottom: [${m.bottom.join(', ')}] }`]);
    sizes.push([new RegExp(`(id: '${id}'.*?) width: \\d+, height: \\d+`), `$1 width: ${w}, height: ${h}`]);
  }
  note('src/art/sweetShape.ts', shapes);
  note('src/shared/sweets.ts', sizes);

  const boxes = [];
  const files = Object.fromEntries([...fs.readFileSync(path.join(ROOT, 'src/art/Ramiro.tsx'), 'utf8').matchAll(/(\w+): \{ file: '([^']+)'/g)].map((m) => [m[1], m[2]]));
  for (const [act, pose] of Object.entries(ACTS)) {
    const body = markup(figure(pose).shapes, 'r');
    const OFF = 400;
    const m = await measure(`<g transform="translate(${OFF} 100)">${body}</g>`, 2400, 2000, 1);
    const x = m.x - OFF - 4;
    const w = m.x1 - m.x + 8;
    if (m.y - 100 < FRAME.y || m.y1 - 100 > FRAME.y + FRAME.h) throw Error(`${act} leaves the frame: ${m.y - 100}..${m.y1 - 100}`);
    file(`public/art/ramiro/${files[act]}.svg`, [x, FRAME.y, w, FRAME.h], body);
    boxes.push([new RegExp(`(${act}: \\{ file: '[^']+'), w: \\d+, h: \\d+`), `$1, w: ${w}, h: ${FRAME.h}`]);
  }
  note('src/art/Ramiro.tsx', boxes);
}

function alfajor() {
  const L = [...SWEETS.maicena().matchAll(/<path d="([^"]+)" fill="([^"]+)"/g)].map((m) => [m[1], m[2]]);
  const k = 0.29;
  const a = (-4 * Math.PI) / 180;
  const put = (x, y) => [((x - 400) * Math.cos(a) - (y - 320) * Math.sin(a)) * k, ((x - 400) * Math.sin(a) + (y - 320) * Math.cos(a) - 206) * k];
  const to = (d) => d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, x, y) => put(+x, +y).map((v) => Math.round(v * 10) / 10).join(' '));
  let n = 0;
  const keep = L.filter(([d, c]) => !(d.length < 700 && (c === '#fffaf2' || c === '#f3d5b4')) || n++ % 5 === 0);
  fs.writeFileSync(path.join(ROOT, 'src/art/ramiro/draw/alfajor.ts'), `// Written by scripts/brand/build.mjs: the maicena master at the size of his palm. It rests on y = 0.
export const ALFAJOR: readonly { d: string; fill: string }[] = [
${keep.map(([d, c]) => `  { d: '${to(d)}', fill: '${c}' },`).join('\n')}
];
`);
}

function kit() {
  const K_ = (name, box, body) => file(`docs/identity/svg/${name}.svg`, box, body);
  const G = WORD.glyphs();
  const at = (i, x, y, k, c) => `<path transform="translate(${x} ${y}) scale(${k})" d="${G[i][1]}" fill="${c}" fill-rule="evenodd"/>`;
  fs.rmSync(path.join(ROOT, 'docs/identity/svg'), { recursive: true, force: true });
  for (const [n, c] of [['tinta', N.ink], ['creme', N.cream], ['preto', '#000000'], ['branco', '#ffffff']]) K_(`assinatura/principal-${n}`, SIGNED, WORD.svg(c));
  K_('assinatura/abertura', [0, 0, 1500, 640], at(0, 0, -10, 1.75, N.rose) + at(9, 1500 - 2485, 30, 1.75, N.rose) + [1, 2, 3, 4, 5, 6, 7, 8].map((i) => at(i, 205, 170, 0.81, N.ink)).join(''));
  K_('assinatura/escada', [0, 0, 1104, 645], [0, 1, 2, 3].map((i) => at(i, 0, 0, 1, N.ink)).join('') + [4, 5, 6, 7, 8, 9].map((i) => at(i, -318, 290, 1, N.ink)).join(''));
  K_('assinatura/simbolo', [0, 0, 368, 330], at(0, 0, 0, 1, N.ink) + at(9, -1052, 0, 1, N.ink));
  K_('assinatura/icone-app', [0, 0, 512, 512], PZ.icono());
  K_('assinatura/avatar-ramiro', [0, 0, 512, 512], PZ.iconoRamiro());
  K_('assinatura/selo', [0, 0, 400, 400], PZ.sello());
  for (const [k, pose] of Object.entries({ ...SCENES, ...PORTRAITS })) K_(`ramiro/${slug(k.replace(/[A-Z]/g, (c) => `-${c}`))}`, [-110, -90, 1880, 1960], ramiro(pose));
  for (const k in BANDS) K_(`capas/${slug(k)}`, [0, 0, 700, 1000], PZ.capas(k));
  for (const [k, v] of Object.entries(PZ.icons())) K_(`icones/${slug(k)}`, [0, 0, 96, 96], v.replaceAll('currentColor', N.ink));
  const cap = (n, t, c, y, c2 = c, ly = 42) => PZ.capas(n) + txt(n, 40, y, n.length > 9 ? 86 : 128, c) + txt(t, 44, 944, 30, c2, 'Bold') + PZ.word(504, ly, 156, c2);
  const poster = { 'cartaz-a-que-no': PZ.principal(), 'cartaz-secreto': PZ.relleno(), 'cartaz-ojo': PZ.ojo(), 'cartaz-que-lleva': PZ.lleva(), 'placa-entrada': PZ.entrada(), 'placa-ya-vuelvo': PZ.vuelvo(),
    'sabor-maicena': cap('maicena', 'lleva coco. lo demás es cuento.', N.cream, 470, N.ink),
    'sabor-king-kong': cap('king kong', 'tres alturas y una opinión sobre todo.', N.ink, 150, N.ink, 862),
    'sabor-principe': cap('príncipe', 'no es un postre: es un peinado.', N.plum, 240),
    'sabor-clasico-negro': cap('clásico negro', 'elegante. dice que viene de noche.', N.cream, 540) };
  for (const k in poster) K_(`pecas/${k}`, [0, 0, 700, 1000], poster[k]);
  K_('pecas/vitrina', [0, 0, 1600, 900], PZ.vitrina());
  K_('padroes/signos', [0, 0, 900, 900], PZ.patron(900, 900));
  K_('padroes/doze-capas', [0, 0, 1200, 1000], PZ.capa12(1200, 1000));
}

if (only !== 'kit') await masters();
if (only !== 'masters') kit();
await browser.close();
