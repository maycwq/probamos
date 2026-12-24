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
  cream: '#ffe8cb', far: '#f8d6b2', roll: '#fff4e2', fold: '#cf9270',
  olive: '#5d6441', olive2: '#454c33', olive3: '#757d55', pink: '#f77489',
  sock: '#fcba5b', sock2: '#e0953a', plum: '#662e51', plum2: '#4d1c3f', shoe: '#351e30',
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
  // near arm: elbow, wrist, hand, its turn and size (negative mirrors it), drawn over the head, outlined where skin meets skin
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
  lf: [560, 1840, 0], rf: [930, 1840, 0],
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

function arm(out: Shape[], part: string, s: XY, q: { e: XY; w: XY; hand: HandName; turn: number; size: number; far: boolean; rim: number }) {
  const { e, w } = q;
  const u = unit(w[0] - e[0], w[1] - e[1]);
  const v: XY = [-u[1], u[0]];
  const reach = Math.hypot(w[0] - e[0], w[1] - e[1]);
  const c: XY = [e[0] + u[0] * Math.min(92, reach * 0.42), e[1] + u[1] * Math.min(92, reach * 0.42)];
  const cloth = q.far ? INK.far : INK.cream;
  const R = 88;
  const T = tube(s, e, c, [104, 128, 126, R], [add(c, v, R, u, -4), add(c, v, 0, u, 30), add(c, v, -R, u, -4)]);
  out.push({ part, d: shape(T.d), fill: cloth });
  // folds: the bands of cloth pushed up the arm, and the crease of the elbow
  const { side, a, n } = T;
  const mid = (t: number): XY => [s[0] + (e[0] - s[0]) * t, s[1] + (e[1] - s[1]) * t];
  const m = mid(0.74);
  out.push({ part, d: brush([add(m, n, side * 122, a, 6), add(m, n, side * 62, a, -34), add(m, n, -side * 18, a, -38)], [2, 13, 2]), fill: INK.fold });
  out.push({ part, d: brush([add(c, v, side * 94, u, -26), add(c, v, side * 40, u, -52), add(c, v, -side * 34, u, -46)], [2, 14, 2]), fill: INK.fold });
  const i = add(e, T.out, -44);
  out.push({ part, d: brush([i, add([i.x, i.y], n, side * 34, a, -30), add([i.x, i.y], n, side * 74, a, -40)], [2, 10, 2]), fill: INK.fold });
  // the rolled cuff, open: its lip, the dark inside, the forearm coming out of it
  const ell = (rx: number, ry: number, k: number): Pt[] => {
    const o: XY = [c[0] + u[0] * k, c[1] + u[1] * k];
    return [add(o, v, rx), add(o, v, rx * 0.72, u, ry * 0.72), add(o, u, ry), add(o, v, -rx * 0.72, u, ry * 0.72), add(o, v, -rx), add(o, v, -rx * 0.72, u, -ry * 0.72), add(o, u, -ry), add(o, v, rx * 0.72, u, -ry * 0.72)];
  };
  out.push({ part, d: shape(ell(R + 7, 32, 4)), fill: INK.roll });
  out.push({ part, d: shape(ell(R - 9, 22, 7)), fill: INK.inside });
  const H = HANDS[q.hand];
  const k = Math.abs(q.size) * 0.94;
  const hw = ((H.m[1] - H.m[0]) / 2) * k;
  const up = v[1] > 0 ? -1 : 1; // the light comes from above: the dark of the cuff shows below the arm
  const b: XY = [c[0] + v[0] * 9 * up, c[1] + v[1] * 9 * up];
  const L = Math.hypot(w[0] - b[0], w[1] - b[1]);
  const fat = Math.max(62, Math.min(70, hw * 1.05));
  const wr = hw;
  const deg = (Math.atan2(u[1], u[0]) * 180) / Math.PI + 90 + q.turn;
  const t = `translate(${f(w[0])} ${f(w[1])}) rotate(${f(deg)}) scale(${f(Math.sign(q.size) * k * 100) / 100} ${f(k * 100) / 100}) translate(${f(-(H.m[0] + H.m[1]) / 2)} 0)`;
  // where skin meets skin the hand keeps a line of its own, under the wrist so it never cuts it
  if (q.rim) out.push({ part: `${part}-hand`, d: H.s, fill: INK.crease, m: t, line: 9 });
  out.push({
    part,
    d: shape([
      add(b, v, fat, u, 4), add(b, v, fat * 1.0, u, L * 0.3), add(w, v, wr, u, -14), add(w, v, wr * 0.62, u, wr * 0.62), add(w, u, wr * 0.84),
      add(w, v, -wr * 0.62, u, wr * 0.62), add(w, v, -wr, u, -14), add(b, v, -fat * 1.0, u, L * 0.3), add(b, v, -fat, u, 4), add(b, v, -fat * 0.6, u, -9), add(b, u, -14), add(b, v, fat * 0.6, u, -9),
    ]),
    fill: INK.skin,
  });
  out.push({ part: `${part}-hand`, d: H.s, fill: INK.skin, m: t, rule: 'evenodd' });
  if (H.d) out.push({ part: `${part}-hand`, d: H.d, fill: INK.turn, m: t });
  if (H.c) out.push({ part: `${part}-hand`, d: H.c, fill: INK.crease, m: t, rule: 'evenodd' });
  return { deg, k, H };
}

function leg(out: Shape[], part: string, h: XY, foot: Foot, near: boolean, sink: number) {
  const [x, y, r] = foot;
  const ank = rot(8, -112, r);
  const a: XY = [x + ank[0], y + ank[1]];
  const k: XY = foot.length === 5 ? [foot[3], foot[4]] : [h[0] * 0.55 + a[0] * 0.45 - 6 - Math.max(0, sink) * (near ? 0.35 : 0.6), (h[1] + a[1]) / 2];
  const u = unit(a[0] - k[0], a[1] - k[1]);
  const v: XY = [-u[1], u[0]];
  const reach = Math.hypot(a[0] - k[0], a[1] - k[1]);
  const c: XY = [k[0] + u[0] * (reach - 34), k[1] + u[1] * (reach - 34)];
  out.push({ part, d: brush([add(c, u, -24), add(a, u, -4), p(a[0] + rot(2, 42, r)[0], a[1] + rot(2, 42, r)[1])], [70, 58, 56]), fill: near ? INK.sock : INK.sock2 });
  out.push({ part, d: shape('-182,-7r9 -132,-36 -74,-60 -38,-96 4,-86 44,-94r8 62,-62 64,-30 56,0r5 18,0r4 12,-17 -22,-13 -58,0r6 -122,5'), fill: INK.shoe, m: `translate(${f(x)} ${f(y)}) rotate(${f(r)})` });
  const end = [{ ...add(c, v, 74, u, -2), r: 10 }, add(c, v, 0, u, 12), { ...add(c, v, -74, u, -2), r: 10 }];
  if (foot.length === 3) {
    // standing: one long line from the hip, a little full at the knee
    const s = near ? 1 : 0.94;
    out.push({ part, d: shape([p(h[0] - 126 * s, h[1], true), add(k, v, 100 * s, u, 6), ...end, add(k, v, -98 * s, u, 0), p(h[0] + 124 * s, h[1], true)]), fill: near ? INK.plum : INK.plum2 });
    return;
  }
  const T = tube(h, k, c, [122, 112, 96, 74], end);
  out.push({ part, d: shape(T.d), fill: near ? INK.plum : INK.plum2 });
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

export interface Placed {
  shapes: Shape[];
  /** where things ended up, for the scene and for what follows them */
  head: XY;
  tilt: number;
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
const FAR: XY = [600, 916];
const NEAR: XY = [996, 912];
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

export function figure(over: Partial<Pose> = {}, opt: { shadow?: string } = {}): Placed {
  const q: Pose = { ...REST, ...over };
  const b = q.breath * 10;
  const W = spine(q);
  const T = (src: string | readonly Pt[], tail = 0): Pt[] =>
    (typeof src === 'string' ? points(src) : src).map((t) => {
      const v = W(t.x, t.y);
      const k = tail ? clamp((t.y - 1130) / 260) : 0;
      return { ...t, x: v[0] - (t.x < 620 && t.y < HIP - 40 ? b * 0.8 : 0) + k * k * tail, y: v[1] - (t.y < 1100 ? b * 0.5 : 0) };
    });
  const out: Shape[] = [];
  const S = (part: string, d: string, fill: string) => out.push({ part, d, fill });

  const hb = W(790, 770);
  const hx = hb[0] + q.hx;
  const hy = hb[1] - 18 + q.hy - b * 0.6;
  const tilt = q.hr + q.lean * 4 + q.sh * 0.3;
  const H = head(q, `translate(${f(hx)} ${f(hy)}) rotate(${f(tilt)}) scale(.67) translate(-600 -925)`);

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
  S('bow', shape(T('1006,1140c 1070,1076 1150,1052 1204,1070 1222,1110 1186,1146 1110,1160 1030,1164c', tl * 0.6)), INK.olive);
  S('bow', shape(T('1030,1146c 1080,1112 1130,1098 1168,1102 1130,1128 1086,1144', tl * 0.6)), INK.olive2);
  S('bow', shape(T('1010,1150c 1106,1176 1180,1240 1226,1330r6 1178,1318c 1152,1366r6 1108,1280 1052,1212 1000,1184c', tl)), INK.olive);
  S('bow', shape(T('1000,1160c 1054,1212 1092,1296 1104,1392r6 1062,1366c 1022,1400r6 1012,1300 1002,1230 984,1180c', tl * 0.8)), INK.olive2);
  leg(out, 'leg-far', [626 + q.hip * 50, HIP - 10 + q.sink], q.lf, false, q.sink);
  leg(out, 'leg-near', [886 + q.hip * 50, HIP - 14 + q.sink], q.rf, true, q.sink);
  out.push(...H.back);

  const farArm: Shape[] = [];
  const A = arm(farArm, 'arm-far', W(...FAR), { e: q.fe, w: q.fw, hand: q.fh, turn: q.fr, size: q.fz, far: true, rim: q.fo });
  const sweet: Shape[] = [];
  if (q.sweet) {
    const at = SEAT[q.fh] ?? [0, -120];
    const mid = (A.H.m[0] + A.H.m[1]) / 2;
    const o = rot((at[0] - mid) * A.k * Math.sign(q.fz || 1), at[1] * A.k, A.deg);
    const m = `translate(${f(q.fw[0] + o[0])} ${f(q.fw[1] + o[1])}) rotate(${f(q.sr)}) scale(${f(q.sweet * 100) / 100})`;
    for (const s of ALFAJOR) sweet.push({ part: 'alfajor', d: s.d, fill: s.fill, m });
  }
  if (q.fb) out.push(...farArm, ...sweet);

  // shirt
  S('shirt', shape(T('612,820c 520,872 436,980 410,1110 430,1250 520,1300 760,1320 930,1290 1014,1180 1036,1060 1044,960 1002,852c 900,790 720,780')), INK.cream);
  // apron: the skirt over the belly, the bib, the straps
  S('apron', shape([...T('424,1104c 366,1180 334,1286 340,1392'), ...T(hem([352, 1446], [1096, 1404], 62, 12)), ...T('1090,1300 1070,1190 1032,1104c 800,1170 600,1160')]), INK.olive);
  S('apron', shape(T('420,1112c 446,1052 496,990 540,936 576,870 628,806c 676,820c 634,876 612,948c 660,992 770,1006 872,968c 884,920 896,866 888,806c 940,796c 950,850 938,910 926,944 980,1000 1012,1050 1032,1118c 860,1180 600,1180')), INK.olive);
  S('apron', brush(T('968,1190 1016,1270 1034,1350 1036,1430'), [2, 16, 18, 2]), INK.olive2);
  S('apron', brush(T('424,1210 388,1290 384,1370'), [2, 13, 2]), INK.olive3);
  S('shirt', oval(...W(744, 930), 12, 13), INK.plum);
  S('shirt', oval(...W(748, 974), 12, 13), INK.plum);
  // the waistcloth goes around him; the striped towel hangs from it
  S('waist', shape(T('428,1080c 590,1140 860,1142 1028,1076r8 1042,1104 1038,1130r8 860,1204 590,1206 404,1140c 410,1108')), INK.cream);
  S('waist', brush(T('452,1128 620,1172 790,1176'), [2, 9, 2]), INK.fold);
  const tw = q.tail * 26;
  S('towel', shape(T('804,1150c 940,1134c 962,1230 950,1330 972,1412r6 910,1434 854,1420 808,1436r6 782,1330 808,1240', tw)), INK.cream);
  S('towel', shape(T('804,1150c 848,1145c 856,1240 830,1330 852,1423c 808,1436r6 782,1330 808,1240', tw)), INK.pink);
  S('towel', shape(T('886,1141c 914,1138c 936,1236 918,1330 938,1426c 906,1430c 886,1330 904,1236', tw)), INK.pink);
  S('towel', brush(T('818,1186 880,1190 938,1172'), [2, 10, 2]), INK.fold);
  S('apron', oval(...W(578, 948), 21, 21), INK.gold);
  S('apron', oval(...W(904, 946), 21, 21), INK.gold);
  // neck and collar
  const nk = (dx: number, dy: number): Pt => p(hx + dx, hy + dy, true);
  S('neck', shape([nk(-86, -90), nk(76, -196), ...T('912,806c 810,872 690,862 654,806c')]), INK.turn);
  S('collar', shape(T('634,806c 720,868 850,862 936,792c 944,824 860,884 730,896 622,836c')), INK.far);
  S('collar', shape(T('662,770c 634,798 616,838r12 656,872 704,888r12 726,866 742,842c 704,812')), INK.white);
  S('collar', shape(T('906,754c 866,806 800,838 728,846c 752,874 784,888r12 850,872 910,842 952,806r12 934,776')), INK.white);

  const near: Shape[] = [];
  arm(near, 'arm-near', W(...NEAR), { e: q.ne, w: q.nw, hand: q.nh, turn: q.nr, size: q.nz, far: false, rim: q.no });
  if (!q.nf) out.push(...near);
  out.push(...H.front);
  if (!q.fb) out.push(...farArm, ...sweet);
  if (q.nf) out.push(...near);
  return { shapes: out, head: [hx, hy], tilt };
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
