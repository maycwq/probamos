import { RamiroRoom, SpeechAvailable } from '../ui/Speech.tsx';
import { useEffect, useRef, useState } from 'react';
import { Marker } from '../art/Marker.tsx';
import { useAssetAck } from '../net/preload.ts';
import { phoneStorage } from '../net/storage.ts';
import { useServerClock, useStation } from '../net/useStation.ts';
import type { Reset, SessionView, StationView } from '../shared/protocol.ts';
import { MARKERS } from '../shared/seats.ts';
import { browserLang, isLang, LANG_TAG, LangProvider, type Lang } from '../i18n/lang.tsx';
import { UI } from '../i18n/ui.ts';
import { BancadaControl } from './BancadaControl.tsx';
import { CardsControl } from './CardsControl.tsx';
import { EyesControl } from './EyesControl.tsx';
import { Join } from './Join.tsx';
import { Ended, Paused, Result } from './Outcome.tsx';
import { Lobby, ReadyCheck, Voting } from './Pregame.tsx';
import { useMoment } from '../ui/useMoment.ts';
import { ACT, Curtain } from '../stage/Curtain.tsx';
import styles from './phone.module.css';
import { LeaveSheet } from './LeaveSheet.tsx';

interface Ending {
  reason: Reset['reason'];
  ended?: Reset['ended'];
  last?: SessionView;
  /** The room this phone was in: its code still works for the room's next match. */
  room?: string;
}

const CODE = /^[A-Z]{5}$/;
const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;

/**
 * The whole game on one phone. A phone can start a room (from the home page or a
 * big screen's QR), join one by link, QR or code, play every step and see every
 * result without any other screen.
 */
/** A new screen starts at its top, with its heading in focus. */
function startScreen() {
  // Never pull focus out of a sheet, the masthead or a field someone was just sent to.
  if (document.querySelector('dialog[open]') || document.activeElement?.closest('header') || document.activeElement?.matches('input, textarea')) return;
  window.scrollTo({ top: 0, behavior: 'instant' });
  const target = document.querySelector<HTMLElement>('main h1, main, form h1');
  if (target) {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
}

export function Play() {
  const [params] = useState(() => new URLSearchParams(location.search));
  const [joinCode, setJoinCode] = useState(() => {
    const code = params.get('c')?.trim().toUpperCase() ?? '';
    return CODE.test(code) ? code : '';
  });
  // A big screen's QR: this phone starts (or joins) the room that screen will show.
  const [screen, setScreen] = useState(() => {
    const token = params.get('tela') ?? '';
    return TOKEN.test(token) ? token : '';
  });
  const [creating, setCreating] = useState(() => params.has('nova'));
  const joinRef = useRef(joinCode);
  const screenRef = useRef(screen);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [leaving, setLeaving] = useState(false);
  // Each phone speaks its own language; nobody else's screen changes with it.
  const [lang, setLangState] = useState<Lang>(() => { const saved = phoneStorage.lang(); return isLang(saved) ? saved : browserLang(); });
  const setLang = (next: Lang) => { setLangState(next); phoneStorage.setLang(next); };
  const t = UI[lang];
  const lastSession = useRef<SessionView | null>(null);
  const lastRoom = useRef<string | undefined>(undefined);

  const station = useStation(
    'play',
    () => ({ resume: phoneStorage.resume(), joinCode: joinRef.current || undefined, screen: screenRef.current || undefined }),
    {
      onCredentials: (resume) => {
        phoneStorage.setResume(resume);
        setEnding(null);
      },
      // The seat is over: forget everything this phone kept, except which room it was.
      onReset: (reason, ended) => {
        const keepLang = phoneStorage.lang();
        phoneStorage.wipe();
        phoneStorage.setLang(keepLang);
        setLeaving(false);
        setEnding({ reason, ended, last: lastSession.current ?? undefined, room: lastRoom.current });
      },
    },
  );
  const view: StationView | null = station.view;
  const session = view?.you ? view.session : null;
  if (session) lastSession.current = session;
  if (view?.you && view.room) lastRoom.current = view.room.code;
  const now = useServerClock(station.serverNow, 200);
  const moment = useMoment(session, t);

  const me = session?.seats.find((s) => s.participantId === view?.you?.participantId);
  useAssetAck(session, !!me?.loading, station.send);

  useEffect(() => {
    document.title = '¿probamos?';
    document.documentElement.lang = LANG_TAG[lang];
  }, [lang]);

  // A seated phone's address names its room, so a reload or a shared tab lands there.
  const seatedRoom = view?.you ? view.room?.code : undefined;
  useEffect(() => {
    if (!seatedRoom) return;
    joinRef.current = seatedRoom;
    screenRef.current = '';
    history.replaceState(null, '', `/play?c=${seatedRoom}`);
  }, [seatedRoom]);

  const screenKey = session ? [session.sessionId, session.phase, session.challenge?.challengeId].join('/') : ending ? 'ended' : `entry/${view?.join?.status ?? ''}`;
  const previousScreen = useRef(screenKey);
  useEffect(() => {
    if (previousScreen.current === screenKey) return;
    previousScreen.current = screenKey;
    startScreen();
  }, [screenKey]);

  /** Where this phone goes next, before it has a seat: a room's code, a new room, or the start. */
  const go = (next: { code?: string; create?: boolean }) => {
    setEnding(null);
    joinRef.current = next.code ?? '';
    screenRef.current = '';
    setJoinCode(next.code ?? '');
    setScreen('');
    setCreating(!!next.create);
    history.replaceState(null, '', next.code ? `/play?c=${next.code}` : next.create ? '/play?nova' : '/play');
    station.rehello();
  };

  if (ending && !view?.you) {
    return (
      <LangProvider lang={lang}><Ended
        lang={lang}
        onLang={setLang}
        ending={ending}
        onRoom={ending.room ? () => go({ code: ending.room }) : undefined}
        onNew={() => go({ create: true })}
        onCode={() => go({})}
      /></LangProvider>
    );
  }

  if (!view?.you || !session) {
    return (
      <LangProvider lang={lang}><Join
        lang={lang}
        onLang={setLang}
        view={view}
        status={station.status}
        joinCode={joinCode}
        screen={screen}
        creating={creating}
        onCode={(code) => go({ code })}
        onCreate={() => go({ create: true })}
        send={station.send}
      /></LangProvider>
    );
  }

  const you = view.you;
  const marker = MARKERS[you.seat];
  let screenBody;
  switch (session.phase) {
    case 'lobby':
      screenBody = <Lobby session={session} you={you} room={view.room} send={station.send} />;
      break;
    case 'voting':
      screenBody = <Voting session={session} you={you} now={now} send={station.send} />;
      break;
    case 'ready':
      screenBody = <ReadyCheck session={session} you={you} now={now} />;
      break;
    case 'preparing':
    case 'active':
    case 'reveal': {
      // Out of a tiebreak, a phone still follows the whole scene, without controls.
      const game = session.challenge?.data.game;
      const playing = !me || me.inPlay;
      if (game === 'eyes') screenBody = <EyesControl key={session.challenge!.challengeId} session={session} you={you} now={now} send={station.send} playing={playing} />;
      else if (game === 'bancada') screenBody = <BancadaControl key={session.challenge!.challengeId} session={session} you={you} now={now} send={station.send} playing={playing} />;
      else if (game === 'cards') screenBody = <CardsControl key={session.challenge!.challengeId} session={session} you={you} now={now} send={station.send} playing={playing} />;
      break;
    }
    case 'paused':
      screenBody = <Paused session={session} now={now} />;
      break;
    case 'result':
      screenBody = <Result session={session} you={you} now={now} room={view.room} send={station.send} moment={moment} />;
      break;
    default:
      screenBody = null;
  }

  return (
    <LangProvider lang={lang}><SpeechAvailable.Provider value={station.status === 'open'}><RamiroRoom.Provider value={view.room?.code}><div className={styles.phone} data-color={marker.color}>
      <header className={styles.identity}>
        <Marker seat={you.seat} size={40} />
        <div className={styles.who}>
          <span className={styles.whoName}>{you.nickname}</span>
          <span className={styles.whoMeta}>
            {t.shell.youAre(marker.letter, marker.shape)}
          </span>
        </div>
        {session.phase !== 'result' && (
          <button type="button" className={styles.headerAction} onClick={() => setLeaving(true)}>
            {t.shell.leave}
          </button>
        )}
      </header>
      {station.status !== 'open' && (
        <p className={styles.offline} role="status">
          {t.shell.offline}
        </p>
      )}
      <Curtain act={ACT[session.phase]} game={session.game} onShown={startScreen}>{screenBody ?? <></>}</Curtain>
      {leaving && (
        <LeaveSheet
          session={session}
          onCancel={() => setLeaving(false)}
          onLeave={async () => {
            return station.send({ c: 'leave', from: session.phase });
          }}
        />
      )}
    </div></RamiroRoom.Provider></SpeechAvailable.Provider></LangProvider>
  );
}
