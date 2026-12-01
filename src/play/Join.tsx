import { useState } from 'react';
import { Wordmark } from '../art/Wordmark.tsx';
import type { LinkStatus } from '../net/client.ts';
import { useT, type Lang } from '../i18n/lang.tsx';
import { checkNickname } from '../shared/nickname.ts';
import { NICKNAME_MAX_GRAPHEMES, NICKNAME_MIN_GRAPHEMES } from '../shared/rules.ts';
import { LangChoice } from './LangChoice.tsx';
import type { Command, Reply, StationView } from '../shared/protocol.ts';
import styles from './phone.module.css';
import join from './Join.module.css';

export function Join({
  lang, onLang, view, status, joinCode, onCode, send,
}: { lang: Lang; onLang: (lang: Lang) => void; view: StationView | null; status: LinkStatus; joinCode: string; onCode: (code: string) => void; send: (c: Command) => Promise<Reply> }) {
  const [code, setCode] = useState(joinCode);
  const [nickname, setNickname] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const [codeHint, setCodeHint] = useState('');
  // A round code is 5 letters.
  const go = (value: string) => {
    if (/^[A-Z]{5}$/.test(value)) onCode(value);
    else setCodeHint(t.join.codeShort);
  };
  const joinStatus = view?.join?.status ?? 'unknown';
  const check = checkNickname(nickname);
  const t = useT();
  const nickMessage = (p: NonNullable<typeof check.problem>) => (p === 'too-short' ? t.nickname['too-short'](NICKNAME_MIN_GRAPHEMES) : p === 'too-long' ? t.nickname['too-long'](NICKNAME_MAX_GRAPHEMES) : t.nickname[p]);
  const problem = touched && !check.ok ? nickMessage(check.problem!) : '';

  const header = (
    <header className={join.brand}>
      <Wordmark className={join.mark} />
      <LangChoice lang={lang} onLang={onLang} />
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
            go(code.trim().toUpperCase());
          }}
        >
          <h1 className={styles.command}>{t.join.codeTitle}</h1>
          <p className={styles.lead}>{t.join.codeText}</p>
          <div className={styles.inputGroup}>
            <label className={styles.label} htmlFor="code">{t.join.codeLabel}</label>
            {/* Five letter cells drawn over the real field, which keeps typing, pasting and screen readers. */}
            <div className={join.cells} data-invalid={known || !!codeHint ? '' : undefined}>
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} className={join.cell} data-next={i === code.length ? '' : undefined} aria-hidden="true">
                  {code[i] ?? ''}
                </span>
              ))}
              <input
              id="code"
              className={join.codeInput}
              value={code}
              onChange={(e) => {
                const next = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
                setCode(next);
                setCodeHint('');
                // A complete code goes on by itself, as one-time codes do.
                if (next.length === 5) go(next);
              }}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              inputMode="text"
              aria-invalid={known || !!codeHint ? true : undefined}
              aria-describedby={known || codeHint ? 'code-error' : undefined}
            />
            </div>
            {(codeHint || known) && (
              <p id="code-error" className={styles.error} role="alert">
                {codeHint || t.join.codeUnknown}
              </p>
            )}
          </div>
          <div className={styles.actions}>
            <button className={styles.primary} type="submit">
              {t.join.continue}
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
          <h1 className={styles.command}>{joinStatus === 'full' ? t.join.full : t.join.closed}</h1>
          <p className={styles.lead}>{t.join.closedText}</p>
        </main>
      </div>
    );
  }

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
          if (!reply.ok) setServerError((reply.code && t.reject[reply.code]) || t.join.failed);
        }}
      >
        <p className={styles.folio}>
          <span>{t.join.roundCode(joinCode)}</span>
          <span>{t.join.seatsTaken(taken)}</span>
        </p>
        <h1 className={styles.command}>{t.join.nickTitle}</h1>
        <p className={styles.lead}>{t.join.nickHint}</p>
        <div className={styles.inputGroup}>
          <label className={styles.label} htmlFor="nickname">{t.join.nickLabel}</label>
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
        <div className={styles.actions}>
          {serverError && (
            <p className={styles.error} role="alert">
              {serverError}
            </p>
          )}
          <button className={styles.primary} type="submit" disabled={busy || status !== 'open'}>
            {busy ? t.join.joining : t.join.join}
          </button>
        </div>
      </form>
    </div>
  );
}
