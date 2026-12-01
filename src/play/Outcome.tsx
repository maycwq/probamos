import { Marker } from '../art/Marker.tsx';
import { Wordmark } from '../art/Wordmark.tsx';
import { listNames, useLang, useT, type Lang } from '../i18n/lang.tsx';
import { ramiroLine } from '../i18n/ramiro.ts';
import { PhoneLine } from '../ui/Speech.tsx';
import { LangChoice } from './LangChoice.tsx';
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
      <div role="status" className={out.pause}>
        <h1 className={styles.title}>{t.pause.title}</h1>
        <p className={styles.text}><strong>{reason}</strong></p>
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

  const title = result.technicalDraw ? t.outcome.draw : iWon ? t.outcome.won : t.outcome.someoneWon(winner?.nickname ?? '');
  const detail = result.technicalDraw ? t.outcome.drawText : t.outcome.youScored(myScore);

  return (
    <main className={styles.screen}>
      <p className={styles.kicker}>{t.games[result.game].name}</p>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.text}>{detail}</p>
      {!result.technicalDraw && <PhoneLine act={iWon ? 'victory' : 'encourage'} line={ramiroLine(lang, iWon ? 'you-won' : 'you-lost')} />}
      <ol className={out.scores} aria-label={t.outcome.finalScore}>
        {session.seats.map((s) => (
          <li key={s.seat}>
            <Marker seat={s.seat} size={32} />
            <span className={out.scoreName}>{s.nickname}{s.seat === you.seat ? ` (${t.common.you})` : ''}</span>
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
  if (ending.ended && ending.ended !== 'closed') {
    title = t.outcome.endedTitle;
    detail = t.outcome.endedText(t.ended[ending.ended] ?? '');
    thanked = false;
  } else if (ending.reason === 'removed' || (!ending.ended && last && ['lobby', 'voting', 'ready'].includes(last.phase))) {
    title = t.outcome.leftTitle;
    detail = t.outcome.leftText;
    thanked = false;
  }
  return (
    <div className={styles.phone}>
      <header className={out.brand}>
        <Wordmark className={out.mark} />
        <LangChoice lang={lang} onLang={onLang} />
      </header>
      <main className={styles.screen}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.text}>{detail}</p>
        {thanked && <PhoneLine act="approve" line={ramiroLine(lang, 'closing-you')} />}
        <p className={styles.quiet}>{t.outcome.again}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={onAgain}>
            {t.outcome.typeCode}
          </button>
        </div>
      </main>
    </div>
  );
}

