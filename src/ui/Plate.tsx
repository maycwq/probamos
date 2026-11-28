import type { CSSProperties, ReactNode } from 'react';
import { Dish } from '../art/Dish.tsx';
import { Sweet } from '../art/Sweet.tsx';
import type { BancadaPiece, BancadaSlot } from '../shared/protocol.ts';
import styles from './Plate.module.css';

/** Slot geometry is normalized (0..1); this turns it into percentages of the plate. */
export function slotStyle(slot: BancadaSlot): CSSProperties {
  return {
    left: `${(slot.x - slot.w / 2) * 100}%`,
    top: `${(slot.y - slot.h / 2) * 100}%`,
    width: `${slot.w * 100}%`,
    height: `${slot.h * 100}%`,
  };
}

/**
 * The bancada composition as drawn on the stage: a tray with one dish per slot,
 * in the same normalized geometry the phones use, so scale never changes what is right.
 * Tray and dishes are flat palette shapes; outlines only ever mean feedback.
 */
export function Plate({
  aspect, slots, pieces, placements, slotState, className, children,
}: {
  aspect: number;
  slots: BancadaSlot[];
  pieces: BancadaPiece[];
  placements: Record<string, string>;
  slotState?: (slotId: string) => 'right' | 'wrong' | undefined;
  className?: string;
  children?: ReactNode;
}) {
  const bySlot = new Map(Object.entries(placements));
  return (
    <div className={`${styles.plate} ${className ?? ''}`} style={{ aspectRatio: String(aspect) }}>
      {slots.map((slot) => {
        const pieceId = bySlot.get(slot.slotId);
        const piece = pieces.find((p) => p.pieceId === pieceId);
        return (
          <div key={slot.slotId} className={styles.slot} style={slotStyle(slot)} data-state={slotState?.(slot.slotId)}>
            <Dish className={styles.dish} />
            {piece && <Sweet id={piece.sweet} className={styles.piece} />}
          </div>
        );
      })}
      {children}
    </div>
  );
}
