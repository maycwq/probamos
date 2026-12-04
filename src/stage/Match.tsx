import { verdictVisible } from '../shared/reveal.ts';
import { ramiroScene } from '../i18n/ramiro.ts';
import { Bubble } from '../ui/Speech.tsx';
import type { CSSProperties } from 'react';
import { listNames, useLang, useT } from '../i18n/lang.tsx';
import type { Dict } from '../i18n/ui.ts';
import { Ramiro } from '../art/Ramiro.tsx';
import { GAME_SURFACE } from '../copy.ts';
import type { SessionView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import { BancadaBoard } from './BancadaBoard.tsx';
import { CardsBoard } from './CardsBoard.tsx';
import { EyesBoard } from './EyesBoard.tsx';
import styles from './Match.module.css';
import { SeatRail } from './SeatRail.tsx';

/** Points each seat earned in the challenge being revealed, once the reveal is visible. */
export function revealedPoints(session: SessionView): Partial<Record<SeatIndex, number>> | undefined {
  const data = session.challenge?.data;
  if (session.phase !== 'reveal' || !data) return undefined;
  if (data.game === 'eyes' && data.reveal) {
    const r = data.reveal;
    return Object.fromEntries(Object.entries(r.answers).map(([seat, a]) => [seat, a === r.correct ? 1 : 0]));
  }
  if (data.game === 'bancada' && data.reveal) {
    return Object.fromEntries(Object.entries(data.reveal.correctSlots).map(([seat, slots]) => [seat, slots?.length ?? 0]));
  }
  if (data.game === 'cards' && data.reveal) {
    return Object.fromEntries(Object.entries(data.reveal.accepted).map(([seat, ok]) => [seat, ok ? 1 : 0]));
  }
  return undefined;
}

function phaseLine(session: SessionView, now: number, d: Dict): { label: string; endsAt?: number; total?: number } {
  const m = d.stage.match;
  const challenge = session.challenge!;
  const data = challenge.data;
  const t = session.timings;
  if (session.phase === 'preparing') return { label: m.preparing };
  if (session.phase === 'reveal') return { label: m.reveal };
  if (!challenge.startAt || now < challenge.startAt) return { label: m.soon };
  if (data.game === 'eyes') {
    if (now < data.observeEndsAt) return { label: m.observe, endsAt: data.observeEndsAt, total: t.eyesObserve };
    if (now < data.changeEndsAt) return { label: m.changing };
    return { label: m.answer, endsAt: challenge.deadlineAt, total: t.eyesAnswer };
  }
  if (data.game === 'bancada') return { label: m.assemble, endsAt: challenge.deadlineAt, total: t.bancadaAssemble };
  return { label: m.guess, endsAt: challenge.deadlineAt, total: t.cardsGuess };
}

export function Match({ session, now }: { session: SessionView; now: number }) {
  const challenge = session.challenge;
  const game = session.game!;
  const t = useT();
  const lang = useLang();
  const copy = t.games[game];
  if (!challenge) return null;
  const line = phaseLine(session, now, t);
  const leadIn = session.phase === 'active' && challenge.startAt && now < challenge.startAt ? Math.ceil((challenge.startAt - now) / 1000) : 0;
  const waiting = session.phase === 'preparing';
  const performance = game === 'eyes' ? ramiroScene(lang, session, 'reveal', undefined, now) : null;

  return (
    <section className={styles.match} data-surface={GAME_SURFACE[game]} aria-label={copy.name}>
      {/* Folio and command, as the identity's pages: where we are, small; what to do, large. */}
      <header className={styles.bar}>
        <div className={styles.where}>
          <p className={styles.folio}>
            <span>{copy.name}</span>
            <span>
              {challenge.tiebreak ? t.round.tiebreakOf(challenge.number, challenge.of) : t.round.of(copy.unit, challenge.number, challenge.of)}
              {challenge.mode === 'replacement' && t.round.replacement}
            </span>
          </p>
          {/* Never cut: a long command shrinks only as much as it needs to fit, and wraps as a last resort. */}
          <p key={line.label} className={styles.phase} style={{ '--chars': line.label.length } as CSSProperties} aria-live="polite">{line.label}</p>
        </div>
        {performance && <div className={styles.reaction}><Ramiro act={performance.act} /><Bubble intensity={performance?.intensity} eventId={performance?.id} line={performance.line} delay={500} /></div>}
        <div className={styles.time} hidden={!!performance}>
          {line.endsAt && line.total ? <TimeLeft now={now} endsAt={line.endsAt} total={line.total} label={line.label} /> : null}
        </div>
      </header>

      <div className={styles.body}>
        {!waiting && challenge.data.game === 'eyes' && <EyesBoard session={session} now={now} />}
        {!waiting && challenge.data.game === 'bancada' && <BancadaBoard session={session} now={now} />}
        {!waiting && challenge.data.game === 'cards' && <CardsBoard session={session} now={now} />}
        {waiting && (
          <div className={styles.waiting}>
            <Ramiro act="wait" className={styles.waitRamiro} />
            <p className={styles.waitText}>
              {session.stageLoading ? t.stage.match.stageLoading : t.stage.match.phonesLoading}
            </p>
          </div>
        )}
      </div>

      {leadIn > 0 && (
        <div className={styles.leadIn} aria-live="assertive">
          <div className={styles.countdown} data-extra={challenge.tiebreak || undefined}>
            {challenge.tiebreak && <span className={styles.extra}>{t.round.tiebreakOf(challenge.number, challenge.of)}</span>}
            {challenge.tiebreak && <span>{t.outcome.tiebreakBetween(listNames(session.seats.filter(s => s.inPlay).map(s => s.nickname), t))}</span>}
            <span key={leadIn} className={styles.leadNumber}>{leadIn}</span>
          </div>
        </div>
      )}

      <SeatRail session={session} mode="match" points={revealedPoints(session)} showPoints={verdictVisible(session, now)} />
    </section>
  );
}
