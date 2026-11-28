import { Ramiro, type RamiroAct } from '../art/Ramiro.tsx';
import { GAMES } from '../copy.ts';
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

export function voteSummary(session: SessionView): string {
  const vote = session.vote;
  if (!vote?.tally || !vote.selected) return '';
  const votes = vote.tally[vote.selected];
  if (vote.drawn) return votes === 0 ? 'Ninguém votou: o servidor sorteou entre os três.' : `Empate com ${votes} ${votes === 1 ? 'voto' : 'votos'}: sorteio entre os empatados.`;
  return `${votes} de ${session.seats.length} votos.`;
}

export function Ready({ session, now }: { session: SessionView; now: number }) {
  const game = session.game!;
  const copy = GAMES[game];
  const host = HOST[game];
  const rounds = session.rounds ?? 0;
  return (
    <section className={styles.ready} data-surface={copy.surface} data-side={host.side} aria-label="prontos">
      <Ramiro act={host.act} className={styles.ramiro} />
      <div className={styles.copy}>
        <p className={styles.kicker}>{voteSummary(session)}</p>
        <h1 className={styles.name}>{copy.name}</h1>
        <p className={styles.rule}>{copy.rule}</p>
        <p className={styles.scoring}>
          {copy.rounds(rounds)} · {copy.scoring}
        </p>
        <div className={styles.confirm}>
          <p className={styles.confirmText}>Confirmem no celular que estão prontos.</p>
          {session.readyDeadlineAt && (
            <TimeLeft now={now} endsAt={session.readyDeadlineAt} total={session.timings.readyTimeout} label="confirmação" />
          )}
        </div>
      </div>
      <SeatRail session={session} mode="ready" />
    </section>
  );
}
