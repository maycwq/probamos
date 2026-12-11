import type { CSSProperties } from 'react';
import { useLang, useT } from '../i18n/lang.tsx';
import { ramiroScene } from '../i18n/ramiro.ts';
import { Marker } from '../art/Marker.tsx';
import { RAMIRO, standing, type RamiroAct } from '../art/Ramiro.tsx';
import { RamiroRig } from '../art/ramiro/RamiroRig.tsx';
import type { Temper } from '../art/ramiro/actor.ts';
import { Bubble } from '../ui/Speech.tsx';
import { ClocheArt } from '../art/scene/Cloche.tsx';
import { Awning, Plant } from '../art/scene/parts.tsx';
import { PedestalArt } from '../art/scene/Pedestal.tsx';
import { ArchedWindow, Contact } from '../art/scene/room.tsx';
import type { EyesPublic, EyesVariant, SessionView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import { SWEETS, sweetUrl, type SweetId } from '../shared/sweets.ts';
import styles from './EyesBoard.module.css';

// The whole display is one drawing in its own coordinates (1600 × 630): a
// pastry shop wall with a plum vitrine standing on the floor. Light comes from
// the upper left; every shadow is a flat shape one tone darker than the surface
// it falls on. The three niches, stands, seats and covers are identical, so the
// scene never hints at a position; only the covers move, together. The vitrine
// stands left of center: the right of the room is Ramiro's, at full height beside it.

const W = 1600;
const H = 630;
const CENTERS = [270, 670, 1070] as const;
const NICHE_W = 370;
const FLOOR = 604;
const WAINSCOT = 330;
// Vitrine, top to bottom.
const AWNING_Y = 14;
const CORNICE = 64;
const OPENING_TOP = 94;
const OPENING_R = 82;
const NICHE_FLOOR = 424;
const SHELF_TOP = 452;
const CABINET_TOP = 494;
const PLINTH = 588;
// Stand, sweet and cover share one seat line.
const STAND_W = 290;
const STAND_SCALE = STAND_W / 200;
const STAND_H = 72 * STAND_SCALE;
const STAND_BOTTOM = 446;
const SEAT = STAND_BOTTOM - STAND_H + 17 * STAND_SCALE;
const SWEET_W = 300;
const SWEET_H = 190;
const SWEET_Y = SEAT + 8 - SWEET_H;
// The cover's steep sides hold the whole sweet box; checked pixel by pixel on all twelve masters.
const COVER_W = 350;
const COVER_SCALE = COVER_W / 200;
const COVER_Y = SEAT + 12 - 174 * COVER_SCALE;

const CASE_L = CENTERS[0] - NICHE_W / 2 - 20;
const CASE_R = CENTERS[2] + NICHE_W / 2 + 20;

const arch = (l: number, t: number, w: number, b: number, r: number) =>
  `M${l} ${b} V${t + r} Q${l} ${t} ${l + r} ${t} H${l + w - r} Q${l + w} ${t} ${l + w} ${t + r} V${b} Z`;

function SweetImage({ id, variant, cx, dim }: { id: SweetId; variant: EyesVariant | null; cx: number; dim?: boolean }) {
  const href = variant?.kind === 'asset' ? variant.ref : sweetUrl(id);
  return (
    <image
      href={href}
      x={cx - SWEET_W / 2}
      y={SWEET_Y}
      width={SWEET_W}
      height={SWEET_H}
      preserveAspectRatio="xMidYMax meet"
      opacity={dim ? 0.7 : 1}
      // Flip around this stand so the sweet stays in place.
      transform={variant?.kind === 'mirror' ? `translate(${2 * cx} 0) scale(-1 1)` : undefined}
      className={styles.sweetImage}
    />
  );
}

/** One display niche: molded frame, recessed back wall lit from its own little lamp, floor, glass. */
function Niche({ index, cx, lit }: { index: number; cx: number; lit?: boolean }) {
  const l = cx - NICHE_W / 2 + 8;
  const w = NICHE_W - 16;
  const opening = arch(l, OPENING_TOP, w, SHELF_TOP, OPENING_R);
  const clip = `niche-${index}`;
  return (
    <g data-layer={`vitrine / niche ${index + 1}`}>
      <g data-layer="niche / molding">
        <path d={arch(l - 8, OPENING_TOP - 8, w + 22, SHELF_TOP, OPENING_R + 8)} transform="translate(4 4)" fill="var(--scene-plum-3)" />
        <path d={arch(l - 10, OPENING_TOP - 10, w + 18, SHELF_TOP, OPENING_R + 10)} fill="var(--scene-plum-1)" />
      </g>
      <clipPath id={clip}>
        <path d={opening} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect data-layer="niche / shade" x={l} y={OPENING_TOP} width={w} height={SHELF_TOP - OPENING_TOP} fill="var(--scene-cream-shadow)" />
        <path data-layer="niche / back wall" d={opening} transform="translate(16 18)" fill={lit ? 'var(--butter)' : 'var(--scene-cream-2)'} className={styles.nicheFill} />
        <ellipse data-layer="niche / light" cx={cx + 8} cy={SEAT - 104} rx={156} ry={112} fill={lit ? 'var(--scene-butter-light)' : 'var(--scene-cream-1)'} className={styles.nicheFill} />
        <rect data-layer="niche / floor" x={l} y={NICHE_FLOOR} width={w} height={SHELF_TOP - NICHE_FLOOR} fill={lit ? 'var(--scene-butter-shade)' : 'var(--scene-cream-3)'} className={styles.nicheFill} />
        <rect x={l} y={NICHE_FLOOR} width={w} height={5} fill={lit ? 'var(--scene-butter-deep)' : 'var(--scene-cream-shadow)'} className={styles.nicheFill} />
      </g>
      <g data-layer="niche / lamp">
        <rect x={cx - 26} y={OPENING_TOP + 12} width={52} height={12} rx={6} fill="var(--scene-plum-3)" />
        <ellipse cx={cx} cy={OPENING_TOP + 26} rx={16} ry={6} fill="var(--scene-gold-1)" />
      </g>
    </g>
  );
}

/** Glass highlights at the niche's upper right, clear of the sweet's box. */
function Glass({ cx }: { cx: number }) {
  return (
    <g data-layer="niche / glass" fill="var(--cream)">
      <path d={`M${cx + 124} ${SWEET_Y - 4} L${cx + 160} ${SWEET_Y - 40} L${cx + 160} ${SWEET_Y - 24} L${cx + 140} ${SWEET_Y - 4} Z`} />
      <path d={`M${cx + 150} ${SWEET_Y - 4} L${cx + 166} ${SWEET_Y - 20} L${cx + 166} ${SWEET_Y - 12} L${cx + 158} ${SWEET_Y - 4} Z`} />
    </g>
  );
}

function Room() {
  return (
    <>
      <g data-layer="room / wall">
        <rect x="-100%" y={-400} width="300%" height={H + 400} fill="var(--lilac)" />
        <rect data-layer="room / wainscot" x="-100%" y={WAINSCOT} width="300%" height={FLOOR - WAINSCOT} fill="var(--scene-lilac-shade)" />
        <defs>
          <pattern id="eyes-panels" width={40} height={FLOOR - WAINSCOT - 30} y={WAINSCOT + 14} patternUnits="userSpaceOnUse">
            <rect width={4} height={FLOOR - WAINSCOT - 30} fill="var(--scene-lilac-deep)" />
          </pattern>
        </defs>
        <rect x="-100%" y={WAINSCOT + 14} width="300%" height={FLOOR - WAINSCOT - 30} fill="url(#eyes-panels)" />
        <rect data-layer="room / rail" x="-100%" y={WAINSCOT - 6} width="300%" height={10} rx={4} fill="var(--scene-lilac-light)" />
        <rect x="-100%" y={WAINSCOT + 4} width="300%" height={8} fill="var(--scene-lilac-deep)" />
        <rect data-layer="room / baseboard" x="-100%" y={FLOOR - 18} width="300%" height={18} fill="var(--scene-plum-1)" />
      </g>
      <g data-layer="room / floor">
        <rect x="-100%" y={FLOOR} width="300%" height={H} fill="var(--scene-wood-3)" />
        <rect x="-100%" y={FLOOR} width="300%" height={6} fill="var(--scene-wood-2)" />
      </g>
      <g data-layer="room / windows" aria-hidden="true">
        <ArchedWindow x={W - 166} y={104} width={136} height={186} wallShade="var(--scene-lilac-shade)" />
      </g>
    </>
  );
}

/** Behind Ramiro, by the window: a plant he keeps between him and the street. */
function SideFurniture() {
  return (
    <g data-layer="side furniture" aria-hidden="true">
      <g data-layer="floor plant">
        <ellipse cx={W - 78} cy={FLOOR + 6} rx={64} ry={9} fill="var(--scene-floor-shadow)" />
        <Plant x={W - 90} bottom={FLOOR + 2} scale={1.9} />
      </g>
    </g>
  );
}

// Ramiro stands on the floor right of the vitrine, nearly as tall as the case. A wide
// pose grows toward the vitrine, never past the right edge of the picture.
const RAMIRO_AT = { x: 1436, floor: 618, h: 456, edge: W - 8 };
const placeHost = (a: RamiroAct) => {
  const w = (RAMIRO[a].w / RAMIRO[a].h) * RAMIRO_AT.h;
  return { x: Math.min(RAMIRO_AT.x - w / 2, RAMIRO_AT.edge - w), y: RAMIRO_AT.floor + 8 - RAMIRO_AT.h, width: w, height: RAMIRO_AT.h };
};

/** His innocent hum, from the moment the covers drop: through the change and a breath into the answers. */
const HUM_MS = 2_900;

/**
 * What he does on the shared clock. He studies the vitrine with everyone; with the
 * covers down he shuts his eyes and hums (he saw nothing, and plays it the same
 * whichever sweet changes); while they answer, and until the reveal speaks, he eyes
 * the room with his arms crossed. He never looks at one niche before the reveal.
 */
function hostMoment(session: SessionView, now: number, started: boolean): { act: RamiroAct; temper: Temper; look: number; humming: boolean } {
  const data = session.challenge!.data as EyesPublic;
  const rest = { temper: 'watch' as const, look: 0, humming: false };
  if (session.phase === 'reveal') return { ...rest, act: 'doubt' };
  if (session.phase !== 'active' || !started) return { ...rest, act: 'explain', temper: 'lively', look: -1 };
  if (now < data.observeEndsAt) return { ...rest, act: 'hint', look: -1 };
  if (now < data.observeEndsAt + HUM_MS) return { act: 'welcome', temper: 'calm', look: 0, humming: true };
  return { ...rest, act: 'doubt' };
}

/**
 * Where the vitrine stands on the shared clock: covers down before the start and
 * through the change, the swap halfway through it. Every surface draws the same moment.
 */
export function eyesMoment(session: SessionView, now: number) {
  const challenge = session.challenge!;
  const data = challenge.data as EyesPublic;
  const started = !!challenge.startAt && now >= challenge.startAt;
  const changing = started && now >= data.observeEndsAt && now < data.changeEndsAt;
  const covered = session.phase === 'active' && (!started || changing);
  const swapAt = (data.observeEndsAt + data.changeEndsAt) / 2;
  const change = data.reveal ? { position: data.reveal.correct, variant: data.reveal.variant } : data.change;
  const swapped = !!change && (session.phase === 'reveal' || now >= swapAt);
  const reveal = session.phase === 'reveal' ? data.reveal : undefined;
  return { data, started, changing, covered, change, swapped, reveal };
}

export function EyesBoard({ session, now }: { session: SessionView; now: number }) {
  const t = useT();
  const e = t.stage.eyes;
  const lang = useLang();
  const { data, started, covered, change, swapped, reveal } = eyesMoment(session, now);
  const challengeId = session.challenge!.challengeId;
  const performance = reveal ? ramiroScene(lang, session, 'reveal', undefined, now) : null;
  const host = performance ? { act: standing(performance.act), temper: 'lively' as const, look: -1, humming: false } : hostMoment(session, now, started);

  return (
    <div className={styles.scene}>
      <svg className={styles.svg} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax meet" role="img" aria-label={e.aria}>
        <Room />

        <g data-layer="vitrine / shadow on wall and floor">
          <rect x={CASE_R} y={CORNICE + 22} width={30} height={WAINSCOT - CORNICE - 22} fill="var(--scene-lilac-shade)" />
          <rect x={CASE_R} y={WAINSCOT + 12} width={30} height={FLOOR - WAINSCOT - 12} fill="var(--scene-lilac-deep)" />
          <rect x={CASE_L + 12} y={FLOOR - 2} width={CASE_R - CASE_L + 34} height={14} rx={7} fill="var(--scene-floor-shadow)" />
        </g>

        <g data-layer="vitrine / body">
          <rect x={CASE_L} y={CORNICE} width={CASE_R - CASE_L} height={PLINTH - CORNICE} fill="var(--scene-plum-2)" />
          <rect data-layer="vitrine / lit edge" x={CASE_L} y={CORNICE} width={12} height={PLINTH - CORNICE} fill="var(--scene-plum-1)" />
          <rect data-layer="vitrine / shade edge" x={CASE_R - 12} y={CORNICE} width={12} height={PLINTH - CORNICE} fill="var(--scene-plum-3)" />
        </g>
        <Awning x={CASE_L - 30} y={AWNING_Y + 16} width={CASE_R - CASE_L + 60} height={48} stripes={15} shadow="var(--scene-plum-3)" />

        {CENTERS.map((cx, i) => <Niche key={cx} index={i} cx={cx} lit={!!reveal && reveal.correct === i} />)}

        <g data-layer="vitrine / shelf">
          <rect x={CASE_L - 14} y={SHELF_TOP} width={CASE_R - CASE_L + 28} height={16} rx={4} fill="var(--scene-wood-1)" />
          <rect x={CASE_L - 14} y={SHELF_TOP + 14} width={CASE_R - CASE_L + 28} height={24} rx={4} fill="var(--scene-wood-2)" />
          <rect x={CASE_L - 14} y={SHELF_TOP + 36} width={CASE_R - CASE_L + 28} height={6} rx={3} fill="var(--scene-wood-3)" />
          <rect data-layer="vitrine / shelf shadow" x={CASE_L} y={CABINET_TOP} width={CASE_R - CASE_L} height={12} fill="var(--scene-plum-3)" />
        </g>

        <g data-layer="vitrine / plinth">
          <rect x={CASE_L + 18} y={PLINTH} width={CASE_R - CASE_L - 36} height={FLOOR - PLINTH} fill="var(--scene-plum-3)" />
        </g>

        <g data-layer="vitrine / cornice">
          <rect x={CASE_L - 18} y={CORNICE - 4} width={CASE_R - CASE_L + 36} height={10} rx={4} fill="var(--scene-plum-1)" />
          <rect x={CASE_L - 18} y={CORNICE + 6} width={CASE_R - CASE_L + 36} height={16} fill="var(--scene-plum-2)" />
        </g>
        <Awning x={CASE_L - 30} y={AWNING_Y} width={CASE_R - CASE_L + 60} height={48} stripes={15} />

        {CENTERS.map((cx, i) => {
          const position = i as 0 | 1 | 2;
          const sweet = data.sweets[position];
          const isChanged = swapped && change!.position === position;
          const correct = !!reveal && reveal.correct === position;
          const pickers = reveal
            ? Object.entries(reveal.answers).filter(([, a]) => a === position).map(([seat]) => Number(seat) as SeatIndex)
            : [];
          return (
            <g key={cx} data-layer={`position ${position + 1}`}>
              <Contact cx={cx + 10} cy={STAND_BOTTOM - 3} rx={STAND_W * 0.36} ry={10} fill={correct ? 'var(--scene-butter-deep)' : 'var(--scene-cream-shadow)'} />
              <g transform={`translate(${cx - STAND_W / 2} ${STAND_BOTTOM - STAND_H}) scale(${STAND_SCALE})`}>
                <PedestalArt />
              </g>
              <SweetImage id={sweet} variant={isChanged ? change!.variant : null} cx={cx} dim={!!reveal && !correct} />
              <Glass cx={cx} />

              <g className={styles.cover} data-down={covered ? '' : undefined}>
                <g transform={`translate(${cx - COVER_W / 2} ${COVER_Y}) scale(${COVER_SCALE})`}>
                  <ClocheArt label={String(position + 1)} />
                </g>
              </g>

              <g data-layer="cabinet / tag">
                <rect x={cx - 108} y={CABINET_TOP + 24} width={216} height={64} rx={14} fill="var(--scene-plum-3)" />
                <rect x={cx - 114} y={CABINET_TOP + 18} width={216} height={64} rx={14} fill={correct ? 'var(--butter)' : 'var(--cream)'} />
                {correct ? (
                  <g data-layer="tag / before" className={styles.before}>
                    <image href={sweetUrl(sweet)} x={cx - 106} y={CABINET_TOP + 22} width={74} height={40} preserveAspectRatio="xMidYMax meet" />
                    <text x={cx - 69} y={CABINET_TOP + 76} textAnchor="middle" className={styles.beforeText}>{e.before}</text>
                    <text x={cx + 26} y={CABINET_TOP + 54} textAnchor="middle" className={styles.tagNumber}>{position + 1}</text>
                    <text x={cx + 26} y={CABINET_TOP + 76} textAnchor="middle" className={styles.tagName}>{e.changed}</text>
                  </g>
                ) : (
                  <>
                    <text x={cx - 6} y={CABINET_TOP + 54} textAnchor="middle" className={styles.tagNumber}>{position + 1}</text>
                    <text x={cx - 6} y={CABINET_TOP + 76} textAnchor="middle" className={styles.tagName}>{SWEETS[sweet].name}</text>
                  </>
                )}
                {pickers.map((seat, k) => (
                  <g key={seat} className={styles.picker} style={{ '--k': k } as CSSProperties}>
                    <Marker seat={seat} size={32} x={cx + 116 + (k > 1 ? 40 : 0)} y={CABINET_TOP + 18 + (k % 2) * 38} title={e.chose(position + 1)} />
                  </g>
                ))}
              </g>
            </g>
          );
        })}

        <SideFurniture />

        <g data-layer="ramiro">
          <ellipse cx={RAMIRO_AT.x + 10} cy={RAMIRO_AT.floor} rx={130} ry={14} fill="var(--scene-floor-shadow)" />
          <RamiroRig
            act={host.act}
            temper={host.temper}
            look={host.look}
            cue={host.humming ? { beat: 'hum', key: challengeId, delay: 300 } : null}
            talk={performance ? { line: performance.line, delay: 620 } : null}
            place={placeHost}
          />
        </g>
      </svg>
      {performance && <Bubble intensity={performance.intensity} eventId={performance.id} line={performance.line} tail="down-right" className={styles.bubble} delay={500} />}
      <ul className="visually-hidden">
        {data.sweets.map((sweet, i) => (
          <li key={i}>{e.position(i + 1, SWEETS[sweet].name)}</li>
        ))}
      </ul>
      {covered && <p className="visually-hidden" role="status">{e.covered}</p>}
    </div>
  );
}
