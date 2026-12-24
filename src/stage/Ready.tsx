import { ramiroScene } from '../i18n/ramiro.ts';
import { Bubble } from '../ui/Speech.tsx';
import { useLang, useT } from '../i18n/lang.tsx';
import type { Dict } from '../i18n/ui.ts';
import type { RamiroAct } from '../art/Ramiro.tsx';
import { RamiroRig } from '../art/ramiro/RamiroRig.tsx';
import { ClocheArt } from '../art/scene/Cloche.tsx';
import { Awning, Jar, WallShelf } from '../art/scene/parts.tsx';
import { PedestalArt } from '../art/scene/Pedestal.tsx';
import { Bowl, CardPile, Contact, TilePattern, TrailingPlant, UtensilPot } from '../art/scene/room.tsx';
import { GAME_SURFACE } from '../copy.ts';
import type { SessionView } from '../shared/protocol.ts';
import type { GameId } from '../shared/rules.ts';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import styles from './Ready.module.css';
import { SeatRail } from './SeatRail.tsx';

const HOST: Record<GameId, { act: RamiroAct; side: 'left' | 'right' }> = {
  eyes: { act: 'hint', side: 'right' },
  bancada: { act: 'focus', side: 'left' },
  cards: { act: 'idea', side: 'right' },
};

export function voteSummary(session: SessionView, t: Dict): string {
  const vote = session.vote;
  if (!vote?.closed || !vote.tally || !vote.selected) return '';
  if (vote.eligible.length === 1) return t.stage.ready.only;
  const votes = vote.tally[vote.selected];
  if (vote.drawn) return votes === 0 ? t.stage.ready.none : t.stage.ready.tie(votes);
  return t.stage.ready.votes(votes, session.seats.length);
}

/** What each act has on its wall and on its counter. Never a sweet that could be read as a hint. */
function Backdrop({ game }: { game: GameId }) {
  return (
    <svg className={styles.wall} viewBox="0 0 1600 580" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {game === 'eyes' && (
        <g data-layer="wall / arches" fill="var(--scene-lilac-light)">
          {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${-20 + i * 240} 600 V250 a100 100 0 0 1 200 0 V600 Z`} />)}
        </g>
      )}
      {game === 'bancada' && (
        <>
          <defs><TilePattern id="act-tile" tile="var(--moss)" grout="var(--scene-moss-shade)" light="var(--scene-moss-light)" w={96} h={46} /></defs>
          <rect y={330} width={1600} height={260} fill="url(#act-tile)" />
          <rect y={318} width={1600} height={14} fill="var(--scene-moss-light)" />
          <WallShelf x={1150} y={236} width={320} />
          <Jar x={1215} bottom={238} width={66} height={84} />
          <Jar x={1300} bottom={238} width={54} height={66} />
          <TrailingPlant x={1400} bottom={238} scale={0.9} trail={70} />
        </>
      )}
      {game === 'cards' && (
        <g data-layer="wall / stripes" fill="var(--scene-butter-light)">
          {Array.from({ length: 14 }, (_, i) => <rect key={i} x={-20 + i * 120} width={60} height={600} />)}
        </g>
      )}
    </svg>
  );
}

function CounterProps({ game }: { game: GameId }) {
  return (
    <svg className={styles.props} viewBox="0 0 300 260" aria-hidden="true">
      {game === 'eyes' && (
        <>
          <Contact cx={166} cy={250} rx={120} ry={8} fill="var(--scene-wood-3)" />
          <svg x={50} y={186} width={200} height={72} viewBox="0 0 200 72"><PedestalArt /></svg>
          <g className={styles.lid}><svg x={56} y={36} width={188} height={170} viewBox="0 0 200 180"><ClocheArt label="¿?" /></svg></g>
        </>
      )}
      {game === 'bancada' && (
        <>
          <Contact cx={230} cy={252} rx={60} ry={7} fill="var(--scene-wood-3)" />
          <UtensilPot x={224} bottom={254} scale={1.1} />
          <Contact cx={88} cy={252} rx={82} ry={8} fill="var(--scene-wood-3)" />
          <Bowl cx={82} bottom={256} width={160} />
        </>
      )}
      {game === 'cards' && (
        <>
          <Contact cx={150} cy={254} rx={110} ry={8} fill="var(--scene-wood-3)" />
          <CardPile cx={150} bottom={258} width={200} />
          <g transform="translate(0 -22)"><CardPile cx={146} bottom={258} width={200} /></g>
        </>
      )}
    </svg>
  );
}

/** The act opens: the whole name on the wall, Ramiro behind his counter, how it is played on the front of it. */
export function Ready({ session, now }: { session: SessionView; now: number }) {
  const game = session.game!;
  const t = useT();
  const lang = useLang();
  const copy = t.games[game];
  const host = HOST[game];
  const performance = ramiroScene(lang, session, 'choice');
  const rounds = session.rounds ?? 0;
  const tone = GAME_SURFACE[game];
  return (
    <section className={styles.ready} data-surface={tone} data-side={host.side} aria-label={t.stage.ready.aria}>
      <div className={styles.room}>
        <Backdrop game={game} />
        <RamiroRig act={performance?.act ?? host.act} temper="lively" look={host.side === 'left' ? 1 : -1} talk={performance?.line ? { line: performance.line, delay: 1500 } : null} className={styles.ramiro} />
      </div>
      <svg className={styles.awning} viewBox="0 0 1600 90" preserveAspectRatio="none" aria-hidden="true">
        <g transform="translate(0 12)"><Awning x={-20} y={0} width={1640} height={48} stripes={23} shadow={`var(--scene-${tone}-shade)`} /></g>
        <Awning x={-20} y={0} width={1640} height={46} stripes={23} />
      </svg>
      <div className={styles.copy}>
        <p className={styles.kicker}>{voteSummary(session, t)}</p>
        <h1 className={styles.name} data-long={copy.name.length > 18 ? '' : undefined}>{copy.name}</h1>
      </div>
      <Bubble intensity={performance?.intensity} eventId={performance?.id} line={performance?.line ?? ''} tail={host.side === 'left' ? 'left' : 'right'} className={styles.bubble} delay={1500} />
      <div className={styles.counter}>
        <CounterProps game={game} />
        <div className={styles.how}>
          <p className={styles.rule}>{copy.rule}</p>
          <p className={styles.scoring}>
            {copy.rounds(rounds)} · {copy.scoring}
            {session.extraLimit && <><br />{t.competition.policy(session.extraLimit)}</>}
          </p>
        </div>
        <div className={styles.confirm}>
          <p className={styles.confirmText}>{session.phase === 'preparing' ? t.stage.match.phonesLoading : t.stage.ready.confirm}</p>
          {session.phase === 'ready' && session.readyDeadlineAt && (
            <TimeLeft tone="cream" now={now} endsAt={session.readyDeadlineAt} total={session.timings.introHold} label={t.stage.ready.time} />
          )}
        </div>
      </div>
      <SeatRail session={session} mode="ready" />
    </section>
  );
}
