import { createContext, useContext, useEffect, useState, type CSSProperties } from 'react';

import { Ramiro } from '../art/Ramiro.tsx';
import type { RamiroAct } from '../art/Ramiro.tsx';
import { LANG_TAG, useLang } from '../i18n/lang.tsx';
import { lineParts } from '../i18n/ramiro.ts';
import { BEAT_MS, plainLine } from '../i18n/ramiro-mind.ts';
import { rememberLine } from './ramiroMemory.ts';
import styles from './Speech.module.css';

export const SpeechAvailable = createContext(true);
/** The room this screen or phone is in: Ramiro remembers its moments for callbacks there. */
export const RamiroRoom = createContext<string | undefined>(undefined);

const PART_LANG = { es: 'es-ES', pt: 'pt-BR' } as const;

/**
 * Ramiro's words, set in Allo and arriving word by word: each word lands from a
 * light weight to the line's weight (the font's own axis), the way a voice finds
 * its emphasis. Inserts from his other language are Black and rounder, in rose,
 * tagged with their language. A beat (|) holds the rest of the line for a breath;
 * its words keep their place meanwhile, so nothing moves when they land.
 * One static reading for assistive technology keeps the animated words out of live updates.
 */
export function SpeechText({ line, delay = 0 }: { line: string; delay?: number }) {
  const lang = useLang();
  const parts = lineParts(line);
  let i = 0;
  return (
    <span className={styles.text}>
      <span className="visually-hidden" lang={LANG_TAG[lang]}>{parts.map((part, k) => <span key={k} lang={part.lang ? PART_LANG[part.lang] : undefined}>{part.text}</span>)}</span>
      <span aria-hidden="true">
      {parts.map((part, k) =>
        part.text.split(/(\s+)/).map((w, j) => {
          if (!w.trim()) return w;
          const style = { '--i': i++, '--d': `${delay + part.beat * BEAT_MS}ms` } as CSSProperties;
          return (
            <span key={`${k}-${j}`} className={part.lang ? styles.es : styles.word} style={style} lang={part.lang}>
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
type BubbleProps = { intensity?: 1 | 2 | 3; line: string; eventId?: string; tail?: 'left' | 'right' | 'down' | 'down-left' | 'down-right'; className?: string; style?: CSSProperties; delay?: number; leaving?: boolean };

export function Bubble(props: BubbleProps) {
  const available = useContext(SpeechAvailable);
  if (!available || !props.line) return null;
  return <SpokenLine key={props.eventId ?? props.line} {...props} />;
}

// Only the most recent cue on this tab is kept. A returning device sees the
// static text; neither the words nor participant inputs are stored here.
function SpokenLine({ line, intensity, eventId, tail = 'left', className, style, delay = 300, leaving }: BubbleProps) {
  const lang = useLang();
  const room = useContext(RamiroRoom);
  const [seen] = useState(() => {
    try { return !!eventId && sessionStorage.getItem('probamos.lastCue') === eventId; }
    catch { return false; }
  });
  useEffect(() => {
    if (!eventId) return;
    try { sessionStorage.setItem('probamos.lastCue', eventId); } catch { /* Storage is optional. */ }
    rememberLine(eventId, lang, room);
  }, [eventId, lang, room]);
  return (
    <p className={`${styles.bubble} ${className ?? ''}`} data-tail={tail} data-intensity={intensity} data-seen={seen || undefined} data-leaving={leaving || undefined} style={{ '--d': `${delay}ms`, '--chars': plainLine(line).length, ...style } as CSSProperties}>
      <SpeechText line={line} delay={delay + 120} />
    </p>
  );
}

/**
 * On the phone: a small Ramiro and his line, under the functional text, never instead of it.
 * Where he talks on his own (hold), his place stays while he is quiet, so nothing below moves.
 */
export function PhoneLine({ act, line, id, intensity, size, leaving, hold }: { intensity?: 1 | 2 | 3; act: RamiroAct; line: string; id?: string; size?: 'large'; leaving?: boolean; hold?: boolean }) {
  const available = useContext(SpeechAvailable);
  if (!available || (!line && !hold)) return null;
  return (
    <div className={styles.phone} data-size={size} data-hold={hold || undefined}>
      <Ramiro act={act} className={styles.phoneRamiro} />
      {line ? <Bubble intensity={intensity} eventId={id} line={line} tail="left" className={styles.phoneBubble} delay={120} leaving={leaving} /> : <span aria-hidden="true" />}
    </div>
  );
}
