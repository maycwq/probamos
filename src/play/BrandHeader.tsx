import { Wordmark } from '../art/Wordmark.tsx';
import type { Lang } from '../i18n/lang.tsx';
import { LangChoice } from './LangChoice.tsx';
import styles from './BrandHeader.module.css';

export function BrandHeader({ lang, onLang }: { lang: Lang; onLang: (lang: Lang) => void }) {
  return (
    <header className={styles.header}>
      <Wordmark className={styles.mark} />
      <LangChoice lang={lang} onLang={onLang} />
    </header>
  );
}
