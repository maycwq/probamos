import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { BEAT_MS, plainLine } from '../../i18n/ramiro-mind.ts';
import type { RamiroAct } from '../Ramiro.tsx';
import { RamiroActor, type Beat, type Temper } from './actor.ts';
import { figure, FRAME } from './draw/figure.ts';
import { ACTS } from './draw/performances.ts';
import { Painter } from './paint.ts';

/** Performances that arrive with a jump instead of a dip. */
const BIG = new Set<RamiroAct>(['victory', 'reveal', 'surprise', 'approve', 'idea']);

export interface Cue {
  beat: Beat;
  /** a new key plays the beat again */
  key: string | number;
  param?: number;
  delay?: number;
}

export interface RigProps {
  act: RamiroAct;
  temper?: Temper;
  /** where his eyes drift between beats: -1 left, 1 right */
  look?: number;
  cue?: Cue | null;
  /** he speaks this line (shown by a Bubble elsewhere) starting after delay ms */
  talk?: { line: string; delay?: number } | null;
  className?: string;
  style?: CSSProperties;
  /** inside a scene drawing: his box (see frameAt), in the scene's units */
  at?: Box;
}

export interface Box { x: number; y: number; width: number; height: number }

/** His box when he stands with his feet at x on the floor line y, h tall (his box, raised hands included). */
export const frameAt = (x: number, floor: number, h: number): Box => {
  const k = h / FRAME.h;
  return { x: x - (FEET - FRAME.x) * k, y: floor - (1840 - FRAME.y) * k, width: FRAME.w * k, height: h };
};
/** The middle of his stance, in the drawing. */
const FEET = 745;

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** The phrases of a line as the bubble lands them: when each starts (s) and how long he speaks it. */
export function talkPhrases(line: string, delay: number): { at: number; seconds: number }[] {
  const phrases = line.split('|');
  const out: { at: number; seconds: number }[] = [];
  let words = 0;
  phrases.forEach((phrase, k) => {
    const text = plainLine(phrase);
    const at = (delay + words * WORD_MS + k * BEAT_MS) / 1000;
    words += text.split(/\s+/).filter(Boolean).length;
    const last = k === phrases.length - 1;
    const said = Math.min(4.6, 0.8 + text.length * 0.038);
    const next = (delay + words * WORD_MS + (k + 1) * BEAT_MS) / 1000;
    out.push({ at, seconds: last ? said : Math.max(0.6, Math.min(said, next - at - 0.12)) });
  });
  return out.filter((p) => p.seconds > 0);
}

/** The bubble's word stagger (Speech.module.css --pace). */
const WORD_MS = 45;

/**
 * Ramiro, alive. There is one Ramiro: the same drawing that makes the masters
 * (draw/figure.ts) is drawn here from the numbers RamiroActor gives it every frame.
 * React renders only the frame around him; the paths are written directly. With
 * reduced motion the performance is shown at rest and changes without travel.
 */
export function RamiroRig({ act, temper = 'lively', look = 0, cue, talk, className, style, at }: RigProps) {
  const groupRef = useRef<SVGGElement>(null);
  const actorRef = useRef<RamiroActor | null>(null);
  const painterRef = useRef<Painter | null>(null);
  const [shown, setShown] = useState<RamiroAct>(act);

  // First drawing, before the first paint, and the loop.
  useLayoutEffect(() => {
    const g = groupRef.current;
    if (!g) return;
    const painter = new Painter(g);
    painterRef.current = painter;
    painter.draw(figure(ACTS[act]).shapes);
    if (reducedMotion()) return () => painter.clear();
    const actor = new RamiroActor(act);
    actor.temper = temper;
    actor.look = look;
    actor.onSwap = setShown;
    actorRef.current = actor;
    let raf = 0;
    let last = performance.now();
    // On a slow screen he is drawn every other frame: half the rate, never a stutter.
    let cost = 0;
    let skip = false;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (cost > 7 && (skip = !skip)) return;
      const from = performance.now();
      const frame = actor.update((now - last) / 1000);
      last = now;
      const drawn = figure(frame.pose);
      actor.seen(drawn);
      painter.draw(drawn.shapes);
      const t = (v: number) => Math.round(v * 100) / 100;
      g.setAttribute('transform', `translate(${t(frame.x)} ${t(frame.y)}) rotate(${t(frame.rot)} ${FEET} 1840)`);
      cost += (performance.now() - from - cost) * 0.08;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      actorRef.current = null;
      painter.clear();
    };
    // The rig is built once per mount; later props reach the actor below.
  }, []);

  const withActor = (run: (a: RamiroActor) => void) => {
    if (actorRef.current) run(actorRef.current);
  };

  // A new performance: through the actor's anticipation, or straight away when still.
  const target = useRef(act);
  useEffect(() => {
    if (target.current === act) return;
    target.current = act;
    if (actorRef.current) return actorRef.current.swap(act, BIG.has(act));
    painterRef.current?.draw(figure(ACTS[act]).shapes);
    setShown(act);
  }, [act]);

  useEffect(() => {
    withActor((a) => {
      a.temper = temper;
      a.look = look;
    });
  }, [temper, look]);

  useEffect(() => {
    if (!cue) return;
    withActor((a) => a.play(cue.beat, cue.param ?? 0, (cue.delay ?? 0) / 1000));
  }, [cue?.key, cue?.beat]);

  // He speaks in the line's own phrasing: each | is a held breath (the bubble holds
  // the words that follow for BEAT_MS), so the body stops too and comes back with
  // the punchline, as the words land.
  useEffect(() => {
    if (!talk?.line) return;
    for (const { at, seconds } of talkPhrases(talk.line, talk.delay ?? 0)) withActor((a) => a.play('talk', seconds, at));
  }, [talk?.line]);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${FRAME.x} ${FRAME.y} ${FRAME.w} ${FRAME.h}`}
      width={FRAME.w}
      height={FRAME.h}
      {...at}
      overflow="visible"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      // The performance on show, for tests and rehearsals.
      data-ramiro={shown}
      // In a box wider or taller than the drawing he stands at its bottom left, as the images do (object-position).
      preserveAspectRatio="xMinYMax meet"
    >
      <g ref={groupRef} />
    </svg>
  );
}
