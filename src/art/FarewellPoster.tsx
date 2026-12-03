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
  showMark?: boolean;
  action?: ReactNode;
}

export function FarewellPoster({ title, detail, line, next, showMark, action }: Props) {
  return (
    <div className={styles.frame}>
      <div className={styles.poster}>
        <div className={styles.message}>
          {showMark && <Wordmark className={styles.mark} />}
          <h1 className={styles.title}>{title}</h1>
          {detail && <p className={styles.detail}>{detail}</p>}
        </div>
        <div className={styles.panorama}>
          <FarewellScene />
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
