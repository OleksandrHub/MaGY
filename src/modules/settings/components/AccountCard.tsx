import { DangerZone } from './DangerZone';
import React, { useState } from 'react';
import { useAuthStore, AuthStatus } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { LogOutIcon, XIcon, EyeIcon, EyeOffIcon, ChevronDownIcon } from 'lucide-react';
import { INPUT_CLASS, CARD_CLASS } from '../types';
import { emailInitial } from '@/utils/avatar';
import { BUSY_LABEL } from '@/utils/ui';

// #region Component

export const AccountCard: React.FC = () => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const authStatus = useAuthStore((state) => state.status);
  const guest = useAuthStore((state) => state.guest);
  const setGuest = useAuthStore((state) => state.setGuest);
  const knownAccounts = useAuthStore((state) => state.knownAccounts);
  const signOut = useAuthStore((state) => state.signOut);
  const switchAccount = useAuthStore((state) => state.switchAccount);
  const addAccount = useAuthStore((state) => state.addAccount);
  const setAccountHidden = useAuthStore((state) => state.setAccountHidden);
  const forgetAccount = useAuthStore((state) => state.forgetAccount);
  const changePassword = useAuthStore((state) => state.changePassword);
  const deleteAccount = useAuthStore((state) => state.deleteAccount);

  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signOutBusy, setSignOutBusy] = useState(false);
  const [switchingEmail, setSwitchingEmail] = useState<string | null>(null);
  const [showHidden, setShowHidden] = useState(false);
  const [forgetUid, setForgetUid] = useState<string | null>(null);
  const [forgetBusy, setForgetBusy] = useState(false);

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (!current || !next) {
      setPwError(t('settings.account.passwordRequired'));
      return;
    }
    if (next.length < 6) {
      setPwError(t('auth.error.weakPassword'));
      return;
    }
    if (next !== confirm) {
      setPwError(t('settings.account.passwordMismatch'));
      return;
    }
    setPwBusy(true);
    const res = await changePassword(current, next);
    setPwBusy(false);
    if (res.ok) {
      toast.success(t('toast.passwordChanged'));
      setCurrent('');
      setNext('');
      setConfirm('');
    } else {
      setPwError(t(res.error ?? 'auth.error.generic'));
    }
  };

  const handleDelete = async () => {
    setDeleteError('');
    if (authUser?.hasPassword && !deletePassword) {
      setDeleteError(t('settings.account.deletePasswordRequired'));
      return;
    }
    setDeleteBusy(true);
    const res = await deleteAccount(deletePassword);
    setDeleteBusy(false);
    if (res.ok) {
      toast.success(t('toast.accountDeleted'));
      setDeleteOpen(false);
    } else {
      setDeleteError(t(res.error ?? 'auth.error.generic'));
    }
  };

  if (!authUser) {
    if (!guest || authStatus === AuthStatus.Unconfigured) return null;
    return (
      <Card className={CARD_CLASS}>
        <CardHeader>
          <CardTitle className="text-lg font-heading text-magy-teal-text">
            {t('settings.guest.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-xs text-magy-muted">{t('settings.guest.text')}</p>
          <Button
            onClick={() => setGuest(false)}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold self-start"
          >
            {t('settings.guest.signIn')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const otherAccounts = knownAccounts.filter((a) => a.uid !== authUser.uid);
  const visibleAccounts = otherAccounts.filter((a) => !a.hidden);
  const hiddenAccounts = otherAccounts.filter((a) => a.hidden);
  const forgetTarget = forgetUid ? otherAccounts.find((a) => a.uid === forgetUid) : undefined;

  const handleSignOut = async () => {
    setSignOutBusy(true);
    try {
      await signOut();
      toast.success(t('toast.signedOut'));
      setSignOutOpen(false);
    } finally {
      setSignOutBusy(false);
    }
  };

  const handleSwitch = async (email: string) => {
    setSwitchingEmail(email);
    try {
      await switchAccount(email);
    } finally {
      setSwitchingEmail(null);
    }
  };

  const handleForget = async () => {
    if (!forgetUid) return;
    setForgetBusy(true);
    try {
      await forgetAccount(forgetUid);
      toast.success(t('toast.accountForgotten'));
    } finally {
      setForgetBusy(false);
      setForgetUid(null);
    }
  };

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-error-text">
          {t('settings.account.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <p className="text-xs text-magy-muted">{t('settings.session.current')}</p>
          <div className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2">
            <span className="size-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 bg-magy-violet-primary/15 text-magy-violet-text border border-magy-violet-primary/40">
              {emailInitial(authUser.email)}
            </span>
            <p className="text-sm text-magy-text truncate flex-1">{authUser.email}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSignOutOpen(true)}
              className="border-magy-border text-magy-muted hover:text-magy-text shrink-0"
            >
              <LogOutIcon className="size-4" />
              {t('settings.session.signOut')}
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-xs text-magy-muted">{t('settings.session.accounts')}</p>
          {visibleAccounts.length === 0 && hiddenAccounts.length === 0 ? (
            <p className="text-xs text-magy-muted">{t('settings.session.onlyOne')}</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {visibleAccounts.map((account) => (
                <div
                  key={account.uid}
                  className="flex items-center gap-2 rounded-lg bg-magy-surface-2/60 px-3 py-2"
                >
                  <span className="size-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 bg-magy-surface text-magy-muted border border-magy-border">
                    {emailInitial(account.email)}
                  </span>
                  <p className="text-sm text-magy-text truncate flex-1">{account.email}</p>
                  <Button
                    size="sm"
                    disabled={switchingEmail !== null}
                    onClick={() => void handleSwitch(account.email)}
                    className="bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! font-bold shrink-0"
                  >
                    {switchingEmail === account.email ? BUSY_LABEL : t('settings.session.switch')}
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => setAccountHidden(account.uid, true)}
                    aria-label={t('settings.session.hide')}
                    title={t('settings.session.hide')}
                    className="text-magy-muted hover:text-magy-text shrink-0"
                  >
                    <EyeOffIcon className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
          {hiddenAccounts.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setShowHidden((v) => !v)}
                className="flex items-center gap-1 text-xs text-magy-muted hover:text-magy-text cursor-pointer self-start"
              >
                <ChevronDownIcon className={`size-3.5 transition-transform ${showHidden ? 'rotate-180' : ''}`} />
                {t('settings.session.hidden', { n: hiddenAccounts.length })}
              </button>
              {showHidden && (
                <div className="flex flex-col gap-1.5">
                  {hiddenAccounts.map((account) => (
                    <div
                      key={account.uid}
                      className="flex items-center gap-2 rounded-lg bg-magy-surface-2/40 px-3 py-2 opacity-80"
                    >
                      <span className="size-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 bg-magy-surface text-magy-muted border border-magy-border">
                        {emailInitial(account.email)}
                      </span>
                      <p className="text-sm text-magy-muted truncate flex-1">{account.email}</p>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => setAccountHidden(account.uid, false)}
                        aria-label={t('settings.session.unhide')}
                        title={t('settings.session.unhide')}
                        className="text-magy-muted hover:text-magy-teal-text shrink-0"
                      >
                        <EyeIcon className="size-4" />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => setForgetUid(account.uid)}
                        aria-label={t('settings.session.remove')}
                        title={t('settings.session.remove')}
                        className="text-magy-muted hover:text-magy-error-text shrink-0"
                      >
                        <XIcon className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          <Button variant="outline" size="sm" onClick={() => void addAccount()} className="border-magy-border self-start">
            {t('settings.session.add')}
          </Button>
          <p className="text-xs text-magy-muted">{t('settings.session.accountsHint')}</p>
        </div>

        <div className="h-px bg-magy-border" />

        {authUser.hasPassword && (
          <form onSubmit={handleChangePassword} className="flex flex-col gap-3">
            <p className="text-xs text-magy-muted">{t('settings.account.passwordHint')}</p>
            <Input
              type="password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              placeholder={t('settings.account.currentPassword')}
              className={INPUT_CLASS}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                type="password"
                value={next}
                onChange={(e) => setNext(e.target.value)}
                placeholder={t('settings.account.newPassword')}
                className={INPUT_CLASS}
              />
              <Input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder={t('settings.account.confirmPassword')}
                className={INPUT_CLASS}
              />
            </div>
            {pwError && <p className="text-xs text-magy-error-text">{pwError}</p>}
            <Button
              type="submit"
              disabled={pwBusy}
              className="bg-magy-violet-primary! text-magy-dark-bg! hover:bg-magy-violet-secondary! font-bold self-start"
            >
              {pwBusy ? BUSY_LABEL : t('settings.account.changePassword')}
            </Button>
          </form>
        )}

        <DangerZone>
          <p className="text-xs text-magy-muted">{t('settings.account.deleteHint')}</p>
          <Button
            variant="destructive"
            onClick={() => {
              setDeletePassword('');
              setDeleteError('');
              setDeleteOpen(true);
            }}
            className="bg-magy-error! text-magy-dark-bg! hover:bg-red-300! font-bold self-start"
          >
            {t('settings.account.deleteAccount')}
          </Button>
        </DangerZone>
      </CardContent>

      <Dialog open={signOutOpen} onOpenChange={setSignOutOpen}>
        <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-heading text-magy-text">
              {t('settings.session.signOutTitle')}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-magy-muted -mt-2">{t('settings.session.signOutText')}</p>
          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setSignOutOpen(false)}
              className="text-magy-muted hover:text-magy-text"
            >
              {t('delete.cancel')}
            </Button>
            <Button
              type="button"
              disabled={signOutBusy}
              onClick={() => void handleSignOut()}
              className="bg-magy-violet-primary! text-magy-dark-bg! hover:bg-magy-violet-secondary! font-bold"
            >
              {signOutBusy ? BUSY_LABEL : t('settings.session.signOut')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={forgetUid !== null} onOpenChange={(open) => !open && setForgetUid(null)}>
        <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-heading text-magy-error-text">
              {t('settings.session.removeTitle')}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-magy-muted -mt-2">
            {t('settings.session.removeText', { email: forgetTarget?.email ?? '' })}
          </p>
          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setForgetUid(null)}
              className="text-magy-muted hover:text-magy-text"
            >
              {t('delete.cancel')}
            </Button>
            <Button
              type="button"
              disabled={forgetBusy}
              onClick={() => void handleForget()}
              className="bg-magy-error! text-magy-dark-bg! hover:bg-red-300! font-bold"
            >
              {forgetBusy ? BUSY_LABEL : t('settings.session.removeConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-heading text-magy-error-text">
              {t('settings.account.deleteConfirmTitle')}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-magy-muted -mt-2">{t('settings.account.deleteConfirmText')}</p>
          {authUser.hasPassword && (
            <Input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder={t('settings.account.currentPassword')}
              className={INPUT_CLASS}
            />
          )}
          {deleteError && <p className="text-xs text-magy-error-text">{deleteError}</p>}
          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setDeleteOpen(false)}
              className="text-magy-muted hover:text-magy-text"
            >
              {t('delete.cancel')}
            </Button>
            <Button
              type="button"
              disabled={deleteBusy}
              onClick={() => void handleDelete()}
              className="bg-magy-error! text-magy-dark-bg! hover:bg-red-300! font-bold"
            >
              {deleteBusy ? BUSY_LABEL : t('settings.account.deleteConfirmButton')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

// #endregion
