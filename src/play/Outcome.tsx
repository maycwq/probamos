import { Marker } from '../art/Marker.tsx';
import { BrandHeader } from './BrandHeader.tsx';
import { drawExplanation, listNames, useLang, useT, type Lang } from '../i18n/lang.tsx';
import { ramiroScene } from '../i18n/ramiro.ts';
import { FarewellPoster } from '../art/FarewellPoster.tsx';
import type { Command, Reply, Reset, RoomView, SessionView, YouView } from '../shared/protocol.ts';
import { useState } from 'react';
import { Bubble } from '../ui/Speech.tsx';
import { useRamiroTalk } from '../ui/useRamiroTalk.ts';
import { RamiroStage } from '../stage/Result.tsx';
import type { SeatIndex } from '../shared/seats.ts';
import { pauseCopy } from '../stage/Pause.tsx';
import out from './Outcome.module.css';
import styles from './phone.module.css';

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

export function Result({ session, you, now, room, send, moment }: { moment?: string; session: SessionView; you: YouView; now: number; room?: RoomView; send: (c: Command) => Promise<Reply> }) {
  const result = session.result!;
  const iWon = result.winnerSeat === you.seat;
  const winner = session.seats.find((s) => s.seat === result.winnerSeat);
  const myScore = result.scores[you.seat as SeatIndex] ?? 0;
  const t = useT();
  const lang = useLang();
  const line = ramiroScene(lang, session, 'result', you, now);
  const talk = useRamiroTalk({ pace: 'result-phone', pool: 'result', surface: 'phone', lang, scene: `result:${session.sessionId}:${lang}`, base: line, room: room?.code, outcome: result.technicalDraw || result.resolution?.method === 'final-draw' ? 'draw' : iWon ? 'won' : 'lost', maxChars: 118, startIn: Math.max(0, result.finalizedAt + 900 - now), endsAt: Date.now() + session.timings.resultHold - (now - result.finalizedAt) - 3_000 });
  const performance = talk.performance;
  const [busy, setBusy] = useState<'again' | 'leave' | ''>('');
  const [error, setError] = useState('');

  const title = result.technicalDraw ? t.outcome.draw : iWon ? t.outcome.won : t.outcome.someoneWon(winner?.nickname ?? '');
  const explanation = drawExplanation(session, t);
  const regularLead = Math.max(...session.seats.map(s => s.score));
  const detail = result.technicalDraw ? t.outcome.drawText : t.outcome.youScored(myScore);
  const back = (room?.next?.seats ?? []).map((s) => s.nickname);

  const act = async (what: 'again' | 'leave') => {
    setBusy(what);
    setError('');
    const reply = await send(what === 'again' ? { c: 'again' } : { c: 'leave', from: 'result' });
    setBusy('');
    if (!reply.ok) setError((reply.code && t.reject[reply.code]) || t.common.retry);
  };

  // The biggest moment on the phone: a win floods the page in your color.
  const tone = result.technicalDraw ? 'butter' : iWon ? 'you' : 'cream';
  return (
    <main className={styles.screen}>
      <p className={styles.folio}><span>{t.games[result.game].name}</span><span>{t.outcome.finalScore}</span></p>
      <section className={`${styles.field} ${out.result}`} data-lottery={explanation ? '' : undefined} data-tone={tone} data-won={iWon ? '' : undefined}>
        <h1 className={`${styles.command} ${out.resultTitle}`}>{title}</h1>
        {result.resolution && <p className={styles.lead}>{t.competition[result.resolution.method]}</p>}
        {explanation && <p className={styles.text}>{explanation}</p>}
        <p className={styles.text}>{detail}</p>
      </section>
      {moment && !explanation && <p className={out.moment}>{moment}</p>}
      {/* Ramiro on his own little stage, the same drawing as the big screen's result. */}
      <div className={out.podium} data-lottery={explanation ? '' : undefined}>
        <RamiroStage host={explanation || !winner ? 'doubt' : 'victory'} className={out.podiumArt} />
        {performance && <Bubble intensity={performance.intensity} eventId={performance.id} line={performance.line} leaving={talk.leaving} tail="down-left" className={out.podiumBubble} delay={performance === line ? 900 : 100} />}
      </div>
      <ol className={styles.rows} aria-label={t.outcome.finalScore}>
        {session.seats.map((s) => (
          <li key={s.seat} data-winner={s.seat === result.winnerSeat ? '' : undefined}>
            <Marker seat={s.seat} size={32} />
            <span>{s.nickname}{s.seat === you.seat ? <span className={styles.rowNote}> · {t.common.you}</span> : null}</span>
            <span className={out.scorePoints}>{result.scores[s.seat] ?? 0}
              {result.tiebreaksUsed > 0 && s.score === regularLead && <small>{t.stage.result.extra(result.tiebreakScores[s.seat] ?? 0)}</small>}
            </span>
          </li>
        ))}
      </ol>
      <div className={styles.actions}>
        <p className={styles.quiet} role="status">{back.length ? t.outcome.back(listNames(back, t), back.length) : t.outcome.againText}</p>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button type="button" className={styles.primary} disabled={!!busy} onClick={() => act('again')}>
          {busy === 'again' ? t.common.sending : t.outcome.playAgain}
        </button>
        <button type="button" className={styles.secondary} disabled={!!busy} onClick={() => act('leave')}>
          {busy === 'leave' ? t.delivery.leaving : t.outcome.leaveRoom}
        </button>
      </div>
    </main>
  );
}

/**
 * After a seat ends. The phone keeps nothing from the match, but it remembers the
 * room: its code still works, and the room's next match may already be forming.
 */
export function Ended({ ending, onRoom, onNew, onCode, lang, onLang }: {
  ending: { reason: Reset['reason']; ended?: Reset['ended']; last?: SessionView; room?: string };
  onRoom?: () => void; onNew: () => void; onCode: () => void; lang: Lang; onLang: (lang: Lang) => void;
}) {
  const t = useT();
  const last = ending.last;
  let title = t.outcome.thanks;
  let detail = '';
  let thanked = true;
  if (ending.reason === 'unknown') {
    title = t.outcome.endedTitle;
    detail = t.outcome.goneText;
    thanked = false;
  } else if (ending.ended && ending.ended !== 'closed') {
    title = t.outcome.endedTitle;
    detail = t.ended[ending.ended] ?? '';
    thanked = false;
  } else if (ending.reason === 'removed' || (!ending.ended && last && ['lobby', 'voting', 'ready'].includes(last.phase))) {
    title = t.outcome.leftTitle;
    detail = t.outcome.leftText;
    thanked = false;
  }
  const farewell = thanked && last ? ramiroScene(lang, last, 'farewell') : null;
  const room = ending.reason !== 'unknown' ? ending.room : undefined;
  // On the farewell poster the actions sit on the plum counter, so they take its colors.
  const actions = (
    <div className={out.endActions} data-on={thanked ? 'plum' : undefined}>
      {room && onRoom && <button type="button" className={styles.primary} onClick={onRoom}>{t.outcome.backToRoom(room)}</button>}
      <button type="button" className={room ? styles.secondary : styles.primary} onClick={onNew}>{t.outcome.newRoom}</button>
      <button type="button" className={`${styles.textButton} ${out.codeLink}`} onClick={onCode}>{t.outcome.typeCode}</button>
    </div>
  );
  if (thanked) {
    return (
      <div className={`${styles.phone} ${out.thanked}`}>
        <BrandHeader lang={lang} onLang={onLang} />
        <main className={out.poster}>
          <FarewellPoster showMark="wide" title={title} detail={detail || undefined} line={farewell?.line} next={room ? t.outcome.roomStays(room) : t.outcome.again} action={actions} />
        </main>
      </div>
    );
  }
  return (
    <div className={styles.phone}>
      <BrandHeader lang={lang} onLang={onLang} />
      <main className={styles.screen}>
        <h1 className={styles.command}>{title}</h1>
        <p className={styles.lead}>{detail}</p>
        <div className={styles.actions}>
          <p className={styles.quiet}>{room ? t.outcome.roomStays(room) : t.outcome.again}</p>
          {actions}
        </div>
      </main>
    </div>
  );
}
