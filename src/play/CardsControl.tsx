import { useT } from '../i18n/lang.tsx';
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
  const [guess, setGuess] = useState(() => phoneStorage.draft<string>(challenge.challengeId) ?? (you.pending as CardsAnswer | undefined)?.guess ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const committed = you.committed as CardsAnswer | undefined;
  const t = useT();

  // A reload keeps what was being typed; it never sends it.
  useEffect(() => {
    phoneStorage.setDraft(challenge.challengeId, guess || undefined);
  }, [challenge.challengeId, guess]);

  // What is written counts when time runs out, even without "done": send it as it settles.
  const acceptsDraft = session.phase === 'active' && !you.committed && !challenge.closed;
  useEffect(() => {
    if (!acceptsDraft) return;
    const id = window.setTimeout(() => {
      void send({ c: 'draft', challengeId: challenge.challengeId, payload: { guess: guess.trim() } });
    }, 300);
    return () => window.clearTimeout(id);
  }, [acceptsDraft, challenge.challengeId, guess, send]);

  const header = (
    <p className={styles.folio}>
      <span>{t.games.cards.name}</span>
      <span>{challenge.tiebreak ? t.round.tiebreak(challenge.number) : t.round.of(t.games.cards.unit, challenge.number, challenge.of)}</span>
    </p>
  );

  if (session.phase === 'preparing') return <Waiting header={header} title={t.cards.shuffling} />;

  if (session.phase === 'reveal' && data.reveal) {
    if (now < data.reveal.flipEndsAt) return <Waiting header={header} title={t.cards.flipping} />;
    const right = !!data.reveal.accepted[you.seat];
    return (
      <main className={styles.screen}>
        {header}
        {/* The card turned: the verb and its meaning, like its back on the stage. */}
        <div className={cards.turned}>
          <span className={cards.verbSmall} lang="es">{data.card.lemmaEs}</span>
          <span className={cards.meaning} lang="pt-BR">{data.reveal.canonicalPt}</span>
        </div>
        {t.meaningInPt && <p className={styles.quiet}>{t.meaningInPt}</p>}
        <RevealLine
          right={right}
          title={!committed ? t.cards.noGuess : right ? t.cards.right : t.cards.wrong}
          detail={committed ? t.cards.yourGuess(committed.guess) : t.cards.timeUp}
          points={you.lastPoints}
          seed={challenge.number}
        />
      </main>
    );
  }

  const started = !!challenge.startAt && now >= challenge.startAt;
  if (!started) return <Waiting header={header} title={t.cards.lookStage} detail={t.cards.appears} />;

  if (committed) {
    return (
      <main className={styles.screen}>
        {header}
        <p className={cards.verbLine} lang="es">{data.card.lemmaEs}</p>
        <Committed title={t.cards.committed} detail={t.cards.secret}>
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
          if (!reply.ok) setError((reply.code && t.reject[reply.code]) || t.cards.notAccepted);
        }}
      >
        {/* The same card as on the stage, held on its butter table. */}
        <div className={`${styles.field} ${cards.table}`} data-tone="butter">
          <div className={cards.card}>
            <span className={cards.question}>¿qué significa?</span>
            <span className={cards.verb} lang="es">{data.card.lemmaEs}</span>
          </div>
        </div>
        <div className={styles.clock}>
          <TimeLeft now={now} endsAt={challenge.deadlineAt!} total={session.timings.cardsGuess} label={t.cards.time} />
        </div>
        <div className={styles.inputGroup}>
          <label className={styles.label} htmlFor="guess">{t.cards.label}</label>
          <input
            id="guess"
            lang="pt-BR"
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
            {t.cards.help}{t.answersInPt ? ` ${t.answersInPt}` : ''}
          </p>
        </div>
        <div className={styles.actions}>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button type="submit" className={styles.primary} disabled={!clean || busy || closed}>
            {busy ? t.common.sending : t.cards.confirm}
          </button>
        </div>
      </form>
    </main>
  );
}
