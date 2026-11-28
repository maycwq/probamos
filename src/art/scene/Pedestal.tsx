// Low cake stand. Provisional scene complement (no stand exists in the Figma
// library), built the way the masters are: flat fills in tonal passes, a lighter
// highlight pass, no outline, no gradient, no blurred shadow. Layers are named so
// an illustrator can replace each pass. See docs/art-direction.md.

/** Where a sweet rests, as a fraction of the stand's height from its top. */
export const PEDESTAL_SEAT = 17 / 72;
export const PEDESTAL_ASPECT = 200 / 72;

export function Pedestal({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 72" aria-hidden="true" focusable="false">
      <PedestalArt />
    </svg>
  );
}

/** The drawing alone, 200 × 72 units, for use inside a larger scene. */
export function PedestalArt() {
  return (
    <>
      <g data-layer="stand / base">
        <ellipse cx="100" cy="65" rx="46" ry="7" fill="var(--scene-wood-2)" />
        <ellipse cx="100" cy="61" rx="46" ry="7" fill="var(--scene-cream-1)" />
      </g>
      <g data-layer="stand / stem">
        <path d="M84 22 C91 36 93 46 89 60 H111 C107 46 109 36 116 22 Z" fill="var(--scene-cream-3)" />
        <path d="M89 24 C94 37 96 47 94 58 H99 C100 47 99 36 96 24 Z" fill="var(--scene-cream-1)" />
      </g>
      <g data-layer="stand / plate">
        <ellipse cx="100" cy="22" rx="97" ry="13" fill="var(--scene-wood-2)" />
        <ellipse cx="100" cy="17" rx="97" ry="13" fill="var(--scene-cream-1)" />
        <ellipse cx="100" cy="18" rx="76" ry="8" fill="var(--scene-cream-2)" />
      </g>
    </>
  );
}
