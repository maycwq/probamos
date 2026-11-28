import { LANG_HELLO, LANG_NAME, LANG_TAG, LANGS, useT, type Lang } from '../i18n/lang.tsx';
import styles from './LangChoice.module.css';

/**
 * Four greetings, each in its own language. The chosen one takes the weight
 * (Allo's weight axis, 300 → 900) and gets a check, so the choice never rests on
 * weight alone. Changing it only changes this phone.
 */
export function LangChoice({ lang, onLang }: { lang: Lang; onLang: (lang: Lang) => void }) {
  const t = useT();
  return (
    <div className={styles.choice} role="radiogroup" aria-label={t.language.label}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={l === lang}
          lang={LANG_TAG[l]}
          className={styles.option}
          onClick={() => onLang(l)}
        >
          <span className={styles.hello}>{LANG_HELLO[l]}</span>
          <span className={styles.name}>
            <span className={styles.check} aria-hidden="true">{l === lang ? '✓' : ''}</span>
            {LANG_NAME[l]}
          </span>
        </button>
      ))}
    </div>
  );
}
