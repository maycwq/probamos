import { SpeechAvailable } from '../ui/Speech.tsx';
import { useEffect, useRef, useState } from 'react';
import { Marker } from '../art/Marker.tsx';
import { useAssetAck } from '../net/preload.ts';
import { phoneStorage } from '../net/storage.ts';
import { useServerClock, useStation } from '../net/useStation.ts';
import type { Reset, SessionView, StationView } from '../shared/protocol.ts';
import { MARKERS } from '../shared/seats.ts';
import { browserLang, isLang, LangProvider, type Lang } from '../i18n/lang.tsx';
import { UI } from '../i18n/ui.ts';
import { BancadaControl } from './BancadaControl.tsx';
import { CardsControl } from './CardsControl.tsx';
import { EyesControl } from './EyesControl.tsx';
import { Join } from './Join.tsx';
import { Ended, Paused, Result, Spectating } from './Outcome.tsx';
import { Lobby, ReadyCheck, Voting } from './Pregame.tsx';
import styles from './phone.module.css';
import { LeaveSheet } from './LeaveSheet.tsx';

interface Ending {
  reason: Reset['reason'];
  ended?: Reset['ended'];
  last?: SessionView;
}

export function Play() {
  const params = new URLSearchParams(location.search);
  const [joinCode, setJoinCode] = useState(() => params.get('c')?.toUpperCase() ?? '');
  const joinRef = useRef(joinCode);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [leaving, setLeaving] = useState(false);
  // Each phone speaks its own language; nobody else's screen changes with it.
  const [lang, setLangState] = useState<Lang>(() => { const saved = phoneStorage.lang(); return isLang(saved) ? saved : browserLang(); });
  const setLang = (next: Lang) => { setLangState(next); phoneStorage.setLang(next); };
  const t = UI[lang];
  const lastSession = useRef<SessionView | null>(null);

  const station = useStation(
    'play',
    () => ({ resume: phoneStorage.resume(), joinCode: joinRef.current || undefined }),
    {
      onCredentials: (resume) => {
        phoneStorage.setResume(resume);
        setEnding(null);
      },
      // The seat is over: forget everything this phone kept.
      onReset: (reason, ended) => {
        phoneStorage.wipe();
        setLeaving(false);
        setEnding({ reason, ended, last: lastSession.current ?? undefined });
      },
    },
  );
  const view: StationView | null = station.view;
  const session = view?.you ? view.session : null;
  if (session) lastSession.current = session;
  const now = useServerClock(station.serverNow, 200);

  const me = session?.seats.find((s) => s.participantId === view?.you?.participantId);
  useAssetAck(session, 'play', !!me?.loading, station.send);

  useEffect(() => {
    document.title = '¿probamos?';
    document.documentElement.lang = { pt: 'pt-BR', es: 'es-ES', en: 'en', fr: 'fr' }[lang];
  }, [lang]);

  const screenKey = session ? [session.sessionId, session.phase, session.challenge?.challengeId].join('/') : ending ? 'ended' : 'entry';
  const previousScreen = useRef(screenKey);
  useEffect(() => {
    if (previousScreen.current === screenKey) return;
    previousScreen.current = screenKey;
    if (document.querySelector('dialog[open]') || document.activeElement?.closest('header')) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    const target = document.querySelector<HTMLElement>('main h1, main, form h1');
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  }, [screenKey]);

  if (ending && !view?.you) {
    return (
      <LangProvider lang={lang}><Ended
        lang={lang}
        onLang={setLang}
        ending={ending}
        onAgain={() => {
          setEnding(null);
          joinRef.current = '';
          setJoinCode('');
          history.replaceState(null, '', '/play');
          station.rehello();
        }}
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
        onCode={(code) => {
          joinRef.current = code;
          setJoinCode(code);
          history.replaceState(null, '', code ? `/play?c=${code}` : '/play');
          station.rehello();
        }}
        send={station.send}
      /></LangProvider>
    );
  }

  const you = view.you;
  const marker = MARKERS[you.seat];
  let screen;
  switch (session.phase) {
    case 'lobby':
      screen = <Lobby session={session} you={you} send={station.send} />;
      break;
    case 'voting':
      screen = <Voting session={session} you={you} now={now} send={station.send} />;
      break;
    case 'ready':
      screen = <ReadyCheck session={session} now={now} />;
      break;
    case 'preparing':
    case 'active':
    case 'reveal': {
      const game = session.challenge?.data.game;
      if (me && !me.inPlay) screen = <Spectating session={session} />;
      else if (game === 'eyes') screen = <EyesControl key={session.challenge!.challengeId} session={session} you={you} now={now} send={station.send} />;
      else if (game === 'bancada') screen = <BancadaControl key={session.challenge!.challengeId} session={session} you={you} now={now} send={station.send} />;
      else if (game === 'cards') screen = <CardsControl key={session.challenge!.challengeId} session={session} you={you} now={now} send={station.send} />;
      break;
    }
    case 'paused':
      screen = <Paused session={session} now={now} />;
      break;
    case 'result':
      screen = <Result session={session} you={you} now={now} />;
      break;
    default:
      screen = null;
  }

  return (
    <LangProvider lang={lang}><SpeechAvailable.Provider value={station.status === 'open'}><div className={styles.phone} data-color={marker.color}>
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
      {screen}
      {leaving && (
        <LeaveSheet
          session={session}
          onCancel={() => setLeaving(false)}
          onLeave={async () => {
            return station.send({ c: 'leave', from: session.phase });
          }}
        />
      )}
    </div></SpeechAvailable.Provider></LangProvider>
  );
}
