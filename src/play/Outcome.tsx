import { Marker } from '../art/Marker.tsx';
import { BrandHeader } from './BrandHeader.tsx';
import { listNames, useLang, useT, type Lang } from '../i18n/lang.tsx';
import { ramiroScene } from '../i18n/ramiro.ts';
import { FarewellScene } from '../art/FarewellScene.tsx';
import { PhoneLine, SpeechText } from '../ui/Speech.tsx';
import type { Reset, SessionView, YouView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import { pauseCopy } from '../stage/Pause.tsx';
import { Waiting } from './common.tsx';
import out from './Outcome.module.css';
import styles from './phone.module.css';

export function Spectating({ session }: { session: SessionView }) {
  const leaders = session.seats.filter((s) => s.inPlay).map((s) => s.nickname);
  const t = useT();
  return <Waiting title={t.outcome.tiebreakBetween(listNames(leaders, t))} detail={t.outcome.outOfThis} />;
}

export function Paused({ session, now }: { session: SessionView; now: number }) {
  const t = useT();
  const { reason, kept, next } = pauseCopy(session, now, t);
  return (
    <main className={styles.screen}>
      {/* A pause is calm: the page goes dark, says what happened and how long it waits. */}
      <div role="status" className={`${styles.field} ${out.pause}`} data-tone="ink">
        <h1 className={styles.command}>{t.pause.title}</h1>
        <p className={styles.lead}><strong>{reason}</strong></p>
        <p className={styles.text}>{kept}</p>
        <p className={styles.text}>{next}</p>
      </div>
    </main>
  );
}

export function Result({ session, you }: { session: SessionView; you: YouView }) {
  const result = session.result!;
  const iWon = result.winnerSeat === you.seat;
  const winner = session.seats.find((s) => s.seat === result.winnerSeat);
  const myScore = result.scores[you.seat as SeatIndex] ?? 0;
  const t = useT();
  const lang = useLang();
  const performance = ramiroScene(lang, session, 'result', you);

  const title = result.technicalDraw ? t.outcome.draw : iWon ? t.outcome.won : t.outcome.someoneWon(winner?.nickname ?? '');
  const detail = result.technicalDraw ? t.outcome.drawText : t.outcome.youScored(myScore);

  // The biggest moment on the phone: a win floods the page in your color.
  const tone = result.technicalDraw ? 'butter' : iWon ? 'you' : 'cream';
  return (
    <main className={styles.screen}>
      <p className={styles.folio}><span>{t.games[result.game].name}</span><span>{t.outcome.finalScore}</span></p>
      <section className={`${styles.field} ${out.result}`} data-tone={tone} data-won={iWon ? '' : undefined}>
        <h1 className={`${styles.command} ${out.resultTitle}`} data-keep-case={!iWon && !result.technicalDraw ? '' : undefined}>{title}</h1>
        <p className={styles.lead}>{detail}</p>
      </section>
      {performance && <PhoneLine {...performance} />}
      <ol className={styles.rows} aria-label={t.outcome.finalScore}>
        {session.seats.map((s) => (
          <li key={s.seat} data-winner={s.seat === result.winnerSeat ? '' : undefined}>
            <Marker seat={s.seat} size={32} />
            <span>{s.nickname}{s.seat === you.seat ? <span className={styles.rowNote}> · {t.common.you}</span> : null}</span>
            <span className={out.scorePoints}>{result.scores[s.seat as SeatIndex] ?? 0}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}

/** After the seat ends, the phone keeps nothing and says it is free for the next person. */
export function Ended({ ending, onAgain, lang, onLang }: { ending: { reason: Reset['reason']; ended?: Reset['ended']; last?: SessionView }; onAgain: () => void; lang: Lang; onLang: (lang: Lang) => void }) {
  const t = useT();
  const last = ending.last;
  let title = t.outcome.thanks;
  let detail = t.outcome.free;
  let thanked = true;
  if (ending.reason === 'unknown') {
    title = t.outcome.endedTitle;
    detail = t.join.closedText;
    thanked = false;
  } else if (ending.ended && ending.ended !== 'closed') {
    title = t.outcome.endedTitle;
    detail = t.outcome.endedText(t.ended[ending.ended] ?? '');
    thanked = false;
  } else if (ending.reason === 'removed' || (!ending.ended && last && ['lobby', 'voting', 'ready'].includes(last.phase))) {
    title = t.outcome.leftTitle;
    detail = t.outcome.leftText;
    thanked = false;
  }
  const farewell = thanked && last ? ramiroScene(lang, last, 'farewell') : null;
  return (
    <div className={styles.phone}>
      <BrandHeader lang={lang} onLang={onLang} />
      <main className={styles.screen}>
        <h1 className={styles.command}>{title}</h1>
        {thanked ? (
          <figure className={out.farewell}>
            <div className={out.illustratedNote}>
              <FarewellScene />
              <p className={out.release}>{detail}</p>
            </div>
            {farewell && <figcaption><SpeechText line={farewell.line} /></figcaption>}
          </figure>
        ) : <p className={styles.lead}>{detail}</p>}
        <div className={styles.actions}>
          <p className={styles.quiet}>{t.outcome.again}</p>
          <button type="button" className={styles.secondary} onClick={onAgain}>
            {t.outcome.typeCode}
          </button>
        </div>
      </main>
    </div>
  );
}

