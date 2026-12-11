import type { Frame } from './actor.ts';
import { OP_C, OP_L, OP_M, type PoseModel } from './model.ts';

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
  const blink = f.blink;

  for (let i = 0; i < pose.paths.length; i++) {
    const path = pose.paths[i]!;
    const el = els[i];
    if (!el) continue;
    const rest = path.rest;
    const n = rest.length / 2;
    const eye = path.eye ? pose.eyes[path.eye.index] : undefined;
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
        if (eye) {
          const part = path.eye!;
          // The opening's own curve, top and bottom, at this x.
          const top = eye.top ?? eye.cy - eye.h / 2;
          const halfW = eye.w / 2;
          if (part.patch) {
            // stays as drawn
          } else if (part.lid) {
            // Comes down from the top edge, over the eyeball: the middle leads and the
            // corners follow, so the lid's edge is an arc, never a straight blind; shut,
            // it is the whole opening.
            y = top + (y - top) * lidAt(blink, x - eye.cx, halfW);
          } else if (part.lash) {
            // The lid's dark edge rides it down and settles into the closed eye's curve.
            const half = eye.w * 0.52;
            const t = Math.min(1, Math.max(0, (x - eye.cx + half) / (2 * half)));
            const lower = eye.cy + eye.h * 0.16 + eye.h * 0.2 * Math.sin(Math.PI * t);
            const u = Math.min(1, Math.abs(x - eye.cx) / halfW);
            const bottom = eye.cy + (eye.h / 2) * Math.sqrt(1 - u * u);
            const edge = top + (bottom - top) * lidAt(blink, x - eye.cx, halfW);
            const settle = Math.min(1, Math.max(0, (blink - 0.7) / 0.3));
            y += (edge - lower) * (1 - settle * settle * (3 - 2 * settle));
          } else if (part.pupil) {
            // Looks around without leaving the white.
            const roomX = Math.max(0, (eye.w - eye.pw) / 2) * 0.8;
            const roomY = Math.max(0, (eye.h - eye.ph) / 2) * 0.7;
            // (the drawing's own placement always stands, even where it leans past that room)
            const rx = eye.pcx - eye.cx;
            const ry = eye.pcy - eye.cy;
            const tx = Math.max(Math.min(rx, -roomX), Math.min(Math.max(rx, roomX), rx + f.px * eye.w * 0.17));
            const ty = Math.max(Math.min(ry, -roomY), Math.min(Math.max(ry, roomY), ry + f.py * eye.h * 0.14));
            const sx = part.behind ? 0 : eye.cx + tx - eye.pcx;
            const sy = part.behind ? 0 : eye.cy + ty - eye.pcy;
            x += sx;
            y += sy;
            if (blink > 0) {
              // The falling lid trims the pupil (and its glint) from above; shut, the lash line takes over.
              const u = Math.min(1, Math.abs(x - eye.cx) / halfW);
              const bottom = eye.cy + (eye.h / 2) * Math.sqrt(1 - u * u);
              const edge = top + (bottom - top) * lidAt(blink, x - eye.cx, halfW);
              y = Math.min(Math.max(y, edge), Math.max(edge, bottom));
            }
          }
        }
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
        y += f.crouch * path.crouch[pi]!;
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
    if (path.underlay) {
      const fill = blink > 0.02 ? path.underlay[1] : path.underlay[0];
      if (el.getAttribute('fill') !== fill) el.setAttribute('fill', fill);
    }
    if (path.eye?.lash) {
      // The lashes come in with the lid, not at the last moment.
      const shown = blink > 0.18;
      if (shown !== (el.getAttribute('visibility') === 'visible')) el.setAttribute('visibility', shown ? 'visible' : 'hidden');
      const o = String(Math.round(Math.min(1, Math.max(0, (blink - 0.18) / 0.27)) * 20) / 20);
      if (shown && el.getAttribute('opacity') !== o) el.setAttribute('opacity', o);
    }
    if (path.eye?.lid || path.eye?.patch) {
      const open = blink < 0.01;
      if (open !== (el.getAttribute('visibility') === 'hidden')) el.setAttribute('visibility', open ? 'hidden' : 'visible');
      // A hair wider than the opening, so no light seam rings the shut eye.
      if (!el.hasAttribute('stroke')) {
        el.setAttribute('stroke', el.getAttribute('fill') ?? 'none');
        el.setAttribute('stroke-width', '2.5');
      }
    }
  }
}

/**
 * How far down the lid is at a point `dx` from the eye's middle: the middle leads,
 * the corners trail (an upper lid follows the round of the eyeball). 1 everywhere when shut.
 */
export function lidAt(blink: number, dx: number, halfW: number) {
  if (blink <= 0 || blink >= 1) return blink <= 0 ? 0 : 1;
  const u = Math.min(1, Math.abs(dx) / (halfW || 1));
  return Math.pow(blink, 1 + 0.9 * u * u);
}

/** The hop and the weight shift, around the feet. */
export function groupTransform(pose: PoseModel, f: Frame) {
  const [gx, gy] = pose.anatomy.ground;
  return `translate(${r1(f.x)} ${r1(f.y)}) rotate(${Math.round(f.rot * 100) / 100} ${gx} ${gy})`;
}
