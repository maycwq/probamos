import { useState } from 'react';
import { useT } from '../i18n/lang.tsx';
import type { CardsPublic } from '../shared/protocol.ts';
import styles from './CardIllustration.module.css';

type Illustration = NonNullable<CardsPublic['reveal']>['illustration'];

/** The containing surface reserves the slot before the SVG is decoded. The
 * Portuguese description is part of the language exercise, like the meaning. */
export function CardIllustration({ illustration, className }: { illustration: Illustration; className: string | undefined }) {
  const t = useT();
  const [result, setResult] = useState<{ url: string; ok: boolean }>();
  const { ref, descriptionPt } = illustration;
  const settled = result?.url === ref;
  const failed = !ref || (settled && !result?.ok);
  const loading = !failed && !settled;
  return (
    <div className={`${styles.slot} ${className ?? ''}`} aria-busy={loading}>
      {loading && <span>{t.stage.rail.loading}</span>}
      {ref && !failed ? (
        <img src={ref} alt={descriptionPt ?? ''} lang="pt-BR"
          onLoad={() => setResult({ url: ref, ok: true })}
          onError={() => setResult({ url: ref, ok: false })} />
      ) : (
        <span>{t.stage.cards.pending}</span>
      )}
    </div>
  );
}
