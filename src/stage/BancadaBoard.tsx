import type { CSSProperties, ReactNode } from 'react';
import { Dish } from '../art/Dish.tsx';
import { Marker } from '../art/Marker.tsx';
import { RAMIRO, ramiroUrl, type RamiroAct } from '../art/Ramiro.tsx';
import { CabinetFront, Jar, Plant, RollingPin, Towel, WallShelf } from '../art/scene/parts.tsx';
import { ArchedWindow, Bowl, Contact, PlateStack, TrailingPlant, UtensilPot } from '../art/scene/room.tsx';
import type { BancadaPiece, BancadaPublic, BancadaSlot, SessionView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import { SWEETS, sweetUrl } from '../shared/sweets.ts';
import { Plate } from '../ui/Plate.tsx';
import styles from './BancadaBoard.module.css';

// One drawing (1600 × 630, anchored bottom-centre like every stage scene, so one
// unit is var(--u) / 16): a pastry kitchen in one simplified perspective. Depth
// recedes up and to the right (K horizontal units per unit of depth), so every
// right-hand side face is visible and every left one is hidden. Light comes from
// the upper left: top planes are lightest, front faces in between, side faces
// darkest, and every shadow is a flat shape thrown to the right.
//
// Planes, back to front: wall (window, shelf) → back counter along the wall →
// tiled floor → island (top, slab, cabinet, side face) → what stands on the
// island → towel and Ramiro. The island top is the composition area: the slot
// geometry is mapped onto it unsheared, so it reads exactly like each phone.

const W = 1600;
const H = 630;
const K = 0.22;
// Back counter along the wall: wooden top, butter cabinet.
const BC = { back: 98, front: 146, floor: 396 };
// Island: marble top, slab, terracotta cabinet, sized to the composition it holds.
const ISLAND = { back: 176, front: 418, left: 250, right: 1096, slab: 24, floor: 668 };
const DEPTH = ISLAND.front - ISLAND.back;
const SHIFT = DEPTH * K;
const AREA = { cx: 664, y: 82, h: 340 };
const RAMIRO_AT = { x: 1390, floor: 612, h: 480 };

const u = (n: number) => `calc(var(--u) * ${n / 16})`;

function areaFor(aspect: number) {
  const w = AREA.h * aspect;
  return { x: AREA.cx - w / 2, y: AREA.y, w, h: AREA.h };
}

export function WorktopComposition({
  aspect, slots, pieces, placements,
}: { aspect: number; slots: BancadaSlot[]; pieces: BancadaPiece[]; placements: Record<string, string> }) {
  const area = areaFor(aspect);
  return (
    <g data-layer="composition">
      {slots.map((slot) => {
        const sw = slot.w * area.w;
        const sh = slot.h * area.h;
        const sx = area.x + (slot.x - slot.w / 2) * area.w;
        const sy = area.y + (slot.y - slot.h / 2) * area.h;
        const cx = sx + sw / 2;
        const dishY = sy + sh * 0.7;
        const dishH = sh * 0.24;
        const piece = pieces.find((p) => p.pieceId === placements[slot.slotId]);
        return (
          <g key={slot.slotId} data-layer={`slot ${slot.slotId}`}>
            {/* The dish's shadow thrown to the right on the marble, then its contact line. */}
            <ellipse cx={cx + sw * 0.13} cy={dishY + dishH * 0.62} rx={sw * 0.47} ry={dishH * 0.42} fill="var(--scene-cream-shadow)" />
            <ellipse cx={cx + sw * 0.02} cy={dishY + dishH * 0.9} rx={sw * 0.42} ry={dishH * 0.16} fill="var(--scene-wood-3)" />
            <Dish x={sx + sw * 0.06} y={dishY} width={sw * 0.88} height={dishH} />
            {piece && (
              <>
                {/* The sweet's own shadow on the dish, to its right. */}
                <ellipse cx={cx + sw * 0.12} cy={dishY + dishH * 0.46} rx={sw * 0.33} ry={dishH * 0.26} fill="var(--scene-butter-deep)" />
                <image href={sweetUrl(piece.sweet)} x={sx + sw * 0.08} y={sy + sh * 0.1} width={sw * 0.84} height={sh * 0.72} preserveAspectRatio="xMidYMax meet" />
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}

function Wall() {
  return (
    <g data-layer="wall">
      <rect x={-400} y={-400} width={W + 800} height={BC.back + 400} fill="var(--moss)" />
      <ArchedWindow x={60} y={-150} width={220} height={236} wallShade="var(--scene-moss-shade)" />
      <WallShelf x={340} y={60} width={190} />
      <rect x={340} y={80} width={190} height={8} fill="var(--scene-moss-shade)" />
      <Contact cx={386} cy={60} rx={26} ry={4} fill="var(--scene-wood-3)" />
      <Jar x={382} bottom={60} width={38} height={42} />
      <TrailingPlant x={474} bottom={60} scale={0.56} trail={30} />
    </g>
  );
}

function BackCounter() {
  return (
    <g data-layer="back counter">
      <rect data-layer="back counter / face" x={-400} y={BC.front} width={W + 800} height={BC.floor - BC.front} fill="var(--butter)" />
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i} data-layer="back counter / door">
          <rect x={-380 + i * 190} y={BC.front + 30} width={168} height={BC.floor - BC.front - 52} rx={10} fill="var(--scene-butter-shade)" />
          <rect x={-372 + i * 190} y={BC.front + 38} width={152} height={BC.floor - BC.front - 68} rx={7} fill="var(--butter)" />
        </g>
      ))}
      <rect x={-400} y={BC.front} width={W + 800} height={14} fill="var(--scene-butter-deep)" />
      <rect data-layer="back counter / plinth" x={-400} y={BC.floor - 14} width={W + 800} height={14} fill="var(--scene-butter-deep)" />
      <rect data-layer="back counter / top" x={-400} y={BC.back} width={W + 800} height={BC.front - BC.back} fill="var(--scene-wood-1)" />
      <rect data-layer="back counter / edge" x={-400} y={BC.front - 10} width={W + 800} height={12} fill="var(--scene-wood-2)" />
      <g data-layer="back counter / things on it" aria-hidden="true">
        <path d="M246 134 h70 l18 -10 h-70 Z" fill="var(--scene-wood-2)" />
        <Contact cx={216} cy={134} rx={36} ry={6} fill="var(--scene-wood-3)" />
        <UtensilPot x={210} bottom={134} scale={0.62} />
        <path d="M1040 132 h86 l16 -9 h-86 Z" fill="var(--scene-wood-2)" />
        <Contact cx={1008} cy={132} rx={40} ry={6} fill="var(--scene-wood-3)" />
        <PlateStack cx={1004} bottom={136} width={78} count={4} />
        <Contact cx={1092} cy={130} rx={26} ry={5} fill="var(--scene-wood-3)" />
        <Jar x={1088} bottom={130} width={44} height={56} />
      </g>
    </g>
  );
}

function Floor() {
  return (
    <g data-layer="floor">
      <defs>
        <pattern id="bancada-floor" width={128} height={80} patternUnits="userSpaceOnUse" patternTransform={`translate(0 ${BC.floor}) skewX(${(-Math.atan(K) * 180) / Math.PI})`}>
          <rect width={128} height={80} fill="var(--scene-cream-1)" />
          <rect width={64} height={40} fill="var(--scene-guava-light)" />
          <rect x={64} y={40} width={64} height={40} fill="var(--scene-guava-light)" />
        </pattern>
      </defs>
      <rect x={-400} y={BC.floor} width={W + 800} height={H} fill="url(#bancada-floor)" />
      <rect data-layer="floor / shadow of the back counter" x={-400} y={BC.floor} width={W + 800} height={10} fill="var(--scene-guava-shade)" />
    </g>
  );
}

function Island() {
  const { back, front, left, right, slab, floor } = ISLAND;
  const bR = right + SHIFT;
  const top = `M${left + 16} ${front} Q${left - 2} ${front} ${left + 2} ${front - 16} L${left + SHIFT - 2} ${back + 14} Q${left + SHIFT} ${back} ${left + SHIFT + 20} ${back} H${bR - 20} Q${bR} ${back} ${bR + 3} ${back + 14} L${right + 4} ${front - 16} Q${right + 6} ${front} ${right - 16} ${front} Z`;
  const cabR = right - 10;
  return (
    <g data-layer="island">
      <path data-layer="island / shadow on the floor" d={`M${cabR} ${floor} L${cabR + SHIFT} ${floor - DEPTH} h42 L${cabR + 52} ${floor} Z`} fill="var(--scene-guava-shade)" />
      <path data-layer="island / side face" d={`M${cabR} ${front + slab} L${cabR + SHIFT} ${back + slab} V${floor - DEPTH} L${cabR} ${floor} Z`} fill="var(--scene-terracotta-2)" />
      <path d={`M${cabR + 8} ${front + slab + 40} L${cabR + SHIFT - 6} ${back + slab + 52} V${floor - DEPTH - 30} L${cabR + 8} ${floor - 40} Z`} fill="var(--scene-terracotta-3)" />
      <CabinetFront x={left + 8} y={front + slab} width={cabR - left - 8} height={floor - front - slab} doors={5} />
      <rect data-layer="island / shadow under the slab" x={left + 8} y={front + slab} width={cabR - left - 8} height={12} fill="var(--scene-terracotta-2)" />
      <path data-layer="island / slab side" d={`M${right - 4} ${front} L${bR - 2} ${back + 12} V${back + slab + 8} L${right - 4} ${front + slab} Z`} fill="var(--scene-cream-shadow)" />
      <path data-layer="island / top" d={top} fill="var(--scene-cream-2)" />
      <rect data-layer="island / slab front" x={left} y={front} width={right - left} height={slab} rx={10} fill="var(--scene-cream-3)" />
      <rect x={left} y={front} width={right - left - 12} height={5} rx={2.5} fill="var(--scene-cream-1)" />
    </g>
  );
}

function Station({ children, host, copy, rail }: { children: ReactNode; host: RamiroAct; copy?: string[]; rail: number }) {
  const r = RAMIRO[host];
  const rW = (r.w / r.h) * RAMIRO_AT.h;
  return (
    <svg className={styles.svg} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax meet" role="img" aria-label="cozinha de confeitaria com a bancada">
      <Wall />
      <BackCounter />
      <Floor />
      <g data-layer="floor plant" aria-hidden="true">
        <ellipse cx={150} cy={610} rx={92} ry={12} fill="var(--scene-guava-shade)" />
        <Plant x={128} bottom={612} scale={2.2} />
      </g>
      <Island />

      <g data-layer="island / things on it" aria-hidden="true">
        <RollingPin x={1000} y={392} length={170} angle={-6} />
        <Contact cx={358} cy={256} rx={66} ry={8} />
        <Bowl cx={350} bottom={256} width={124} />
      </g>

      {children}

      {rail > 0 && (
        <g data-layer="ticket rail">
          <rect x={ticketX(rail, 0) - 30} y={ISLAND.front + 36} width={rail * TICKET.w + (rail - 1) * TICKET.gap + 60} height={10} rx={5} fill="var(--scene-plum-3)" />
          {Array.from({ length: rail }, (_, i) => (
            <rect key={i} x={ticketX(rail, i) + TICKET.w / 2 - 14} y={ISLAND.front + 32} width={28} height={20} rx={5} fill="var(--scene-gold-1)" />
          ))}
        </g>
      )}

      <g data-layer="foreground" aria-hidden="true">
        <Towel x={ISLAND.left + 26} y={ISLAND.front + 6} width={80} drop={104} />
      </g>

      {copy && (
        <g data-layer="copy">
          <text x={1176} y={40} className={styles.copyTitle}>{copy[0]}</text>
          {copy.slice(1).map((line, i) => (
            <text key={i} x={1176} y={68 + i * 24} className={styles.copyText}>{line}</text>
          ))}
        </g>
      )}

      <g data-layer="ramiro" key={host} className={styles.host}>
        <ellipse cx={RAMIRO_AT.x + 84} cy={RAMIRO_AT.floor - 8} rx={170} ry={18} fill="var(--scene-guava-shade)" />
        <ellipse cx={RAMIRO_AT.x + 8} cy={RAMIRO_AT.floor} rx={124} ry={15} fill="var(--scene-floor-shadow)" />
        <image href={ramiroUrl(host)} x={RAMIRO_AT.x - rW / 2} y={RAMIRO_AT.floor + 8 - RAMIRO_AT.h} width={rW} height={RAMIRO_AT.h} />
      </g>
    </svg>
  );
}

// Reveal: each attempt hangs as an order ticket on a rail across the island front.
const TICKET = { y: ISLAND.front + 40, w: 214, h: 166, gap: 26 };
const ticketX = (n: number, i: number) => (ISLAND.left + ISLAND.right) / 2 - (n * TICKET.w + (n - 1) * TICKET.gap) / 2 + i * (TICKET.w + TICKET.gap);

export function BancadaBoard({ session }: { session: SessionView }) {
  const data = session.challenge!.data as BancadaPublic;
  const reference = data.reveal?.answerMap ?? data.reference ?? {};
  const slots = data.board.slots.length;
  const spare = data.pieces.length - slots;
  const reveal = session.phase === 'reveal' ? data.reveal : undefined;
  const players = session.seats.filter((s) => s.inPlay);
  const perfect = !!reveal && players.some((s) => (reveal.correctSlots[s.seat as SeatIndex] ?? []).length === slots);

  return (
    <div className={styles.scene}>
      <Station
        host={reveal ? (perfect ? 'approve' : 'encourage') : 'explain'}
        rail={reveal ? players.length : 0}
        copy={reveal ? undefined : [`${slots} lugares, ${data.pieces.length} doces.`, ...(spare === 1 ? ['Um doce sobra.'] : spare > 1 ? [`${spare} doces sobram.`] : []), 'Cada acerto vale um ponto.']}
      >
        <WorktopComposition aspect={data.board.aspect} slots={data.board.slots} pieces={data.pieces} placements={reference} />
      </Station>
      <ol className="visually-hidden" aria-label="montagem de referência">
        {data.board.slots.map((slot, i) => {
          const piece = data.pieces.find((p) => p.pieceId === reference[slot.slotId]);
          return <li key={slot.slotId} data-ref-slot={slot.slotId}>{piece ? SWEETS[piece.sweet].name : `lugar ${i + 1} vazio`}</li>;
        })}
      </ol>

      {reveal && (
        <ol className={styles.tickets} aria-label="resultado da montagem">
          {players.map((seat, i) => {
            const placed = reveal.placements[seat.seat as SeatIndex] ?? {};
            const right = new Set(reveal.correctSlots[seat.seat as SeatIndex] ?? []);
            const style = {
              left: `calc(50% + ${u(ticketX(players.length, i) - W / 2)})`,
              bottom: u(H - TICKET.y - TICKET.h),
              width: u(TICKET.w),
              height: u(TICKET.h),
              '--tilt': `${[-1.5, 1, -0.6][i] ?? 0}deg`,
            } as CSSProperties;
            return (
              <li key={seat.seat} className={styles.ticket} style={style}>
                <Plate
                  aspect={data.board.aspect}
                  slots={data.board.slots}
                  pieces={data.pieces}
                  placements={placed}
                  slotState={(slotId) => (placed[slotId] ? (right.has(slotId) ? 'right' : 'wrong') : undefined)}
                  className={styles.mini}
                />
                <div className={styles.who}>
                  <Marker seat={seat.seat} size="100%" />
                  <span className={styles.name}>{seat.nickname}</span>
                  <span className={styles.count}>
                    {right.size} de {slots}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
