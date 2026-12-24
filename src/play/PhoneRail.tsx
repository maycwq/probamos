import { verdictVisible } from '../shared/reveal.ts';
import { useT } from '../i18n/lang.tsx';
import { Marker } from '../art/Marker.tsx';
import type { SessionView } from '../shared/protocol.ts';
import { revealedPoints } from '../stage/Match.tsx';
import { seatStatus } from '../stage/SeatRail.tsx';
import rail from './PhoneRail.module.css';

/**
 * The table's scoreboard on a phone: everyone's mark, what each is doing and the
 * score, the same facts and the same moments as the big screen's rail. Points of
 * a reveal arrive with the verdict, never before it.
 */
export function PhoneRail({ session, now, you }: { session: SessionView; now: number; you?: number }) {
  const t = useT();
  const shown = verdictVisible(session, now);
  const points = revealedPoints(session);
  const tiebreak = !!session.challenge?.tiebreak;
  return (
    <ol className={rail.rail} aria-label={t.stage.rail.aria} data-seats={session.seats.length}>
      {session.seats.map((seat) => {
        const s = seatStatus(seat, session, 'match', t);
        const delta = points?.[seat.seat];
        const gained = shown ? delta : undefined;
        const withheld = shown ? 0 : delta ?? 0;
        const score = seat.score - (tiebreak ? 0 : withheld);
        const extra = tiebreak && seat.inPlay ? t.stage.result.extra(seat.tiebreakScore - withheld) : undefined;
        return (
          <li key={seat.seat} className={rail.seat} data-you={seat.seat === you ? '' : undefined} data-out={!seat.inPlay ? '' : undefined} data-offline={!seat.connected ? '' : undefined}>
            <Marker seat={seat.seat} size="100%" />
            <span className={rail.name}>{seat.nickname}</span>
            <span className={rail.status} data-done={s.done ? '' : undefined}>
              {gained !== undefined ? (
                <span key="gain" className={rail.gain} data-zero={gained === 0 ? '' : undefined}>{`+${gained}`}</span>
              ) : s.text ? (
                <>
                  <span className={rail.dot} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
                  <span className={rail.statusText}>{s.text}</span>
                </>
              ) : null}
            </span>
            <span className={rail.score} aria-label={[t.stage.rail.score(score), extra].filter(Boolean).join(', ')}>
              <span key={score} className={score > 0 ? rail.bump : undefined}>{score}</span>
              {extra && <small>{extra}</small>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
