import { useEffect, useState } from 'react';
import { useT } from '../i18n/lang.tsx';
import type { AnswerPayload } from '../shared/protocol.ts';
import styles from './phone.module.css';

interface Props {
  received?: AnswerPayload;
  pending: boolean;
  rejected: boolean;
  closed: boolean;
  arrangement?: string;
}

export function DraftStatus({ received, pending, rejected, closed, arrangement }: Props) {
  const d = useT().delivery;
  let value = d.none;
  if (received && 'position' in received) value = `${d.position} ${received.position + 1}`;
  if (received && 'guess' in received) value = received.guess ? `“${received.guess}”` : d.empty;
  if (received && 'placements' in received) value = arrangement || d.empty;

  let message = received ? d.received : '';
  if (pending) message = d.pending;
  if (rejected) message = d.unsent;
  if (closed) message = d.closed;

  // Only the announcement waits for typing to settle. Edits and visual receipts stay immediate.
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setAnnouncement(message), 450);
    return () => window.clearTimeout(timer);
  }, [message]);

  return (
    <>
      <span className="visually-hidden" role="status">{announcement}</span>
      {message && <div className={styles.quiet} data-delivery={pending ? 'pending' : closed ? 'closed' : 'received'}>
        <p>{message}</p>
        {(pending || closed) && <p>{d.last} {value}</p>}
      </div>}
    </>
  );
}
