import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { BEAT_MS, plainLine } from '../../i18n/ramiro-mind.ts';
import { framing, RAMIRO, ramiroUrl, type RamiroAct } from '../Ramiro.tsx';
import { RamiroActor, type Beat, type Temper } from './actor.ts';
import { deform, groupTransform } from './deform.ts';
import { loadedPose, loadPose, type PoseModel } from './model.ts';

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
  /** inside a scene drawing: the box for each pose, in the scene's units */
  place?: (act: RamiroAct) => { x: number; y: number; width: number; height: number };
}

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

/** Warm every performance so a pose swap never waits for the network. */
export function preloadRamiroRig() {
  for (const act of Object.keys(RAMIRO) as RamiroAct[]) loadPose(act, ramiroUrl(act), false).catch(() => {});
}

/**
 * Ramiro, alive. The official drawing is inlined and bent point by point by
 * RamiroActor (see actor.ts). React renders only the frame around him; the
 * paths are written directly every animation frame. With reduced motion the
 * master is shown at rest and poses change without travel.
 */
export function RamiroRig({ act, temper = 'lively', look = 0, cue, talk, className, style, place }: RigProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const groupRef = useRef<SVGGElement>(null);
  const actorRef = useRef<RamiroActor | null>(null);
  const pathsRef = useRef<SVGPathElement[]>([]);
  const queued = useRef<Array<() => void>>([]);
  const [shown, setShown] = useState<RamiroAct>(act);
  const [ready, setReady] = useState(false);

  const box = place?.(shown);
  const pose = RAMIRO[shown];

  /** Put a performance's paths into the group and size the frame for it. */
  const mount = (model: PoseModel) => {
    const g = groupRef.current;
    const svg = svgRef.current;
    if (!g || !svg) return;
    g.innerHTML = model.markup;
    pathsRef.current = [...g.querySelectorAll('path')];
    svg.setAttribute('viewBox', `0 0 ${model.w} ${model.h}`);
    if (place) {
      const b = place(model.act);
      svg.setAttribute('x', String(b.x));
      svg.setAttribute('y', String(b.y));
      svg.setAttribute('width', String(b.width));
      svg.setAttribute('height', String(b.height));
    } else {
      svg.setAttribute('width', String(model.w));
      svg.setAttribute('height', String(model.h));
    }
    setShown(model.act);
    setReady(true);
  };

  // First drawing, and the loop.
  useEffect(() => {
    let alive = true;
    let raf = 0;
    const still = reducedMotion();
    loadPose(act, ramiroUrl(act)).then((model) => {
      if (!alive) return;
      mount(model);
      if (still) return;
      const actor = new RamiroActor(model);
      actor.temper = temper;
      actor.look = look;
      actor.onSwap = (next) => {
        const swapTo = (m: PoseModel) => {
          actor.rebase(m);
          mount(m);
        };
        const m = loadedPose(next);
        if (m) swapTo(m);
        else loadPose(next, ramiroUrl(next)).then((m2) => alive && swapTo(m2)).catch(() => {});
      };
      actorRef.current = actor;
      for (const run of queued.current.splice(0)) run();
      let last = performance.now();
      const tick = (now: number) => {
        const dt = (now - last) / 1000;
        last = now;
        const frame = actor.update(dt);
        deform(actor.pose, frame, pathsRef.current);
        groupRef.current?.setAttribute('transform', groupTransform(actor.pose, frame));
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }).catch(() => {});
    preloadRamiroRig();
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      actorRef.current = null;
    };
    // The rig is built once per mount; later props reach the actor below.
  }, []);

  const withActor = (run: (a: RamiroActor) => void) => {
    const a = actorRef.current;
    if (a) run(a);
    else queued.current.push(() => actorRef.current && run(actorRef.current));
  };

  // A new performance: through the actor's anticipation, or straight away when still.
  const target = useRef(act);
  useEffect(() => {
    if (target.current === act) return;
    target.current = act;
    if (reducedMotion() || !actorRef.current) {
      loadPose(act, ramiroUrl(act)).then((m) => {
        if (target.current !== act) return;
        if (actorRef.current) actorRef.current.rebase(m);
        mount(m);
      }).catch(() => {});
      return;
    }
    actorRef.current.swap(act, BIG.has(act));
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

  const common = {
    ref: svgRef,
    viewBox: `0 0 ${pose.w} ${pose.h}`,
    overflow: 'visible',
    'aria-hidden': true,
    focusable: 'false',
    className,
    style,
    // The performance on show, for tests and rehearsals, and how it is framed (a bust is anchored by the scene).
    'data-ramiro': shown,
    'data-framing': framing(shown),
    // In a box wider or taller than the drawing he stands at its bottom left, as the images did (object-position).
    preserveAspectRatio: 'xMinYMax meet',
  } as const;
  const fallback = !ready && <image href={ramiroUrl(shown)} width={pose.w} height={pose.h} />;
  if (box) {
    return (
      <svg {...common} x={box.x} y={box.y} width={box.width} height={box.height} data-layer="ramiro">
        <g ref={groupRef} />
        {fallback}
      </svg>
    );
  }
  return (
    <svg {...common} xmlns="http://www.w3.org/2000/svg" width={pose.w} height={pose.h}>
      <g ref={groupRef} />
      {fallback}
    </svg>
  );
}
