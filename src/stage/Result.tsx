import { ramiroScene } from '../i18n/ramiro.ts';
import { Bubble } from '../ui/Speech.tsx';
import { useRamiroTalk } from '../ui/useRamiroTalk.ts';
import { useId, type CSSProperties } from 'react';
import { Marker } from '../art/Marker.tsx';
import { RAMIRO } from '../art/Ramiro.tsx';
import { RamiroRig } from '../art/ramiro/RamiroRig.tsx';
import { Awning } from '../art/scene/parts.tsx';
import { Contact } from '../art/scene/room.tsx';
import { drawExplanation, listNames, useLang, useT } from '../i18n/lang.tsx';
import type { RoomView, SessionView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import styles from './Result.module.css';

// Ramiro's stage: one drawing, 800 × 900, filling the left half of the result
// (1 unit = u / 16). An arched proscenium, a valance and pennants, a round
// platform with steps, and Ramiro on it. The app knows nothing about prizes:
// whatever the stand hands out is up to the people running it.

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

/** Ramiro's own little stage; the phone's result uses the same drawing. */
export function RamiroStage({ host, className, talk }: { host: 'victory' | 'doubt'; className?: string; talk?: { line: string; delay?: number } | null }) {
  const r = RAMIRO[host];
  const rH = 560;
  const rW = (r.w / r.h) * rH;
  const outer = `M40 ${SH} V330 C40 150 210 70 400 70 C590 70 760 150 760 330 V${SH} Z`;
  const clip = `stage-inner-${useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
  const inner = `M96 ${SH} V340 C96 196 236 126 400 126 C564 126 704 196 704 340 V${SH} Z`;
  return (
    <svg className={className ?? styles.stage} viewBox={`0 0 ${SW} ${SH}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <g data-layer="proscenium">
        <path d={outer} transform="translate(14 12)" fill="var(--scene-plum-3)" />
        <path d={outer} fill="var(--scene-plum-2)" />
        <path d={`M40 ${SH} V330 C40 150 210 70 400 70 C300 84 150 150 70 300 V${SH} Z`} fill="var(--scene-plum-1)" />
        <clipPath id={clip}>
          <path d={inner} />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          <rect data-layer="backdrop" x={0} y={0} width={SW} height={SH} fill="var(--butter)" />
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x={96 + i * 72} y={0} width={36} height={SH} fill="var(--scene-butter-light)" />
          ))}
          <circle data-layer="spotlight" cx={PLAT.cx} cy={430} r={250} fill="var(--scene-sky)" />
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
        <Contact cx={PLAT.cx} cy={PLAT.cy + 8} rx={120} ry={16} fill="var(--scene-cream-3)" />
        {/* A victory lands with a celebration; a draw by lot with a shrug: the scales would not decide. */}
        <RamiroRig act={host} temper={host === 'victory' ? 'show' : 'watch'} look={1} talk={talk} cue={host === 'victory' ? { beat: 'celebrate', key: host, delay: 700 } : { beat: 'shrug', key: host, delay: 900 }} place={() => ({ x: PLAT.cx - rW / 2, y: PLAT.cy + 14 - rH, width: rW, height: rH })} />
      </g>

    </svg>
  );
}

export function Result({ session, now, room, moment }: { now: number; session: SessionView; room?: RoomView; moment?: string }) {
  const result = session.result!;
  const t = useT();
  const lang = useLang();
  const r = t.stage.result;
  const line = ramiroScene(lang, session, 'result', undefined, now);
  // After the result line, while people still look at the scores: an afterthought or two.
  const talk = useRamiroTalk({ pace: 'result-stage', pool: 'result', surface: 'stage', lang, scene: `result:${session.sessionId}:${lang}`, base: line, room: room?.code, outcome: result.technicalDraw || result.resolution?.method === 'final-draw' ? 'draw' : 'won', startIn: Math.max(0, result.finalizedAt + 1_300 - now), endsAt: Date.now() + session.timings.resultHold - (now - result.finalizedAt) - 3_000 });
  const performance = talk.performance;
  const bubbleDelay = performance === line ? 1300 : 100;
  const winner = result.winnerSeat !== null ? session.seats.find((s) => s.seat === result.winnerSeat) : undefined;
  const explanation = drawExplanation(session, t);
  const longName = winner && Array.from(winner.nickname).length > 10;
  const finalists = session.seats.filter(s => s.inPlay);
  const bestExtra = Math.max(...finalists.map(s => s.tiebreakScore));
  const tiedSeats = finalists.filter(s => s.tiebreakScore === bestExtra);
  const regularLead = Math.max(...session.seats.map(s => s.score));

  return (
    <section className={styles.result} data-lottery={explanation ? '' : undefined} data-draw={result.technicalDraw ? '' : undefined} aria-label={r.aria}>
      <RamiroStage host={explanation || !winner ? 'doubt' : 'victory'} talk={performance?.line ? { line: performance.line, delay: bubbleDelay + 120 } : null} />
      <div className={styles.copy}>
        <p className={styles.kicker}>{t.games[result.game].name}</p>
        {winner ? (
          <>
            {explanation && <p className={styles.explanation}>{explanation}</p>}
            <div className={styles.winner}>
              <Marker seat={winner.seat} size="100%" />
              <h1 className={`${styles.name} ${styles.pop}`} data-long={longName || undefined} aria-label={winner.nickname}>
                {explanation || longName ? winner.nickname : [...winner.nickname].map((ch, i) => (
                  <span key={i} aria-hidden="true" style={{ '--i': i, '--tilt': `${[-2, 1.5, -1, 2, -1.5][i % 5]}deg` } as CSSProperties}>{ch === ' ' ? '\u00a0' : ch}</span>
                ))}
              </h1>
            </div>
            <p className={styles.verdict}>{result.resolution ? t.competition[result.resolution.method] : r.won + (result.tiebreaksUsed ? r.inTiebreak(result.tiebreaksUsed) : '') + '.'}</p>
            <div className={styles.say}><Bubble intensity={performance?.intensity} eventId={performance?.id} line={performance?.line ?? ''} leaving={talk.leaving} tail="left" className={styles.bubble} delay={bubbleDelay} /></div>
          </>
        ) : (
          <>
            <h1 className={styles.name}>{r.draw}</h1>
            <p className={styles.verdict}>
              {r.drawText(listNames(tiedSeats.map((s) => s.nickname), t))}
            </p>
            <div className={styles.say}><Bubble intensity={performance?.intensity} eventId={performance?.id} line={performance?.line ?? ''} leaving={talk.leaving} tail="left" className={styles.bubble} delay={bubbleDelay} /></div>
          </>
        )}

        {/* What the table will argue about on the way out. The lottery already has its own explanation. */}
        {moment && !explanation && <p className={styles.moment}>{moment}</p>}
        <ol className={styles.scores} aria-label={r.final}>
          {session.seats.map((s) => (
            <li key={s.seat} className={styles.score} data-winner={s.seat === result.winnerSeat ? '' : undefined}>
              <Marker seat={s.seat} size="100%" />
              <span className={styles.scoreName}>{s.nickname}</span>
              <span className={styles.points}>
                {result.scores[s.seat as SeatIndex] ?? 0}
                {result.tiebreaksUsed > 0 && s.score === regularLead && result.tiebreakScores[s.seat as SeatIndex] !== undefined && (
                  <small>{r.extra(result.tiebreakScores[s.seat as SeatIndex] ?? 0)}</small>
                )}
              </span>
            </li>
          ))}
        </ol>
        {/* Nobody plays from here: another match starts when people choose it on their phones. */}
        <p className={styles.again} role="status">
          {room?.next?.seats.length ? r.back(listNames(room.next.seats.map((s) => s.nickname), t), room.next.seats.length) : r.again}
        </p>

      </div>
    </section>
  );
}
