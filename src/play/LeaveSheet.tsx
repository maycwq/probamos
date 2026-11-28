import { useEffect, useRef } from 'react';
import type { SessionView } from '../shared/protocol.ts';
import styles from './phone.module.css';

/** Leaving is the one action whose consequence changes with the phase, so it always says which. */
export function LeaveSheet({ session, onCancel, onLeave }: { session: SessionView; onCancel: () => void; onLeave: () => void }) {
  const stay = useRef<HTMLButtonElement>(null);
  useEffect(() => stay.current?.focus(), []);
  const inMatch = !['lobby', 'voting', 'ready'].includes(session.phase);
  return (
    <div className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="leave-title" onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
      <div className={styles.sheetBody}>
        <h2 id="leave-title" className={styles.titleSmall}>{inMatch ? 'Desistir da disputa?' : 'Sair da rodada?'}</h2>
        <p className={styles.text}>
          {inMatch
            ? 'A disputa termina para todo mundo, sem vencedor e sem prêmio.'
            : session.phase === 'lobby'
              ? 'Seu lugar fica livre para outra pessoa.'
              : 'O grupo volta para a entrada e a votação recomeça.'}
        </p>
        <button ref={stay} type="button" className={styles.primary} onClick={onCancel}>
          continuar jogando
        </button>
        <button type="button" className={styles.secondary} onClick={onLeave}>
          {inMatch ? 'desistir' : 'sair'}
        </button>
      </div>
    </div>
  );
}
