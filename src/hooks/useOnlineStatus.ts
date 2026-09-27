import { useSyncExternalStore } from 'react';

// #region Internal helpers

const subscribe = (onChange: () => void) => {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
};

const getSnapshot = () => navigator.onLine;

// #endregion

// #region Hook

export const useOnlineStatus = (): boolean => useSyncExternalStore(subscribe, getSnapshot, () => true);

// #endregion
