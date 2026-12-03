import { Ramiro } from '../art/Ramiro.tsx';
import { FarewellPoster } from '../art/FarewellPoster.tsx';
import { useLang, useT } from '../i18n/lang.tsx';
import { ramiroScene } from '../i18n/ramiro.ts';
import type { SessionView } from '../shared/protocol.ts';
import styles from './End.module.css';

export function End({ session }: { session: SessionView }) {
  const t = useT();
  const lang = useLang();
  const e = t.stage.end;
  if (session.phase === 'cancelled') {
    return (
      <section className={styles.end} data-tone="calm" aria-label={e.cancelledAria}>
        <div className={styles.copy} role="status">
          <h1 className={styles.title}>{e.cancelled}</h1>
          <p className={styles.text}>{t.ended[session.endedReason ?? 'gone']}</p>
          <p className={styles.next}>{e.nextSoon}</p>
        </div>
        <Ramiro act="wait" className={styles.ramiro} />
      </section>
    );
  }
  return (
    <section className={styles.farewell} role="status" aria-label={e.endedAria}>
      <FarewellPoster showMark title={e.thanks} line={ramiroScene(lang, session, 'farewell')?.line} next={e.next} />
    </section>
  );
}
