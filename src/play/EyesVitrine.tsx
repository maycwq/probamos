import { useId, useRef, type CSSProperties, type ReactNode } from 'react';
import { Marker } from '../art/Marker.tsx';
import { ClocheArt } from '../art/scene/Cloche.tsx';
import { Awning } from '../art/scene/parts.tsx';
import { PedestalArt } from '../art/scene/Pedestal.tsx';
import { Contact } from '../art/scene/room.tsx';
import { useT } from '../i18n/lang.tsx';
import { useFit } from '../ui/useFit.ts';
import type { EyesVariant } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import { SWEETS, sweetUrl, type SweetId } from '../shared/sweets.ts';
import scene from '../stage/EyesBoard.module.css';
import styles from './EyesVitrine.module.css';

// The phone's own vitrine: the stage's plum case turned upright, three niches
// stacked so each sweet is as large as a phone's width allows. One drawing in its
// own coordinates (320 × 800), the same parts and the same light as the stage:
// identical niches, stands and covers, covers that always move together, and the
// same shared clock deciding when they drop, when the swap lands and when they lift.

export const VITRINE_W = 320;
export const VITRINE_H = 800;
const CX = VITRINE_W / 2;
const CASE_L = 18;
const CASE_R = VITRINE_W - CASE_L;
const CORNICE = 44;
const PITCH = 236;
const FIRST = 74;
const FLOOR = 782;
const PLINTH = 770;
const NICHE = { l: 36, w: 248, r: 56, floor: 188, shelf: 212 };
// Stand, sweet and cover share one seat line, as on the stage.
const STAND = { w: 200, sy: 0.62, bottom: 206 };
const STAND_H = 72 * STAND.sy;
const SEAT = STAND.bottom - STAND_H + 17 * STAND.sy;
const SWEET = { w: 192, h: 121 };
const SWEET_Y = SEAT + 8 - SWEET.h;
const COVER_SCALE = 1.12;
const COVER_W = 200 * COVER_SCALE;
const COVER_Y = SEAT + 12 - 174 * COVER_SCALE;

/** Top of niche i, in drawing units. */
export const nicheTop = (i: number) => FIRST + i * PITCH;
/** The tap area of niche i, as fractions of the drawing (for the buttons laid over it). */
export const nicheBox = (i: number) => ({
  top: (nicheTop(i) - 14) / VITRINE_H,
  height: (NICHE.shelf + 26) / VITRINE_H,
  left: CASE_L / VITRINE_W,
  width: (CASE_R - CASE_L) / VITRINE_W,
});

const arch = (l: number, t: number, w: number, b: number, r: number) =>
  `M${l} ${b} V${t + r} Q${l} ${t} ${l + r} ${t} H${l + w - r} Q${l + w} ${t} ${l + w} ${t + r} V${b} Z`;

function SweetImage({ id, variant, dim }: { id: SweetId; variant: EyesVariant | null; dim?: boolean }) {
  const href = variant?.kind === 'asset' ? variant.ref : sweetUrl(id);
  return (
    <image
      href={href}
      x={CX - SWEET.w / 2}
      y={SWEET_Y}
      width={SWEET.w}
      height={SWEET.h}
      preserveAspectRatio="xMidYMax meet"
      opacity={dim ? 0.7 : 1}
      transform={variant?.kind === 'mirror' ? `translate(${2 * CX} 0) scale(-1 1)` : undefined}
      className={scene.sweetImage}
    />
  );
}

export interface VitrineProps {
  sweets: readonly [SweetId, SweetId, SweetId];
  covered: boolean;
  /** The sweet that changed, once the swap has landed. */
  change?: { position: 0 | 1 | 2; variant: EyesVariant } | null;
  /** At the reveal: the right position and who chose what. */
  reveal?: { correct: 0 | 1 | 2; answers: Partial<Record<SeatIndex, 0 | 1 | 2 | null>> };
  /** The position this phone holds (chosen or sent). */
  held?: 0 | 1 | 2 | null;
  label: string;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Size the vitrine to the height the page leaves free (off where a layout sizes it). */
  fit?: boolean;
}


export function EyesVitrine({ sweets, covered, change, reveal, held, label, children, className, style, fit = true }: VitrineProps) {
  const t = useT();
  const roomRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  useFit(roomRef, frameRef, fit);
  const e = t.stage.eyes;
  const uid = useId().replace(/[^A-Za-z0-9_-]/g, '');
  return (
    <div ref={roomRef} className={`${styles.room} ${className ?? ''}`} style={style}>
      <div ref={frameRef} className={styles.frame}>
        <svg className={styles.svg} viewBox={`0 0 ${VITRINE_W} ${VITRINE_H}`} role="img" aria-label={label}>
          <g data-layer="room">
            <rect x={-400} y={-200} width={1120} height={FLOOR + 200} fill="var(--lilac)" />
            <rect data-layer="room / wainscot" x={-400} y={430} width={1120} height={FLOOR - 430} fill="var(--scene-lilac-shade)" />
            <rect x={-400} y={424} width={1120} height={9} rx={4} fill="var(--scene-lilac-light)" />
            <rect x={-400} y={433} width={1120} height={6} fill="var(--scene-lilac-deep)" />
            <rect data-layer="room / baseboard" x={-400} y={FLOOR - 14} width={1120} height={14} fill="var(--scene-plum-1)" />
            <rect data-layer="room / floor" x={-400} y={FLOOR} width={1120} height={200} fill="var(--scene-wood-3)" />
            <rect x={-400} y={FLOOR} width={1120} height={5} fill="var(--scene-wood-2)" />
          </g>

          <g data-layer="vitrine / shadow">
            <rect x={CASE_R} y={CORNICE + 18} width={20} height={430 - CORNICE - 18} fill="var(--scene-lilac-shade)" />
            <rect x={CASE_R} y={439} width={20} height={FLOOR - 439} fill="var(--scene-lilac-deep)" />
            <rect x={CASE_L + 10} y={FLOOR - 2} width={CASE_R - CASE_L + 24} height={10} rx={5} fill="var(--scene-floor-shadow)" />
          </g>
          <g data-layer="vitrine / body">
            <rect x={CASE_L} y={CORNICE} width={CASE_R - CASE_L} height={PLINTH - CORNICE} fill="var(--scene-plum-2)" />
            <rect x={CASE_L} y={CORNICE} width={8} height={PLINTH - CORNICE} fill="var(--scene-plum-1)" />
            <rect x={CASE_R - 8} y={CORNICE} width={8} height={PLINTH - CORNICE} fill="var(--scene-plum-3)" />
            <rect data-layer="vitrine / plinth" x={CASE_L + 12} y={PLINTH} width={CASE_R - CASE_L - 24} height={FLOOR - PLINTH} fill="var(--scene-plum-3)" />
          </g>
          <Awning x={CASE_L - 14} y={12} width={CASE_R - CASE_L + 28} height={30} stripes={7} shadow="var(--scene-plum-3)" />
          <g data-layer="vitrine / cornice">
            <rect x={CASE_L - 10} y={CORNICE - 4} width={CASE_R - CASE_L + 20} height={8} rx={4} fill="var(--scene-plum-1)" />
            <rect x={CASE_L - 10} y={CORNICE + 4} width={CASE_R - CASE_L + 20} height={10} fill="var(--scene-plum-2)" />
          </g>
          <Awning x={CASE_L - 14} y={2} width={CASE_R - CASE_L + 28} height={30} stripes={7} />

          {sweets.map((sweet, i) => {
            const position = i as 0 | 1 | 2;
            const top = nicheTop(i);
            const l = NICHE.l;
            const w = NICHE.w;
            const opening = arch(l, top, w, top + NICHE.shelf, NICHE.r);
            const lit = !!reveal && reveal.correct === position;
            const isChanged = !!change && change.position === position;
            const pickers = reveal ? Object.entries(reveal.answers).filter(([, a]) => a === position).map(([seat]) => Number(seat) as SeatIndex) : [];
            const clip = `vitrine-${uid}-${i}`;
            const isHeld = held === position;
            return (
              <g key={i} data-layer={`niche ${i + 1}`}>
                <path d={arch(l - 6, top - 6, w + 16, top + NICHE.shelf, NICHE.r + 6)} transform="translate(3 3)" fill="var(--scene-plum-3)" />
                <path d={arch(l - 8, top - 8, w + 14, top + NICHE.shelf, NICHE.r + 8)} fill="var(--scene-plum-1)" />
                <clipPath id={clip}><path d={opening} /></clipPath>
                <g clipPath={`url(#${clip})`}>
                  <rect x={l} y={top} width={w} height={NICHE.shelf} fill="var(--scene-cream-shadow)" />
                  <path d={opening} transform="translate(12 13)" fill={lit ? 'var(--butter)' : 'var(--scene-cream-2)'} className={scene.nicheFill} />
                  <ellipse cx={CX + 6} cy={top + SEAT - 70} rx={108} ry={78} fill={lit ? 'var(--scene-butter-light)' : 'var(--scene-cream-1)'} className={scene.nicheFill} />
                  <rect x={l} y={top + NICHE.floor} width={w} height={NICHE.shelf - NICHE.floor} fill={lit ? 'var(--scene-butter-shade)' : 'var(--scene-cream-3)'} className={scene.nicheFill} />
                  <rect x={l} y={top + NICHE.floor} width={w} height={4} fill={lit ? 'var(--scene-butter-deep)' : 'var(--scene-cream-shadow)'} className={scene.nicheFill} />
                </g>
                <g data-layer="niche / lamp">
                  <rect x={CX - 18} y={top + 8} width={36} height={9} rx={4.5} fill="var(--scene-plum-3)" />
                  <ellipse cx={CX} cy={top + 18} rx={11} ry={4} fill="var(--scene-gold-1)" />
                </g>

                <g transform={`translate(0 ${top})`}>
                  <Contact cx={CX + 7} cy={STAND.bottom - 2} rx={STAND.w * 0.36} ry={7} fill={lit ? 'var(--scene-butter-deep)' : 'var(--scene-cream-shadow)'} />
                  <g transform={`translate(${CX - STAND.w / 2} ${STAND.bottom - STAND_H}) scale(1 ${STAND.sy})`}>
                    <PedestalArt />
                  </g>
                  <SweetImage id={sweet} variant={isChanged ? change!.variant : null} dim={!!reveal && !lit} />
                  <g data-layer="niche / glass" fill="var(--cream)">
                    <path d={`M${CX + 92} ${SWEET_Y - 2} L${CX + 116} ${SWEET_Y - 26} L${CX + 116} ${SWEET_Y - 15} L${CX + 103} ${SWEET_Y - 2} Z`} />
                  </g>
                  <g className={scene.cover} data-down={covered ? '' : undefined}>
                    <g transform={`translate(${CX - COVER_W / 2} ${COVER_Y}) scale(${COVER_SCALE})`}>
                      <ClocheArt label={String(i + 1)} />
                    </g>
                  </g>
                </g>

                {isHeld && <path data-layer="niche / held" d={arch(l - 3, top - 3, w + 6, top + NICHE.shelf + 3, NICHE.r + 3)} fill="none" stroke="var(--ink)" strokeWidth={7} className={styles.held} />}

                <g data-layer="shelf">
                  <rect x={CASE_L - 6} y={top + NICHE.shelf} width={CASE_R - CASE_L + 12} height={8} rx={3} fill="var(--scene-wood-1)" />
                  <rect x={CASE_L - 6} y={top + NICHE.shelf + 7} width={CASE_R - CASE_L + 12} height={9} rx={3} fill="var(--scene-wood-2)" />
                </g>

                {/* The number hangs from the shelf like a price tag; it turns ink while held, butter when it changed. */}
                <g data-layer="tag">
                  <rect x={CASE_L + 9} y={top + NICHE.shelf - 6} width={50} height={38} rx={9} fill="var(--scene-plum-3)" />
                  <rect x={CASE_L + 6} y={top + NICHE.shelf - 9} width={50} height={38} rx={9} fill={lit ? 'var(--butter)' : isHeld ? 'var(--ink)' : 'var(--cream)'} className={scene.nicheFill} />
                  <text x={CASE_L + 31} y={top + NICHE.shelf + 21} textAnchor="middle" className={styles.tagNumber} fill={isHeld && !lit ? 'var(--cream)' : 'var(--ink)'}>{i + 1}</text>
                </g>

                {pickers.map((seat, k) => (
                  <g key={seat} className={scene.picker} style={{ '--k': k } as CSSProperties}>
                    <Marker seat={seat} size={40} x={CASE_R - 46 - k * 42} y={top + NICHE.shelf - 14} title={e.chose(i + 1)} />
                  </g>
                ))}
              </g>
            );
          })}
        </svg>
        {children}
      </div>
      <ul className="visually-hidden">
        {sweets.map((sweet, i) => <li key={i}>{e.position(i + 1, SWEETS[sweet].name)}</li>)}
      </ul>
      {covered && <p className="visually-hidden" role="status">{e.covered}</p>}
    </div>
  );
}
