import { Ramiro } from '../art/Ramiro.tsx';
import { GAMES } from '../copy.ts';
import type { SessionView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import { BancadaBoard } from './BancadaBoard.tsx';
import { CardsBoard } from './CardsBoard.tsx';
import { EyesBoard } from './EyesBoard.tsx';
import styles from './Match.module.css';
import { SeatRail } from './SeatRail.tsx';

/** Points each seat earned in the challenge being revealed, once the reveal is visible. */
export function revealedPoints(session: SessionView, now: number): Partial<Record<SeatIndex, number>> | undefined {
  const data = session.challenge?.data;
  if (session.phase !== 'reveal' || !data) return undefined;
  if (data.game === 'eyes' && data.reveal) {
    const r = data.reveal;
    return Object.fromEntries(Object.entries(r.answers).map(([seat, a]) => [seat, a === r.correct ? 1 : 0]));
  }
  if (data.game === 'bancada' && data.reveal) {
    return Object.fromEntries(Object.entries(data.reveal.correctSlots).map(([seat, slots]) => [seat, slots?.length ?? 0]));
  }
  if (data.game === 'cards' && data.reveal && now >= data.reveal.flipEndsAt) {
    return Object.fromEntries(Object.entries(data.reveal.accepted).map(([seat, ok]) => [seat, ok ? 1 : 0]));
  }
  return undefined;
}

function phaseLine(session: SessionView, now: number): { label: string; endsAt?: number; total?: number } {
  const challenge = session.challenge!;
  const data = challenge.data;
  const t = session.timings;
  if (session.phase === 'preparing') return { label: 'preparando o desafio' };
  if (session.phase === 'reveal') return { label: 'revelação' };
  if (!challenge.startAt || now < challenge.startAt) return { label: 'vai começar' };
  if (data.game === 'eyes') {
    if (now < data.observeEndsAt) return { label: 'observem os três doces', endsAt: data.observeEndsAt, total: t.eyesObserve };
    if (now < data.changeEndsAt) return { label: 'algo está mudando…' };
    return { label: 'qual doce mudou? respondam no celular', endsAt: challenge.deadlineAt, total: t.eyesAnswer };
  }
  if (data.game === 'bancada') return { label: 'montem igual no celular', endsAt: challenge.deadlineAt, total: t.bancadaAssemble };
  return { label: 'o que significa? respondam no celular', endsAt: challenge.deadlineAt, total: t.cardsGuess };
}

export function Match({ session, now }: { session: SessionView; now: number }) {
  const challenge = session.challenge;
  const game = session.game!;
  const copy = GAMES[game];
  if (!challenge) return null;
  const line = phaseLine(session, now);
  const leadIn = session.phase === 'active' && challenge.startAt && now < challenge.startAt ? Math.ceil((challenge.startAt - now) / 1000) : 0;
  const waiting = session.phase === 'preparing';

  return (
    <section className={styles.match} data-surface={copy.surface} aria-label={copy.name}>
      <header className={styles.bar}>
        <div className={styles.where}>
          <span className={styles.game}>{copy.name}</span>
          <span className={styles.round}>
            {challenge.tiebreak ? `desempate ${challenge.number} de até ${challenge.of}` : `${game === 'bancada' ? 'montagem' : game === 'cards' ? 'carta' : 'desafio'} ${challenge.number} de ${challenge.of}`}
            {challenge.mode === 'replacement' && ' · substituto'}
          </span>
        </div>
        <p className={styles.phase} aria-live="polite">{line.label}</p>
        <div className={styles.time}>
          {line.endsAt && line.total ? <TimeLeft now={now} endsAt={line.endsAt} total={line.total} label={line.label} /> : null}
        </div>
      </header>

      <div className={styles.body}>
        {!waiting && challenge.data.game === 'eyes' && <EyesBoard session={session} now={now} />}
        {!waiting && challenge.data.game === 'bancada' && <BancadaBoard session={session} />}
        {!waiting && challenge.data.game === 'cards' && <CardsBoard session={session} now={now} />}
        {waiting && (
          <div className={styles.waiting}>
            <Ramiro act="wait" className={styles.waitRamiro} />
            <p className={styles.waitText}>
              {session.stageLoading ? 'Preparando o palco…' : 'Esperando todos os celulares carregarem o desafio.'}
            </p>
          </div>
        )}
      </div>

      {leadIn > 0 && (
        <div className={styles.leadIn} aria-live="assertive">
          <span key={leadIn} className={styles.leadNumber}>{leadIn}</span>
        </div>
      )}

      <SeatRail session={session} mode="match" points={revealedPoints(session, now)} />
    </section>
  );
}
