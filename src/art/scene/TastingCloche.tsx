import { useRef, useState } from 'react';
import { SWEET_IDS, SWEETS, sweetUrl, type SweetId } from '../../shared/sweets.ts';
import { ClocheArt } from './Cloche.tsx';
import { PedestalArt } from './Pedestal.tsx';
import styles from './TastingCloche.module.css';

function shuffled(): SweetId[] {
  const deck = [...SWEET_IDS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return deck;
}

const DROP = 300;

/**
 * The name of the shop as something to do: ¿probamos? A cover on the counter; lift
 * it and there is a sweet, another every time until the twelve have been seen.
 */
export function TastingCloche({ label, onTaste, className }: { label: string; onTaste: (sweet: SweetId) => void; className?: string }) {
  const deck = useRef<SweetId[]>([]);
  const busy = useRef(false);
  const [sweet, setSweet] = useState<SweetId | null>(null);
  const [open, setOpen] = useState(false);

  const lift = () => {
    if (busy.current) return;
    const next = () => {
      if (!deck.current.length) deck.current = shuffled();
      const id = deck.current.pop()!;
      setSweet(id);
      setOpen(true);
      onTaste(id);
    };
    if (!open) return next();
    // The cover comes back down over this one before there is another.
    busy.current = true;
    setOpen(false);
    window.setTimeout(() => { busy.current = false; next(); }, DROP);
  };

  const s = sweet && SWEETS[sweet];
  const w = 142;
  const h = s ? (w * s.height) / s.width : 0;
  return (
    <button type="button" className={`${styles.cloche} ${className ?? ''}`} data-open={open || undefined} aria-label={label} onClick={lift}>
      <svg viewBox="0 0 220 250" aria-hidden="true" focusable="false">
        <svg x={10} y={176} width={200} height={72} viewBox="0 0 200 72"><PedestalArt /></svg>
        {sweet && <image key={sweet} className={styles.sweet} href={sweetUrl(sweet)} x={110 - w / 2} y={200 - h} width={w} height={h} />}
        <g className={styles.lid}>
          <svg x={18} y={30} width={184} height={166} viewBox="0 0 200 180"><ClocheArt label="¿?" /></svg>
        </g>
      </svg>
    </button>
  );
}
