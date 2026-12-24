import { useT } from '../i18n/lang.tsx';
import { MARKERS, type SeatIndex } from '../shared/seats.ts';

// Letter, shape and color always travel together. Each shape keeps the letter on
// its visual center (the triangle's sits lower). A cream rim outside the ink
// outline works like a sticker edge: the marker stays filled-looking even on a
// surface of its own color (A on the guava lobby, B on the butter cards table).

const SHAPES = {
  circle: <circle cx="50" cy="50" r="44" />,
  square: <rect x="8" y="8" width="84" height="84" rx="18" />,
  triangle: <path d="M50 6 L95 88 Q96 92 92 92 H8 Q4 92 5 88 Z" />,
} as const;

const LETTER_Y = { circle: 52, square: 52, triangle: 64 } as const;

export function Marker({ seat, size = 48, title, x, y }: { seat: SeatIndex; size?: number | string; title?: string; x?: number; y?: number }) {
  const marker = MARKERS[seat];
  const t = useT();
  return (
    <svg
      viewBox="0 0 100 100"
      x={x}
      y={y}
      width={size}
      height={size}
      role="img"
      aria-label={title ?? t.shell.marker(marker.letter, marker.shape)}
      style={{ flex: 'none', overflow: 'visible' }}
    >
      <g fill="var(--cream)" stroke="var(--cream)" strokeWidth="16" strokeLinejoin="round">
        {SHAPES[marker.shape]}
      </g>
      <g fill={`var(--${marker.color})`} stroke="var(--ink)" strokeWidth="6" strokeLinejoin="round">
        {SHAPES[marker.shape]}
      </g>
      <text
        x="50"
        y={LETTER_Y[marker.shape]}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--ink)"
        style={{ font: '900 46px var(--font)' }}
      >
        {marker.letter}
      </text>
    </svg>
  );
}

/** Empty seat outline: same shape, no fill, so the stage shows which place is still free. */
export function EmptySeat({ seat, size = 48 }: { seat: SeatIndex; size?: number | string }) {
  const marker = MARKERS[seat];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={{ flex: 'none', overflow: 'visible' }}>
      <g fill="none" stroke="var(--ink)" strokeWidth="4" strokeDasharray="10 9" strokeLinejoin="round" opacity="0.55">
        {SHAPES[marker.shape]}
      </g>
    </svg>
  );
}
