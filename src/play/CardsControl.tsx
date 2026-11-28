import { useEffect, useState } from 'react';
import { phoneStorage } from '../net/storage.ts';
import { sanitizeGuessInput } from '../shared/guess.ts';
import type { CardsAnswer, CardsPublic, Command, Reply, SessionView, YouView } from '../shared/protocol.ts';
import { GUESS_MAX_LENGTH } from '../shared/rules.ts';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import cards from './CardsControl.module.css';
import { Committed, RevealLine, Waiting } from './common.tsx';
import styles from './phone.module.css';

export function CardsControl({ session, you, now, send }: { session: SessionView; you: YouView; now: number; send: (c: Command) => Promise<Reply> }) {
  const challenge = session.challenge!;
  const data = challenge.data as CardsPublic;
  const [guess, setGuess] = useState(() => phoneStorage.draft<string>(challenge.challengeId) ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const committed = you.committed as CardsAnswer | undefined;

  // A reload keeps what was being typed; it never sends it.
  useEffect(() => {
    phoneStorage.setDraft(challenge.challengeId, guess || undefined);
  }, [challenge.challengeId, guess]);

  const header = (
    <p className={styles.kicker}>
      cartas de verbos culinários · {challenge.tiebreak ? `desempate ${challenge.number}` : `carta ${challenge.number} de ${challenge.of}`}
    </p>
  );

  if (session.phase === 'preparing') return <Waiting header={header} title="Embaralhando a próxima carta…" />;

  if (session.phase === 'reveal' && data.reveal) {
    if (now < data.reveal.flipEndsAt) return <Waiting header={header} title="Virando a carta no palco…" />;
    const right = !!data.reveal.accepted[you.seat];
    return (
      <main className={styles.screen}>
        {header}
        <div className={cards.verbSmall} lang="es">{data.card.lemmaEs}</div>
        <p className={cards.meaning}>{data.reveal.canonicalPt}</p>
        <RevealLine
          right={right}
          title={!committed ? 'Sem palpite desta vez.' : right ? 'Você descobriu.' : 'Não foi dessa vez.'}
          detail={committed ? `Seu palpite: “${committed.guess}”.` : 'O tempo acabou antes da confirmação.'}
          points={you.lastPoints}
        />
      </main>
    );
  }

  const started = !!challenge.startAt && now >= challenge.startAt;
  if (!started) return <Waiting header={header} title="Olhe para o palco." detail="A carta aparece quando a contagem acabar." />;

  if (committed) {
    return (
      <main className={styles.screen}>
        {header}
        <div className={cards.verbSmall} lang="es">{data.card.lemmaEs}</div>
        <Committed title="Palpite registrado." receipt={you.receipt} detail="Ele fica secreto até a carta virar no palco.">
          <p className={cards.yourGuess}>“{committed.guess}”</p>
        </Committed>
      </main>
    );
  }

  const closed = challenge.closed || (challenge.deadlineAt !== undefined && now > challenge.deadlineAt);
  const clean = guess.trim();

  return (
    <main className={styles.screen}>
      {header}
      <form
        className={cards.form}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!clean || busy || closed) return;
          setBusy(true);
          const reply = await send({ c: 'commit', challengeId: challenge.challengeId, payload: { guess: clean } });
          setBusy(false);
          if (!reply.ok) setError(reply.message ?? 'O palpite não foi aceito.');
        }}
      >
        <div className={cards.card}>
          <span className={cards.question}>¿qué significa?</span>
          <span className={cards.verb} lang="es">{data.card.lemmaEs}</span>
        </div>
        <TimeLeft now={now} endsAt={challenge.deadlineAt!} total={session.timings.cardsGuess} label="palpite" />
        <div className={styles.field}>
          <label className={styles.label} htmlFor="guess">seu palpite, em português</label>
          <input
            id="guess"
            className={styles.input}
            value={guess}
            onChange={(e) => setGuess(sanitizeGuessInput(e.target.value))}
            maxLength={GUESS_MAX_LENGTH}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="done"
            disabled={closed}
            aria-describedby="guess-help"
          />
          <p id="guess-help" className={styles.quiet}>
            Uma palavra ou expressão curta. Dá para editar até confirmar.
          </p>
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button type="submit" className={styles.primary} disabled={!clean || busy || closed}>
          {busy ? 'enviando…' : 'confirmar palpite'}
        </button>
      </form>
    </main>
  );
}
