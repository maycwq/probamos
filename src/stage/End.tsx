import { RamiroRig } from '../art/ramiro/RamiroRig.tsx';
import posterStyles from '../art/FarewellPoster.module.css';
import { FarewellPoster } from '../art/FarewellPoster.tsx';
import { useLang, useT } from '../i18n/lang.tsx';
import { ramiroScene } from '../i18n/ramiro.ts';
import type { SessionView } from '../shared/protocol.ts';
import styles from './End.module.css';

export function End({ session }: { session: SessionView }) {
  const t = useT();
  const lang = useLang();
  const e = t.stage.end;
  const line = ramiroScene(lang, session, 'farewell')?.line;
  if (session.phase === 'cancelled') {
    return (
      <section className={styles.end} data-tone="calm" aria-label={e.cancelledAria}>
        <div className={styles.copy} role="status">
          <h1 className={styles.title}>{e.cancelled}</h1>
          <p className={styles.text}>{t.ended[session.endedReason ?? 'gone']}</p>
          <p className={styles.next}>{e.nextSoon}</p>
        </div>
        <RamiroRig act="wait" temper="calm" className={styles.ramiro} />
      </section>
    );
  }
  return (
    <section className={styles.farewell} role="status" aria-label={e.endedAria}>
      <FarewellPoster showMark title={e.thanks} line={line} next={e.next} ramiro={<RamiroRig act="approve" temper="lively" talk={line ? { line, delay: 300 } : null} className={posterStyles.ramiro} />} />
    </section>
  );
}
