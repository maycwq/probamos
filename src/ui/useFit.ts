import { useLayoutEffect, type RefObject } from 'react';

/**
 * Gives a scene the height its page leaves free. The page around it changes with the
 * step and the language (a title on one line or three, a verdict, the controls), so
 * it is measured: the viewport, less everything above `outer`, everything after it
 * in its <main>, and whatever of `outer` is not `inner`. The result, in px, goes to
 * `--fit` on `outer`; the stylesheet turns it into a size for `inner`, with its own
 * floor for the smallest phones (which then scroll, as before).
 */
export function useFit(outer: RefObject<HTMLElement | null>, inner: RefObject<Element | null>, on = true): void {
  useLayoutEffect(() => {
    const element = outer.current;
    const main = element?.closest('main');
    if (!on || !element || !main) return;
    let pending = 0;
    const apply = () => {
      const target = inner.current;
      if (!target) return;
      const page = getComputedStyle(main);
      const gap = parseFloat(page.rowGap) || 0;
      const box = element.getBoundingClientRect();
      let below = parseFloat(page.paddingBottom) || 0;
      for (let next = element.nextElementSibling; next; next = next.nextElementSibling) {
        if (next instanceof HTMLElement && next.offsetParent !== null) below += next.offsetHeight + gap;
      }
      const rest = box.height - target.getBoundingClientRect().height;
      element.style.setProperty('--fit', `${Math.floor(window.innerHeight - (box.top + window.scrollY) - below - rest)}px`);
    };
    // Once per frame: resizing the scene resizes the page, which asks again and gets the same answer.
    const measure = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(apply);
    };
    apply();
    const observer = new ResizeObserver(measure);
    observer.observe(main);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(pending);
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [outer, inner, on]);
}
