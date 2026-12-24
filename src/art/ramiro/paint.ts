import type { Shape } from './draw/figure.ts';

const NS = 'http://www.w3.org/2000/svg';
let painters = 0;

interface Slot {
  el: SVGPathElement;
  now: Record<string, string>;
  clip?: { box: SVGClipPathElement; path: SVGPathElement; d: string };
}

/** Writes a list of shapes into a group, touching only the attributes that changed since the last frame. */
export class Painter {
  private slots: Slot[] = [];
  private shown = 0;
  private id = `ramiro-${++painters}-`;
  private host: SVGGElement;

  constructor(host: SVGGElement) {
    this.host = host;
  }

  draw(shapes: readonly Shape[]) {
    shapes.forEach((s, i) => {
      const slot = (this.slots[i] ??= this.slot());
      if (s.clip) {
        const c = (slot.clip ??= this.clip(i, slot.el));
        if (c.d !== s.clip) c.path.setAttribute('d', (c.d = s.clip));
      }
      set(slot, 'd', s.d);
      set(slot, 'fill', s.line ? 'none' : s.fill);
      set(slot, 'stroke', s.line ? s.fill : '');
      set(slot, 'stroke-width', s.line ? String(s.line) : '');
      set(slot, 'fill-rule', s.rule ?? '');
      set(slot, 'transform', s.m ?? '');
      set(slot, 'clip-path', s.clip ? `url(#${this.id}${i})` : '');
    });
    // (a mouth that shuts, a burst that is over: the slots left are kept, empty)
    for (let i = shapes.length; i < this.shown; i++) set(this.slots[i]!, 'd', '');
    this.shown = shapes.length;
  }

  clear() {
    this.host.replaceChildren();
    this.slots = [];
    this.shown = 0;
  }

  private slot(): Slot {
    const el = document.createElementNS(NS, 'path');
    el.setAttribute('stroke-linejoin', 'round');
    this.host.append(el);
    return { el, now: {} };
  }

  private clip(i: number, before: SVGPathElement) {
    const box = document.createElementNS(NS, 'clipPath');
    box.id = this.id + i;
    const path = document.createElementNS(NS, 'path');
    box.append(path);
    before.before(box);
    return { box, path, d: '' };
  }
}

function set(slot: Slot, name: string, value: string) {
  if ((slot.now[name] ?? '') === value) return;
  slot.now[name] = value;
  if (value) slot.el.setAttribute(name, value);
  else slot.el.removeAttribute(name);
}
