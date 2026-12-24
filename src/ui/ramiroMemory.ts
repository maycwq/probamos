import { parseEvent, setDeviceRecall } from '../i18n/ramiro.ts';
import { emptyMemory, noteBit, noteCue, prune, type BitMeta, type Memory, type Recall } from '../i18n/ramiro-mind.ts';

/**
 * What this browser remembers of Ramiro: which lines it heard and when, which
 * story chapters, which game moments (for callbacks), and the line it chose for
 * each event. Never a nickname, an answer or a score.
 *
 * A big screen keeps it across visits (localStorage): it is the same Ramiro at the
 * same stand all day, and he should not tell the same story twice. Phones and the
 * home keep it for the tab only (sessionStorage), like everything else they store.
 */
const KEY = 'probamos.ramiro';

function storage(): Storage | null {
  try {
    return location.pathname.startsWith('/stage') ? localStorage : sessionStorage;
  } catch {
    return null;
  }
}

let cache: Memory | null = null;

export function memory(): Memory {
  if (cache) return cache;
  try {
    const saved = JSON.parse(storage()?.getItem(KEY) ?? 'null') as Memory | null;
    cache = saved && typeof saved.said === 'object' && typeof saved.choices === 'object' ? saved : emptyMemory();
  } catch {
    cache = emptyMemory();
  }
  return cache;
}

function save(next: Memory) {
  cache = prune(next);
  try { storage()?.setItem(KEY, JSON.stringify(cache)); } catch { /* Memory is a nicety: without storage he only repeats himself sooner. */ }
}

/** A line from a game event reached the screen: keep it for this event, and for later callbacks. */
export function rememberLine(id: string, lang: string, room?: string) {
  const parsed = parseEvent(id);
  if (!parsed) return;
  const known = memory().choices[parsed.event];
  if (known && known.i === parsed.index) return;
  save(noteCue(memory(), parsed.event, `${lang}:${parsed.cue}:${parsed.index}`, parsed.cue, parsed.index, Date.now(), room));
}

export function rememberBit(id: string, meta: BitMeta, room?: string) {
  save(noteBit(memory(), id, meta, Date.now(), room));
}

export const deviceRecall: Recall = {
  chosen: (event) => memory().choices[event]?.i,
  saidAt: (lineKey) => memory().said[`line:${lineKey}`]?.at,
  used: (session, cue) => new Set(Object.entries(memory().choices).filter(([event]) => event.startsWith(session + '/') && event.endsWith('/' + cue)).map(([, choice]) => choice.i)),
};

// Only in a browser: the server, the tests and the rehearsal script choose without memory.
if (typeof window !== 'undefined') setDeviceRecall(deviceRecall);
