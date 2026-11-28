import type { CSSProperties } from 'react';
import type { EyesVariant } from '../shared/protocol.ts';
import { SWEETS, sweetUrl, type SweetId } from '../shared/sweets.ts';

/** An official master, untouched, or its approved derived variant. */
export function Sweet({
  id, variant, className, style, decorative,
}: { id: SweetId; variant?: EyesVariant | null; className?: string; style?: CSSProperties; decorative?: boolean }) {
  const sweet = SWEETS[id];
  const src = variant?.kind === 'asset' ? variant.ref : sweetUrl(id);
  // The mirror stand-in flips the master without redrawing it (development only).
  const mirrored = variant?.kind === 'mirror';
  return (
    <img
      src={src}
      width={sweet.width}
      height={sweet.height}
      alt={decorative ? '' : sweet.name}
      draggable={false}
      className={className}
      style={{ transform: mirrored ? 'scaleX(-1)' : undefined, ...style }}
    />
  );
}
