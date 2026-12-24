import type { ReactNode } from 'react';
import { FarewellScene } from './FarewellScene.tsx';
import { Wordmark } from './Wordmark.tsx';
import { SpeechText } from '../ui/Speech.tsx';
import styles from './FarewellPoster.module.css';

interface Props {
  title: string;
  detail?: string;
  line?: string;
  next: string;
  /** The wordmark in the message: always, or only when the poster is wide (a phone page shows its own header when tall). */
  showMark?: boolean | 'wide';
  action?: ReactNode;
  /** Ramiro as this surface draws him (the stage passes its rig). */
  ramiro?: ReactNode;
}

export function FarewellPoster({ title, detail, line, next, showMark, action, ramiro }: Props) {
  return (
    <div className={styles.frame} data-mark={showMark === 'wide' ? 'wide' : undefined}>
      <div className={styles.poster} data-action={action ? '' : undefined}>
        <div className={styles.message}>
          {showMark && <Wordmark className={styles.mark} />}
          <h1 className={styles.title}>{title}</h1>
          {detail && <p className={styles.detail}>{detail}</p>}
        </div>
        <div className={styles.panorama}>
          <FarewellScene ramiro={ramiro} />
          {line && (
            <div className={styles.voiceBay}>
              <p className={styles.voice}><SpeechText line={line} /></p>
            </div>
          )}
        </div>
        <div className={styles.counter}>
          <p>{next}</p>
          {action}
        </div>
      </div>
    </div>
  );
}
