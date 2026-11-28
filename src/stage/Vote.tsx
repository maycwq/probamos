import { Sweet } from '../art/Sweet.tsx';
import { GAMES } from '../copy.ts';
import type { SessionView } from '../shared/protocol.ts';
import { GAME_IDS, type GameId } from '../shared/rules.ts';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import { SeatRail } from './SeatRail.tsx';
import styles from './Vote.module.css';

/** Each game carries its own object into the vote: sweets to watch, a tray to fill, a card to turn. */
export function GameEmblem({ game, className }: { game: GameId; className?: string }) {
  if (game === 'eyes') {
    return (
      <div className={`${styles.emblem} ${styles.eyes} ${className ?? ''}`} aria-hidden="true">
        <Sweet id="maicena" decorative />
        <Sweet id="chocolate" decorative />
        <Sweet id="king-kong" decorative />
      </div>
    );
  }
  if (game === 'bancada') {
    return (
      <div className={`${styles.emblem} ${styles.bancada} ${className ?? ''}`} aria-hidden="true">
        <Sweet id="hojarasca" decorative />
        <Sweet id="churin" decorative />
        <Sweet id="principe" decorative />
      </div>
    );
  }
  return (
    <div className={`${styles.emblem} ${styles.cards} ${className ?? ''}`} aria-hidden="true">
      <span className={styles.cardBack} />
      <span className={styles.card}>amasar</span>
    </div>
  );
}

export function Vote({ session, now }: { session: SessionView; now: number }) {
  const vote = session.vote!;
  return (
    <section className={styles.vote} aria-label="votação">
      <header className={styles.header}>
        <h1 className={styles.title}>Escolham o jogo no celular.</h1>
        <div className={styles.time}>
          <TimeLeft now={now} endsAt={vote.deadlineAt} total={session.timings.voteWindow} label="votação" />
        </div>
      </header>
      <ul className={styles.bands}>
        {GAME_IDS.map((game) => {
          const copy = GAMES[game];
          const eligible = vote.eligible.includes(game);
          return (
            <li key={game} className={styles.band} data-surface={copy.surface} data-off={eligible ? undefined : ''}>
              <GameEmblem game={game} />
              <div className={styles.bandText}>
                <span className={styles.verb}>{copy.verb}</span>
                <h2 className={styles.name}>{copy.name}</h2>
                {!eligible && <span className={styles.off}>em preparação</span>}
              </div>
            </li>
          );
        })}
      </ul>
      <SeatRail session={session} mode="vote" />
    </section>
  );
}
