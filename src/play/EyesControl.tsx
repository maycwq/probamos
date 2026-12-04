import { verdictVisible } from '../shared/reveal.ts';
import { useDraft } from '../net/useDraft.ts';
import { DraftStatus } from './DraftStatus.tsx';
import { RadioGroup, radioTab } from '../ui/RadioGroup.tsx';
import { useT } from '../i18n/lang.tsx';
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
  // The position as it stands; it counts when time runs out, even without "done".
  const [selected, setSelected] = useState<0 | 1 | 2 | null>(() => (you.pending as EyesAnswer | undefined)?.position ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const committed = you.committed as EyesAnswer | undefined;
  const t = useT();
  const delivery = useDraft(challenge.challengeId, selected === null ? undefined : { position: selected }, you.pending, session.phase === 'active' && now >= data.changeEndsAt && !challenge.closed && now <= challenge.deadlineAt! && !committed, send);
  const header = (
    <p className={styles.folio}>
      <span>{t.games.eyes.name}</span>
      <span>{challenge.tiebreak ? t.round.tiebreakOf(challenge.number, challenge.of) : t.round.of(t.games.eyes.unit, challenge.number, challenge.of)}</span>
    </p>
  );

  if (session.phase === 'preparing') return <Waiting header={header} title={t.eyes.preparing} />;

  if (session.phase === 'reveal' && data.reveal) {
    if (session.phase === 'reveal' && !verdictVisible(session, now)) return <Waiting header={header} title={t.eyes.lookStage} />;
    const mine = data.reveal.answers[you.seat];
    const right = mine === data.reveal.correct;
    return (
      <main className={styles.screen}>
        {header}
        <RevealLine
          right={right}
          title={mine === null || mine === undefined ? t.eyes.noAnswer : right ? t.eyes.right : t.eyes.wrong}
          detail={[mine != null && !right ? `${t.delivery.last} ${t.delivery.position} ${mine + 1}.` : null, t.eyes.changed(data.reveal.correct + 1, SWEETS[data.sweets[data.reveal.correct]].name)].filter(Boolean).join(' ')}
          points={you.lastPoints}
          session={session} you={you} now={now}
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
        title={!started ? t.eyes.lookStage : changing ? t.eyes.changing : t.eyes.observe}
        detail={!started ? t.eyes.appear : changing ? t.eyes.soon : t.eyes.keep}
        time={started && !changing ? { now, endsAt: data.observeEndsAt, total: session.timings.eyesObserve, label: t.eyes.observeTime } : undefined}
      />
    );
  }

  if (committed) {
    return (
      <main className={styles.screen}>
        {header}
        <Committed session={session} you={you}
          title={t.eyes.committed(committed.position + 1)}
          detail={t.eyes.locked}
        />
      </main>
    );
  }

  const closed = challenge.closed || (challenge.deadlineAt !== undefined && now > challenge.deadlineAt);

  return (
    <main className={styles.screen}>
      {header}
      <h1 className={styles.command}>{t.eyes.question}</h1>
      <div className={styles.clock}>
        <TimeLeft now={now} endsAt={challenge.deadlineAt!} total={session.timings.eyesAnswer} label={t.eyes.answerTime} />
      </div>
      {/* The three positions as the vitrine's price tags, in the stage's order. */}
      <RadioGroup className={`${styles.field} ${controls.shelf}`} data-tone="lilac" aria-label={t.eyes.group}>
        {data.sweets.map((sweet, i) => {
          const position = i as 0 | 1 | 2;
          return (
            <button
              key={position}
              type="button"
              role="radio"
              aria-checked={selected === position}
              tabIndex={radioTab(selected === position, selected !== null, position === 0)}
              className={controls.position}
              disabled={closed || busy}
              onClick={() => {
                setSelected(position);
                setError('');
              }}
            >
              <span className={controls.number}>{position + 1}</span>
              <span className={controls.name}>{SWEETS[sweet].name}</span>
            </button>
          );
        })}
      </RadioGroup>
      <p className={styles.quiet}>{t.eyes.hint}</p>
      {selected !== null && <DraftStatus {...delivery} closed={closed} />}
      {selected !== null && (
        <div className={styles.actions}>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button
            type="button"
            className={styles.primary}
            disabled={closed || busy}
            onClick={async () => {
              setBusy(true);
              const reply = await send({ c: 'commit', challengeId: challenge.challengeId, payload: { position: selected } });
              setBusy(false);
              if (!reply.ok) setError((reply.code && t.reject[reply.code]) || t.eyes.notAccepted);
            }}
          >
            {busy ? t.common.sending : t.eyes.confirm}
          </button>
        </div>
      )}
    </main>
  );
}

