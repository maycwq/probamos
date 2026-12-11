import { ramiroScene } from '../i18n/ramiro.ts';
import { Bubble } from '../ui/Speech.tsx';
import { useLang, useT } from '../i18n/lang.tsx';
import type { Dict } from '../i18n/ui.ts';
import type { RamiroAct } from '../art/Ramiro.tsx';
import { RamiroRig } from '../art/ramiro/RamiroRig.tsx';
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

export function Ready({ session, now }: { session: SessionView; now: number }) {
  const game = session.game!;
  const t = useT();
  const lang = useLang();
  const copy = t.games[game];
  const host = HOST[game];
  const performance = ramiroScene(lang, session, 'choice');
  const rounds = session.rounds ?? 0;
  return (
    <section className={styles.ready} data-surface={GAME_SURFACE[game]} data-side={host.side} aria-label={t.stage.ready.aria}>
      <RamiroRig act={performance?.act ?? host.act} temper="lively" look={host.side === 'left' ? 1 : -1} talk={performance?.line ? { line: performance.line, delay: 1000 } : null} className={styles.ramiro} />
      <div className={styles.copy}>
        <p className={styles.kicker}>{voteSummary(session, t)}</p>
        <h1 className={styles.name} data-long={copy.name.length > 18 ? '' : undefined}>{copy.name}</h1>
        <Bubble intensity={performance?.intensity} eventId={performance?.id} line={performance?.line ?? ''} tail={host.side === 'left' ? 'left' : 'right'} className={styles.bubble} delay={1000} />
        <p className={styles.rule}>{copy.rule}</p>
        <p className={styles.scoring}>
          {copy.rounds(rounds)} · {copy.scoring}
          {session.extraLimit && <><br />{t.competition.policy(session.extraLimit)}</>}
        </p>
        <div className={styles.confirm}>
          <p className={styles.confirmText}>{t.stage.ready.confirm}</p>
          {session.readyDeadlineAt && (
            <TimeLeft now={now} endsAt={session.readyDeadlineAt} total={session.timings.introHold} label={t.stage.ready.time} />
          )}
        </div>
      </div>
      <SeatRail session={session} mode="ready" />
    </section>
  );
}
