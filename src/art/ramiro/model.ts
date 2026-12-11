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
  eye?: { index: number; pupil: boolean; glint?: boolean; lid?: boolean; lash?: boolean; behind?: boolean; piece?: number };
  /** the patch under an eye's hole: the white's colour while open, the face's while shut */
  underlay?: readonly [open: string, shut: string];
  earring?: boolean;
  /** an invisible handle: three points carried like the hand they sit in, which place the prop drawn after it */
  probe?: boolean;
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
  /** the lid, built from the eye's own shape (see LidModel) */
  lid?: LidModel;
}

/**
 * An eye's lid, measured on the drawing in the face's own frame (u along the eyes'
 * line, v down the face): for each column of the eye, where its opening starts and
 * ends, where its white does, and the band of its dark rim (the thick upper outline)
 * that shows above the white. A blink brings the rim down from the white's upper
 * contour to its lower one, covering what it passes with the face's own planes.
 */
export interface LidModel {
  /** local to drawing: x = ox + u·ca − v·sa, y = oy + u·sa + v·ca */
  ox: number;
  oy: number;
  ca: number;
  sa: number;
  u: Float32Array;
  /** the opening (white, rim and pupils), top and bottom; NaN where a column has none */
  top: Float32Array;
  bottom: Float32Array;
  /** the white's top in that column (NaN where only the rim shows) */
  white: Float32Array;
  /** the rim showing above the white: its top and its lower edge (NaN where none) */
  rimTop: Float32Array;
  rimLow: Float32Array;
  /** the face's planes around the eye, continued across it: a colour and a convex region each */
  pieces: Array<{ fill: string; region: Float32Array; lower?: boolean }>;
  /** the rim's colour, or the pupil's when the eye has no rim and gets a drawn line */
  ink: string;
  rim: boolean;
  /** thickness of the drawn line for an eye without a rim */
  line: number;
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
  /**
   * How free each arm is to swing, 0 to 1: a hand drawn against the face or the hair
   * (a finger on the chin, palms on the cheeks) stays in touch and rides the head.
   */
  armFree: number[];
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

/**
 * Long segments cut into shorter ones (exactly, the shape does not change): a point
 * moves by the weights where it lies, and a curve spanning the whole apron from the
 * bow's knot to the shoulder would otherwise carry the knot's swing all the way up.
 */
function refine(ops: number[], pts: number[], maxLen = 60, most = 8) {
  const outOps: number[] = [];
  const outPts: number[] = [];
  let pi = 0;
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  for (const op of ops) {
    if (op === OP_M) {
      x = sx = pts[pi * 2]!;
      y = sy = pts[pi * 2 + 1]!;
      outOps.push(op);
      outPts.push(x, y);
      pi += 1;
    } else if (op === OP_L) {
      const ex = pts[pi * 2]!;
      const ey = pts[pi * 2 + 1]!;
      const parts = Math.min(most, Math.max(1, Math.ceil(Math.hypot(ex - x, ey - y) / maxLen)));
      for (let k = 1; k <= parts; k++) {
        outOps.push(OP_L);
        outPts.push(x + ((ex - x) * k) / parts, y + ((ey - y) * k) / parts);
      }
      x = ex;
      y = ey;
      pi += 1;
    } else if (op === OP_C) {
      const c = [x, y, ...pts.slice(pi * 2, pi * 2 + 6)] as number[];
      const len = Math.hypot(c[2]! - c[0]!, c[3]! - c[1]!) + Math.hypot(c[4]! - c[2]!, c[5]! - c[3]!) + Math.hypot(c[6]! - c[4]!, c[7]! - c[5]!);
      const parts = Math.min(most, Math.max(1, Math.ceil(len / maxLen)));
      // de Casteljau, peeling off one piece at a time
      let cur = c;
      for (let k = parts; k >= 1; k--) {
        const t = 1 / k;
        const lerp = (a: number, b: number) => a + (b - a) * t;
        const [x0, y0, x1, y1, x2, y2, x3, y3] = cur as [number, number, number, number, number, number, number, number];
        const ax = lerp(x0, x1), ay = lerp(y0, y1);
        const bx = lerp(x1, x2), by = lerp(y1, y2);
        const cx = lerp(x2, x3), cy = lerp(y2, y3);
        const dx = lerp(ax, bx), dy = lerp(ay, by);
        const ex = lerp(bx, cx), ey = lerp(by, cy);
        const fx = lerp(dx, ex), fy = lerp(dy, ey);
        if (k === 1) {
          outOps.push(OP_C);
          outPts.push(x1, y1, x2, y2, x3, y3);
        } else {
          outOps.push(OP_C);
          outPts.push(ax, ay, dx, dy, fx, fy);
          cur = [fx, fy, ex, ey, cx, cy, x3, y3];
        }
      }
      x = c[6]!;
      y = c[7]!;
      pi += 3;
    } else {
      outOps.push(op);
      x = sx;
      y = sy;
    }
  }
  return { ops: outOps, pts: outPts };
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

/** The alfajor he holds: the official maicena master, and the paints of the drawn one it replaces. */
const ALFAJOR = { href: '/art/sweets/maicena.svg', aspect: 1043 / 909 };
const ALFAJOR_PAINT = new Set(['#FED5A1', '#FCCA8A', '#A14520', '#84273D', '#FDBD6D', '#FEF4E8', '#FEE3C4', '#965F50', '#A56756']);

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

/** A path's outlines as polygons, its curves cut into short straight runs. */
function flatten(ops: Uint8Array, rest: Float32Array, steps = 8) {
  const polys: Array<Array<[number, number]>> = [];
  let cur: Array<[number, number]> = [];
  let pi = 0;
  for (const op of ops) {
    if (op === OP_M) {
      if (cur.length > 2) polys.push(cur);
      cur = [[rest[pi * 2]!, rest[pi * 2 + 1]!]];
      pi += 1;
    } else if (op === OP_L) {
      cur.push([rest[pi * 2]!, rest[pi * 2 + 1]!]);
      pi += 1;
    } else if (op === OP_C) {
      const [x0, y0] = cur[cur.length - 1] ?? [rest[pi * 2]!, rest[pi * 2 + 1]!];
      const [x1, y1, x2, y2, x3, y3] = [0, 1, 2, 3, 4, 5].map((k) => rest[pi * 2 + k]!) as [number, number, number, number, number, number];
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const u = 1 - t;
        cur.push([
          u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
          u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
        ]);
      }
      pi += 3;
    }
  }
  if (cur.length > 2) polys.push(cur);
  return polys;
}

/** A polygon cut to a convex region (Sutherland–Hodgman); the region wound counter-clockwise on screen. */
function clipConvex(poly: Array<[number, number]>, region: Array<[number, number]>) {
  let out = poly;
  for (let e = 0; e < region.length && out.length; e++) {
    const [ax, ay] = region[e]!;
    const [bx, by] = region[(e + 1) % region.length]!;
    const side = (p: [number, number]) => (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax);
    const input = out;
    out = [];
    for (let k = 0; k < input.length; k++) {
      const p = input[k]!;
      const q = input[(k + 1) % input.length]!;
      const sp = side(p);
      const sq = side(q);
      if (sp >= 0) out.push(p);
      if ((sp >= 0) !== (sq >= 0)) {
        const t = sp / (sp - sq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
  }
  return out;
}

/** Polygons back into path operations. */
function fromPolys(polys: Array<Array<[number, number]>>) {
  const ops: number[] = [];
  const pts: number[] = [];
  for (const poly of polys) {
    if (poly.length < 3) continue;
    poly.forEach(([x, y], k) => {
      ops.push(k ? OP_L : OP_M);
      pts.push(Math.round(x * 100) / 100, Math.round(y * 100) / 100);
    });
    ops.push(OP_Z);
  }
  return { ops: new Uint8Array(ops), rest: new Float32Array(pts) };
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
  // The master's paths are inlined without their <svg> and <g> wrappers, so a fill
  // or stroke they inherit (the line work of a drawing is stroke only, under the
  // root's fill="none") is written on the path itself; without it a line would be
  // filled black behind the drawing.
  for (const el of elements) {
    for (const attr of ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'] as const) {
      if (el.hasAttribute(attr)) continue;
      const from = el.parentElement?.closest(`[${attr}]`);
      if (from) el.setAttribute(attr, from.getAttribute(attr)!);
    }
  }

  const raws: Raw[] = elements.map((el) => {
    const parsed = parsePath(el.getAttribute('d') ?? '');
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (let i = 0; i < parsed.pts.length; i += 2) {
      x0 = Math.min(x0, parsed.pts[i]!);
      x1 = Math.max(x1, parsed.pts[i]!);
      y0 = Math.min(y0, parsed.pts[i + 1]!);
      y1 = Math.max(y1, parsed.pts[i + 1]!);
    }
    const { ops, pts } = refine(parsed.ops, parsed.pts);
    const rest = new Float32Array(pts);
    const fill = el.getAttribute('fill');
    const kind = fill === 'none' ? 'other' : kindOf(fill);
    return { ops: new Uint8Array(ops), rest, kind, box: [x0, y0, x1, y1], cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  });
  // A line drawn on a shape (an outline, a strand, a crease) is part of that shape:
  // it takes the smallest filled shape that holds it, so it bends with it and never
  // stays behind when the hair or the moustache moves. Eyes and the earring keep
  // their own reading.
  raws.forEach((r, i) => {
    if (elements[i]!.getAttribute('fill') !== 'none') return;
    let host: Raw | null = null;
    let hostArea = Infinity;
    for (const [j, o] of raws.entries()) {
      if (j === i || elements[j]!.getAttribute('fill') === 'none') continue;
      if (o.box[0] > r.box[0] + 3 || o.box[1] > r.box[1] + 3 || o.box[2] < r.box[2] - 3 || o.box[3] < r.box[3] - 3) continue;
      const area = (o.box[2] - o.box[0]) * (o.box[3] - o.box[1]);
      if (area < hostArea) {
        host = o;
        hostArea = area;
      }
    }
    if (host && host.kind !== 'white' && host.kind !== 'black' && host.kind !== 'gold') r.kind = host.kind;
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

  // Whether a shape of the drawing covers a point.
  const ctx = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1).getContext('2d') : null;
  const shapes = new Map<number, Path2D>();
  const rules = elements.map((el) => (el.getAttribute('fill-rule') as CanvasFillRule | null) ?? 'nonzero');
  const contains = (j: number, x: number, y: number) => {
    const b = raws[j]!.box;
    if (!ctx || x < b[0] || x > b[2] || y < b[1] || y > b[3]) return false;
    let shape = shapes.get(j);
    if (!shape) shapes.set(j, (shape = new Path2D(elements[j]!.getAttribute('d') ?? '')));
    return ctx.isPointInPath(shape, x, y, rules[j]);
  };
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
  // Some eyes have no pupil of their own to find: it is a hole in the white over the
  // dark behind it, or one black shape with the eye's outline, a little wider than the
  // white. They still blink (the lid covers whatever shows in the white), and a shape
  // behind the white closes with it. Teeth are white too: an eye is above the moustache.
  const [tipA, tipB] = [...anatomy.stache].sort((a, b) => a[0] - b[0]) as [readonly [number, number], readonly [number, number]];
  const stacheAt = (x: number) => {
    const t = Math.min(1, Math.max(0, (x - tipA[0]) / (tipB[0] - tipA[0] || 1)));
    return tipA[1] + (tipB[1] - tipA[1]) * t;
  };
  raws.forEach((r, i) => {
    if (r.kind !== 'white' || !inHead(r) || eyeOf.has(i)) return;
    // (over the moustache, within its span: a cuff or a plate in a raised hand is not an eye)
    if (r.cy > stacheAt(r.cx) || r.cy < stacheAt(r.cx) - head.r * 0.6) return;
    if (r.cx < tipA[0] - head.r * 0.2 || r.cx > tipB[0] + head.r * 0.2) return;
    const [x0, y0, x1, y1] = r.box;
    const w = x1 - x0;
    const h = y1 - y0;
    if (w < head.r * 0.05 || w > head.r * 0.3 || w / h > 3.5 || h / w > 2) return;
    // (and it sits in the face: around a highlight in the hair there is mostly hair)
    const around = (x: number, y: number) => {
      for (let j = raws.length - 1; j >= 0; j--) if (j !== i && elements[j]!.getAttribute('fill') !== 'none' && contains(j, x, y)) return raws[j]!.kind;
      return null;
    };
    let hairy = 0;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const kind = around(r.cx + Math.cos(a) * w * 0.62, r.cy + Math.sin(a) * h * 0.62);
      if (kind === null || kind === 'dark') hairy++;
    }
    if (hairy >= 5) return;
    const behind = raws.map((p, j) => [p, j] as const).filter(([p, j]) => j < i && p.kind === 'black' && !eyeOf.has(j) && p.cx > x0 && p.cx < x1 && p.cy > y0 - h * 0.3 && p.cy < y1 && p.box[2] - p.box[0] <= w * 1.45);
    const index = eyes.length;
    eyes.push({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w, h, lidY: y0 + h * 0.5, pcx: (x0 + x1) / 2, pcy: (y0 + y1) / 2, pw: 1, ph: 1 });
    whiteOf.push(i);
    eyeOf.set(i, { index, pupil: false });
    for (const [, j] of behind) eyeOf.set(j, { index, pupil: true, behind: true });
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
      // Drawn over the gold (its hole, its highlights, its line work), never under it.
      const gold = Math.min(...earIdx);
      raws.forEach((r, i) => {
        // (the dark seen through the hoop too, when it is drawn over the gold: left behind,
        // it would hang in the air as the ring swings away from it)
        if (earIdx.has(i) || i < gold) return;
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

  // The head bends as one field: hair swing and moustache weights depend only on where
  // a point is, so a face, an ear or a highlight fitted into the hair's cut-outs moves
  // exactly as the hair's edge around it and no seam opens between them. Only the
  // earring swings on its own (it gets a backing, below).
  // A hand on the face stays there: it swings little, nods with the head, and the hair
  // or beard it touches bends with it, so the cut-out the drawing made for it never opens.
  const armFree = anatomy.arms.map((arm) => smooth(0.85, 1.35, Math.hypot(arm.hand[0] - head.cx, arm.hand[1] - head.cy) / head.r));
  const headField = (x: number, y: number) => smooth(head.r * 0.05, head.r * 0.5, Math.hypot(x - nx, y - ny));
  const armField = (a: number, x: number, y: number) => {
    const arm = anatomy.arms[a]!;
    const c = capsule(x, y, arm.shoulder, arm.hand);
    // The gesture lives in the forearm and hand; near the shoulder the body barely follows.
    const rad = c.len * 0.24 + 44;
    return smooth(0.2, 0.85, c.t) * smooth(rad, rad * 0.5, c.dist);
  };
  // What belongs to the head is told shape by shape, not path by path: one skin path
  // often holds the face and both forearms, and a forearm that swung like hair would
  // tear away from its sleeve. A shape lying along an arm is the arm's.
  // Near an arm (past the shoulder) a point is the arm's, even on a shape of the head:
  // the face's outline runs on down a forearm in some masters.
  const armNear = (x: number, y: number) => {
    let w = 0;
    anatomy.arms.forEach((arm) => {
      const c = capsule(x, y, arm.shoulder, arm.hand);
      const rad = c.len * 0.24 + 44;
      w = Math.max(w, smooth(-0.1, 0.2, c.t) * smooth(rad, rad * 0.6, c.dist));
    });
    return w;
  };
  const headPoints = (r: Raw) => {
    const n = r.rest.length / 2;
    const out = new Float32Array(n);
    if (!inHead(r)) return out;
    let start = 0;
    for (let o = 0, pi = 0; o <= r.ops.length; o++) {
      const op = r.ops[o];
      if (o === r.ops.length || (op === OP_M && o > 0)) {
        let x0 = Infinity;
        let y0 = Infinity;
        let x1 = -Infinity;
        let y1 = -Infinity;
        let along = 0;
        for (let k = start; k < pi; k++) {
          const x = r.rest[k * 2]!;
          const y = r.rest[k * 2 + 1]!;
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
          let w = 0;
          anatomy.arms.forEach((_, a) => (w = Math.max(w, armField(a, x, y))));
          along += w;
        }
        const count = pi - start;
        const sub = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 } as Raw;
        // (hair and beard are never an arm, even where a hand rests on them)
        const big = (x1 - x0) * (y1 - y0) > (head.r * 0.25) ** 2;
        if (count && inHead(sub) && ((r.kind === 'dark' && big) || along / count < 0.5)) {
          // (and below the neck it is the body's: a bent forearm leaves the arm's line)
          for (let k = start; k < pi; k++) {
            const y = r.rest[k * 2 + 1]!;
            out[k] = (1 - armNear(r.rest[k * 2]!, y)) * (1 - smooth(ny, ny + head.r * 0.15, y));
          }
        }
        start = pi;
      }
      if (op === OP_M || op === OP_L) pi += 1;
      else if (op === OP_C) pi += 3;
    }
    return out;
  };
  // The face is one piece with the head: only the hair hangs. A strand is held where it
  // lies against anything that is not hair (the face, the ear, a collar, a shoulder) and
  // swings only as far from it as it is free; the moustache, the beard's line along the
  // face and the brows stay put, so nothing on the face moves without the face.
  const moustache = (r: Raw) => anatomy.stache.some(([tx, ty]) => tx >= r.box[0] - 8 && tx <= r.box[2] + 8 && ty >= r.box[1] - 8 && ty <= r.box[3] + 8);
  const pinReach = head.r * 0.35;
  // (a distance field on a coarse grid: how far each spot is from the nearest such edge)
  const PIN = 4;
  const fx0 = hx0 - pinReach;
  const fy0 = hy0 - pinReach;
  const FW = Math.ceil((hx1 - hx0 + 2 * pinReach) / PIN) + 1;
  const FH = Math.ceil((hy1 - hy0 + 4 * pinReach) / PIN) + 1;
  const field = new Float32Array(FW * FH).fill(1e9);
  raws.forEach((r, j) => {
    if (r.kind === 'dark' || elements[j]!.getAttribute('fill') === 'none') return;
    if (r.box[2] < hx0 - pinReach || r.box[0] > hx1 + pinReach || r.box[3] < hy0 - pinReach || r.box[1] > hy1 + pinReach * 3) return;
    for (const poly of flatten(r.ops, r.rest, 4)) {
      for (let k = 0; k < poly.length; k++) {
        const [ax, ay] = poly[k]!;
        const [bx, by] = poly[(k + 1) % poly.length]!;
        const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (PIN / 2)));
        for (let q = 0; q <= n; q++) {
          const x = ax + ((bx - ax) * q) / n;
          const y = ay + ((by - ay) * q) / n;
          const cx = Math.round((x - fx0) / PIN);
          const cy = Math.round((y - fy0) / PIN);
          if (cx < 0 || cy < 0 || cx >= FW || cy >= FH) continue;
          const d = Math.hypot(x - (fx0 + cx * PIN), y - (fy0 + cy * PIN));
          if (d < field[cy * FW + cx]!) field[cy * FW + cx] = d;
        }
      }
    }
  });
  {
    const D = PIN;
    const E = PIN * Math.SQRT2;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= FW || y >= FH ? 1e9 : field[y * FW + x]!);
    for (let y = 0; y < FH; y++)
      for (let x = 0; x < FW; x++)
        field[y * FW + x] = Math.min(field[y * FW + x]!, at(x - 1, y) + D, at(x, y - 1) + D, at(x - 1, y - 1) + E, at(x + 1, y - 1) + E);
    for (let y = FH - 1; y >= 0; y--)
      for (let x = FW - 1; x >= 0; x--)
        field[y * FW + x] = Math.min(field[y * FW + x]!, at(x + 1, y) + D, at(x, y + 1) + D, at(x + 1, y + 1) + E, at(x - 1, y + 1) + E);
  }
  const pinned = (x: number, y: number) => {
    const gx = (x - fx0) / PIN;
    const gy = (y - fy0) / PIN;
    if (gx < 0 || gy < 0 || gx >= FW - 1 || gy >= FH - 1) return 1;
    const ix = Math.floor(gx);
    const iy = Math.floor(gy);
    const tx = gx - ix;
    const ty = gy - iy;
    const f = (a: number, b: number) => Math.min(pinReach, field[b * FW + a]!);
    const d = (f(ix, iy) * (1 - tx) + f(ix + 1, iy) * tx) * (1 - ty) + (f(ix, iy + 1) * (1 - tx) + f(ix + 1, iy + 1) * tx) * ty;
    return smooth(0, pinReach, d);
  };

  const weigh = (r: Raw, i: number): PathModel => {
    const n = r.rest.length / 2;
    const hp = headPoints(r);
    const isHead = hp.some((v) => v > 0);
    const allHead = hp.every((v) => v >= 1);
    const field = isHead && !earIdx.has(i) && r.kind === 'dark' && !moustache(r);
    const hair = field ? new Float32Array(n) : null;
    const hairDir = hair ? new Float32Array(n * 3) : null;
    const stache: Float32Array | null = null;
    // (a bow drawn as its own pieces swings whole; one drawn into the apron's path swings
    // only below the knot, where its tails hang: the strap rising above it is sewn on)
    const bowPiece = !!anatomy.bow && Math.max(r.box[2] - r.box[0], r.box[3] - r.box[1]) < anatomy.bow.reach * 2;
    const bow = anatomy.bow && r.kind === 'green' ? new Float32Array(n) : null;
    const sash = inSash(r) ? new Float32Array(n) : null;
    const arms = anatomy.arms.map((_, a) => (allHead && armFree[a]! >= 1 ? null : new Float32Array(n)));
    const touching = !allHead && armFree.some((f) => f < 1);
    const headW = isHead || touching ? new Float32Array(n) : null;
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
      const atHead = hp[k]!;
      if (hair && hairDir && atHead > 0) {
        const dx = x - head.cx;
        const dy = y - head.cy;
        const d = Math.hypot(dx, dy) || 1;
        const dn = d / head.r;
        // The beard and what hangs low move less than the hair above and behind.
        // Down at the collar it barely moves at all: the jacket is cut around it there.
        // (a gradient, never a step: a step tears the ear from the sideburn)
        const front = smooth(head.cy + head.r * 0.05, head.cy + head.r * 0.4, y) * smooth(head.cx + head.r * 0.45, head.cx, x);
        const low = (1 - front) * (1 - 0.85 * smooth(ny - head.r * 0.4, ny, y));
        hair[k] = smooth(0.4, 1.05, dn) * low * atHead * pinned(x, y);
        hairDir[k * 3] = dx / d;
        hairDir[k * 3 + 1] = dy / d;
        hairDir[k * 3 + 2] = dn;
      }
      if (bow && anatomy.bow) {
        const d = Math.hypot(x - anatomy.bow.knot[0], y - anatomy.bow.knot[1]);
        const right = smooth(anatomy.bow.knot[0] - 40, anatomy.bow.knot[0] + 10, x);
        const hang = bowPiece ? 1 : smooth(anatomy.bow.knot[1] - anatomy.bow.reach * 0.1, anatomy.bow.knot[1] + anatomy.bow.reach * 0.25, y);
        bow[k] = smooth(anatomy.bow.reach * 0.12, anatomy.bow.reach, d) * smooth(anatomy.bow.reach * 1.25, anatomy.bow.reach * 0.95, d) * right * hang;
        if (bow[k]! > 0) any.bow = true;
      }
      if (sash) sash[k] = smooth(sy0 + (sy1 - sy0) * 0.12, sy1, y);
      anatomy.arms.forEach((_, a) => {
        const out = arms[a];
        if (!out) return;
        out[k] = armField(a, x, y) * (armFree[a]! < 1 ? 1 : 1 - atHead);
        if (out[k]! > 0) any.arms[a] = true;
      });
      if (headW) {
        // a touching hand nods as the face under it does; up the arm, less and less
        let c = 0;
        anatomy.arms.forEach((arm, a) => {
          if (armFree[a]! >= 1) return;
          // the whole arm, shoulder to fingers: a sleeve drawn against the hair stays against it
          const q = capsule(x, y, arm.shoulder, arm.hand);
          const rad = q.len * 0.24 + 44;
          c = Math.max(c, (1 - armFree[a]!) * smooth(-0.35, 0.15, q.t) * smooth(rad * 1.1, rad * 0.6, q.dist));
        });
        headW[k] = headField(x, y) * (atHead + (1 - atHead) * c);
      }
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
      head: headW && headW.some((v) => v > 0) ? headW : null,
      upper,
      crouch,
      eye: eyeOf.get(i),
      earring: earIdx.has(i) || undefined,
    };
  };
  const paths: PathModel[] = raws.map(weigh);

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
  // Which shape of the drawing, below path `before` and not one of `skip`, shows at a point.
  const topmost = (x: number, y: number, before: number, skip: Set<number>) => {
    for (let j = before - 1; j >= 0; j--) {
      if (skip.has(j) || elements[j]!.getAttribute('fill') === 'none') continue;
      if (contains(j, x, y)) return j;
    }
    return -1;
  };

  // Under each hole in the face, a backing in the white's colour: a pupil glancing off a
  // white's edge never opens the page.
  lids.forEach((lid) => {
    const hole = holeOf(lid);
    if (!hole) return;
    const list = underlays.get(lid.face) ?? [];
    list.push({ index: lid.index, shape: hole, fill: elements[whiteOf[lid.index]!]!.getAttribute('fill') ?? lid.fill });
    underlays.set(lid.face, list);
  });

  // Lids. An upper lid is the skin above the eye sliding down over the eyeball: it never
  // exists outside the eye, it is the face's own colour there, and its edge is the eye's
  // own dark upper line, which travels down and becomes the closed eye. Each eye is
  // measured column by column in the face's frame (along the line of the eyes), so the
  // edge keeps the eye's shape: arched open, flatter on the way, a soft downward curve
  // shut, where the lower lid, rising a little, meets it.
  const pupilInk = (index: number) => {
    let fill = '#140D11';
    eyeOf.forEach((v, j) => {
      if (v.index === index && v.pupil && !v.glint) fill = elements[j]!.getAttribute('fill') ?? fill;
    });
    return fill;
  };
  const lidAfter = new Map<number, number[]>();
  {
    const order = eyes.map((e, i) => [e.cx, i] as const).sort((p, q) => p[0] - q[0]);
    let ang = 0;
    if (order.length >= 2) {
      const e0 = eyes[order[0]![1]]!;
      const e1 = eyes[order[order.length - 1]![1]]!;
      ang = Math.max(-0.7, Math.min(0.7, Math.atan2(e1.cy - e0.cy, e1.cx - e0.cx)));
    }
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    eyes.forEach((e, index) => {
      const members: number[] = [];
      eyeOf.forEach((v, j) => {
        if (v.index === index && !v.glint && elements[j]!.getAttribute('fill') !== 'none') members.push(j);
      });
      const wi = whiteOf[index]!;
      const rims = members.filter((j) => eyeOf.get(j)!.behind);
      const inner = members.filter((j) => !eyeOf.get(j)!.behind);
      const toLocal = (x: number, y: number): [number, number] => [(x - e.cx) * ca + (y - e.cy) * sa, -(x - e.cx) * sa + (y - e.cy) * ca];
      const polysOf = (j: number) => flatten(raws[j]!.ops, raws[j]!.rest, 12).map((poly) => poly.map(([x, y]) => toLocal(x, y)));
      const local = new Map(members.map((j) => [j, polysOf(j)] as const));
      // A column's spans inside a set of shapes (each shape's crossings paired, then merged).
      const spans = (set: number[], u: number) => {
        const out: Array<[number, number]> = [];
        for (const j of set) {
          for (const poly of local.get(j)!) {
            const vs: number[] = [];
            for (let k = 0; k < poly.length; k++) {
              const [au, av] = poly[k]!;
              const [bu, bv] = poly[(k + 1) % poly.length]!;
              if ((au - u) * (bu - u) < 0) vs.push(av + ((u - au) / (bu - au)) * (bv - av));
            }
            vs.sort((p, q) => p - q);
            for (let k = 0; k + 1 < vs.length; k += 2) out.push([vs[k]!, vs[k + 1]!]);
          }
        }
        out.sort((p, q) => p[0] - q[0]);
        const merged: Array<[number, number]> = [];
        for (const sp of out) {
          const last = merged[merged.length - 1];
          if (last && sp[0] <= last[1] + 0.5) last[1] = Math.max(last[1], sp[1]);
          else merged.push([sp[0], sp[1]]);
        }
        return merged;
      };
      let u0 = Infinity;
      let u1 = -Infinity;
      for (const polys of local.values()) for (const poly of polys) for (const [u] of poly) {
        u0 = Math.min(u0, u);
        u1 = Math.max(u1, u);
      }
      if (!Number.isFinite(u0)) return;
      const cols = Math.max(24, Math.min(128, Math.ceil((u1 - u0) / 0.6)));
      const U = new Float32Array(cols + 1);
      const top = new Float32Array(cols + 1).fill(NaN);
      const bottom = new Float32Array(cols + 1).fill(NaN);
      const white = new Float32Array(cols + 1).fill(NaN);
      const rimTop = new Float32Array(cols + 1).fill(NaN);
      const rimLow = new Float32Array(cols + 1).fill(NaN);
      const thick = new Float32Array(cols + 1).fill(NaN);
      for (let c = 0; c <= cols; c++) {
        const u = u0 + 0.02 + ((u1 - u0 - 0.04) * c) / cols;
        U[c] = u;
        const all = spans(members, u);
        if (!all.length) continue;
        // the span that holds the white (or the largest one): stray bits of a pupil apart
        const ws = spans([wi], u);
        // (from the first span holding white to the last: a white with a notch is one opening)
        const holding = all.filter((sp) => ws.some((w) => w[0] >= sp[0] - 0.5 && w[1] <= sp[1] + 0.5));
        const main: [number, number] = holding.length ? [holding[0]![0], holding[holding.length - 1]![1]] : all.reduce((p, q) => (q[1] - q[0] > p[1] - p[0] ? q : p));
        top[c] = main[0];
        bottom[c] = main[1];
        const w = ws.find((sp) => sp[0] >= main[0] - 0.5 && sp[1] <= main[1] + 0.5);
        if (w) {
          white[c] = w[0];
          // (the opening ends with the white and the pupil: an outline under or beside them stays as drawn)
          bottom[c] = Math.max(...spans(inner, u).filter((sp) => sp[0] >= main[0] - 0.5 && sp[1] <= main[1] + 0.5).map((sp) => sp[1]));
        }
        const rs = spans(rims, u).filter((sp) => sp[1] >= main[0] - 0.5 && sp[0] <= main[1] + 0.5);
        if (rs.length) {
          const r0 = rs[0]!;
          const low = w && w[0] > r0[0] + 0.3 ? Math.min(w[0], r0[1]) : w ? NaN : r0[1];
          // (a line, not a mass: where the drawing joined the pupil to the outline, the
          // pupil's bulk is covered by the lid like the rest of the eye, never carried down)
          if (Number.isFinite(low) && low - r0[0] > 0.3 && low - r0[0] <= e.h * 0.24) {
            rimTop[c] = r0[0];
            rimLow[c] = low;
          }
          else thick[c] = r0[0];
        }
      }
      // Where the drawing merged the outline into the pupil, the outline is still a line of
      // the same width as elsewhere (its top, carried down), and the rest is pupil.
      {
        const widths: number[] = [];
        for (let c = 0; c <= cols; c++) if (Number.isFinite(rimTop[c]!)) widths.push(rimLow[c]! - rimTop[c]!);
        widths.sort((p, q) => p - q);
        const width = widths[widths.length >> 1];
        if (width !== undefined)
          for (let c = 0; c <= cols; c++)
            if (Number.isFinite(thick[c]!)) {
              rimTop[c] = thick[c]!;
              rimLow[c] = thick[c]! + width;
            }
      }
      // (and a line has no teeth: a single column thicker than both neighbours is a
      // stray corner of the drawing, trimmed to them)
      for (let c = 1; c < cols; c++) {
        const t = (k: number) => rimLow[k]! - rimTop[k]!;
        if (![c - 1, c, c + 1].every((k) => Number.isFinite(rimTop[k]!))) continue;
        const most = Math.max(t(c - 1), t(c + 1));
        if (t(c) > most + 0.5) rimLow[c] = rimTop[c]! + most;
      }
      // Under a rim, the opening starts where the rim ends, whatever fills it there (white,
      // or a pupil that touches the rim): the lid closes over a pupil as over the white.
      // Where only the pupil fills a column with no rim, it starts at the column's top.
      for (let c = 0; c <= cols; c++) {
        if (!Number.isFinite(top[c]!)) continue;
        if (Number.isFinite(rimLow[c]!)) {
          if (bottom[c]! - rimLow[c]! > 0.3) white[c] = Number.isFinite(white[c]!) ? Math.min(white[c]!, rimLow[c]!) : rimLow[c]!;
        } else if (!Number.isFinite(white[c]!) && bottom[c]! - top[c]! > e.h * 0.3) white[c] = top[c]!;
      }
      // The lid's edge is a curve, not a cut-out: where the drawing notched the white's top
      // (a brow's tail tucked into it), the edge bridges the notch rather than dipping in.
      {
        const hull: number[] = [];
        for (let c = 0; c <= cols; c++) {
          if (!Number.isFinite(white[c]!)) continue;
          while (hull.length >= 2) {
            const a = hull[hull.length - 2]!;
            const b = hull[hull.length - 1]!;
            const cross = (U[b]! - U[a]!) * (white[c]! - white[a]!) - (white[b]! - white[a]!) * (U[c]! - U[a]!);
            if (cross <= 0) hull.pop();
            else break;
          }
          hull.push(c);
        }
        for (let k = 0; k + 1 < hull.length; k++) {
          const a = hull[k]!;
          const b = hull[k + 1]!;
          for (let c = a + 1; c < b; c++) {
            if (!Number.isFinite(white[c]!)) continue;
            const bridge = white[a]! + ((white[b]! - white[a]!) * (U[c]! - U[a]!)) / (U[b]! - U[a]!);
            if (bridge >= white[c]! - 0.5) continue;
            // What fills the notch: a shape drawn under the white shows through a cut in
            // it, so it is in the eye (a pupil the drawing joined to the brow) and the lid
            // covers it; one drawn over the white (a brow's tail) stays as drawn.
            const v = (bridge + white[c]!) / 2;
            const x = e.cx + U[c]! * ca - v * sa;
            const y = e.cy + U[c]! * sa + v * ca;
            let j = elements.length - 1;
            while (j >= 0 && (members.includes(j) || elements[j]!.getAttribute('fill') === 'none' || !contains(j, x, y))) j--;
            if (j >= 0 && j < wi) top[c] = Math.min(top[c]!, bridge);
            white[c] = bridge;
          }
        }
      }
      // The face's planes around the eye, continued across it: what shows just outside
      // the opening, all the way round. Two tones meeting across the eye split it along
      // the chord between where they meet; more go round in wedges from its middle.
      const skip = new Set(members);
      eyeOf.forEach((v, j) => v.index === index && skip.add(j));
      const N = 36;
      const ring: Array<string | null> = [];
      const at: Array<[number, number]> = [];
      for (let k = 0; k < N; k++) {
        const t = (2 * Math.PI * k) / N;
        const du = Math.cos(t);
        const dv = Math.sin(t);
        let r = 0;
        let inside = true;
        for (; r < Math.max(e.w, e.h) * 1.5 && inside; r += 0.75) {
          const x = e.cx + (du * r) * ca - (dv * r) * sa;
          const y = e.cy + (du * r) * sa + (dv * r) * ca;
          inside = members.some((j) => contains(j, x, y));
        }
        at.push([du * r, dv * r]);
        const rr = r + 2.5;
        const j = topmost(e.cx + (du * rr) * ca - (dv * rr) * sa, e.cy + (du * rr) * sa + (dv * rr) * ca, elements.length, skip);
        const kind = j >= 0 ? raws[j]!.kind : null;
        ring.push(j >= 0 && kind !== 'dark' && kind !== 'black' && kind !== 'white' ? elements[j]!.getAttribute('fill') : null);
      }
      // A lid is one piece of skin: the upper one is the skin right above the eye coming
      // down, the lower one the skin right below coming up. Each takes the tone that runs
      // along its own side of the eye (straight up or down from each column, the most
      // common one): no lid is ever cut in two tones, and a nose that happens to touch
      // one corner of the eye never becomes its lid.
      const fallback = ring.find((f) => f) ?? lids.get(wi)?.fill ?? null;
      if (!fallback) return;
      const R = Math.max(e.w, e.h) * 4;
      const pieces: Array<{ fill: string; region: Float32Array; lower?: boolean }> = [];
      const toWorld = (u: number, v: number): [number, number] => [e.cx + u * ca - v * sa, e.cy + u * sa + v * ca];
      const ringVote = (lower: boolean) => {
        const votes = new Map<string, number>();
        ring.forEach((f, k) => f && (at[k]![1] > 0) === lower && votes.set(f, (votes.get(f) ?? 0) + 1));
        return votes;
      };
      for (const lower of [false, true]) {
        const votes = new Map<string, number>();
        for (let c = 0; c <= cols; c++) {
          const edge = lower ? bottom[c]! : top[c]!;
          if (!Number.isFinite(edge)) continue;
          const [x, y] = toWorld(U[c]!, edge + (lower ? 2.5 : -2.5));
          const j = topmost(x, y, elements.length, skip);
          const kind = j >= 0 ? raws[j]!.kind : null;
          const f = j >= 0 && kind !== 'dark' && kind !== 'black' && kind !== 'white' ? elements[j]!.getAttribute('fill') : null;
          if (f) votes.set(f, (votes.get(f) ?? 0) + 1);
        }
        const pick = (m: Map<string, number>) => [...m].sort((p, q) => q[1] - p[1])[0]?.[0];
        const fill = pick(votes) ?? pick(ringVote(lower)) ?? pick(ringVote(!lower)) ?? fallback;
        pieces.push({ fill, region: new Float32Array([-R, -R, R, -R, R, R, -R, R]), lower });
      }
      const hasRim = rimTop.some((v) => Number.isFinite(v));
      const ink = hasRim ? (elements[rims[0]!]!.getAttribute('fill') ?? pupilInk(index)) : pupilInk(index);
      e.lid = { ox: e.cx, oy: e.cy, ca, sa, u: U, top, bottom, white, rimTop, rimLow, pieces, ink, rim: hasRim, line: Math.max(1.5, e.h * 0.09) };
      const last = Math.max(...[...eyeOf.entries()].filter(([, v]) => v.index === index).map(([j]) => j));
      lidAfter.set(last, [...(lidAfter.get(last) ?? []), index]);
    });
  }

  // Shapes laid under a path, in the drawing's order, bending as the part above them.
  const beneath = new Map<number, Array<{ model: PathModel; fill: string; d: string; rule?: string; grow?: number }>>();
  const lay = (j: number, model: PathModel, fill: string, extra: { rule?: string; grow?: number } = {}) => {
    const list = beneath.get(j) ?? [];
    list.push({ model, fill, d: toD(model.ops, model.rest), ...extra });
    beneath.set(j, list);
  };

  // The earring swings on its own, but the drawing cut its shape out of the hair or
  // beard behind it: a backing of that shape, in the colour behind it and bending with
  // the head, keeps the cut-out filled wherever the ring goes.
  const earFirst = earIdx.size ? Math.min(...earIdx) : -1;
  if (earFirst >= 0 && earring) {
    let ex0 = Infinity;
    let ey0 = Infinity;
    let ex1 = -Infinity;
    let ey1 = -Infinity;
    for (const i of earIdx) {
      if (elements[i]!.getAttribute('fill') === 'none') continue;
      const b = raws[i]!.box;
      ex0 = Math.min(ex0, b[0]);
      ey0 = Math.min(ey0, b[1]);
      ex1 = Math.max(ex1, b[2]);
      ey1 = Math.max(ey1, b[3]);
    }
    // What the drawing shows around the ring (and through it) is what the backing and
    // the hoop's middle are painted with: asked of the drawing itself, point by point.
    const cx = (ex0 + ex1) / 2;
    const cy = (ey0 + ey1) / 2;
    const rx = (ex1 - ex0) / 2;
    const ry = (ey1 - ey0) / 2;
    const under = (x: number, y: number) => topmost(x, y, earFirst, earIdx);
    // Each side of the ring is backed in the colour the drawing shows just past that side,
    // in the ring's own shapes: still, the ring covers its backing exactly; swinging, it
    // uncovers hair where the hair was and neck where the neck was, never the page.
    const N = 24;
    const host: Array<{ fill: string; j: number } | null> = [];
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI * 2;
      const j = under(cx + Math.cos(a) * rx * 1.25, cy + Math.sin(a) * ry * 1.25);
      host.push(j < 0 ? null : { fill: elements[j]!.getAttribute('fill')!, j });
    }
    for (let pass = 0; pass < N && host.some((h) => !h) && host.some((h) => h); pass++) {
      for (let k = 0; k < N; k++) host[k] ??= host[(k + N - 1) % N] ?? host[(k + 1) % N] ?? null;
    }
    const tally = new Map<number, number>();
    for (const h of host) if (h) tally.set(h.j, (tally.get(h.j) ?? 0) + 1);
    // All of it bends as the side it mostly sits on, so no seam opens between the colours.
    const carrier = [...tally.entries()].sort((x, y) => y[1] - x[1])[0]?.[0];
    if (carrier !== undefined) {
      let start = 0;
      while (start < N && host[start]!.fill === host[(start + N - 1) % N]!.fill) start++;
      if (start === N) start = 0;
      const runs: Array<{ fill: string; k0: number; len: number }> = [];
      for (let k = 0; k < N; k++) {
        const h = host[(start + k) % N]!;
        const last = runs[runs.length - 1];
        if (last && last.fill === h.fill && last.len < 8) last.len++;
        else runs.push({ fill: h.fill, k0: start + k, len: 1 });
      }
      const R = Math.max(rx, ry) * 3;
      const wedges = runs.map((run) => {
        const a0 = ((run.k0 - 0.5) / N) * Math.PI * 2 - 0.03;
        const a1 = ((run.k0 + run.len - 0.5) / N) * Math.PI * 2 + 0.03;
        const region: Array<[number, number]> = [[cx, cy]];
        const steps = Math.max(1, Math.ceil((a1 - a0) / 0.4));
        for (let s = 0; s <= steps; s++) {
          const t = a0 + ((a1 - a0) * s) / steps;
          region.push([cx + Math.cos(t) * R, cy + Math.sin(t) * R]);
        }
        let area = 0;
        region.forEach(([x0, y0], k) => {
          const [x1, y1] = region[(k + 1) % region.length]!;
          area += x0 * y1 - x1 * y0;
        });
        return { fill: run.fill, region: area < 0 ? region.reverse() : region };
      });
      for (const i of [...earIdx].sort((x, y) => x - y)) {
        if (elements[i]!.getAttribute('fill') === 'none') continue;
        // What is seen through the hoop stays where it is, in its own colour: the hair behind.
        const onGold = (x: number, y: number) => [...earIdx].some((g) => raws[g]!.kind === 'gold' && contains(g, x, y));
        if (raws[i]!.kind !== 'gold' && !onGold(raws[i]!.cx, raws[i]!.cy)) {
          lay(earFirst, weigh({ ...raws[carrier]!, ops: raws[i]!.ops, rest: raws[i]!.rest }, carrier), elements[i]!.getAttribute('fill')!, { rule: elements[i]!.getAttribute('fill-rule') ?? undefined });
          continue;
        }
        if (raws[i]!.kind !== 'gold') continue;
        const polys = flatten(raws[i]!.ops, raws[i]!.rest);
        const rule = elements[i]!.getAttribute('fill-rule') ?? undefined;
        for (const w of wedges) {
          const cut = polys.map((poly) => clipConvex(poly, w.region)).filter((poly) => poly.length > 2);
          if (!cut.length) continue;
          lay(earFirst, weigh({ ...raws[carrier]!, ...fromPolys(cut) }, carrier), w.fill, { rule, grow: 1.2 });
        }
      }
    }
  }

  // The sash and the apron's bow swing over the apron, which the drawing cut around them:
  // each is backed by a still copy of its own outline, in the colour of the cloth just
  // past its edge (asked of the drawing, band by band), bending with that cloth. At rest
  // the part covers its backing exactly; swinging, it uncovers apron, never the page.
  const backSwing = (members: number[]) => {
    const set = new Set(members);
    const first = Math.min(...members);
    const filled = members.filter((i) => elements[i]!.getAttribute('fill') !== 'none');
    // (a stripe inside the cloth is already covered by the cloth's outline)
    const outer = filled.filter((i) => {
      const b = raws[i]!.box;
      return !filled.some((o) => {
        if (o === i) return false;
        const c = raws[o]!.box;
        return c[0] <= b[0] + 1 && c[1] <= b[1] + 1 && c[2] >= b[2] - 1 && c[3] >= b[3] - 1 && (c[2] - c[0]) * (c[3] - c[1]) > (b[2] - b[0]) * (b[3] - b[1]);
      });
    });
    const polys = outer.map((i) => flatten(outerOf(raws[i]!).ops, outerOf(raws[i]!).rest)[0]).filter((p) => !!p);
    if (!polys.length) return;
    let fx0 = Infinity;
    let fy0 = Infinity;
    let fx1 = -Infinity;
    let fy1 = -Infinity;
    for (const poly of polys) for (const [x, y] of poly) {
      fx0 = Math.min(fx0, x);
      fy0 = Math.min(fy0, y);
      fx1 = Math.max(fx1, x);
      fy1 = Math.max(fy1, y);
    }
    const inPart = (x: number, y: number) => filled.some((i) => contains(i, x, y));
    // What shows just outside the outline, all round it (whatever is drawn there, above
    // or below the part): -1 where it borders the page.
    const samples: Array<{ x: number; y: number; j: number }> = [];
    for (const poly of polys) {
      poly.forEach(([x, y], k) => {
        const [ax, ay] = poly[(k + poly.length - 1) % poly.length]!;
        const [bx, by] = poly[(k + 1) % poly.length]!;
        const len = Math.hypot(bx - ax, by - ay) || 1;
        for (const sgn of [1, -1]) {
          const px = x + (sgn * (by - ay) * 6) / len;
          const py = y - (sgn * (bx - ax) * 6) / len;
          if (inPart(px, py)) continue;
          samples.push({ x, y, j: topmost(px, py, elements.length, set) });
        }
      });
    }
    const hosts = samples.filter((s) => s.j >= 0);
    if (!hosts.length) return;
    const tally = new Map<number, number>();
    for (const s of hosts) tally.set(s.j, (tally.get(s.j) ?? 0) + 1);
    // All of it bends as the cloth it mostly lies on.
    const carrier = [...tally.entries()].sort((x, y) => y[1] - x[1])[0]![0];
    // A grid over the part; each cell takes what its nearest stretch of edge borders.
    const step = 24;
    const cols = Math.max(1, Math.ceil((fx1 - fx0) / step));
    const rows = Math.max(1, Math.ceil((fy1 - fy0) / step));
    const near = (x: number, y: number) => {
      const best = samples
        .map((s) => ({ s, d: (s.x - x) ** 2 + (s.y - y) ** 2 }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 7);
      const t = new Map<number, number>();
      for (const { s } of best) t.set(s.j, (t.get(s.j) ?? 0) + 1);
      const j = [...t.entries()].sort((a, b) => b[1] - a[1])[0]![0];
      return j < 0 ? '' : elements[j]!.getAttribute('fill')!;
    };
    for (let r = 0; r < rows; r++) {
      const y0 = fy0 + r * step - (r ? 0.5 : 4);
      const y1 = Math.min(fy1, fy0 + (r + 1) * step) + (r === rows - 1 ? 4 : 0);
      const fills = Array.from({ length: cols }, (_, c) => near(fx0 + (c + 0.5) * step, (y0 + y1) / 2));
      for (let c = 0; c < cols; ) {
        let e = c + 1;
        while (e < cols && fills[e] === fills[c]) e++;
        if (fills[c]) {
          const x0 = fx0 + c * step - (c ? 0.5 : 4);
          const x1 = Math.min(fx1, fx0 + e * step) + (e === cols ? 4 : 0);
          const cell: Array<[number, number]> = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
          const cut = polys.map((poly) => clipConvex(poly, cell)).filter((poly) => poly.length > 2);
          // (one path per outline: two outlines overlapping in one path could cancel out)
          for (const poly of cut) lay(first, weigh({ ...raws[carrier]!, ...fromPolys([poly]) }, carrier), fills[c]!, { grow: 1.2 });
        }
        c = e;
      }
    }
  };
  // Only the bow's own loops and tails: the apron it is tied on only bends near the knot.
  const swinging = (w: Float32Array | null) => !!w && w.filter((v) => v > 0.3).length > w.length * 0.5;
  const sashParts = paths.flatMap((p, i) => (p.sash ? [i] : []));
  if (sashParts.length) backSwing(sashParts);
  const bowParts = paths.flatMap((p, i) => (swinging(p.bow) ? [i] : []));
  if (bowParts.length) backSwing(bowParts);

  // The alfajor in his hand was drawn on the page: its top and the gaps in its filling
  // were the paper showing through. In its place goes the official one from the sweets
  // (the maicena, coconut and dulce de leche he always holds): whole, solid, never bent,
  // carried rigidly by the hand.
  const drop = new Set<number>();
  let prop: { at: number; model: PathModel; x: number; y: number; w: number; h: number; rot: number } | null = null;
  {
    // Found by its colours (the dulce's red-brown is its alone), seeded at its largest
    // shape and grown through the pieces whose middle falls on it: not the crumbs
    // falling around it, nor the rays of light in the same gold.
    const fillOf = (i: number) => (elements[i]!.getAttribute('fill') ?? '').toUpperCase();
    const own = new Set(['#FED5A1', '#FCCA8A', '#A14520', '#84273D', '#FDBD6D']);
    const area = (r: Raw) => (r.box[2] - r.box[0]) * (r.box[3] - r.box[1]);
    let seed = -1;
    if (raws.some((_, i) => fillOf(i) === '#A14520')) {
      raws.forEach((r, i) => {
        if (own.has(fillOf(i)) && fillOf(i) !== '#FDBD6D' && (seed < 0 || area(r) > area(raws[seed]!))) seed = i;
      });
    }
    let ax0 = NaN;
    let ay0 = NaN;
    let ax1 = NaN;
    let ay1 = NaN;
    if (seed >= 0) {
      [ax0, ay0, ax1, ay1] = raws[seed]!.box;
      const min = area(raws[seed]!) / 40;
      for (let grew = true; grew; ) {
        grew = false;
        const px = Math.max(ax1 - ax0, ay1 - ay0) * 0.25;
        const py = px;
        raws.forEach((r, i) => {
          if (!own.has(fillOf(i)) || area(r) < min) return;
          const [x0, y0, x1, y1] = r.box;
          if (x0 >= ax0 && y0 >= ay0 && x1 <= ax1 && y1 <= ay1) return;
          if (r.cx < ax0 - px || r.cx > ax1 + px || r.cy < ay0 - py || r.cy > ay1 + py) return;
          [ax0, ay0, ax1, ay1] = [Math.min(ax0, x0), Math.min(ay0, y0), Math.max(ax1, x1), Math.max(ay1, y1)];
          grew = true;
        });
      }
    }
    if (Number.isFinite(ax0)) {
      const m = 0;
      const parts = raws
        .map((r, i) => [r, i] as const)
        .filter(([r, i]) => {
          const el = elements[i]!;
          const paint = (el.getAttribute('fill') === 'none' ? el.getAttribute('stroke') : el.getAttribute('fill')) ?? '';
          return ALFAJOR_PAINT.has(paint.toUpperCase()) && r.box[0] >= ax0 - m && r.box[1] >= ay0 - m && r.box[2] <= ax1 + m && r.box[3] <= ay1 + m;
        });
      if (parts.length) {
        const first = Math.min(...parts.map(([, i]) => i));
        for (const [, i] of parts) drop.add(i);
        // The official one, as wide as the drawn one and sitting on the same middle.
        const w = (ax1 - ax0) * (anatomy.prop?.scale ?? 1);
        const h = w / ALFAJOR.aspect;
        const cx = (ax0 + ax1) / 2 + (anatomy.prop?.dx ?? 0);
        const cy = (ay0 + ay1) / 2 + (anatomy.prop?.dy ?? 0);
        const probe = { ops: new Uint8Array([OP_M, OP_L, OP_L]), rest: new Float32Array([cx, cy, cx + w / 2, cy, cx, cy - h / 2]) };
        prop = { at: first, model: { ...weigh({ ...raws[first]!, ...probe }, first), probe: true }, x: cx - w / 2, y: cy - h / 2, w, h, rot: anatomy.prop?.rot ?? 0 };
      }
    }
  }

  // Seams. The masters are knockout drawings: neighbouring shapes meet edge to edge and
  // never overlap, and each edge is smoothed on its own, so along every shared edge a
  // sliver of whatever lies behind the figure shows through (a faint line across the
  // hair, the beard, a sleeve), wider when the parts move apart. Under the whole figure
  // goes a stroke along each shape's inner edges only (where another of his shapes lies
  // on the far side), in its own colour and bending with it: covered everywhere inside,
  // it fills the seam and small partings, and never reaches his outline.
  const SEAM = 2.4;
  const seams: Array<{ model: PathModel; fill: string }> = [];
  {
    const solidAt = elements.map((el, j) => !drop.has(j) && el.getAttribute('fill') !== 'none');
    const solid = (j: number) => solidAt[j]!;
    // (the shapes over each patch of the drawing, topmost first: a point asks only those)
    const CELL = 32;
    const cells = new Map<number, number[]>();
    for (let j = elements.length - 1; j >= 0; j--) {
      if (!solidAt[j]) continue;
      const b = raws[j]!.box;
      for (let gx = Math.floor(b[0] / CELL); gx <= Math.floor(b[2] / CELL); gx++)
        for (let gy = Math.floor(b[1] / CELL); gy <= Math.floor(b[3] / CELL); gy++) {
          const key = gx * 4096 + gy;
          const list = cells.get(key);
          if (list) list.push(j);
          else cells.set(key, [j]);
        }
    }
    // A coverage mask of the whole drawing answers most points at once: clear is
    // uncovered, solid is covered (the asking shape's own antialiasing alone never makes
    // a pixel solid); only a point on some edge asks the shapes themselves.
    const S = 1;
    const MW = Math.ceil(w * S);
    const MH = Math.ceil(h * S);
    let mask: Uint8ClampedArray | null = null;
    if (typeof OffscreenCanvas !== 'undefined') {
      const g = new OffscreenCanvas(MW, MH).getContext('2d');
      if (g) {
        g.scale(S, S);
        for (let j = 0; j < elements.length; j++) {
          if (!solidAt[j]) continue;
          let shape = shapes.get(j);
          if (!shape) shapes.set(j, (shape = new Path2D(elements[j]!.getAttribute('d') ?? '')));
          g.fill(shape, rules[j]);
        }
        mask = g.getImageData(0, 0, MW, MH).data;
      }
    }
    const covered = (x: number, y: number, self: number) => {
      if (mask) {
        const mx = Math.floor(x * S);
        const my = Math.floor(y * S);
        if (mx < 0 || my < 0 || mx >= MW || my >= MH) return false;
        const alpha = mask[(my * MW + mx) * 4 + 3]!;
        if (alpha === 0) return false;
        if (alpha === 255) return true;
      }
      for (const j of cells.get(Math.floor(x / CELL) * 4096 + Math.floor(y / CELL)) ?? []) if (j !== self && contains(j, x, y)) return true;
      return false;
    };
    raws.forEach((r, i) => {
      if (!solid(i)) return;
      const fine = refine([...r.ops], [...r.rest], 8, 64);
      const ops: number[] = [];
      const pts: number[] = [];
      let x = 0;
      let y = 0;
      let sx = 0;
      let sy = 0;
      let pi = 0;
      let open = false;
      let side = 0;
      // Is this stretch of outline (a line, or a curve's control points) an inner edge?
      const inner = (c: number[]) => {
        let hits = 0;
        for (const t of [0.2, 0.5, 0.8]) {
          const u = 1 - t;
          let px: number;
          let py: number;
          let dx: number;
          let dy: number;
          if (c.length === 4) {
            px = c[0]! + (c[2]! - c[0]!) * t;
            py = c[1]! + (c[3]! - c[1]!) * t;
            dx = c[2]! - c[0]!;
            dy = c[3]! - c[1]!;
          } else {
            px = u * u * u * c[0]! + 3 * u * u * t * c[2]! + 3 * u * t * t * c[4]! + t * t * t * c[6]!;
            py = u * u * u * c[1]! + 3 * u * u * t * c[3]! + 3 * u * t * t * c[5]! + t * t * t * c[7]!;
            dx = 3 * u * u * (c[2]! - c[0]!) + 6 * u * t * (c[4]! - c[2]!) + 3 * t * t * (c[6]! - c[4]!);
            dy = 3 * u * u * (c[3]! - c[1]!) + 6 * u * t * (c[5]! - c[3]!) + 3 * t * t * (c[7]! - c[5]!);
          }
          const len = Math.hypot(dx, dy);
          if (len < 1e-6) continue;
          let nx = -dy / len;
          let ny = dx / len;
          // Which side is the shape's inside: the same all along one closed outline, so
          // asked once per outline (where the answer is clear) and remembered.
          if (!side) {
            const a = contains(i, px + nx * 0.7, py + ny * 0.7);
            if (a === contains(i, px - nx * 0.7, py - ny * 0.7)) continue;
            side = a ? 1 : -1;
          }
          if (side > 0) {
            nx = -nx;
            ny = -ny;
          }
          if (covered(px + nx * 0.8, py + ny * 0.8, i) && covered(px + nx * (SEAM / 2 + 0.8), py + ny * (SEAM / 2 + 0.8), i)) hits++;
        }
        return hits >= 2;
      };
      const take = (op: number, c: number[]) => {
        if (inner(c)) {
          if (!open) {
            ops.push(OP_M);
            pts.push(c[0]!, c[1]!);
            open = true;
          }
          ops.push(op);
          pts.push(...c.slice(2));
        } else {
          open = false;
        }
      };
      for (const op of fine.ops) {
        if (op === OP_M) {
          x = sx = fine.pts[pi * 2]!;
          y = sy = fine.pts[pi * 2 + 1]!;
          pi += 1;
          open = false;
          side = 0;
        } else if (op === OP_L) {
          const c = [x, y, fine.pts[pi * 2]!, fine.pts[pi * 2 + 1]!];
          take(OP_L, c);
          [x, y] = [c[2]!, c[3]!];
          pi += 1;
        } else if (op === OP_C) {
          const c = [x, y, ...fine.pts.slice(pi * 2, pi * 2 + 6)];
          take(OP_C, c);
          [x, y] = [c[6]!, c[7]!];
          pi += 3;
        } else {
          if (Math.hypot(sx - x, sy - y) > 0.01) take(OP_L, [x, y, sx, sy]);
          [x, y] = [sx, sy];
          open = false;
        }
      }
      if (!ops.length) return;
      seams.push({ model: weigh({ ...r, ops: new Uint8Array(ops), rest: new Float32Array(pts) }, i), fill: elements[i]!.getAttribute('fill')! });
    });
  }
  for (const seam of seams) {
    withLids.push(seam.model);
    const el = doc.createElementNS(svgNS, 'path');
    el.setAttribute('d', toD(seam.model.ops, seam.model.rest));
    el.setAttribute('fill', 'none');
    el.setAttribute('stroke', seam.fill);
    el.setAttribute('stroke-width', String(SEAM));
    el.setAttribute('stroke-linejoin', 'round');
    elements[0]!.before(el);
  }

  paths.forEach((p, j) => {
    if (prop && j === prop.at) {
      withLids.push(prop.model);
      const handle = doc.createElementNS(svgNS, 'path');
      handle.setAttribute('d', toD(prop.model.ops, prop.model.rest));
      handle.setAttribute('visibility', 'hidden');
      const g = doc.createElementNS(svgNS, 'g');
      const img = doc.createElementNS(svgNS, 'image');
      img.setAttribute('href', ALFAJOR.href);
      for (const [k, v] of [['x', prop.x], ['y', prop.y], ['width', prop.w], ['height', prop.h]] as const) img.setAttribute(k, String(Math.round(v * 10) / 10));
      if (prop.rot) img.setAttribute('transform', `rotate(${prop.rot} ${prop.x + prop.w / 2} ${prop.y + prop.h / 2})`);
      g.append(img);
      elements[j]!.before(handle, g);
    }
    if (drop.has(j)) {
      elements[j]!.remove();
      return;
    }
    for (const b of beneath.get(j) ?? []) {
      withLids.push(b.model);
      const el = doc.createElementNS(svgNS, 'path');
      el.setAttribute('fill', b.fill);
      el.setAttribute('d', b.d);
      if (b.rule) el.setAttribute('fill-rule', b.rule);
      if (b.grow) {
        el.setAttribute('stroke', b.fill);
        el.setAttribute('stroke-width', String(b.grow));
        el.setAttribute('stroke-linejoin', 'round');
      }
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
    for (const index of lidAfter.get(j) ?? []) {
      // The lid's planes, then its edge: rebuilt each frame from the eye's measures (see deform).
      const lid = eyes[index]!.lid!;
      const like = paths[whiteOf[index]!]!;
      const dot = { ops: new Uint8Array([OP_M]), rest: new Float32Array([lid.ox, lid.oy]) };
      lid.pieces.forEach((pc, k) => add(shaped(like, dot, { index, pupil: false, lid: true, piece: k }), pc.fill, '', true));
      add(shaped(like, dot, { index, pupil: false, lash: true }), lid.ink, '', true);
    }
    for (const u of underlays.get(j) ?? []) {
      const whiteFill = elements[whiteOf[u.index]!]!.getAttribute('fill') ?? u.fill;
      add(shaped(paths[whiteOf[u.index]!]!, u.shape, undefined), whiteFill, toD(u.shape.ops, u.shape.rest), false);
    }
  });

  // Serialized from the parsed drawing, which carries the lids and every inherited paint.
  const inner = [...svg.childNodes].map((n) => new XMLSerializer().serializeToString(n)).join('');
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
    armFree,
  };
}

/** One fetch per performance; shared by every Ramiro on the page. */
const cache = new Map<RamiroAct, Promise<PoseModel>>();
const resolved = new Map<RamiroAct, PoseModel>();

// Building a pose takes a few dozen milliseconds of the page's time: one at a time,
// each in a task of its own, so a page warming every pose never stalls a frame for
// longer than one build, and a pose a Ramiro is waiting for goes ahead of the warm-up.
const builds: Array<{ act: RamiroAct; urgent: boolean; run: () => void }> = [];
let building = false;
function nextBuild() {
  if (building || !builds.length) return;
  building = true;
  setTimeout(() => {
    const k = Math.max(0, builds.findIndex((b) => b.urgent));
    const [job] = builds.splice(k, 1);
    try {
      job?.run();
    } finally {
      building = false;
      nextBuild();
    }
  }, 0);
}

/** A performance's model; `urgent` when a Ramiro is waiting for it (not a warm-up). */
export function loadPose(act: RamiroAct, url: string, urgent = true): Promise<PoseModel> {
  let p = cache.get(act);
  if (p) {
    if (urgent) builds.forEach((b) => b.act === act && (b.urgent = true));
    return p;
  }
  p = fetch(url)
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
    .then(
      (text) =>
        new Promise<PoseModel>((resolve, reject) => {
          const queued = builds.find((b) => b.act === act);
          builds.push({
            act,
            urgent: urgent || !!queued?.urgent,
            run: () => {
              try {
                const model = buildPose(act, text);
                resolved.set(act, model);
                resolve(model);
              } catch (e) {
                reject(e);
              }
            },
          });
          nextBuild();
        }),
    );
  p.catch(() => cache.delete(act));
  cache.set(act, p);
  return p;
}

/** The model, if it has already been read (so a pose swap never waits a frame). */
export function loadedPose(act: RamiroAct): PoseModel | undefined {
  return resolved.get(act);
}
