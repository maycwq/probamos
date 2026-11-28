// A shallow dish for a sweet to sit on. Provisional scene complement: there is no
// dish in the Figma library. Flat tonal passes like the masters, no outline, no
// gradient, no blurred shadow; the rim uses the biscuit tone of the sweets' own edges.
// An illustrator should replace or approve it; see docs/art-direction.md.

export function Dish({ className, x, y, width, height }: { className?: string; x?: number; y?: number; width?: number; height?: number }) {
  return (
    <svg className={className} x={x} y={y} width={width} height={height} viewBox="0 0 200 56" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <g data-layer="dish / rim">
        <ellipse cx="100" cy="32" rx="98" ry="23" fill="var(--scene-wood-3)" />
      </g>
      <g data-layer="dish / surface">
        <ellipse cx="100" cy="25" rx="98" ry="23" fill="var(--butter)" />
        <ellipse cx="100" cy="27" rx="74" ry="14" fill="var(--scene-wood-1)" />
      </g>
    </svg>
  );
}
