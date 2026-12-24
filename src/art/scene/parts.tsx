// Reusable scenery, drawn inside a scene's own coordinate system. Provisional
// complements: none of these exist in the Figma library. They follow the
// masters' construction (flat fills, tonal passes, rounded silhouettes, no
// outline, no gradient, no blurred shadow) and every layer is named so an
// illustrator can replace it. They are never interactive.

import type { CSSProperties } from 'react';
import ambient from './ambient.module.css';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Striped awning on a rod, with shallow scallops. */
export function Awning({ x, y, width, height = 64, stripes = 14, shadow, tone = 'guava' }: { x: number; y: number; width: number; height?: number; stripes?: number; shadow?: string; tone?: 'guava' | 'lilac' | 'moss' | 'butter' }) {
  const w = width / stripes;
  const scallop = Math.min(w / 2, 26);
  if (shadow) {
    // The awning's flat cast shadow: its silhouette in one tone, for the surface behind it.
    return (
      <g data-layer="awning / shadow" fill={shadow}>
        <rect x={x} y={y} width={width} height={height} />
        {range(stripes).map((i) => (
          <path key={i} d={`M${x + i * w} ${y + height} A ${w / 2} ${scallop} 0 0 0 ${x + (i + 1) * w} ${y + height} Z`} />
        ))}
      </g>
    );
  }
  return (
    <g data-layer="awning">
      <g data-layer="awning / stripes">
        {range(stripes).map((i) => {
          const sx = x + i * w;
          const light = i % 2 === 1;
          return (
            <g key={i}>
              <rect x={sx} y={y} width={w + 0.5} height={height} fill={light ? 'var(--cream)' : `var(--${tone})`} />
              <rect x={sx} y={y} width={w + 0.5} height={height * 0.22} fill={light ? 'var(--scene-cream-3)' : `var(--scene-${tone}-shade)`} />
              <path d={`M${sx} ${y + height} A ${w / 2} ${scallop} 0 0 0 ${sx + w} ${y + height} Z`} fill={light ? 'var(--cream)' : `var(--${tone})`} />
            </g>
          );
        })}
      </g>
      <g data-layer="awning / rod">
        <rect x={x - 14} y={y - 12} width={width + 28} height={14} rx={7} fill="var(--scene-plum-3)" />
        <circle cx={x - 14} cy={y - 5} r={11} fill="var(--scene-gold-1)" />
        <circle cx={x + width + 14} cy={y - 5} r={11} fill="var(--scene-gold-1)" />
      </g>
    </g>
  );
}

/** Small wooden wall shelf with two brackets. y is the shelf's top surface. */
export function WallShelf({ x, y, width }: { x: number; y: number; width: number }) {
  return (
    <g data-layer="wall shelf">
      <path d={`M${x + 22} ${y + 18} h16 v24 q0 6 -6 6 h-4 q-6 0 -6 -6 Z`} fill="var(--scene-wood-3)" />
      <path d={`M${x + width - 38} ${y + 18} h16 v24 q0 6 -6 6 h-4 q-6 0 -6 -6 Z`} fill="var(--scene-wood-3)" />
      <rect x={x} y={y} width={width} height={10} rx={4} fill="var(--scene-wood-1)" />
      <rect x={x} y={y + 8} width={width} height={12} rx={4} fill="var(--scene-wood-3)" />
    </g>
  );
}

/** Glass jar of dulce de leche with a plum lid. (x, bottom) is its base center. */
export function Jar({ x, bottom, width = 80, height = 104 }: { x: number; bottom: number; width?: number; height?: number }) {
  const left = x - width / 2;
  const top = bottom - height;
  return (
    <g data-layer="jar">
      <rect data-layer="jar / glass" x={left} y={top} width={width} height={height} rx={Math.min(20, width * 0.25)} fill="var(--scene-lilac-light)" />
      <rect data-layer="jar / dulce de leche" x={left + width * 0.09} y={top + height * 0.42} width={width * 0.82} height={height * 0.58 - width * 0.09} rx={Math.min(14, width * 0.18)} fill="var(--scene-dulce-1)" />
      <rect x={left + width * 0.09} y={top + height * 0.42} width={width * 0.82} height={Math.min(10, height * 0.1)} rx={Math.min(5, height * 0.05)} fill="var(--scene-dulce-2)" />
      <rect data-layer="jar / label" x={left + width * 0.18} y={top + height * 0.56} width={width * 0.64} height={height * 0.23} rx={Math.min(6, width * 0.08)} fill="var(--cream)" />
      <rect data-layer="jar / highlight" x={left + width * 0.15} y={top + height * 0.13} width={width * 0.1} height={height * 0.3} rx={width * 0.05} fill="var(--cream)" />
      <rect data-layer="jar / lid" x={left - width * 0.05} y={top - height * 0.15} width={width * 1.1} height={height * 0.21} rx={Math.min(9, width * 0.11)} fill="var(--scene-plum-2)" />
      <rect x={left - width * 0.05} y={top - height * 0.15} width={width * 1.1} height={height * 0.08} rx={Math.min(4, width * 0.05)} fill="var(--scene-plum-1)" />
    </g>
  );
}

/** Potted plant: terracotta pot, leaves in the greens of Ramiro's apron. */
export function Plant({ x, bottom, scale = 1 }: { x: number; bottom: number; scale?: number }) {
  const leaf = 'M0 0 C 10 -26 34 -40 54 -38 C 46 -16 26 2 0 0 Z';
  const leaves: [number, number, number, string][] = [
    [-6, -58, -120, 'var(--scene-green-1)'],
    [4, -60, -64, 'var(--scene-green-2)'],
    [-2, -66, -96, 'var(--scene-green-3)'],
    [-10, -52, -150, 'var(--scene-green-2)'],
    [8, -54, -30, 'var(--scene-green-1)'],
  ];
  return (
    <g data-layer="plant" transform={`translate(${x} ${bottom}) scale(${scale})`}>
      <g data-layer="plant / leaves">
        {leaves.map(([lx, ly, rot, fill], i) => (
          <g key={i} transform={`translate(${lx} ${ly}) rotate(${rot})`}>
            <path d={leaf} fill={fill} className={ambient.leaf} style={leafSway(i, x)} />
          </g>
        ))}
      </g>
      <g data-layer="plant / pot">
        <path d="M-34 -58 H34 L26 0 H-26 Z" fill="var(--scene-terracotta-1)" />
        <rect x={-40} y={-66} width={80} height={16} rx={6} fill="var(--scene-terracotta-2)" />
      </g>
    </g>
  );
}

/** Each leaf on its own period and phase, so no two plants (or leaves) ever line up. */
export function leafSway(i: number, seed = 0): CSSProperties {
  const k = (i * 7 + Math.round(seed)) % 11;
  return { '--period': `${4.6 + k * 0.29}s`, '--offset': `${-k * 0.83}s`, '--reach': `${1.6 + (k % 4) * 0.45}deg` } as CSSProperties;
}

/** Rolling pin lying on a surface, seen from the front. (x, y) is its resting center. */
export function RollingPin({ x, y, length = 260, angle = 0 }: { x: number; y: number; length?: number; angle?: number }) {
  const body = length * 0.66;
  const handle = (length - body) / 2;
  return (
    <g data-layer="rolling pin" transform={`translate(${x} ${y}) rotate(${angle})`}>
      <ellipse data-layer="rolling pin / shadow" cx={6} cy={4} rx={length * 0.48} ry={9} fill="var(--scene-cream-shadow)" />
      <rect data-layer="rolling pin / handles" x={-length / 2} y={-22} width={length} height={16} rx={8} fill="var(--scene-wood-3)" />
      <rect data-layer="rolling pin / body" x={-body / 2} y={-34} width={body} height={34} rx={17} fill="var(--scene-wood-1)" />
      <rect x={-body / 2 + 14} y={-28} width={body - 28} height={7} rx={3.5} fill="var(--cream)" />
      <rect x={-body / 2} y={-12} width={body} height={12} rx={6} fill="var(--scene-wood-2)" />
      <circle cx={-length / 2 + handle * 0.3} cy={-14} r={4} fill="var(--scene-wood-4)" />
    </g>
  );
}

/** Striped tea towel hanging over an edge. (x, y) is where it folds over; it falls downward. */
export function Towel({ x, y, width = 96, drop = 120 }: { x: number; y: number; width?: number; drop?: number }) {
  const stripes = [0.18, 0.5, 0.82];
  return (
    <g data-layer="towel">
      <rect data-layer="towel / fold on top" x={x} y={y - 30} width={width} height={34} rx={8} fill="var(--cream)" />
      <rect x={x} y={y - 18} width={width} height={8} fill="var(--guava)" />
      <path data-layer="towel / hanging" d={`M${x} ${y} H${x + width} V${y + drop - 10} Q${x + width} ${y + drop} ${x + width - 10} ${y + drop} H${x + 10} Q${x} ${y + drop} ${x} ${y + drop - 10} Z`} fill="var(--cream)" />
      {stripes.map((t) => (
        <rect key={t} x={x} y={y + drop * t} width={width} height={10} fill="var(--guava)" />
      ))}
      <rect x={x} y={y} width={width} height={12} fill="var(--scene-cream-3)" />
    </g>
  );
}

/** Cabinet front with doors and knobs, for the face of a counter. */
export function CabinetFront({ x, y, width, height, doors, tone = 'terracotta' }: { x: number; y: number; width: number; height: number; doors: number; tone?: 'terracotta' | 'plum' }) {
  const base = tone === 'plum' ? 'var(--scene-plum-2)' : 'var(--scene-terracotta-1)';
  const shade = tone === 'plum' ? 'var(--scene-plum-3)' : 'var(--scene-terracotta-2)';
  const gap = Math.min(18, height * 0.22);
  const plinth = Math.min(18, height * 0.2);
  const doorTop = y + Math.min(16, height * 0.18);
  const doorH = y + height - plinth - Math.min(10, height * 0.1) - doorTop;
  const inset = Math.min(8, doorH * 0.16);
  const dw = (width - gap * (doors + 1)) / doors;
  return (
    <g data-layer="cabinet front">
      <rect x={x} y={y} width={width} height={height} fill={base} />
      {range(doors).map((i) => {
        const dx = x + gap + i * (dw + gap);
        return (
          <g key={i} data-layer={`cabinet front / door ${i + 1}`}>
            <rect x={dx} y={doorTop} width={dw} height={doorH} rx={Math.min(10, doorH * 0.25)} fill={shade} />
            <rect x={dx + inset} y={doorTop + inset} width={dw - inset * 2} height={doorH - inset * 2} rx={Math.min(7, doorH * 0.18)} fill={base} />
            <circle cx={i % 2 === 0 ? dx + dw - inset - 14 : dx + inset + 14} cy={doorTop + doorH / 2} r={Math.min(7, doorH * 0.16)} fill="var(--scene-gold-1)" />
          </g>
        );
      })}
      <rect data-layer="cabinet front / plinth" x={x} y={y + height - plinth} width={width} height={plinth} fill={shade} />
    </g>
  );
}
