import { ANATOMY, type Anatomy } from './anatomy.ts';
import type { RamiroAct } from '../Ramiro.tsx';

// Reads an official performance (flat filled paths, absolute M/L/H/V/C/Z) and
// prepares it to bend. Every point keeps its rest position; the rig adds
// displacements and returns exactly to it, so at rest the drawing is the master,
// untouched. What each shape is (hair, moustache, eye, earring, apron bow, sash)
// is read from its colour and where it sits, measured against ANATOMY.

export const OP_M = 0;
export const OP_L = 1;
export const OP_C = 2;
export const OP_Z = 3;

export interface PathModel {
  ops: Uint8Array;
  /** rest coordinates, x y pairs */
  rest: Float32Array;
  /** per point weights; null when the deformer never touches this path */
  hair: Float32Array | null;
  /** hair: unit vector from the head's centre and normalised distance, for the ripple */
  hairDir: Float32Array | null;
  stache: Float32Array | null;
  bow: Float32Array | null;
  sash: Float32Array | null;
  arms: (Float32Array | null)[];
  head: Float32Array | null;
  upper: Float32Array;
  crouch: Float32Array;
  /** part of an eye: the white (and its shade), the pupil, a glint in the pupil, or the lid we add */
  eye?: { index: number; pupil: boolean; glint?: boolean; lid?: boolean; lash?: boolean; behind?: boolean; patch?: boolean };
  /** the patch under an eye's hole: the white's colour while open, the face's while shut */
  underlay?: readonly [open: string, shut: string];
  earring?: boolean;
}

export interface EyeModel {
  cx: number;
  cy: number;
  w: number;
  h: number;
  /** the lid closes toward this line */
  lidY: number;
  /** the pupils' own centre and width: closed, they become the lid's dark line */
  pcx: number;
  pcy: number;
  pw: number;
  ph: number;
  /** where the lid comes down from: the top of the face's opening for this eye */
  top?: number;
}

export interface PoseModel {
  act: RamiroAct;
  w: number;
  h: number;
  /** the master's inner markup, cloned for each instance */
  markup: string;
  paths: PathModel[];
  anatomy: Anatomy;
  head: { cx: number; cy: number; r: number; top: number };
  eyes: EyeModel[];
  earring: { x: number; y: number; len: number } | null;
  mouth: readonly [number, number];
  /** scale of this drawing against a full-length Ramiro, so forces feel the same in a bust */
  scale: number;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function hsl(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.replace('#', '').slice(0, 6), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h, s, l];
}

type Kind = 'dark' | 'black' | 'white' | 'gold' | 'green' | 'pink' | 'light' | 'other';

function kindOf(fill: string | null): Kind {
  if (!fill || !fill.startsWith('#')) return 'other';
  const [h, s, l] = hsl(fill);
  if (l < 0.11) return 'black';
  if (l > 0.95) return 'white';
  if (l < 0.36 && (h >= 280 || h <= 20)) return 'dark';
  if (h >= 33 && h <= 50 && s > 0.75 && l > 0.45 && l < 0.8) return 'gold';
  if (h >= 50 && h <= 100 && l < 0.5) return 'green';
  if ((h >= 340 || h <= 4) && s > 0.6 && l > 0.6 && l < 0.82) return 'pink';
  if (l > 0.82) return 'light';
  return 'other';
}

function parsePath(d: string): { ops: number[]; pts: number[] } {
  const ops: number[] = [];
  const pts: number[] = [];
  const tokens = d.match(/[MLHVCZmlhvcz]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  let i = 0;
  let cmd = '';
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const tk = tokens[i]!;
    if (/[A-Za-z]/.test(tk)) {
      cmd = tk.toUpperCase();
      i++;
      if (cmd === 'Z') {
        ops.push(OP_Z);
        x = sx;
        y = sy;
        continue;
      }
    }
    if (cmd === 'M') {
      x = num();
      y = num();
      sx = x;
      sy = y;
      ops.push(OP_M);
      pts.push(x, y);
      cmd = 'L';
    } else if (cmd === 'L') {
      x = num();
      y = num();
      ops.push(OP_L);
      pts.push(x, y);
    } else if (cmd === 'H') {
      x = num();
      ops.push(OP_L);
      pts.push(x, y);
    } else if (cmd === 'V') {
      y = num();
      ops.push(OP_L);
      pts.push(x, y);
    } else if (cmd === 'C') {
      const a = [num(), num(), num(), num(), num(), num()];
      ops.push(OP_C);
      pts.push(...a);
      x = a[4]!;
      y = a[5]!;
    } else {
      i++;
    }
  }
  return { ops, pts };
}

interface Raw {
  ops: Uint8Array;
  rest: Float32Array;
  kind: Kind;
  box: [number, number, number, number];
  cx: number;
  cy: number;
}

function toD(ops: Uint8Array, rest: Float32Array) {
  let d = '';
  let pi = 0;
  for (const op of ops) {
    const count = op === OP_C ? 3 : op === OP_Z ? 0 : 1;
    d += op === OP_M ? 'M' : op === OP_L ? 'L' : op === OP_C ? 'C' : 'Z';
    for (let c = 0; c < count; c++, pi++) d += (c ? ' ' : '') + rest[pi * 2] + ' ' + rest[pi * 2 + 1];
  }
  return d;
}

/** The subpath that encloses the rest: a ring's outside. */
function outerOf(r: { ops: Uint8Array; rest: Float32Array }) {
  let best = { ops: r.ops, rest: r.rest };
  let bestArea = -1;
  let start = 0;
  let p0 = 0;
  for (let o = 0, pi = 0; o <= r.ops.length; o++) {
    const op = r.ops[o];
    if (o === r.ops.length || (op === OP_M && o > 0)) {
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (let k = p0; k < pi; k++) {
        x0 = Math.min(x0, r.rest[k * 2]!);
        x1 = Math.max(x1, r.rest[k * 2]!);
        y0 = Math.min(y0, r.rest[k * 2 + 1]!);
        y1 = Math.max(y1, r.rest[k * 2 + 1]!);
      }
      const area = (x1 - x0) * (y1 - y0);
      if (area > bestArea) {
        bestArea = area;
        best = { ops: r.ops.slice(start, o), rest: r.rest.slice(p0 * 2, pi * 2) };
      }
      start = o;
      p0 = pi;
    }
    if (op === OP_M || op === OP_L) pi += 1;
    else if (op === OP_C) pi += 3;
  }
  return best;
}

function capsule(px: number, py: number, a: readonly [number, number], b: readonly [number, number]) {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const len2 = vx * vx + vy * vy;
  const t = ((px - a[0]) * vx + (py - a[1]) * vy) / len2;
  const qx = a[0] + vx * Math.max(0, Math.min(1, t));
  const qy = a[1] + vy * Math.max(0, Math.min(1, t));
  return { t, dist: Math.hypot(px - qx, py - qy), len: Math.sqrt(len2) };
}

export function buildPose(act: RamiroAct, svgText: string): PoseModel {
  const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  const svg = doc.documentElement;
  const [, , w = 1000, h = 1000] = (svg.getAttribute('viewBox') ?? '').split(/\s+/).map(Number);
  const anatomy = ANATOMY[act];
  const elements = [...svg.querySelectorAll('path')];

  const raws: Raw[] = elements.map((el) => {
    const { ops, pts } = parsePath(el.getAttribute('d') ?? '');
    const rest = new Float32Array(pts);
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (let i = 0; i < rest.length; i += 2) {
      x0 = Math.min(x0, rest[i]!);
      x1 = Math.max(x1, rest[i]!);
      y0 = Math.min(y0, rest[i + 1]!);
      y1 = Math.max(y1, rest[i + 1]!);
    }
    const fill = el.getAttribute('fill');
    const kind = fill === 'none' ? 'other' : kindOf(fill);
    return { ops: new Uint8Array(ops), rest, kind, box: [x0, y0, x1, y1], cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  });

  // The head: hair, beard and moustache are the dark shapes that start high in the drawing.
  let hx0 = Infinity;
  let hy0 = Infinity;
  let hx1 = -Infinity;
  let hy1 = -Infinity;
  for (const r of raws) {
    if (r.kind !== 'dark' || r.box[1] > h * 0.33) continue;
    if ((r.box[2] - r.box[0]) * (r.box[3] - r.box[1]) < (w * h) / 4000) continue;
    hx0 = Math.min(hx0, r.box[0]);
    hy0 = Math.min(hy0, r.box[1]);
    hx1 = Math.max(hx1, r.box[2]);
    hy1 = Math.max(hy1, r.box[3]);
  }
  const head = { cx: (hx0 + hx1) / 2, cy: (hy0 + hy1) / 2, r: Math.max(hx1 - hx0, hy1 - hy0) / 2, top: hy0 };
  const inHead = (r: Raw) => r.cx >= hx0 && r.cx <= hx1 && r.cy >= hy0 && r.cy <= hy1 + 10;

  // Eyes: a white shape holding a near-black one.
  const eyes: EyeModel[] = [];
  const eyeOf = new Map<number, { index: number; pupil: boolean; glint?: boolean; behind?: boolean }>();
  const whiteOf: number[] = [];
  raws.forEach((r, i) => {
    if (r.kind !== 'white' || !inHead(r)) return;
    const [x0, y0, x1, y1] = r.box;
    // A pupil sits in the white and is no wider than it: drawn over it, or behind it and
    // peeking past its edge or through a hole. A dark shape wider than the white is a lash
    // or a lid line, and stays as drawn.
    const pupils = raws.map((p, j) => [p, j] as const).filter(([p, j]) => p.kind === 'black' && p.cx > x0 && p.cx < x1 && p.cy > y0 && p.cy < y1 && p.box[2] - p.box[0] <= (x1 - x0) * (j > i ? 0.95 : 1.15));
    if (!pupils.length) return;
    const index = eyes.length;
    const px0 = Math.min(...pupils.map(([p]) => p.box[0]));
    const px1 = Math.max(...pupils.map(([p]) => p.box[2]));
    const py0 = Math.min(...pupils.map(([p]) => p.box[1]));
    const py1 = Math.max(...pupils.map(([p]) => p.box[3]));
    eyes.push({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0, lidY: y0 + (y1 - y0) * 0.5, pcx: (px0 + px1) / 2, pcy: (py0 + py1) / 2, pw: Math.max(1, px1 - px0), ph: Math.max(1, py1 - py0) });
    whiteOf.push(i);
    eyeOf.set(i, { index, pupil: false });
    // One behind the white is part of the drawing's eye shape: it only closes, never glances.
    for (const [, j] of pupils) eyeOf.set(j, { index, pupil: true, behind: j < i || undefined });
  });
  // The rest of each eye: the lilac shade under the white, catchlights. They close with
  // the white (and catchlights look around with the pupil), or a blink leaves them floating.
  raws.forEach((r, i) => {
    if (eyeOf.has(i) || r.kind === 'dark' || r.kind === 'black') return;
    eyes.forEach((e, index) => {
      const padX = e.w * 0.18;
      const padY = e.h * 0.25;
      const [x0, y0, x1, y1] = r.box;
      if (x0 < e.cx - e.w / 2 - padX || x1 > e.cx + e.w / 2 + padX || y0 < e.cy - e.h / 2 - padY || y1 > e.cy + e.h / 2 + padY) return;
      // A glint lies wholly inside the pupil; anything else here belongs to the white.
      const inPupil = x0 >= e.pcx - e.pw / 2 && x1 <= e.pcx + e.pw / 2 && y0 >= e.pcy - e.ph / 2 && y1 <= e.pcy + e.ph / 2;
      eyeOf.set(i, { index, pupil: inPupil, glint: inPupil || undefined });
    });
  });

  // The face is drawn with holes where the eyes are: a blink can't shrink the white
  // (the page would show through), so each eye gets a lid in the face's own colour,
  // a copy of the white that comes down from the top edge. It sits under the pupils,
  // which it trims as it falls and which become the lash line when it's shut.
  const lids = new Map<number, { index: number; fill: string; face: number }>();
  eyes.forEach((e, index) => {
    let best = -1;
    let bestArea = Infinity;
    raws.forEach((r, j) => {
      if (eyeOf.has(j) || r.kind === 'dark' || r.kind === 'black' || r.kind === 'white') return;
      if (r.box[0] > e.cx || r.box[2] < e.cx || r.box[1] > e.cy || r.box[3] < e.cy) return;
      const area = (r.box[2] - r.box[0]) * (r.box[3] - r.box[1]);
      if (area < bestArea && area > e.w * e.h * 2) {
        best = j;
        bestArea = area;
      }
    });
    const fill = best >= 0 ? elements[best]!.getAttribute('fill') : null;
    if (!fill) return;
    // Right over the white, under the pupils.
    lids.set(whiteOf[index]!, { index, fill, face: best });
  });

  // Earring: the gold shapes hanging by the ear.
  let earring: PoseModel['earring'] = null;
  const earIdx = new Set<number>();
  {
    let ex0 = Infinity;
    let ey0 = Infinity;
    let ex1 = -Infinity;
    let ey1 = -Infinity;
    raws.forEach((r, i) => {
      // The ear sits behind the moustache: anything gold before it (a lit nose, a tooth) is not the earring.
      const tip = anatomy.stache[1];
      if (r.kind !== 'gold' || !inHead(r) || r.box[2] - r.box[0] > head.r * 0.4) return;
      if (r.cx < tip[0] - 30 || r.cy < tip[1] - 40) return;
      earIdx.add(i);
      ex0 = Math.min(ex0, r.box[0]);
      ey0 = Math.min(ey0, r.box[1]);
      ex1 = Math.max(ex1, r.box[2]);
      ey1 = Math.max(ey1, r.box[3]);
    });
    if (earIdx.size) {
      earring = { x: (ex0 + ex1) / 2, y: ey0, len: ey1 - ey0 };
      // The ring's hole and highlights swing with it.
      raws.forEach((r, i) => {
        if (r.kind === 'dark' || earIdx.has(i)) return;
        if (r.box[0] >= ex0 - 2 && r.box[2] <= ex1 + 2 && r.box[1] >= ey0 - 2 && r.box[3] <= ey1 + 2) earIdx.add(i);
      });
    }
  }

  // The pink sash hanging from the waist, and the cream stripes set inside it.
  let sx0 = Infinity;
  let sy0 = Infinity;
  let sx1 = -Infinity;
  let sy1 = -Infinity;
  for (const r of raws) {
    if (r.kind !== 'pink' || r.cy < h * 0.42 || anatomy.bust) continue;
    sx0 = Math.min(sx0, r.box[0]);
    sy0 = Math.min(sy0, r.box[1]);
    sx1 = Math.max(sx1, r.box[2]);
    sy1 = Math.max(sy1, r.box[3]);
  }
  // The sash is cream cloth with pink stripes: the cream body can reach past the stripes.
  const sashPad = (sx1 - sx0) * 0.3;
  const inSash = (r: Raw) =>
    Number.isFinite(sx0) && (r.kind === 'pink' || r.kind === 'light' || r.kind === 'other') && r.cy >= h * 0.42 &&
    r.box[2] - r.box[0] < (sx1 - sx0) * 1.1 &&
    r.box[0] >= sx0 - sashPad && r.box[2] <= sx1 + sashPad && r.box[1] >= sy0 - (sy1 - sy0) * 0.08 && r.box[3] <= sy1 + (sy1 - sy0) * 0.12;

  const gy = anatomy.ground[1];
  const hipY = anatomy.hip[1];
  const [nx, ny] = anatomy.neck;
  const span = gy - hipY;
  const stacheR = head.r * 0.24;

  const paths: PathModel[] = raws.map((r, i) => {
    const n = r.rest.length / 2;
    const isHead = inHead(r);
    const dark = r.kind === 'dark';
    const hair = isHead && dark ? new Float32Array(n) : null;
    const hairDir = hair ? new Float32Array(n * 3) : null;
    const stache = isHead && dark ? new Float32Array(n) : null;
    const bow = anatomy.bow && r.kind === 'green' ? new Float32Array(n) : null;
    const sash = inSash(r) ? new Float32Array(n) : null;
    const arms = anatomy.arms.map(() => (isHead ? null : new Float32Array(n)));
    const headW = isHead ? new Float32Array(n) : null;
    const upper = new Float32Array(n);
    const crouch = new Float32Array(n);
    let any = { stache: false, bow: false, arms: anatomy.arms.map(() => false) };
    for (let k = 0; k < n; k++) {
      const x = r.rest[k * 2]!;
      const y = r.rest[k * 2 + 1]!;
      if (anatomy.bust) {
        upper[k] = smooth(h, h * 0.55, y);
        crouch[k] = 0;
      } else {
        upper[k] = smooth(hipY + h * 0.05, hipY - h * 0.16, y);
        crouch[k] = y <= hipY ? 1 : Math.max(0, (gy - y) / span);
      }
      if (hair && hairDir) {
        const dx = x - head.cx;
        const dy = y - head.cy;
        const d = Math.hypot(dx, dy) || 1;
        const dn = d / head.r;
        // The beard and what hangs low move less than the hair above and behind.
        const low = y > head.cy + head.r * 0.25 && x < head.cx + head.r * 0.2 ? 0.3 : 1;
        hair[k] = smooth(0.4, 1.05, dn) * low;
        hairDir[k * 3] = dx / d;
        hairDir[k * 3 + 1] = dy / d;
        hairDir[k * 3 + 2] = dn;
      }
      if (stache) {
        let s = 0;
        for (const tip of anatomy.stache) s = Math.max(s, smooth(stacheR, 0, Math.hypot(x - tip[0], y - tip[1])));
        stache[k] = s;
        if (s > 0) any.stache = true;
      }
      if (bow && anatomy.bow) {
        const d = Math.hypot(x - anatomy.bow.knot[0], y - anatomy.bow.knot[1]);
        const right = smooth(anatomy.bow.knot[0] - 40, anatomy.bow.knot[0] + 10, x);
        bow[k] = smooth(anatomy.bow.reach * 0.12, anatomy.bow.reach, d) * smooth(anatomy.bow.reach * 1.25, anatomy.bow.reach * 0.95, d) * right;
        if (bow[k]! > 0) any.bow = true;
      }
      if (sash) sash[k] = smooth(sy0 + (sy1 - sy0) * 0.12, sy1, y);
      anatomy.arms.forEach((arm, a) => {
        const out = arms[a];
        if (!out) return;
        const c = capsule(x, y, arm.shoulder, arm.hand);
        // The gesture lives in the forearm and hand; near the shoulder the body barely follows.
        const rad = c.len * 0.24 + 44;
        out[k] = smooth(0.2, 0.85, c.t) * smooth(rad, rad * 0.5, c.dist);
        if (out[k]! > 0) any.arms[a] = true;
      });
      if (headW) headW[k] = smooth(head.r * 0.05, head.r * 0.5, Math.hypot(x - nx, y - ny));
    }
    return {
      ops: r.ops,
      rest: r.rest,
      hair,
      hairDir,
      stache: any.stache ? stache : null,
      bow: any.bow ? bow : null,
      sash,
      arms: arms.map((a, j) => (any.arms[j] ? a : null)),
      head: headW,
      upper,
      crouch,
      eye: eyeOf.get(i),
      earring: earIdx.has(i) || undefined,
    };
  });

  // Lids go into both the paths and the markup, in drawing order. The face's hole for
  // an eye can be larger than the white (a pupil drawn over its edge covers the rest):
  // that hole, cut out of the face's own path, is what the lid copies, and a white
  // backing of the same shape goes under the white so a glancing pupil never opens it.
  const withLids: PathModel[] = [];
  const holeOf = (lid: { index: number; face: number }) => {
    const face = raws[lid.face]!;
    const e = eyes[lid.index]!;
    let best: { ops: Uint8Array; rest: Float32Array } | null = null;
    let p0 = 0;
    for (let o = 0, pi = 0; o <= face.ops.length; o++) {
      const op = face.ops[o];
      if (o === face.ops.length || (op === OP_M && o > 0)) {
        // one subpath: ops [start, o), points [p0, pi)
        let x0 = Infinity;
        let y0 = Infinity;
        let x1 = -Infinity;
        let y1 = -Infinity;
        for (let k = p0; k < pi; k++) {
          x0 = Math.min(x0, face.rest[k * 2]!);
          x1 = Math.max(x1, face.rest[k * 2]!);
          y0 = Math.min(y0, face.rest[k * 2 + 1]!);
          y1 = Math.max(y1, face.rest[k * 2 + 1]!);
        }
        const inside = x0 < e.cx && x1 > e.cx && y0 < e.cy && y1 > e.cy;
        if (inside && o > 0 && p0 > 0 && (x1 - x0) < e.w * 3 && (y1 - y0) < e.h * 3 && !best) {
          let start = o - 1;
          while (start > 0 && face.ops[start] !== OP_M) start--;
          best = { ops: face.ops.slice(start, o), rest: face.rest.slice(p0 * 2, pi * 2) };
        }
        p0 = pi;
      }
      if (op === OP_M || op === OP_L) pi += 1;
      else if (op === OP_C) pi += 3;
    }
    return best;
  };
  const shaped = (like: PathModel, shape: { ops: Uint8Array; rest: Float32Array }, eye: PathModel['eye']): PathModel => {
    const n = shape.rest.length / 2;
    const flat = (a: Float32Array | null) => (a ? new Float32Array(n).fill(a.reduce((t, v) => t + v, 0) / a.length) : null);
    return {
      ops: shape.ops,
      rest: shape.rest,
      hair: null,
      hairDir: null,
      stache: flat(like.stache),
      bow: null,
      sash: null,
      arms: like.arms.map(flat),
      head: flat(like.head),
      upper: flat(like.upper)!,
      crouch: flat(like.crouch)!,
      eye,
    };
  };
  const svgNS = 'http://www.w3.org/2000/svg';
  // Under each hole, a patch of the face's own colour: whatever the eye does, the page never shows.
  const underlays = new Map<number, Array<{ index: number; shape: { ops: Uint8Array; rest: Float32Array }; fill: string }>>();
  lids.forEach((lid) => {
    const hole = holeOf(lid);
    if (!hole) return;
    const list = underlays.get(lid.face) ?? [];
    list.push({ index: lid.index, shape: hole, fill: lid.fill });
    underlays.set(lid.face, list);
  });
  // A lash line for each eye that closes, over everything of that eye: shut, the eye reads
  // as the drawings' own closed eyes do, a dark curve along the lower lid.
  const lashes = new Map<number, number[]>();
  lids.forEach((lid) => {
    let last = -1;
    eyeOf.forEach((v, j) => {
      if (v.index === lid.index && j > last) last = j;
    });
    lashes.set(last, [...(lashes.get(last) ?? []), lid.index]);
  });
  const lashShape = (e: EyeModel) => {
    const n = 10;
    const line = e.cy + e.h * 0.16;
    const depth = e.h * 0.2;
    const half = e.w * 0.52;
    const pts: number[] = [];
    const ops: number[] = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      ops.push(k ? OP_L : OP_M);
      pts.push(e.cx - half + 2 * half * t, line + depth * Math.sin(Math.PI * t));
    }
    for (let k = n; k >= 0; k--) {
      const t = k / n;
      const thick = e.h * 0.1 * Math.sin(Math.PI * t) + e.h * 0.015;
      ops.push(OP_L);
      pts.push(e.cx - half + 2 * half * t, line + depth * Math.sin(Math.PI * t) - thick);
    }
    ops.push(OP_Z);
    return { ops: new Uint8Array(ops), rest: new Float32Array(pts) };
  };
  const pupilFill = (index: number) => {
    let fill = '#140D11';
    eyeOf.forEach((v, j) => {
      if (v.index === index && v.pupil && !v.glint) fill = elements[j]!.getAttribute('fill') ?? fill;
    });
    return fill;
  };
  // While an eye blinks, every piece of it is backed by a still copy in the lid's colour,
  // drawn under the whole eye: whatever the lid trims (a pupil behind the white that also
  // borders the hair, a pupil hanging past the white) leaves face, never the page.
  const patches = new Map<number, Array<{ index: number; j: number }>>();
  lids.forEach((lid) => {
    let first = Infinity;
    const members: number[] = [];
    eyeOf.forEach((v, j) => {
      if (v.index !== lid.index || v.glint) return;
      members.push(j);
      first = Math.min(first, j);
    });
    if (Number.isFinite(first)) patches.set(first, members.sort((a, b) => a - b).map((j) => ({ index: lid.index, j })));
  });

  paths.forEach((p, j) => {
    for (const patch of patches.get(j) ?? []) {
      const lid = [...lids.values()].find((l) => l.index === patch.index)!;
      const outer = outerOf(raws[patch.j]!);
      withLids.push(shaped(paths[patch.j]!, outer, { index: patch.index, pupil: false, patch: true }));
      const el = doc.createElementNS(svgNS, 'path');
      el.setAttribute('fill', lid.fill);
      el.setAttribute('d', toD(outer.ops, outer.rest));
      el.setAttribute('visibility', 'hidden');
      elements[j]!.before(el);
    }
    // Everything added after a path goes into the markup in the same order as into the
    // model, one after another: the rig writes the n-th path element from the n-th model.
    withLids.push(p);
    let after: Element = elements[j]!;
    const add = (model: PathModel, fill: string, d: string, hidden: boolean) => {
      withLids.push(model);
      const el = doc.createElementNS(svgNS, 'path');
      el.setAttribute('fill', fill);
      el.setAttribute('d', d);
      if (hidden) el.setAttribute('visibility', 'hidden');
      after.after(el);
      after = el;
    };
    const lid = lids.get(j);
    if (lid) {
      // The white's outer contour only: a white drawn as a ring around its pupil is covered whole.
      const outer = outerOf(raws[j]!);
      add(shaped(p, outer, { index: lid.index, pupil: false, lid: true }), lid.fill, toD(outer.ops, outer.rest), true);
    }
    for (const index of lashes.get(j) ?? []) {
      const shape = lashShape(eyes[index]!);
      add(shaped(paths[whiteOf[index]!]!, shape, { index, pupil: false, lash: true }), pupilFill(index), toD(shape.ops, shape.rest), true);
    }
    for (const u of underlays.get(j) ?? []) {
      const whiteFill = elements[whiteOf[u.index]!]!.getAttribute('fill') ?? u.fill;
      add({ ...shaped(paths[whiteOf[u.index]!]!, u.shape, undefined), underlay: [whiteFill, u.fill] }, whiteFill, toD(u.shape.ops, u.shape.rest), false);
    }
  });

  const inner = lids.size
    ? [...svg.childNodes].map((n) => new XMLSerializer().serializeToString(n)).join('')
    : svgText.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const [m0, m1] = anatomy.stache;
  return {
    act,
    w,
    h,
    markup: inner,
    paths: withLids,
    anatomy,
    head,
    eyes,
    earring,
    mouth: [(m0[0] + m1[0]) / 2, (m0[1] + m1[1]) / 2],
    scale: anatomy.bust ? 0.5 : 1,
  };
}

/** One fetch per performance; shared by every Ramiro on the page. */
const cache = new Map<RamiroAct, Promise<PoseModel>>();
const resolved = new Map<RamiroAct, PoseModel>();

export function loadPose(act: RamiroAct, url: string): Promise<PoseModel> {
  let p = cache.get(act);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((text) => {
        const model = buildPose(act, text);
        resolved.set(act, model);
        return model;
      });
    p.catch(() => cache.delete(act));
    cache.set(act, p);
  }
  return p;
}

/** The model, if it has already been read (so a pose swap never waits a frame). */
export function loadedPose(act: RamiroAct): PoseModel | undefined {
  return resolved.get(act);
}
