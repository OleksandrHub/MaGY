// #region Types

export interface IdleHandle {
  cancel: () => void;
}

export interface RunWhenIdleOptions {
  timeout?: number;
}

// #endregion

// #region Constants

export const IDLE_FALLBACK_DELAY_MS = 1;

// #endregion

// #region Public API

export const runWhenIdle = (
  task: () => void,
  { timeout }: RunWhenIdleOptions = {}
): IdleHandle => {
  if (typeof requestIdleCallback === 'function') {
    const handle = requestIdleCallback(task, timeout === undefined ? undefined : { timeout });
    return { cancel: () => cancelIdleCallback(handle) };
  }
  const handle = setTimeout(task, IDLE_FALLBACK_DELAY_MS);
  return { cancel: () => clearTimeout(handle) };
};

// #endregion
