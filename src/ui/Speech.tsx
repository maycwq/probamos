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
 * its emphasis. When Ramiro switches to Spanish the words are Black and rounder, in rose;
 * a Spanish name or studied word is Black in ink. Both are tagged es-ES. One static reading
 * for assistive technology keeps the animated words out of live updates.
 */
export function SpeechText({ line, delay = 0 }: { line: string; delay?: number }) {
  const lang = useLang();
  // Pieces with no space between them (a Spanish word and the comma after it) stay one unit,
  // so the punctuation never starts a line on its own.
  const units: (string | { text: string; es: boolean; term?: true }[])[] = [];
  for (const part of lineParts(line)) {
    for (const w of part.text.split(/(\s+)/)) {
      if (!w) continue;
      const last = units[units.length - 1];
      if (!w.trim()) units.push(w);
      else if (Array.isArray(last)) last.push({ ...part, text: w });
      else units.push([{ ...part, text: w }]);
    }
  }
  let i = 0;
  const word = (piece: { text: string; es: boolean; term?: true }, key: string) => (
    <span key={key} className={piece.term ? styles.term : piece.es ? styles.es : styles.word} style={{ '--i': i++, '--d': `${delay}ms` } as CSSProperties} lang={piece.es ? 'es-ES' : undefined}>
      {piece.text}
    </span>
  );
  return (
    <span className={styles.text}>
      <span className="visually-hidden" lang={LANG_TAG[lang]}>{lineParts(line).map((part, k) => <span key={k} lang={part.es ? 'es-ES' : undefined}>{part.text}</span>)}</span>
      <span aria-hidden="true">
        {units.map((unit, k) => typeof unit === 'string' ? unit
          : unit.length === 1 ? word(unit[0]!, `${k}`)
          : <span key={k} className={styles.glue}>{unit.map((piece, j) => word(piece, `${k}-${j}`))}</span>)}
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
export function PhoneLine({ act, line, id, intensity }: { intensity?: 1 | 2 | 3; act: RamiroAct; line: string; id?: string }) {
  const available = useContext(SpeechAvailable);
  if (!available || !line) return null;
  return (
    <div className={styles.phone}>
      <Ramiro act={act} className={styles.phoneRamiro} />
      <Bubble intensity={intensity} eventId={id} line={line} tail="left" className={styles.phoneBubble} delay={200} />
    </div>
  );
}
