import { useLang, useT } from '../i18n/lang.tsx';
import { ramiroLine } from '../i18n/ramiro.ts';
import { PhoneLine } from '../ui/Speech.tsx';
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
export function Committed({ title, detail, children }: { title: string; detail: string; children?: ReactNode }) {
  const lang = useLang();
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
      <PhoneLine act="wait" line={ramiroLine(lang, 'waiting')} />
    </>
  );
}

/**
 * The reveal is the bigger moment: the verdict floods a field (moss when right,
 * butter when not, never red: a miss is not punished) with the points in Black.
 */
export function RevealLine({ right, title, detail, points, seed = 0 }: { right: boolean; title: string; detail: string; points?: number; seed?: number }) {
  const t = useT();
  const lang = useLang();
  return (
    <>
      <section className={common.verdict} data-right={right ? '' : undefined} role="status">
        <p className={common.verdictTitle}>{title}</p>
        {points !== undefined && <p className={common.points} data-zero={points === 0 ? '' : undefined}>{t.common.gained(points)}</p>}
        <p className={styles.lead}>{detail}</p>
      </section>
      {points !== undefined && <PhoneLine act={right ? 'approve' : 'encourage'} line={ramiroLine(lang, right ? 'you-right' : 'you-miss', seed)} />}
    </>
  );
}
