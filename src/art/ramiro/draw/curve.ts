// Few points, continuous curves (Hobby's splines). The same points draw a pose and move it.
//
// A point is written "x,y" (smooth), "x,yc" (corner), "x,yr12" (corner rounded by 12),
// "x,y^90" (smooth, leaving in that direction: 0 right, 90 down), "x,yc<0>90" (corner with
// an arriving and a leaving direction).

export interface Pt {
  x: number;
  y: number;
  /** corner */
  c?: boolean;
  /** corner radius */
  r?: number;
  /** arriving and leaving directions, radians */
  i?: number;
  o?: number;
}
type Seg = [number, number, number, number, number, number];
interface Run {
  p0: { x: number; y: number };
  s: Seg[];
}

const RAD = Math.PI / 180;
const parsed = new Map<string, Pt[]>();

export function parse(s: string | Pt[]): Pt[] {
  if (typeof s !== 'string') return s;
  return s.trim().split(/\s+/).map((t) => {
    const m = t.match(/^(-?[\d.]+),(-?[\d.]+)(c|r[\d.]+)?(?:\^(-?[\d.]+))?(?:<(-?[\d.]+))?(?:>(-?[\d.]+))?$/);
    if (!m) throw new Error(`curve: bad point ${t}`);
    const p: Pt = { x: +m[1]!, y: +m[2]!, c: !!m[3] };
    if (m[3]?.startsWith('r')) p.r = +m[3].slice(1);
    if (m[4] != null) p.i = p.o = +m[4] * RAD;
    if (m[5] != null) p.i = +m[5] * RAD;
    if (m[6] != null) p.o = +m[6] * RAD;
    return p;
  });
}
/** Constant drawings are parsed once. */
export function points(s: string): readonly Pt[] {
  let p = parsed.get(s);
  if (!p) parsed.set(s, (p = parse(s)));
  return p;
}

const rho = (a: number, b: number) => {
  const sa = Math.sin(a);
  const sb = Math.sin(b);
  const ca = Math.cos(a);
  const cb = Math.cos(b);
  const s5 = Math.sqrt(5);
  return Math.min(4, (2 + Math.SQRT2 * (sa - sb / 16) * (sb - sa / 16) * (ca - cb)) / (3 * (1 + 0.5 * (s5 - 1) * ca + 0.5 * (3 - s5) * cb)));
};
const norm = (a: number) => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a <= -Math.PI) a += 2 * Math.PI;
  return a;
};

/** Tridiagonal systems (an open run between corners). */
function thomas(lo: Float64Array, di: Float64Array, up: Float64Array, b: Float64Array): Float64Array {
  const n = b.length;
  for (let i = 1; i < n; i++) {
    const f = lo[i]! / di[i - 1]!;
    di[i]! -= f * up[i - 1]!;
    b[i]! -= f * b[i - 1]!;
  }
  const x = new Float64Array(n);
  x[n - 1] = b[n - 1]! / di[n - 1]!;
  for (let i = n - 2; i >= 0; i--) x[i] = (b[i]! - up[i]! * x[i + 1]!) / di[i]!;
  return x;
}

function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let m = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(A[k]![i]!) > Math.abs(A[m]![i]!)) m = k;
    [A[i], A[m]] = [A[m]!, A[i]!];
    [b[i], b[m]] = [b[m]!, b[i]!];
    for (let k = i + 1; k < n; k++) {
      const f = A[k]![i]! / A[i]![i]!;
      if (!f) continue;
      for (let j = i; j < n; j++) A[k]![j]! -= f * A[i]![j]!;
      b[k]! -= f * b[i]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i]!;
    for (let j = i + 1; j < n; j++) s -= A[i]![j]! * x[j]!;
    x[i] = s / A[i]![i]!;
  }
  return x;
}

function run(P: readonly Pt[], cyc: boolean): Seg[] {
  const n = P.length;
  const m = cyc ? n : n - 1;
  const d: number[] = [];
  const ch: number[] = [];
  for (let i = 0; i < m; i++) {
    const a = P[i]!;
    const b = P[(i + 1) % n]!;
    d[i] = Math.hypot(b.x - a.x, b.y - a.y) || 1e-6;
    ch[i] = Math.atan2(b.y - a.y, b.x - a.x);
  }
  const psi = new Array<number>(n).fill(0);
  for (let i = cyc ? 0 : 1; i < (cyc ? n : n - 1); i++) psi[i] = norm(ch[i % m]! - ch[(i - 1 + m) % m]!);
  let th: ArrayLike<number>;
  if (cyc) {
    const A = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const b = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      const h = (i - 1 + n) % n;
      const j = (i + 1) % n;
      const dh = d[h]!;
      const di = d[i]!;
      A[i]![h]! += 1 / dh;
      A[i]![i]! += 2 / dh + 2 / di;
      A[i]![j]! += 1 / di;
      b[i] = -(2 * psi[i]!) / dh - psi[j]! / di;
    }
    th = solve(A, b);
  } else {
    const lo = new Float64Array(n);
    const di = new Float64Array(n);
    const up = new Float64Array(n);
    const b = new Float64Array(n);
    di[0] = 1;
    if (P[0]!.o != null) b[0] = norm(P[0]!.o - ch[0]!);
    else if (n > 2) {
      up[0] = 1;
      b[0] = -psi[1]!;
    }
    for (let i = 1; i < n - 1; i++) {
      lo[i] = 1 / d[i - 1]!;
      di[i] = 2 / d[i - 1]! + 2 / d[i]!;
      up[i] = 1 / d[i]!;
      b[i] = -(2 * psi[i]!) / d[i - 1]! - psi[i + 1]! / d[i]!;
    }
    di[n - 1] = 1;
    if (P[n - 1]!.i != null) b[n - 1] = norm(P[n - 1]!.i! - ch[n - 2]!);
    else if (n > 2) lo[n - 1] = 1;
    th = thomas(lo, di, up, b);
  }
  const out: Seg[] = [];
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % n;
    const a = P[i]!;
    const e = P[j]!;
    const t = th[i]!;
    const ph = !cyc && j === n - 1 ? -th[j]! : -(psi[j]! + th[j]!);
    const o = ch[i]! + t;
    const inn = ch[i]! - ph;
    const r = rho(t, ph) * d[i]!;
    const s = rho(ph, t) * d[i]!;
    out.push([a.x + Math.cos(o) * r, a.y + Math.sin(o) * r, e.x - Math.cos(inn) * s, e.y - Math.sin(inn) * s, e.x, e.y]);
  }
  return out;
}

function segs(P: readonly Pt[], closed: boolean): Run {
  const brk = (p: Pt) => p.c || p.i != null || p.o != null;
  const st = P.findIndex(brk);
  if (closed && st < 0) return { p0: P[0]!, s: run(P, true) };
  const L = closed ? [...P.slice(st), ...P.slice(0, st + 1)] : P;
  const s: Seg[] = [];
  let cur: Pt[] = [L[0]!];
  for (let i = 1; i < L.length; i++) {
    const p = L[i]!;
    cur.push(p);
    if (i === L.length - 1 || brk(p)) {
      s.push(...run(cur, false));
      cur = [p];
    }
  }
  return { p0: L[0]!, s };
}

function split(a: { x: number; y: number }, c: Seg, t: number): { l: Seg; p: { x: number; y: number }; r: Seg } {
  const l = (x: number, y: number) => x + (y - x) * t;
  const q = (p0: number, p1: number, p2: number, p3: number) => {
    const A = l(p0, p1);
    const B = l(p1, p2);
    const C = l(p2, p3);
    const D = l(A, B);
    const E = l(B, C);
    return [A, C, D, E, l(D, E)] as const;
  };
  const X = q(a.x, c[0], c[2], c[4]);
  const Y = q(a.y, c[1], c[3], c[5]);
  return { l: [X[0], Y[0], X[2], Y[2], X[4], Y[4]], p: { x: X[4], y: Y[4] }, r: [X[3], Y[3], X[1], Y[1], c[4], c[5]] };
}
function cut(a: { x: number; y: number }, c: Seg, r: number, end: boolean) {
  r = Math.min(r, Math.hypot(c[4] - a.x, c[5] - a.y) * 0.45);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 14; i++) {
    const t = (lo + hi) / 2;
    const p = split(a, c, t).p;
    const d = end ? Math.hypot(p.x - c[4], p.y - c[5]) : Math.hypot(p.x - a.x, p.y - a.y);
    if (end ? d > r : d < r) lo = t;
    else hi = t;
  }
  return (lo + hi) / 2;
}
/** Soften the corners that ask for it. */
function round(r: Run, P: readonly Pt[]): Run {
  if (!P.some((p) => p.r)) return r;
  const find = (x: number, y: number) => P.find((p) => p.r && Math.abs(p.x - x) < 0.01 && Math.abs(p.y - y) < 0.01);
  const out: Seg[] = [];
  let p0: { x: number; y: number } | null = null;
  let from = r.p0;
  const bend = (z: { x: number; y: number }, E: { x: number; y: number }, to: { x: number; y: number }): Seg => [z.x + (E.x - z.x) * 0.62, z.y + (E.y - z.y) * 0.62, to.x + (E.x - to.x) * 0.62, to.y + (E.y - to.y) * 0.62, to.x, to.y];
  r.s.forEach((seg, i) => {
    let a = from;
    let c = seg;
    const A0 = a;
    const E = { x: seg[4], y: seg[5] };
    from = E;
    const st = find(a.x, a.y);
    const en = find(E.x, E.y);
    if (st) {
      const k = split(a, c, cut(a, c, st.r!, false));
      a = k.p;
      c = k.r;
    }
    if (en) c = split(a, c, cut(a, c, en.r!, true)).l;
    if (st && out.length) {
      const q = out[out.length - 1]!;
      out.push(bend({ x: q[4], y: q[5] }, A0, a));
    }
    p0 ??= { x: a.x, y: a.y };
    out.push(c);
    if (i === r.s.length - 1 && en) out.push(bend({ x: c[4], y: c[5] }, E, p0));
  });
  return { p0: p0 ?? r.p0, s: out };
}

const f = (v: number) => Math.round(v * 10) / 10;

/** A closed shape (or an open line) through the points. */
export function shape(s: string | readonly Pt[], open = false): string {
  const P = typeof s === 'string' ? points(s) : s;
  const r = open ? segs(P, false) : round(segs(P, true), P);
  let d = `M${f(r.p0.x)} ${f(r.p0.y)}`;
  for (const c of r.s) d += `C${f(c[0])} ${f(c[1])} ${f(c[2])} ${f(c[3])} ${f(c[4])} ${f(c[5])}`;
  return open ? d : `${d}Z`;
}

/** A line whose width swells: a spine and its widths along it. Ends thinner than 3 are points. */
export function brush(spine: string | readonly Pt[], w: readonly number[]): string {
  const P = typeof spine === 'string' ? points(spine) : spine;
  const r = segs(P, false);
  const pts: { x: number; y: number }[] = [];
  const N = 8;
  let a = r.p0;
  r.s.forEach((c, k) => {
    for (let i = k ? 1 : 0; i <= N; i++) {
      const t = i / N;
      const u = 1 - t;
      pts.push({ x: u * u * u * a.x + 3 * u * u * t * c[0] + 3 * u * t * t * c[2] + t * t * t * c[4], y: u * u * u * a.y + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * c[5] });
    }
    a = { x: c[4], y: c[5] };
  });
  const M = pts.length;
  const width = (t: number) => {
    const k = t * (w.length - 1);
    const i = Math.min(w.length - 2, Math.floor(k));
    const q = k - i;
    return w[i]! + (w[i + 1]! - w[i]!) * q * q * (3 - 2 * q);
  };
  const L: Pt[] = [];
  const Q: Pt[] = [];
  // three points of outline for each stretch of spine, and always the last one
  const step = Math.max(1, Math.round(N / 3));
  const at: number[] = [];
  for (let i = 0; i < M - 1; i += step) at.push(i);
  if (M - 1 - at[at.length - 1]! < step * 0.6 && at.length > 2) at.pop();
  at.push(M - 1);
  for (const i of at) {
    const p = pts[Math.max(0, i - 1)]!;
    const q = pts[Math.min(M - 1, i + 1)]!;
    const h = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const nx = -(q.y - p.y) / h;
    const ny = (q.x - p.x) / h;
    const k = width(i / (M - 1)) / 2;
    L.push({ x: pts[i]!.x + nx * k, y: pts[i]!.y + ny * k });
    Q.push({ x: pts[i]!.x - nx * k, y: pts[i]!.y - ny * k });
  }
  const last = w[w.length - 1]!;
  const cap = (i: number, j: number, k: number): Pt => {
    const p = pts[i]!;
    const q = pts[j]!;
    const h = Math.hypot(p.x - q.x, p.y - q.y) || 1;
    const ux = (p.x - q.x) / h;
    const uy = (p.y - q.y) / h;
    const o = Math.atan2(uy, ux) - Math.PI / 2;
    return { x: p.x + ux * k * 0.46, y: p.y + uy * k * 0.46, i: o, o };
  };
  if (w[0]! < 3) {
    L[0] = { ...pts[0]!, c: true };
    Q.shift();
  } else Q.unshift(cap(0, 1, w[0]!));
  if (last < 3) {
    L[L.length - 1] = { ...pts[M - 1]!, c: true };
    Q.pop();
  } else L.push(cap(M - 1, M - 2, last));
  return shape([...L, ...Q.reverse()]);
}

const K = 0.5523;
/** An ellipse as four curves. */
export function oval(cx: number, cy: number, rx: number, ry: number, hole = false): string {
  const a = `M${f(cx - rx)} ${f(cy)}`;
  const x = rx * K;
  const y = ry * K;
  return hole
    ? `${a}C${f(cx - rx)} ${f(cy + y)} ${f(cx - x)} ${f(cy + ry)} ${f(cx)} ${f(cy + ry)}C${f(cx + x)} ${f(cy + ry)} ${f(cx + rx)} ${f(cy + y)} ${f(cx + rx)} ${f(cy)}C${f(cx + rx)} ${f(cy - y)} ${f(cx + x)} ${f(cy - ry)} ${f(cx)} ${f(cy - ry)}C${f(cx - x)} ${f(cy - ry)} ${f(cx - rx)} ${f(cy - y)} ${f(cx - rx)} ${f(cy)}Z`
    : `${a}C${f(cx - rx)} ${f(cy - y)} ${f(cx - x)} ${f(cy - ry)} ${f(cx)} ${f(cy - ry)}C${f(cx + x)} ${f(cy - ry)} ${f(cx + rx)} ${f(cy - y)} ${f(cx + rx)} ${f(cy)}C${f(cx + rx)} ${f(cy + y)} ${f(cx + x)} ${f(cy + ry)} ${f(cx)} ${f(cy + ry)}C${f(cx - x)} ${f(cy + ry)} ${f(cx - rx)} ${f(cy + y)} ${f(cx - rx)} ${f(cy)}Z`;
}
