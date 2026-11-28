import { Marker } from '../art/Marker.tsx';
import type { SeatView, SessionView } from '../shared/protocol.ts';
import styles from './SeatRail.module.css';

type RailMode = 'vote' | 'ready' | 'match';

function status(seat: SeatView, session: SessionView, mode: RailMode): { text: string; done: boolean } {
  if (!seat.connected) return { text: 'sem conexão', done: false };
  if (mode === 'vote') return seat.voted ? { text: 'votou', done: true } : { text: 'escolhendo…', done: false };
  if (mode === 'ready') return seat.ready ? { text: 'pronto', done: true } : { text: 'confirmando…', done: false };
  if (!seat.inPlay) return { text: 'fora do desempate', done: false };
  if (session.phase === 'preparing') return seat.loading ? { text: 'carregando…', done: false } : { text: 'pronto', done: true };
  const challenge = session.challenge;
  if (session.phase === 'reveal' && challenge?.closed) return { text: '', done: true };
  return seat.committed ? { text: challenge?.data.game === 'bancada' ? 'confirmou' : 'respondeu', done: true } : { text: 'pensando…', done: false };
}

export function SeatRail({ session, mode, points }: { session: SessionView; mode: RailMode; points?: Partial<Record<number, number>> }) {
  const tiebreak = !!session.challenge?.tiebreak;
  return (
    <ol className={styles.rail} aria-label="participantes">
      {session.seats.map((seat) => {
        const s = status(seat, session, mode);
        const gained = points?.[seat.seat];
        return (
          <li key={seat.seat} className={styles.seat} data-out={mode === 'match' && !seat.inPlay ? '' : undefined} data-offline={!seat.connected ? '' : undefined}>
            <Marker seat={seat.seat} size="100%" />
            <span className={styles.name}>{seat.nickname}</span>
            <span className={styles.status} data-done={s.done ? '' : undefined}>
              {gained !== undefined ? (gained > 0 ? `+${gained}` : 'sem ponto') : s.text}
            </span>
            {mode === 'match' && (
              <span className={styles.score} aria-label={`${seat.score} pontos`}>
                {tiebreak && seat.inPlay ? (
                  <>
                    {seat.score}
                    <small> · extra {seat.tiebreakScore}</small>
                  </>
                ) : (
                  seat.score
                )}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
