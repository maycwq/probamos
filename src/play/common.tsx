import type { SessionView, YouView } from '../shared/protocol.ts';
import { listNames, useLang, useT } from '../i18n/lang.tsx';
import { ramiroScene } from '../i18n/ramiro.ts';
import { PhoneLine } from '../ui/Speech.tsx';
import { useRamiroTalk } from '../ui/useRamiroTalk.ts';
import type { ReactNode } from 'react';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import styles from './phone.module.css';
import common from './common.module.css';

/**
 * The phone has nothing to do right now: one command says where to look. The
 * phone is quiet on purpose; the stage is where things happen.
 */
export function Waiting({
  header, title, detail, time,
}: { header?: ReactNode; title: string; detail?: string; time?: { now: number; endsAt: number; total: number; label: string } }) {
  return (
    <main className={styles.screen}>
      {header}
      <div className={common.waiting} role="status">
        <span className={common.look} aria-hidden="true" />
        <h1 className={styles.command}>{title}</h1>
        {detail && <p className={styles.lead}>{detail}</p>}
        {time && (
          <div className={common.waitClock}>
            <TimeLeft now={time.now} endsAt={time.endsAt} total={time.total} label={time.label} size="large" />
          </div>
        )}
      </div>
    </main>
  );
}

/**
 * Sent and accepted are different things: this only appears once the server's
 * receipt is back. A small moment, a stamp: it never says whether the answer is right.
 */
export function Committed({ title, detail, children, session, you, now }: { title: string; detail: string; children?: ReactNode; session: SessionView; you: YouView; now?: number }) {
  const lang = useLang();
  const base = ramiroScene(lang, session, 'locked', you);
  // A long wait for the others (the counter, the cards) gets one more line; never about the answer.
  const game = session.challenge?.data.game;
  const deadline = session.challenge?.deadlineAt;
  const talks = !!base && (game === 'bancada' || game === 'cards') && !!deadline && now !== undefined;
  const talk = useRamiroTalk({ pace: 'locked', pool: 'locked', surface: 'phone', lang, scene: `locked:${session.challenge?.challengeId}:${lang}`, base, game, maxChars: 118, endsAt: talks ? Date.now() + deadline! - now! - 2_500 : undefined, enabled: talks });
  const performance = talk.performance;
  return (
    <>
      <div className={common.stamp} role="status">
        <span className={common.check} aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </span>
        <p className={common.stampTitle}>{title}</p>
        {children}
        <p className={common.stampMeta}>{detail}</p>
      </div>
      {(performance || talks) && <PhoneLine act={performance?.act ?? 'wait'} line={performance?.line ?? ''} id={performance?.id} intensity={performance?.intensity} leaving={talk.leaving} hold={talks} />}
    </>
  );
}

/**
 * The reveal is the bigger moment: the verdict floods a field (moss when right,
 * butter when not, never red: a miss is not punished) with the points in Black.
 */
export function RevealLine({ right, partial, title, detail, points, session, you, now, host }: { right: boolean; partial?: boolean; title: string; detail?: string; points?: number; session: SessionView; you: YouView; now: number; host?: 'large' }) {
  const t = useT();
  const lang = useLang();
  const performance = ramiroScene(lang, session, 'reveal', you, now);
  return (
    <>
      <section className={common.verdict} data-partial={partial || undefined} data-right={right ? '' : undefined} role="status">
        <p className={common.verdictTitle}>{title}</p>
        {points !== undefined && <p className={common.points} data-zero={points === 0 ? '' : undefined}>{t.common.gained(points)}</p>}
        {detail && <p className={styles.lead}>{detail}</p>}
      </section>
      {points !== undefined && performance && <PhoneLine {...performance} size={host} />}
    </>
  );
}

/** A phone outside a tiebreak follows the whole scene; one line says why it has no controls. */
export function OutOfTiebreak({ session }: { session: SessionView }) {
  const t = useT();
  const leaders = session.seats.filter((s) => s.inPlay).map((s) => s.nickname);
  return (
    <p className={styles.quiet} role="status">
      <strong>{t.outcome.tiebreakBetween(listNames(leaders, t))}</strong> <span>{t.outcome.outOfThis}</span>
    </p>
  );
}
