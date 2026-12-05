import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '../i18n/lang.tsx';
import type { Performance } from '../i18n/ramiro.ts';
import { BITS, TALK, type BitId } from '../i18n/ramiro-talk.ts';
import { CALLBACK_WINDOW, chooseBit, gapAfter, PACE, readingTime, type Context, type Outcome, type Pool, type Topic } from '../i18n/ramiro-mind.ts';
import type { GameId } from '../shared/rules.ts';
import { memory, rememberBit } from './ramiroMemory.ts';

export interface TalkOptions {
  /** Pacing: how soon, how often, how many (ramiro-mind.ts PACE). */
  pace: keyof typeof PACE;
  /** Where the asides come from. */
  pool: Pool;
  surface: 'stage' | 'phone' | 'home';
  lang: Lang;
  /** A new scene is a new conversation: the count, the pauses and the opener start over. */
  scene: string;
  /** The line the event already gave this place: it is said first, then he takes over. */
  base?: Performance | null;
  room?: string;
  seats?: number;
  outcome?: Outcome;
  game?: GameId;
  /** Override the pace's first delay (ms). */
  startIn?: number;
  /** A moment (Date.now() clock) a line must have ended by: he never talks over what comes next. */
  endsAt?: number;
  /** A phone keeps a short line: its bubble has a reserved height. */
  maxChars?: number;
  enabled?: boolean;
}

type Shown = { perf: Performance; since: number; until: number; leaving: boolean };

const LEAVE_MS = 260;
const QUIET_AFTER_ACTIVITY = 4_000;
const TOPIC_COOLDOWN = 5_000;

function typing() {
  return !!document.activeElement?.matches('input, textarea, select, [contenteditable="true"]');
}

/**
 * Ramiro's initiative in one place: he waits, says something, lets it be read,
 * goes quiet, and after a while maybe says something else, less and less often.
 * He never speaks over someone typing, in a hidden tab, or right after a tap;
 * he starts over when the scene changes (someone arrives, someone leaves, a match
 * ends). The event's own line comes first; after his first aside it is retired.
 */
export function useRamiroTalk(options: TalkOptions) {
  const { scene, enabled = true } = options;
  const pace = PACE[options.pace];
  const opts = useRef(options);
  opts.current = options;
  const [shown, setShown] = useState<Shown | null>(null);
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const [retired, setRetired] = useState(false);
  const [tick, setTick] = useState(0);
  const bump = useCallback(() => setTick(t => t + 1), []);
  const s = useRef({ step: 0, nextAt: 0, visit: [] as string[], silenced: false, opening: undefined as Pool | undefined, seats: undefined as number | undefined, backDone: false, topicAt: 0, lastTopic: '' });

  // A new scene: a new conversation. Someone leaving or a group coming back from a
  // match is itself the occasion: he speaks to it at once, instead of the event's line.
  useEffect(() => {
    const st = s.current;
    const o = opts.current;
    const left = st.seats !== undefined && o.seats !== undefined && o.seats < st.seats && o.seats > 0;
    const last = o.room ? memory().said['cue:result'] : undefined;
    const back = !st.backDone && !!last && last.room === o.room && Date.now() - last.at < CALLBACK_WINDOW && (o.pool === 'room' || o.pool === 'phone');
    st.seats = o.seats;
    st.step = 0;
    st.visit = [];
    st.silenced = false;
    st.opening = left ? 'left' : back ? 'back' : undefined;
    if (back) st.backDone = true;
    // The event's own line (when it is shown) is read first: he takes over right after it.
    const base = !st.opening && !st.backDone && o.base?.line ? o.base.line : '';
    const first = base ? Math.max(0, o.startIn ?? 0) + readingTime(base, o.surface) + 1_200 : Math.max(0, o.startIn ?? pace.first);
    st.nextAt = Date.now() + (st.opening ? 900 : first);
    setShown(null);
    // Back from a match, the same people are not arriving: no welcome line again.
    setRetired(!!st.opening || st.backDone);
    bump();
  }, [scene, pace, bump]);

  const show = useCallback((id: BitId | string, line: string, act: Performance['act'], step: number) => {
    const o = opts.current;
    const now = Date.now();
    setRetired(true);
    setShown({ perf: { id: `talk:${o.scene}:${id}:${step}`, line, act, intensity: 1 }, since: now, until: now + readingTime(line, o.surface), leaving: false });
  }, []);

  const context = useCallback((pool: Pool, topic?: Topic): Context => {
    const o = opts.current;
    const d = new Date();
    return { pool, topic, surface: o.surface, now: d.getTime(), hour: d.getHours(), day: d.getDay(), room: o.room, seats: o.seats, outcome: o.outcome, game: o.game, visit: s.current.visit };
  }, []);

  const choose = useCallback((pool: Pool, topic?: Topic) => {
    const o = opts.current;
    const lines = TALK[o.lang] as Record<string, string>;
    const fitting = o.maxChars ? Object.fromEntries(Object.entries(lines).filter(([, l]) => l.replace(/[*~|]/g, '').length <= o.maxChars!)) : lines;
    return chooseBit(BITS, fitting, context(pool, topic), memory(), Math.random);
  }, [context]);

  useEffect(() => {
    if (!enabled) return;
    const st = s.current;
    let timer = 0;
    const at = (ms: number, fn: () => void) => { window.clearTimeout(timer); timer = window.setTimeout(fn, Math.max(0, ms)); };
    const more = () => st.step < pace.cap || (!!pace.silence && !st.silenced) || !!pace.rest;

    const speak = () => {
      const o = opts.current;
      if (document.hidden) return;
      if (typing()) { st.nextAt = Date.now() + 3_000; return bump(); }
      const silenceTurn = st.step >= pace.cap && !!pace.silence && !st.silenced;
      const pool: Pool = st.opening ?? (silenceTurn ? 'silence' : o.pool);
      let bit = choose(pool);
      if (!bit && st.opening) bit = choose(o.pool);
      st.opening = undefined;
      if (!bit) {
        st.step++;
        if (silenceTurn) st.silenced = true;
        st.nextAt = Date.now() + gapAfter(pace, Math.max(st.step, 1), Math.random);
        return bump();
      }
      if (o.endsAt && Date.now() + readingTime(bit.line, o.surface) > o.endsAt) { st.step = Infinity; st.silenced = true; return; }
      rememberBit(bit.id, BITS[bit.id as BitId], o.room);
      st.visit.push(bit.id);
      st.step++;
      if (silenceTurn) st.silenced = true;
      show(bit.id, bit.line, bit.act, st.step);
    };

    const plan = () => {
      if (document.hidden) return;
      const current = shownRef.current;
      if (current && !current.leaving) at(current.until - Date.now(), () => setShown(v => v && { ...v, leaving: true }));
      else if (current) at(LEAVE_MS, () => {
        setShown(null);
        const lastGap = st.step >= pace.cap && pace.silence && !st.silenced ? (pace.gaps.at(-1) ?? 20_000) * (0.8 + 0.4 * Math.random()) : gapAfter(pace, st.step, Math.random);
        st.nextAt = Date.now() + lastGap;
      });
      else if (more() && Number.isFinite(st.nextAt)) at(st.nextAt - Date.now(), speak);
    };

    const onVisibility = () => {
      if (document.hidden) {
        window.clearTimeout(timer);
        setShown(null);
      } else {
        st.nextAt = Math.max(st.nextAt, Date.now() + 1_500);
        bump();
      }
    };
    // Someone is doing something: he can wait.
    const onActivity = () => {
      if (shownRef.current) return;
      st.nextAt = Math.max(st.nextAt, Date.now() + QUIET_AFTER_ACTIVITY);
      plan();
    };
    plan();
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('pointerdown', onActivity, { passive: true });
    document.addEventListener('keydown', onActivity);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('pointerdown', onActivity);
      document.removeEventListener('keydown', onActivity);
    };
  }, [enabled, scene, shown, tick, pace, choose, show, bump]);

  /** The home: a card someone lingers on can make him think of something. */
  const say = useCallback((topic: Topic) => {
    const st = s.current;
    const now = Date.now();
    const current = shownRef.current;
    if (!enabled || document.hidden || now - st.topicAt < TOPIC_COOLDOWN || st.lastTopic === topic) return;
    if (current && !current.leaving && now - current.since < 2_500) return;
    const bit = choose(opts.current.pool, topic);
    if (!bit) return;
    st.topicAt = now;
    st.lastTopic = topic;
    st.visit.push(bit.id);
    rememberBit(bit.id, BITS[bit.id as BitId], opts.current.room);
    show(bit.id, bit.line, bit.act, st.visit.length + 100);
  }, [enabled, choose, show]);

  const base = options.base ?? null;
  return { performance: shown?.perf ?? (retired ? null : base), leaving: !!shown?.leaving, say };
}
