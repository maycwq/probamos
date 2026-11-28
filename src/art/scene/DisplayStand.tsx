import { contactLine, SWEET_SHAPE } from '../sweetShape.ts';
import { sweetUrl, type SweetId } from '../../shared/sweets.ts';

// A low display stand with a sweet seated on it, drawn on a horizontal surface
// in a scene. Provisional complement, flat tonal passes in the dish's own tones
// (biscuit rim, butter plate, honey well) on a short honey foot. Light from the
// upper left: the plate throws its shadow to the right on the surface, the foot
// sits on a darker contact core, and the sweet's own contact shadow is cut to
// the measured width of its base, so it reads as resting on the plate.

export interface StandFit {
  /** Centre line of the stand. */
  cx: number;
  /** Where the foot meets the surface. */
  floor: number;
  /** The box the sweet may use. */
  maxW: number;
  maxH: number;
}

export function standGeometry({ cx, floor, maxW, maxH }: StandFit, sweet?: SweetId) {
  const aspect = sweet ? SWEET_SHAPE[sweet].aspect : 1.2;
  const imgW = Math.min(maxW, maxH * aspect);
  const imgH = imgW / aspect;
  const rx = imgW * 0.56;
  const ry = rx * 0.24;
  const lift = rx * 0.56;
  const plateY = floor - lift;
  // The base rests a little in front of the plate's centre line, inside the well.
  const seat = plateY + ry * 0.32;
  return { cx, floor, imgW, imgH, rx, ry, lift, plateY, seat };
}

export function DisplayStand({ fit, sweet }: { fit: StandFit; sweet?: SweetId }) {
  const g = standGeometry(fit, sweet);
  const { cx, floor, rx, ry, lift, plateY, seat, imgW, imgH } = g;
  const footRx = rx * 0.46;
  const footRy = footRx * 0.26;
  const stemTop = rx * 0.1;
  const stemBottom = rx * 0.13;
  const imgX = cx - imgW / 2;
  return (
    <g data-layer="display stand">
      <g data-layer="display stand / shadows on the surface">
        <ellipse cx={cx + lift * 0.95} cy={floor - footRy * 0.4} rx={rx * 0.98} ry={ry * 0.78} fill="var(--scene-cream-shadow)" />
        <ellipse cx={cx + footRx * 0.12} cy={floor} rx={footRx * 1.12} ry={footRy * 0.95} fill="var(--scene-wood-3)" />
      </g>
      <g data-layer="display stand / foot">
        <ellipse cx={cx} cy={floor - footRy * 0.5} rx={footRx} ry={footRy} fill="var(--scene-wood-3)" />
        <ellipse cx={cx} cy={floor - footRy * 0.5 - 4} rx={footRx} ry={footRy} fill="var(--scene-wood-2)" />
      </g>
      <g data-layer="display stand / stem">
        <path d={`M${cx - stemBottom} ${floor - footRy * 0.6} L${cx - stemTop} ${plateY + ry * 0.4} H${cx + stemTop} L${cx + stemBottom} ${floor - footRy * 0.6} Z`} fill="var(--scene-wood-3)" />
        <path d={`M${cx - stemBottom * 0.8} ${floor - footRy * 0.7} L${cx - stemTop * 0.8} ${plateY + ry * 0.5} H${cx - stemTop * 0.1} L${cx - stemBottom * 0.2} ${floor - footRy * 0.7} Z`} fill="var(--scene-wood-2)" />
      </g>
      <g data-layer="display stand / plate">
        <ellipse cx={cx} cy={plateY + ry * 0.5} rx={rx} ry={ry} fill="var(--scene-wood-3)" />
        <ellipse cx={cx} cy={plateY} rx={rx} ry={ry} fill="var(--butter)" />
        <ellipse cx={cx + rx * 0.02} cy={plateY + ry * 0.08} rx={rx * 0.76} ry={ry * 0.62} fill="var(--scene-wood-1)" />
      </g>
      {sweet && (
        <>
          <SweetContact id={sweet} x={imgX} bottom={seat} w={imgW} h={imgH} />
          <image href={sweetUrl(sweet)} x={imgX} y={seat - imgH} width={imgW} height={imgH} preserveAspectRatio="none" />
        </>
      )}
    </g>
  );
}

/**
 * A sweet's contact shadow on the surface it rests on: a flat tonal stroke along
 * the measured base of the master, shifted away from the light. Draw it just
 * before the sweet, whose bottom edge is `bottom`.
 */
export function SweetContact({ id, x, bottom, w, h, fill = 'var(--scene-wood-3)' }: { id: SweetId; x: number; bottom: number; w: number; h: number; fill?: string }) {
  const d = contactLine(id)
    .map(([fx, fy]) => `${x + fx * w + w * 0.035},${bottom - (1 - fy) * h + h * 0.02}`)
    .join(' L');
  return <path data-layer="sweet contact" d={`M${d}`} fill="none" stroke={fill} strokeWidth={Math.max(4, h * 0.075)} strokeLinecap="round" strokeLinejoin="round" />;
}
