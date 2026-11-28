import { useT } from '../i18n/lang.tsx';
import { useEffect, useRef } from 'react';
import type { SessionView } from '../shared/protocol.ts';
import styles from './phone.module.css';

/** Leaving is the one action whose consequence changes with the phase, so it always says which. */
export function LeaveSheet({ session, onCancel, onLeave }: { session: SessionView; onCancel: () => void; onLeave: () => void }) {
  const stay = useRef<HTMLButtonElement>(null);
  useEffect(() => stay.current?.focus(), []);
  const t = useT();
  const inMatch = !['lobby', 'voting', 'ready'].includes(session.phase);
  return (
    <div className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="leave-title" onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
      <div className={styles.sheetBody}>
        <h2 id="leave-title" className={styles.titleSmall}>{inMatch ? t.leave.titleMatch : t.leave.title}</h2>
        <p className={styles.text}>
          {inMatch
            ? t.leave.textMatch
            : session.phase === 'lobby'
              ? t.leave.textLobby
              : t.leave.textOther}
        </p>
        <button ref={stay} type="button" className={styles.primary} onClick={onCancel}>
          {t.leave.stay}
        </button>
        <button type="button" className={styles.secondary} onClick={onLeave}>
          {inMatch ? t.leave.quit : t.leave.leave}
        </button>
      </div>
    </div>
  );
}
