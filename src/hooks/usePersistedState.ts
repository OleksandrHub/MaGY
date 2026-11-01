import { useEffect, useState } from 'react';
import { readUiState, writeUiState } from '@/utils/uiState';

// #region Hook

export function usePersistedState<T>(
  key: string,
  fallback: T | (() => T),
  isValid?: (value: unknown) => boolean
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const resolveFallback = () =>
    typeof fallback === 'function' ? (fallback as () => T)() : fallback;
  const [value, setValue] = useState<T>(() => readUiState(key, resolveFallback(), isValid));
  const [prevKey, setPrevKey] = useState(key);

  if (prevKey !== key) {
    setPrevKey(key);
    setValue(readUiState(key, resolveFallback(), isValid));
  }

  useEffect(() => {
    writeUiState(key, value);
  }, [key, value]);

  return [value, setValue];
}

// #endregion
