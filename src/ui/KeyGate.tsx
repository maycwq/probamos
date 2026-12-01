import { useState } from 'react';
import styles from './KeyGate.module.css';

/**
 * The stage needs the station key once per notebook; the usual way in is a link
 * that carries it (/stage#key=…). It is a long random secret, so the field is a
 * password field a password manager can fill and save, and it can be shown to
 * check what was pasted.
 */
export function KeyGate({ onKey, denied }: { onKey: (key: string) => void; denied: boolean }) {
  const [value, setValue] = useState('');
  const [shown, setShown] = useState(false);
  return (
    <main className={styles.gate}>
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) onKey(value.trim());
        }}
      >
        <h1 className={styles.title}>palco</h1>
        <p className={styles.hint}>Abra neste notebook o link do palco que você recebeu: ele já entra sozinho, e o notebook lembra. Sem o link, cole a chave da estação.</p>
        {/* Password managers file a saved key under this name. */}
        <input className="visually-hidden" type="text" name="username" autoComplete="username" value="palco ¿probamos?" readOnly tabIndex={-1} aria-hidden="true" />
        <label className={styles.label} htmlFor="station-key">chave da estação</label>
        <div className={styles.field}>
          <input
            id="station-key"
            name="password"
            className={styles.input}
            type={shown ? 'text' : 'password'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={denied || undefined}
            aria-describedby={denied ? 'key-error' : undefined}
          />
          <button type="button" className={styles.show} aria-pressed={shown} onClick={() => setShown((s) => !s)}>
            {shown ? 'ocultar' : 'mostrar'}
          </button>
        </div>
        {denied && <p id="key-error" className={styles.error} role="alert">Essa chave não abre esta estação. Confira e tente de novo, ou peça a chave a quem montou a barraca.</p>}
        <button className={styles.button} type="submit">entrar</button>
      </form>
    </main>
  );
}
