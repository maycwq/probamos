import { Ramiro } from '../art/Ramiro.tsx';
import { Wordmark } from '../art/Wordmark.tsx';
import { ENDED_REASON } from '../copy.ts';
import type { SessionView } from '../shared/protocol.ts';
import styles from './End.module.css';

export function End({ session }: { session: SessionView }) {
  if (session.phase === 'cancelled') {
    return (
      <section className={styles.end} data-tone="calm" aria-label="rodada cancelada">
        <div className={styles.copy} role="status">
          <h1 className={styles.title}>Rodada cancelada.</h1>
          <p className={styles.text}>{ENDED_REASON[session.endedReason ?? 'operator']}</p>
          <p className={styles.next}>A equipe abre a próxima rodada em instantes.</p>
        </div>
        <Ramiro act="wait" className={styles.ramiro} />
      </section>
    );
  }
  const delivered = session.award?.status === 'delivered';
  return (
    <section className={styles.end} aria-label="rodada encerrada">
      <Wordmark className={styles.mark} />
      <div className={styles.copy} role="status">
        <h1 className={styles.title}>{delivered ? 'Alfajor entregue.' : 'Obrigado por jogar.'}</h1>
        <p className={styles.line}>Se uma palavra nova ficou com vocês, eu já tô satisfeito.</p>
        <p className={styles.next}>A próxima rodada abre em instantes. Os celulares já estão livres.</p>
      </div>
      <Ramiro act="approve" className={styles.ramiro} />
    </section>
  );
}
