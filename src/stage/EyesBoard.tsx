import { Marker } from '../art/Marker.tsx';
import { Sweet } from '../art/Sweet.tsx';
import type { EyesPublic, SessionView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import { SWEETS } from '../shared/sweets.ts';
import styles from './EyesBoard.module.css';

const POSITIONS = [0, 1, 2] as const;

/**
 * Three fixed positions on one counter. Identical lids cover all three before the
 * start and during the change, so the swap happens out of sight and no motion
 * points at the sweet that changed. Every lid moves at the same time.
 */
export function EyesBoard({ session, now }: { session: SessionView; now: number }) {
  const challenge = session.challenge!;
  const data = challenge.data as EyesPublic;
  const started = !!challenge.startAt && now >= challenge.startAt;
  const changing = now >= data.observeEndsAt && now < data.changeEndsAt;
  const covered = session.phase === 'active' && (!started || changing);
  // The swap lands halfway through the change, while every lid is down.
  const swapAt = (data.observeEndsAt + data.changeEndsAt) / 2;
  const change = data.reveal ? { position: data.reveal.correct, variant: data.reveal.variant } : data.change;
  const swapped = !!change && (session.phase === 'reveal' || now >= swapAt);
  const reveal = session.phase === 'reveal' ? data.reveal : undefined;

  return (
    <div className={styles.board} data-reveal={reveal ? '' : undefined}>
      {POSITIONS.map((position) => {
        const sweet = data.sweets[position];
        const isChanged = swapped && change!.position === position;
        const pickers = reveal
          ? (Object.entries(reveal.answers).filter(([, a]) => a === position).map(([seat]) => Number(seat) as SeatIndex))
          : [];
        const correct = reveal && reveal.correct === position;
        return (
          <figure key={position} className={styles.spot} data-correct={correct ? '' : undefined} data-dim={reveal && !correct ? '' : undefined}>
            <div className={styles.sweetBox}>
              <Sweet id={sweet} variant={isChanged ? change!.variant : null} className={styles.sweet} />
              {correct && (
                <span className={styles.before}>
                  <Sweet id={sweet} className={styles.beforeSweet} decorative />
                  <span className={styles.beforeLabel}>antes</span>
                </span>
              )}
              <span className={styles.lid} data-down={covered ? '' : undefined} aria-hidden="true">
                <span className={styles.lidNumber}>{position + 1}</span>
              </span>
            </div>
            <figcaption className={styles.counter}>
              <span className={styles.number}>{position + 1}</span>
              <span className={styles.name}>{correct ? 'mudou' : SWEETS[sweet].name}</span>
              {reveal && (
                <span className={styles.pickers} aria-label={pickers.length ? `escolheram ${position + 1}` : undefined}>
                  {pickers.map((seat) => (
                    <Marker key={seat} seat={seat} size="100%" />
                  ))}
                </span>
              )}
            </figcaption>
          </figure>
        );
      })}
      {covered && <p className="visually-hidden" role="status">os doces estão cobertos</p>}
    </div>
  );
}
