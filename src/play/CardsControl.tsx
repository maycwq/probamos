import { CardIllustration } from '../art/CardIllustration.tsx';
import type { CSSProperties } from 'react';
import { useDraft } from '../net/useDraft.ts';
import { DraftStatus } from './DraftStatus.tsx';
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
  const [guess, setGuess] = useState(() => phoneStorage.draft<string>(challenge.challengeId) ?? (you.pending && 'guess' in you.pending ? you.pending.guess : undefined) ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const committed = you.committed as CardsAnswer | undefined;
  const passed = committed && 'pass' in committed;
  const t = useT();

  // Restore local edits after a reload. Only a private referee receipt confirms delivery.
  useEffect(() => {
    phoneStorage.setDraft(challenge.challengeId, guess);
  }, [challenge.challengeId, guess]);

  const delivery = useDraft(challenge.challengeId, { guess: guess.trim() }, you.pending, session.phase === 'active' && now >= (challenge.startAt ?? Infinity) && !you.committed && !challenge.closed && now <= challenge.deadlineAt!, send);

  const header = (
    <p className={styles.folio}>
      <span>{t.games.cards.name}</span>
      <span>{challenge.tiebreak ? t.round.tiebreakOf(challenge.number, challenge.of) : t.round.of(t.games.cards.unit, challenge.number, challenge.of)}</span>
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
          <CardIllustration illustration={data.reveal.illustration} className={cards.illustration} />
          <span className={cards.verbSmall} lang="es">{data.card.lemmaEs}</span>
          <span className={cards.meaning} lang="pt-BR">{data.reveal.canonicalPt}</span>
        </div>
        {t.meaningInPt && <p className={styles.quiet}>{t.meaningInPt}</p>}
        <RevealLine
          right={right}
          title={passed ? t.cards.passed : !committed ? t.cards.noGuess : right ? t.cards.right : t.cards.wrong}
          detail={committed && 'guess' in committed ? t.cards.yourGuess(committed.guess) : passed ? undefined : t.cards.timeUp}
          points={you.lastPoints}
          session={session} you={you} now={now}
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
        <Committed session={session} you={you} title={passed ? t.cards.passed : t.cards.committed} detail={passed ? t.cards.waitForFlip : t.cards.secret}>
          {'guess' in committed && <p className={cards.yourGuess}>“{committed.guess}”</p>}
        </Committed>
      </main>
    );
  }

  const closed = challenge.closed || (challenge.deadlineAt !== undefined && now > challenge.deadlineAt);
  const clean = guess.trim();

  async function finish(payload: CardsAnswer) {
    if (busy || closed) return;
    setBusy(true);
    setError('');
    const reply = await send({ c: 'commit', challengeId: challenge.challengeId, payload });
    setBusy(false);
    if (!reply.ok) setError((reply.code && t.reject[reply.code]) || t.cards.notAccepted);
  }

  return (
    <main className={styles.screen}>
      {header}
      <form
        className={cards.form}
        onSubmit={async (e) => {
          e.preventDefault();
          if (clean) await finish({ guess: clean });
        }}
      >
        {/* The same card as on the stage, held on its butter table. */}
        <div className={`${styles.field} ${cards.table}`} data-tone="butter">
          <div className={cards.card} style={{ '--letters': data.card.lemmaEs.length } as CSSProperties}>
            <span className={cards.question}>{t.delivery.question}</span>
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
            disabled={closed || busy}
            aria-describedby="guess-help"
          />
          <p id="guess-help" className={styles.quiet}>
            {t.cards.help}{t.answersInPt ? ` ${t.answersInPt}` : ''}
          </p>
        </div>
        <DraftStatus {...delivery} closed={closed} />
        <div className={styles.actions}>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button type="submit" className={styles.primary} disabled={!clean || busy || closed}>
            {busy ? t.common.sending : t.cards.confirm}
          </button>
          <button type="button" className={styles.secondary} disabled={busy || closed} onClick={() => finish({ pass: true })}>
            {t.cards.pass}
          </button>
        </div>
      </form>
    </main>
  );
}
