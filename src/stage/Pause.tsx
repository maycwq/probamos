import { RamiroRig } from '../art/ramiro/RamiroRig.tsx';
import { listNames, useT } from '../i18n/lang.tsx';
import type { Dict } from '../i18n/ui.ts';
import type { SessionView } from '../shared/protocol.ts';
import styles from './Pause.module.css';

/** Level 0 copy: what happened, what was kept, what happens next. No jokes here. */
export function pauseCopy(session: SessionView, now: number, t: Dict) {
  const pause = session.pause!;
  const who = listNames(session.seats.filter((s) => pause.seats.includes(s.seat)).map((s) => s.nickname), t);
  const reason = pause.reason === 'connection' || pause.reason === 'assets' ? t.pause.reason[pause.reason](who) : t.pause.reason[pause.reason]();
  const kept = t.pause.kept;
  let next: string;
  if (pause.resumeAt) {
    next = t.pause.resuming(Math.max(1, Math.ceil((pause.resumeAt - now) / 1000)));
  } else {
    // Nobody runs the stand: the pause says how long it waits before giving up.
    const left = Math.max(1, Math.ceil((pause.giveUpAt - now) / 1000));
    next = `${pause.invalidated ? t.pause.invalidated : t.pause.same} ${t.pause.giveUp(left)}`;
  }
  return { reason, kept, next };
}

export function Pause({ session, now }: { session: SessionView; now: number }) {
  const t = useT();
  const { reason, kept, next } = pauseCopy(session, now, t);
  return (
    <section className={styles.pause} aria-label={t.stage.pause.aria}>
      <RamiroRig act="wait" temper="calm" className={styles.ramiro} />
      <div className={styles.copy} role="status">
        <h1 className={styles.title}>{t.pause.title}</h1>
        <p className={styles.reason}>{reason}</p>
        <p className={styles.text}>{kept}</p>
        <p className={styles.next}>{next}</p>
      </div>
    </section>
  );
}
