import { useState } from 'react';
import styles from './KeyGate.module.css';

/** Stage and ops need the station key once per device; it stays in local storage. */
export function KeyGate({ surface, onKey, denied }: { surface: string; onKey: (key: string) => void; denied: boolean }) {
  const [value, setValue] = useState('');
  return (
    <main className={styles.gate}>
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) onKey(value.trim());
        }}
      >
        <h1 className={styles.title}>{surface}</h1>
        <label className={styles.label} htmlFor="station-key">chave da estação</label>
        <input
          id="station-key"
          className={styles.input}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={denied ? 'key-error' : undefined}
        />
        {denied && <p id="key-error" className={styles.error} role="alert">Essa chave não abre esta estação. Confira com quem montou a barraca.</p>}
        <button className={styles.button} type="submit">entrar</button>
      </form>
    </main>
  );
}
