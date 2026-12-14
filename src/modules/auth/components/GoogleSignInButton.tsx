import { useState } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase';
import { useT } from '@/i18n/useI18nStore';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/button';
import { GOOGLE_SIGN_IN_ERROR_KEYS, GOOGLE_SIGN_IN_FALLBACK_KEY, SILENT_GOOGLE_ERRORS } from '../types';

interface GoogleSignInButtonProps {
  onError: (message: string | null) => void;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({ onError }) => {
  const t = useT();
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    const provider = new GoogleAuthProvider();
    const email = useAuthStore.getState().pendingEmail;
    provider.setCustomParameters(email ? { login_hint: email } : { prompt: 'select_account' });
    setBusy(true);
    onError(null);
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      const code = (error as { code?: string }).code ?? '';
      if (!SILENT_GOOGLE_ERRORS.includes(code)) {
        onError(t(GOOGLE_SIGN_IN_ERROR_KEYS[code] ?? GOOGLE_SIGN_IN_FALLBACK_KEY));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      disabled={busy}
      onClick={() => void handleClick()}
      className="w-full border-magy-border"
    >
      {t('auth.google')}
    </Button>
  );
};
