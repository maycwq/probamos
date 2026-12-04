import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '../i18n/lang.tsx';
import type { Performance } from '../i18n/ramiro.ts';
import { ASIDES, HOME_TOPICS, idleCue, type HomeTopic, type PresencePlace } from '../i18n/ramiro-presence.ts';

type Props = {
  place: PresencePlace;
  lang: Lang;
  /** A room/session boundary; a new arrival may begin a new conversation. */
  sceneId?: string;
  /** Existing event-driven line takes precedence over any opening aside. */
  base?: Performance | null;
  enabled?: boolean;
};
type State = { key: string; step: number; topic?: HomeTopic };

/**
 * A bounded conversation, not a polling loop. Ramiro speaks on entry, then
 * at most twice while the scene stays quiet, and finally falls silent.
 * No timers run in hidden tabs or while a visitor is typing. Any real activity
 * postpones the next idle line. Changing seat count or room resets the cadence.
 */
export function useRamiroPresence({ place, lang, sceneId = '', base, enabled = true }: Props) {
  const key = [place, lang, sceneId].join('/');
  const [state, setState] = useState<State>(() => ({ key, step: 0 }));
  const actual = state.key === key ? state : { key, step: 0 };
  const lastExplore = useRef({ at: 0, topic: '' });
  const stepsToSilence = ASIDES[place][lang].length + (base ? 1 : 0);

  useEffect(() => {
    setState(old => old.key === key ? old : { key, step: 0 });
    lastExplore.current = { at: 0, topic: '' };
  }, [key]);

  useEffect(() => {
    if (!enabled || actual.step >= stepsToSilence) return;
    let timer: number | undefined;

    const clear = () => window.clearTimeout(timer);
    const schedule = () => {
      clear();
      const focused = document.activeElement;
      if (document.hidden || !document.hasFocus() || focused?.matches('input, textarea, select, [contenteditable="true"]')) return;
      const ms = actual.step === 0 ? 14000 : actual.topic ? 16000 : actual.step === stepsToSilence - 1 ? 18000 : 23000;
      timer = window.setTimeout(() => {
        setState(old => old.key === key
          ? { key, step: Math.min(old.step + 1, stepsToSilence), topic: undefined }
          : old);
      }, ms);
    };
    const resume = () => schedule();
    const blur = () => clear();

    schedule();
    document.addEventListener('visibilitychange', resume);
    document.addEventListener('pointerdown', resume, { passive: true });
    document.addEventListener('keydown', resume);
    document.addEventListener('focusin', resume);
    document.addEventListener('focusout', resume);
    window.addEventListener('focus', resume);
    window.addEventListener('blur', blur);
    return () => {
      clear();
      document.removeEventListener('visibilitychange', resume);
      document.removeEventListener('pointerdown', resume);
      document.removeEventListener('keydown', resume);
      document.removeEventListener('focusin', resume);
      document.removeEventListener('focusout', resume);
      window.removeEventListener('focus', resume);
      window.removeEventListener('blur', blur);
    };
  }, [key, enabled, actual.step, actual.topic, stepsToSilence]);

  /** Only home cards invite a contextual aside; do not interrupt the introduction. */
  const onExplore = useCallback((topic: HomeTopic) => {
    if (!enabled || place !== 'home' || document.hidden) return;
    const now = Date.now();
    const last = lastExplore.current;
    if ((last.at === 0 && now - mountedAt.current < 6500) || now - last.at < 9500 || last.topic === topic) return;
    lastExplore.current = { at: now, topic };
    setState(old => ({ key, step: Math.min(old.key === key ? old.step : 0, stepsToSilence - 1), topic }));
  }, [enabled, key, place, stepsToSilence]);
  const mountedAt = useRef(Date.now());

  if (!enabled) return { performance: null as Performance | null, onExplore };
  if (actual.topic && place === 'home') {
    const cue = HOME_TOPICS[actual.topic];
    return { performance: { ...cue, id: `presence/${key}/explore/${actual.topic}`, intensity: 1 as const }, onExplore };
  }
  if (actual.step === 0 && base) return { performance: base, onExplore };
  const index = actual.step - (base ? 1 : 0);
  const cue = idleCue(place, lang, index);
  return {
    performance: cue ? { ...cue, id: `presence/${key}/${index}`, intensity: 1 as const } : null,
    onExplore,
  };
}
