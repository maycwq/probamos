// Room pieces shared by the scenes: tiles, window, pendant lamp, glass dome,
// side table, flat shadows. Provisional complements like the rest of
// src/art/scene: flat fills in tonal passes, light from the upper left, shadows
// drawn as solid shapes one tone darker than the surface they fall on. Never
// interactive, never in front of anything a player has to read.

import type { CSSProperties, ReactNode } from 'react';
import ambient from './ambient.module.css';
import { leafSway } from './parts.tsx';

/** A flat shadow: a solid shape one tonal pass darker than the surface under it. */
export function Contact({ cx, cy, rx, ry, fill = 'var(--scene-cream-shadow)' }: { cx: number; cy: number; rx: number; ry: number; fill?: string }) {
  return <ellipse data-layer="contact shadow" cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} />;
}

/** Subway tiles as a pattern: grout pass under rounded tiles. Each scene passes its own id. */
export function TilePattern({ id, tile, grout, light, w = 64, h = 30 }: { id: string; tile: string; grout: string; light?: string; w?: number; h?: number }) {
  const g = 3;
  const brick = (x: number, y: number, key: string) => (
    <g key={key}>
      <rect x={x + g / 2} y={y + g / 2} width={w - g} height={h - g} rx={5} fill={tile} />
      {light && <rect x={x + g / 2 + 6} y={y + g / 2 + 4} width={w * 0.34} height={4} rx={2} fill={light} />}
    </g>
  );
  return (
    <pattern id={id} width={w} height={h * 2} patternUnits="userSpaceOnUse">
      <rect width={w} height={h * 2} fill={grout} />
      {brick(0, 0, 'a')}
      {brick(-w / 2, h, 'b')}
      {brick(w / 2, h, 'c')}
    </pattern>
  );
}

/**
 * Arched window seen from inside: wall reveal, frame, a warm sky with bushes and
 * a far roof, muntins and a sill with its shadow on the wall.
 * (x, y) is the top-left of the outer frame.
 */
/** A flat cloud: three round lobes on a flat base, w wide, its base's left end at (x, y). */
function cloud(x: number, y: number, w: number) {
  const r = w / 5;
  return `M${x} ${y} a ${r} ${r} 0 0 1 ${r * 1.4} ${-r * 0.9} a ${r * 1.3} ${r * 1.3} 0 0 1 ${r * 2.3} ${-r * 0.2} a ${r} ${r} 0 0 1 ${r * 1.3} ${r * 1.1} Z`;
}

export function ArchedWindow({ x, y, width, height, wallShade }: { x: number; y: number; width: number; height: number; wallShade: string }) {
  const r = width / 2;
  const arch = (l: number, t: number, w: number, b: number) =>
    `M${l} ${b} V${t + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${l + w} ${t + w / 2} V${b} Z`;
  const inset = 16;
  const il = x + inset;
  const iw = width - inset * 2;
  const it = y + inset;
  const bottom = y + height;
  return (
    <g data-layer="window">
      <path data-layer="window / shadow on wall" d={arch(x + 14, y + 10, width, bottom + 14)} fill={wallShade} />
      <path data-layer="window / frame" d={arch(x, y, width, bottom)} fill="var(--scene-wood-3)" />
      <path d={arch(x + 6, y + 6, width - 12, bottom)} fill="var(--scene-wood-1)" />
      <path data-layer="window / reveal" d={arch(il - 4, it - 4, iw + 8, bottom)} fill="var(--scene-wood-2)" />
      <clipPath id={`win-${x}-${y}`}>
        <path d={arch(il + 6, it + 6, iw - 6, bottom)} />
      </clipPath>
      <g clipPath={`url(#win-${x}-${y})`} data-layer="window / view">
        <rect x={il} y={it} width={iw} height={height} fill="var(--scene-sky)" />
        <circle cx={il + iw * 0.72} cy={it + iw * 0.5} r={iw * 0.16} fill="var(--scene-sky-sun)" />
        {/* A flat cloud in the glass tone (cool against the warm sky), crossing behind the hills. */}
        <g data-layer="window / cloud" className={ambient.cloud} style={{ '--from': `${-iw * 0.75}px`, '--to': `${iw * 1.25}px`, '--rest': `${iw * 0.1}px`, '--period': `${58 + (x % 23)}s`, '--offset': `${-((x * 7) % 50)}s` } as CSSProperties}>
          <path d={cloud(il, it + iw * 0.4, iw * 0.42)} fill="var(--scene-glass)" />
        </g>
        <path d={`M${il} ${bottom - height * 0.3} h${iw * 0.4} l${iw * 0.12} ${-height * 0.09} l${iw * 0.12} ${height * 0.09} h${iw} V${bottom} H${il} Z`} fill="var(--scene-terracotta-1)" />
        <path
          d={`M${il - 10} ${bottom} V${bottom - height * 0.22} q${iw * 0.14} ${-height * 0.16} ${iw * 0.3} ${-height * 0.02} q${iw * 0.18} ${-height * 0.2} ${iw * 0.38} ${-height * 0.02} q${iw * 0.2} ${-height * 0.14} ${iw * 0.44} ${height * 0.04} V${bottom} Z`}
          fill="var(--scene-green-3)"
        />
        <path
          d={`M${il - 10} ${bottom} V${bottom - height * 0.1} q${iw * 0.22} ${-height * 0.12} ${iw * 0.46} ${-height * 0.01} q${iw * 0.3} ${-height * 0.14} ${iw * 0.7} ${height * 0.02} V${bottom} Z`}
          fill="var(--scene-green-2)"
        />
      </g>
      <g data-layer="window / muntins" fill="var(--scene-wood-1)">
        <rect x={il + iw / 2 - 5} y={it} width={10} height={height - inset} />
        <rect x={il} y={it + r * 0.9} width={iw} height={10} />
      </g>
      <g data-layer="window / sill">
        <rect x={x - 18} y={bottom - 4} width={width + 36} height={16} rx={6} fill="var(--scene-wood-1)" />
        <rect x={x - 18} y={bottom + 10} width={width + 36} height={10} rx={4} fill="var(--scene-wood-3)" />
      </g>
    </g>
  );
}

/** Hanging lamp: cord, plum shade with a lit rim and bulb. (cx, y) is the bottom of the shade. */
export function PendantLamp({ cx, y, width = 150 }: { cx: number; y: number; width?: number }) {
  const h = width * 0.44;
  const l = cx - width / 2;
  return (
    <g data-layer="pendant lamp">
      <rect data-layer="pendant lamp / cord" x={cx - 3} y={-600} width={6} height={600 + y - h} fill="var(--scene-plum-3)" />
      <rect x={cx - 12} y={y - h - 14} width={24} height={18} rx={6} fill="var(--scene-plum-3)" />
      <ellipse data-layer="pendant lamp / bulb" cx={cx} cy={y + 2} rx={width * 0.2} ry={width * 0.09} fill="var(--scene-gold-1)" />
      <path data-layer="pendant lamp / shade" d={`M${l} ${y} C${l} ${y - h * 0.9} ${l + width * 0.2} ${y - h} ${cx} ${y - h} C${l + width * 0.8} ${y - h} ${l + width} ${y - h * 0.9} ${l + width} ${y} Z`} fill="var(--scene-plum-2)" />
      <path d={`M${l + width * 0.12} ${y - 4} C${l + width * 0.12} ${y - h * 0.62} ${l + width * 0.24} ${y - h * 0.86} ${l + width * 0.4} ${y - h * 0.92} C${l + width * 0.3} ${y - h * 0.6} ${l + width * 0.26} ${y - h * 0.3} ${l + width * 0.26} ${y - 4} Z`} fill="var(--scene-plum-1)" />
      <rect data-layer="pendant lamp / rim" x={l - 4} y={y - 6} width={width + 8} height={10} rx={5} fill="var(--scene-plum-3)" />
    </g>
  );
}

/**
 * Glass dome, drawn in two passes so whatever sits under it stays fully visible:
 * <GlassDome part="back"> before the contents, <GlassDome part="front"> after.
 * (cx, bottom) is the centre of its rim.
 */
export function GlassDome({ cx, bottom, width, height, part }: { cx: number; bottom: number; width: number; height: number; part: 'back' | 'front' }) {
  const l = cx - width / 2;
  const top = bottom - height;
  const shape = `M${l} ${bottom} V${top + width * 0.42} C${l} ${top + width * 0.08} ${l + width * 0.2} ${top} ${cx} ${top} C${l + width * 0.8} ${top} ${l + width} ${top + width * 0.08} ${l + width} ${top + width * 0.42} V${bottom} Z`;
  if (part === 'back') return <path data-layer="glass dome / glass" d={shape} fill="var(--scene-glass)" />;
  return (
    <g data-layer="glass dome / front">
      <path d={shape} fill="none" stroke="var(--scene-glass-edge)" strokeWidth={4} />
      <path d={`M${l + width * 0.16} ${bottom - height * 0.2} V${top + width * 0.4} C${l + width * 0.16} ${top + width * 0.2} ${l + width * 0.26} ${top + width * 0.12} ${l + width * 0.36} ${top + width * 0.1}`} fill="none" stroke="var(--cream)" strokeWidth={7} strokeLinecap="round" />
      <path d={`M${l + width * 0.84} ${bottom - height * 0.5} V${bottom - height * 0.34}`} stroke="var(--cream)" strokeWidth={5} strokeLinecap="round" />
      <ellipse data-layer="glass dome / knob" cx={cx} cy={top - 2} rx={width * 0.09} ry={width * 0.04} fill="var(--scene-plum-3)" />
      <circle cx={cx} cy={top - width * 0.07} r={width * 0.07} fill="var(--scene-plum-2)" />
      <circle cx={cx - width * 0.02} cy={top - width * 0.09} r={width * 0.025} fill="var(--scene-plum-1)" />
      <rect data-layer="glass dome / rim" x={l - 4} y={bottom - 6} width={width + 8} height={10} rx={5} fill="var(--scene-glass-edge)" />
    </g>
  );
}

/** Small wooden side table standing on the floor. y is its top surface; floor is where the legs end. */
export function SideTable({ x, y, width, floor, children }: { x: number; y: number; width: number; floor: number; children?: ReactNode }) {
  return (
    <g data-layer="side table">
      <ellipse cx={x + width / 2 + 10} cy={floor + 2} rx={width * 0.52} ry={9} fill="var(--scene-floor-shadow)" />
      <g data-layer="side table / legs" fill="var(--scene-wood-3)">
        <rect x={x + 14} y={y + 20} width={14} height={floor - y - 20} rx={5} />
        <rect x={x + width - 28} y={y + 20} width={14} height={floor - y - 20} rx={5} />
      </g>
      <rect data-layer="side table / rail" x={x + 10} y={y + 20} width={width - 20} height={18} fill="var(--scene-wood-4)" />
      <rect x={x + 22} y={floor - 70} width={width - 44} height={10} rx={4} fill="var(--scene-wood-3)" />
      <rect data-layer="side table / top" x={x} y={y} width={width} height={12} rx={5} fill="var(--scene-wood-1)" />
      <rect x={x} y={y + 10} width={width} height={14} rx={5} fill="var(--scene-wood-2)" />
      {children}
    </g>
  );
}

/** Lace doily under a jar or a stand: cream disc with a scalloped edge, seen from above. */
export function Doily({ cx, cy, rx, ry }: { cx: number; cy: number; rx: number; ry: number }) {
  const n = 14;
  return (
    <g data-layer="doily">
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return <circle key={i} cx={cx + Math.cos(a) * rx} cy={cy + Math.sin(a) * ry} r={ry * 0.42} fill="var(--cream)" />;
      })}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="var(--cream)" />
      <ellipse cx={cx} cy={cy} rx={rx * 0.72} ry={ry * 0.62} fill="var(--scene-cream-1)" />
    </g>
  );
}

/** A stack of small dessert plates. (cx, bottom) is the base of the stack. */
export function PlateStack({ cx, bottom, width = 120, count = 4 }: { cx: number; bottom: number; width?: number; count?: number }) {
  return (
    <g data-layer="plate stack">
      {Array.from({ length: count }, (_, i) => {
        const y = bottom - 8 - i * 11;
        return (
          <g key={i}>
            <ellipse cx={cx} cy={y + 3} rx={width / 2} ry={9} fill="var(--scene-cream-3)" />
            <ellipse cx={cx} cy={y} rx={width / 2} ry={9} fill="var(--cream)" />
          </g>
        );
      })}
      <ellipse cx={cx} cy={bottom - 8 - (count - 1) * 11} rx={width * 0.34} ry={5} fill="var(--scene-cream-2)" />
    </g>
  );
}

/** Utensil pot: whisk and spatula in a cream crock with a guava band. (x, bottom) is its base centre. */
export function UtensilPot({ x, bottom, scale = 1 }: { x: number; bottom: number; scale?: number }) {
  return (
    <g data-layer="utensil pot" transform={`translate(${x} ${bottom}) scale(${scale})`}>
      <g data-layer="utensil pot / whisk">
        <rect x={-22} y={-150} width={8} height={90} rx={4} transform="rotate(-12 -18 -60)" fill="var(--scene-plum-2)" />
        <g transform="rotate(-12 -18 -60)" fill="none" stroke="var(--scene-glass-edge)" strokeWidth={4}>
          <path d="M-18 -150 C-44 -180 -40 -214 -18 -216 C4 -214 8 -180 -18 -150 Z" />
          <path d="M-18 -150 C-32 -180 -30 -210 -18 -216 C-6 -210 -4 -180 -18 -150 Z" />
        </g>
      </g>
      <g data-layer="utensil pot / spatula" transform="rotate(14 16 -60)">
        <rect x={12} y={-150} width={8} height={92} rx={4} fill="var(--scene-wood-3)" />
        <rect x={0} y={-196} width={32} height={50} rx={12} fill="var(--guava)" />
        <rect x={6} y={-190} width={8} height={30} rx={4} fill="var(--scene-guava-light)" />
      </g>
      <g data-layer="utensil pot / pot">
        <path d="M-40 -78 H40 V-10 Q40 0 30 0 H-30 Q-40 0 -40 -10 Z" fill="var(--cream)" />
        <rect x={-40} y={-56} width={80} height={12} fill="var(--guava)" />
        <rect x={-40} y={-38} width={80} height={6} fill="var(--guava)" />
        <rect x={-44} y={-84} width={88} height={14} rx={7} fill="var(--scene-cream-3)" />
        <rect x={26} y={-70} width={14} height={70} fill="var(--scene-cream-2)" />
      </g>
    </g>
  );
}

/** Trailing plant in a pot: leaves on top and a vine hanging over the shelf edge. (x, bottom) is the pot's base. */
export function TrailingPlant({ x, bottom, scale = 1, trail = 120 }: { x: number; bottom: number; scale?: number; trail?: number }) {
  const leaf = 'M0 0 C 6 -14 20 -22 32 -20 C 28 -8 16 2 0 0 Z';
  const vine: [number, number, number, string][] = [];
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    vine.push([40 + Math.sin(t * 5) * 10, -40 + t * trail, i % 2 ? 30 : 150, i % 3 === 0 ? 'var(--scene-green-1)' : 'var(--scene-green-2)']);
  }
  return (
    <g data-layer="trailing plant" transform={`translate(${x} ${bottom}) scale(${scale})`}>
      <g className={ambient.vine}>
      <path data-layer="trailing plant / vine" d={`M30 -44 C 50 -30 34 ${trail * 0.4} 46 ${trail * 0.9}`} fill="none" stroke="var(--scene-green-1)" strokeWidth={4} strokeLinecap="round" />
      {vine.map(([vx, vy, rot, fill], i) => (
        <path key={`v${i}`} d={leaf} transform={`translate(${vx} ${vy}) rotate(${rot})`} fill={fill} />
      ))}
      </g>
      {[
        [-30, -58, -150, 'var(--scene-green-2)'],
        [-8, -66, -110, 'var(--scene-green-1)'],
        [10, -64, -70, 'var(--scene-green-3)'],
        [24, -56, -30, 'var(--scene-green-2)'],
        [-20, -50, 180, 'var(--scene-green-3)'],
      ].map(([lx, ly, rot, fill], i) => (
        <g key={i} transform={`translate(${lx} ${ly}) rotate(${rot})`}>
          <path d="M0 0 C 10 -22 30 -34 48 -32 C 42 -12 24 2 0 0 Z" fill={fill as string} className={ambient.leaf} style={leafSway(i + 3, x)} />
        </g>
      ))}
      <g data-layer="trailing plant / pot">
        <path d="M-36 -56 H36 L28 0 H-28 Z" fill="var(--scene-terracotta-1)" />
        <path d="M18 -56 H36 L28 0 H14 Z" fill="var(--scene-terracotta-2)" />
        <rect x={-42} y={-62} width={84} height={14} rx={6} fill="var(--scene-terracotta-2)" />
      </g>
    </g>
  );
}

/** Mixing bowl with dough, seen slightly from above. (cx, bottom) is its base. */
export function Bowl({ cx, bottom, width = 150 }: { cx: number; bottom: number; width?: number }) {
  const h = width * 0.42;
  const l = cx - width / 2;
  return (
    <g data-layer="bowl">
      <path data-layer="bowl / body" d={`M${l} ${bottom - h} H${l + width} C${l + width} ${bottom - h * 0.3} ${cx + width * 0.24} ${bottom} ${cx} ${bottom} C${cx - width * 0.24} ${bottom} ${l} ${bottom - h * 0.3} ${l} ${bottom - h} Z`} fill="var(--cream)" />
      <path d={`M${cx + width * 0.18} ${bottom - h} H${l + width} C${l + width} ${bottom - h * 0.3} ${cx + width * 0.24} ${bottom} ${cx + width * 0.1} ${bottom - 1} C${cx + width * 0.26} ${bottom - h * 0.3} ${cx + width * 0.24} ${bottom - h * 0.7} ${cx + width * 0.18} ${bottom - h} Z`} fill="var(--scene-cream-3)" />
      <rect x={l + width * 0.04} y={bottom - h * 0.62} width={width * 0.92} height={h * 0.14} fill="var(--guava)" />
      <ellipse data-layer="bowl / rim" cx={cx} cy={bottom - h} rx={width / 2} ry={h * 0.22} fill="var(--scene-cream-3)" />
      <ellipse data-layer="bowl / dough" cx={cx} cy={bottom - h + 2} rx={width * 0.44} ry={h * 0.17} fill="var(--scene-wood-1)" />
      <ellipse cx={cx - width * 0.08} cy={bottom - h - 2} rx={width * 0.2} ry={h * 0.08} fill="var(--scene-butter-light)" />
    </g>
  );
}

/** A small pile of recipe cards lying on a surface, backs up. (cx, bottom) is the base of the pile. */
export function CardPile({ cx, bottom, width = 150 }: { cx: number; bottom: number; width?: number }) {
  const t = 7;
  const layer = (i: number, fill: string, edge: string, dx: number) => (
    <g key={i}>
      <path d={`M${cx - width / 2 + dx + 14} ${bottom - (i + 1) * t - 22} H${cx + width / 2 + dx} L${cx + width / 2 + dx - 14} ${bottom - i * t - 4} H${cx - width / 2 + dx} Z`} fill={fill} />
      <rect x={cx - width / 2 + dx} y={bottom - i * t - 4} width={width - 14} height={4} fill={edge} />
    </g>
  );
  return (
    <g data-layer="card pile">
      {layer(0, 'var(--cream)', 'var(--biscuit)', 6)}
      {layer(1, 'var(--guava)', 'var(--rose)', -4)}
      {layer(2, 'var(--guava)', 'var(--rose)', 4)}
    </g>
  );
}
