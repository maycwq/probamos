import { verdictVisible } from '../shared/reveal.ts';
import { ramiroScene } from '../i18n/ramiro.ts';
import { Bubble } from '../ui/Speech.tsx';
import { useRef, type CSSProperties } from 'react';
import { listNames, useLang, useT } from '../i18n/lang.tsx';
import type { Dict } from '../i18n/ui.ts';
import { RamiroRig } from '../art/ramiro/RamiroRig.tsx';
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

/**
 * Between two challenges the server prepares the next one in a blink: the scene
 * stays instead of flashing the waiting room for one frame. Ramiro's waiting room
 * appears only when the preparation really takes a while, or when there is no
 * scene yet to keep.
 */
/** How long his innocent hum lasts from the moment the covers drop (the beat is about 2.4 s). */
const INNOCENT_MS = 2_700;

function useWaiting(session: SessionView, now: number) {
  const since = useRef<{ at: number; hadScene: boolean } | null>(null);
  const prev = useRef(session.phase);
  if (session.phase !== 'preparing') since.current = null;
  else if (!since.current) since.current = { at: now, hadScene: prev.current === 'reveal' || prev.current === 'active' };
  prev.current = session.phase;
  const s = since.current;
  return !!s && (!s.hadScene || now - s.at > 900);
}

export function Match({ session, now }: { session: SessionView; now: number }) {
  const challenge = session.challenge;
  const game = session.game!;
  const t = useT();
  const lang = useLang();
  const copy = t.games[game];
  const waiting = useWaiting(session, now);
  if (!challenge) return null;
  const line = phaseLine(session, now, t);
  const leadIn = session.phase === 'active' && challenge.startAt && now < challenge.startAt ? Math.ceil((challenge.startAt - now) / 1000) : 0;
  const performance = game === 'eyes' ? ramiroScene(lang, session, 'reveal', undefined, now) : null;
  // While the covers are down in ojos, Ramiro hums with his eyes shut: he saw nothing,
  // and he plays it the same whichever sweet changed. Gone a breath into the answers.
  const data = challenge.data;
  const innocent = session.phase === 'active' && data.game === 'eyes' && now >= data.observeEndsAt && now < data.observeEndsAt + INNOCENT_MS;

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
        {performance && <div className={styles.reaction}><RamiroRig act={performance.act} temper="lively" look={1} talk={{ line: performance.line, delay: 620 }} /><Bubble intensity={performance?.intensity} eventId={performance?.id} line={performance.line} delay={500} /></div>}
        {innocent && data.game === 'eyes' && (
          <div className={styles.innocent} data-leaving={now >= data.observeEndsAt + INNOCENT_MS - 380 || undefined}>
            <RamiroRig act="wait" temper="calm" cue={{ beat: 'hum', key: challenge.challengeId, delay: 120 }} />
          </div>
        )}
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
            <RamiroRig act="wait" temper="calm" className={styles.waitRamiro} />
            <p className={styles.waitText}>
              {t.stage.match.phonesLoading}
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
