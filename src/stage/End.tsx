import { SpeechText } from '../ui/Speech.tsx';
import { Ramiro } from '../art/Ramiro.tsx';
import { FarewellScene } from '../art/FarewellScene.tsx';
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
        <Ramiro act="wait" className={styles.ramiro} />
      </section>
    );
  }
  return (
    <section className={styles.farewell} aria-label={e.endedAria}>
      <div className={styles.poster}>
        <FarewellScene className={styles.scene} />
        <div className={styles.message} role="status">
          <Wordmark className={styles.mark} />
          <h1 className={styles.thanks}>{e.thanks}</h1>
          <p className={styles.farewellLine} aria-hidden="true"><SpeechText line={ramiroLine(lang, 'closing-group')} /></p>
          <p className={styles.farewellNext}>{e.next}</p>
        </div>
      </div>
    </section>
  );
}
