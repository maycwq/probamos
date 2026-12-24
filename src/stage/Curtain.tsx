import { useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import type { SessionView } from '../shared/protocol.ts';
import type { GameId } from '../shared/rules.ts';
import styles from './Curtain.module.css';

/** The acts of an evening at the shop. Technical states (pause, no connection) are not acts. */
export type Act = 'door' | 'vote' | 'ready' | 'match' | 'result' | 'end' | 'none';

/** Which act of the evening a phase belongs to: the curtain falls only between acts. */
export const ACT: Record<SessionView['phase'], Act> = {
  lobby: 'door', voting: 'vote', ready: 'ready', preparing: 'match', active: 'match', reveal: 'match',
  paused: 'none', result: 'result', closed: 'end', cancelled: 'end',
};

/** The cloth comes down only where the evening turns a page. Everything else cuts. */
const HINGES = new Set(['door>vote', 'vote>ready', 'ready>match', 'match>result', 'result>door', 'end>door']);

const FALL = 400;
const HOLD = 90;
const RISE = 640;
const STRIPES = 11;

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * The shop's awning is its curtain. At each turn of the evening the striped cloth
 * falls over the scene, stripe after stripe, the next scene takes its place behind
 * it, and the cloth is pulled back up. Only what this screen shows waits those
 * four tenths of a second: the referee's clock and the phones never do. The cloth
 * takes the chosen game's colour once there is one.
 */
export function Curtain({ act, game, onShown, children }: { act: Act; game?: GameId; /** the new scene is in place (behind the cloth) */ onShown?: () => void; children: ReactElement }) {
  const [shownAct, setShownAct] = useState(act);
  const [cloth, setCloth] = useState<{ stage: 'fall' | 'rise'; key: number; tone: string } | null>(null);
  const kept = useRef(children);
  const target = useRef(act);
  target.current = act;

  const falling = cloth?.stage === 'fall';
  // While the cloth falls the scene behind it is the one that was there, as it was.
  if (act === shownAct || !(falling || HINGES.has(`${shownAct}>${act}`))) kept.current = children;

  useEffect(() => {
    if (act === shownAct || falling) return;
    if (!HINGES.has(`${shownAct}>${act}`) || reducedMotion() || document.hidden) {
      setShownAct(act);
      return;
    }
    setCloth({ stage: 'fall', key: Date.now(), tone: act === 'door' || act === 'vote' || !game ? 'guava' : game });
  }, [act, shownAct, falling, game]);

  useEffect(() => {
    if (!cloth) return;
    const timer = window.setTimeout(() => {
      if (cloth.stage === 'fall') {
        setShownAct(target.current);
        setCloth({ ...cloth, stage: 'rise' });
      } else setCloth(null);
    }, cloth.stage === 'fall' ? FALL + HOLD : RISE);
    return () => window.clearTimeout(timer);
  }, [cloth]);

  const shown = useRef(shownAct);
  useEffect(() => {
    if (shown.current === shownAct) return;
    shown.current = shownAct;
    onShown?.();
  }, [shownAct, onShown]);

  return (
    <>
      {act === shownAct ? children : kept.current}
      {cloth && (
        <div className={styles.cloth} data-stage={cloth.stage} data-tone={cloth.tone} aria-hidden="true">
          {Array.from({ length: STRIPES }, (_, i) => <span key={i} style={{ '--i': Math.abs(i - (STRIPES - 1) / 2) } as CSSProperties} />)}
        </div>
      )}
    </>
  );
}
