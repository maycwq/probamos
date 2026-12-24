import { useLang, useT } from '../i18n/lang.tsx';
import { ramiroScene } from '../i18n/ramiro.ts';
import { Bubble } from '../ui/Speech.tsx';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Marker } from '../art/Marker.tsx';
import { RAMIRO, type RamiroAct } from '../art/Ramiro.tsx';
import { RamiroRig } from '../art/ramiro/RamiroRig.tsx';
import { DisplayStand } from '../art/scene/DisplayStand.tsx';
import { CabinetFront, Jar, Plant, RollingPin, Towel, WallShelf } from '../art/scene/parts.tsx';
import { Bowl, Contact, PlateStack, TrailingPlant, UtensilPot } from '../art/scene/room.tsx';
import type { BancadaPiece, BancadaPublic, BancadaSlot, SessionView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import { SWEETS } from '../shared/sweets.ts';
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
const ISLAND = { back: 122, front: 426, left: 176, right: 1130, slab: 24, floor: 668 };
const DEPTH = ISLAND.front - ISLAND.back;
const SHIFT = DEPTH * K;
const AREA = { cx: 676, y: -18, h: 446 };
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
      {/* Back to front, so a nearer stand overlaps the one behind it. */}
      {[...slots].sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2)).map((slot) => {
        const sw = slot.w * area.w;
        const sh = slot.h * area.h;
        const sx = area.x + (slot.x - slot.w / 2) * area.w;
        const sy = area.y + (slot.y - slot.h / 2) * area.h;
        const piece = pieces.find((p) => p.pieceId === placements[slot.slotId]);
        return (
          <g key={slot.slotId} data-layer={`slot ${slot.slotId}`}>
            <DisplayStand fit={{ cx: sx + sw / 2, floor: sy + sh * 0.95, maxW: sw * 0.86, maxH: sh * 0.66 }} sweet={piece?.sweet} />
          </g>
        );
      })}
    </g>
  );
}

function Wall() {
  return (
    <g data-layer="wall">
      <rect x="-100%" y={-400} width="300%" height={BC.back + 400} fill="var(--moss)" />
      <WallShelf x={40} y={62} width={250} />
      <rect x={40} y={82} width={250} height={8} fill="var(--scene-moss-shade)" />
      <Contact cx={90} cy={62} rx={26} ry={4} fill="var(--scene-wood-3)" />
      <Jar x={86} bottom={62} width={38} height={42} />
      <Contact cx={150} cy={62} rx={22} ry={4} fill="var(--scene-wood-3)" />
      <Jar x={146} bottom={62} width={30} height={32} />
      <TrailingPlant x={236} bottom={62} scale={0.56} trail={20} />
    </g>
  );
}

function BackCounter() {
  return (
    <g data-layer="back counter">
      <rect data-layer="back counter / face" x="-100%" y={BC.front} width="300%" height={BC.floor - BC.front} fill="var(--butter)" />
      <defs>
        <pattern id="bancada-cupboards" x={-380} y={BC.front + 30} width={190} height={BC.floor - BC.front - 52} patternUnits="userSpaceOnUse">
          <rect width={168} height={BC.floor - BC.front - 52} rx={10} fill="var(--scene-butter-shade)" />
          <rect x={8} y={8} width={152} height={BC.floor - BC.front - 68} rx={7} fill="var(--butter)" />
        </pattern>
      </defs>
      <rect x="-100%" y={BC.front + 30} width="300%" height={BC.floor - BC.front - 52} fill="url(#bancada-cupboards)" />
      <rect x="-100%" y={BC.front} width="300%" height={14} fill="var(--scene-butter-deep)" />
      <rect data-layer="back counter / plinth" x="-100%" y={BC.floor - 14} width="300%" height={14} fill="var(--scene-butter-deep)" />
      <rect data-layer="back counter / top" x="-100%" y={BC.back} width="300%" height={BC.front - BC.back} fill="var(--scene-wood-1)" />
      <rect data-layer="back counter / edge" x="-100%" y={BC.front - 10} width="300%" height={12} fill="var(--scene-wood-2)" />
      <g data-layer="back counter / things on it" aria-hidden="true">
        <path d="M116 134 h70 l18 -10 h-70 Z" fill="var(--scene-wood-2)" />
        <Contact cx={86} cy={134} rx={36} ry={6} fill="var(--scene-wood-3)" />
        <UtensilPot x={80} bottom={134} scale={0.34} />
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
      <rect x="-100%" y={BC.floor} width="300%" height={H} fill="url(#bancada-floor)" />
      <rect data-layer="floor / shadow of the back counter" x="-100%" y={BC.floor} width="300%" height={10} fill="var(--scene-guava-shade)" />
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

/** The order for this assembly, clipped to a rail on the wall. It swings in when a new order arrives. */
function OrderTicket({ title, lines, rule }: { title: string; lines: string[]; rule: string }) {
  const x = 1150;
  const y = 12;
  const w = 340;
  const h = 76 + lines.length * 30;
  const textX = x + 20;
  return (
    <g data-layer="order ticket" className={styles.ticketSwing} style={{ transformOrigin: `${x + w / 2}px ${y}px` }}>
      <rect data-layer="order ticket / shadow" x={x + 12} y={y + 10} width={w} height={h} rx={8} fill="var(--scene-moss-shade)" />
      <rect data-layer="order ticket / paper" x={x} y={y} width={w} height={h} rx={8} fill="var(--cream)" />
      <rect x={x} y={y + h - 7} width={w} height={7} rx={3.5} fill="var(--scene-cream-3)" />
      {Array.from({ length: 13 }, (_, i) => (
        <circle key={i} cx={x + 14 + i * 22.6} cy={y + 32} r={2.6} fill="var(--scene-cream-3)" />
      ))}
      <rect data-layer="order ticket / clip" x={x + w / 2 - 22} y={y - 10} width={44} height={22} rx={6} fill="var(--scene-gold-1)" />
      <rect x={x + w / 2 - 22} y={y + 6} width={44} height={6} rx={3} fill="var(--scene-gold-2)" />
      <g>
        <text x={textX} y={y + 24} className={styles.ticketTitle}>{title}</text>
        {lines.map((line, i) => (
          <text key={i} x={textX} y={y + 66 + i * 30} className={i === 0 ? styles.ticketMain : styles.ticketLine}>{line}</text>
        ))}
        <text x={textX} y={y + h - 18} className={styles.ticketRule}>{rule}</text>
      </g>
    </g>
  );
}

function Station({ children, host, line, ticket, rail, round }: { children: ReactNode; host: RamiroAct; line?: string; ticket?: { title: string; lines: string[]; rule: string }; rail: number; round: number }) {
  const t = useT();
  return (
    <svg className={styles.svg} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax meet" role="img" aria-label={t.stage.bancada.aria}>
      <Wall />
      <BackCounter />
      <Floor />
      <g data-layer="floor plant" aria-hidden="true">
        <ellipse cx={96} cy={610} rx={84} ry={12} fill="var(--scene-guava-shade)" />
        <Plant x={76} bottom={612} scale={2} />
      </g>
      <Island />

      <g data-layer="island / things on it" aria-hidden="true">
        <RollingPin x={1072} y={410} length={150} angle={-6} />
        <Contact cx={296} cy={238} rx={54} ry={7} />
        <Bowl cx={290} bottom={238} width={100} />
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

      {ticket && <OrderTicket key={round} {...ticket} />}

      <g data-layer="ramiro">
        {/* One shadow, the room's: under the feet and thrown right, in the floor's own shade like the island's. */}
        <g data-layer="ramiro / shadow" fill="var(--scene-guava-shade)">
          <ellipse cx={RAMIRO_AT.x + 84} cy={RAMIRO_AT.floor - 8} rx={170} ry={18} />
          <ellipse cx={RAMIRO_AT.x + 8} cy={RAMIRO_AT.floor} rx={124} ry={15} />
        </g>
        {/* While they build he watches the island; at the reveal he speaks to the room. */}
        <RamiroRig act={host} temper={rail ? 'lively' : 'watch'} look={rail ? 0 : -1} talk={line ? { line, delay: rail ? VERDICT_MS + 220 : 520 } : null} place={placeHost} />
      </g>
    </svg>
  );
}

const placeHost = (a: RamiroAct) => {
  const w = (RAMIRO[a].w / RAMIRO[a].h) * RAMIRO_AT.h;
  return { x: RAMIRO_AT.x - w / 2, y: RAMIRO_AT.floor + 8 - RAMIRO_AT.h, width: w, height: RAMIRO_AT.h };
};

/** How long he squints at the plates before the verdict comes out. */
const VERDICT_MS = 1_300;

/** The verdict waits a beat: he squints at the plates first, then lets it out. */
function useVerdict(verdict: RamiroAct | undefined, rest: RamiroAct): RamiroAct {
  const [held, setHeld] = useState(!!verdict);
  useEffect(() => {
    if (!verdict) return setHeld(false);
    setHeld(true);
    const t = window.setTimeout(() => setHeld(false), VERDICT_MS);
    return () => window.clearTimeout(t);
  }, [verdict]);
  if (!verdict) return rest;
  return held ? 'doubt' : verdict;
}

// Reveal: each attempt hangs as an order ticket on a rail across the island front.
const TICKET = { y: ISLAND.front + 40, w: 214, h: 166, gap: 26 };
const ticketX = (n: number, i: number) => (ISLAND.left + ISLAND.right) / 2 - (n * TICKET.w + (n - 1) * TICKET.gap) / 2 + i * (TICKET.w + TICKET.gap);

export function BancadaBoard({ session, now }: { session: SessionView; now: number }) {
  const data = session.challenge!.data as BancadaPublic;
  const reference = data.reveal?.answerMap ?? data.reference ?? {};
  const slots = data.board.slots.length;
  const spare = data.pieces.length - slots;
  const reveal = session.phase === 'reveal' ? data.reveal : undefined;
  const players = session.seats.filter((s) => s.inPlay);
  const t = useT();
  const lang = useLang();
  const b = t.stage.bancada;
  const challenge = session.challenge!;
  // Assembly stays quiet; the same event chooses both the reveal pose and the line.
  const performance = ramiroScene(lang, session, 'reveal', undefined, now);
  const host = useVerdict(reveal ? performance?.act : undefined, performance?.act ?? 'explain');

  return (
    <div className={styles.scene}>
      <Station
        host={host}
        line={performance?.line}
        rail={reveal ? players.length : 0}
        round={challenge.number}
        ticket={reveal ? undefined : { title: b.ticketTitle, lines: [`${b.places(slots)} · ${b.sweets(data.pieces.length)}`, ...(spare > 0 ? [b.spare(spare)] : [])], rule: b.point }}
      >
        <WorktopComposition aspect={data.board.aspect} slots={data.board.slots} pieces={data.pieces} placements={reference} />
      </Station>
      {performance && <Bubble intensity={performance?.intensity} eventId={performance?.id} line={performance.line} tail="down" className={styles.bubble} delay={reveal ? VERDICT_MS + 100 : 400} />}
      <ol className="visually-hidden" aria-label={b.reference}>
        {data.board.slots.map((slot, i) => {
          const piece = data.pieces.find((p) => p.pieceId === reference[slot.slotId]);
          return <li key={slot.slotId} data-ref-slot={slot.slotId}>{piece ? SWEETS[piece.sweet].name : b.emptySlot(i + 1)}</li>;
        })}
      </ol>

      {reveal && (
        <ol className={styles.tickets} aria-label={b.results}>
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
                    {b.count(right.size, slots)}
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
