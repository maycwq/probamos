import { useEffect, useRef, useState, type CSSProperties } from 'react';

// Ramiro Migas' official performances, drawn by ./ramiro/draw and written to public/art/ramiro
// by scripts/brand/build.mjs. Named here by what he does in the experience. He is never the only carrier of
// an instruction, so the images are decorative for assistive technology.

// (w and h are written by scripts/brand/build.mjs; the height is the same in all of them, so he never changes size)
export const RAMIRO = {
  welcome: { file: 'convite-recepcao-aberta', w: 1759, h: 1900 },
  explain: { file: 'explicacao-um-detalhe', w: 1089, h: 1900 },
  focus: { file: 'explicacao-recheio-em-foco', w: 1347, h: 1900 },
  wait: { file: 'ajuda-espere-um-instante', w: 1155, h: 1900 },
  hint: { file: 'pista-observe-a-textura', w: 1266, h: 1900 },
  suspense: { file: 'reacao-julgamento-cumplice', w: 1357, h: 1900 },
  doubt: { file: 'reacao-desconfianca', w: 1014, h: 1900 },
  surprise: { file: 'reacao-surpresa-encantada', w: 1010, h: 1900 },
  idea: { file: 'descoberta-ideia-luminosa', w: 1612, h: 1900 },
  reveal: { file: 'celebracao-grande-revelacao', w: 1739, h: 1900 },
  victory: { file: 'celebracao-vitoria', w: 1297, h: 1900 },
  approve: { file: 'aprovacao-polegar', w: 1349, h: 1900 },
  encourage: { file: 'incentivo-mais-uma-tentativa', w: 1382, h: 1900 },
} as const;

export type RamiroAct = keyof typeof RAMIRO;

export const ramiroUrl = (act: RamiroAct) => `/art/ramiro/${RAMIRO[act].file}.svg`;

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
      style={{ transformOrigin: '50% 100%', ...style }}
    />
  );
}

