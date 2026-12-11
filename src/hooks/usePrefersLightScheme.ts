import { useSyncExternalStore } from 'react';

const LIGHT_SCHEME_QUERY = '(prefers-color-scheme: light)';

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(LIGHT_SCHEME_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

const readPrefersLight = () => window.matchMedia(LIGHT_SCHEME_QUERY).matches;

export const usePrefersLightScheme = (): boolean => useSyncExternalStore(subscribe, readPrefersLight);
