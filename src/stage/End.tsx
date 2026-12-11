import { SpeechText } from '../ui/Speech.tsx';
import { RamiroRig } from '../art/ramiro/RamiroRig.tsx';
import { Wordmark } from '../art/Wordmark.tsx';
import { useLang, useT } from '../i18n/lang.tsx';
import { ramiroLine } from '../i18n/ramiro.ts';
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
        <RamiroRig act="wait" temper="calm" className={styles.ramiro} />
      </section>
    );
  }
  return (
    <section className={styles.end} aria-label={e.endedAria}>
      <Wordmark className={styles.mark} />
      <div className={styles.copy} role="status">
        <h1 className={styles.title}>{e.thanks}</h1>
        <p className={styles.line} aria-hidden="true"><SpeechText line={ramiroLine(lang, 'closing-group')} /></p>
        <p className={styles.next}>{e.next}</p>
      </div>
      <RamiroRig act="approve" temper="lively" talk={{ line: ramiroLine(lang, 'closing-group'), delay: 300 }} className={styles.ramiro} />
    </section>
  );
}
