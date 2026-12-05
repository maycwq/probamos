import { RadioGroup, radioTab } from '../ui/RadioGroup.tsx';
import { ramiroScene } from '../i18n/ramiro.ts';
import { Bubble } from '../ui/Speech.tsx';
import { useRamiroTalk } from '../ui/useRamiroTalk.ts';
import { LANG_NAME, LANG_TAG, LANGS, useT, type Lang } from '../i18n/lang.tsx';
import { useRef, useState, type CSSProperties } from 'react';
import { useQr } from '../ui/useQr.ts';
import { EmptySeat, Marker } from '../art/Marker.tsx';
import { Ramiro } from '../art/Ramiro.tsx';
import { Wordmark } from '../art/Wordmark.tsx';
import type { RoomView, SessionView } from '../shared/protocol.ts';
import { GAME_IDS, MAX_PLAYERS } from '../shared/rules.ts';
import { SEATS } from '../shared/seats.ts';
import styles from './Lobby.module.css';

/** This screen's own language. Every phone and every other screen keeps its own. */
function Languages({ lang, onLang }: { lang: Lang; onLang: (lang: Lang) => void }) {
  const t = useT();
  return (
    <RadioGroup className={styles.langs} aria-label={t.stage.lobby.language}>
      {LANGS.map((code: Lang) => (
        <button key={code} type="button" role="radio" aria-checked={code === lang} tabIndex={radioTab(code === lang, true, false)} lang={LANG_TAG[code]} className={styles.lang} onClick={() => onLang(code)}>
          {LANG_NAME[code]}
        </button>
      ))}
    </RadioGroup>
  );
}

/**
 * A screen that watches no room yet. Its QR starts a room on the phone that reads
 * it, and this screen shows that room; a room that already exists is watched by
 * typing its code. Nothing typed here can touch a match: a screen only watches.
 */
export function Pairing({ pairUrl, missing, online, onCode, lang, onLang }: { pairUrl?: string; missing?: string; online: boolean; onCode: (code: string) => void; lang: Lang; onLang: (lang: Lang) => void }) {
  const qr = useQr(pairUrl);
  const t = useT();
  const p = t.stage.pairing;
  const [code, setCode] = useState('');
  const input = useRef<HTMLInputElement>(null);
  // Alone at its stand, the screen still has someone behind the counter.
  const talk = useRamiroTalk({ pace: 'pairing', pool: 'pairing', surface: 'stage', lang, scene: `pairing:${lang}`, enabled: online && !missing });
  return (
    <section className={styles.lobby} aria-label={p.aria}>
      <div className={styles.scene}>
        <div className={styles.signature}><Wordmark className={styles.mark} /></div>
        <div className={styles.column}>
          <div className={styles.copy}>
            <h1 className={styles.title}>{p.title}</h1>
            <p className={styles.lead}>{p.lead}</p>
          </div>
          <form
            className={styles.watch}
            onSubmit={(e) => {
              e.preventDefault();
              if (/^[A-Z]{5}$/.test(code)) onCode(code);
              else input.current?.focus();
            }}
          >
            <label className={styles.watchLabel} htmlFor="watch-code">{p.codeLabel}</label>
            {/* Five underlined cells, the same the phones show; the real field takes the typing. */}
            <div className={styles.watchCells} data-invalid={missing && code === '' ? '' : undefined}>
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} aria-hidden="true" data-next={i === code.length ? '' : undefined}>{code[i] ?? ''}</span>
              ))}
              <input
                ref={input}
                id="watch-code"
                className={styles.watchInput}
                value={code}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                onChange={(e) => {
                  const next = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
                  setCode(next);
                  if (next.length === 5) onCode(next);
                }}
              />
            </div>
            <button type="submit" className={styles.watchGo} disabled={!online || code.length !== 5}>{p.watch}</button>
          </form>
        </div>

        <div className={styles.foot}>
          <p className={styles.status} role="status">
            {!online ? t.stage.offline : missing ? p.missing(missing) : p.only}
          </p>
          <Languages lang={lang} onLang={onLang} />
        </div>

        <div className={styles.window}>
          <Ramiro act={talk.performance?.act ?? 'welcome'} className={styles.ramiro} />
          <Bubble intensity={1} eventId={talk.performance?.id} line={talk.performance?.line ?? ''} leaving={talk.leaving} tail="down-left" className={styles.bubble} delay={200} />
          <div className={styles.plate}>
            {pairUrl ? (
              <>
                <div className={styles.qr} role="img" aria-label={p.qr} dangerouslySetInnerHTML={{ __html: qr }} />
                <p className={styles.scan}>{t.stage.lobby.scan}</p>
                <p className={styles.manual}>{p.scanText}</p>
              </>
            ) : (
              <p className={styles.manual}>{p.noQr}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * The room's entrance on a big screen. The QR code, the address shown and the code
 * all come from one link the server builds from the public address (PUBLIC_URL),
 * so they always lead to this room. The page's own address is never used here.
 */
export function Lobby({ session, room, online, lang, onLang, onLeave }: { session: SessionView; room?: RoomView; online: boolean; lang: Lang; onLang: (lang: Lang) => void; onLeave: () => void }) {
  const url = room?.joinUrl ?? '';
  const qr = useQr(url);
  const joinCode = room?.code ?? '';

  const taken = session.seats.length;
  const full = taken >= MAX_PLAYERS;
  // What a person types: the public host and /play, then the code (the QR carries the code already).
  const typed = url ? `${new URL(url).host}/play` : '';
  const t = useT();
  const l = t.stage.lobby;

  const games = session.eligibleGames ?? GAME_IDS;
  const available = games.length > 0;
  const base = ramiroScene(lang, session, 'lobby');
  const talk = useRamiroTalk({ pace: 'room', pool: 'room', surface: 'stage', lang, scene: `room:${joinCode}:${taken}:${lang}`, base, room: joinCode, seats: taken, enabled: online && available && !!joinCode });
  const host = talk.performance;
  const occupancy = taken < 2 ? l.needTwo(taken, MAX_PLAYERS) : l.canStartSelf(taken, MAX_PLAYERS);
  return (
    <section className={styles.lobby} aria-label={l.aria}>
      <div className={styles.scene}>
        <div className={styles.signature}><Wordmark className={styles.mark} /></div>
        <div className={styles.column} data-blocked={available ? undefined : ''}>
          <div className={styles.copy}>
            <h1 className={styles.title}>{available ? l.title : t.delivery.unavailable}</h1>
            <p className={styles.lead}>{available ? l.lead : t.delivery.unavailableDetail}</p>
          </div>

          {available && <ol className={styles.seats} aria-label={l.seats}>
            {SEATS.map((seat) => {
              const s = session.seats.find((x) => x.seat === seat);
              return (
                <li key={seat} className={styles.seat} data-filled={s ? '' : undefined} data-offline={s && !s.connected ? '' : undefined}>
                  {s ? <Marker seat={seat} size="100%" /> : <EmptySeat seat={seat} size="100%" />}
                  <span className={styles.seatName}>{s ? s.nickname : l.free}</span>
                  {s && !s.connected && <span className={styles.seatNote}>{l.reconnecting}</span>}
                </li>
              );
            })}
          </ol>}
        </div>

        {/* The counter carries the room's status, its games and this screen's language. */}
        <div className={styles.foot}>
          <p className={styles.status} role="status">
            {!online ? t.stage.offline : available ? occupancy : ''}
          </p>
          {available && <p className={styles.games}>
            {games.map((g) => <span key={g}>{t.games[g].verb}</span>)}
          </p>}
          <Languages lang={lang} onLang={onLang} />
          <button type="button" className={styles.leave} onClick={onLeave}>{l.otherRoom}</button>
        </div>

        <div className={styles.window}>
          <Ramiro act={host?.act ?? 'wait'} className={styles.ramiro} />
          <Bubble intensity={host?.intensity} eventId={host?.id} line={host?.line ?? ''} leaving={talk.leaving} tail="down-left" className={styles.bubble} delay={host === base ? 900 : 200} />
          {/* Offline, the room may be gone with the server: no QR until the link is back. */}
          {available && online && <div className={styles.plate} data-full={full ? '' : undefined}>
            {full ? (
              <div className={styles.full}>
                <p className={styles.fullTitle}>{l.full}</p>
                <p className={styles.fullText}>{l.fullText}</p>
              </div>
            ) : (
              <>
                <div className={styles.qr} role="img" aria-label={l.qr(url)} dangerouslySetInnerHTML={{ __html: qr }} />
                <p className={styles.scan}>{l.scan}</p>
                <p className={styles.manual}>
                  {l.orOpen} <strong style={{ '--chars': typed.length } as CSSProperties}>{typed}</strong> {l.andType}
                </p>
                {/* The same five cells the phone shows when the code is typed. */}
                <p className={styles.code} aria-label={l.code(joinCode.split('').join(' '))}>
                  {joinCode.split('').map((ch, i) => <span key={i} aria-hidden="true">{ch}</span>)}
                </p>
              </>
            )}
          </div>}
        </div>
      </div>
    </section>
  );
}
