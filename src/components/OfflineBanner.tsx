import { useEffect, useState } from 'react';
import { useT } from '@/i18n/useI18nStore';

/**
 * Shows a sticky banner when the browser loses connectivity.
 * The app is local-first, so most features keep working offline —
 * the banner only informs the user that sync-style actions are unavailable.
 */
export const OfflineBanner: React.FC = () => {
  const t = useT();
  const [isOffline, setIsOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div className="fixed top-0 inset-x-0 z-50 bg-magy-warning text-magy-dark-bg text-xs font-bold py-1.5 px-4 text-center shadow-md">
      {t('offline.banner')}
    </div>
  );
};
