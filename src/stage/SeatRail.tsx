import { useT } from '../i18n/lang.tsx';
import type { Dict } from '../i18n/ui.ts';
import { Marker } from '../art/Marker.tsx';
import type { SeatView, SessionView } from '../shared/protocol.ts';
import styles from './SeatRail.module.css';

export type RailMode = 'vote' | 'ready' | 'match';

/** What a seat is doing right now, in words: the same on the big screen and on every phone. */
export function seatStatus(seat: SeatView, session: SessionView, mode: RailMode, t: Dict): { text: string; done: boolean } {
  const r = t.stage.rail;
  if (!seat.connected) return { text: r.offline, done: false };
  if (mode === 'vote') return seat.voted ? { text: r.voted, done: true } : { text: r.choosing, done: false };
  // Nobody confirms during the introduction: everyone connected is in.
  if (mode === 'ready') return { text: r.ready, done: true };
  if (!seat.inPlay) return { text: r.out, done: false };
  if (session.phase === 'preparing') return seat.loading ? { text: r.loading, done: false } : { text: r.ready, done: true };
  const challenge = session.challenge;
  if (session.phase === 'reveal' && challenge?.closed) return { text: '', done: true };
  return seat.committed ? { text: challenge?.data.game === 'bancada' ? r.assembled : r.answered, done: true } : { text: r.thinking, done: false };
}

export function SeatRail({ session, mode, points, showPoints = true }: { session: SessionView; mode: RailMode; showPoints?: boolean; points?: Partial<Record<number, number>> }) {
  const tiebreak = !!session.challenge?.tiebreak;
  const t = useT();
  return (
    <ol className={styles.rail} aria-label={t.stage.rail.aria}>
      {session.seats.map((seat) => {
        const s = seatStatus(seat, session, mode, t);
        const delta = points?.[seat.seat];
        const gained = showPoints ? delta : undefined;
        const withheld = showPoints ? 0 : delta ?? 0;
        const score = seat.score - (tiebreak ? 0 : withheld);
        const extra = tiebreak && seat.inPlay ? t.stage.result.extra(seat.tiebreakScore - withheld) : undefined;
        return (
          <li key={seat.seat} className={styles.seat} data-in={s.done && s.text && mode !== 'ready' && session.phase !== 'preparing' ? '' : undefined} data-out={mode === 'match' && !seat.inPlay ? '' : undefined} data-offline={!seat.connected ? '' : undefined}>
            <Marker seat={seat.seat} size="100%" />
            <span className={styles.name}>{seat.nickname}</span>
            <span className={styles.status} data-done={s.done ? '' : undefined}>
              {/* Filled or empty, readable from across the stand before the words are. */}
              {s.text && gained === undefined && (
                <span className={styles.dot} aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                </span>
              )}
              {gained !== undefined ? (gained > 0 ? `+${gained}` : t.common.noPoint) : s.text}
            </span>
            {mode === 'match' && (
              <span className={styles.score} aria-label={[t.stage.rail.score(score), extra].filter(Boolean).join(', ')}>
                {extra ? (
                  <>
                    {score}
                    <small>{extra}</small>
                  </>
                ) : (
                  <span key={score} className={score > 0 ? styles.bump : undefined}>{score}</span>
                )}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
