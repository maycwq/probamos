import { useState } from 'react';
import { Marker } from '../art/Marker.tsx';
import { GAME_SURFACE } from '../copy.ts';
import { listNames, useLang, useT } from '../i18n/lang.tsx';
import { checkNickname } from '../shared/nickname.ts';
import type { Command, Reply, SessionView, YouView } from '../shared/protocol.ts';
import { GAME_IDS, MIN_PLAYERS, NICKNAME_MAX_GRAPHEMES, NICKNAME_MIN_GRAPHEMES } from '../shared/rules.ts';
import { MARKERS } from '../shared/seats.ts';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import styles from './phone.module.css';
import pre from './Pregame.module.css';

type Send = (c: Command) => Promise<Reply>;

export function Lobby({ session, you, send }: { session: SessionView; you: YouView; send: Send }) {
  const [editing, setEditing] = useState(!!you.nicknameNotice);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState('');
  const [value, setValue] = useState(you.nicknameNotice ? '' : you.nickname);
  const [error, setError] = useState('');
  const others = session.seats.filter((s) => s.participantId !== you.participantId);
  const t = useT();
  const nickMessage = (p: NonNullable<ReturnType<typeof checkNickname>['problem']>) => (p === 'too-short' ? t.nickname['too-short'](NICKNAME_MIN_GRAPHEMES) : p === 'too-long' ? t.nickname['too-long'](NICKNAME_MAX_GRAPHEMES) : t.nickname[p]);

  return (
    <main className={styles.screen}>
      <div className={pre.seat}>
        <Marker seat={you.seat} size={72} />
        <div>
          <h1 className={styles.title}>{t.lobby.title}</h1>
          <p className={styles.text}>{t.lobby.text(MARKERS[you.seat].letter, you.nickname)}</p>
        </div>
      </div>
      {you.nicknameNotice && (
        <p className={pre.notice} role="status">
          {t.lobby.notice(you.nicknameNotice === 'duplicate', you.nickname)}
        </p>
      )}
      {editing ? (
        <form
          className={styles.field}
          onSubmit={async (e) => {
            e.preventDefault();
            const check = checkNickname(value);
            if (!check.ok) return setError(nickMessage(check.problem!));
            const reply = await send({ c: 'rename', nickname: check.display });
            if (!reply.ok) return setError((reply.code && t.reject[reply.code]) || t.lobby.renameFailed);
            setError('');
            setEditing(false);
          }}
        >
          <label className={styles.label} htmlFor="rename">{t.lobby.renameLabel}</label>
          <input id="rename" className={styles.input} value={value} onChange={(e) => setValue(e.target.value)} autoFocus aria-invalid={error ? true : undefined} />
          {error && <p className={styles.error} role="alert">{error}</p>}
          <div className={pre.row}>
            <button type="submit" className={styles.secondary}>{t.lobby.save}</button>
            <button type="button" className={styles.textButton} onClick={() => setEditing(false)}>{t.lobby.cancel}</button>
          </div>
        </form>
      ) : (
        <button type="button" className={`${styles.textButton} ${pre.start}`} onClick={() => setEditing(true)}>
          {t.lobby.rename}
        </button>
      )}
      <section className={pre.table} aria-label={t.lobby.table}>
        <p className={styles.label}>{t.lobby.withYou}</p>
        {others.length === 0 ? (
          <p className={styles.quiet}>{t.lobby.nobody}</p>
        ) : (
          <ul className={pre.people}>
            {others.map((s) => (
              <li key={s.seat}>
                <Marker seat={s.seat} size={32} />
                <span>{s.nickname}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {session.selfStart ? (
        session.seats.length >= MIN_PLAYERS ? (
          <div className={styles.actions}>
            <p className={styles.quiet} role="status">{t.lobby.selfTwo}</p>
            {startError && <p className={styles.error} role="alert">{startError}</p>}
            <button
              type="button"
              className={styles.primary}
              disabled={starting}
              onClick={async () => {
                setStarting(true);
                const reply = await send({ c: 'start' });
                setStarting(false);
                setStartError(reply.ok ? '' : (reply.code && t.reject[reply.code]) || '');
              }}
            >
              {t.lobby.startWith(session.seats.length)}
            </button>
          </div>
        ) : (
          <p className={styles.quiet} role="status">{t.lobby.selfOne}</p>
        )
      ) : (
        <p className={styles.quiet} role="status">
          {t.lobby.status}
        </p>
      )}
    </main>
  );
}

export function Voting({ session, you, now, send }: { session: SessionView; you: YouView; now: number; send: Send }) {
  const vote = session.vote!;
  const [pending, setPending] = useState<string | null>(null);
  const waiting = session.seats.filter((s) => !s.voted).map((s) => s.nickname);
  const t = useT();
  const lang = useLang();
  return (
    <main className={styles.screen}>
      <div className={pre.headline}>
        <h1 className={styles.titleSmall}>{t.vote.title}</h1>
        <TimeLeft now={now} endsAt={vote.deadlineAt} total={session.timings.voteWindow} label={t.vote.time} />
      </div>
      <div className={pre.options} role="radiogroup" aria-label={t.vote.group}>
        {GAME_IDS.map((game) => {
          const copy = t.games[game];
          const eligible = vote.eligible.includes(game);
          const chosen = (pending ?? you.vote) === game;
          return (
            <button
              key={game}
              type="button"
              role="radio"
              aria-checked={chosen}
              disabled={!eligible}
              className={pre.option}
              data-surface={GAME_SURFACE[game]}
              onClick={async () => {
                setPending(game);
                await send({ c: 'vote', gameId: game });
                setPending(null);
              }}
            >
              <span className={pre.optionVerb}>{copy.verb}</span>
              <span className={pre.optionName}>{copy.name}</span>
              <span className={pre.optionState}>{!eligible ? t.vote.off : chosen ? (pending ? t.vote.registering : t.vote.yours) : game === 'cards' && lang !== 'pt' ? t.answersInPt : ''}</span>
            </button>
          );
        })}
      </div>
      <p className={styles.quiet} role="status">
        {you.vote ? t.vote.canChange : t.vote.secret}
        {waiting.length > 0 && you.vote ? t.vote.missing(listNames(waiting, t)) : ''}
      </p>
    </main>
  );
}

export function ReadyCheck({ session, now }: { session: SessionView; now: number }) {
  const game = session.game!;
  const t = useT();
  const lang = useLang();
  const copy = t.games[game];
  return (
    <main className={styles.screen}>
      <p className={styles.kicker}>{session.vote?.drawn ? t.ready.drawn : t.ready.chosen}</p>
      <h1 className={styles.title}>{copy.name}</h1>
      <p className={styles.text}>{copy.howTo}</p>
      {game === 'cards' && lang !== 'pt' && <p className={styles.quiet}><strong>{t.answersInPt}</strong></p>}
      <p className={styles.quiet}>
        {copy.rounds(session.rounds ?? 0)} · {copy.scoring}
      </p>
      {/* No second confirmation: the vote was it. How to play, then the match starts by itself. */}
      <p className={pre.done} role="status">{t.ready.starts}</p>
      {session.readyDeadlineAt && <TimeLeft now={now} endsAt={session.readyDeadlineAt} total={session.timings.introHold} label={t.ready.time} />}
    </main>
  );
}
