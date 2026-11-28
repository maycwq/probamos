import { useState } from 'react';
import type { Command, EyesAnswer, EyesPublic, Reply, SessionView, YouView } from '../shared/protocol.ts';
import { SWEETS } from '../shared/sweets.ts';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import { Committed, RevealLine, Waiting } from './common.tsx';
import controls from './EyesControl.module.css';
import styles from './phone.module.css';

/**
 * Phones never show the sweets: comparing the stage with a picture in the hand
 * would turn observation into a lookup. Positions follow the stage, left to right.
 */
export function EyesControl({ session, you, now, send }: { session: SessionView; you: YouView; now: number; send: (c: Command) => Promise<Reply> }) {
  const challenge = session.challenge!;
  const data = challenge.data as EyesPublic;
  const [selected, setSelected] = useState<0 | 1 | 2 | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const committed = you.committed as EyesAnswer | undefined;
  const header = (
    <p className={styles.kicker}>
      ojos de confitero · {challenge.tiebreak ? `desempate ${challenge.number}` : `desafio ${challenge.number} de ${challenge.of}`}
    </p>
  );

  if (session.phase === 'preparing') return <Waiting header={header} title="Preparando o próximo desafio…" />;

  if (session.phase === 'reveal' && data.reveal) {
    const mine = data.reveal.answers[you.seat];
    const right = mine === data.reveal.correct;
    return (
      <main className={styles.screen}>
        {header}
        <RevealLine
          right={right}
          title={mine === null || mine === undefined ? 'Sem resposta desta vez.' : right ? 'Você acertou.' : 'Não foi dessa vez.'}
          detail={`Mudou o doce da posição ${data.reveal.correct + 1}: ${SWEETS[data.sweets[data.reveal.correct]].name}.`}
          points={you.lastPoints}
        />
      </main>
    );
  }

  const started = !!challenge.startAt && now >= challenge.startAt;
  const answering = started && now >= data.changeEndsAt;

  if (!answering) {
    const changing = started && now >= data.observeEndsAt;
    return (
      <Waiting
        header={header}
        title={!started ? 'Olhe para o palco.' : changing ? 'Algo está mudando…' : 'Observe os três doces no palco.'}
        detail={!started ? 'Os doces aparecem quando a contagem acabar.' : changing ? 'Daqui a pouco você aponta qual mudou.' : 'Guarde bem cada um.'}
        time={started && !changing ? { now, endsAt: data.observeEndsAt, total: session.timings.eyesObserve, label: 'observação' } : undefined}
      />
    );
  }

  if (committed) {
    return (
      <main className={styles.screen}>
        {header}
        <Committed
          title={`Posição ${committed.position + 1} registrada.`}
          receipt={you.receipt}
          detail="Sua resposta está travada. O palco revela quando todos responderem ou o tempo acabar."
        />
      </main>
    );
  }

  const closed = challenge.closed || (challenge.deadlineAt !== undefined && now > challenge.deadlineAt);

  return (
    <main className={styles.screen}>
      {header}
      <h1 className={styles.titleSmall}>Qual doce mudou?</h1>
      <TimeLeft now={now} endsAt={challenge.deadlineAt!} total={session.timings.eyesAnswer} label="resposta" />
      <div className={controls.positions} role="radiogroup" aria-label="posição do doce que mudou">
        {data.sweets.map((sweet, i) => {
          const position = i as 0 | 1 | 2;
          return (
            <button
              key={position}
              type="button"
              role="radio"
              aria-checked={selected === position}
              className={controls.position}
              disabled={closed || busy}
              onClick={() => setSelected(position)}
            >
              <span className={controls.number}>{position + 1}</span>
              <span className={controls.name}>{SWEETS[sweet].name}</span>
            </button>
          );
        })}
      </div>
      <p className={styles.quiet}>{GAMES_HINT}</p>
      <div className={styles.actions}>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button
          type="button"
          className={styles.primary}
          disabled={selected === null || closed || busy}
          onClick={async () => {
            if (selected === null) return;
            setBusy(true);
            const reply = await send({ c: 'commit', challengeId: challenge.challengeId, payload: { position: selected } });
            setBusy(false);
            if (!reply.ok) setError(reply.message ?? 'A resposta não foi aceita.');
          }}
        >
          {busy ? 'enviando…' : selected === null ? 'escolha uma posição' : `confirmar a posição ${selected + 1}`}
        </button>
      </div>
    </main>
  );
}

const GAMES_HINT = 'Pode trocar de posição antes de confirmar. Depois de confirmar, não muda mais.';
