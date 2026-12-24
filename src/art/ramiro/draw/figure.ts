import { ALFAJOR } from './alfajor.ts';
import { brush, oval, points, shape, type Pt } from './curve.ts';
import { HANDS, type HandName } from './hands.ts';

// Ramiro Migas. One drawing, every pose: figure(pose) gives the list of flat shapes
// that make him, back to front. There is no stored picture of him: the masters in
// public/art/ramiro, the scenes and the animated Ramiro of the game all come from here.
//
// Canvas 1600 x 1880, the floor on y = 1840. He faces left. Rotations are degrees,
// clockwise on screen, so a positive head or lean throws him back.

export const INK = {
  hair: '#662e51', beard: '#4d1c3f', ink: '#351e30', shine: '#87466d',
  skin: '#ffb9a6', turn: '#f39488', crease: '#c4655c', lid: '#fba494', inside: '#a3514d',
  nose: '#f77489', noseLight: '#ffa5b0', lip: '#e8485f', mouth: '#5a1230', white: '#fffaf2',
  gold: '#f6b22d', gold2: '#cf831f',
  cream: '#ffe8cb', roll: '#fff4e2', fold: '#cf9270',
  olive: '#5d6441', olive2: '#454c33', olive3: '#757d55', pink: '#f77489',
  sock: '#fcba5b', plum: '#662e51', plum2: '#4d1c3f', shoe: '#351e30',
} as const;

export type XY = readonly [number, number];
/** x, y of the sole on the floor and the turn of the shoe; then the knee, when the leg is bent. */
export type Foot = readonly [number, number, number] | readonly [number, number, number, number, number];

export interface Pose {
  // the line of action; sink: how far the hips drop between the feet
  lean: number; hip: number; sh: number; str: number; swing: number; breath: number; sink: number;
  // head
  hx: number; hy: number; hr: number; sway: number;
  // near (N) and far (F) eye: upper lid, lower lid; gaze; pupil size
  lidN: number; lidF: number; lowN: number; lowF: number; px: number; py: number; ps: number;
  // brows: height and tilt
  brN: number; brF: number; brNt: number; brFt: number;
  // mouth and the two tips of the moustache
  open: number; smile: number; mw: number; stN: number; stF: number;
  // near arm: elbow, wrist, hand, its turn and size (negative mirrors it), drawn over the head (1) or behind the back (-1), outlined where skin meets skin
  ne: XY; nw: XY; nh: HandName; nr: number; nz: number; nf: number; no: number;
  // far arm; fb: behind the head
  fe: XY; fw: XY; fh: HandName; fr: number; fz: number; fo: number; fb: number;
  // an alfajor in the far hand (its size), and its turn
  sweet: number; sr: number;
  lf: Foot; rf: Foot;
  /** a burst of rays: where it comes from, its direction (0 up) and how far it is out (0 none) */
  bx: number; by: number; bd: number; burst: number;
  /** what hangs from the waist (bow and towel) trailing behind him */
  tail: number;
  /** earring, degrees */
  ear: number;
}

export const REST: Pose = {
  lean: 0, hip: 0, sh: 0, str: 0, swing: 0, breath: 0, sink: 0,
  hx: 0, hy: 0, hr: 4, sway: 0,
  lidN: 0.3, lidF: 0.3, lowN: 0, lowF: 0, px: -0.25, py: 0.05, ps: 1,
  brN: 0, brF: 0, brNt: 0, brFt: 0,
  open: 0, smile: 0.3, mw: 1, stN: 0, stF: 0,
  ne: [1262, 1130], nw: [1096, 1206], nh: 'fist2', nr: 14, nz: 1, nf: 0, no: 0,
  fe: [360, 1040], fw: [232, 850], fh: 'invite', fr: 0, fz: 1, fo: 0, fb: 0,
  sweet: 0, sr: -4,
  lf: [560, 1840, 0], rf: [1000, 1840, 0],
  bx: 0, by: 0, bd: 0, burst: 0,
  tail: 0, ear: 0,
};

/** One flat shape. `m` is an SVG transform, `clip` the outline it is seen through (same transform). */
export interface Shape {
  part: string;
  d: string;
  fill: string;
  m?: string;
  clip?: string;
  /** outline instead of fill */
  line?: number;
  rule?: 'evenodd';
}

const f = (v: number) => Math.round(v * 10) / 10;
const p = (x: number, y: number, c = false): Pt => (c ? { x, y, c: true } : { x, y });
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const unit = (x: number, y: number): XY => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};
const rot = (x: number, y: number, deg: number): XY => {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};
/** the same points moved by k along d */
const add = (o: XY, d: XY, k: number, e?: XY, q = 0): Pt => p(o[0] + d[0] * k + (e ? e[0] * q : 0), o[1] + d[1] * k + (e ? e[1] * q : 0));

/**
 * A sleeve or a trouser leg: a full tube from s, around the bend e, to c. Radii at the
 * start, the middle, the bend and the end. The outside of the bend rounds; the inside folds.
 */
function tube(s: XY, e: XY, c: XY, r: readonly [number, number, number, number], end: readonly Pt[]): { d: Pt[]; out: XY; side: number; a: XY; u: XY; n: XY; v: XY } {
  const a = unit(e[0] - s[0], e[1] - s[1]);
  const u = unit(c[0] - e[0], c[1] - e[1]);
  const n: XY = [-a[1], a[0]];
  const v: XY = [-u[1], u[0]];
  const cross = a[0] * u[1] - a[1] * u[0];
  const side = cross > 0 ? -1 : 1;
  const bend = clamp(Math.abs(Math.acos(clamp(a[0] * u[0] + a[1] * u[1], -1, 1))) / 1.4);
  const out = unit((a[0] - u[0]) + side * (n[0] + v[0]) * 0.5, (a[1] - u[1]) + side * (n[1] + v[1]) * 0.5);
  const m: XY = [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2];
  const outer = [
    add(s, n, side * r[0]),
    add(m, n, side * r[1]),
    add(e, n, side * r[2] * 0.98, a, -10 - bend * 26),
    add(e, out, r[2]),
    ...(bend > 0.35 ? [add(e, v, side * r[2] * 0.94, u, 8 + bend * 18)] : []),
  ];
  const inner = [
    add(e, out, -r[2] * (0.88 - bend * 0.42), n, 0),
    add(m, n, -side * r[1] * 0.9),
    add(s, n, -side * r[0]),
  ];
  inner[0]!.c = bend > 0.55;
  return { d: [add(s, a, -r[0] * 0.55), ...outer, ...(side > 0 ? end : [...end].reverse()), ...inner], out, side, a, u, n, v };
}

/** His bones: shoulder to elbow, elbow to wrist. No pose makes an arm longer than this. */
const UPPER = 226;
const FORE = 236;

/**
 * A pose says where the hand goes and to which side the elbow points; the bones say the rest.
 * An elbow nearer than they allow is one that points at us.
 */
export function bones(s: XY, e: XY, w: XY): readonly [XY, XY] {
  const d = Math.hypot(w[0] - s[0], w[1] - s[1]) || 1;
  const u = unit(w[0] - s[0], w[1] - s[1]);
  const n: XY = [-u[1], u[0]];
  const far = Math.min(d, (UPPER + FORE) * 0.985);
  const along = (UPPER * UPPER - FORE * FORE + far * far) / (2 * far);
  const most = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
  const want = (e[0] - s[0]) * n[0] + (e[1] - s[1]) * n[1];
  const h = clamp(want, -most, most);
  // a hand passing close to its shoulder would spin the elbow around: there the elbow goes where it was told
  const o = unit(e[0] - s[0], e[1] - s[1]);
  const k = clamp(1 - d / 170);
  const at = (i: 0 | 1) => (s[i] + u[i] * along + n[i] * h) * (1 - k) + (s[i] + o[i] * UPPER) * k;
  return [[at(0), at(1)], [s[0] + u[0] * far, s[1] + u[1] * far]];
}

/**
 * Forearm and hand as one skin: each side leaves the cuff, narrows at the wrist and enters the outline
 * of the hand on its own tangent, so a bent wrist shows a curve and never the seam of two pieces.
 */
function oneSkin(hand: string, mid: number, w: XY, u: XY, v: XY, b: XY, L: number, fat: number, wr: number, deg: number, k: number, flip: number): Pt[] {
  const c = hand.match(/-?[\d.]+/g)!.map(Number);
  const z = c.length; // (the last curve is the wrist line itself)
  const put = (x: number, y: number): XY => {
    const d = rot((x - mid) * k * flip, y * k, deg);
    return [w[0] + d[0], w[1] + d[1]];
  };
  // the first knuckle of the outline on each side of the wrist, and a point behind it on its tangent
  const ends = [
    [put(c[6]!, c[7]!), put(c[4]!, c[5]!)],
    [put(c[z - 14]!, c[z - 13]!), put(c[z - 12]!, c[z - 11]!)],
  ] as const;
  const sides = ends.map(([e, back]) => {
    const along = (e[0] - b[0]) * u[0] + (e[1] - b[1]) * u[1];
    const side = (back[0] - w[0]) * v[0] + (back[1] - w[1]) * v[1] > 0 ? 1 : -1;
    const at = Math.max(L * 0.3, Math.min(L - 12, along - 40));
    const go = Math.atan2(e[1] - back[1], e[0] - back[0]);
    const path: Pt[] = [add(b, v, side * fat, u, 4)];
    if (at > L * 0.3 + 34) path.push(add(b, v, side * fat, u, L * 0.3));
    // no room to narrow when the cuff is close to the hand: there it only curves
    const out = ((e[0] - b[0]) * v[0] + (e[1] - b[1]) * v[1]) * side;
    const tight = 1 - clamp((along - at) / 40);
    path.push(add(b, v, side * (wr + 3 + tight * Math.max(0, (fat + out) / 2 - wr)), u, at));
    return { side, path, end: { x: e[0], y: e[1], c: true, i: go, o: go } as Pt };
  });
  const [l, r] = sides[0]!.side > 0 ? [sides[0]!, sides[1]!] : [sides[1]!, sides[0]!];
  const inside = put(mid, -86);
  const to = (a: Pt, x: number, y: number) => Math.atan2(y - a.y, x - a.x);
  const tl = to(l.end, ...inside);
  const tr = to(r.end, ...inside);
  return [
    ...l.path, { ...l.end, o: tl }, { x: inside[0], y: inside[1], c: true, i: tl, o: tr + Math.PI }, { ...r.end, i: tr + Math.PI, o: r.end.o! + Math.PI },
    ...[...r.path].reverse(), add(b, v, -fat * 0.6, u, -9), add(b, u, -14), add(b, v, fat * 0.6, u, -9),
  ];
}

/** The hand from knuckle to knuckle, without the square corners of its wrist: `oneSkin` draws from there down. */
function fingers(H: { s: string; m: readonly [number, number] }): string {
  const c = H.s.match(/[MCZ][^MCZ]*/g)!;
  const at = c[1]!.match(/-?[\d.]+/g)!.slice(4).join(' ');
  return `M${(H.m[0] + H.m[1]) / 2} 6L${at}${c.slice(2, -3).join('')}Z`;
}

function arm(out: Shape[], part: string, s: XY, q: { e: XY; w: XY; hand: HandName; turn: number; size: number; rim: number; over: boolean; free?: boolean | undefined }) {
  const [e, w] = q.free ? [q.e, q.w] : bones(s, q.e, q.w);
  const u = unit(w[0] - e[0], w[1] - e[1]);
  const v: XY = [-u[1], u[0]];
  const reach = Math.hypot(w[0] - e[0], w[1] - e[1]);
  const c: XY = [e[0] + u[0] * Math.min(92, reach * 0.42), e[1] + u[1] * Math.min(92, reach * 0.42)];
  const R = 92;
  const T = tube(s, e, c, [104, 110, 114, R], [add(c, v, R, u, -4), add(c, v, 0, u, 30), add(c, v, -R, u, -4)]);
  out.push({ part, d: shape(T.d), fill: INK.cream });
  // folds: rings of cloth pushed up the arm, and the crease inside the elbow
  const { side, a, n } = T;
  const mid = (t: number): XY => [s[0] + (e[0] - s[0]) * t, s[1] + (e[1] - s[1]) * t];
  const m = mid(0.72);
  out.push({ part, d: brush([add(m, n, side * 106, a, 10), add(m, n, side * 58, a, -22), add(m, n, -side * 8, a, -30)], [2, 10, 2]), fill: INK.fold });
  out.push({ part, d: brush([add(c, v, side * 100, u, -30), add(c, v, side * 44, u, -52), add(c, v, -side * 30, u, -48)], [2, 11, 2]), fill: INK.fold });
  // where the arm passes in front of him, the edge it draws on his shirt
  if (q.over) {
    const h = mid(0.12);
    const k = mid(0.6);
    out.push({ part, d: brush([add(h, n, -side * 84), add(mid(0.36), n, -side * 101), add(k, n, -side * 100)], [2, 8, 2]), fill: INK.fold });
  }
  // the rolled cuff, open: its lip, the dark inside, the forearm coming out of it
  const ell = (rx: number, ry: number, k: number): Pt[] => {
    const o: XY = [c[0] + u[0] * k, c[1] + u[1] * k];
    return [add(o, v, rx), add(o, v, rx * 0.72, u, ry * 0.72), add(o, u, ry), add(o, v, -rx * 0.72, u, ry * 0.72), add(o, v, -rx), add(o, v, -rx * 0.72, u, -ry * 0.72), add(o, u, -ry), add(o, v, rx * 0.72, u, -ry * 0.72)];
  };
  out.push({ part, d: shape(ell(R + 7, 32, 4)), fill: INK.roll });
  out.push({ part, d: shape(ell(R - 9, 22, 7)), fill: INK.inside });
  const cut = out.length;
  const H = HANDS[q.hand];
  const k = Math.abs(q.size) * 0.94;
  const hw = ((H.m[1] - H.m[0]) / 2) * k;
  const up = v[1] > 0 ? -1 : 1; // the light comes from above: the dark of the cuff shows below the arm
  const b: XY = [c[0] + v[0] * 9 * up, c[1] + v[1] * 9 * up];
  const L = Math.hypot(w[0] - b[0], w[1] - b[1]);
  const fat = Math.max(60, Math.min(68, hw * 1.05));
  const wr = hw;
  const deg = (Math.atan2(u[1], u[0]) * 180) / Math.PI + 90 + q.turn;
  const t = `translate(${f(w[0])} ${f(w[1])}) rotate(${f(deg)}) scale(${f(Math.sign(q.size) * k * 100) / 100} ${f(k * 100) / 100}) translate(${f(-(H.m[0] + H.m[1]) / 2)} 0)`;
  // where skin meets skin the hand keeps a line of its own, under the wrist so it never cuts it
  if (q.rim) out.push({ part: `${part}-hand`, d: H.s, fill: INK.crease, m: t, line: 9 });
  const skin = H.join
    ? shape(oneSkin(H.s, (H.m[0] + H.m[1]) / 2, w, u, v, b, L, fat, wr, deg, k, Math.sign(q.size)))
    : shape([
      add(b, v, fat, u, 4), add(b, v, fat * 1.0, u, L * 0.3), add(w, v, wr, u, -14), add(w, v, wr * 0.62, u, wr * 0.62), add(w, u, wr * 0.84),
      add(w, v, -wr * 0.62, u, wr * 0.62), add(w, v, -wr, u, -14), add(b, v, -fat * 1.0, u, L * 0.3), add(b, v, -fat, u, 4), add(b, v, -fat * 0.6, u, -9), add(b, u, -14), add(b, v, fat * 0.6, u, -9),
    ]);
  out.push({ part, d: skin, fill: INK.skin });
  out.push({ part: `${part}-hand`, d: H.join ? fingers(H) : H.s, fill: INK.skin, m: t, rule: 'evenodd' });
  if (H.d) out.push({ part: `${part}-hand`, d: H.d, fill: INK.turn, m: t });
  if (H.c) out.push({ part: `${part}-hand`, d: H.c, fill: INK.crease, m: t, rule: 'evenodd' });
  return { deg, k, H, w, cut };
}

const SHOE = '-226,-8r9 -160,-42 -98,-78 -64,-106c -52,-78 -22,-62 20,-66 56,-94c 72,-62 76,-30 70,0r5 12,5r4 4,-8 -22,-6 -72,4 -150,7';

/** The far foot points left, the near one right: he stands like someone about to bow. (A lifted foot hangs from its own shin.) */
function leg(out: Shape[], part: string, h: XY, foot: Foot, near: boolean, shade: string) {
  const [x, y, r] = foot;
  const to = near && foot.length === 3 ? -1 : 1;
  const ank = rot(to * 6, -112, r);
  const a: XY = [x + ank[0], y + ank[1]];
  const k: XY = foot.length === 5 ? [foot[3], foot[4]] : [(h[0] + a[0]) / 2, (h[1] + a[1]) / 2];
  const u = unit(a[0] - k[0], a[1] - k[1]);
  const v: XY = [-u[1], u[0]];
  const reach = Math.hypot(a[0] - k[0], a[1] - k[1]);
  const c: XY = [k[0] + u[0] * (reach - 26), k[1] + u[1] * (reach - 26)];
  const in_ = rot(to * 2, 60, r);
  out.push({ part, d: brush([add(c, u, -24), add(a, u, 4), p(a[0] + in_[0], a[1] + in_[1])], [106, 98, 104]), fill: INK.sock });
  out.push({ part, d: shape(SHOE), fill: INK.shoe, m: `translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${to} 1)` });
  const end = [{ ...add(c, v, 80, u, 0), c: true, r: 9 }, add(c, v, 0, u, 10), { ...add(c, v, -80, u, 0), c: true, r: 9 }];
  const d = shape(foot.length === 3
    // standing: one long tapering line from the hip to the hem
    ? [p(h[0] - 138, h[1], true), add(k, v, 114, u, 0), ...end, add(k, v, -114, u, 0), p(h[0] + 138, h[1], true)]
    : tube(h, k, c, [132, 124, 104, 80], end).d);
  out.push({ part, d, fill: INK.plum });
  out.push({ part, d: shade, fill: INK.plum2, clip: d });
}

function head(q: Pose, tf: string): { back: Shape[]; front: Shape[] } {
  const o = clamp(q.open, 0, 1.15);
  const s = q.smile;
  const w = q.mw;
  const jaw = 92 * o;
  const back: Shape[] = [];
  const front: Shape[] = [];
  const fall = (x: number, y: number) => clamp((y - 690) / 200) * clamp((720 - x) / 220);
  /** head outline points; the hair follows the head late (sway), the jaw drops from the ear */
  const G = (src: string, k = 0): Pt[] =>
    points(src).map((t) => {
      let x = t.x * 1.5 + 40;
      let y = t.y * 1.5 - 70;
      if (k === 1) {
        const a = Math.max(0, (x - 600) / 560);
        const b = Math.max(0, (240 - y) / 300);
        x += q.sway * 34 * b;
        y += q.sway * (56 * a * a - 10 * b);
      }
      if (k === 2) {
        const j = fall(x, y);
        x -= jaw * 0.16 * j;
        y += jaw * j;
      }
      return { ...t, x, y };
    });
  const J = (x: number, y: number, c = false) => {
    const j = fall(x, y);
    return p(x - jaw * 0.16 * j, y + jaw * j, c);
  };
  const B = (d: string, fill: string, extra: Partial<Shape> = {}) => back.push({ part: 'hair', d, fill, m: tf, ...extra });
  const F = (part: string, d: string, fill: string, extra: Partial<Shape> = {}) => front.push({ part, d, fill, m: tf, ...extra });

  B(shape(G('150,425c 80,420 -20,400 -30,330 -14,285 38,272c 2,255 -30,210 -10,160 28,124c 26,170 50,210 86,234c 44,170 54,86 124,30 200,-4 308,10c 250,20 232,60 244,96 282,118 330,94 396,50 470,36 542,60 572,120 564,180 542,224c 556,206 582,186 640,172 720,192 768,258 740,350c 732,308 694,292 662,302 676,360 654,438 604,498 548,542c 560,600 520,636 464,628 430,622 396,600 372,560c 300,500', 1)), INK.hair);
  B(brush(G('128,170 160,96 226,56', 1), [2, 15, 2]), INK.shine);
  B(brush(G('282,150 360,120 440,92 512,124', 1), [2, 15, 16, 2]), INK.shine);
  B(brush(G('430,262 500,304 520,400 480,536', 1), [2, 15, 16, 2]), INK.shine);
  B(brush(G('590,232 650,214 704,262', 1), [2, 12, 2]), INK.shine);
  B(brush(G('16,330 40,366 96,390', 1), [2, 12, 2]), INK.shine);

  // ear and hoop
  F('head', shape(G('402,430 440,380 484,410 478,470 446,508 410,500')), INK.skin);
  F('head', brush(G('428,452 434,420 458,410 466,432 452,456'), [2, 11, 12, 10, 2]), INK.turn);
  const swing = `${tf} rotate(${f(-q.sway * 14 - q.hr * 0.6 + q.ear)} 704 678)`;
  F('head', oval(704, 720, 44, 46) + oval(702, 716, 25, 27, true), INK.gold, { m: swing, rule: 'evenodd' });
  F('head', brush('741,718 732,746 704,757 678,746', [2, 15, 17, 2]), INK.gold2, { m: swing });
  F('head', shape(G('250,206c 218,244 200,290 192,360 172,392 148,440 118,500 66,592 78,650 160,690 280,680 360,600 392,480 388,350 414,268 388,206 336,184 286,190', 2)), INK.skin);
  F('beard', shape(G('398,372 412,430 404,500 390,570 340,640 230,692 100,697 28,664 4,610 36,556 104,526c 74,580 78,628 118,640 180,654 258,640 316,592 362,520 376,450 384,398', 2)), INK.beard);

  // mouth: a lower lip under the moustache when shut; teeth and tongue seen through the opening
  const ml = 344 - 76 * w;
  const mr = 356 + 92 * w;
  const yl = 738 - 6 * s;
  const yr = 730 - 24 * s;
  if (o < 0.05) {
    F('mouth', shape([p(ml + 16, yl - 2, true), p(350, 706), p(mr - 4, yr, true), p(mr - 40 * w, 776 + 12 * s), p(338, 790 + 8 * s), p(ml + 48 * w, 776 + 8 * s)]), INK.lip);
  } else {
    const through = shape([p(ml, yl - 14, true), p(352, 704), p(mr + 10, yr - 14, true), p(mr - 20, yr + 96 * o), p(336, 752 + 190 * o), p(ml + 6, yl + 112 * o)]);
    F('mouth', through, INK.mouth);
    F('mouth', shape([p(ml - 20, 660, true), p(mr + 30, 650, true), p(mr + 30, yr + 30 * o + 6, true), p(352, 752 + 34 * o), p(ml - 20, yl + 34 * o + 6, true)]), INK.white, { clip: through });
    F('mouth', shape([p(ml - 20, yl + 136 * o), p(312, 742 + 112 * o), p(mr + 6, yr + 150 * o), p(360, 890 + 170 * o)]), INK.lip, { clip: through });
  }
  F('beard', shape([J(298, 832), J(326, 820), J(354, 832), J(344, 858), J(322, 890, true), J(304, 858)]), INK.beard);

  // An eye is one opening between two corners. The lash is the edge of the upper lid itself, so it
  // hugs the white at every height; it thickens away from the nose (side: 1 right, -1 left) and flicks out.
  const eye = (cx: number, cy: number, rx: number, ry: number, L: number, W: number, pr: number, side: 1 | -1, wide: number, flick: XY) => {
    // lids meet above the bottom of the socket; a raised lower lid turns the shut eye into a smile
    const low = cy + ry * (1 - 2 * W - Math.max(0, L - 0.5) * 0.9 * (1 - W));
    const top = Math.min(low, cy - ry * (1 - 2 * L));
    const at = (m: number, t: number): XY => [cx - side * rx * Math.cos(t), cy + (m - cy) * Math.sin(t)];
    const Q = Math.PI / 4;
    const inner = p(...at(cy, 0), true);
    const outer = p(...at(cy, 4 * Q), true);
    const arc = (m: number) => [1, 2, 3].map((k) => p(...at(m, k * Q)));
    F('eyes', shape([inner, ...arc(cy - ry * 1.07), outer, ...arc(top).reverse()]), INK.lid);
    if (low - top > 4) {
      const hole = shape([inner, ...arc(top), outer, ...arc(low).reverse()]);
      const x = cx + q.px * rx * 0.62;
      const y = cy + q.py * ry * 0.7;
      F('eyes', hole, INK.white);
      F('eyes', oval(x, y, pr * q.ps, pr * 1.32 * q.ps), INK.ink, { clip: hole });
      F('eyes', oval(x + pr * 0.32, Math.max(y - pr * 0.55, top + pr * 0.62), pr * 0.27, pr * 0.27), INK.white, { clip: hole });
    }
    const up = 0.62 + 0.28 * clamp((cy - top) / ry);
    const off = (k: number, w: number): Pt => {
      const v = at(top, k * Q);
      const tx = side * rx * Math.sin(k * Q);
      const ty = (top - cy) * Math.cos(k * Q);
      const l = Math.hypot(tx, ty) || 1;
      return p(v[0] + (side * ty * w) / l, v[1] - (side * tx * w) / l);
    };
    const o = at(cy, 4 * Q);
    const n = at(cy, 0);
    const down = clamp((top - cy) / (ry * 0.3));
    const turn = (deg: number) => ((side > 0 ? deg : 180 - deg) * Math.PI) / 180;
    F('eyes', shape([
      p(n[0] - side * 5, n[1] + 3, true),
      off(1, wide * 0.6 * up), off(2, wide * 0.9 * up), off(3, wide * up),
      // (a lid that comes down past the corners carries the flick on its own curve)
      ...(down ? [p(o[0] - side, o[1] - 5 * down)] : []),
      { x: o[0] + side * flick[0], y: o[1] + flick[1] - 3 * down, c: true, i: turn(down ? -22 : 8), o: turn(158 - 8 * down) },
      p(o[0] - side * (1 - 5 * down), o[1] + 6 + down, !down),
      off(3, -wide * (1 - up)), off(2, -wide * 0.9 * (1 - up)), off(1, -wide * 0.6 * (1 - up)),
    ]), INK.ink);
  };
  eye(376, 466, 33, 49, clamp(q.lidF), clamp(q.lowF), 15, -1, 14, [11, -5]);
  eye(500, 464, 53, 55, clamp(q.lidN), clamp(q.lowN), 19, 1, 19, [23, -9]);

  F('nose', shape('448,400 428,452 366,512 286,556 238,606 252,660 320,673 392,664 444,672 488,638 480,586 454,536 456,470 460,420'), INK.nose);
  F('nose', shape('274,594 290,573 320,571 318,592 292,611'), INK.noseLight);
  F('nose', brush('426,642 452,608 476,632', [2, 13, 3]), INK.beard);
  // forelock, then the brows over it: they are what speaks
  F('hair', brush(G('404,146 354,158 308,182 285,212 291,236 311,240'), [110, 82, 54, 38, 27, 2]), INK.hair);
  F('brows', brush([p(464, 392 - q.brN * 40 + q.brNt * 26), p(502, 348 - q.brN * 40 + q.brNt * 10), p(566, 336 - q.brN * 40 - q.brNt * 10), p(634, 390 - q.brN * 30 - q.brNt * 26)], [34, 50, 45, 2]), INK.ink);
  F('brows', brush([p(412, 386 - q.brF * 40 + q.brFt * 24), p(388, 346 - q.brF * 44 + q.brFt * 8), p(354, 338 - q.brF * 44 - q.brFt * 8), p(322, 376 - q.brF * 30 - q.brFt * 20)], [28, 40, 33, 2]), INK.ink);
  const n = q.stN;
  const z = q.stF;
  F('stache', brush([p(394, 690), p(316, 706), p(224, 716 - z * 10), p(146, 684 - z * 26), p(110, 616 - z * 34), p(146, 566 - z * 30)], [60, 76, 56, 33, 19, 2]), INK.ink);
  F('stache', brush([p(368, 690), p(458, 702), p(544, 742 - n * 8), p(636, 722 - n * 26), p(680, 656 - n * 36), p(646, 608 - n * 30)], [60, 80, 62, 36, 21, 2]), INK.ink);
  return { back, front };
}

/** The hem of the apron: scallops along a sagging line. */
function hem(a: XY, b: XY, sag: number, n: number): Pt[] {
  const at = (t: number): XY => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)];
  const o: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const s = at(i / n);
    const m = at((i + 0.5) / n);
    o.push(p(s[0], s[1], true), p(m[0], m[1] + 17));
  }
  o.push(p(b[0], b[1], true));
  return o;
}

const HIP = 1420;
/** The head against the body: three of them make him, hair included. */
const HEAD = 0.57;

export interface Placed {
  shapes: Shape[];
  /** where things ended up, for the scene and for what follows them */
  head: XY;
  tilt: number;
  /** each forearm with its hand, to put something between it and him: `at` turns the hand's own units into the canvas */
  far: Held;
  near: Held;
}
export interface Held {
  shapes: readonly Shape[];
  /** where the arm hangs from */
  from: XY;
  deg: number;
  at: (x: number, y: number) => XY;
}

/** One line of action: the hips shift, the spine leans, the shoulders tip, the belly keeps its volume. */
export function spine(q: Pose): (x: number, y: number) => XY {
  const a0 = (q.sh * Math.PI) / 180;
  return (x, y) => {
    const t = (HIP - y) / 580;
    const u = clamp(t, 0, 1.25);
    let X = 790 + (x - 790) * (1 - q.str * 0.07);
    let Y = HIP - (HIP - y) * (1 + q.str * 0.12);
    X += q.hip * 70 * Math.sin((Math.min(1, Math.max(0, 1 - Math.abs(t - 0.25) / 1.1)) * Math.PI) / 2) + q.lean * 95 * u * u;
    const a = a0 * Math.min(1, u * u);
    const dx = X - 800;
    const dy = Y - 960;
    X = 800 + dx * Math.cos(a) - dy * Math.sin(a) * 0.6;
    Y = 960 + dx * Math.sin(a) + dy * Math.cos(a);
    if (t < 0.35) X += q.swing * 46 * (1 - (t + 0.1) / 0.45);
    return [X, Y + q.sink];
  };
}
const FAR: XY = [622, 806];
const NEAR: XY = [1030, 800];
/** Where the arms leave the body: far and near. */
export function shoulders(q: Pose): readonly [XY, XY] {
  const W = spine(q);
  return [W(...FAR), W(...NEAR)];
}

/**
 * The box a standing Ramiro is placed by, the same in every performance: the floor is
 * its lower edge and the room above him is for raised hands. Wide gestures reach out of
 * its sides, so his feet and his size never change with the gesture.
 */
export const FRAME = { x: 60, y: -50, w: 1380, h: 1900 } as const;

/**
 * `free`: elbows exactly where the pose says, for a drawing that works towards us with its bones
 * foreshortened. Who asks for it answers for the anatomy (scripts/brand/kitchen.js does).
 */
export function figure(over: Partial<Pose> = {}, opt: { shadow?: string; free?: boolean } = {}): Placed {
  const q: Pose = { ...REST, ...over };
  const b = q.breath * 10;
  const W = spine(q);
  const T = (src: string | readonly Pt[], tail = 0): Pt[] =>
    (typeof src === 'string' ? points(src) : src).map((t) => {
      const v = W(t.x, t.y);
      const k = tail ? clamp((t.y - 1060) / 300) : 0;
      return { ...t, x: v[0] - (t.x < 620 && t.y < HIP - 40 ? b * 0.8 : 0) + k * k * tail, y: v[1] - (t.y < 1100 ? b * 0.5 : 0) };
    });
  const out: Shape[] = [];
  const S = (part: string, d: string, fill: string) => out.push({ part, d, fill });

  const hb = W(925, 712);
  const hx = hb[0] + q.hx;
  const hy = hb[1] - 14 + q.hy - b * 0.6;
  const tilt = q.hr + q.lean * 4 + q.sh * 0.3;
  const H = head(q, `translate(${f(hx)} ${f(hy)}) rotate(${f(tilt)}) scale(${HEAD}) translate(-600 -925)`);

  if (opt.shadow) S('shadow', oval((q.lf[0] + q.rf[0]) / 2 - 20, 1846, 330 + Math.abs(q.rf[0] - q.lf[0]) * 0.3, 20), opt.shadow);
  if (q.burst > 0.02) {
    const g = q.burst;
    for (const [a, r, l, w] of [[-52, 150, 62, 24], [-26, 160, 84, 27], [0, 164, 98, 29], [26, 160, 84, 27], [52, 150, 62, 24]] as const) {
      const at = (x: number, y: number): Pt => {
        const v = rot(x, -y, a + q.bd);
        return p(q.bx + v[0], q.by + v[1], true);
      };
      const from = r * (0.72 + 0.28 * g);
      out.push({ part: 'burst', d: shape([at(0, from), { ...at(-w * 0.5 * g, from + l * g), r: 5 }, { ...at(w * 0.5 * g, from + l * g), r: 5 }]), fill: INK.sock });
    }
  }
  // the apron's bow, behind: a loop and two tails
  const tl = q.tail * 40;
  S('bow', shape(T('1070,1068c 1130,1030 1200,1012 1264,1030 1286,1064 1262,1100 1238,1128r8 1170,1108 1100,1092c', tl * 0.6)), INK.olive);
  S('bow', shape(T('1074,1078c 1150,1130 1210,1230 1244,1318r6 1158,1382r6 1140,1280 1106,1180 1070,1110c', tl)), INK.olive);
  S('bow', shape(T('1066,1090c 1104,1190 1126,1290 1132,1400r6 1090,1414r6 1086,1300 1076,1200 1056,1120c', tl * 0.8)), INK.olive2);
  const edge = T(hem([420, 1398], [1116, 1452], 62, 13));
  const shade = shape([...T('380,1300c'), ...edge.filter((t) => t.c).map((t) => p(t.x, t.y + 44)), ...T('1160,1300c')]);
  leg(out, 'leg-far', [604 + q.hip * 50, HIP - 30 + q.sink], q.lf, false, shade);
  leg(out, 'leg-near', [936 + q.hip * 50, HIP - 20 + q.sink], q.rf, true, shade);
  out.push(...H.back);

  const farArm: Shape[] = [];
  const A = arm(farArm, 'arm-far', W(...FAR), { e: q.fe, w: q.fw, hand: q.fh, turn: q.fr, size: q.fz, rim: q.fo, over: !q.fb, free: opt.free });
  const sweet: Shape[] = [];
  if (q.sweet) {
    const at = SEAT[q.fh] ?? [0, -120];
    const mid = (A.H.m[0] + A.H.m[1]) / 2;
    const o = rot((at[0] - mid) * A.k * Math.sign(q.fz || 1), at[1] * A.k, A.deg);
    const m = `translate(${f(A.w[0] + o[0])} ${f(A.w[1] + o[1])}) rotate(${f(q.sr)}) scale(${f(q.sweet * 100) / 100})`;
    for (const s of ALFAJOR) sweet.push({ part: 'alfajor', d: s.d, fill: s.fill, m });
  }
  if (q.fb) out.push(...farArm, ...sweet);

  const near: Shape[] = [];
  const N = arm(near, 'arm-near', W(...NEAR), { e: q.ne, w: q.nw, hand: q.nh, turn: q.nr, size: q.nz, rim: q.no, over: q.nf >= 0, free: opt.free });
  if (q.nf < 0) out.push(...near);
  // the trunk, shoulders to waist
  S('shirt', shape(T('800,704c 712,702 630,706 566,750 536,840 530,940 548,1060c 1086,1060c 1104,980 1112,880 1096,770 1050,706 980,698c')), INK.cream);
  // neck and collar
  const nk = (dx: number, dy: number): Pt => p(hx + dx, hy + dy, true);
  S('neck', shape([nk(-96, -40), nk(62, -130), ...T('984,716c 940,770 850,772 806,722c')]), INK.turn);
  S('collar', shape(T('792,704c 770,730 760,766r10 806,790 846,800r10 868,776 878,750c 840,742 812,726')), INK.white);
  S('collar', shape(T('990,690c 962,730 920,748 872,750c 892,778 918,798r10 968,780 1010,750 1030,722r10 1014,700')), INK.white);
  S('shirt', oval(...W(864, 836), 12, 13), INK.plum);
  // apron: one belly from the waist to the hem, then the bib and its two straps
  S('apron', shape([...T('534,990c 456,1080 404,1200 402,1310'), ...edge, ...T('1112,1300 1104,1130 1090,1000c 960,1030 700,1030')]), INK.olive);
  S('apron', shape(T('700,716c 696,790 662,880 610,950 534,1006c 640,1030 960,1034 1092,1016c 1096,930 1084,830 1040,718c 992,704c 1008,760 1010,812 1000,866c 920,884 830,882 764,858c 760,810 756,760 758,706c')), INK.olive);
  // the cloth tied over it: across the waist, then down around the belly
  S('waist', shape(T('532,1000c 690,1020 920,1026 1091,1010c 1098,1060 1100,1120c 1000,1150 880,1160 740,1196 600,1250 500,1320 424,1398c 406,1360 403,1300c 450,1216 560,1160 690,1126 756,1096 770,1064 730,1036 640,1016')), INK.cream);
  S('apron', brush(T('1078,1170 1092,1260 1090,1390'), [2, 13, 2]), INK.olive2);
  const tw = q.tail * 26;
  S('towel', shape(T('980,1022c 1086,1018c 1100,1110 1108,1220 1112,1316r6 1060,1334 1020,1332r6 1000,1200', tw)), INK.cream);
  S('towel', shape(T('994,1022c 1036,1021c 1044,1110 1024,1180 1050,1250 1064,1333c 1020,1334r4 1004,1260 976,1190 992,1110', tw)), INK.pink);
  S('towel', shape(T('898,1024c 990,1023c 992,1110 972,1200 1004,1300 1018,1402r6 950,1410 880,1386 806,1348r6 856,1240 884,1130', tw)), INK.cream);
  S('towel', shape(T('898,1024c 944,1024c 950,1100 914,1170 916,1250 900,1330 884,1392c 846,1374 806,1348r6 856,1240 884,1130', tw)), INK.pink);
  S('towel', brush(T('1006,1150 1002,1250 1016,1360', tw), [2, 7, 2]), INK.fold);
  S('apron', oval(...W(726, 868), 22, 22), INK.gold);
  S('apron', oval(...W(1046, 866), 22, 22), INK.gold);

  // in front of him: the sleeves pass under the beard, and only a hand that touches his face goes over it
  if (!q.fb) out.push(...(q.fo ? farArm.slice(0, A.cut) : [...farArm, ...sweet]));
  if (q.nf >= 0) out.push(...(q.nf ? near.slice(0, N.cut) : near));
  out.push(...H.front);
  if (!q.fb && q.fo) out.push(...farArm.slice(A.cut), ...sweet);
  if (q.nf > 0) out.push(...near.slice(N.cut));
  const held = (list: readonly Shape[], a: typeof A, size: number, from: XY): Held => ({
    from,
    shapes: list.slice(a.cut),
    deg: a.deg,
    at: (x, y) => {
      const o = rot((x - (a.H.m[0] + a.H.m[1]) / 2) * a.k * Math.sign(size || 1), y * a.k, a.deg);
      return [a.w[0] + o[0], a.w[1] + o[1]];
    },
  });
  return { shapes: out, head: [hx, hy], tilt, far: held(farArm, A, q.fz, W(...FAR)), near: held(near, N, q.nz, W(...NEAR)) };
}

/** Where an alfajor sits in each hand that can hold one, in the hand's own units. */
const SEAT: Partial<Record<HandName, XY>> = { invite: [-52, -168], hold: [-20, -196], pinch: [60, -290], open: [0, -200] };

/** The figure as SVG groups, one per part, ready to be a master or an editable layer. */
export function markup(shapes: readonly Shape[], id = 'r'): string {
  let html = '';
  let part = '';
  let n = 0;
  for (const s of shapes) {
    if (s.part !== part) html += `${part ? '</g>' : ''}<g id="${(part = s.part)}">`;
    let clip = '';
    if (s.clip) {
      html += `<clipPath id="${id}${++n}"><path d="${s.clip}"/></clipPath>`;
      clip = ` clip-path="url(#${id}${n})"`;
    }
    const paint = s.line ? `fill="none" stroke="${s.fill}" stroke-width="${s.line}" stroke-linejoin="round"` : `fill="${s.fill}"`;
    html += `<path d="${s.d}" ${paint}${s.rule ? ' fill-rule="evenodd"' : ''}${s.m ? ` transform="${s.m}"` : ''}${clip}/>`;
  }
  return html + (part ? '</g>' : '');
}
