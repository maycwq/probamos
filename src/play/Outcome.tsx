import { Marker } from '../art/Marker.tsx';
import { Wordmark } from '../art/Wordmark.tsx';
import { ENDED_REASON, GAMES, listNames } from '../copy.ts';
import type { Reset, SessionView, YouView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import { pauseCopy } from '../stage/Pause.tsx';
import { Waiting } from './common.tsx';
import out from './Outcome.module.css';
import styles from './phone.module.css';

export function Spectating({ session }: { session: SessionView }) {
  const leaders = session.seats.filter((s) => s.inPlay).map((s) => s.nickname);
  return <Waiting title={`Desempate entre ${listNames(leaders)}.`} detail="Você ficou fora desta parte. Acompanhe pelo palco: o resultado aparece aqui no fim." />;
}

export function Paused({ session, now }: { session: SessionView; now: number }) {
  const { reason, kept, next } = pauseCopy(session, now);
  return (
    <main className={styles.screen}>
      <div role="status" className={out.pause}>
        <h1 className={styles.title}>Partida pausada.</h1>
        <p className={styles.text}><strong>{reason}</strong></p>
        <p className={styles.text}>{kept}</p>
        <p className={styles.text}>{next}</p>
      </div>
    </main>
  );
}

export function Result({ session, you }: { session: SessionView; you: YouView }) {
  const result = session.result!;
  const award = session.award;
  const iWon = result.winnerSeat === you.seat;
  const winner = session.seats.find((s) => s.seat === result.winnerSeat);
  const myScore = result.scores[you.seat as SeatIndex] ?? 0;

  if (iWon && award?.status === 'pending') {
    return (
      <main className={styles.screen}>
        <p className={styles.kicker}>{GAMES[result.game].name}</p>
        <h1 className={styles.title}>Você venceu.</h1>
        <section className={out.claim} aria-labelledby="claim-title">
          <h2 id="claim-title" className={out.claimTitle}>Mostre esta tela para a equipe da barraca.</h2>
          <div className={out.claimId}>
            <Marker seat={you.seat} size={56} />
            <span className={out.claimName}>{you.nickname}</span>
          </div>
          <p className={out.claimLabel}>código de conferência</p>
          <p className={out.code} aria-label={award.checkCode.split('').join(' ')}>{award.checkCode}</p>
          <p className={styles.quiet}>O mesmo código está na tela da equipe. Uma captura de tela não vale: a equipe confere neste celular.</p>
        </section>
      </main>
    );
  }

  let title: string;
  let detail: string;
  if (result.technicalDraw) {
    title = 'Empate técnico.';
    detail = 'Depois de três desempates ninguém se separou. Sem vencedor nesta rodada.';
  } else if (iWon) {
    title = 'Você venceu.';
    detail =
      award?.status === 'delivered' ? 'Alfajor entregue. Bom proveito.'
      : award?.status === 'declined' ? 'A vitória fica registrada. A equipe explicou por que o prêmio não pôde ser entregue.'
      : session.prize.mode === 'unprized' ? 'Esta rodada não tinha prêmio, mas a vitória fica registrada.'
      : 'A vitória fica registrada.';
  } else {
    title = `${winner?.nickname ?? ''} venceu.`;
    detail = `Você fez ${myScore} ${myScore === 1 ? 'ponto' : 'pontos'}.`;
  }

  return (
    <main className={styles.screen}>
      <p className={styles.kicker}>{GAMES[result.game].name}</p>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.text}>{detail}</p>
      <ol className={out.scores} aria-label="placar final">
        {session.seats.map((s) => (
          <li key={s.seat}>
            <Marker seat={s.seat} size={32} />
            <span className={out.scoreName}>{s.nickname}{s.seat === you.seat ? ' (você)' : ''}</span>
            <span className={out.scorePoints}>{result.scores[s.seat as SeatIndex] ?? 0}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}

/** After the seat ends, the phone keeps nothing and says it is free for the next person. */
export function Ended({ ending, onAgain }: { ending: { reason: Reset['reason']; ended?: Reset['ended']; last?: SessionView }; onAgain: () => void }) {
  const last = ending.last;
  let title = 'Obrigado por jogar.';
  let detail = 'Este celular já está livre para a próxima pessoa.';
  if (ending.reason === 'replaced') {
    title = 'Seu lugar foi para outro celular.';
    detail = 'A equipe passou sua vaga para outro aparelho. Este aqui não guarda mais nada.';
  } else if (ending.ended && ending.ended !== 'closed') {
    title = 'Rodada encerrada.';
    detail = `${ENDED_REASON[ending.ended] ?? ''} Este celular já está livre.`;
  } else if (ending.reason === 'removed' || (!ending.ended && last && ['lobby', 'voting', 'ready'].includes(last.phase))) {
    title = 'Você saiu da rodada.';
    detail = 'Seu lugar ficou livre. Este celular não guarda mais nada desta rodada.';
  }
  return (
    <div className={styles.phone}>
      <header className={out.brand}>
        <Wordmark className={out.mark} />
      </header>
      <main className={styles.screen}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.text}>{detail}</p>
        <p className={styles.quiet}>Para jogar de novo, leia o QR do palco quando a próxima rodada abrir.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={onAgain}>
            digitar um código
          </button>
        </div>
      </main>
    </div>
  );
}

