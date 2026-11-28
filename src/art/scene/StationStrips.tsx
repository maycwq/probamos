import { CabinetFront, Jar, Plant, Towel } from './parts.tsx';
import { ArchedWindow, Contact, PlateStack } from './room.tsx';

// The pastry station on a phone, built like the stage: the wall, the back
// counter along it (what stands there stands on its wooden top), then the
// worktop, and below it the slab edge with the cabinet. Purely decorative; the worktop between them
// is the interface. Drawn for a 390-wide phone and scaled, never stretched.

export function StationWall() {
  return (
    <svg viewBox="0 0 390 54" aria-hidden="true" focusable="false">
      <rect x={-200} y={0} width={790} height={54} fill="var(--moss)" />
      <ArchedWindow x={22} y={-50} width={70} height={74} wallShade="var(--scene-moss-shade)" />
      <g data-layer="back counter">
        <rect x={-200} y={28} width={790} height={13} fill="var(--scene-wood-1)" />
        <rect x={-200} y={39} width={790} height={4} fill="var(--scene-wood-2)" />
        <rect x={-200} y={43} width={790} height={11} fill="var(--butter)" />
        <rect x={-200} y={43} width={790} height={3} fill="var(--scene-butter-deep)" />
      </g>
      <path d="M150 38 h18 l4 -4 h-18 Z" fill="var(--scene-wood-2)" />
      <Contact cx={142} cy={38} rx={12} ry={2.2} fill="var(--scene-wood-3)" />
      <Jar x={140} bottom={38} width={18} height={20} />
      <Contact cx={182} cy={38} rx={16} ry={2.4} fill="var(--scene-wood-3)" />
      <PlateStack cx={180} bottom={40} width={32} count={3} />
      <path d="M346 38 h20 l4 -4 h-20 Z" fill="var(--scene-wood-2)" />
      <Plant x={334} bottom={38} scale={0.3} />
    </svg>
  );
}

export function StationFront() {
  return (
    <svg viewBox="0 0 390 46" aria-hidden="true" focusable="false">
      <g data-layer="worktop / slab edge">
        <rect x={-200} y={0} width={790} height={10} fill="var(--scene-cream-3)" />
        <rect x={-200} y={0} width={790} height={3} fill="var(--scene-cream-1)" />
      </g>
      <CabinetFront x={-200} y={10} width={790} height={36} doors={6} />
      <rect x={-200} y={10} width={790} height={6} fill="var(--scene-terracotta-2)" />
      <g transform="translate(320 5) scale(0.45)">
        <Towel x={0} y={0} width={80} drop={78} />
      </g>
    </svg>
  );
}
