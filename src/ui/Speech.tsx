import { createContext, useContext, useEffect, useState, type CSSProperties } from 'react';

import { RamiroRig } from '../art/ramiro/RamiroRig.tsx';
import type { RamiroAct } from '../art/Ramiro.tsx';
import { LANG_TAG, useLang } from '../i18n/lang.tsx';
import { lineParts, type LinePart } from '../i18n/ramiro.ts';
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
 * tagged with their language; a Spanish name or studied word is Black in ink, tagged
 * Spanish. A beat (|) holds the rest of the line for a breath; its words keep their
 * place meanwhile, so nothing moves when they land. A word and the punctuation
 * touching it break as one unit, so a comma never starts a line on its own.
 * One static reading for assistive technology keeps the animated words out of live updates.
 */
export function SpeechText({ line, delay = 0 }: { line: string; delay?: number }) {
  const lang = useLang();
  const parts = lineParts(line);
  const units: (string | LinePart[])[] = [];
  for (const part of parts) {
    // French keeps its marks on the word before them: that space never breaks.
    for (const w of part.text.replace(/ (?=[?!:;»])/g, '\u00a0').split(/([^\S\u00a0]+)/)) {
      if (!w) continue;
      const last = units[units.length - 1];
      if (!w.trim()) units.push(w);
      else if (Array.isArray(last)) last.push({ ...part, text: w });
      else units.push([{ ...part, text: w }]);
    }
  }
  let i = 0;
  const word = (piece: LinePart, key: string) => (
    <span key={key} className={piece.term ? styles.term : piece.lang ? styles.es : styles.word} style={{ '--i': i++, '--d': `${delay + piece.beat * BEAT_MS}ms` } as CSSProperties} lang={piece.lang ? PART_LANG[piece.lang] : undefined}>
      {piece.text}
    </span>
  );
  return (
    <span className={styles.text}>
      <span className="visually-hidden" lang={LANG_TAG[lang]}>{parts.map((part, k) => <span key={k} lang={part.lang ? PART_LANG[part.lang] : undefined}>{part.text}</span>)}</span>
      <span aria-hidden="true">
        {units.map((unit, k) => typeof unit === 'string' ? unit
          : unit.length === 1 ? word(unit[0]!, `${k}`)
          : <span key={k} className={styles.glue}>{unit.map((piece, j) => word(piece, `${k}-${j}`))}</span>)}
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
 * On the phone: Ramiro at the end of his counter and his line, under the functional text, never instead of it.
 * Where he talks on his own (hold), his place stays while he is quiet, so nothing below moves.
 */
export function PhoneLine({ act, line, id, intensity, size, leaving, hold }: { intensity?: 1 | 2 | 3; act: RamiroAct; line: string; id?: string; size?: 'large'; leaving?: boolean; hold?: boolean }) {
  const available = useContext(SpeechAvailable);
  if (!available || (!line && !hold)) return null;
  return (
    <div className={styles.phone} data-size={size} data-hold={hold || undefined}>
      {/* Close enough to read his face: he stands behind a strip of his counter, which hides the rest. */}
      <div className={styles.behind}>
        <RamiroRig act={act} temper="calm" look={1} talk={line ? { line, delay: 120 } : null} className={styles.phoneRamiro} />
      </div>
      {line ? <Bubble intensity={intensity} eventId={id} line={line} tail="left" className={styles.phoneBubble} delay={120} leaving={leaving} /> : <span aria-hidden="true" />}
    </div>
  );
}
