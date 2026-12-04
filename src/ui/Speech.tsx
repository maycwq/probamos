import { createContext, useContext, useEffect, useState, type CSSProperties } from 'react';

import { Ramiro } from '../art/Ramiro.tsx';
import type { RamiroAct } from '../art/Ramiro.tsx';
import { LANG_TAG, useLang } from '../i18n/lang.tsx';
import { lineParts } from '../i18n/ramiro.ts';
import styles from './Speech.module.css';

export const SpeechAvailable = createContext(true);

/**
 * Ramiro's words, set in Allo and arriving word by word: each word lands from a
 * light weight to the line's weight (the font's own axis), the way a voice finds
 * its emphasis. Spanish inserts are Black and rounder, in rose, tagged lang="es".
 * One static reading for assistive technology keeps the animated words out of live updates.
 */
export function SpeechText({ line, delay = 0 }: { line: string; delay?: number }) {
  const lang = useLang();
  let i = 0;
  return (
    <span className={styles.text}>
      <span className="visually-hidden" lang={LANG_TAG[lang]}>{lineParts(line).map((part, k) => <span key={k} lang={part.es ? 'es-ES' : undefined}>{part.text}</span>)}</span>
      <span aria-hidden="true">
      {lineParts(line).map((part, k) =>
        part.text.split(/(\s+)/).map((w, j) => {
          if (!w.trim()) return w;
          const style = { '--i': i++, '--d': `${delay}ms` } as CSSProperties;
          return (
            <span key={`${k}-${j}`} className={part.es ? styles.es : styles.word} style={style} lang={part.es ? 'es' : undefined}>
              {w}
            </span>
          );
        }),
      )}
      </span>
    </span>
  );
}

/** A speech bubble with its tail toward Ramiro. Position comes from the scene. */
type BubbleProps = { intensity?: 1 | 2 | 3; line: string; eventId?: string; tail?: 'left' | 'right' | 'down' | 'down-left' | 'down-right'; className?: string; style?: CSSProperties; delay?: number };

export function Bubble(props: BubbleProps) {
  const available = useContext(SpeechAvailable);
  if (!available || !props.line) return null;
  return <SpokenLine key={props.eventId ?? props.line} {...props} />;
}

// Only the most recent cue on this tab is kept. A returning device sees the
// static text; neither the words nor participant inputs are stored here.
function SpokenLine({ line, intensity, eventId, tail = 'left', className, style, delay = 300 }: BubbleProps) {
  const [seen] = useState(() => {
    try { return !!eventId && sessionStorage.getItem('probamos.lastCue') === eventId; }
    catch { return false; }
  });
  useEffect(() => {
    if (eventId) {
      try { sessionStorage.setItem('probamos.lastCue', eventId); } catch { /* Storage is optional. */ }
    }
  }, [eventId]);
  return (
    <p className={`${styles.bubble} ${className ?? ''}`} data-tail={tail} data-intensity={intensity} data-seen={seen || undefined} style={{ '--d': `${delay}ms`, ...style } as CSSProperties}>
      <SpeechText line={line} delay={delay + 120} />
    </p>
  );
}

/** On the phone: a small Ramiro and his line, under the functional text, never instead of it. */
export function PhoneLine({ act, line, id, intensity, size }: { intensity?: 1 | 2 | 3; act: RamiroAct; line: string; id?: string; size?: 'large' }) {
  const available = useContext(SpeechAvailable);
  if (!available || !line) return null;
  return (
    <div className={styles.phone} data-size={size}>
      <Ramiro act={act} className={styles.phoneRamiro} />
      <Bubble intensity={intensity} eventId={id} line={line} tail="left" className={styles.phoneBubble} delay={200} />
    </div>
  );
}
