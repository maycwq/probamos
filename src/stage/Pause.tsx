import { Ramiro } from '../art/Ramiro.tsx';
import { listNames, PAUSE_REASON } from '../copy.ts';
import type { SessionView } from '../shared/protocol.ts';
import styles from './Pause.module.css';

/** Level 0 copy: what happened, what was kept, what happens next. No jokes here. */
export function pauseCopy(session: SessionView, now: number) {
  const pause = session.pause!;
  const who = listNames(session.seats.filter((s) => pause.seats.includes(s.seat)).map((s) => s.nickname));
  const reason = pause.reason === 'connection' || pause.reason === 'assets' ? PAUSE_REASON[pause.reason](who) : PAUSE_REASON[pause.reason]();
  const kept = 'Os pontos dos desafios já revelados estão guardados.';
  let next: string;
  if (pause.resumeAt) {
    next = `Todos de volta. Retomando em ${Math.max(1, Math.ceil((pause.resumeAt - now) / 1000))}…`;
  } else if (pause.reason === 'operator') {
    next = 'A partida continua quando a equipe retomar.';
  } else {
    next = pause.invalidated
      ? 'O desafio interrompido não vale para ninguém. Quando todos voltarem, entra um desafio novo no lugar.'
      : 'Quando todos voltarem, a partida continua do mesmo ponto.';
  }
  return { reason, kept, next };
}

export function Pause({ session, now }: { session: SessionView; now: number }) {
  const { reason, kept, next } = pauseCopy(session, now);
  return (
    <section className={styles.pause} aria-label="partida pausada">
      <Ramiro act="wait" className={styles.ramiro} />
      <div className={styles.copy} role="status">
        <h1 className={styles.title}>Partida pausada.</h1>
        <p className={styles.reason}>{reason}</p>
        <p className={styles.text}>{kept}</p>
        <p className={styles.next}>{next}</p>
      </div>
    </section>
  );
}
