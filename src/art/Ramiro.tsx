import { useEffect, useRef, useState, type CSSProperties } from 'react';

// Ramiro Migas' official performances (Figma 03 · brand assets, node 415:2425),
// named here by what he does in the experience. He is never the only carrier of
// an instruction, so the images are decorative for assistive technology.

export const RAMIRO = {
  welcome: { file: 'convite-recepcao-aberta', figma: '402:2425', w: 1107, h: 1341 },
  explain: { file: 'explicacao-um-detalhe', figma: '403:2429', w: 878, h: 1324 },
  focus: { file: 'explicacao-recheio-em-foco', figma: '403:2439', w: 1025, h: 1260 },
  wait: { file: 'ajuda-espere-um-instante', figma: '403:2431', w: 961, h: 1370 },
  hint: { file: 'pista-observe-a-textura', figma: '403:2442', w: 989, h: 1294 },
  // The only bust: the drawing ends in a straight cut at the waist (a close-up leaning
  // into the camera). See framing below.
  suspense: { file: 'reacao-julgamento-cumplice', figma: '403:2428', w: 1198, h: 1296, bust: true, standIn: 'doubt' },
  doubt: { file: 'reacao-desconfianca', figma: '403:2427', w: 731, h: 1390 },
  surprise: { file: 'reacao-surpresa-encantada', figma: '403:2435', w: 807, h: 1338 },
  idea: { file: 'descoberta-ideia-luminosa', figma: '403:2441', w: 1023, h: 1341 },
  reveal: { file: 'celebracao-grande-revelacao', figma: '403:2443', w: 1115, h: 1407 },
  victory: { file: 'celebracao-vitoria', figma: '403:2440', w: 918, h: 1381 },
  approve: { file: 'aprovacao-polegar', figma: '403:2434', w: 969, h: 1412 },
  encourage: { file: 'incentivo-mais-uma-tentativa', figma: '403:2444', w: 1011, h: 1387 },
} as const;

export type RamiroAct = keyof typeof RAMIRO;

export const ramiroUrl = (act: RamiroAct) => `/art/ramiro/${RAMIRO[act].file}.svg`;

/**
 * How a performance is framed: 'full' stands on its feet, 'bust' ends in a cut.
 * His cut never shows: a scene anchors a bust so the cut falls below its frame
 * edge or behind something in front of him ([data-framing='bust'] in its CSS),
 * and where nothing can hide it he plays the bust's full-figure stand-in.
 */
export function framing(act: RamiroAct): 'full' | 'bust' {
  return 'bust' in RAMIRO[act] ? 'bust' : 'full';
}

/** The full-figure performance to play where a bust's cut would show. */
export function standing(act: RamiroAct): RamiroAct {
  const pose = RAMIRO[act];
  return 'standIn' in pose ? pose.standIn : act;
}

/**
 * The light Ramiro, for the phone and the home (the stage uses the rig in
 * ./ramiro/). He moves only as a whole drawing (docs/motion.md): a pose
 * change dips (anticipation), swaps pose at the lowest point, rises past rest and
 * settles; at rest he shifts his weight around his feet on his own period. Both
 * are added on top of whatever entrance the screen gives him (Web Animations,
 * composite "add"), and both disappear with reduced motion.
 */
export function useRamiroMotion<T extends Element>(act: RamiroAct, alive = true) {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(act);
  useEffect(() => {
    if (act === shown) return;
    const el = ref.current as (Element & { animate?: Element['animate'] }) | null;
    if (!el?.animate || reducedMotion()) {
      setShown(act);
      return;
    }
    const big = BIG.has(act);
    const low = `translateY(${big ? 3.5 : 2}%) rotate(-1.2deg)`;
    const dip = el.animate([{ transform: 'none' }, { transform: low }], { duration: 170, easing: 'cubic-bezier(.55,0,.8,.2)', composite: 'add', fill: 'forwards' });
    const timer = window.setTimeout(() => {
      setShown(act);
      dip.cancel();
      el.animate(
        [
          { transform: low },
          { transform: `translateY(${big ? -5 : -2.5}%) rotate(0.9deg)`, offset: 0.3 },
          { transform: 'translateY(0.6%) rotate(-0.3deg)', offset: 0.66 },
          { transform: 'none' },
        ],
        { duration: big ? 620 : 520, easing: 'cubic-bezier(.2,.7,.2,1)', composite: 'add' },
      );
    }, 170);
    return () => window.clearTimeout(timer);
  }, [act, shown]);
  useEffect(() => {
    const el = ref.current as (Element & { animate?: Element['animate'] }) | null;
    if (!alive || !el?.animate || reducedMotion()) return;
    // Periods that never line up read as alive, not as a loop (as on Allo's own site).
    const period = 3100 + (shown.length * 137) % 1100;
    const idle = el.animate(
      [{ transform: 'rotate(-0.55deg)' }, { transform: 'rotate(0.55deg) translateY(-0.35%)' }, { transform: 'rotate(-0.55deg)' }],
      { duration: period, iterations: Infinity, easing: 'ease-in-out', composite: 'add', delay: 700 },
    );
    return () => idle.cancel();
  }, [alive, shown]);
  return { ref, shown };
}

const BIG = new Set<RamiroAct>(['victory', 'reveal', 'surprise', 'approve', 'idea']);

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function Ramiro({ act, className, style, alive = true }: { act: RamiroAct; className?: string; style?: CSSProperties; alive?: boolean }) {
  const { ref, shown } = useRamiroMotion<HTMLImageElement>(act, alive);
  const pose = RAMIRO[shown];
  return (
    <img
      ref={ref}
      src={ramiroUrl(shown)}
      width={pose.w}
      height={pose.h}
      alt=""
      draggable={false}
      className={className}
      data-framing={framing(shown)}
      style={{ transformOrigin: '50% 100%', ...style }}
    />
  );
}

