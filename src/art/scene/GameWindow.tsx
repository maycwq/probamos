// A game seen through a shop window: the whole rule played in miniature, with no
// words. The sweets hide and one comes back changed; an order is pinned and the
// sweets land where it says; a card turns to another verb. The same drawing sells
// the game on the big screen's shopfront and on the phone's vote. It never shows
// real match content and never a meaning (the verbs only trade places).
// Decorative: the name and the rule are always written next to it.

import type { GameId } from '../../shared/rules.ts';
import { sweetUrl, SWEETS, type SweetId } from '../../shared/sweets.ts';
import { ClocheArt } from './Cloche.tsx';
import styles from './GameWindow.module.css';
import { PedestalArt } from './Pedestal.tsx';
import { CardPile, Contact, TilePattern, UtensilPot } from './room.tsx';
import { Jar } from './parts.tsx';

const W = 480;
const H = 360;

/** A master sweet standing on y, centred on cx, w wide. */
function Seated({ id, cx, y, w, className }: { id: SweetId; cx: number; y: number; w: number; className?: string }) {
  const h = (w * SWEETS[id].height) / SWEETS[id].width;
  return <image className={className} href={sweetUrl(id)} x={cx - w / 2} y={y - h} width={w} height={h} />;
}

/** Three sweets, three covers, one swap. */
function EyesWindow() {
  const stands: [SweetId, number][] = [['maicena', 88], ['chocolate', 240], ['king-kong', 392]];
  return (
    <>
      <rect x={-200} width={W + 400} height={H} fill="var(--lilac)" />
      <g data-layer="wall / panels" fill="var(--scene-lilac-light)">
        {[-130, 22, 174, 326, 478].map((x) => <path key={x} d={`M${x} 236 V98 a66 66 0 0 1 132 0 V236 Z`} />)}
      </g>
      <rect data-layer="shelf / top" x={-200} y={286} width={W + 400} height={18} fill="var(--scene-wood-1)" />
      <rect x={-200} y={304} width={W + 400} height={10} fill="var(--scene-wood-3)" />
      <rect data-layer="shelf / front" x={-200} y={314} width={W + 400} height={60} fill="var(--scene-plum-2)" />
      {stands.map(([id, cx], i) => (
        <g key={id}>
          <Contact cx={cx + 12} cy={290} rx={62} ry={6} fill="var(--scene-wood-3)" />
          <svg x={cx - 70} y={242} width={140} height={50} viewBox="0 0 200 72"><PedestalArt /></svg>
          {i === 1 ? (
            <>
              <Seated id="chocolate" cx={cx} y={256} w={116} className={styles.before} />
              <Seated id="frutas-del-bosque" cx={cx} y={256} w={116} className={styles.after} />
            </>
          ) : <Seated id={id} cx={cx} y={256} w={116} />}
          <g className={styles.cover}>
            <svg x={cx - 72} y={134} width={144} height={130} viewBox="0 0 200 180"><ClocheArt label="" /></svg>
          </g>
        </g>
      ))}
    </>
  );
}

/** The order on the wall, and the tray filling to match it. */
function BancadaWindow({ id }: { id: string }) {
  const plan: [SweetId, number, number][] = [['hojarasca', 172, 262], ['churin', 268, 282], ['principe', 364, 260]];
  return (
    <>
      <defs><TilePattern id={id} tile="var(--moss)" grout="var(--scene-moss-shade)" light="var(--scene-moss-light)" /></defs>
      <rect x={-200} width={W + 400} height={H} fill={`url(#${id})`} />
      <rect data-layer="counter / top" x={-200} y={222} width={W + 400} height={92} fill="var(--butter)" />
      <rect x={-200} y={222} width={W + 400} height={7} fill="var(--scene-butter-light)" />
      <rect data-layer="counter / edge" x={-200} y={314} width={W + 400} height={12} fill="var(--scene-butter-deep)" />
      <rect x={-200} y={326} width={W + 400} height={50} fill="var(--scene-terracotta-1)" />
      <Contact cx={58} cy={246} rx={38} ry={6} fill="var(--scene-butter-shade)" />
      <Jar x={50} bottom={246} width={60} height={78} />
      <g data-layer="order" transform="translate(0 22) rotate(-2 268 100)">
        <rect x={150} y={26} width={248} height={128} rx={8} fill="var(--scene-moss-shade)" transform="translate(9 8)" />
        <rect x={150} y={26} width={248} height={128} rx={8} fill="var(--cream)" />
        <rect x={166} y={40} width={92} height={9} rx={4.5} fill="var(--scene-cream-3)" />
        <rect x={360} y={40} width={22} height={9} rx={4.5} fill="var(--guava)" />
        {plan.map(([sweet], i) => <Seated key={sweet} id={sweet} cx={196 + i * 78} y={136} w={66} />)}
        <circle cx={274} cy={24} r={9} fill="var(--tomato)" />
      </g>
      <g data-layer="tray">
        <ellipse cx={278} cy={284} rx={176} ry={26} fill="var(--scene-butter-shade)" />
        <ellipse cx={268} cy={276} rx={176} ry={28} fill="var(--scene-wood-3)" />
        <ellipse cx={268} cy={270} rx={176} ry={28} fill="var(--cream)" />
        <ellipse cx={268} cy={272} rx={150} ry={19} fill="var(--scene-cream-2)" />
      </g>
      {plan.map(([sweet, cx, y], i) => (
        <g key={sweet} className={styles.drop} style={{ animationDelay: `${i * 0.55}s` }}>
          <Seated id={sweet} cx={cx} y={y} w={104} />
        </g>
      ))}
    </>
  );
}

/** One verb, turning into another. */
function CardsWindow() {
  const face = (verb: string, className: string) => (
    <g className={className}>
      <rect x={157} y={67} width={176} height={196} rx={20} fill="var(--biscuit)" />
      <rect x={157} y={60} width={176} height={196} rx={20} fill="var(--cream)" />
      <text x={245} y={164} textAnchor="middle" fill="var(--ink)" style={{ font: '900 39px var(--font)', letterSpacing: '-.02em' }}>{verb}</text>
      <rect x={225} y={184} width={40} height={6} rx={3} fill="var(--guava)" />
    </g>
  );
  return (
    <>
      <rect x={-200} width={W + 400} height={H} fill="var(--butter)" />
      <g data-layer="wall / stripes" fill="var(--scene-butter-light)">
        {Array.from({ length: 11 }, (_, i) => <rect key={i} x={-190 + i * 80} width={40} height={280} />)}
      </g>
      <rect data-layer="table / top" x={-200} y={272} width={W + 400} height={20} fill="var(--scene-wood-1)" />
      <rect x={-200} y={292} width={W + 400} height={10} fill="var(--scene-wood-3)" />
      <rect x={-200} y={302} width={W + 400} height={70} fill="var(--guava)" />
      <Contact cx={92} cy={278} rx={52} ry={6} fill="var(--scene-wood-3)" />
      <UtensilPot x={84} bottom={280} scale={0.92} />
      <g transform="rotate(-9 200 200)">
        <rect x={132} y={79} width={176} height={196} rx={20} fill="var(--rose)" />
        <rect x={132} y={72} width={176} height={196} rx={20} fill="var(--guava)" />
      </g>
      <Contact cx={256} cy={276} rx={92} ry={7} fill="var(--scene-wood-3)" />
      <g transform="translate(0 14)">
        {face('amasar', styles.verbA!)}
        {face('hornear', styles.verbB!)}
      </g>
      <CardPile cx={404} bottom={284} width={118} />
    </>
  );
}

export function GameWindow({ game, live = true, wide, className }: { game: GameId; live?: boolean; /** a banner: the same scene with more of its room at the sides */ wide?: boolean; className?: string }) {
  return (
    <svg className={`${styles.window} ${className ?? ''}`} data-live={live || undefined} viewBox={wide ? '-150 46 780 284' : `0 0 ${W} ${H}`} preserveAspectRatio={wide ? 'xMidYMid slice' : 'xMidYMax slice'} aria-hidden="true" focusable="false">
      {game === 'eyes' && <EyesWindow />}
      {game === 'bancada' && <BancadaWindow id={live ? 'gw-tile' : 'gw-tile-still'} />}
      {game === 'cards' && <CardsWindow />}
    </svg>
  );
}

