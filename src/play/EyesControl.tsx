import { verdictVisible } from '../shared/reveal.ts';
import { useDraft } from '../net/useDraft.ts';
import { DraftStatus } from './DraftStatus.tsx';
import { RadioGroup, radioTab } from '../ui/RadioGroup.tsx';
import { useT } from '../i18n/lang.tsx';
import { useState, type CSSProperties } from 'react';
import type { Command, EyesAnswer, Reply, SessionView, YouView } from '../shared/protocol.ts';
import { SWEETS, sweetUrl } from '../shared/sweets.ts';
import { eyesMoment } from '../stage/EyesBoard.tsx';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import { Committed, OutOfTiebreak, RevealLine, Waiting } from './common.tsx';
import { EyesVitrine, nicheBox } from './EyesVitrine.tsx';
import { PhoneRail } from './PhoneRail.tsx';
import vit from './EyesVitrine.module.css';
import controls from './EyesControl.module.css';
import styles from './phone.module.css';

/**
 * Ojos on a phone: the vitrine itself, upright, with the same covers on the same
 * clock as every other surface. Observing, the scene takes the page; answering,
 * the niches become the buttons; at the reveal the lit niche, the sweet from
 * before and the verdict share the page with the table's scoreboard.
 */
export function EyesControl({ session, you, now, send, playing = true }: { session: SessionView; you: YouView; now: number; send: (c: Command) => Promise<Reply>; playing?: boolean }) {
  const challenge = session.challenge!;
  const m = eyesMoment(session, now);
  const data = m.data;
  // The position as it stands; it counts when time runs out, even without "done".
  const [selected, setSelected] = useState<0 | 1 | 2 | null>(() => (you.pending as EyesAnswer | undefined)?.position ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const committed = playing ? (you.committed as EyesAnswer | undefined) : undefined;
  const t = useT();
  const answering = session.phase === 'active' && m.started && now >= data.changeEndsAt;
  const closed = challenge.closed || (challenge.deadlineAt !== undefined && now > challenge.deadlineAt);
  const delivery = useDraft(challenge.challengeId, selected === null ? undefined : { position: selected }, you.pending, playing && answering && !closed && !committed, send);
  const header = (
    <p className={styles.folio}>
      <span>{t.games.eyes.name}</span>
      <span>{challenge.tiebreak ? t.round.tiebreakOf(challenge.number, challenge.of) : t.round.of(t.games.eyes.unit, challenge.number, challenge.of)}</span>
    </p>
  );

  if (session.phase === 'preparing') return <Waiting header={header} title={t.eyes.preparing} />;

  const vitrine = { sweets: data.sweets, covered: m.covered, change: m.swapped ? m.change : null, label: t.stage.eyes.aria };
  const others = !playing ? <OutOfTiebreak session={session} /> : null;

  if (m.reveal) {
    const reveal = m.reveal;
    const mine = playing ? reveal.answers[you.seat] : undefined;
    const right = mine === reveal.correct;
    const sweet = data.sweets[reveal.correct];
    const verdict = verdictVisible(session, now);
    return (
      <main className={styles.screen}>
        {header}
        <div className={controls.reveal}>
          <EyesVitrine {...vitrine} change={{ position: reveal.correct, variant: reveal.variant }} reveal={reveal} held={mine ?? null} className={controls.revealRoom} fit={false} />
          {/* What changed, side by side and large: the sweet before, and the one in the lit niche now. */}
          <div className={controls.compare}>
            <p className={controls.compareTitle}><span className={controls.compareNumber}>{reveal.correct + 1}</span> {t.stage.eyes.changed}</p>
            <figure className={controls.card}>
              <img src={sweetUrl(sweet)} alt="" className={controls.cardImage} />
              <figcaption>{t.stage.eyes.before}</figcaption>
            </figure>
            <figure className={controls.card} data-now="">
              <img src={reveal.variant.kind === 'asset' ? reveal.variant.ref : sweetUrl(sweet)} alt="" className={controls.cardImage} data-mirror={reveal.variant.kind === 'mirror' ? '' : undefined} />
              <figcaption>{SWEETS[sweet].name}</figcaption>
            </figure>
          </div>
        </div>
        {verdict && playing && (
          <RevealLine
            right={right}
            title={mine === null || mine === undefined ? t.eyes.noAnswer : right ? t.eyes.right : t.eyes.wrong}
            detail={[mine != null && !right ? `${t.delivery.last} ${t.delivery.position} ${mine + 1}.` : null, t.eyes.changed(reveal.correct + 1, SWEETS[sweet].name)].filter(Boolean).join(' ')}
            points={you.lastPoints}
            session={session} you={you} now={now}
          />
        )}
        {verdict && !playing && <p className={styles.lead} role="status">{t.eyes.changed(reveal.correct + 1, SWEETS[sweet].name)}</p>}
        <PhoneRail session={session} now={now} you={you.seat} />
      </main>
    );
  }

  const leadIn = !m.started && challenge.startAt ? Math.max(1, Math.ceil((challenge.startAt - now) / 1000)) : 0;
  let title = t.eyes.observe;
  let detail: string | undefined;
  let clock: { endsAt: number; total: number; label: string } | undefined;
  if (!m.started) {
    title = leadIn ? t.eyes.soonIn(leadIn) : t.eyes.preparing;
  } else if (m.changing) {
    title = t.eyes.changing;
    detail = t.eyes.soon;
  } else if (!answering) {
    clock = { endsAt: data.observeEndsAt, total: session.timings.eyesObserve, label: t.eyes.observeTime };
  } else {
    title = playing && !committed ? t.eyes.tap : t.eyes.question;
    clock = { endsAt: challenge.deadlineAt!, total: session.timings.eyesAnswer, label: t.eyes.answerTime };
  }
  const choosing = playing && answering && !committed;
  const step = choosing ? 'answer' : committed ? 'committed' : 'observe';

  return (
    <main className={styles.screen}>
      {header}
      <div className={controls.top}>
        <h1 className={styles.titleSmall} aria-live="polite">{title}</h1>
        {clock && (
          <div className={controls.clock}>
            <TimeLeft now={now} endsAt={clock.endsAt} total={clock.total} label={clock.label} />
          </div>
        )}
      </div>
      {detail && <p className={controls.detail}>{detail}</p>}
      <EyesVitrine {...vitrine} held={choosing ? selected : committed ? committed.position : null} style={{ '--chrome': step === 'answer' ? '400px' : step === 'committed' ? '470px' : '300px', '--floor': step === 'committed' ? '150px' : undefined } as CSSProperties}>
        {choosing && (
          <RadioGroup className={vit.choices} aria-label={t.eyes.group}>
            {data.sweets.map((sweet, i) => {
              const position = i as 0 | 1 | 2;
              const box = nicheBox(i);
              return (
                <button
                  key={position}
                  type="button"
                  role="radio"
                  aria-checked={selected === position}
                  aria-label={`${t.eyes.position(position + 1)}: ${SWEETS[sweet].name}`}
                  tabIndex={radioTab(selected === position, selected !== null, position === 0)}
                  className={vit.choice}
                  style={{ top: `${box.top * 100}%`, height: `${box.height * 100}%`, left: `${box.left * 100}%`, width: `${box.width * 100}%` }}
                  disabled={closed || busy}
                  onClick={() => {
                    setSelected(position);
                    setError('');
                  }}
                />
              );
            })}
          </RadioGroup>
        )}
      </EyesVitrine>
      {others}
      {choosing && (
        <>
          {selected !== null ? <DraftStatus {...delivery} closed={closed} /> : <p className={styles.quiet}>{t.eyes.hint}</p>}
          {/* Docked: on the smallest phones the vitrine can't leave room for it, and the button stays in reach. */}
          <div className={`${styles.actions} ${controls.dock}`}>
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
                if (!reply.ok) setError((reply.code && t.reject[reply.code]) || t.eyes.notAccepted);
              }}
            >
              {busy ? t.common.sending : selected === null ? t.eyes.choose : t.eyes.confirm}
            </button>
          </div>
        </>
      )}
      {committed && <Committed session={session} you={you} title={t.eyes.committed(committed.position + 1)} detail={t.eyes.locked} />}
      {!choosing && <PhoneRail session={session} now={now} you={you.seat} />}
    </main>
  );
}
