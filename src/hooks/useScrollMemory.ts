import { useEffect } from 'react';
import { readUiState, writeUiState } from '@/utils/uiState';

// #region Constants

const SCROLL_STATE_KEY = 'app.scroll';

const SAVE_DELAY_MS = 200;

const RESTORE_TIMEOUT_MS = 2000;

const USER_SCROLL_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

// #endregion

// #region Hook

// Lazy modules grow after mount, so restoring retries — see docs/dev/ui-state-persistence.md.
export function useScrollMemory(element: HTMLElement | null, view: string): void {
  useEffect(() => {
    if (!element) return;

    const target = readUiState<Record<string, number>>(SCROLL_STATE_KEY, {})[view] ?? 0;
    const deadline = performance.now() + RESTORE_TIMEOUT_MS;
    let restoring = true;
    let frame = 0;
    let saveTimer: ReturnType<typeof setTimeout> | undefined;
    let lastTop = target;

    const save = () => {
      saveTimer = undefined;
      writeUiState(SCROLL_STATE_KEY, {
        ...readUiState<Record<string, number>>(SCROLL_STATE_KEY, {}),
        [view]: Math.round(lastTop),
      });
    };

    const stopRestoring = () => {
      restoring = false;
      cancelAnimationFrame(frame);
    };

    const restore = () => {
      element.scrollTop = target;
      const reached = Math.abs(element.scrollTop - target) <= 1;
      if (reached || performance.now() >= deadline) stopRestoring();
      else frame = requestAnimationFrame(restore);
    };

    const onScroll = () => {
      if (restoring) return;
      lastTop = element.scrollTop;
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(save, SAVE_DELAY_MS);
    };

    const flush = () => {
      if (!saveTimer) return;
      clearTimeout(saveTimer);
      save();
    };

    restore();
    element.addEventListener('scroll', onScroll, { passive: true });
    USER_SCROLL_EVENTS.forEach((name) =>
      element.addEventListener(name, stopRestoring, { passive: true })
    );
    window.addEventListener('pagehide', flush);

    return () => {
      stopRestoring();
      flush();
      element.removeEventListener('scroll', onScroll);
      USER_SCROLL_EVENTS.forEach((name) => element.removeEventListener(name, stopRestoring));
      window.removeEventListener('pagehide', flush);
    };
  }, [element, view]);
}

// #endregion
