// #region Constants

// Device-local UI memory — see docs/dev/ui-state-persistence.md.
export const UI_STATE_STORAGE_KEY = 'magy-ui-state';

// #endregion

// #region Internal helpers

const readAll = (): Record<string, unknown> => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(UI_STATE_STORAGE_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

// #endregion

// #region Public API

export const readUiState = <T>(key: string, fallback: T, isValid?: (value: unknown) => boolean): T => {
  const stored = readAll()[key];
  if (stored === undefined) return fallback;
  return !isValid || isValid(stored) ? (stored as T) : fallback;
};

export const writeUiState = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(UI_STATE_STORAGE_KEY, JSON.stringify({ ...readAll(), [key]: value }));
  } catch {
    /* best-effort: losing a remembered filter must not break the app */
  }
};

export const clearUiState = (): void => {
  try {
    localStorage.removeItem(UI_STATE_STORAGE_KEY);
  } catch {
    /* ignore */
  }
};

export const isOneOf =
  (values: Record<string, unknown> | readonly unknown[]) =>
  (value: unknown): boolean =>
    (Array.isArray(values) ? values : Object.values(values)).includes(value);

export const isString = (value: unknown): boolean => typeof value === 'string';
export const isBoolean = (value: unknown): boolean => typeof value === 'boolean';

// #endregion
