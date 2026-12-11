import type { Frame } from './actor.ts';
import { OP_C, OP_L, OP_M, type LidModel, type PoseModel } from './model.ts';

// Writes the frame into the drawing: every point starts at its rest position in
// the master and is moved by the hanging parts (hair, moustache, bow, sash,
// earring), the eyes, the arms, the head and the body, in that order, each
// weighted so the drawing bends instead of breaking. Global hop and sway are a
// single transform on the group, not per point.

const RAD = Math.PI / 180;
const r1 = (v: number) => Math.round(v * 10) / 10;

const written = new WeakMap<Element, string>();

export function deform(pose: PoseModel, f: Frame, els: SVGPathElement[]) {
  const a = pose.anatomy;
  const [nx, ny] = a.neck;
  const [hx, hy] = a.hip;
  const arms = a.arms;
  const armAngle = [f.arm0 * RAD, f.arm1 * RAD];
  const headA = f.head * RAD;
  const leanA = f.lean * RAD;
  const ear = pose.earring;
  const ec = Math.cos(f.ear);
  const es = Math.sin(f.ear);
  const lc = Math.cos(leanA);
  const ls = Math.sin(leanA);
  const [hnx, hny] = f.hairN;
  const [hfx, hfy] = f.hairF;
  const [stx, sty] = f.stache;
  const [bwx, bwy] = f.bow;
  const [ssx, ssy] = f.sash;

  // What carries every point after its own part has moved it: the arms around the
  // shoulders, the head around the neck, the upper body around the hip, the crouch.
  const carry = (path: PoseModel['paths'][number], pi: number, x: number, y: number): [number, number] => {
    for (let k = 0; k < arms.length; k++) {
      const wa = path.arms[k];
      if (!wa) continue;
      const ang = armAngle[k]! * wa[pi]!;
      if (!ang) continue;
      const arm = arms[k]!;
      const cs = Math.cos(ang);
      const sn = Math.sin(ang);
      const dx = x - arm.shoulder[0];
      const dy = y - arm.shoulder[1];
      x = arm.shoulder[0] + dx * cs - dy * sn;
      y = arm.shoulder[1] + dx * sn + dy * cs;
    }
    if (path.head) {
      const ang = headA * path.head[pi]!;
      if (ang) {
        const cs = Math.cos(ang);
        const sn = Math.sin(ang);
        const dx = x - nx;
        const dy = y - ny;
        x = nx + dx * cs - dy * sn;
        y = ny + dx * sn + dy * cs;
      }
    }
    const wu = path.upper[pi]!;
    if (wu > 0 && leanA) {
      const cs = wu === 1 ? lc : Math.cos(leanA * wu);
      const sn = wu === 1 ? ls : Math.sin(leanA * wu);
      const dx = x - hx;
      const dy = y - hy;
      x = hx + dx * cs - dy * sn;
      y = hy + dx * sn + dy * cs;
    }
    return [x, y + f.crouch * path.crouch[pi]!];
  };
  const lidCache = new Map<number, LidFrame | null>();

  for (let i = 0; i < pose.paths.length; i++) {
    const path = pose.paths[i]!;
    const el = els[i];
    if (!el) continue;
    const rest = path.rest;
    const n = rest.length / 2;
    const eye = path.eye ? pose.eyes[path.eye.index] : undefined;
    if (eye?.lid && (path.eye!.lid || path.eye!.lash)) {
      let lf = lidCache.get(path.eye!.index);
      if (lf === undefined) lidCache.set(path.eye!.index, (lf = lidFrame(eye.lid, f.blink, f.lower ?? 0)));
      const shown = !!lf;
      if (shown !== (el.getAttribute('visibility') === 'visible')) el.setAttribute('visibility', shown ? 'visible' : 'hidden');
      if (!lf) continue;
      const L = eye.lid;
      const piece = path.eye!.lash ? null : L.pieces[path.eye!.piece!]!;
      const polys = !piece ? lf.lash : (piece.lower ? lf.under : lf.skin).flatMap((poly) => {
        const cut = clipConvex(poly, piece.region);
        return cut.length > 4 ? [cut] : [];
      });
      let ld = '';
      for (const poly of polys) {
        for (let k = 0; k < poly.length; k += 2) {
          const u = poly[k]!;
          const v = poly[k + 1]!;
          const [x, y] = carry(path, 0, L.ox + u * L.ca - v * L.sa, L.oy + u * L.sa + v * L.ca);
          ld += (k ? 'L' : 'M') + r1(x) + ' ' + r1(y);
        }
        ld += 'Z';
      }
      if (written.get(el) !== ld) {
        el.setAttribute('d', ld);
        written.set(el, ld);
      }
      continue;
    }
    let d = '';
    let pi = 0;
    const probe: number[] | null = path.probe ? [] : null;
    for (let o = 0; o < path.ops.length; o++) {
      const op = path.ops[o]!;
      if (op === OP_M) d += 'M';
      else if (op === OP_L) d += 'L';
      else if (op === OP_C) d += 'C';
      else {
        d += 'Z';
        continue;
      }
      const count = op === OP_C ? 3 : 1;
      for (let c = 0; c < count; c++, pi++) {
        if (pi >= n) break;
        let x = rest[pi * 2]!;
        let y = rest[pi * 2 + 1]!;

        if (path.hair) {
          const w = path.hair[pi]!;
          if (w > 0) {
            const w2 = w * w;
            x += hnx * w + (hfx - hnx) * w2;
            y += hny * w + (hfy - hny) * w2;
            // A ripple travelling from the scalp to the ends, across the strands.
            const dir = path.hairDir!;
            const ux = dir[pi * 3]!;
            const uy = dir[pi * 3 + 1]!;
            const dn = dir[pi * 3 + 2]!;
            const ph = f.wave - dn * 5.5;
            const amp = f.waveAmp * w2;
            const across = Math.sin(ph) * amp + Math.sin(ph * 0.61 + 1.7) * amp * 0.5;
            const along = Math.sin(ph * 0.73 + 0.4) * amp * 0.35;
            x += -uy * across + ux * along;
            y += ux * across + uy * along;
          }
        }
        if (path.stache) {
          const w = path.stache[pi]!;
          x += stx * w;
          y += sty * w;
        }
        if (path.bow) {
          const w = path.bow[pi]!;
          x += bwx * w;
          y += bwy * w;
        }
        if (path.sash) {
          const w = path.sash[pi]!;
          x += ssx * w;
          y += ssy * w;
        }
        if (path.earring && ear) {
          const dx = x - ear.x;
          const dy = y - ear.y;
          x = ear.x + dx * ec - dy * es;
          y = ear.y + dx * es + dy * ec;
        }
        if (eye && path.eye!.pupil && !path.eye!.behind) {
          // Looks around without leaving the white.
          const roomX = Math.max(0, (eye.w - eye.pw) / 2) * 0.8;
          const roomY = Math.max(0, (eye.h - eye.ph) / 2) * 0.7;
          // (the drawing's own placement always stands, even where it leans past that room)
          const rx = eye.pcx - eye.cx;
          const ry = eye.pcy - eye.cy;
          const tx = Math.max(Math.min(rx, -roomX), Math.min(Math.max(rx, roomX), rx + f.px * eye.w * 0.17));
          const ty = Math.max(Math.min(ry, -roomY), Math.min(Math.max(ry, roomY), ry + f.py * eye.h * 0.14));
          x += eye.cx + tx - eye.pcx;
          y += eye.cy + ty - eye.pcy;
        }
        [x, y] = carry(path, pi, x, y);
        d += r1(x) + ' ' + r1(y) + (c < count - 1 ? ' ' : '');
        probe?.push(x, y);
      }
    }
    if (probe) {
      // The prop drawn after the handle goes where the handle went: turned and sized
      // as the hand carries it, never bent.
      const [x0, y0, x1, y1] = probe as [number, number, number, number];
      const rx = rest[2]! - rest[0]!;
      const ry = rest[3]! - rest[1]!;
      const ang = Math.atan2(y1 - y0, x1 - x0) - Math.atan2(ry, rx);
      const s = Math.hypot(x1 - x0, y1 - y0) / (Math.hypot(rx, ry) || 1);
      const t = `translate(${r1(x0)} ${r1(y0)}) rotate(${Math.round(((ang * 180) / Math.PI) * 100) / 100}) scale(${Math.round(s * 1000) / 1000}) translate(${-rest[0]!} ${-rest[1]!})`;
      const g = el.nextElementSibling;
      if (g && written.get(g) !== t) {
        g.setAttribute('transform', t);
        written.set(g, t);
      }
      continue;
    }
    // Parts at rest (the feet, mostly) don't change from frame to frame: skip the write.
    if (written.get(el) !== d) {
      el.setAttribute('d', d);
      written.set(el, d);
    }
  }
}

interface LidFrame {
  /** the skin of the upper lid and of the lower one, as polygons in the eye's frame (u v pairs) */
  skin: Float32Array[];
  under: Float32Array[];
  /** the lid's dark edge */
  lash: Float32Array[];
}

const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * One frame of an eye's lids. The upper lid's edge goes from the white's upper contour
 * to the line where the lids meet, three quarters of the way down the opening; the
 * lower lid rises from the white's lower contour to meet it. The skin covers what each
 * lid has passed, and the eye's own dark upper line rides the upper edge. `blink` shuts
 * both; `lower` raises the lower lid alone (a squint, a smile pushing the cheek up).
 */
export function lidFrame(L: LidModel, blink: number, lower: number): LidFrame | null {
  const bu = Math.min(1, Math.max(0, blink));
  const bl = Math.min(1, Math.max(bu, lower * 0.6));
  if (bu < 0.004 && bl < 0.004) return null;
  const n = L.u.length;
  const shift = new Float32Array(n).fill(NaN);
  // where the lids meet: three quarters of the way down, smoothed so it reads as one curve
  const meets = new Float32Array(n).fill(NaN);
  for (let c = 0; c < n; c++) if (Number.isFinite(L.white[c]!)) meets[c] = L.white[c]! + (L.bottom[c]! - L.white[c]!) * 0.74;
  for (let pass = 0; pass < 3; pass++) {
    const prev = meets.slice();
    for (let c = 0; c < n; c++) {
      if (!Number.isFinite(prev[c]!)) continue;
      const a = Number.isFinite(prev[c - 1] ?? NaN) ? prev[c - 1]! : prev[c]!;
      const b = Number.isFinite(prev[c + 1] ?? NaN) ? prev[c + 1]! : prev[c]!;
      meets[c] = Math.min(L.bottom[c]!, (a + 2 * prev[c]! + b) / 4);
    }
  }
  const meet = (c: number) => meets[c]!;
  for (let c = 0; c < n; c++) if (Number.isFinite(L.white[c]!)) shift[c] = (meet(c) - L.white[c]!) * bu;
  // columns where only the rim shows ride with the nearest column of white
  for (let c = 0; c < n; c++) {
    if (Number.isFinite(shift[c]!) || !Number.isFinite(L.top[c]!)) continue;
    for (let d = 1; d < n; d++) {
      const a = shift[c - d];
      const b = shift[c + d];
      if (a !== undefined && Number.isFinite(a)) {
        shift[c] = a;
        break;
      }
      if (b !== undefined && Number.isFinite(b)) {
        shift[c] = b;
        break;
      }
    }
    if (!Number.isFinite(shift[c]!)) shift[c] = 0;
    // (an outline going down the eye's side stays as drawn: the lid's edge slides down
    // inside it, never past its end)
    const room = Number.isFinite(L.rimLow[c]!) ? Math.max(0, L.bottom[c]! - L.rimLow[c]!) : 0;
    shift[c] = Math.min(shift[c]!, room);
  }
  const pad = 0.7 * ease(Math.min(1, Math.max(bu, bl) * 3));
  const runs = (ok: (c: number) => boolean, upper: (c: number) => number, below: (c: number) => number, ext = 0) => {
    const out: Float32Array[] = [];
    let c = 0;
    while (c < n) {
      if (!ok(c)) {
        c++;
        continue;
      }
      const start = c;
      while (c < n && ok(c)) c++;
      const pts: number[] = [];
      // (past its first and last column by `ext`: a steep end of a shape falls between columns)
      if (ext) pts.push(L.u[start]! - ext, upper(start));
      for (let k = start; k < c; k++) pts.push(L.u[k]!, upper(k));
      if (ext) pts.push(L.u[c - 1]! + ext, upper(c - 1), L.u[c - 1]! + ext, below(c - 1));
      for (let k = c - 1; k >= start; k--) pts.push(L.u[k]!, below(k));
      if (ext) pts.push(L.u[start]! - ext, below(start));
      if (c - start >= 2) out.push(new Float32Array(pts));
    }
    return out;
  };
  const hasWhite = (c: number) => Number.isFinite(L.white[c]!);
  const rim = (c: number) => L.rim && Number.isFinite(L.rimTop[c]!);
  // The eye's own line rides the lid's edge, keeping its width measured across the line
  // rather than down the column (a steep stretch of outline laid flat would come out heavy).
  const slope = (f: (k: number) => number, c: number) => {
    const a = rim(c - 1) ? c - 1 : c;
    const b = rim(c + 1) ? c + 1 : c;
    return b > a ? (f(b) - f(a)) / (L.u[b]! - L.u[a]!) : 0;
  };
  // the lid's edge: the white's top come down (under a line, the line's lower side)
  const edge = (c: number) => (hasWhite(c) ? L.white[c]! : rim(c) ? L.rimLow[c]! : L.top[c]!) + shift[c]!;
  const rest = (c: number) => edge(c) - shift[c]!;
  const width = (c: number) => ((L.rimLow[c]! - L.rimTop[c]!) * Math.hypot(1, slope(edge, c))) / Math.hypot(1, slope(rest, c));
  const now = (c: number) => edge(c) - width(c);
  // Skin over what the lid has passed: the opening down to the edge, and where only the
  // line shows (its ends), the place it has left.
  const skin =
    bu > 0.004
      ? runs(
          (c) => hasWhite(c) || rim(c),
          (c) => L.top[c]! - pad,
          (c) => Math.max(L.top[c]! - pad, hasWhite(c) ? Math.min(L.bottom[c]! + pad, edge(c)) : now(c) + pad),
          pad,
        )
      : [];
  const under: Float32Array[] = [];
  if (bl > 0.004) {
    const rise = (c: number) => L.bottom[c]! - (L.bottom[c]! - meet(c)) * bl;
    under.push(...runs(hasWhite, (c) => Math.max(edge(c), rise(c)) - (bu > 0.98 ? pad : 0), (c) => L.bottom[c]! + pad));
  }
  let lash: Float32Array[] = [];
  if (L.rim) {
    lash = bu > 0.004 ? runs(rim, now, (c) => edge(c) + pad * 0.5) : [];
  } else if (bu > 0.004) {
    const t = L.line * ease(Math.min(1, bu / 0.35));
    const span = L.u[n - 1]! - L.u[0]! || 1;
    // (a brow drawn over the eye covers the line where it crosses: nothing to trim here)
    lash = runs(hasWhite, (c) => edge(c) - t * Math.sqrt(Math.sin(Math.PI * ((L.u[c]! - L.u[0]!) / span))), (c) => edge(c) + pad * 0.5);
  }
  return { skin, under, lash };
}

/** A polygon (u v pairs) cut to a convex region wound counter-clockwise on screen (Sutherland–Hodgman). */
function clipConvex(poly: Float32Array, region: Float32Array) {
  let out = Array.from(poly);
  for (let e = 0; e < region.length && out.length; e += 2) {
    const ax = region[e]!;
    const ay = region[e + 1]!;
    const bx = region[(e + 2) % region.length]!;
    const by = region[(e + 3) % region.length]!;
    const side = (px: number, py: number) => (bx - ax) * (py - ay) - (by - ay) * (px - ax);
    const input = out;
    out = [];
    for (let k = 0; k < input.length; k += 2) {
      const px = input[k]!;
      const py = input[k + 1]!;
      const qx = input[(k + 2) % input.length]!;
      const qy = input[(k + 3) % input.length]!;
      const sp = side(px, py);
      const sq = side(qx, qy);
      if (sp >= 0) out.push(px, py);
      if ((sp >= 0) !== (sq >= 0)) {
        const t = sp / (sp - sq);
        out.push(px + (qx - px) * t, py + (qy - py) * t);
      }
    }
  }
  return new Float32Array(out);
}

/** The hop and the weight shift, around the feet. */
export function groupTransform(pose: PoseModel, f: Frame) {
  const [gx, gy] = pose.anatomy.ground;
  return `translate(${r1(f.x)} ${r1(f.y)}) rotate(${Math.round(f.rot * 100) / 100} ${gx} ${gy})`;
}
