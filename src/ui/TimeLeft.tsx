import { useT } from '../i18n/lang.tsx';
import styles from './TimeLeft.module.css';

/**
 * The rule is the clock. The identity's pages are typeset with thin ink rules
 * (folio, rule, title); here that rule burns down toward the seconds, which stay
 * written as numbers, so time is never only a moving line (spec 08,
 * acessibilidade). The value comes from server timestamps; this only displays it.
 */
export function TimeLeft({
  now, endsAt, total, label = 'tempo', tone = 'ink', size = 'normal',
}: { now: number; endsAt: number; total: number; label?: string; tone?: 'ink' | 'cream'; size?: 'normal' | 'large' }) {
  const t = useT();
  const left = Math.min(Math.max(0, total), Math.max(0, endsAt - now));
  const seconds = Math.ceil(left / 1000);
  const fraction = total > 0 ? Math.min(1, left / total) : 0;
  return (
    <div className={styles.wrap} data-tone={tone} data-size={size} data-low={seconds <= 5 && seconds > 0 ? '' : undefined}>
      <span className={styles.rule} aria-hidden="true">
        <span className={styles.fuse} style={{ width: `${fraction * 100}%` }} />
      </span>
      <span className={styles.text}>
        <span className={styles.number}>{seconds}</span>
        <span className={styles.unit}>s</span>
        <span className="visually-hidden">{t.common.left(label)}</span>
      </span>
    </div>
  );
}
