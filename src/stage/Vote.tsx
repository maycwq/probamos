import { RamiroRig } from '../art/ramiro/RamiroRig.tsx';
import { Awning } from '../art/scene/parts.tsx';
import { GameWindow } from '../art/scene/GameWindow.tsx';
import { GAME_SURFACE } from '../copy.ts';
import { useLang, useT } from '../i18n/lang.tsx';
import { ramiroScene } from '../i18n/ramiro.ts';
import type { SessionView } from '../shared/protocol.ts';
import { GAME_IDS } from '../shared/rules.ts';
import { Bubble } from '../ui/Speech.tsx';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import { SeatRail } from './SeatRail.tsx';
import styles from './Vote.module.css';

/** The shop from the street: a sign, one long awning, three windows playing, and Ramiro at the door. */
export function Vote({ session, now }: { session: SessionView; now: number }) {
  const vote = session.vote!;
  const t = useT();
  const lang = useLang();
  const host = ramiroScene(lang, session, 'voting');
  return (
    <section className={styles.vote} aria-label={t.stage.vote.aria}>
      <header className={styles.sign}>
        <h1 className={styles.title}>{t.stage.vote.title}</h1>
        <div className={styles.time}>
          <TimeLeft tone="cream" now={now} endsAt={vote.deadlineAt} total={session.timings.voteWindow} label={t.stage.vote.time} />
        </div>
      </header>
      <svg className={styles.awning} viewBox="0 0 1600 104" preserveAspectRatio="none" aria-hidden="true">
        <g transform="translate(0 12)"><Awning x={-20} y={0} width={1640} height={66} stripes={27} shadow="var(--scene-cream-3)" /></g>
        <Awning x={-20} y={0} width={1640} height={62} stripes={27} />
      </svg>
      <ul className={styles.windows}>
        {GAME_IDS.map((game) => {
          const copy = t.games[game];
          const eligible = vote.eligible.includes(game);
          return (
            <li key={game} className={styles.window} data-surface={GAME_SURFACE[game]} data-off={eligible ? undefined : ''}>
              <div className={styles.glass}><GameWindow game={game} live={eligible} /></div>
              <div className={styles.label}>
                {!eligible && <span className={styles.off}>{t.stage.vote.off}</span>}
                <h2 className={styles.name}>{copy.name}</h2>
                <p className={styles.description}>{copy.rule}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <div className={styles.door}>
        <svg className={styles.doorway} viewBox="0 0 340 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <path d="M20 600 V170 a150 150 0 0 1 300 0 V600 Z" fill="var(--scene-wood-3)" />
          <path d="M34 600 V172 a136 136 0 0 1 272 0 V600 Z" fill="var(--rose)" />
          <path d="M56 420 V176 a114 114 0 0 1 228 0 V420 Z" fill="var(--scene-sky)" />
          <path d="M56 420 V300 L190 80 a114 114 0 0 1 50 14 L56 396 Z" fill="var(--scene-sky-sun)" />
          <rect x={56} y={446} width={228} height={130} rx={10} fill="var(--scene-plum-1)" />
        </svg>
        <RamiroRig act={host?.act ?? 'welcome'} temper="lively" look={-1} talk={host?.line ? { line: host.line, delay: 900 } : null} className={styles.ramiro} />
        <Bubble line={host?.line ?? ''} eventId={host?.id} intensity={host?.intensity} tail="down" className={styles.bubble} delay={900} />
      </div>
      <SeatRail session={session} mode="vote" />
    </section>
  );
}
