import React, { useState } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { INPUT_CLASS, CARD_CLASS } from '../constants';

/** Account & Security: change password + delete account (Firebase Auth). */
export const AccountCard: React.FC = () => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const changePassword = useAuthStore((state) => state.changePassword);
  const deleteAccount = useAuthStore((state) => state.deleteAccount);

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
    if (!deletePassword) {
      setDeleteError(t('settings.account.deletePasswordRequired'));
      return;
    }
    setDeleteBusy(true);
    const res = await deleteAccount(deletePassword);
    setDeleteBusy(false);
    if (res.ok) {
      /** Auth state change signs the user out automatically. */
      toast.success(t('toast.accountDeleted'));
      setDeleteOpen(false);
    } else {
      setDeleteError(t(res.error ?? 'auth.error.generic'));
    }
  };

  if (!authUser) return null;

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-error-text">
          {t('settings.account.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {/* Change password */}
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
            {pwBusy ? '…' : t('settings.account.changePassword')}
          </Button>
        </form>

        <div className="h-px bg-magy-border" />

        {/* Delete account */}
        <div className="flex flex-col gap-2">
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
        </div>
      </CardContent>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-heading text-magy-error-text">
              {t('settings.account.deleteConfirmTitle')}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-magy-muted -mt-2">{t('settings.account.deleteConfirmText')}</p>
          <Input
            type="password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            placeholder={t('settings.account.currentPassword')}
            className="bg-magy-surface-2 border-magy-border text-magy-text"
          />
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
              {deleteBusy ? '…' : t('settings.account.deleteConfirmButton')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
