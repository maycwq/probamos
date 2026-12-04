import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BrandHeader } from './BrandHeader.tsx';
import type { LinkStatus } from '../net/client.ts';
import { listNames, useT, type Lang } from '../i18n/lang.tsx';
import { checkNickname } from '../shared/nickname.ts';
import { MAX_PLAYERS, NICKNAME_MAX_GRAPHEMES, NICKNAME_MIN_GRAPHEMES } from '../shared/rules.ts';
import type { Command, Reply, StationView } from '../shared/protocol.ts';
import styles from './phone.module.css';
import join from './Join.module.css';

type Send = (c: Command) => Promise<Reply>;

/** The one question before a seat: what to call you. Shared by starting a room and joining one. */
function NicknameForm({ folio, title, lead, action, busyLabel, onSubmit, connectionNote, alternate }: {
  folio?: ReactNode; title: string; lead: string; action: string; busyLabel: string;
  onSubmit: (nickname: string) => Promise<Reply>; connectionNote: ReactNode; alternate?: ReactNode;
}) {
  const t = useT();
  const [nickname, setNickname] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const check = checkNickname(nickname);
  const nickMessage = (p: NonNullable<typeof check.problem>) => (p === 'too-short' ? t.nickname['too-short'](NICKNAME_MIN_GRAPHEMES) : p === 'too-long' ? t.nickname['too-long'](NICKNAME_MAX_GRAPHEMES) : t.nickname[p]);
  const problem = touched && !check.ok ? nickMessage(check.problem!) : '';
  return (
    <form
      className={styles.screen}
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setTouched(true);
        if (!check.ok || busy) return;
        setBusy(true);
        setServerError('');
        const reply = await onSubmit(check.display);
        setBusy(false);
        // Starting or joining a room finds no approved content: say so plainly.
        if (!reply.ok) setServerError((reply.code === 'not-eligible' ? t.delivery.unavailableDetail : reply.code && t.reject[reply.code]) || t.join.failed);
      }}
    >
      {folio}
      <h1 className={styles.command}>{title}</h1>
      <p className={styles.lead}>{lead}</p>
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
          aria-describedby={problem ? 'nick-error' : 'nick-hint'}
        />
        {problem ? (
          <p id="nick-error" className={styles.error} role="alert">{problem}</p>
        ) : (
          <p id="nick-hint" className={styles.quiet}>{t.join.nickHint}</p>
        )}
      </div>
      <div className={styles.actions}>
        {connectionNote}
        {serverError && <p className={styles.error} role="alert">{serverError}</p>}
        <button className={styles.primary} type="submit" disabled={busy || !!connectionNote}>
          {busy ? busyLabel : action}
        </button>
        {alternate}
      </div>
    </form>
  );
}

export function Join({
  lang, onLang, view, status, joinCode, screen, creating, onCode, onCreate, send,
}: {
  lang: Lang; onLang: (lang: Lang) => void; view: StationView | null; status: LinkStatus;
  joinCode: string; screen: string; creating: boolean; onCode: (code: string) => void; onCreate: () => void; send: Send;
}) {
  const t = useT();
  const [code, setCode] = useState(joinCode);
  const [manual, setManual] = useState(false);
  const codeInput = useRef<HTMLInputElement>(null);
  useEffect(() => { if (manual) codeInput.current?.focus(); }, [manual]);
  const [codeHint, setCodeHint] = useState('');
  // A room code is 5 letters.
  const go = (value: string) => {
    if (/^[A-Z]{5}$/.test(value)) { setManual(false); onCode(value); }
    else setCodeHint(t.join.codeShort);
  };
  const reply = view?.join;
  const checking = !!joinCode && (!reply || (reply.code !== undefined && reply.code !== joinCode));
  const joinStatus = !view ? 'unknown' : checking ? 'unknown' : reply?.status ?? 'unknown';

  const header = <BrandHeader lang={lang} onLang={onLang} />;
  const connectionNote = status !== 'open' ? <p role="status" className={styles.quiet}>{status === 'offline' ? t.delivery.offline : t.delivery.connecting}</p> : null;
  const createButton = (
    <button type="button" className={styles.secondary} onClick={onCreate}>{t.join.createInstead}</button>
  );
  // The other way in, under the main action: a question and an outlined button, on both entry screens.
  const other = (question: string, button: ReactNode) => (
    <div className={join.other}>
      <p className={styles.quiet}>{question}</p>
      {button}
    </div>
  );

  // What this phone was asked to do: a typed or linked code, a big screen's QR, a new room, or nothing yet.
  let mode: 'code' | 'create' | 'screen' | 'join' | 'blocked' | 'connecting';
  if (manual) mode = 'code';
  else if (joinCode) mode = joinStatus === 'open' ? 'join' : joinStatus === 'full' || joinStatus === 'closed' || joinStatus === 'unavailable' ? 'blocked' : 'code';
  else if (screen) mode = !view ? 'connecting' : joinStatus === 'open' ? 'join' : 'screen';
  else mode = creating ? 'create' : 'code';

  if (mode === 'connecting') {
    return (
      <div className={styles.phone}>
        {header}
        <main className={styles.screen}>
          <h1 className={styles.command}>{t.join.screenTitle}</h1>
          <p role="status" className={styles.lead}>{status === 'offline' ? t.delivery.offline : t.delivery.connecting}</p>
        </main>
      </div>
    );
  }

  // A new room: from the home page, or from a big screen's QR whose room isn't open.
  if (mode === 'create' || mode === 'screen') {
    const fromScreen = mode === 'screen';
    return (
      <div className={styles.phone}>
        {header}
        <NicknameForm
          folio={<p className={styles.folio}><span>{fromScreen ? t.join.screenFolio : t.join.newFolio}</span><span>{t.join.upTo(MAX_PLAYERS)}</span></p>}
          title={fromScreen ? t.join.screenTitle : t.join.createTitle}
          lead={fromScreen ? t.join.screenText : t.join.createText}
          action={t.join.create}
          busyLabel={t.join.creating}
          connectionNote={connectionNote}
          onSubmit={(nickname) => send({ c: 'create', nickname, screen: screen || undefined })}
          alternate={fromScreen ? undefined : other(t.join.haveCode, (
            <button type="button" className={styles.secondary} onClick={() => { setCode(''); setManual(true); onCode(''); }}>{t.join.enterCode}</button>
          ))}
        />
      </div>
    );
  }

  if (mode === 'code') {
    const known = !manual && !!joinCode && !checking && reply?.status === 'unknown' && status === 'open';
    return renderCode(known);
  }

  if (mode === 'blocked') {
    return (
      <div className={styles.phone}>
        {header}
        <main className={styles.screen}>
          {reply?.code && <p className={styles.folio}><span>{t.join.roomCode(reply.code)}</span></p>}
          <h1 className={styles.command}>{joinStatus === 'unavailable' ? t.delivery.unavailable : joinStatus === 'full' ? t.join.full : t.join.closed}</h1>
          <p className={styles.lead}>{joinStatus === 'unavailable' ? t.delivery.unavailableDetail : joinStatus === 'full' ? t.join.fullText : t.join.closedText}</p>
          {connectionNote}
          {/* This room can't take you: a new room is the main way on, another code the quiet one. */}
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={onCreate}>{t.join.createInstead}</button>
            <button type="button" className={styles.textButton} onClick={() => { setCode(''); setManual(true); onCode(''); }}>{t.delivery.another}</button>
          </div>
        </main>
      </div>
    );
  }

  // An open room: who is already there, then the nickname.
  const room = reply?.code ?? joinCode;
  const seats = view?.session?.seats ?? [];
  const waiting = seats.map((s) => s.nickname);
  return (
    <div className={styles.phone}>
      {header}
      <NicknameForm
        folio={<p className={styles.folio}><span>{t.join.roomCode(room)}</span><span>{t.join.seatsTaken(seats.length)}</span></p>}
        title={t.join.nickTitle}
        lead={waiting.length ? t.join.waiting(listNames(waiting, t), waiting.length) : t.join.nickText}
        action={t.join.join}
        busyLabel={t.join.joining}
        connectionNote={connectionNote}
        onSubmit={(nickname) => send({ c: 'join', joinCode: room, nickname })}
      />
    </div>
  );

  function renderCode(known: boolean) {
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
          {connectionNote ?? (!manual && checking ? <p role="status">{t.delivery.checking}</p> : null)}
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
                ref={codeInput}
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
            <button className={styles.primary} type="submit" disabled={status !== 'open'}>
              {t.join.continue}
            </button>
            {other(t.join.noCode, createButton)}
          </div>
        </form>
      </div>
    );
  }
}
