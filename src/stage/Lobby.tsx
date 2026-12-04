import { RadioGroup, radioTab } from '../ui/RadioGroup.tsx';
import { ramiroScene } from '../i18n/ramiro.ts';
import { Bubble } from '../ui/Speech.tsx';
import { LANG_NAME, LANGS, useLang, useT, type Lang } from '../i18n/lang.tsx';
import { useEffect, useState, type CSSProperties } from 'react';
import QRCode from 'qrcode';
import { EmptySeat, Marker } from '../art/Marker.tsx';
import { Ramiro } from '../art/Ramiro.tsx';
import { Wordmark } from '../art/Wordmark.tsx';
import type { Command, Reply, SessionView } from '../shared/protocol.ts';
import { GAME_IDS, MAX_PLAYERS } from '../shared/rules.ts';
import { SEATS } from '../shared/seats.ts';
import styles from './Lobby.module.css';

/**
 * The QR code, the address shown and the code all come from one link the server
 * builds from the public address (PUBLIC_URL), so they always lead to the same
 * open round. The page's own address is never used here.
 */
export function Lobby({ session, joinUrl, joinCode, send }: { session: SessionView; joinUrl?: string; joinCode?: string; send: (c: Command) => Promise<Reply> }) {
  const [qr, setQr] = useState<string>('');
  const [error, setError] = useState('');
  const url = joinUrl ?? '';

  useEffect(() => {
    if (!url) return setQr('');
    QRCode.toString(url, { type: 'svg', margin: 4, errorCorrectionLevel: 'M', color: { dark: '#351E30', light: '#FFF5E7' } })
      .then(setQr)
      .catch(() => setQr(''));
  }, [url]);

  const taken = session.seats.length;
  const full = taken >= MAX_PLAYERS;
  // What a person types: the public host and /play, then the code (the QR carries the code already).
  const typed = url ? `${new URL(url).host}/play` : '';
  const t = useT();
  const lang = useLang();
  const l = t.stage.lobby;

  const games = session.eligibleGames ?? GAME_IDS;
  const available = games.length > 0;
  const host = ramiroScene(lang, session, 'lobby');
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

        {/* The counter carries the shared room status, games and language controls. */}
        <div className={styles.foot}>
          <p className={styles.status} role="status">
            {error || (available ? occupancy : '')}
          </p>
          {available && <p className={styles.games}>
            {games.map((g) => <span key={g}>{t.games[g].verb}</span>)}
          </p>}
          {/* The notebook's language, chosen here between rounds; each phone chooses its own. */}
          <RadioGroup className={styles.langs} aria-label={l.language}>
            {LANGS.map((code: Lang) => (
              <button key={code} type="button" role="radio" aria-checked={code === lang} tabIndex={radioTab(code === lang, true, false)} lang={code} className={styles.lang} onClick={async () => { const reply = await send({ c: 'set-lang', lang: code }); setError(reply.ok ? '' : (reply.code && t.reject[reply.code]) || t.common.retry); }}>
                {LANG_NAME[code]}
              </button>
            ))}
          </RadioGroup>
        </div>

        <div className={styles.window}>
          <Ramiro act={host?.act ?? 'wait'} className={styles.ramiro} />
          <Bubble intensity={host?.intensity} eventId={host?.id} line={host?.line ?? ''} tail="down-left" className={styles.bubble} delay={900} />
          {available && <div className={styles.plate} data-full={full ? '' : undefined}>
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
                <p className={styles.code} aria-label={l.code(joinCode?.split('').join(' ') ?? '')}>
                  {(joinCode ?? '').split('').map((ch, i) => <span key={i} aria-hidden="true">{ch}</span>)}
                </p>
              </>
            )}
          </div>}
        </div>
      </div>
    </section>
  );
}
