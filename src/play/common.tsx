import type { ReactNode } from 'react';
import type { Receipt } from '../shared/protocol.ts';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import styles from './phone.module.css';
import common from './common.module.css';

/** The phone has nothing to do right now: say what is happening and where to look. */
export function Waiting({
  header, title, detail, time,
}: { header?: ReactNode; title: string; detail?: string; time?: { now: number; endsAt: number; total: number; label: string } }) {
  return (
    <main className={styles.screen}>
      {header}
      <div className={common.waiting} role="status">
        <h1 className={styles.title}>{title}</h1>
        {detail && <p className={styles.text}>{detail}</p>}
        {time && <TimeLeft now={time.now} endsAt={time.endsAt} total={time.total} label={time.label} size="large" />}
      </div>
    </main>
  );
}

/**
 * Sent and accepted are different things: this only appears once the server's
 * receipt is back. It never says whether the answer is right.
 */
export function Committed({ title, receipt, detail, children }: { title: string; receipt?: Receipt; detail: string; children?: ReactNode }) {
  return (
    <div className={styles.receipt} role="status">
      <p className={styles.receiptTitle}>{title}</p>
      {children}
      <p className={styles.receiptMeta}>{detail}</p>
      {receipt && <p className={styles.receiptMeta}>recibo {receipt.receiptId.slice(0, 6).toUpperCase()}</p>}
    </div>
  );
}

export function RevealLine({ right, title, detail, points }: { right: boolean; title: string; detail: string; points?: number }) {
  return (
    <div className={common.reveal} data-right={right ? '' : undefined} role="status">
      <p className={common.revealTitle}>{title}</p>
      <p className={styles.text}>{detail}</p>
      {points !== undefined && <p className={common.points}>{points > 0 ? `+${points} ${points === 1 ? 'ponto' : 'pontos'}` : 'sem ponto nesta'}</p>}
    </div>
  );
}
