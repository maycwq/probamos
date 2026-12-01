import { useEffect, useRef, type ReactNode } from 'react';
import styles from '../play/phone.module.css';

/** Native modality keeps background controls inert and contains keyboard focus. */
export function Sheet({ titleId, onCancel, children }: { titleId: string; onCancel: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancel = useRef(onCancel);
  cancel.current = onCancel;
  useEffect(() => {
    const origin = document.activeElement as HTMLElement | null;
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>('button')?.focus();
    return () => {
      dialog.close();
      if (origin?.isConnected) origin.focus();
      else {
        const next = document.querySelector<HTMLElement>('main h1, main h2, main');
        if (next) { next.tabIndex = -1; next.focus(); }
      }
    };
  }, []);
  return <dialog ref={ref} className={styles.sheet} aria-labelledby={titleId} onKeyDown={event => {
    if (event.key !== 'Tab') return;
    const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const first = buttons[0], last = buttons.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }} onCancel={e => { e.preventDefault(); cancel.current(); }}>
    <div className={styles.sheetBody}>{children}</div>
  </dialog>;
}
