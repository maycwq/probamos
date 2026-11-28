// Cake cover for ojos de confitero. Provisional scene complement in Ramiro's plum
// and button gold, flat tonal passes only. Its sides are steep so it hides the
// whole box of any sweet, edges included. All three covers are the same drawing
// and always move together, so they never point at the sweet that changed.

/** Height over width of the drawing. */
export const CLOCHE_ASPECT = 180 / 200;

export function Cloche({ label, className }: { label: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 180" aria-hidden="true" focusable="false">
      <ClocheArt label={label} />
    </svg>
  );
}

/** The drawing alone, 200 × 180 units, for use inside a larger scene. */
export function ClocheArt({ label }: { label: string }) {
  return (
    <>
      <g data-layer="cover / dome">
        <path d="M6 164 L6 86 C6 46 44 24 100 24 C156 24 194 46 194 86 L194 164 Z" fill="var(--scene-plum-2)" />
        <path d="M24 150 L24 90 C24 62 50 44 84 40 C60 56 44 76 42 150 Z" fill="var(--scene-plum-1)" />
      </g>
      <g data-layer="cover / rim">
        <rect x="2" y="156" width="196" height="18" rx="9" fill="var(--scene-plum-3)" />
      </g>
      <g data-layer="cover / knob">
        <ellipse cx="100" cy="24" rx="16" ry="6" fill="var(--scene-gold-2)" />
        <circle cx="100" cy="15" r="10" fill="var(--scene-gold-1)" />
      </g>
      <text x="100" y="104" textAnchor="middle" dominantBaseline="central" fill="var(--cream)" style={{ font: '900 56px var(--font)' }}>
        {label}
      </text>
    </>
  );
}
