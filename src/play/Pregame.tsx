import { RadioGroup, radioTab } from '../ui/RadioGroup.tsx';
import { useRef, useState } from 'react';
import { ramiroScene } from '../i18n/ramiro.ts';
import { PhoneLine } from '../ui/Speech.tsx';
import { useRamiroTalk } from '../ui/useRamiroTalk.ts';
import { useQr } from '../ui/useQr.ts';
import { EmptySeat, Marker } from '../art/Marker.tsx';
import { GameWindow } from '../art/scene/GameWindow.tsx';
import { GAME_SURFACE } from '../copy.ts';
import { listNames, useLang, useT } from '../i18n/lang.tsx';
import { checkNickname } from '../shared/nickname.ts';
import type { Command, Reply, RoomView, SessionView, YouView } from '../shared/protocol.ts';
import { GAME_IDS, MAX_PLAYERS, MIN_PLAYERS, NICKNAME_MAX_GRAPHEMES, NICKNAME_MIN_GRAPHEMES } from '../shared/rules.ts';
import { MARKERS, SEATS } from '../shared/seats.ts';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import styles from './phone.module.css';
import pre from './Pregame.module.css';

type Send = (c: Command) => Promise<Reply>;

/**
 * Bringing friends in, the three ways a room is reached: a link to send, the QR for
 * someone right here, and the code to type. A big screen, if any, watches by the same code.
 */
function Invite({ room, seats }: { room: RoomView; seats: number }) {
  const t = useT();
  const url = room.joinUrl;
  const qr = useQr(url);
  const [copied, setCopied] = useState<'yes' | 'no' | ''>('');
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const host = url ? new URL(url).host : location.host;
  const l = t.lobby;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url!);
      setCopied('yes');
    } catch {
      setCopied('no');
    }
  };
  return (
    <section className={pre.invite} aria-labelledby="invite-title">
      <div className={pre.inviteHead}>
        <h2 id="invite-title" className={styles.titleSmall}>{l.inviteTitle(MAX_PLAYERS - seats)}</h2>
        <p className={styles.text}>{l.inviteText}</p>
      </div>
      <div className={pre.inviteBody}>
        {qr && <div className={pre.qr} role="img" aria-label={l.qr} dangerouslySetInnerHTML={{ __html: qr }} />}
        <div className={pre.code}>
          <span className={styles.label}>{l.codeLabel}</span>
          <span className={pre.codeCells} role="img" aria-label={room.code.split('').join(' ')}>
            {room.code.split('').map((ch, i) => <span key={i} aria-hidden="true">{ch}</span>)}
          </span>
          {host && <span className={pre.codeWhere}>{l.typeAt(host)}</span>}
        </div>
      </div>
      {url && (
        <div className={pre.inviteActions}>
          {canShare && (
            <button type="button" className={styles.secondary} onClick={() => navigator.share({ title: '¿probamos?', text: l.shareText(room.code), url }).catch(() => {})}>
              {l.share}
            </button>
          )}
          <button type="button" className={canShare ? styles.textButton : styles.secondary} onClick={copy}>
            {copied === 'yes' ? l.copied : l.copy}
          </button>
          {copied === 'no' && <p className={pre.link}>{url}</p>}
        </div>
      )}
    </section>
  );
}

/** Whether a big screen shows this room, and how to put it on one. Never required. */
function ScreenNote({ room }: { room: RoomView }) {
  const t = useT();
  const host = room.joinUrl ? new URL(room.joinUrl).host : location.host;
  return (
    <p className={pre.screenNote} data-on={room.screens > 0 ? '' : undefined}>
      <span className={pre.screenIcon} aria-hidden="true" />
      <span>{room.screens > 0 ? t.lobby.screenOn(room.screens) : t.lobby.screenHint(host, room.code)}</span>
    </p>
  );
}

export function Lobby({ session, you, room, send }: { session: SessionView; you: YouView; room?: RoomView; send: Send }) {
  const [editing, setEditing] = useState(!!you.nicknameNotice);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState('');
  const [value, setValue] = useState(you.nicknameNotice ? '' : you.nickname);
  const [error, setError] = useState('');
  const others = session.seats.filter((s) => s.participantId !== you.participantId);
  const t = useT();
  const lang = useLang();
  const base = ramiroScene(lang, session, 'lobby', you);
  // With a big screen watching, the screen is where he performs; alone, the phone is his stage.
  const alone = !!room && room.screens === 0;
  const talk = useRamiroTalk({ pace: 'phone', pool: 'phone', surface: 'phone', lang, scene: `phone:${room?.code}:${session.seats.length}:${lang}`, base, room: room?.code, seats: session.seats.length, maxChars: 118, enabled: alone && !editing });
  const host = alone ? talk.performance : base;
  const nickMessage = (p: NonNullable<ReturnType<typeof checkNickname>['problem']>) => (p === 'too-short' ? t.nickname['too-short'](NICKNAME_MIN_GRAPHEMES) : p === 'too-long' ? t.nickname['too-long'](NICKNAME_MAX_GRAPHEMES) : t.nickname[p]);

  return (
    <main className={styles.screen}>
      <p className={styles.folio}>
        <span>{room ? t.join.roomCode(room.code) : t.lobby.table}</span>
        <span>{t.join.seatsTaken(session.seats.length)}</span>
      </p>
      {/* Your seat, in your color: the marker you'll find on the stage. */}
      <section className={`${styles.field} ${pre.mine}`} data-tone="you">
        <span className={pre.bigMarker} aria-hidden="true"><Marker seat={you.seat} size="100%" /></span>
        <h1 className={styles.command}>{t.lobby.title}</h1>
        <p className={styles.lead}>{t.lobby.text(MARKERS[you.seat].letter, you.nickname)}</p>
      </section>
      {you.nicknameNotice && (
        <p className={pre.notice} role="status">
          {t.lobby.notice(you.nicknameNotice === 'duplicate', you.nickname)}
        </p>
      )}
      {editing ? (
        <form
          className={styles.inputGroup}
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
      {/* The table as the stage shows it: three seats, set as rows. */}
      <ul className={styles.rows} aria-label={t.lobby.table}>
        {SEATS.map((seat) => {
          const s = session.seats.find((x) => x.seat === seat);
          return (
            <li key={seat}>
              {s ? <Marker seat={seat} size={32} /> : <EmptySeat seat={seat} size={32} />}
              <span className={s ? undefined : styles.rowFree}>{s ? s.nickname : t.lobby.free}</span>
              <span className={styles.rowNote}>{s?.participantId === you.participantId ? t.common.you : s && !s.connected ? t.lobby.away : ''}</span>
            </li>
          );
        })}
      </ul>
      {others.length === 0 && <p className={styles.quiet}>{t.lobby.nobody}</p>}
      {room && session.seats.length < MAX_PLAYERS && room.open && <Invite room={room} seats={session.seats.length} />}
      {(host || alone) && <PhoneLine act={host?.act ?? 'wait'} line={host?.line ?? ''} id={host?.id} intensity={host?.intensity} leaving={alone && talk.leaving} hold={alone} />}
      {room && <ScreenNote room={room} />}
      {session.eligibleGames?.length === 0 ? <p role="status" className={styles.lead}>{t.delivery.unavailable} {t.delivery.unavailableDetail}</p> : session.seats.length >= MIN_PLAYERS ? (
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
      )}
    </main>
  );
}

export function Voting({ session, you, now, send }: { session: SessionView; you: YouView; now: number; send: Send }) {
  const vote = session.vote!;
  const [pending, setPending] = useState<string | null>(null);
  const request = useRef(0);
  const [voteError, setVoteError] = useState('');
  const waiting = session.seats.filter((s) => !s.voted).map((s) => s.nickname);
  const t = useT();
  return (
    <main className={styles.screen}>
      <p className={styles.folio}><span>{t.vote.time}</span></p>
      <h1 className={styles.command}>{t.vote.title}</h1>
      <div className={styles.clock}>
        <TimeLeft now={now} endsAt={vote.deadlineAt} total={session.timings.voteWindow} label={t.vote.time} />
      </div>
      {voteError && <p role="alert" className={styles.error}>{voteError}</p>}
      <RadioGroup className={pre.options} aria-label={t.vote.group}>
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
              tabIndex={radioTab(chosen, !!(pending ?? you.vote), game === vote.eligible[0])}
              disabled={!eligible}
              className={pre.option}
              data-surface={GAME_SURFACE[game]}
              onClick={async () => {
                const attempt = ++request.current;
                setPending(game);
                const reply = await send({ c: 'vote', gameId: game });
                if (attempt !== request.current) return;
                setVoteError(reply.ok ? '' : (reply.code && t.reject[reply.code]) || t.common.retry);
                setPending(null);
              }}
            >
              {/* The same window as on the big screen; the chosen one comes to life. */}
              <span className={pre.optionArt}><GameWindow game={game} live={chosen} /></span>
              <span className={pre.optionName}>{copy.name}</span>
              {game === 'cards' && <span className={pre.optionNote}>{t.answersInPt}</span>}
              <span className={pre.optionState}>{!eligible ? t.vote.off : chosen ? (pending ? t.vote.registering : t.vote.yours) : ''}</span>
              <span className={pre.radio} aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
            </button>
          );
        })}
      </RadioGroup>
      <p className={styles.quiet} role="status">
        {t.delivery.voteCloses} {you.vote ? t.vote.canChange : t.vote.secret}
        {waiting.length > 0 && you.vote ? t.vote.missing(listNames(waiting, t), waiting.length > 1) : ''}
      </p>
    </main>
  );
}

export function ReadyCheck({ session, you, now }: { session: SessionView; you: YouView; now: number }) {
  const game = session.game!;
  const t = useT();
  const lang = useLang();
  const copy = t.games[game];
  const choice = ramiroScene(lang, session, 'choice', you);
  return (
    <main className={styles.screen}>
      {/* No second confirmation: the vote was it. How to play, then the match starts by itself. */}
      <div className={pre.countdown} role="status">
        <p className={styles.text}>{t.ready.starts}</p>
        {session.readyDeadlineAt && (
          <div className={styles.clock}>
            <TimeLeft now={now} endsAt={session.readyDeadlineAt} total={session.timings.introHold} label={t.ready.time} size="large" />
          </div>
        )}
      </div>
      {/* The chosen game takes the page: its color, its name, how to play it. */}
      <section className={`${styles.field} ${pre.intro}`} data-tone={GAME_SURFACE[game]}>
        <div className={pre.introArt}><GameWindow game={game} wide /></div>
        <p className={pre.introKicker}>{session.vote?.drawn ? t.ready.drawn : t.ready.chosen}</p>
        <h1 className={pre.introName}>{copy.name}</h1>
        <p className={styles.lead}>{copy.howTo}</p>
        {game === 'cards' && lang !== 'pt' && <p className={styles.text}><strong>{t.answersInPt}</strong></p>}
        <p className={pre.introRule}>
          <span>{copy.rounds(session.rounds ?? 0)}</span>
          <span>{copy.scoring}</span>
          {session.extraLimit && <span>{t.competition.policy(session.extraLimit)}</span>}
        </p>
      </section>
      {choice && <PhoneLine {...choice} />}
    </main>
  );
}
