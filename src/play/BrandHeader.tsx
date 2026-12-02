import { Wordmark } from '../art/Wordmark.tsx';
import type { Lang } from '../i18n/lang.tsx';
import { LangChoice } from './LangChoice.tsx';
import styles from './BrandHeader.module.css';

export function BrandHeader({ lang, onLang, ended = false }: { lang: Lang; onLang: (lang: Lang) => void; ended?: boolean }) {
  return (
    <header className={styles.header} data-ended={ended || undefined}>
      <Wordmark className={styles.mark} />
      <LangChoice lang={lang} onLang={onLang} />
    </header>
  );
}
