import { useEffect } from 'react';

const isClipped = (element: HTMLElement): boolean =>
  getComputedStyle(element).textOverflow === 'ellipsis' &&
  element.scrollWidth > element.clientWidth;

const clippedAncestor = (target: EventTarget | null): HTMLElement | null => {
  let element = target instanceof HTMLElement ? target : null;
  while (element && element !== document.body) {
    if (isClipped(element)) return element;
    element = element.parentElement;
  }
  return null;
};

export const useOverflowTitles = (): void => {
  useEffect(() => {
    const onOver = (event: MouseEvent) => {
      const element = clippedAncestor(event.target);
      if (element && !element.title) element.title = element.textContent?.trim() ?? '';
    };
    document.addEventListener('mouseover', onOver);
    return () => document.removeEventListener('mouseover', onOver);
  }, []);
};
