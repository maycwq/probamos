import { useState } from 'react';
import { Wordmark } from '../art/Wordmark.tsx';
import type { LinkStatus } from '../net/client.ts';
import { checkNickname, NICKNAME_MESSAGES } from '../shared/nickname.ts';
import type { Command, Reply, StationView } from '../shared/protocol.ts';
import { NICKNAME_MAX_GRAPHEMES } from '../shared/rules.ts';
import styles from './phone.module.css';
import join from './Join.module.css';

export function Join({
  view, status, joinCode, onCode, send,
}: { view: StationView | null; status: LinkStatus; joinCode: string; onCode: (code: string) => void; send: (c: Command) => Promise<Reply> }) {
  const [code, setCode] = useState(joinCode);
  const [nickname, setNickname] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const joinStatus = view?.join?.status ?? 'unknown';
  const check = checkNickname(nickname);
  const problem = touched && !check.ok ? NICKNAME_MESSAGES[check.problem!] : '';

  const header = (
    <header className={join.brand}>
      <Wordmark className={join.mark} />
    </header>
  );

  if (!joinCode || joinStatus === 'unknown') {
    const known = !!joinCode && view !== null && status === 'open';
    return (
      <div className={styles.phone}>
        {header}
        <form
          className={styles.screen}
          onSubmit={(e) => {
            e.preventDefault();
            const clean = code.trim().toUpperCase();
            if (clean) onCode(clean);
          }}
        >
          <h1 className={styles.title}>Entre pelo código do palco.</h1>
          <p className={styles.text}>Leia o QR do notebook com a câmera, ou digite o código que aparece embaixo dele.</p>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="code">código da rodada</label>
            <input
              id="code"
              className={`${styles.input} ${join.code}`}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5))}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              inputMode="text"
              aria-invalid={known ? true : undefined}
              aria-describedby={known ? 'code-error' : undefined}
            />
            {known && (
              <p id="code-error" className={styles.error} role="alert">
                Esse código não abre nenhuma rodada agora. Confira as letras no palco.
              </p>
            )}
          </div>
          <div className={styles.actions}>
            <button className={styles.primary} type="submit" disabled={code.length < 5}>
              continuar
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (joinStatus === 'full' || joinStatus === 'closed') {
    return (
      <div className={styles.phone}>
        {header}
        <main className={styles.screen}>
          <h1 className={styles.title}>{joinStatus === 'full' ? 'A mesa já está completa.' : 'Esta rodada já começou.'}</h1>
          <p className={styles.text}>Assim que ela terminar, a equipe abre outra. Leia o novo QR do palco para entrar.</p>
        </main>
      </div>
    );
  }

  const prize = view?.session?.prize;
  const taken = view?.session?.seats.length ?? 0;

  return (
    <div className={styles.phone}>
      {header}
      <form
        className={styles.screen}
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          setTouched(true);
          if (!check.ok || busy) return;
          setBusy(true);
          setServerError('');
          const reply = await send({ c: 'join', joinCode, nickname: check.display });
          setBusy(false);
          if (!reply.ok) setServerError(reply.message ?? 'Não deu para entrar. Tente de novo.');
        }}
      >
        <p className={styles.kicker}>
          rodada {joinCode} · {taken} de 3 lugares ocupados
        </p>
        <h1 className={styles.title}>Como podemos te chamar?</h1>
        <p className={styles.quiet}>Um apelido só para esta rodada. Ele aparece no palco.</p>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="nickname">apelido</label>
          <input
            id="nickname"
            className={styles.input}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            onBlur={() => nickname && setTouched(true)}
            autoComplete="nickname"
            autoCapitalize="words"
            enterKeyHint="go"
            maxLength={NICKNAME_MAX_GRAPHEMES * 2}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? 'nick-error' : undefined}
          />
          {problem && (
            <p id="nick-error" className={styles.error} role="alert">
              {problem}
            </p>
          )}
        </div>
        {prize && (
          <p className={join.prize}>
            {prize.mode === 'prized' ? 'Esta rodada vale um alfajor de maicena.' : 'Esta rodada não tem prêmio: é só pela brincadeira.'}
          </p>
        )}
        <div className={styles.actions}>
          {serverError && (
            <p className={styles.error} role="alert">
              {serverError}
            </p>
          )}
          <button className={styles.primary} type="submit" disabled={busy || status !== 'open'}>
            {busy ? 'entrando…' : 'entrar na rodada'}
          </button>
        </div>
      </form>
    </div>
  );
}
