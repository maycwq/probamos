import { RamiroRoom, SpeechAvailable } from '../ui/Speech.tsx';
import { browserLang, isLang, LANG_TAG, LangProvider, type Lang } from '../i18n/lang.tsx';
import { UI } from '../i18n/ui.ts';
import { useEffect, useRef, useState } from 'react';
import { preloadImages, usePreloadChallenge } from '../net/preload.ts';
import { screenStorage } from '../net/storage.ts';
import { useMoment } from '../ui/useMoment.ts';
import { useServerClock, useStation } from '../net/useStation.ts';
import { ramiroUrl, RAMIRO, type RamiroAct } from '../art/Ramiro.tsx';
import { preloadRamiroRig } from '../art/ramiro/RamiroRig.tsx';
import { ACT, Curtain } from './Curtain.tsx';
import { End } from './End.tsx';
import { Lobby, Pairing } from './Lobby.tsx';
import { Match } from './Match.tsx';
import { Pause } from './Pause.tsx';
import { Ready } from './Ready.tsx';
import { Result } from './Result.tsx';
import styles from './Stage.module.css';
import { Vote } from './Vote.tsx';

const CODE = /^[A-Z]{5}$/;

/**
 * A big screen. It watches one room and presents the same match every phone
 * plays: it holds no seat, sends no command and decides nothing. Any number of
 * screens may watch a room, each in its own language.
 */
export function Stage() {
  const [code, setCodeState] = useState<string | undefined>(() => {
    const fromUrl = new URLSearchParams(location.search).get('c')?.trim().toUpperCase();
    if (fromUrl && CODE.test(fromUrl)) {
      screenStorage.setCode(fromUrl);
      return fromUrl;
    }
    const saved = screenStorage.code();
    return saved && CODE.test(saved) ? saved : undefined;
  });
  const [token, setToken] = useState(() => screenStorage.token());
  const codeRef = useRef(code);
  const tokenRef = useRef(token);
  const station = useStation('stage', () => ({ joinCode: codeRef.current, screen: tokenRef.current }));
  const view = station.view;
  const session = view?.session ?? null;
  const now = useServerClock(station.serverNow, 100);
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = screenStorage.lang();
    return isLang(saved) ? saved : browserLang();
  });
  const setLang = (next: Lang) => {
    setLangState(next);
    screenStorage.setLang(next);
  };

  const watch = (next: string | undefined) => {
    codeRef.current = next;
    setCodeState(next);
    screenStorage.setCode(next);
    history.replaceState(null, '', next ? `/stage?c=${next}` : '/stage');
    station.rehello();
  };

  // Another room: a new token too, so the old QR (or a photo of it) no longer leads here.
  const leave = () => {
    const fresh = screenStorage.renew();
    tokenRef.current = fresh;
    setToken(fresh);
    watch(undefined);
  };

  // The room this screen's QR started: remembered, so a reload finds it again.
  const watching = view?.watch?.status === 'watching' ? view.watch.code : undefined;
  useEffect(() => {
    if (watching && watching !== codeRef.current) {
      codeRef.current = watching;
      setCodeState(watching);
      screenStorage.setCode(watching);
      history.replaceState(null, '', `/stage?c=${watching}`);
    }
  }, [watching]);

  usePreloadChallenge(session);

  // Ramiro's performances are decoded (and taken apart for his rig) up front so he never pops in half-drawn.
  useEffect(() => {
    preloadImages((Object.keys(RAMIRO) as RamiroAct[]).map(ramiroUrl)).catch(() => {});
    preloadRamiroRig();
  }, []);

  useEffect(() => {
    document.title = code ? `¿probamos? · ${code}` : '¿probamos? · tela grande';
    document.documentElement.lang = LANG_TAG[lang];
  }, [code, lang]);

  // While the phones load the first challenge the act's opening stays up: the cloth
  // falls once, on a scene that is ready to be seen.
  const opened = useRef<string>(undefined);
  if (session?.phase === 'active' || session?.phase === 'reveal') opened.current = session.sessionId;
  const opening = session?.phase === 'preparing' && opened.current !== session.sessionId && !!session.vote?.closed;

  const t = UI[lang];
  const moment = useMoment(session, t);
  // Before the first view the game server may still be waking up (free hosting sleeps when idle).
  let scene = (
    <div className={styles.opening}>
      {t.stage.opening}
      {station.status !== 'open' && <span className={styles.waking}>{t.stage.waking}</span>}
    </div>
  );
  if (view && !session) {
    scene = (
      <Pairing
        pairUrl={view.pairUrl}
        missing={view.watch?.status === 'unknown' ? view.watch.code : undefined}
        online={station.status === 'open'}
        onCode={watch}
        lang={lang}
        onLang={setLang}
      />
    );
  } else if (session && view) {
    switch (session.phase) {
      case 'lobby':
        scene = <Lobby session={session} room={view.room} online={station.status === 'open'} lang={lang} onLang={setLang} onLeave={leave} />;
        break;
      case 'voting':
        scene = <Vote session={session} now={now} />;
        break;
      case 'ready':
        scene = <Ready session={session} now={now} />;
        break;
      case 'preparing':
      case 'active':
      case 'reveal':
        scene = opening ? <Ready session={session} now={now} /> : <Match session={session} now={now} />;
        break;
      case 'paused':
        scene = <Pause session={session} now={now} />;
        break;
      case 'result':
        scene = <Result session={session} now={now} room={view.room} moment={moment} />;
        break;
      case 'closed':
      case 'cancelled':
        scene = <End session={session} />;
        break;
    }
  }

  return (
    <LangProvider lang={lang}><SpeechAvailable.Provider value={station.status === 'open'}><RamiroRoom.Provider value={view?.room?.code}><div className={styles.stage} lang={LANG_TAG[lang]}>
      <Curtain act={!session ? 'none' : opening ? 'ready' : ACT[session.phase]} game={session?.game}>{scene}</Curtain>
      {station.status !== 'open' && session && session.phase !== 'lobby' && (
        <p className={styles.link} role="status">
          {t.stage.offline}
        </p>
      )}
      {session?.contentStatus === 'development' && <p className={styles.devNote} data-reception={session.phase === 'lobby' || undefined}>{t.stage.devContent}</p>}
    </div></RamiroRoom.Provider></SpeechAvailable.Provider></LangProvider>
  );
}
