import { useT } from '../i18n/lang.tsx';
import { useState } from 'react';
import { Sheet } from '../ui/Sheet.tsx';
import type { Reply, SessionView } from '../shared/protocol.ts';
import styles from './phone.module.css';

/** Leaving is the one action whose consequence changes with the phase, so it always says which. */
export function LeaveSheet({ session, onCancel, onLeave }: { session: SessionView; onCancel: () => void; onLeave: () => Promise<Reply> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const t = useT();
  const inMatch = !['lobby', 'voting', 'ready'].includes(session.phase);
  return (
    <Sheet titleId="leave-title" onCancel={() => { if (!busy) onCancel(); }}>
        <h2 id="leave-title" className={styles.titleSmall}>{inMatch ? t.leave.titleMatch : t.leave.title}</h2>
        <p className={styles.text}>
          {inMatch
            ? t.leave.textMatch
            : session.phase === 'lobby'
              ? t.leave.textLobby
              : t.leave.textOther}
        </p>
        <button type="button" className={styles.primary} disabled={busy} onClick={onCancel}>
          {t.leave.stay}
        </button>
        <button type="button" className={styles.secondary} disabled={busy} onClick={async () => { setBusy(true); const reply = await onLeave(); setBusy(false); if (!reply.ok) setError((reply.code && t.reject[reply.code]) || t.common.retry); }}>
          {busy ? t.delivery.leaving : inMatch ? t.leave.quit : t.leave.leave}
        </button>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </Sheet>
  );
}
