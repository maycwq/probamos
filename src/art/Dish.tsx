// A shallow dish for a sweet to sit on. Provisional complement, not an official
// asset: there is no dish in the Figma library. It follows what the masters do
// (flat fills, no outline, no shadow, no gradient) and only uses palette colors:
// butter for the surface, so an empty dish reads as a place on the cream tray,
// and biscuit, the brandbook's material color, for the rim.
// An illustrator should replace it before launch; see docs/art-direction.md.

export function Dish({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 56" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <ellipse cx="100" cy="32" rx="98" ry="23" fill="var(--biscuit)" />
      <ellipse cx="100" cy="25" rx="98" ry="23" fill="var(--butter)" />
    </svg>
  );
}
