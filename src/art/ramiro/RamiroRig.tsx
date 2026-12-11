import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { RAMIRO, ramiroUrl, type RamiroAct } from '../Ramiro.tsx';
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

/** Warm every performance so a pose swap never waits for the network. */
export function preloadRamiroRig() {
  for (const act of Object.keys(RAMIRO) as RamiroAct[]) loadPose(act, ramiroUrl(act)).catch(() => {});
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act]);

  useEffect(() => {
    withActor((a) => {
      a.temper = temper;
      a.look = look;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [temper, look]);

  useEffect(() => {
    if (!cue) return;
    withActor((a) => a.play(cue.beat, cue.param ?? 0, (cue.delay ?? 0) / 1000));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cue?.key, cue?.beat]);

  useEffect(() => {
    if (!talk?.line) return;
    const seconds = Math.min(4.6, 1 + talk.line.length * 0.038);
    withActor((a) => a.play('talk', seconds, (talk.delay ?? 0) / 1000));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [talk?.line]);

  const common = {
    ref: svgRef,
    viewBox: `0 0 ${pose.w} ${pose.h}`,
    overflow: 'visible',
    'aria-hidden': true,
    focusable: 'false',
    className,
    style,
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
