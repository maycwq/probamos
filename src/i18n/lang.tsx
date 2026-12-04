import { createContext, useContext, type ReactNode } from 'react';
import type { SessionView } from '../shared/protocol.ts';
import { UI, type Dict } from './ui.ts';

export type Lang = 'pt' | 'es' | 'en' | 'fr';
export const LANGS: Lang[] = ['pt', 'es', 'en', 'fr'];

/** Each language named in itself, and greeted in itself, for the choice screen. */
export const LANG_NAME: Record<Lang, string> = { pt: 'português', es: 'español', en: 'english', fr: 'français' };
export const LANG_HELLO: Record<Lang, string> = { pt: 'olá', es: 'hola', en: 'hello', fr: 'salut' };
export const LANG_TAG: Record<Lang, string> = { pt: 'pt-BR', es: 'es-ES', en: 'en', fr: 'fr' };

export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && (LANGS as string[]).includes(value);
}

/** The browser's language when it is one of ours; Portuguese otherwise. */
export function browserLang(): Lang {
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag.slice(0, 2).toLowerCase();
    if (isLang(base)) return base;
  }
  return 'pt';
}

const LangContext = createContext<Lang>('pt');

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useLang(): Lang {
  return useContext(LangContext);
}

export function useT(): Dict {
  return UI[useContext(LangContext)];
}

/** "Ana", "Ana e Bruno", "Ana, Bruno e Ceci", in the given language. */
export function listNames(names: string[], t: Dict): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ${t.common.and} ${names.at(-1)}`;
}

/** Both surfaces describe the recorded finalists, even when the last challenge included other seats. */
export function drawExplanation(session: SessionView, t: Dict): string | undefined {
  const resolution = session.result?.resolution;
  if (resolution?.method !== 'final-draw') return;
  const names = resolution.candidateSeats.map(seat => session.seats.find(p => p.seat === seat)!.nickname);
  return t.competition.finalists(listNames(names, t)) + ' ' + t.competition[resolution.drawReason];
}

/** Spoken position of a bancada slot, for screen readers and announcements. */
export function slotLabel(slotId: string, t: Dict): string {
  return t.slots[slotId] ?? slotId.replace(/-/g, ' ');
}
