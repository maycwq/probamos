import { ramiroLine } from '../i18n/ramiro.ts';
import { Bubble } from '../ui/Speech.tsx';
import type { CSSProperties } from 'react';
import { Marker } from '../art/Marker.tsx';
import { RAMIRO, ramiroUrl } from '../art/Ramiro.tsx';
import { Awning } from '../art/scene/parts.tsx';
import { SweetContact } from '../art/scene/DisplayStand.tsx';
import { PedestalArt } from '../art/scene/Pedestal.tsx';
import { SWEET_SHAPE } from '../art/sweetShape.ts';
import { Contact } from '../art/scene/room.tsx';
import { sweetUrl } from '../shared/sweets.ts';
import { listNames, useLang, useT } from '../i18n/lang.tsx';
import type { SessionView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import styles from './Result.module.css';

// Ramiro's stage: one drawing, 800 × 900, filling the left half of the result
// (1 unit = u / 16). An arched proscenium, a valance and pennants, a round
// platform with steps; Ramiro on it and the prize on its stand beside him.
// A technical draw leaves the stand empty: the alfajor stays at the stand.

const SW = 800;
const SH = 900;
const PLAT = { cx: 400, cy: 742, rx: 330, ry: 58, depth: 46 };

function Pennant({ x, y }: { x: number; y: number }) {
  return (
    <g data-layer="pennant">
      <rect x={x - 46} y={y - 10} width={92} height={10} rx={5} fill="var(--scene-wood-3)" />
      <path d={`M${x - 38} ${y} H${x + 38} V${y + 120} L${x} ${y + 96} L${x - 38} ${y + 120} Z`} fill="var(--scene-guava-shade)" transform="translate(8 8)" />
      <path d={`M${x - 38} ${y} H${x + 38} V${y + 120} L${x} ${y + 96} L${x - 38} ${y + 120} Z`} fill="var(--guava)" />
      <path d={`M${x - 26} ${y + 12} H${x + 26} V${y + 92} L${x} ${y + 76} L${x - 26} ${y + 92} Z`} fill="var(--cream)" />
      <circle cx={x} cy={y + 46} r={14} fill="var(--scene-gold-1)" />
    </g>
  );
}

function RamiroStage({ host, prize, stand }: { host: 'victory' | 'doubt'; prize: boolean; stand: boolean }) {
  const r = RAMIRO[host];
  const rH = 560;
  const rW = (r.w / r.h) * rH;
  const standW = 210;
  const standScale = standW / 200;
  const standX = 640;
  const standBottom = PLAT.cy + 14;
  const seat = standBottom - 72 * standScale + 17 * standScale;
  const outer = `M40 ${SH} V330 C40 150 210 70 400 70 C590 70 760 150 760 330 V${SH} Z`;
  const inner = `M96 ${SH} V340 C96 196 236 126 400 126 C564 126 704 196 704 340 V${SH} Z`;
  return (
    <svg className={styles.stage} viewBox={`0 0 ${SW} ${SH}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <g data-layer="proscenium">
        <path d={outer} transform="translate(14 12)" fill="var(--scene-plum-3)" />
        <path d={outer} fill="var(--scene-plum-2)" />
        <path d={`M40 ${SH} V330 C40 150 210 70 400 70 C300 84 150 150 70 300 V${SH} Z`} fill="var(--scene-plum-1)" />
        <clipPath id="stage-inner">
          <path d={inner} />
        </clipPath>
        <g clipPath="url(#stage-inner)">
          <rect data-layer="backdrop" x={0} y={0} width={SW} height={SH} fill="var(--butter)" />
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x={96 + i * 72} y={0} width={36} height={SH} fill="var(--scene-butter-light)" />
          ))}
          <circle data-layer="spotlight" cx={330} cy={430} r={250} fill="var(--scene-sky)" />
          <Awning x={60} y={128} width={680} height={56} stripes={9} shadow="var(--scene-butter-deep)" />
          <Awning x={60} y={112} width={680} height={56} stripes={9} />
          <rect data-layer="backdrop / floor line" x={0} y={PLAT.cy - 40} width={SW} height={SH} fill="var(--scene-butter-shade)" />
        </g>
      </g>
      <Pennant x={150} y={210} />
      <Pennant x={650} y={210} />

      <g data-layer="platform">
        <ellipse cx={PLAT.cx + 18} cy={PLAT.cy + PLAT.depth + 16} rx={PLAT.rx} ry={PLAT.ry} fill="var(--scene-plum-3)" />
        <path d={`M${PLAT.cx - PLAT.rx} ${PLAT.cy} V${PLAT.cy + PLAT.depth} A ${PLAT.rx} ${PLAT.ry} 0 0 0 ${PLAT.cx + PLAT.rx} ${PLAT.cy + PLAT.depth} V${PLAT.cy} Z`} fill="var(--scene-wood-3)" />
        <path d={`M${PLAT.cx - PLAT.rx} ${PLAT.cy + 10} V${PLAT.cy + 22} A ${PLAT.rx} ${PLAT.ry} 0 0 0 ${PLAT.cx + PLAT.rx} ${PLAT.cy + 22} V${PLAT.cy + 10} A ${PLAT.rx} ${PLAT.ry} 0 0 1 ${PLAT.cx - PLAT.rx} ${PLAT.cy + 10} Z`} fill="var(--scene-gold-1)" />
        <ellipse data-layer="platform / top" cx={PLAT.cx} cy={PLAT.cy} rx={PLAT.rx} ry={PLAT.ry} fill="var(--scene-cream-2)" />
        <ellipse cx={PLAT.cx - 30} cy={PLAT.cy - 6} rx={PLAT.rx * 0.78} ry={PLAT.ry * 0.66} fill="var(--scene-cream-1)" />
        <g data-layer="platform / steps">
          <rect x={300} y={PLAT.cy + PLAT.ry + 2} width={200} height={26} rx={6} fill="var(--guava)" />
          <rect x={300} y={PLAT.cy + PLAT.ry + 24} width={200} height={10} fill="var(--scene-guava-shade)" />
          <rect x={276} y={PLAT.cy + PLAT.ry + 34} width={248} height={28} rx={6} fill="var(--guava)" />
          <rect x={276} y={PLAT.cy + PLAT.ry + 58} width={248} height={10} fill="var(--scene-guava-shade)" />
        </g>
      </g>

      <g className={styles.host}>
        <Contact cx={330} cy={PLAT.cy + 8} rx={120} ry={16} fill="var(--scene-cream-3)" />
        <image href={ramiroUrl(host)} x={330 - rW / 2} y={PLAT.cy + 14 - rH} width={rW} height={rH} />
      </g>

      {stand && (
        <g className={styles.prize} data-layer="prize">
          <Contact cx={standX + 10} cy={standBottom - 2} rx={standW * 0.34} ry={9} fill="var(--scene-cream-3)" />
          <g transform={`translate(${standX - standW / 2} ${standBottom - 72 * standScale}) scale(${standScale})`}>
            <PedestalArt />
          </g>
          {prize && (
            <>
              {(() => {
                const w = Math.min(standW * 0.88, 120 * SWEET_SHAPE.maicena.aspect);
                const h = w / SWEET_SHAPE.maicena.aspect;
                return (
                  <>
                    <SweetContact id="maicena" x={standX - w / 2} bottom={seat + 6} w={w} h={h} fill="var(--scene-wood-2)" />
                    <image href={sweetUrl('maicena')} x={standX - w / 2} y={seat + 6 - h} width={w} height={h} preserveAspectRatio="none" />
                  </>
                );
              })()}
              <g data-layer="prize / sparkle" stroke="var(--scene-gold-1)" strokeWidth={9} strokeLinecap="round">
                <path d={`M${standX - 74} ${seat - 118} l-22 -20`} />
                <path d={`M${standX} ${seat - 132} v-28`} />
                <path d={`M${standX + 74} ${seat - 118} l22 -20`} />
              </g>
            </>
          )}
        </g>
      )}
    </svg>
  );
}

export function Result({ session }: { session: SessionView }) {
  const result = session.result!;
  const t = useT();
  const lang = useLang();
  const r = t.stage.result;
  const winner = result.winnerSeat !== null ? session.seats.find((s) => s.seat === result.winnerSeat) : undefined;
  const award = session.award;
  const prized = !!winner && (award?.status === 'pending' || award?.status === 'delivered');
  const tiedSeats = result.technicalDraw
    ? session.seats.filter((s) => (result.tiebreakScores[s.seat as SeatIndex] ?? -1) === Math.max(...Object.values(result.tiebreakScores).map((v) => v ?? 0)))
    : [];

  return (
    <section className={styles.result} data-draw={result.technicalDraw ? '' : undefined} aria-label={r.aria}>
      <RamiroStage host={winner ? 'victory' : 'doubt'} prize={prized} stand={prized || result.technicalDraw} />
      <div className={styles.copy}>
        <p className={styles.kicker}>{t.games[result.game].name}</p>
        {winner ? (
          <>
            <div className={styles.winner}>
              <Marker seat={winner.seat} size="100%" />
              <h1 className={`${styles.name} ${styles.pop}`} aria-label={winner.nickname}>
                {[...winner.nickname].map((ch, i) => (
                  <span key={i} aria-hidden="true" style={{ '--i': i, '--tilt': `${[-2, 1.5, -1, 2, -1.5][i % 5]}deg` } as CSSProperties}>{ch === ' ' ? '\u00a0' : ch}</span>
                ))}
              </h1>
            </div>
            <p className={styles.verdict}>{r.won}{result.tiebreaksUsed ? r.inTiebreak(result.tiebreaksUsed) : ''}.</p>
            <Bubble line={ramiroLine(lang, 'victory', 0, { name: winner.nickname })} tail="left" className={styles.bubble} delay={1300} />
          </>
        ) : (
          <>
            <h1 className={styles.name}>{r.draw}</h1>
            <p className={styles.verdict}>
              {r.drawText(listNames(tiedSeats.map((s) => s.nickname), t))}
            </p>
            <Bubble line={ramiroLine(lang, 'draw')} tail="left" className={styles.bubble} delay={1300} />
          </>
        )}

        <ol className={styles.scores} aria-label={r.final}>
          {session.seats.map((s) => (
            <li key={s.seat} className={styles.score} data-winner={s.seat === result.winnerSeat ? '' : undefined}>
              <Marker seat={s.seat} size="100%" />
              <span className={styles.scoreName}>{s.nickname}</span>
              <span className={styles.points}>
                {result.scores[s.seat as SeatIndex] ?? 0}
                {result.tiebreaksUsed > 0 && result.tiebreakScores[s.seat as SeatIndex] !== undefined && (
                  <small>{r.extra(result.tiebreakScores[s.seat as SeatIndex] ?? 0)}</small>
                )}
              </span>
            </li>
          ))}
        </ol>

        {winner && award?.status === 'pending' && (
          <div className={styles.award}>
            <p className={styles.awardTitle}>{r.award(winner.nickname)}</p>
            {/* The check code stays off the public screen: only the winner's phone and the staff see it. */}
            <p className={styles.awardText}>{r.showPhone}</p>
          </div>
        )}
        {winner && session.prize.mode === 'unprized' && <p className={styles.note}>{r.unprized}</p>}
      </div>
    </section>
  );
}
