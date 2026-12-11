import { ramiroLine } from '../i18n/ramiro.ts';
import { Bubble } from '../ui/Speech.tsx';
import { LANG_NAME, LANGS, useLang, useT, type Lang } from '../i18n/lang.tsx';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import QRCode from 'qrcode';
import { EmptySeat, Marker } from '../art/Marker.tsx';
import type { RamiroAct } from '../art/Ramiro.tsx';
import { RamiroRig, type Cue } from '../art/ramiro/RamiroRig.tsx';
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
  const url = joinUrl ?? '';

  useEffect(() => {
    if (!url) return setQr('');
    QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#351E30', light: '#0000' } })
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

  return (
    <section className={styles.lobby} aria-label={l.aria}>
      <Wordmark className={styles.mark} />
      <LobbyHost taken={taken} line={ramiroLine(lang, 'reception')} />
      <Bubble line={ramiroLine(lang, 'reception')} tail="down-left" className={styles.bubble} delay={900} />

      <div className={styles.column}>
      <div className={styles.copy}>
        <h1 className={styles.title}>{l.title}</h1>
        <p className={styles.lead}>{l.lead}</p>
      </div>

      <ol className={styles.seats} aria-label={l.seats}>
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
      </ol>

      {/* The poster's footer: a rule, the three games as its middot line, the screen's language. */}
      <div className={styles.foot}>
        <p className={styles.games}>
          {GAME_IDS.map((g) => <span key={g}>{t.games[g].verb}</span>)}
        </p>
        {/* The notebook's language, chosen here between rounds; each phone chooses its own. */}
        <div className={styles.langs} role="radiogroup" aria-label={l.language}>
          {LANGS.map((code: Lang) => (
            <button key={code} type="button" role="radio" aria-checked={code === lang} lang={code} className={styles.lang} onClick={() => send({ c: 'set-lang', lang: code })}>
              {LANG_NAME[code]}
            </button>
          ))}
        </div>
      </div>
      </div>

      <div className={styles.plate} data-full={full ? '' : undefined}>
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
      </div>

      <p className={styles.status} role="status">
        {taken < 2 ? l.needTwo(taken, MAX_PLAYERS) : l.canStartSelf(taken, MAX_PLAYERS)}
      </p>
    </section>
  );
}

/**
 * The host at the door. Every arrival gets a reaction (the first one bigger,
 * the table complete gets the biggest); someone leaving gets a sigh. Left alone
 * with an empty room for long, he wanders into a little performance of his own
 * and comes back to the open arms of the invitation.
 */
function LobbyHost({ taken, line }: { taken: number; line: string }) {
  const [act, setAct] = useState<RamiroAct>('welcome');
  const [cue, setCue] = useState<Cue | null>(null);
  const before = useRef(taken);
  const quietSince = useRef(Date.now());

  useEffect(() => {
    const was = before.current;
    before.current = taken;
    if (taken === was) return;
    quietSince.current = Date.now();
    setAct('welcome');
    if (taken < was) return setCue({ beat: 'sigh', key: Date.now() });
    if (taken >= MAX_PLAYERS) {
      setAct('surprise');
      const back = window.setTimeout(() => setAct('welcome'), 2600);
      return () => window.clearTimeout(back);
    }
    setCue({ beat: was === 0 ? 'double-take' : taken % 2 ? 'hop' : 'flourish', key: Date.now() });
  }, [taken]);

  // An empty room: every so often a little scene of his own, never the same twice in a row.
  useEffect(() => {
    const bits: RamiroAct[][] = [['idea'], ['explain'], ['hint'], ['doubt', 'idea']];
    let last = -1;
    let timers: number[] = [];
    const tick = window.setInterval(() => {
      if (Date.now() - quietSince.current < 26000 || timers.length) return;
      let k = Math.floor(Math.random() * bits.length);
      if (k === last) k = (k + 1) % bits.length;
      last = k;
      const steps = bits[k]!;
      quietSince.current = Date.now();
      steps.forEach((a, i) => timers.push(window.setTimeout(() => setAct(a), i * 2800)));
      timers.push(window.setTimeout(() => { setAct('welcome'); timers = []; }, steps.length * 2800 + 1200));
    }, 2000);
    return () => {
      window.clearInterval(tick);
      timers.forEach(window.clearTimeout);
    };
  }, []);

  return <RamiroRig act={act} temper="show" look={1} cue={cue} talk={{ line, delay: 900 }} className={styles.ramiro} />;
}
