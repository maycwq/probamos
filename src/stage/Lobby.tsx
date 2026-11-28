import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { EmptySeat, Marker } from '../art/Marker.tsx';
import { Ramiro } from '../art/Ramiro.tsx';
import { Wordmark } from '../art/Wordmark.tsx';
import type { SessionView } from '../shared/protocol.ts';
import { MAX_PLAYERS } from '../shared/rules.ts';
import { SEATS } from '../shared/seats.ts';
import styles from './Lobby.module.css';

/** The QR must point at an address phones can reach; ?origin= overrides localhost setups. */
function publicOrigin(): string {
  return new URLSearchParams(location.search).get('origin') ?? location.origin;
}

export function Lobby({ session, joinUrlPath, joinCode }: { session: SessionView; joinUrlPath?: string; joinCode?: string }) {
  const [qr, setQr] = useState<string>('');
  const url = joinUrlPath ? `${publicOrigin()}${joinUrlPath}` : '';

  useEffect(() => {
    if (!url) return setQr('');
    QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#351E30', light: '#0000' } })
      .then(setQr)
      .catch(() => setQr(''));
  }, [url]);

  const taken = session.seats.length;
  const full = taken >= MAX_PLAYERS;
  const host = publicOrigin().replace(/^https?:\/\//, '');

  return (
    <section className={styles.lobby} aria-label="entrada">
      <Wordmark className={styles.mark} />
      <Ramiro act="welcome" className={styles.ramiro} />

      <div className={styles.column}>
      <div className={styles.copy}>
        <h1 className={styles.title}>Chega mais.</h1>
        <p className={styles.lead}>Duas ou três pessoas, um celular cada, três jogos para escolher.</p>
      </div>

      <ol className={styles.seats} aria-label="lugares">
        {SEATS.map((seat) => {
          const s = session.seats.find((x) => x.seat === seat);
          return (
            <li key={seat} className={styles.seat} data-filled={s ? '' : undefined} data-offline={s && !s.connected ? '' : undefined}>
              {s ? <Marker seat={seat} size="100%" /> : <EmptySeat seat={seat} size="100%" />}
              <span className={styles.seatName}>{s ? s.nickname : 'lugar livre'}</span>
              {s && !s.connected && <span className={styles.seatNote}>reconectando…</span>}
            </li>
          );
        })}
      </ol>

      <p className={styles.prize}>
        {session.prize.mode === 'prized'
          ? 'Esta rodada vale um alfajor de maicena.'
          : session.prize.reason === 'no-stock'
            ? 'Rodada sem prêmio: os alfajores acabaram por enquanto.'
            : 'Rodada sem prêmio, só pela brincadeira.'}
      </p>
      </div>

      <div className={styles.plate} data-full={full ? '' : undefined}>
        {full ? (
          <div className={styles.full}>
            <p className={styles.fullTitle}>Mesa completa.</p>
            <p className={styles.fullText}>A próxima rodada abre logo depois desta.</p>
          </div>
        ) : (
          <>
            <div className={styles.qr} role="img" aria-label={`QR code para entrar: ${url}`} dangerouslySetInnerHTML={{ __html: qr }} />
            <p className={styles.scan}>Aponte a câmera do celular</p>
            <p className={styles.manual}>
              ou abra <strong>{host}/play</strong> e digite
            </p>
            <p className={styles.code} aria-label={`código ${joinCode?.split('').join(' ')}`}>{joinCode}</p>
          </>
        )}
      </div>

      <p className={styles.status} role="status">
        {taken < 2
          ? `${taken} de ${MAX_PLAYERS} lugares · são precisas pelo menos duas pessoas`
          : `${taken} de ${MAX_PLAYERS} lugares · a equipe fecha o grupo quando vocês quiserem começar`}
      </p>
    </section>
  );
}
