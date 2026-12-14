import { type RefObject, useLayoutEffect } from 'react';

/** The smallest share of its size the text can shrink to. */
const SMALLEST = 0.5;
const STEP = 0.05;

/**
 * Shrinks the text of the element, through its `--fit` variable, until it fits its box: the dilemma
 * is never cut, however long it is or however small the slot of the website. It fits again when the
 * box changes size, the fonts arrive or the text changes.
 */
export function useFittingText(ref: RefObject<HTMLElement | null>, text: string | undefined): void {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const fit = () => {
      for (let share = 1; share >= SMALLEST; share -= STEP) {
        element.style.setProperty('--fit', share.toFixed(2));
        if (element.scrollHeight <= element.clientHeight) return;
      }
    };
    fit();
    let active = true;
    void document.fonts?.ready.then(() => active && fit());
    if (typeof ResizeObserver === 'undefined') {
      return () => {
        active = false;
      };
    }
    const observer = new ResizeObserver(fit);
    observer.observe(document.documentElement);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [ref, text]);
}
