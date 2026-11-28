import type { CSSProperties } from 'react';
import { Marker } from '../art/Marker.tsx';
import { Ramiro } from '../art/Ramiro.tsx';
import type { CardsPublic, SessionView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import styles from './CardsBoard.module.css';

/**
 * A two-sided card: the word first, the discovery after. The back exists only
 * once the server closes the guesses, so the flip can never show it early.
 */
export function CardsBoard({ session, now }: { session: SessionView; now: number }) {
  const data = session.challenge!.data as CardsPublic;
  const reveal = data.reveal;
  const flipped = !!reveal;
  const settled = !!reveal && now >= reveal.flipEndsAt;
  const right = reveal ? (Object.entries(reveal.accepted).filter(([, ok]) => ok).map(([seat]) => Number(seat) as SeatIndex)) : [];
  const anyRight = right.length > 0;

  return (
    <div className={styles.table} data-settled={settled ? '' : undefined}>
      {settled && <Ramiro act={anyRight ? 'surprise' : 'encourage'} className={styles.ramiro} />}

      <div
        className={styles.card}
        style={{ '--flip': `${session.timings.cardsFlip}ms` } as CSSProperties}
        data-flipped={flipped ? '' : undefined}
        data-settled={settled ? '' : undefined}
      >
        <div className={`${styles.face} ${styles.front}`} aria-hidden={flipped}>
          <span className={styles.question}>¿qué significa?</span>
          <span className={styles.verb} lang="es">{data.card.lemmaEs}</span>
          <span className={styles.hint}>respondam em português no celular</span>
        </div>
        <div className={`${styles.face} ${styles.back}`} aria-hidden={!flipped}>
          {reveal && (
            <>
              {reveal.illustration.ref ? (
                <img className={styles.illustration} src={reveal.illustration.ref} alt="" />
              ) : (
                <span className={styles.pending}>ilustração da ação em produção</span>
              )}
              <span className={styles.lemma} lang="es">{data.card.lemmaEs}</span>
              <span className={styles.meaning}>{reveal.canonicalPt}</span>
            </>
          )}
        </div>
      </div>

      <div className={styles.who} aria-live="polite">
        {settled &&
          (anyRight ? (
            <>
              <span className={styles.whoLabel}>descobriram</span>
              <span className={styles.markers}>
                {right.map((seat) => (
                  <Marker key={seat} seat={seat} size="100%" />
                ))}
              </span>
            </>
          ) : (
            <span className={styles.whoLabel}>Ninguém descobriu esta. Fica a palavra.</span>
          ))}
      </div>
    </div>
  );
}
