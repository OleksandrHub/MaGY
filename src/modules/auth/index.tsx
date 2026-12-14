import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase';
import { useAuthStore } from '@/store/useAuthStore';
import { getPreviousSlot } from '@/lib/authSlot';
import { useT } from '@/i18n/useI18nStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import type { UserLevel } from '@/modules/settings/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { GoogleSignInButton } from './components/GoogleSignInButton';

type Mode = 'signin' | 'signup';

export const AuthModule: React.FC = () => {
  const t = useT();
  const [mode, setMode] = useState<Mode>('signin');
  // Prefilled after «switch account» from Settings (password still required).
  const [email, setEmail] = useState(() => useAuthStore.getState().pendingEmail ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Shown when arriving from Settings → «switch account».
  const switchEmail = useAuthStore((state) => state.pendingEmail);
  const setGuest = useAuthStore((state) => state.setGuest);
  const cancelAddAccount = useAuthStore((state) => state.cancelAddAccount);
  const isAddingAccount = getPreviousSlot() !== null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const auth = getFirebaseAuth();
    if (!auth || busy) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === 'signup') {
        const { user } = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(user);
        setInfo(t('auth.verificationSent', { email }));
        toast(t('auth.resendToast', { email }));
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      setError(t(authErrorKey(code)));
    } finally {
      setBusy(false);
    }
  };

  // Sends a password-reset email to the address typed above (signin mode).
  const handleResetPassword = async () => {
    const auth = getFirebaseAuth();
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError(t('auth.resetNeedEmail'));
      return;
    }
    if (!auth || busy) return;
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfo(t('auth.resetSent', { email: email.trim() }));
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      setError(t(authErrorKey(code)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="magy-starfield min-h-screen flex items-center justify-center p-4 bg-magy-bg">
      <Card className="w-full max-w-md bg-magy-surface border border-magy-border text-magy-text">
        <CardContent className="p-8">
          <h1 className="font-heading text-2xl text-magy-lime-text mb-1 text-center">MaGY</h1>
          <p className="text-xs text-magy-muted text-center mb-6">
            {t(mode === 'signin' ? 'auth.signinSubtitle' : 'auth.signupSubtitle')}
          </p>

          <div className="flex gap-1 mb-6 bg-magy-surface-2 rounded-md p-1">
            {(['signin', 'signup'] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError(null);
                  setInfo(null);
                }}
                className={cn(
                  'flex-1 py-2 text-sm font-body rounded-md transition-colors cursor-pointer',
                  mode === m
                    ? 'bg-magy-lime-primary text-magy-dark-bg font-bold'
                    : 'text-magy-muted hover:text-magy-text'
                )}
              >
                {t(m === 'signin' ? 'auth.signin' : 'auth.signup')}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {switchEmail && mode === 'signin' && (
              <p className="text-xs text-magy-teal-text bg-magy-surface-2 rounded-md p-2">
                {t('auth.switchHint', { email: switchEmail })}
              </p>
            )}
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('auth.email')}</label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="bg-magy-surface-2 border-magy-border text-magy-text"
              />
            </div>
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('auth.password')}</label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="bg-magy-surface-2 border-magy-border text-magy-text pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-magy-muted hover:text-magy-lime-text cursor-pointer"
                >
                  {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
                </button>
              </div>
            </div>

            {error && <p className="text-xs text-magy-error-text">{error}</p>}
            {info && <p className="text-xs text-magy-teal-text">{info}</p>}

            {mode === 'signin' && (
              <button
                type="button"
                onClick={handleResetPassword}
                disabled={busy}
                className="text-xs text-magy-muted hover:text-magy-teal-text cursor-pointer self-end -mt-2"
              >
                {t('auth.forgotPassword')}
              </button>
            )}

            <Button
              type="submit"
              disabled={busy}
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold mt-2"
            >
              {busy ? t('auth.busy') : t(mode === 'signin' ? 'auth.signinButton' : 'auth.signupButton')}
            </Button>
          </form>

          <div className="mt-4">
            <GoogleSignInButton onError={setError} />
          </div>

          {!switchEmail && (
            <div className="mt-6 flex flex-col gap-2">
              <div className="flex items-center gap-3 text-xs text-magy-muted">
                <span className="h-px flex-1 bg-magy-border" />
                {t('auth.or')}
                <span className="h-px flex-1 bg-magy-border" />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setGuest(true)}
                className="border-magy-border text-magy-text hover:text-magy-lime-text font-bold"
              >
                {t('auth.guest')}
              </Button>
              <p className="text-xs text-magy-muted text-center">{t('auth.guestHint')}</p>
            </div>
          )}

          {isAddingAccount && (
            <button
              type="button"
              onClick={cancelAddAccount}
              className="mt-6 w-full text-xs text-magy-muted hover:text-magy-text cursor-pointer"
            >
              {t('auth.backToAccount')}
            </button>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Verification prompt shown while the account email is not confirmed yet.
export const VerifyEmailScreen: React.FC = () => {
  const t = useT();
  const auth = getFirebaseAuth();
  const email = auth?.currentUser?.email ?? '';

  const resend = async () => {
    if (!auth?.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    toast(t('auth.resendToast', { email }));
  };

  return (
    <div className="magy-starfield min-h-screen flex items-center justify-center p-4 bg-magy-bg">
      <Card className="w-full max-w-md bg-magy-surface border border-magy-border text-magy-text">
        <CardContent className="p-8 text-center flex flex-col gap-4">
          <p className="text-4xl">📧</p>
          <h2 className="font-heading text-xl text-magy-lime-text">{t('auth.verifyTitle')}</h2>
          <p className="text-sm text-magy-muted">{t('auth.verifyText', { email })}</p>
          <Button
            onClick={resend}
            className="bg-magy-violet-primary! text-magy-dark-bg! hover:bg-magy-violet-secondary! font-bold"
          >
            {t('auth.resend')}
          </Button>
          <Button
            variant="ghost"
            onClick={() => auth && signOut(auth)}
            className="text-magy-muted hover:text-magy-text"
          >
            {t('auth.signOut')}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

// First-run onboarding: asks whether the user is a beginner (guided tips)
// or a pro (clean UI). Shown once after the first sign-in; the choice can
// be changed later in Settings.
export const OnboardingScreen: React.FC = () => {
  const t = useT();
  const setUserLevel = useSettingsStore((state) => state.setUserLevel);
  const completeOnboarding = useSettingsStore((state) => state.completeOnboarding);
  const [level, setLevel] = useState<UserLevel | null>(null);

  const options: { value: UserLevel; titleKey: string; descKey: string }[] = [
    { value: 'beginner', titleKey: 'onboarding.beginner', descKey: 'onboarding.beginnerDesc' },
    { value: 'pro', titleKey: 'onboarding.pro', descKey: 'onboarding.proDesc' },
  ];

  const start = () => {
    if (level) setUserLevel(level);
    completeOnboarding();
  };

  return (
    <div className="magy-starfield min-h-screen flex items-center justify-center p-4 bg-magy-bg">
      <Card className="w-full max-w-md bg-magy-surface border border-magy-border text-magy-text">
        <CardContent className="p-8 flex flex-col gap-5">
          <div className="text-center">
            <p className="text-4xl mb-2">👋</p>
            <h1 className="font-heading text-xl text-magy-lime-text">{t('onboarding.title')}</h1>
            <p className="text-xs text-magy-muted mt-1">{t('onboarding.subtitle')}</p>
          </div>

          <div className="flex flex-col gap-3">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setLevel(option.value)}
                className={cn(
                  'flex flex-col items-start gap-1 rounded-lg border p-4 text-left transition-colors cursor-pointer',
                  level === option.value
                    ? 'border-magy-lime-primary bg-magy-surface-2'
                    : 'border-magy-border hover:border-magy-lime-primary/50'
                )}
              >
                <span className="text-sm font-bold text-magy-text">{t(option.titleKey)}</span>
                <span className="text-xs text-magy-muted">{t(option.descKey)}</span>
              </button>
            ))}
          </div>

          <Button
            onClick={start}
            disabled={!level}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
          >
            {t('onboarding.start')}
          </Button>
          <p className="text-xs text-magy-muted text-center">
            {t('onboarding.changeLater')}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

const authErrorKey = (code: string): string => {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'auth.error.invalidCredentials';
    case 'auth/user-not-found':
      return 'auth.error.userNotFound';
    case 'auth/email-already-in-use':
      return 'auth.error.emailInUse';
    case 'auth/invalid-email':
      return 'auth.error.invalidEmail';
    case 'auth/weak-password':
      return 'auth.error.weakPassword';
    case 'auth/too-many-requests':
      return 'auth.error.tooManyRequests';
    default:
      return 'auth.error.generic';
  }
};
