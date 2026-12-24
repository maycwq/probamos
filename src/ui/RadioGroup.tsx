import type { HTMLAttributes, KeyboardEvent } from 'react';

/** The selected radio is the tab stop; arrows select and focus eligible peers. */
export function RadioGroup({ children, ...props }: HTMLAttributes<HTMLDivElement>) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const radios = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')].filter(el => !el.disabled);
    if (!radios.length) return;
    const current = radios.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? radios.length - 1 : (current + (['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1) + radios.length) % radios.length;
    event.preventDefault();
    radios[next]!.focus();
    radios[next]!.click();
  };
  return <div {...props} role="radiogroup" onKeyDown={onKeyDown}>{children}</div>;
}

export function radioTab(selected: boolean, hasSelection: boolean, first: boolean): number {
  return selected || (!hasSelection && first) ? 0 : -1;
}
