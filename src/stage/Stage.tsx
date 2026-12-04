import { SpeechAvailable } from '../ui/Speech.tsx';
import { isLang, LANG_TAG, LangProvider, type Lang } from '../i18n/lang.tsx';
import { UI } from '../i18n/ui.ts';
import { useEffect } from 'react';
import { preloadImages, useAssetAck } from '../net/preload.ts';
import { useServerClock, useStation } from '../net/useStation.ts';
import { ramiroUrl, RAMIRO, type RamiroAct } from '../art/Ramiro.tsx';
import { KeyGate } from '../ui/KeyGate.tsx';
import { useKeepAcceptedKey, useStationKey } from '../ui/useStationKey.ts';
import { End } from './End.tsx';
import { Lobby } from './Lobby.tsx';
import { Match } from './Match.tsx';
import { Pause } from './Pause.tsx';
import { Ready } from './Ready.tsx';
import { Result } from './Result.tsx';
import styles from './Stage.module.css';
import { Vote } from './Vote.tsx';

export function Stage() {
  const [key, setKey] = useStationKey();
  const station = useStation('stage', () => ({ stationKey: key }));
  const view = station.view;
  useKeepAcceptedKey(key, view ? !!view.denied : undefined);
  const session = view?.session ?? null;
  const now = useServerClock(station.serverNow, 100);

  useAssetAck(session, 'stage', !!session?.stageLoading, station.send);

  // Ramiro's performances are decoded up front so he never pops in half-drawn.
  useEffect(() => {
    preloadImages((Object.keys(RAMIRO) as RamiroAct[]).map(ramiroUrl)).catch(() => {});
  }, []);

  useEffect(() => {
    document.title = '¿probamos? · palco';
  }, []);

  if (!key || view?.denied) {
    return (
      <KeyGate
        denied={!!view?.denied && !!key}
        onKey={(k) => {
          setKey(k);
          window.setTimeout(station.rehello, 0);
        }}
      />
    );
  }

  const lang: Lang = isLang(view?.lang) ? view!.lang! : 'pt';
  const t = UI[lang];
  // Before the first view the game server may still be waking up (free hosting sleeps when idle).
  let scene = (
    <div className={styles.opening}>
      {t.stage.opening}
      {station.status !== 'open' && <span className={styles.waking}>{t.stage.waking}</span>}
    </div>
  );
  if (session && view) {
    switch (session.phase) {
      case 'lobby':
        scene = station.status !== 'open' ? <div className={styles.opening} role="status">{t.stage.offline}</div> : <Lobby session={session} joinUrl={view.joinUrl} joinCode={view.joinCode} send={station.send} />;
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
        scene = <Match session={session} now={now} />;
        break;
      case 'paused':
        scene = <Pause session={session} now={now} />;
        break;
      case 'result':
        scene = <Result session={session} now={now} send={station.send} online={station.status === 'open'} />;
        break;
      case 'closed':
      case 'cancelled':
        scene = <End session={session} />;
        break;
    }
  }

  return (
    <LangProvider lang={lang}><SpeechAvailable.Provider value={station.status === 'open'}><div className={styles.stage} lang={LANG_TAG[lang]}>
      {scene}
      {station.status !== 'open' && session?.phase !== 'lobby' && (
        <p className={styles.link} role="status">
          {t.stage.offline}
        </p>
      )}
      {session?.contentStatus === 'development' && <p className={styles.devNote} data-reception={session.phase === 'lobby' || undefined}>{t.stage.devContent}</p>}
    </div></SpeechAvailable.Provider></LangProvider>
  );
}
