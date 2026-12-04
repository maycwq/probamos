import { CardIllustration } from '../art/CardIllustration.tsx';
import { Marker } from '../art/Marker.tsx';
import type { CSSProperties } from 'react';
import { useDraft } from '../net/useDraft.ts';
import { DraftStatus } from './DraftStatus.tsx';
import { listNames, useLang, useT } from '../i18n/lang.tsx';
import { ramiroScene } from '../i18n/ramiro.ts';
import { useEffect, useState } from 'react';
import { phoneStorage } from '../net/storage.ts';
import { sanitizeGuessInput } from '../shared/guess.ts';
import type { CardsAnswer, CardsPublic, Command, Reply, SessionView, YouView } from '../shared/protocol.ts';
import { GUESS_MAX_LENGTH } from '../shared/rules.ts';
import type { SeatIndex } from '../shared/seats.ts';
import { PhoneLine } from '../ui/Speech.tsx';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import cards from './CardsControl.module.css';
import { Committed, RevealLine, Waiting } from './common.tsx';
import { PhoneRail } from './PhoneRail.tsx';
import styles from './phone.module.css';

/**
 * The card on a phone: the same two-sided card as on the stage, on its butter
 * table. Face down until the start, the verb while guessing, and at the close it
 * turns on the shared clock (a phone that arrives mid-turn joins the turn where
 * it is), then the discovery, who found it and Ramiro.
 */
function Card({ data, flip, started }: { data: CardsPublic; flip?: { total: number; elapsed: number }; started: boolean }) {
  const t = useT();
  const reveal = data.reveal;
  const settled = !!flip && flip.elapsed >= flip.total;
  // Where the turn was when this phone first drew it: fixed, so the turn then runs on its own.
  const [into] = useState(() => Math.min(flip?.elapsed ?? 0, flip?.total ?? 0));
  const style = {
    '--letters': data.card.lemmaEs.length,
    '--flip': `${flip?.total ?? 0}ms`,
    '--into': `${-into}ms`,
  } as CSSProperties;
  return (
    <div className={cards.table}>
      <div className={cards.card} style={style} data-flipped={flip && !settled ? '' : undefined} data-settled={settled ? '' : undefined}>
        <div className={`${cards.face} ${cards.front}`} aria-hidden={!!flip}>
          <span className={cards.question}>{t.delivery.question}</span>
          {started ? (
            <span key="verb" className={cards.verb} lang="es">{data.card.lemmaEs}</span>
          ) : (
            <span className={cards.facedown} aria-hidden="true" />
          )}
        </div>
        <div className={`${cards.face} ${cards.back}`} aria-hidden={!settled}>
          {reveal && (
            <>
              <CardIllustration illustration={reveal.illustration} className={cards.illustration} />
              <span className={cards.lemma} lang="es">{data.card.lemmaEs}</span>
              <span className={cards.meaning} lang="pt-BR">{reveal.canonicalPt}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function CardsControl({ session, you, now, send, playing = true }: { session: SessionView; you: YouView; now: number; send: (c: Command) => Promise<Reply>; playing?: boolean }) {
  const challenge = session.challenge!;
  const data = challenge.data as CardsPublic;
  const [guess, setGuess] = useState(() => phoneStorage.draft<string>(challenge.challengeId) ?? (you.pending && 'guess' in you.pending ? you.pending.guess : undefined) ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const committed = playing ? (you.committed as CardsAnswer | undefined) : undefined;
  const passed = committed && 'pass' in committed;
  const t = useT();
  const lang = useLang();
  const started = !!challenge.startAt && now >= challenge.startAt;
  const closed = challenge.closed || (challenge.deadlineAt !== undefined && now > challenge.deadlineAt);

  // Restore local edits after a reload. Only a private referee receipt confirms delivery.
  useEffect(() => {
    if (playing) phoneStorage.setDraft(challenge.challengeId, guess);
  }, [challenge.challengeId, guess, playing]);

  const delivery = useDraft(challenge.challengeId, { guess: guess.trim() }, you.pending, playing && session.phase === 'active' && started && !committed && !closed, send);

  const header = (
    <p className={styles.folio}>
      <span>{t.games.cards.name}</span>
      <span>{challenge.tiebreak ? t.round.tiebreakOf(challenge.number, challenge.of) : t.round.of(t.games.cards.unit, challenge.number, challenge.of)}</span>
    </p>
  );
  const others = !playing ? <p className={styles.quiet}>{t.outcome.tiebreakBetween(listNames(session.seats.filter((s) => s.inPlay).map((s) => s.nickname), t))} {t.outcome.outOfThis}</p> : null;

  if (session.phase === 'preparing') return <Waiting header={header} title={t.cards.shuffling} />;

  if (session.phase === 'reveal' && data.reveal) {
    const reveal = data.reveal;
    const total = session.timings.cardsFlip;
    const settled = now >= reveal.flipEndsAt;
    const right = !!reveal.accepted[you.seat];
    const found = Object.entries(reveal.accepted).filter(([, ok]) => ok).map(([seat]) => Number(seat) as SeatIndex);
    const performance = playing ? null : ramiroScene(lang, session, 'reveal', undefined, now);
    return (
      <main className={styles.screen}>
        {header}
        <h1 className={styles.titleSmall} aria-live="polite">{settled ? reveal.canonicalPt : t.cards.flipping}</h1>
        <Card key="turn" data={data} started flip={{ total, elapsed: total - Math.max(0, reveal.flipEndsAt - now) }} />
        {settled && (
          <>
            {t.meaningInPt && <p className={styles.quiet}>{t.meaningInPt}</p>}
            <div className={cards.found} role="status">
              {found.length ? (
                <>
                  <span className={cards.foundLabel}>{t.cards.found}</span>
                  <span className={cards.markers}>
                    {found.map((seat) => <Marker key={seat} seat={seat} size="100%" title={session.seats.find((s) => s.seat === seat)?.nickname} />)}
                  </span>
                </>
              ) : (
                <span className={cards.foundLabel}>{t.stage.cards.nobody}</span>
              )}
            </div>
            {playing && (
              <RevealLine
                right={right}
                title={passed ? t.cards.passed : !committed ? t.cards.noGuess : right ? t.cards.right : t.cards.wrong}
                detail={committed && 'guess' in committed ? t.cards.yourGuess(committed.guess) : passed ? undefined : t.cards.timeUp}
                points={you.lastPoints}
                session={session} you={you} now={now}
                host="large"
              />
            )}
            {performance && <PhoneLine {...performance} size="large" />}
          </>
        )}
        {others}
        <PhoneRail session={session} now={now} you={you.seat} />
      </main>
    );
  }

  const leadIn = !started && challenge.startAt ? Math.max(1, Math.ceil((challenge.startAt - now) / 1000)) : 0;
  const clock = started && challenge.deadlineAt !== undefined ? (
    <div className={cards.clock}>
      <TimeLeft now={now} endsAt={challenge.deadlineAt} total={session.timings.cardsGuess} label={t.cards.time} />
    </div>
  ) : null;

  if (!started || committed || !playing) {
    return (
      <main className={styles.screen} data-step="watch">
        {header}
        <div className={cards.top}>
          <h1 className={styles.titleSmall} aria-live="polite">{!started ? (leadIn ? t.cards.soonIn(leadIn) : t.cards.shuffling) : t.delivery.question}</h1>
          {clock}
        </div>
        <Card data={data} started={started} />
        {committed && (
          <Committed session={session} you={you} title={passed ? t.cards.passed : t.cards.committed} detail={passed ? t.cards.waitForFlip : t.cards.secret}>
            {'guess' in committed && <p className={cards.yourGuess}>“{committed.guess}”</p>}
          </Committed>
        )}
        {others}
        <PhoneRail session={session} now={now} you={you.seat} />
      </main>
    );
  }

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
    <main className={styles.screen} data-step="guess">
      {header}
      <form
        className={cards.form}
        onSubmit={async (e) => {
          e.preventDefault();
          if (clean) await finish({ guess: clean });
        }}
      >
        <div className={cards.top}>
          <h1 className={styles.titleSmall}>{t.delivery.question}</h1>
          {clock}
        </div>
        <Card data={data} started />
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
