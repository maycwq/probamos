import { Marker } from '../art/Marker.tsx';
import { Ramiro } from '../art/Ramiro.tsx';
import { GAMES, listNames } from '../copy.ts';
import type { SessionView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import styles from './Result.module.css';

export function Result({ session }: { session: SessionView }) {
  const result = session.result!;
  const winner = result.winnerSeat !== null ? session.seats.find((s) => s.seat === result.winnerSeat) : undefined;
  const award = session.award;
  const tiedSeats = result.technicalDraw
    ? session.seats.filter((s) => (result.tiebreakScores[s.seat as SeatIndex] ?? -1) === Math.max(...Object.values(result.tiebreakScores).map((v) => v ?? 0)))
    : [];

  return (
    <section className={styles.result} data-draw={result.technicalDraw ? '' : undefined} aria-label="resultado">
      <Ramiro act={winner ? 'victory' : 'doubt'} className={styles.ramiro} />
      <div className={styles.copy}>
        <p className={styles.kicker}>{GAMES[result.game].name}</p>
        {winner ? (
          <>
            <div className={styles.winner}>
              <Marker seat={winner.seat} size="100%" />
              <h1 className={styles.name}>{winner.nickname}</h1>
            </div>
            <p className={styles.verdict}>venceu{result.tiebreaksUsed ? ` no ${result.tiebreaksUsed}º desempate` : ''}.</p>
          </>
        ) : (
          <>
            <h1 className={styles.name}>empate técnico</h1>
            <p className={styles.verdict}>
              {listNames(tiedSeats.map((s) => s.nickname))} seguiram empatados depois de três desempates. Sem vencedor nesta rodada.
            </p>
          </>
        )}

        <ol className={styles.scores} aria-label="placar final">
          {session.seats.map((s) => (
            <li key={s.seat} className={styles.score} data-winner={s.seat === result.winnerSeat ? '' : undefined}>
              <Marker seat={s.seat} size="100%" />
              <span className={styles.scoreName}>{s.nickname}</span>
              <span className={styles.points}>
                {result.scores[s.seat as SeatIndex] ?? 0}
                {result.tiebreaksUsed > 0 && result.tiebreakScores[s.seat as SeatIndex] !== undefined && (
                  <small> + {result.tiebreakScores[s.seat as SeatIndex]} extra</small>
                )}
              </span>
            </li>
          ))}
        </ol>

        {winner && award?.status === 'pending' && (
          <div className={styles.award}>
            <p className={styles.awardTitle}>Um alfajor de maicena para {winner.nickname}.</p>
            <p className={styles.awardText}>
              A equipe confere o código <strong>{award.checkCode}</strong> no celular de quem venceu.
            </p>
          </div>
        )}
        {winner && session.prize.mode === 'unprized' && <p className={styles.note}>Rodada sem prêmio, mas a vitória fica registrada.</p>}
      </div>
    </section>
  );
}
