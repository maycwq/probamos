// The kitchen of the cards: thirty-two actions, one drawing hand. Ramiro is the figure of the game
// (src/art/ramiro/draw), so here he only gets a pose and something to hold; tools and food are drawn
// like the sweets: flat shapes, light from the upper left, one shade, no outline.
//
// Everything is in his own canvas. The counter starts at y = 1170 and things stand on it around 1230.
// A scene only says what each hand touches and which way it points: `elbow` finds the arm, and a wrist or
// a grip that no body could make stops the build.
import { brush, parse, shape } from '../../src/art/ramiro/draw/curve.ts';
import { figure, markup } from '../../src/art/ramiro/draw/figure.ts';
import { HANDS } from '../../src/art/ramiro/draw/hands.ts';

export const VIEW = { x: 190, y: 84, w: 1296, h: 1220 };
const C = {
  ink: '#351e30', white: '#fffaf2', cream: '#ffe8cb', lilac: '#dec2f6', butter: '#f8d88f', moss: '#d9e7b9', plum: '#662e51',
  gold: '#f6b22d', amber: '#ee8f2c', leaf: '#8fb04a', leaf2: '#64853a', tomato: '#f05a41', tomato2: '#b9372c',
};
/** light, shade, shine */
const M = {
  wood: ['#d99a5b', '#b0713a', '#f3c794'], steel: ['#e4dbe6', '#b7a4b9', '#fffaf2'], iron: ['#5a3350', '#351e30', '#8d5a7c'],
  red: ['#c23a5c', '#8c1f42', '#ee7f95'], clay: ['#fff5e7', '#e2c4b4', '#ffffff'], plum: ['#8a4a72', '#5c2a4b', '#c087ab'], blue: ['#a9b8ea', '#7986c4', '#e6ebff'],
  biscuit: ['#fcd68c', '#e39d49', '#fff0c4'], choc: ['#6b3230', '#451c1f', '#b06a62'], dough: ['#ffe9c4', '#eec28d', '#fff8e8'], potato: ['#eebb62', '#c98a36', '#ffe0a0'],
  meat: ['#b9573f', '#843429', '#e58d6d'], pink: ['#f77489', '#d64f6d', '#ffc0ca'], orange: ['#fba02f', '#dd7a1b', '#ffd58a'], garlic: ['#fff5e7', '#e6cdd0', '#ffffff'],
};

let n = 0;
const f = (v) => Math.round(v * 10) / 10;
const D = (d) => (/^M/.test(d) ? d : shape(parse(d)));
const P = (d, c, x = '') => `<path d="${D(d)}" fill="${c}"${x && ` ${x}`}/>`;
const B = (d, w, c) => `<path d="${brush(parse(d), w)}" fill="${c}"/>`;
const E = (x, y, rx, ry, c, r = 0) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}"${r ? ` transform="rotate(${r} ${f(x)} ${f(y)})"` : ''}/>`;
const G = (x, y, r, k, s) => `<g transform="translate(${f(x)} ${f(y)})${r ? ` rotate(${f(r)})` : ''}${k !== 1 ? ` scale(${k})` : ''}">${s}</g>`;
const clip = (d, s) => `<clipPath id="k${++n}"><path d="${D(d)}"/></clipPath><g clip-path="url(#k${n})">${s}</g>`;
/** A body with its shade on the side away from the light; `on` is painted on it. */
const solid = (d, m, on = '', dx = -26, dy = -7) => P(d, m[1]) + clip(d, `<path d="${D(d)}" fill="${m[0]}" transform="translate(${dx} ${dy})"/>${on}`);
/** the same dice everywhere, so a drawing is the same every time it is built */
const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const marks = (x, y, r, k = 1) => G(x, y, r, k, [[-34, 0], [0, 1], [34, 0]].map(([a, l]) => G(0, 0, a, 1, B(`0,-76 0,${-112 - l * 14}`, [15, 9], C.ink))).join(''));
const steam = (x, y, k = 1, c = C.white, o = 0.92) => `<g opacity="${o}">${G(x, y, 0, k, B('0,0 -34,-50 12,-104 -22,-164 8,-214', [4, 30, 36, 26, 3], c))}</g>`;
const drop = (x, y, k, c, r = 0) => G(x, y, r, k, P('0,-30c 14,-6 17,10 0,24 -17,10 -14,-6', c));

// vessels: `back` goes behind what is inside, `front` over it
const rim = (x, y, a, b, t) => `M${f(x - a)} ${f(y)}A${a} ${b} 0 0 0 ${f(x + a)} ${f(y)}L${f(x + a - t)} ${f(y)}A${a - t} ${f(b - t * 0.55)} 0 0 1 ${f(x - a + t)} ${f(y)}Z`;
const mouth = (x, y, a, b, t, lip, inside) => E(x, y, a, b, lip) + E(x, y, a - t, b - t * 0.55, inside);
function bowl(x, y, a, h, m, o = {}) {
  const b = o.b ?? a * 0.2, t = o.t ?? 15, foot = o.foot ?? 0.4;
  const d = `M${f(x - a)} ${y}A${a} ${f(b)} 0 0 0 ${f(x + a)} ${y}C${f(x + a * 0.98)} ${f(y + h * 0.62)} ${f(x + a * 0.66)} ${f(y + h * 0.95)} ${f(x + a * foot)} ${f(y + h)}Q${x} ${f(y + h + 12)} ${f(x - a * foot)} ${f(y + h)}C${f(x - a * 0.66)} ${f(y + h * 0.95)} ${f(x - a * 0.98)} ${f(y + h * 0.62)} ${f(x - a)} ${y}Z`;
  return { back: mouth(x, y, a, b, t, m[2], o.inside ?? m[1]), front: solid(d, m, (o.on ?? '') + B(`${x - a * 0.86},${y + b * 0.9 + h * 0.12} ${x - a * 0.74},${y + h * 0.55} ${x - a * 0.52},${y + h * 0.82}`, [3, 15, 3], m[2])) + P(rim(x, y, a, b, t), o.lip ?? m[2]) };
}
function pot(x, y, a, h, m, o = {}) {
  const b = o.b ?? a * 0.19, t = o.t ?? 15;
  const d = `M${f(x - a)} ${y}A${a} ${f(b)} 0 0 0 ${f(x + a)} ${y}V${f(y + h - 26)}Q${f(x + a)} ${f(y + h)} ${f(x + a - 40)} ${f(y + h + 5)}Q${x} ${f(y + h + b * 0.8)} ${f(x - a + 40)} ${f(y + h + 5)}Q${f(x - a)} ${f(y + h)} ${f(x - a)} ${f(y + h - 26)}Z`;
  const ear = (s) => G(x + s * (a - 4), y + h * 0.36, 0, 1, `<g transform="scale(${s} 1)">${P('0,-26 44,-32 66,-16 66,10 44,26 0,22 0,2c 34,2 40,-4 34,-12 0,-8', m[1])}</g>`);
  return { back: (o.ears === false ? '' : ear(-1) + ear(1)) + mouth(x, y, a, b, t, m[2], o.inside ?? m[1]), front: solid(d, m, (o.on ?? '') + B(`${x - a + 34},${y + b + 22} ${x - a + 38},${y + h * 0.75}`, [16, 10], m[2]), -34, 0) + P(rim(x, y, a, b, t), m[2]) };
}
/** A frying pan; the handle leaves towards `to`. */
function pan(x, y, a, h, to, m = M.iron, o = {}) {
  const b = o.b ?? a * 0.2;
  const s = Math.sign(to[0] - x);
  const d = `M${f(x - a)} ${y}A${a} ${f(b)} 0 0 0 ${f(x + a)} ${y}C${f(x + a * 0.96)} ${f(y + h * 0.8)} ${f(x + a * 0.8)} ${f(y + h)} ${f(x + a * 0.62)} ${f(y + h + 4)}Q${x} ${f(y + h + b * 0.75)} ${f(x - a * 0.62)} ${f(y + h + 4)}C${f(x - a * 0.8)} ${f(y + h)} ${f(x - a * 0.96)} ${f(y + h * 0.8)} ${f(x - a)} ${y}Z`;
  const r = [x + s * a * 0.95, y + 16];
  return { back: B(`${r[0]},${r[1]} ${(r[0] + to[0]) / 2},${(r[1] + to[1]) / 2 + 4} ${to[0]},${to[1]}`, [40, 32, 40], m[1]) + B(`${r[0]},${r[1] - 7} ${(r[0] + to[0]) / 2},${(r[1] + to[1]) / 2 - 4} ${to[0] - s * 14},${to[1] - 8}`, [6, 9, 5], m[2]) + mouth(x, y, a, b, 13, m[2], o.inside ?? m[1]), front: solid(d, m, '', -30, 0) + P(rim(x, y, a, b, 13), m[2]) };
}
const plate = (x, y, a, c = M.clay) => E(x, y + 9, a, a * 0.17, c[1]) + E(x, y, a, a * 0.17, c[0]) + E(x, y + 2, a * 0.76, a * 0.115, '#f1dccb');
const board = (x, y, a, h = 24) => solid(`${x - a},${y - 24}r16 ${x + a},${y - 24}r16 ${x + a + 26},${y + 22}r14 ${x - a - 26},${y + 22}r14`, ['#e8b177', '#e8b177']) + P(`${x - a - 26},${y + 16}r10 ${x + a + 26},${y + 16}r10 ${x + a + 22},${y + 16 + h}r12 ${x - a - 22},${y + 16 + h}r12`, '#a9693a');
const flames = (x, y, a, c = 6) => P(`${x - a - 40},${y + 6}r8 ${x + a + 40},${y + 6}r8 ${x + a + 22},${y + 40}r12 ${x - a - 22},${y + 40}r12`, C.ink)
  + Array.from({ length: c }, (_, i) => { const u = x - a + (2 * a * (i + 0.5)) / c; return G(u, y + 12, (i / (c - 1) - 0.5) * 14, 1, P('0,-52c 24,-22 26,0 0,8 -26,0 -20,-20', C.amber) + P('0,-28c 12,-10 12,2 0,6 -12,2 -11,-10', C.butter)); }).join('');

/** A jug poured to the right: the hand on its handle, `r` how far it tips. */
const jug = (x, y, r, m, liquid) => G(x, y, r, 1, `<path d="M56 -76C-22 -92 -30 72 50 70" fill="none" stroke="${m[1]}" stroke-width="26"/>` + E(140, -112, 96, 26, m[2]) + P('60,-104 140,-128 226,-120 262,-136c 236,-96 140,-92 70,-96', liquid) + solid('44,-114c 60,-86 140,-84 220,-96 272,-142c 254,-70 250,20 226,104 140,124 58,104 38,20', m, B('74,-60 66,10 82,74', [4, 16, 4], m[2]), -24, 0));

// tools: the hand is at 0,0 and the business end hangs down (+y)
const T = {
  spoon: (l = 250, m = M.wood) => B(`0,-86 0,0 0,${l}`, [24, 26, 22], m[0]) + solid(`-6,${l - 30} -42,${l + 24} -40,${l + 78} 0,${l + 106} 40,${l + 78} 42,${l + 24} 6,${l - 30}`, m, '', -12, -4),
  whisk: (l = 210) => B(`0,-90 0,0 0,${l - 70}`, [30, 32, 24], C.plum) + [-62, -32, 0, 32, 62].map((x) => `<path d="M${x * 0.12} ${l - 78}C${x * 1.5} ${l + 10} ${x * 1.5} ${l + 130} 0 ${l + 140}" fill="none" stroke="${x > 0 ? M.steel[1] : M.steel[0]}" stroke-width="9"/>`).join(''),
  knife: (l = 330) => B('0,-66 0,20 0,76', [38, 36, 34], C.plum) + E(0, -30, 5, 5, M.steel[0]) + E(0, 30, 5, 5, M.steel[0]) + solid(`-20,70c 26,70c 30,${l * 0.7} -22,${l + 70}c`, M.steel, '', -12, 0),
  fork: (l = 200) => B(`0,-80 0,0 0,${l - 40}`, [20, 22, 18], M.steel[0]) + P(`-34,${l + 24} -30,${l - 24} 0,${l - 50} 30,${l - 24} 34,${l + 24}c 34,${l + 100}r7 18,${l + 100}r7 16,${l + 30}r8 8,${l + 30}r8 8,${l + 104}r7 -8,${l + 104}r7 -8,${l + 30}r8 -16,${l + 30}r8 -18,${l + 100}r7 -34,${l + 100}r7`, M.steel[0]) + B(`26,${l - 14} 28,${l + 90}`, [7, 7], M.steel[1]),
};

// ------------------------------------------------------------------ him

const down = { lidN: 0.42, lidF: 0.42, px: -0.55, py: 0.75 };
const LOOK = {
  feliz: { lidN: 1, lidF: 1, lowN: 0.6, lowF: 0.6, brN: 0.7, brF: 0.7, open: 0.72, smile: 1, stN: 0.7, stF: 0.7 },
  atento: { ...down, smile: 0.3, mw: 0.8, brN: -0.1, brF: 0.1, brNt: 0.25, stN: 0.1 },
  fino: { ...down, lidF: 1, lidN: 0.35, open: 0.1, smile: 0.7, mw: 0.75, brN: 0.7, brF: 0, stN: 0.8, stF: 0.6 },
  susto: { lidN: 0, lidF: 0, px: -0.8, py: 0.35, ps: 0.8, brN: 1, brF: 1, open: 0.85, smile: 0.4, mw: 0.85, stN: 0.9, stF: 0.9 },
  orgullo: { ...down, lidN: 0.5, lidF: 0.5, open: 0.4, smile: 1, brN: 0.5, brF: 0.4, stN: 0.6, stF: 0.5 },
  fuerza: { lidN: 0.92, lidF: 0.92, lowN: 0.35, lowF: 0.35, open: 0.22, smile: -0.2, brN: -0.5, brF: -0.5, brNt: 0.7, brFt: 0.7, stN: -0.3, stF: -0.3 },
  travieso: { lidN: 0.3, lidF: 0.3, lowN: 0.15, lowF: 0.15, px: 0.7, py: 0.1, open: 0.2, smile: 1, brN: 0.6, brF: 0.2, stN: 0.7, stF: 0.4 },
  calma: { ...down, lidN: 0.5, lidF: 0.5, open: 0.12, smile: 1, mw: 0.85, brN: 0.35, brF: 0.35, brNt: -0.2, stN: 0.5, stF: 0.5 },
  sabor: { lidN: 1, lidF: 1, brN: 0.55, brF: 0.55, brNt: -0.3, brFt: -0.3, smile: 0.9, mw: 0.6, stN: 0.7, stF: 0.7 },
};
/** The point of each hand that touches things, in its own units. */
const TOUCH = { palma: [-4, -160], puno: [0, -150], sable: [12, -120], pinza: [2, -222], dedo: [-38, -250], abierta: [0, -200] };
/** How each head hangs: towards the work, or back to enjoy it. */
const TILT = { aderezar: -6, amasar: -7, anadir: 4, cascar: -9, cocer: 9, desmenuzar: -8, desmoldar: 6, escurrir: -4, espolvorear: -7, exprimir: -9, flambear: 11, glasear: -3, guisar: 10, hornear: 6, licuar: 8, machacar: -10, marinar: -6, mezclar: 5, pelar: -9, rallar: -6, rebanar: 3, rebozar: 5, rellenar: -9, revolver: 8, saltear: 9, sellar: 4, tamizar: -6, trocear: -7, untar: -4, verter: -8 };
let now = '';
/** The table is drawn around x = 620 and he stands at x = 820: how far to his side it goes. */
let X = 200;
const REST = { far: [435, 935], near: [1217, 930] };
const dir = (way) => [Math.sin((way * Math.PI) / 180), -Math.cos((way * Math.PI) / 180)];
const wayOf = (x, y) => (Math.atan2(x, -y) * 180) / Math.PI;
const apart = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;
/** What a wrist can do, and how far a grip can lean on its tool, in degrees. */
const WRIST = 34, LEAN = 26;

/**
 * The elbow that lets a hand be where it is, pointing where it points: no bone longer than his, no wrist
 * bent past what a wrist can do, the elbow on its own side of the body. Bones that point at us look shorter.
 */
function elbow(side, s, wrist, way) {
  const out = side === 'far' ? -1 : 1;
  let best;
  for (let b = -WRIST; b <= WRIST; b += 2) for (let l = 76; l <= 236; l += 5) {
    const [dx, dy] = dir(way + b), e = [wrist[0] - dx * l, wrist[1] - dy * l];
    const up = Math.hypot(e[0] - s[0], e[1] - s[1]);
    if (up > 226 || up < 70 || (e[0] - s[0]) * out < 40) continue;
    const cost = Math.abs(b) * 1.6 + Math.abs(l - 190) * 0.25 + Math.hypot(e[0] - REST[side][0], e[1] - REST[side][1]) * 0.35 + Math.max(0, s[1] + 30 - e[1]) * 0.9;
    if (!best || cost < best.cost) best = { cost, e, b };
  }
  return best;
}

/** `far` and `near`: [hand, x, y, way]. The hand touches x, y with its fingers towards `way` (0 up, 90 right, 180 down). */
function him(look, far, near, body = {}) {
  const q = { hx: 0, hy: 0, hr: TILT[now] ?? 0, ...LOOK[look], ...body };
  let r = figure(q);
  const from = { far: r.far.from, near: r.near.from };
  const place = (side, k, [hand, x, y, way]) => {
    // they are drawn as his right hand: the left is its mirror
    const flip = side === 'far' ? 1 : -1;
    const c = Math.cos((way * Math.PI) / 180), s = Math.sin((way * Math.PI) / 180), z = 0.94, m = HANDS[hand].m;
    const tx = (TOUCH[hand][0] - (m[0] + m[1]) / 2) * z * flip, ty = TOUCH[hand][1] * z;
    const w = [x + X - (tx * c - ty * s), y - (tx * s + ty * c)];
    const arm = elbow(side, from[side], w, way);
    return arm && { cost: arm.cost, pose: { [`${k}h`]: hand, [`${k}w`]: w, [`${k}e`]: arm.e, [`${k}r`]: -arm.b, [`${k}z`]: flip }, at: [x, y], way, side, hand };
  };
  // the table goes where both arms work best
  let F, N, cost = Infinity, table;
  const miss = { far: 0, near: 0 };
  for (let x = 90; x <= 240; x += 5) {
    X = x;
    const a = place('far', 'f', far), b = place('near', 'n', near);
    if (!a) miss.far++;
    if (!b) miss.near++;
    const total = a && b && a.cost + b.cost + Math.abs(x - 180) * 0.3;
    if (a && b && total < cost) { cost = total; table = x; F = a; N = b; }
  }
  if (!F) throw new Error(`out of reach at ${miss.far} (far) and ${miss.near} (near) of 31 tables`);
  X = table;
  Object.assign(q, F.pose, N.pose);
  r = figure(q, { free: true });
  // the hair stays on the card: its outermost lock, wherever the head went
  const [mx, my, turn, k] = r.shapes.find((s) => s.part === 'hair').m.match(/-?[\d.]+/g).map(Number);
  const t = (turn * Math.PI) / 180, lock = (x, y) => [mx + k * ((x - 600) * Math.cos(t) - (y - 925) * Math.sin(t)), my + k * ((x - 600) * Math.sin(t) + (y - 925) * Math.cos(t))];
  q.hx -= Math.max(0, lock(1194 + (q.sway ?? 0) * 34, 300)[0] - 1464);
  q.hy += Math.max(0, 150 - lock(690, -22)[1]);
  r = figure(q, { free: true });
  const loose = new Set([...r.far.shapes, ...r.near.shapes]);
  const part = (list) => markup(list, `h${++n}_`).replace(/ id="[^"h][^"]*"/g, '');
  return { body: part(r.shapes.filter((s) => !loose.has(s) && s.part !== 'waist')), F: part(r.far.shapes), N: part(r.near.shapes), far: F, near: N, arms: r };
}
/** Puts a tool in a hand, its end on `to`. The hand says which way a tool can go; a grip that would break it is an error. */
function held(hand, tool, to) {
  const [x, y] = hand.at, way = wayOf(to[0] - x, to[1] - y);
  const natural = hand.hand === 'puno' ? hand.way + (hand.side === 'far' ? 90 : -90) : hand.way;
  const off = apart(way, natural);
  if (Math.abs(off) > LEAN) throw new Error(`${hand.side} grip off by ${Math.round(off)}`);
  return G(x, y, way - 180, 1, tool(Math.hypot(to[0] - x, to[1] - y)));
}

// ------------------------------------------------------------------ food

const leafy = (x, y, r, k, c = C.leaf) => G(x, y, r, k, P('0,0c -50,-20 -66,-64 -40,-84 -44,-120 -8,-126 6,-150 34,-126 62,-112 48,-80 70,-54 44,-18', c) + B('0,-6 4,-60 6,-112', [8, 6, 2], c === C.leaf ? '#b7cf77' : C.leaf));
const slice = (x, y, k, r = 0) => G(x, y, r, k, E(0, 0, 58, 50, C.tomato) + E(0, -2, 48, 40, '#ff8a6b') + [[-20, -8], [18, -12], [0, 16]].map(([a, b]) => E(a, b, 11, 13, '#ffd58a')).join(''));
const cube = (x, y, k, r = 0, m = M.potato) => G(x, y, r, k, P('-30,-14r5 4,-30r5 34,-16r5 2,2r5', m[2]) + P('-30,-14r5 2,2r4 2,40r5 -28,22r5', m[0]) + P('2,2r4 34,-16r5 32,22r5 2,40r5', m[1]));
const coin = (x, y, k, c = C.amber, d = '#c96a1b') => G(x, y, 0, k, E(0, 8, 34, 24, d) + E(0, 0, 34, 24, c) + E(0, 0, 14, 9, '#ffd58a'));
const spud = (x, y, k, t = 0) => G(x, y, t, k, solid('-104,6 -80,-52 -10,-68 66,-54 106,0 76,50 0,60 -76,50', M.potato, E(-30, -10, 8, 5, M.potato[1]) + E(20, 18, 8, 5, M.potato[1]) + E(36, -20, 6, 4, M.potato[1]) + B('-76,-14 -50,-42 -16,-50', [3, 12, 3], M.potato[2]), '', -16, 0));
const cake = (x, y, a, h, m, top) => solid(`M${x - a} ${y}A${a} ${a * 0.2} 0 0 0 ${x + a} ${y}V${y + h}A${a} ${a * 0.2} 0 0 1 ${x - a} ${y + h}Z`, m, '', -30, 0) + E(x, y, a, a * 0.2, top ?? m[2]);

// ------------------------------------------------------------------ the thirty-two

const S = {
  // Temperar una ensalada.
  aderezar() {
    const h = him('fino', ['pinza', 500, 860, 116], ['palma', 812, 1126, 248], { lean: -0.1 });
    const b = bowl(590, 1050, 290, 180, M.clay), r = dice(5);
    let salt = ''; for (let i = 0; i < 26; i++) { const t = r(); salt += E(490 + (r() - 0.5) * (30 + t * 190), 862 + t * 130, 4 + r() * 3, 4 + r() * 3, r() > 0.4 ? C.white : C.leaf2); }
    const inside = leafy(380, 1070, -46, 1.05, C.leaf2) + leafy(470, 1050, -20, 1.1) + leafy(800, 1070, 44, 1.05, C.leaf2) + leafy(700, 1050, 18, 1.12) + leafy(590, 1040, 2, 1.05, C.leaf2) + slice(480, 1036, 1, -10) + slice(676, 1030, 1.05, 12) + leafy(560, 1090, -10, 0.9) + slice(584, 1056, 0.92) + leafy(760, 1096, 30, 0.7) + leafy(410, 1100, -40, 0.7);
    return ['butter', h, b.back, inside, b.front, 'N', salt, 'F'];
  },
  // Trabajar la masa.
  amasar() {
    const h = him('feliz', ['palma', 490, 1130, 146], ['palma', 790, 1126, 214], { hy: 6, lean: -0.3 });
    const d = '330,1226 300,1180 350,1120 430,1096 520,1112 640,1080 760,1098 880,1096 980,1130 1010,1186 970,1228 650,1240';
    const flour = E(250, 1226, 60, 14, C.white) + E(1080, 1214, 70, 15, C.white) + E(330, 1256, 26, 7, C.white) + E(980, 1258, 34, 8, C.white) + E(1170, 1246, 20, 6, C.white);
    return ['butter', h, flour, solid(d, M.dough, B('600,1130 640,1118 690,1126', [3, 14, 3], M.dough[2])), 'F', 'N', P('392,1194 418,1158 474,1146 530,1146 578,1160 596,1190 500,1206', M.dough[0]) + P('716,1186 742,1152 796,1142 852,1150 892,1186 800,1202', M.dough[0]), marks(260, 1130, -60, 0.8), marks(1090, 1120, 60, 0.8)];
  },
  // Un ingrediente más a la olla.
  anadir() {
    const h = him('orgullo', ['palma', 446, 806, 74], ['palma', 816, 1100, 246], { lean: 0.05 });
    const p = pot(620, 1010, 250, 210, M.red, { inside: '#7a1f33' });
    const soup = clip(`M${620 - 236} 700H${620 + 236}V1010A236 40 0 0 1 384 1010Z`, E(620, 1022, 240, 42, C.tomato2) + E(560, 1012, 60, 10, '#dd6350'));
    const tilt = G(470, 770, 52, 1, mouth(0, 0, 150, 40, 12, M.blue[2], M.blue[1]) + cube(-60, -14, 1) + cube(4, -22, 1.05, 8) + cube(66, -8, 1, -8) + solid('M-150 0A150 40 0 0 0 150 0C140 90 80 130 40 134H-40C-80 130 -140 90 -150 0Z', M.blue, B('-120,40 -96,84 -56,112', [3, 13, 3], M.blue[2])) + P(rim(0, 0, 150, 40, 12), M.blue[2]));
    return ['butter', h, p.back, soup, cube(600, 1000, 1, 12), cube(690, 1006, 0.9, -14), p.front, G(30, 6, 0, 1, tilt), cube(596, 850, 1.05, 22), cube(566, 914, 1, -16), cube(640, 936, 1.05, 34), 'F', 'N'];
  },
  // Abrir un huevo.
  cascar() {
    const h = him('atento', ['pinza', 520, 918, 88], ['pinza', 694, 916, 272], { hy: -26, lean: 0.3 });
    const b = bowl(606, 1070, 250, 160, ['#ffffff', '#e8dcea', '#ffffff'], { inside: '#efe4f2' });
    const half = (x, y, r, s) => G(x, y, r, 1, `<g transform="scale(${s} 1)">${solid('0,-104 56,-74 78,0c 56,20c 38,-6c 16,22c -6,-4c -30,20c -52,-4c -78,4c -56,-74', ['#e2a273', '#b9734a'], B('-52,-20 -40,-52 -12,-70', [3, 11, 3], '#f7cda6'), -14, 0)}</g>`);
    const yolk = P('574,960c 586,1010 580,1050 566,1076 646,1076 632,1040 634,1000 640,960c 610,946', 'rgba(255,250,242,.85)') + E(606, 1010, 42, 48, C.gold) + E(592, 994, 10, 13, '#ffe39a');
    return ['butter', h, b.back, E(606, 1086, 170, 26, '#fffaf2') + E(560, 1082, 52, 18, C.gold), half(520, 930, -64, 1), half(694, 926, 64, -1), yolk, b.front, 'F', 'N'];
  },
  // Cocer en agua hirviendo.
  cocer() {
    const h = him('sabor', ['abierta', 236, 700, -8], ['palma', 868, 1056, 250], { lean: 0, hy: -20 });
    const p = pot(620, 976, 286, 200, M.blue, { inside: '#5f6db0' });
    const bub = (x, y, r) => E(x, y, r, r, '#dfe8ff') + E(x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.3, '#ffffff');
    const water = clip('M348 600H892V976A272 46 0 0 1 348 976Z', E(620, 984, 274, 48, '#c3d1f7') + coin(470, 972, 1) + coin(740, 990, 0.95) + P('560,996 600,926 640,906 676,928 690,986', C.leaf) + E(604, 932, 30, 24, C.leaf2) + E(650, 920, 32, 26, C.leaf2) + E(626, 904, 26, 22, C.leaf) + E(530, 1000, 40, 24, C.white) + bub(420, 978, 20) + bub(690, 976, 16) + bub(810, 974, 24) + bub(560, 966, 14) + bub(770, 956, 13));
    return ['lilac', h, flames(620, 1216, 190, 8), p.back, water, p.front, bub(392, 928, 13), bub(846, 922, 15), steam(500, 900, 0.9), steam(640, 860, 0.62), steam(792, 900, 0.8), 'F', 'N'];
  },
  // Deshacer con dos tenedores.
  desmenuzar() {
    const h = him('atento', ['puno', 452, 910, 88], ['puno', 788, 910, 272], { hy: 0 });
    const r = dice(11);
    let m = ''; for (let i = 0; i < 74; i++) { const a = r() * Math.PI, d = Math.sqrt(r()), x = 620 + Math.cos(a) * d * 230, y = 1192 - Math.sin(a) * d * 100, t = (r() - 0.5) * 1.6, l = 44 + r() * 34; m += B(`${f(x - Math.cos(t) * l)},${f(y - Math.sin(t) * l * 0.6)} ${f(x)},${f(y - 12)} ${f(x + Math.cos(t) * l)},${f(y + Math.sin(t) * l * 0.6)}`, [5, 19, 5], ['#e9a07a', '#d27f5c', '#f6bf9b', '#b9654a'][Math.floor(r() * 4)]); }
    return ['moss', h, plate(620, 1206, 330), m, held(h.far, (l) => T.fork(l - 100), [486, 1200]), held(h.near, (l) => T.fork(l - 100), [754, 1200]), clip('300,1150c 940,1150c 940,1240c 300,1240c', m.split('/>').slice(40).join('/>')), 'F', 'N'];
  },
  // Sacar el bizcocho del molde.
  desmoldar() {
    const h = him('susto', ['palma', 432, 862, 84], ['palma', 812, 862, 276], { hy: -34, lean: 0 });
    const tin = solid('M400 930A222 44 0 0 0 844 930L806 790Q800 766 770 766H474Q444 766 438 790Z', M.steel, B('454,810 432,900', [16, 10], M.steel[2]) + [520, 610, 700, 780].map((x) => B(`${x},776 ${622 + (x - 622) * 1.14},960`, [5, 7], M.steel[1])).join(''), -34, 0);
    return ['butter', h, plate(622, 1212, 320), cake(622, 1060, 206, 136, M.biscuit, '#ffe6ac'), B('450,1110 460,1160 474,1186', [4, 14, 4], M.biscuit[2]), E(622, 930, 222, 44, M.steel[1]) + E(622, 932, 204, 34, '#8e7a94'), tin, steam(520, 1040, 0.42), steam(710, 1036, 0.42), 'F', 'N'];
  },
  // Levantar la tapa.
  destapar() {
    const h = him('feliz', ['pinza', 520, 716, 78], ['palma', 850, 1076, 246], { lean: 0.1, hr: 7 });
    const p = pot(650, 986, 270, 192, M.red, { inside: '#7a1f33' });
    const stew = clip('M394 700H906V986A256 44 0 0 1 394 986Z', E(650, 996, 258, 44, '#d9772e') + coin(540, 982, 1) + cube(640, 972, 1) + coin(730, 992, 1) + E(810, 982, 22, 12, C.leaf) + E(480, 994, 20, 10, C.leaf));
    const lid = G(568, 846, -20, 1, E(0, 26, 262, 40, M.red[1]) + solid('M-262 20C-240 -70 -120 -110 0 -110C120 -110 240 -70 262 20A262 40 0 0 1 -262 20Z', M.red, B('-196,-8 -130,-62 -40,-84', [3, 17, 3], M.red[2])) + solid('-22,-104 -44,-140 0,-160 44,-140 22,-104', M.red, '', -10, -4));
    return ['lilac', h, flames(650, 1216, 180, 8), p.back, stew, steam(560, 966, 0.6), steam(690, 966, 0.95), steam(830, 966, 0.7), p.front, lid, 'F', 'N'];
  },
  // Escurrir la pasta.
  escurrir() {
    const h = him('calma', ['palma', 416, 858, 86], ['palma', 796, 858, 274], { hy: -30 });
    const holes = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 9 - j; i++) holes.push(E(606 + (i - (8 - j) / 2) * 44, 908 + j * 26, 7, 6, '#7d6a86'));
    const col = bowl(606, 846, 216, 158, M.steel, { on: holes.join(''), inside: '#8e7a94', foot: 0.34 });
    const r = dice(3); let pasta = '';
    for (let i = 0; i < 46; i++) { const a = r() * Math.PI, d = Math.sqrt(r()), x = 606 + Math.cos(a) * d * 160, y = 842 - Math.sin(a) * d * 66, l = 34 + r() * 30, t = r() * 3; pasta += B(`${f(x - l)},${f(y + Math.sin(t) * 16)} ${f(x - l * 0.3)},${f(y - 20)} ${f(x + l * 0.4)},${f(y + 14)} ${f(x + l)},${f(y - Math.cos(t) * 14)}`, [6, 14, 14, 6], ['#fcd68c', '#f3bd5e', '#ffe9b4'][Math.floor(r() * 3)]); }
    const b = bowl(606, 1120, 230, 118, M.blue, { inside: '#c3d1f7' });
    const drops = [[520, 1036, 0.8], [566, 1064, 0.62], [612, 1040, 0.9], [656, 1070, 0.6], [694, 1036, 0.75]].map(([x, y, k]) => drop(x, y, k, '#dfe8ff')).join('');
    return ['butter', h, b.back, E(606, 1130, 190, 26, '#dfe8ff'), drops, b.front, col.back, pasta, col.front, solid('356,836r10 404,828r8 404,858r8 356,860r10', M.steel) + solid('808,828r8 858,836r10 858,860r10 808,858r8', M.steel), 'F', 'N', steam(560, 780, 0.5), steam(664, 786, 0.42)];
  },
  // Una nevada de azúcar.
  espolvorear() {
    const h = him('fino', ['puno', 460, 800, 66], ['palma', 884, 1214, 234], { lean: 0.3, hy: -20 });
    const r = dice(9); let sugar = ''; for (let i = 0; i < 60; i++) { const t = r(); sugar += E(560 + (r() - 0.45) * (60 + t * 230), 906 + t * 150, 3.5 + r() * 4, 3.5 + r() * 4, C.white); }
    const shaker = solid('-46,-150r16 46,-150r16 52,84r6 -52,84r6', M.steel, '', -22, 0) + solid('-58,78r10 58,78r10 52,120 0,138 -52,120', M.plum, [[-26, 112], [0, 118], [26, 112], [-12, 98], [14, 98]].map(([x, y]) => E(x, y, 4.5, 4.5, C.ink)).join(''), -20, 0);
    const c = cake(630, 1078, 216, 116, M.choc) + P('424,1074 440,1048 520,1036 640,1034 770,1040 828,1056 836,1076 800,1096 740,1100 690,1112 640,1104 580,1114 520,1100 460,1098', C.white) + Array.from({ length: 34 }, () => E(424 + r() * 410, 1106 + r() * 54, 3 + r() * 3, 3 + r() * 2, C.white)).join('') + B('480,1066 560,1052 660,1050', [3, 12, 3], '#f3dcd6');
    return ['lilac', h, plate(630, 1204, 320), c, held(h.far, () => shaker, [590, 960]), sugar, 'F', 'N'];
  },
  // Sacarle el jugo a una naranja.
  exprimir() {
    const h = him('fuerza', ['palma', 566, 990, 142], ['palma', 760, 1140, 250], { hy: 4, lean: -0.2 });
    const half = (x, y, k, r = 0) => G(x, y, r, k, E(0, 0, 84, 80, C.amber) + E(0, 0, 74, 70, '#fff0c4') + Array.from({ length: 8 }, (_, i) => G(0, 0, i * 45, 1, P('0,-10c 20,-56 0,-64 -20,-56', '#fba02f'))).join(''));
    const b = bowl(570, 1096, 200, 128, ['#ffffff', '#dccfe4', '#ffffff'], { inside: '#f3e8f4', on: P('300,1150c 840,1150c 840,1260c 300,1260c', '#fbb040') });
    const cone = solid('480,1106 500,1040 570,1010 640,1040 660,1106c', ['#fff', '#d8c8e0'], [510, 540, 570, 600, 630].map((x) => B(`${570 + (x - 570) * 0.4},1024 ${x},1110`, [4, 9], '#cdbad8')).join(''), -16, 0);
    const top = solid('452,1052c 456,976 510,938 566,936 630,938 684,980 688,1052c 570,1080', M.orange, B('486,1010 510,974 548,960', [3, 13, 3], M.orange[2])) + P('452,1050 570,1076 688,1050 676,1070 570,1092 464,1070', '#fff0c4');
    const whole = G(1000, 1160, 0, 1, solid('-86,0 -60,-62 0,-86 62,-62 88,0 62,62 0,84 -60,62', M.orange, B('-60,-16 -44,-46 -14,-62', [3, 13, 3], M.orange[2])) + P('0,-80c 30,-120 74,-112c 60,-78', C.leaf2));
    return ['moss', h, b.back, cone, b.front, top, drop(420, 1010, 0.9, C.gold, 30), drop(384, 1060, 0.6, C.gold, 44), drop(724, 1000, 0.8, C.gold, -30), drop(452, 1090, 0.6, C.gold), 'F', 'N', whole, half(322, 1180, 0.82, 12)];
  },
  // Fuego, y no poco.
  flambear() {
    const h = him('susto', ['abierta', 230, 640, -10], ['sable', 890, 1050, 252], { lean: 0.2, sway: 0.7 });
    const p = pan(530, 1104, 262, 74, [930, 1036], M.iron, { inside: '#7a2e1d' });
    const fire = P('300,1110c 250,1010 310,930 300,850c 360,890 372,930 380,960c 372,850 430,760 420,650c 500,710 530,790 528,870c 560,820 590,790 590,730c 660,810 650,890 648,940c 690,910 700,880 700,850c 780,930 800,1020 756,1110c 530,1150', C.amber)
      + P('354,1112c 320,1040 372,990 372,930c 420,980 430,1010 436,1030c 430,930 480,870 476,780c 540,860 552,930 552,990c 580,960 600,930 604,890c 650,950 640,1000 640,1030c 660,1010 672,990 676,970c 730,1030 730,1070 704,1112c 530,1140', '#ffb52e')
      + P('428,1114c 400,1060 440,1030 446,990c 480,1020 484,1050 486,1066c 490,1000 520,970 520,920c 570,990 566,1030 566,1060c 584,1040 596,1030 600,1010c 640,1060 640,1090 616,1114c', '#ffe49a');
    return ['lilac', h, flames(530, 1210, 170, 7), 'F', p.back, fire, p.front, 'N'];
  },
  // El glaseado cae y no pide permiso.
  glasear() {
    const h = him('orgullo', ['puno', 430, 800, 98], ['palma', 880, 1206, 228], { lean: -0.1, hy: -20 });
    const c = cake(650, 1066, 214, 128, M.biscuit) + P('434,1064c 460,1020 650,1014 840,1022 866,1064c 872,1110 850,1150 826,1118 800,1176 762,1150 744,1114 712,1140 690,1192 652,1168 640,1118 604,1130 580,1178 544,1150 530,1112 500,1126 480,1158 452,1130 436,1100', M.pink[0]) + E(650, 1050, 150, 20, '#ff9aaa') + B('480,1062 540,1040 620,1034', [3, 13, 3], M.pink[2]);
    const pour = P('716,816c 734,822 752,844 754,900 750,980 758,1052c 718,1052c 728,980 730,900 726,862', M.pink[0]) + B('738,860 742,930 739,1000', [3, 7, 3], M.pink[2]);
    return ['butter', h, plate(650, 1204, 320), c, pour, jug(430, 800, 32, M.clay, M.pink[0]), 'F', 'N'];
  },
  // Un guiso, que no tiene prisa.
  guisar() {
    const h = him('sabor', ['puno', 498, 706, 84], ['palma', 896, 1066, 250], { lean: 0.2, hy: -24, hr: 8 });
    const p = pot(630, 984, 284, 194, M.red, { inside: '#7a1f33' });
    const stew = clip('M360 600H900V984A270 46 0 0 1 360 984Z', E(630, 994, 272, 46, '#a8472a') + coin(480, 980, 1) + cube(560, 984, 0.95) + solid('760,960r14 822,964r14 816,1004r14 752,1000r14', M.meat) + coin(720, 998, 0.9) + solid('640,964r12 696,962r12 694,996r12 636,996r12', M.meat) + E(430, 990, 18, 9, C.leaf) + E(604, 1010, 18, 8, C.leaf) + E(848, 990, 18, 8, C.leaf));
    const ladle = G(0, 40, 0, 1, B('0,-130 0,0 6,150', [20, 24, 20], M.steel[0]) + E(16, 158, 74, 20, M.steel[1]) + E(16, 156, 66, 15, '#a8472a') + cube(0, 140, 0.8) + coin(40, 146, 0.7) + solid('M-58 158A74 20 0 0 0 90 158C88 210 50 230 16 230C-18 230 -56 210 -58 158Z', M.steel, '', -20, 0));
    return ['lilac', h, flames(630, 1216, 190, 8), p.back, stew, steam(770, 950, 0.95), steam(850, 940, 0.6), p.front, held(h.far, () => ladle, [516, 900]), drop(530, 990, 0.7, '#a8472a'), 'F', 'N'];
  },
  // Al horno.
  hornear() {
    const h = him('orgullo', ['palma', 290, 1090, 172], ['palma', 690, 1080, 246], { lean: 0, hx: 26 });
    const cookie = (x, y, k) => G(x, y, 0, k, E(0, 8, 54, 26, '#b9702f') + E(0, 0, 54, 26, '#eda54c') + [[-24, -4], [8, -10], [26, 6], [-4, 10]].map(([a, b]) => E(a, b, 8, 5, M.choc[1])).join(''));
    const window = (x) => P(`${x},770r22 ${x + 420},770r22 ${x + 420},1180c ${x},1180c`, C.ink) + clip(`${x + 18},788r14 ${x + 402},788r14 ${x + 402},1180c ${x + 18},1180c`, `<rect x="${x}" y="780" width="420" height="400" fill="#ee8f2c"/>` + E(x + 210, 810, 230, 100, '#ffc25a') + `<rect x="${x}" y="930" width="420" height="9" fill="#b9601c"/><rect x="${x}" y="1040" width="420" height="9" fill="#b9601c"/>`);
    const knob = (x) => E(x, 712, 24, 24, C.butter) + B(`${x},712 ${x + 9},697`, [6, 6], C.ink);
    const oven = P('130,656r30 1172,656r30 1172,1180c 130,1180c', M.plum[0]) + P('150,644c 1152,644c 1172,664c 130,664c', M.plum[2]) + window(156) + window(726) + [196, 266, 1036, 1106].map(knob).join('');
    const tray = P('236,1004r8 606,1004r8 676,1096r10 198,1096r10', '#b7a4b9') + P('250,1012r6 592,1012r6 648,1086r8 226,1086r8', '#d5c8da') + cookie(320, 1030, 0.72) + cookie(424, 1028, 0.72) + cookie(528, 1030, 0.72) + cookie(330, 1062, 0.92) + cookie(448, 1064, 0.92) + cookie(566, 1062, 0.92) + P('194,1090r10 680,1090r10 676,1118r10 198,1118r10', '#8e7a94');
    const mitt = (H, s = 1) => { const [x, y] = H.at(0, 0); return G(x - X, y, H.deg, 0.96, `<g transform="scale(${s} 1)">` + solid('-66,30r10 66,30r10 70,-34 88,-110 70,-196 8,-232 -56,-206 -76,-130c -110,-150 -140,-128 -130,-92 -100,-50 -68,-34', M.pink, '', 22, 0) + P('-74,44r12 74,44r12 74,2r12 -74,2r12', C.white) + '</g>'); };
    h.behind = oven;
    return ['butter', h, steam(420, 1000, 0.7, '#fff0c4'), steam(540, 996, 0.85, '#fff0c4'), tray, 'F', mitt(h.arms.far, 1), 'N', mitt(h.arms.near, -1)];
  },
  // Licuadora: el botón del ruido.
  licuar() {
    const h = him('travieso', ['palma', 500, 716, 100], ['dedo', 594, 1140, 238], { lean: 0.35, hy: -20, hx: 20 });
    const jar = 'M424 752H670L640 1050H454Z';
    const berry = (x, y, k) => G(x, y, 0, k, P('0,34 -34,-6 -20,-30 20,-30 34,-6', C.tomato) + P('-22,-28 0,-46 22,-28 0,-16', C.leaf2) + E(-10, -4, 3, 4, '#ffe39a') + E(8, 6, 3, 4, '#ffe39a'));
    const mix = clip(jar, P('400,830 470,808 540,836 610,806 700,834 700,1080c 400,1080c', '#f59eb1') + B('470,900 560,868 620,920 520,960 500,1010 580,1020', [6, 28, 30, 28, 22, 4], '#ffd3dc') + B('450,860 500,852 540,870', [4, 14, 4], '#ffd3dc')) + berry(496, 812, 0.9) + berry(596, 806, 0.8) + coin(546, 800, 0.8, '#ffe39a', '#e0b050');
    const blender = `<path d="M664 790C740 790 752 810 748 870C744 950 720 990 650 990" fill="none" stroke="${M.steel[1]}" stroke-width="24"/>` + P(jar, 'rgba(255,255,255,.72)') + mix + P('M444 770H466L486 1036H470Z', 'rgba(255,255,255,.65)')
      + solid('412,716r14 682,716r14 674,762r10 420,762r10', M.plum) + solid('470,686r12 610,686r12 616,720r4 464,720r4', M.plum)
      + solid('440,1046r12 654,1046r12 690,1232r24 404,1232r24', M.red, B('452,1080 438,1190', [14, 8], M.red[2])) + E(547, 1140, 42, 42, C.ink) + E(547, 1136, 34, 34, C.butter) + B('547,1136 566,1112', [9, 9], C.ink);
    return ['moss', h, blender, 'F', 'N'];
  },
  // Machacar en el mortero.
  machacar() {
    const h = him('fuerza', ['puno', 500, 850, 80], ['palma', 750, 1120, 246], { hy: 16, lean: -0.3 });
    const stone = ['#cdbdd6', '#9f8cb0', '#efe6f3'];
    const b = bowl(560, 1040, 206, 176, stone, { inside: '#83718f', foot: 0.5, t: 26, b: 44 });
    const pestle = B('-4,-120 0,0 6,130 8,220', [52, 40, 50, 74], stone[0]) + B('14,-100 16,20 26,200', [8, 8, 10], stone[1]);
    const mash = P('394,1052 420,1010 480,1004 540,986 600,1006 660,1000 716,1030 726,1056 560,1090', '#f3cf7e') + cube(450, 1016, 0.8, 10) + cube(660, 1016, 0.85, -14) + E(610, 1022, 24, 14, '#ffe9b4');
    const garlic = (x, y, k, t = 0) => G(x, y, t, k, solid('0,-96c 10,-60 60,-40 74,4 56,46 0,58 -56,46 -74,4 -60,-40 -10,-60', M.garlic, B('-6,-56 -30,-8 -22,44', [2, 7, 2], M.garlic[1]) + B('8,-56 30,-8 24,44', [2, 7, 2], M.garlic[1]), '', -14, 0));
    return ['moss', h, b.back, held(h.far, () => pestle, [530, 1050]), mash, b.front, 'F', 'N', spud(316, 1202, 0.8), garlic(980, 1190, 0.92), spud(1110, 1206, 0.86, 14)];
  },
  // Dejar el pescado en su marinada.
  marinar() {
    const h = him('calma', ['puno', 420, 800, 98], ['palma', 850, 1150, 232], { lean: -0.05 });
    const fish = solid('300,1070 380,1010 520,984 660,1002 760,1040 850,986r14 838,1060 860,1130r14 760,1090 640,1128 460,1130 350,1106', ['#f49a86', '#d56d60'], E(380, 1050, 13, 14, C.white) + E(378, 1051, 7, 8, C.ink) + B('440,1006 460,1060 440,1116', [3, 11, 3], '#d56d60') + [[520, 1030], [580, 1050], [640, 1034], [520, 1078], [590, 1092]].map(([x, y]) => B(`${x},${y} ${x + 18},${y + 14} ${x + 4},${y + 30}`, [3, 9, 3], '#ffc3b4')).join(''), '', 0, -14);
    const lemon = (x, y, k) => G(x, y, 0, k, E(0, 4, 52, 32, '#d9a21f') + E(0, 0, 52, 32, '#ffd84f') + E(0, 0, 42, 25, '#fff3b8') + [0, 60, 120].map((a) => { const t = a * Math.PI / 180; return B(`${f(-Math.cos(t) * 38)},${f(-Math.sin(t) * 22)} ${f(Math.cos(t) * 38)},${f(Math.sin(t) * 22)}`, [4, 4], '#ffd84f'); }).join(''));
    const sprig = (x, y, r) => G(x, y, r, 1, B('0,0 40,-10 90,-4', [6, 7, 3], C.leaf2) + [16, 36, 56, 76].map((a) => P(`${a},-8 ${a + 8},-34 ${a + 18},-12`, C.leaf) + P(`${a},-6 ${a + 10},18 ${a + 18},-4`, C.leaf2)).join(''));
    const dish = P('M268 1080H920L892 1204Q886 1226 860 1226H328Q302 1226 296 1204Z', 'rgba(255,255,255,.55)') + P('M284 1128H904L888 1198Q884 1212 860 1212H328Q306 1212 302 1198Z', 'rgba(232,150,40,.72)') + B('306,1100 322,1190', [14, 8], 'rgba(255,255,255,.9)') + '<rect x="252" y="1070" width="684" height="20" rx="10" fill="#fffaf2"/>';
    const pour = P('704,816c 722,822 740,844 742,900 738,980 746,1040c 706,1040c 716,980 718,900 714,862', C.gold) + B('726,860 730,930 727,1000', [3, 7, 3], '#ffe08a') + E(726, 1040, 46, 12, C.gold);
    return ['moss', h, P('276,1080c 912,1080c 890,1046c 298,1046c', 'rgba(255,255,255,.75)'), fish, lemon(560, 1024, 0.9), lemon(640, 1076, 0.8), sprig(400, 1028, -8), dish, pour, jug(420, 800, 32, M.plum, C.gold), 'F', 'N'];
  },
  // Mezclar con el batidor.
  mezclar() {
    const h = him('feliz', ['puno', 520, 826, 82], ['palma', 822, 1120, 248], { lean: 0.2 });
    const b = bowl(586, 1050, 262, 176, M.red, { inside: '#7a1f33' });
    const batter = clip('M330 700H842V1050A250 46 0 0 1 330 1050Z', E(586, 1062, 250, 44, '#ffdf8e') + B('440,1062 520,1040 640,1046 700,1066 620,1084 520,1078', [4, 13, 14, 12, 10, 3], '#fff1c4'));
    return ['lilac', h, b.back, batter, held(h.far, () => T.whisk(150), [560, 1060]), clip('330,1052c 842,1052c 842,1120c 330,1120c', E(586, 1062, 250, 44, 'rgba(255,223,142,.0)')), b.front, 'F', 'N'];
  },
  // Pelar una patata de una sola vez.
  pelar() {
    const h = him('atento', ['palma', 436, 900, 84], ['sable', 806, 862, 264], { hy: 8 });
    const potato = solid('400,900 430,820 530,790 640,816 690,890 660,970 560,1000 450,976', M.potato, P('520,780 660,800 710,890 660,1000 590,960 620,890 590,830', '#fff0c4') + E(470, 870, 9, 6, M.potato[1]) + E(520, 930, 9, 6, M.potato[1]) + E(450, 930, 7, 5, M.potato[1]), '', -18, -4);
    const peel = B('640,868 690,930 680,1000 612,1030 590,1080 640,1116 700,1130 720,1176 670,1216', [16, 40, 38, 34, 36, 36, 34, 30, 6], M.potato[1]) + B('634,870 676,930 666,994 600,1024 578,1080 628,1124', [8, 22, 18, 16, 16, 3], M.potato[0]);
    const peeler = held(h.near, () => B('0,-80 0,0 0,60', [30, 36, 30], C.plum) + `<path d="M0 60C-40 74 -38 104 -36 150M0 60C40 74 38 104 36 150" fill="none" stroke="${M.steel[1]}" stroke-width="13"/>` + '<rect x="-42" y="134" width="84" height="22" rx="8" fill="#fffaf2"/>', [660, 884]);
    return ['moss', h, potato, peel, peeler, 'F', 'N', spud(300, 1196, 0.86, -8), spud(440, 1216, 0.7, 12), B('880,1222 940,1190 1000,1214 1060,1192', [5, 28, 28, 5], M.potato[1])];
  },
  // Rallar queso.
  rallar() {
    const h = him('fuerza', ['palma', 504, 814, 100], ['palma', 742, 990, 268], { hy: 8 });
    const holes = []; for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) holes.push(G(540 + (i - 2 + (j % 2) * 0.5 - 0.25) * (30 + j * 2.4), 838 + j * 44, 0, 1, P('-9,4 0,-10 9,4 0,10', '#6f5c79') + B('-9,5 0,12 9,5', [2, 5, 2], C.white)));
    const grater = `<path d="M478 790C470 700 610 700 602 790" fill="none" stroke="${C.plum}" stroke-width="30"/>` + solid('462,784r8 618,784r8 676,1216r12 404,1216r12', M.steel, '', -30, 0) + clip('470,800c 604,800c 636,1210c 410,1210c', holes.join('')) + P('456,778r8 624,778r8 628,806r8 452,806r8', C.plum) + P('400,1200r10 680,1200r10 684,1224r10 396,1224r10', C.plum);
    const cheese = solid('632,884r8 730,862r12 836,884r12 842,1024r12 740,1056r12 654,1034r8', M.biscuit, E(740, 930, 13, 10, M.biscuit[1]) + E(700, 990, 16, 12, M.biscuit[1]) + E(766, 984, 9, 8, M.biscuit[1]), '', -12, 0);
    const r = dice(21); let sh = ''; for (let i = 0; i < 70; i++) { const u = (r() + r() + r()) / 3 - 0.5, x = 780 + u * 460, y = 1226 - r() * Math.max(6, 92 * (1 - Math.abs(u) * 2.4)), t = r() * 3, l = 16 + r() * 14; sh += B(`${f(x - Math.cos(t) * l)},${f(y - Math.sin(t) * l * 0.6)} ${f(x + 4)},${f(y - 6)} ${f(x + Math.cos(t) * l)},${f(y + Math.sin(t) * l * 0.6)}`, [5, 11, 5], ['#fcd68c', '#f3bd5e', '#fff0c4'][Math.floor(r() * 3)]); }
    return ['moss', h, G(-34, 26, 0, 1, cheese), G(81, 184, 0, 0.85, grater), sh, 'F', 'N'];
  },
  // Rebanar el pan.
  rebanar() {
    const h = him('orgullo', ['palma', 420, 1040, 150], ['sable', 880, 990, 258], { hy: 6 });
    const crust = ['#dd9345', '#b0672a', '#f7c884'];
    const loaf = solid('250,1196 226,1120 260,1040 360,1002 500,996 640,1004 690,1040 704,1120 690,1200c 280,1206', crust, [330, 420, 510, 600].map((x) => B(`${x - 26},1052 ${x + 8},1026 ${x + 34},1032`, [4, 20, 4], crust[2])).join(''), '', -8, -10) + P('640,1202c 620,1120 630,1050 670,1012 716,1016 742,1070 742,1140 720,1204c', crust[1]) + P('652,1194c 634,1120 644,1062 676,1028 710,1032 728,1080 728,1140 710,1194c', '#ffe9c4');
    const cut = (x, y, k, t) => G(x, y, t, k, P('-74,20 -92,-26 -50,-60 0,-52 50,-60 92,-26 74,20 60,46 -60,46', crust[1]) + P('-74,8 -90,-36 -50,-68 0,-60 50,-68 90,-36 74,8 60,34 -60,34', crust[0]) + P('-62,2 -76,-32 -44,-56 0,-48 44,-56 76,-32 62,2 50,22 -50,22', '#ffe9c4') + E(-20, -20, 7, 5, '#f0cb94') + E(26, -8, 6, 4, '#f0cb94') + E(6, -32, 5, 4, '#f0cb94'));
    return ['moss', h, board(640, 1204, 440), loaf, cut(880, 1186, 1, 4), cut(990, 1206, 1, -3), held(h.near, () => T.knife(290), [600, 1066]), 'F', 'N'];
  },
  // Rebozar en pan rallado.
  rebozar() {
    const h = him('travieso', ['puno', 530, 800, 88], ['palma', 872, 1140, 244], { lean: 0.2 });
    const r = dice(17), crumb = (x, y, k = 1) => G(x, y, r() * 180, k, P('-9,-4r2 4,-9r2 10,3r2 -3,9r2', ['#eebb62', '#d99a3c', '#ffe0a0'][Math.floor(r() * 3)]));
    const tray = bowl(590, 1110, 310, 104, M.blue, { b: 56, foot: 0.72 });
    let heap = P('296,1118 360,1080 470,1070 560,1086 680,1064 790,1082 882,1112 840,1150 590,1160 340,1150', '#f6d48a'); for (let i = 0; i < 110; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); heap += crumb(600 + Math.cos(a) * d * 260, 1112 + Math.sin(a) * d * 34, 0.8 + r() * 0.5); }
    const d = '500,872r12 560,872r12 578,940 650,1000 672,1070 600,1120 460,1120 396,1066 420,996 486,940';
    let coat = P('380,1000 430,970 490,996 550,962 610,984 690,956 720,1140 370,1140', '#dd9a3f'); for (let i = 0; i < 80; i++) coat += crumb(388 + r() * 300, 986 + r() * 130, 0.95);
    const leg = solid('500,900r6 508,740 474,716 478,682 510,676 530,692 550,674 582,682 586,714 552,740 562,900r6', ['#fff5e7', '#e6cdb8'], '', -10, 0) + solid(d, ['#f29a7c', '#d56f55'], B('504,950 450,994 436,1010', [4, 15, 4], '#ffcdb4') + coat, '', -16, 0);
    const fly = [[380, 1010], [356, 960], [730, 1000], [760, 950], [700, 900], [400, 900], [790, 1024], [330, 1030]].map(([x, y]) => crumb(x, y, 1.2)).join('');
    return ['butter', h, tray.back, heap, leg, P('400,1100 480,1086 560,1104 640,1082 710,1100 690,1140 420,1140', '#f6d48a') + Array.from({ length: 40 }, () => crumb(400 + r() * 310, 1090 + r() * 44, 0.9)).join(''), tray.front, fly, 'F', 'N'];
  },
  // Rellenar un pimiento.
  rellenar() {
    const h = him('fino', ['puno', 440, 800, 50], ['palma', 748, 1100, 252], { lean: 0.2 });
    const red = ['#f05a41', '#c4382b', '#ffa28c'];
    const pepper = (x, y, k, on) => G(x, y, 0, k, solid('-150,-120 -176,-20 -150,96 -96,130 -46,116 0,132 50,116 100,130 152,92 176,-20 150,-120c', red, B('-60,-90 -74,10 -54,104', [3, 12, 3], red[1]) + B('66,-90 80,10 56,104', [3, 12, 3], red[1]) + B('-132,-70 -146,0 -126,64', [4, 20, 4], red[2]), '', -26, 0) + on);
    const r = dice(4); let fill = P('480,966 510,910 580,880 660,890 720,930 744,970 610,1000', '#e8a24c'); for (let i = 0; i < 46; i++) { const a = r() * Math.PI, d2 = Math.sqrt(r()); fill += G(612 + Math.cos(a) * d2 * 116, 968 - Math.sin(a) * d2 * 74, r() * 180, 1, E(0, 0, 13, 6.5, ['#fff0c4', '#ffe0a0', '#8fb04a', '#c94f34'][Math.floor(r() * 4)])); }
    const open = E(612, 970, 152, 34, red[1]) + E(612, 970, 136, 26, '#8c2219');
    const load = held(h.far, () => B('0,-90 0,0 0,150', [20, 24, 18], M.steel[0]) + solid('-8,140 -44,176 -40,232 0,254 40,232 44,176 8,140', M.steel, '', -10, 0), [612, 905]) + G(640, 890, 0, 0.62, P('-90,10 -60,-46 0,-64 60,-44 92,10 0,36', '#e8a24c') + Array.from({ length: 22 }, () => G((r() - 0.5) * 140, -r() * 46 + 8, r() * 180, 1.5, E(0, 0, 13, 6.5, ['#fff0c4', '#ffe0a0', '#8fb04a', '#c94f34'][Math.floor(r() * 4)]))).join(''));
    const cap = G(960, 1190, 12, 0.92, E(4, 14, 116, 44, red[1]) + E(-4, 2, 112, 40, red[0]) + B('-84,-4 -56,-20 -20,-26', [3, 12, 3], red[2]) + solid('-14,-30 -20,-90r8 16,-96r8 16,-30', [C.leaf, C.leaf2], '', -8, 0) + P('-50,-14 -20,-36 0,-26 22,-38 52,-14 0,2', C.leaf2));
    return ['moss', h, pepper(612, 1104, 0.95, ''), open, G(0, 40, 0, 1, fill), load, 'F', 'N', cap];
  },
  // Revolver la salsa.
  revolver() {
    const h = him('feliz', ['puno', 520, 770, 82], ['palma', 888, 1050, 250], { lean: 0.1 });
    const p = pot(620, 970, 280, 210, M.blue, { inside: '#5f6db0', b: 66 });
    const swirl = clip('M354 600H886V970A266 58 0 0 1 354 970Z', E(620, 980, 268, 60, C.tomato2) + E(620, 976, 256, 53, C.tomato) + `<path d="M430 976C440 1018 780 1024 800 976C806 938 500 932 494 970C494 1000 720 1002 726 974C722 954 580 954 572 972" fill="none" stroke="#ff9a80" stroke-width="13" stroke-linecap="round"/>`);
    return ['lilac', h, flames(620, 1216, 190, 8), p.back, swirl, held(h.far, () => T.spoon(130), [566, 980]), E(566, 984, 60, 15, C.tomato2), p.front, 'F', 'N', steam(790, 910, 0.8)];
  },
  // Saltear: todo al aire.
  saltear() {
    const h = him('travieso', ['abierta', 226, 620, -14], ['sable', 894, 1036, 250], { lean: 0.2 });
    const p = pan(540, 1090, 260, 70, [934, 1022], M.iron);
    const strip = (x, y, r, c, d) => G(x, y, r, 1, B('-46,8 0,-14 46,8', [8, 26, 8], d) + B('-46,2 0,-20 46,2', [6, 20, 6], c));
    const shroom = (x, y, r) => G(x, y, r, 1, P('-18,0r4 18,0r4 22,44r10 -22,44r10', '#ffe9c4') + solid('-52,4r8 -40,-40 0,-56 40,-40 52,4r8', ['#c98d63', '#9a6240'], '', -12, 0));
    const broc = (x, y, r) => G(x, y, r, 0.9, P('-14,0 14,0 18,48r8 -18,48r8', C.leaf) + E(-26, -8, 28, 24, C.leaf2) + E(26, -8, 28, 24, C.leaf2) + E(0, -28, 32, 28, C.leaf) + E(0, 0, 26, 18, C.leaf2));
    const air = strip(400, 900, -30, C.tomato, C.tomato2) + strip(640, 830, 20, C.gold, '#cf831f') + strip(470, 760, 40, '#ff9a80', C.tomato) + shroom(540, 910, -24) + broc(660, 950, 24) + strip(364, 1000, 12, C.gold, '#cf831f') + shroom(392, 806, 28) + broc(550, 700, -20) + strip(720, 1020, -28, C.tomato, C.tomato2);
    const base = strip(440, 1096, 6, C.tomato, C.tomato2) + broc(540, 1060, 6) + strip(620, 1096, -8, C.gold, '#cf831f') + shroom(470, 1056, -10) + strip(690, 1086, 14, C.tomato, C.tomato2);
    return ['lilac', h, 'F', flames(540, 1216, 180, 7), p.back, base, air, p.front, 'N'];
  },
  // Sellar la carne: que suene.
  sellar() {
    const h = him('orgullo', ['puno', 470, 810, 78], ['sable', 884, 1080, 252], { lean: 0 });
    const p = pan(540, 1108, 280, 76, [926, 1066], M.iron);
    const steak = solid('356,1094 366,1050 430,1014 540,1002 650,1012 720,1046 742,1086 700,1122 600,1130 520,1116 430,1132 376,1124', ['#ffe0cc', '#e8b49c'], '', 0, -16) + P('384,1078 396,1046 444,1020 540,1010 640,1020 702,1050 716,1076 684,1098 600,1106 520,1090 440,1106 396,1100', M.meat[0]) + clip('384,1078 396,1046 444,1020 540,1010 640,1020 702,1050 716,1076 684,1098 600,1106 520,1090 440,1106 396,1100', [430, 510, 590, 670].map((x) => B(`${x - 6},1112 ${x + 22},1060 ${x + 48},1006`, [15, 18, 13], M.choc[1])).join('') + B('404,1064 440,1034 480,1026', [3, 9, 3], M.meat[2]));
    const tongs = held(h.far, () => B('0,-110 -18,20 -46,150 -20,254', [28, 26, 22, 18], M.steel[1]) + B('0,-110 22,20 62,140 44,236', [28, 26, 22, 18], M.steel[0]) + E(-20, 252, 15, 20, M.steel[1], 20) + E(44, 234, 15, 20, M.steel[0], -10), [560, 1050]);
    return ['butter', h, flames(560, 1218, 180, 7), p.back, steak, tongs, p.front, steam(520, 980, 0.8), steam(640, 980, 1), steam(750, 1000, 0.7), 'F', 'N'];
  },
  // El sofrito.
  sofreir() {
    const h = him('sabor', ['puno', 490, 810, 80], ['sable', 884, 1080, 252], { lean: 0.1, hr: 7 });
    const p = pan(546, 1100, 280, 80, [926, 1066], M.red, { inside: '#7a1f33', b: 62 });
    const r = dice(31); let mix = E(560, 1110, 250, 44, '#f3bd5e');
    const bits = [['#fff0d8', '#e6c9a0'], [C.tomato, C.tomato2], [C.leaf, C.leaf2], ['#e3b3e8', '#b97fc4'], [C.gold, '#cf831f']];
    const bit = (x, y, k, i) => { const [a, b] = bits[i % 5]; return G(x, y, (r() - 0.5) * 60, k, P('-20,-10r4 16,-14r4 22,8r4 -16,14r4', b) + P('-20,-15r4 16,-19r4 20,2r4 -16,8r4', a)); };
    for (let i = 0; i < 60; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); mix += bit(560 + Math.cos(a) * d * 230, 1092 + Math.sin(a) * d * 34 - (1 - d) * 26, 1.05, i); }
    const spat = B('0,-90 0,0 0,190', [24, 28, 24], M.wood[0]) + solid('-20,170 20,170 50,220r10 46,320r14 -46,320r14 -50,220r10', M.wood, '', -12, 0);
    const oil = [[330, 1010, 12], [366, 960, 8], [790, 1000, 11], [760, 950, 8], [420, 1000, 7], [704, 980, 7]].map(([x, y, q]) => E(x, y, q, q, C.gold) + E(x - q * 0.3, y - q * 0.3, q * 0.3, q * 0.3, C.white)).join('');
    return ['moss', h, flames(560, 1220, 180, 7), p.back, mix, held(h.far, () => spat, [560, 1080]), bit(540, 1080, 1.2, 0), bit(590, 1090, 1.2, 1), bit(500, 1096, 1.2, 2), p.front, bit(660, 1010, 1, 3), bit(440, 960, 0.95, 1), oil, steam(690, 960, 0.8), 'F', 'N'];
  },
  // Pasar la harina por el tamiz.
  tamizar() {
    const h = him('calma', ['palma', 400, 836, 86], ['palma', 812, 836, 274]);
    const ringd = 'M378 806A228 46 0 0 0 834 806V866A228 46 0 0 1 378 866Z';
    const r = dice(41); let dust = ''; for (let i = 0; i < 90; i++) { const t = r(); dust += E(606 + (r() - 0.5) * (330 - t * 90), 916 + t * 150, 3 + r() * 5, 3 + r() * 5, C.white); }
    const sieve = E(606, 806, 228, 46, M.wood[2]) + E(606, 808, 212, 38, '#b7a4b9') + P('420,812 470,770 560,744 660,752 750,780 796,812 700,840 520,842', C.white) + P('600,836 700,820 760,800 796,812 700,840', '#ecdcd8');
    const front = solid(ringd, M.wood, '', -40, 0) + P(rim(606, 806, 228, 46, 16), M.wood[2]);
    const b = bowl(606, 1090, 240, 140, M.plum, { inside: '#4a2140' });
    const heap = P('386,1096 450,1050 540,1006 606,984 676,1008 770,1056 826,1096 606,1140', C.white) + P('620,1120 700,1080 740,1050 826,1096 700,1130', '#ecdcd8');
    return ['butter', h, P('430,900c 780,900c 740,1070 480,1070', 'rgba(255,250,242,.55)'), b.back, heap, dust, b.front, sieve, front, 'F', 'N'];
  },
  // Trocear la calabaza.
  trocear() {
    const h = him('atento', ['palma', 420, 1050, 150], ['sable', 800, 950, 236], { hy: 6 });
    const pump = ['#f99a35', '#dd7420', '#ffc983'];
    const chunk = solid('236,1204r10 226,1110 276,1036 380,1010 500,1024r10 536,1204r10', pump, B('290,1090 330,1060 420,1052', [4, 14, 4], pump[2]), '', -34, -8) + P('226,1110 276,1036 380,1010 500,1024r10 502,1044 384,1032 294,1056 248,1118 250,1204 236,1204', C.leaf2);
    const c = (x, y, k, r = 0) => cube(x, y, k, r, [pump[0], pump[1], pump[2]]);
    return ['moss', h, board(640, 1204, 450), chunk, held(h.near, () => T.knife(300), [560, 1190]), c(730, 1178, 1.35, 6), c(800, 1156, 1.3, -10), c(880, 1186, 1.4, 4), c(790, 1206, 1.35, 12), c(970, 1172, 1.3, -6), c(950, 1214, 1.35, 8), c(870, 1128, 1.2, 14), c(1050, 1206, 1.3, -12), 'F', 'N'];
  },
  // Untar la mermelada.
  untar() {
    const h = him('travieso', ['palma', 446, 938, 80], ['sable', 830, 920, 262], { lean: 0 });
    const crust = ['#dd9345', '#b0672a'];
    const toast = G(524, 886, -8, 1, P('-130,-60 -124,-120 -60,-134 0,-118 60,-134 124,-120 130,-60 112,-10 114,120r20 -108,124r20 -110,-10', crust[1]) + G(-6, -6, 0, 1, P('-130,-60 -124,-120 -60,-134 0,-118 60,-134 124,-120 130,-60 112,-10 114,120r20 -108,124r20 -110,-10', crust[0]) + P('-110,-60 -106,-104 -56,-114 0,-98 56,-114 106,-104 110,-60 92,-10 94,102r14 -90,104r14 -92,-10', '#ffe9c4')));
    const jam = P('446,820 500,796 560,806 620,800 624,850 600,890 616,940 560,960 500,940 456,950 440,890', '#b8234b') + B('470,840 530,820 590,836', [4, 20, 4], '#e8608a') + B('470,890 520,876', [3, 12, 3], '#e8608a') + E(496, 932, 9, 7, '#7d1434') + E(610, 822, 9, 7, '#7d1434');
    const blade = held(h.near, () => B('0,-70 0,10 0,70', [32, 34, 28], C.plum) + solid('-14,66c 16,66c 30,140 32,220 18,270 -8,282 -22,250 -20,160', M.steel, P('-30,190 0,206 40,190 40,300 -30,300', '#b8234b'), '', -10, 0), [590, 942]);
    const jar = solid('680,1080r18 900,1080r18 914,1130 908,1222r22 672,1222r22 666,1130', ['#b8234b', '#7d1434'], B('700,1110 696,1190', [16, 10], '#f08aa8'), '', -26, 0) + P('676,1044r8 904,1044r8 904,1084r8 676,1084r8', 'rgba(255,255,255,.85)') + E(790, 1044, 114, 22, '#fffaf2') + E(790, 1046, 98, 15, '#7d1434') + P('706,1132r8 874,1132r8 874,1196r8 706,1196r8', C.cream) + G(790, 1162, 0, 0.62, P('0,34 -34,-6 -20,-30 20,-30 34,-6', C.tomato) + P('-22,-28 0,-46 22,-28 0,-16', C.leaf2));
    return ['butter', h, G(38, 42, 0, 1, toast), G(38, 42, 0, 1, jam), blade, 'F', 'N', jar, G(1040, 1210, 0, 1, E(0, 8, 84, 22, '#b98a2a') + E(0, 0, 84, 22, C.gold) + E(0, 0, 62, 14, C.butter))];
  },
  // Verter la leche.
  verter() {
    const h = him('calma', ['puno', 420, 796, 98], ['palma', 790, 1140, 240], { lean: 0 });
    const b = bowl(620, 1060, 250, 166, M.red, { inside: '#7a1f33' });
    const milk = clip('M384 700H856V1060A236 44 0 0 1 384 1060Z', E(620, 1070, 238, 42, C.white) + E(726, 1070, 80, 17, '#ecdcd8') + E(726, 1066, 56, 11, C.white));
    const pour = P('704,816c 722,822 740,844 742,900 738,980 746,1066c 706,1066c 716,980 718,900 714,862', C.white) + B('726,860 730,930 727,1000', [3, 7, 3], '#ecdcd8');
    return ['lilac', h, b.back, milk, pour, b.front, jug(420, 796, 32, M.blue, C.white), 'F', 'N', drop(664, 1016, 0.6, C.white, -30), drop(640, 976, 0.45, C.white, -20)];
  },
};

const GROUND = { lilac: C.lilac, butter: C.butter, moss: C.moss };
/** One card, as the inside of an SVG with the box VIEW. */
export function card(name) {
  n = 0; now = name;
  const [ground, h, ...layers] = S[name]();
  const arch = 'M250 1256V780C250 490 490 310 830 310C1170 310 1410 490 1410 780V1256A40 40 0 0 1 1370 1296H290A40 40 0 0 1 250 1256Z';
  const counter = '<path d="M250 1170H1410V1256A40 40 0 0 1 1370 1296H290A40 40 0 0 1 250 1256Z" fill="#eebb82"/><path d="M250 1262H1410A40 40 0 0 1 1370 1296H290A40 40 0 0 1 250 1262Z" fill="#c98a58"/>';
  return `<path d="${arch}" fill="${GROUND[ground]}"/>`
    + G(180, 0, 0, 1, h.behind ?? '') + `<clipPath id="bust"><path d="M0 0H1700V1180H0Z"/></clipPath><g id="ramiro" clip-path="url(#bust)">${h.body}</g>${counter}`
    + `<g id="accion">${layers.map((l) => (l === 'F' ? h.F : l === 'N' ? h.N : l && G(X, 0, 0, 1, l))).join('')}</g>`;
}
export const NAMES = Object.keys(S);
