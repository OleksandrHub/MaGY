import React, { useState } from 'react';
import { useSettingsStore, WEEKDAY_KEYS, type AccentColor, type ThemeMode, type UserLevel, type WeekdayKey } from './store/useSettingsStore';
import { useModuleStore } from '../../store/useModulesStore';
import { useTaskStore } from '../../store/useTaskStore';
import { useAuthStore } from '../../store/useAuthStore';
import {
  useSyncStore,
  getDeviceName,
  setDeviceName,
  sumCounts,
  type SyncSnapshotMeta,
  type SyncCounts,
} from '../../store/useSyncStore';
import { buildLocalPayload } from '../../store/useSyncStore';
import { getFirebaseAuth } from '../../lib/firebase';
import { signOut } from 'firebase/auth';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { useI18nStore, useT } from '../../i18n/useI18nStore';
import type { Language } from '../../i18n/translations';
import type { ModuleKey } from '../../types/modules';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Masonry } from '@/components/Masonry';

const ACCENTS: { value: AccentColor; labelKey: string; hex: string }[] = [
  { value: 'lime', labelKey: 'settings.appearance.accent.lime', hex: '#C7EA46' },
  { value: 'violet', labelKey: 'settings.appearance.accent.violet', hex: '#BF7CE8' },
  { value: 'teal', labelKey: 'settings.appearance.accent.teal', hex: '#1ABC9C' },
];

const THEMES: { value: ThemeMode; labelKey: string }[] = [
  { value: 'dark', labelKey: 'settings.appearance.theme.dark' },
  { value: 'light', labelKey: 'settings.appearance.theme.light' },
];

const USER_LEVELS: { value: UserLevel; labelKey: string; descKey: string }[] = [
  { value: 'beginner', labelKey: 'settings.tasks.level.beginner', descKey: 'settings.tasks.level.beginnerDesc' },
  { value: 'pro', labelKey: 'settings.tasks.level.pro', descKey: 'settings.tasks.level.proDesc' },
];

const LANGUAGES: { value: Language; labelKey: string }[] = [
  { value: 'uk', labelKey: 'settings.language.uk' },
  { value: 'en', labelKey: 'settings.language.en' },
];

const MODULES: { key: ModuleKey; labelKey: string }[] = [
  { key: 'dashboard', labelKey: 'settings.modules.dashboard' },
  { key: 'projects', labelKey: 'settings.modules.projects' },
  { key: 'tasks', labelKey: 'settings.modules.tasks' },
  { key: 'calendar', labelKey: 'settings.modules.calendar' },
  { key: 'pomodoro', labelKey: 'settings.modules.pomodoro' },
  { key: 'notes', labelKey: 'settings.modules.notes' },
  { key: 'goals', labelKey: 'settings.modules.goals' },
  { key: 'budget', labelKey: 'settings.modules.budget' },
  { key: 'analytics', labelKey: 'settings.modules.analytics' },
  { key: 'blog', labelKey: 'settings.modules.blog' },
  { key: 'community', labelKey: 'settings.modules.community' },
  { key: 'support', labelKey: 'settings.modules.support' },
];

/** Local counts of this device (used for the conflict comparison). */
interface LocalSummary {
  counts: SyncCounts;
  total: number;
}

/** Labels the sync card uses for each entity count (translated). */
const COUNT_LABELS: { key: keyof SyncCounts; labelKey: string }[] = [
  { key: 'tasks', labelKey: 'sync.count.tasks' },
  { key: 'projects', labelKey: 'sync.count.projects' },
  { key: 'notes', labelKey: 'sync.count.notes' },
  { key: 'goals', labelKey: 'sync.count.goals' },
  { key: 'wallets', labelKey: 'sync.count.wallets' },
  { key: 'transactions', labelKey: 'sync.count.transactions' },
  { key: 'taxEntries', labelKey: 'sync.count.taxEntries' },
];

/** Formats a snapshot's pushedAt for display (always 24h, no AM/PM). */
const formatPushedAt = (iso: string, lang: string): string => {
  if (!iso) return '';
  const date = new Date(iso);
  return date.toLocaleString(lang === 'uk' ? 'uk-UA' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
};

/** 🔄 Sync Engine — push/pull device data with manual conflict resolution. */
const SyncCard: React.FC = () => {
  const t = useT();
  const language = useI18nStore((state) => state.language);
  const authUser = useAuthStore((state) => state.user);
  const { available, ready, snapshots, pushing, pulling, merging, push, pull, merge, deleteSnapshot } = useSyncStore();

  const [deviceName, setDeviceNameDraft] = useState(getDeviceName());
  const [confirmSnapshot, setConfirmSnapshot] = useState<SyncSnapshotMeta | null>(null);
  const [pullingId, setPullingId] = useState<string | null>(null);

  /** The snapshot about to be restored vs this device's data — for the dialog. */
  const [compare, setCompare] = useState<{
    snapshot: SyncSnapshotMeta;
    local: LocalSummary;
  } | null>(null);

  const handlePush = async () => {
    setDeviceName(deviceName);
    await push();
  };

  /** Opens the restore dialog and computes the local vs snapshot comparison. */
  const openRestore = async (snapshot: SyncSnapshotMeta) => {
    setConfirmSnapshot(snapshot);
    try {
      const payload = await buildLocalPayload();
      const counts = {
        tasks: payload.tasks.length,
        projects: payload.projects.length,
        notes: payload.notes.length,
        goals: payload.goals.length,
        wallets: payload.wallets.length,
        transactions: payload.transactions.length,
        taxEntries: payload.taxEntries.length,
      };
      setCompare({ snapshot, local: { counts, total: sumCounts(counts) } });
    } catch {
      setCompare(null);
    }
  };

  const handlePull = async () => {
    if (!confirmSnapshot) return;
    const id = confirmSnapshot.id;
    setConfirmSnapshot(null);
    setCompare(null);
    setPullingId(id);
    await pull(id);
    setPullingId(null);
  };

  const handleDelete = async (snapshot: SyncSnapshotMeta) => {
    if (!confirm(t('sync.deleteConfirm'))) return;
    await deleteSnapshot(snapshot.id);
  };

  const handleMerge = async (snapshot: SyncSnapshotMeta) => {
    if (!confirm(t('sync.mergeConfirm'))) return;
    await merge(snapshot.id);
  };

  /** Whether the snapshot differs enough to be a real conflict. */
  const isConflict = compare
    ? sumCounts(compare.snapshot.counts) !== compare.local.total
    : false;

  /** Renders a count list with colored values (snapshot or local). */
  const renderCounts = (counts: SyncCounts | null | undefined) => (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1">
      {COUNT_LABELS.map(({ key, labelKey }) => (
        <div key={key} className="flex items-center justify-between gap-2">
          <span className="text-xs text-magy-muted">{t(labelKey)}</span>
          <span className="text-sm font-bold text-magy-lime-text">
            {counts?.[key] ?? 0}
          </span>
        </div>
      ))}
    </div>
  );

  if (!authUser) return null;

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text">
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-teal-text">
          {t('settings.sync.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-xs text-magy-muted">{t('settings.sync.description')}</p>

        {/* Device name */}
        <div>
          <label className="text-xs text-magy-muted mb-1 block">
            {t('settings.sync.deviceLabel')}
          </label>
          <div className="flex gap-2">
            <Input
              value={deviceName}
              onChange={(e) => setDeviceNameDraft(e.target.value)}
              onBlur={() => setDeviceName(deviceName)}
              className="bg-magy-surface-2 border-magy-border text-magy-text max-w-sm"
            />
            <Button
              onClick={handlePush}
              disabled={pushing || !available}
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold shrink-0"
            >
              {pushing ? '…' : t('settings.sync.push')}
            </Button>
          </div>
        </div>

        {!available && ready && (
          <p className="text-xs text-magy-error-text">{t('sync.unavailable')}</p>
        )}

        {/* Snapshots */}
        <div className="flex flex-col gap-2">
          {!ready ? (
            <p className="text-xs text-magy-muted">{t('settings.sync.loading')}</p>
          ) : snapshots.length === 0 ? (
            <p className="text-xs text-magy-muted">{t('settings.sync.empty')}</p>
          ) : (
            snapshots.map((snapshot) => (
              <div
                key={snapshot.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-magy-surface-2 border border-magy-border px-3 py-2"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-bold text-magy-text truncate">
                    {snapshot.deviceName}
                  </span>
                  <span className="text-xs text-magy-muted">
                    {formatPushedAt(snapshot.pushedAt, language)}
                    {' · '}
                    {t('settings.sync.items', { count: sumCounts(snapshot.counts) })}
                  </span>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={merging}
                    onClick={() => void handleMerge(snapshot)}
                    className="text-magy-lime-text hover:text-magy-lime-text"
                  >
                    {merging ? '…' : t('settings.sync.merge')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={pulling}
                    onClick={() => void openRestore(snapshot)}
                    className="text-magy-teal-text hover:text-magy-teal-text"
                  >
                    {t('settings.sync.restore')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void handleDelete(snapshot)}
                    className="text-magy-error-text hover:text-magy-error-text"
                  >
                    {t('settings.sync.delete')}
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>

      {/* Restore dialog: the user explicitly chooses which device's data to keep */}
      <Dialog open={!!confirmSnapshot} onOpenChange={(open) => !open && setConfirmSnapshot(null)}>
        <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-heading text-magy-teal-text">
              {t('settings.sync.restoreTitle', {
                device: confirmSnapshot?.deviceName ?? '',
              })}
            </DialogTitle>
          </DialogHeader>

          {isConflict && (
            <div className="rounded-lg border border-magy-warning-text/40 bg-magy-warning-text/10 px-3 py-2 text-xs text-magy-warning-text">
              {t('settings.sync.conflictHint', {
                local: compare?.local.total ?? 0,
                remote: compare?.snapshot ? sumCounts(compare.snapshot.counts) : 0,
              })}
            </div>
          )}

          <p className="text-sm text-magy-muted">{t('settings.sync.restoreText')}</p>

          {compare && (
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold text-magy-violet-text">
                  {t('settings.sync.thisDevice')}
                </span>
                {renderCounts(compare.local.counts)}
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold text-magy-lime-text">
                  {t('settings.sync.snapshot')}
                </span>
                {renderCounts(compare.snapshot.counts)}
              </div>
            </div>
          )}

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setConfirmSnapshot(null);
                setCompare(null);
              }}
              className="text-magy-muted hover:text-magy-text"
            >
              {t('delete.cancel')}
            </Button>
            <Button
              type="button"
              disabled={pullingId === confirmSnapshot?.id}
              onClick={() => void handlePull()}
              className="bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! font-bold"
            >
              {pullingId === confirmSnapshot?.id ? '…' : t('settings.sync.restoreButton')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

/** Account & Security: change password + delete account (Firebase Auth). */
const AccountCard: React.FC = () => {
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

  const inputClassName = 'bg-magy-surface-2 border-magy-border text-magy-text';

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text">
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
            className={inputClassName}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              type="password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              placeholder={t('settings.account.newPassword')}
              className={inputClassName}
            />
            <Input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={t('settings.account.confirmPassword')}
              className={inputClassName}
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

export const SettingsModule: React.FC = () => {
  const {
    userName,
    setUserName,
    accentColor,
    setAccentColor,
    themeMode,
    setThemeMode,
    postponeThreshold,
    setPostponeThreshold,
    autoArchiveCompleted,
    toggleAutoArchive,
    keepHistory,
    setKeepHistory,
    habitAheadCount,
    setHabitAheadCount,
    compactHistoryDays,
    setCompactHistoryDays,
    dayCapacity,
    setDayCapacity,
    timeBudgetEnabled,
    setTimeBudgetEnabled,
    userLevel,
    setUserLevel,
    exportData,
    importData,
    clearAllData,
  } = useSettingsStore();

  const language = useI18nStore((state) => state.language);
  const setLanguage = useI18nStore((state) => state.setLanguage);
  const modules = useModuleStore((state) => state.modules);
  const toggleModule = useModuleStore((state) => state.toggleModule);
  const enableAllModules = useModuleStore((state) => state.enableAllModules);
  const authUser = useAuthStore((state) => state.user);
  const t = useT();

  const handleSignOut = async () => {
    const auth = getFirebaseAuth();
    if (auth) await signOut(auth);
  };

  /** Exports tasks as a CSV file (for spreadsheets) without touching other data. */
  const exportTasksCsv = () => {
    const tasks = useTaskStore.getState().tasks;
    const escape = (value: string) => `"${value.replaceAll('"', '""')}"`;
    const rows = [
      ['id', 'title', 'type', 'priority', 'dueDate', 'status', 'subtasks'].join(','),
      ...tasks.map((task) =>
        [
          task.id,
          escape(task.title),
          task.type,
          task.priority,
          task.dueDate ?? '',
          task.isCompleted ? 'completed' : 'active',
          escape(task.subtasks.map((st) => st.title).join(' | ')),
        ].join(',')
      ),
    ];
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `magy-tasks-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          importData(event.target.result as string);
        }
      };
      reader.readAsText(file);
    }
  };

  const cardClassName = 'bg-magy-surface border-magy-border text-magy-text';
  const inputClassName = 'bg-magy-surface-2 border-magy-border text-magy-text';

  return (
    <div className="font-body">
      <h2 className="text-2xl font-heading text-magy-lime-text mb-6">{t('settings.title')}</h2>

      <Masonry>
        {/* 👤 User profile */}
        <Card className={cardClassName}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-violet-text">
              {t('settings.profile.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div>
              <label className="text-xs text-magy-muted mb-1 block">
                {t('settings.profile.nameLabel')}
              </label>
              <Input
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className={`${inputClassName} max-w-sm`}
              />
            </div>
            {authUser && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-magy-muted truncate">{authUser.email}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  className="text-magy-error-text hover:text-magy-error-text shrink-0"
                >
                  {t('auth.signOut')}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 🌐 Language */}
        <Card className={cardClassName}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-teal-text">
              {t('settings.language.title')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={language}
              onValueChange={(value) => setLanguage(value as Language)}
              className="flex flex-col gap-3"
            >
              {LANGUAGES.map((lang) => (
                <label
                  key={lang.value}
                  htmlFor={`language-${lang.value}`}
                  className="flex items-center gap-3 cursor-pointer"
                >
                  <RadioGroupItem
                    id={`language-${lang.value}`}
                    value={lang.value}
                    className="border-magy-border text-magy-lime-text"
                  />
                  <span className="text-sm text-magy-text">{t(lang.labelKey)}</span>
                </label>
              ))}
            </RadioGroup>
          </CardContent>
        </Card>

        {/* 🎨 Theme customization */}
        <Card className={cardClassName}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-lime-text">
              {t('settings.appearance.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div>
              <label className="text-xs text-magy-muted mb-2 block">
                {t('settings.appearance.themeLabel')}
              </label>
              <RadioGroup
                value={themeMode}
                onValueChange={(value) => setThemeMode(value as ThemeMode)}
                className="flex flex-col gap-3"
              >
                {THEMES.map((theme) => (
                  <label
                    key={theme.value}
                    htmlFor={`theme-${theme.value}`}
                    className="flex items-center gap-3 cursor-pointer"
                  >
                    <RadioGroupItem
                      id={`theme-${theme.value}`}
                      value={theme.value}
                      className="border-magy-border text-magy-lime-text"
                    />
                    <span className="text-sm text-magy-text">{t(theme.labelKey)}</span>
                  </label>
                ))}
              </RadioGroup>
            </div>

            <div className="h-px bg-magy-border" />

            <div>
              <label className="text-xs text-magy-muted mb-2 block">
                {t('settings.appearance.accentLabel')}
              </label>
              <RadioGroup
                value={accentColor}
                onValueChange={(value) => setAccentColor(value as AccentColor)}
                className="flex flex-col gap-3"
              >
                {ACCENTS.map((accent) => (
                  <label
                    key={accent.value}
                    htmlFor={`accent-${accent.value}`}
                    className="flex items-center gap-3 cursor-pointer"
                  >
                    <RadioGroupItem
                      id={`accent-${accent.value}`}
                      value={accent.value}
                      className="border-magy-border text-magy-lime-text"
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-white/25"
                      style={{ backgroundColor: accent.hex }}
                    />
                    <span className="text-sm text-magy-text">{t(accent.labelKey)}</span>
                  </label>
                ))}
              </RadioGroup>
            </div>
          </CardContent>
        </Card>

        {/* 🔁 Habit series */}
        <Card className={cardClassName}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-violet-text">
              {t('settings.habits.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-xs text-magy-muted">{t('settings.habits.description')}</p>

            <div>
              <label className="text-xs text-magy-muted mb-1 block">
                {t('settings.habits.aheadLabel')}
              </label>
              <DraftNumberInput
                value={habitAheadCount}
                min={1}
                max={30}
                onChange={(value) => {
                  setHabitAheadCount(value);
                  /** Apply the new limit to every series immediately. */
                  useTaskStore.getState().rebalanceSeries();
                }}
                className={`${inputClassName} w-24`}
              />
              <p className="text-[11px] text-magy-muted mt-1">{t('settings.habits.aheadHint')}</p>
            </div>

            <div className="h-px bg-magy-border" />

            <div>
              <label className="text-xs text-magy-muted mb-1 block">
                {t('settings.habits.compactLabel')}
              </label>
              <DraftNumberInput
                value={compactHistoryDays}
                min={0}
                max={365}
                onChange={(value) => {
                  setCompactHistoryDays(value);
                  useTaskStore.getState().rebalanceSeries();
                }}
                className={`${inputClassName} w-24`}
              />
              <p className="text-[11px] text-magy-muted mt-1">{t('settings.habits.compactHint')}</p>
            </div>
          </CardContent>
        </Card>

        {/* ⚙️ Tasks & decomposition */}
        <Card className={cardClassName}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-teal-text">
              {t('settings.tasks.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div>
              <label className="text-xs text-magy-muted mb-1 block">
                {t('settings.tasks.thresholdLabel')}
              </label>
              <DraftNumberInput
                value={postponeThreshold}
                min={1}
                max={10}
                onChange={setPostponeThreshold}
                className={`${inputClassName} w-24`}
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-magy-text">
                {t('settings.tasks.autoArchive')}
              </span>
              <Switch
                checked={autoArchiveCompleted}
                onCheckedChange={toggleAutoArchive}
              />
            </div>

            <div>
              <label className="text-xs text-magy-muted mb-2 block">
                {t('settings.tasks.levelLabel')}
              </label>
              <RadioGroup
                value={userLevel}
                onValueChange={(value) => setUserLevel(value as UserLevel)}
                className="flex flex-col gap-3"
              >
                {USER_LEVELS.map((lvl) => (
                  <label
                    key={lvl.value}
                    htmlFor={`level-${lvl.value}`}
                    className="flex items-center gap-3 cursor-pointer"
                  >
                    <RadioGroupItem
                      id={`level-${lvl.value}`}
                      value={lvl.value}
                      className="border-magy-border text-magy-lime-text"
                    />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm text-magy-text">{t(lvl.labelKey)}</span>
                      <span className="text-xs text-magy-muted">{t(lvl.descKey)}</span>
                    </span>
                  </label>
                ))}
              </RadioGroup>
            </div>
          </CardContent>
        </Card>

        {/* 🛡️ Day capacity (Time Budgeting) */}
        <Card className={cardClassName}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-lime-text">
              {t('settings.budget.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-magy-text">
                {t('settings.budget.enabled')}
              </span>
              <Switch
                checked={timeBudgetEnabled}
                onCheckedChange={setTimeBudgetEnabled}
              />
            </div>

            <p className="text-xs text-magy-muted">{t('settings.budget.description')}</p>

            <div className="flex flex-col gap-1.5">
              <div className="grid grid-cols-[3.5rem_1fr_1fr] gap-2 items-center text-[10px] uppercase text-magy-muted">
                <span />
                <span>{t('settings.budget.sleep')}</span>
                <span>{t('settings.budget.routine')}</span>
              </div>
              {WEEKDAY_KEYS.map((day: WeekdayKey) => (
                <div
                  key={day}
                  className="grid grid-cols-[3.5rem_1fr_1fr] gap-2 items-center"
                >
                  <span className="text-xs text-magy-text">{t(`weekday.${day}`)}</span>
                  <DraftNumberInput
                    value={dayCapacity[day].sleepHours}
                    min={0}
                    max={16}
                    onChange={(value) =>
                      setDayCapacity(day, {
                        ...dayCapacity[day],
                        sleepHours: value,
                      })
                    }
                    className={`${inputClassName} h-8 text-sm`}
                  />
                  <DraftNumberInput
                    value={dayCapacity[day].routineHours}
                    min={0}
                    max={16}
                    onChange={(value) =>
                      setDayCapacity(day, {
                        ...dayCapacity[day],
                        routineHours: value,
                      })
                    }
                    className={`${inputClassName} h-8 text-sm`}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 📜 History & Archive */}
        <Card className={cardClassName}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-teal-text">
              {t('settings.history.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-xs text-magy-muted">{t('settings.history.description')}</p>

            <div className="flex items-center justify-between">
              <span className="text-sm text-magy-text">
                {t('settings.history.keepHistory')}
              </span>
              <Switch
                checked={keepHistory}
                onCheckedChange={setKeepHistory}
              />
            </div>

            <Button
              onClick={useTaskStore.getState().clearHistory}
              className="bg-magy-warning! text-magy-dark-bg! hover:bg-yellow-400! font-bold self-start"
            >
              {t('settings.history.clear')}
            </Button>
          </CardContent>
        </Card>

        {/* ⚙️ Modules */}
        <Card className={cardClassName}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-violet-text">
              {t('settings.modules.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-xs text-magy-muted">{t('settings.modules.description')}</p>
            <div className="flex flex-col gap-3">
              {MODULES.map((module) => {
                const alwaysOn = module.key === 'tasks';
                return (
                  <div key={module.key} className="flex items-center justify-between gap-3">
                    <span className="text-sm text-magy-text">
                      {t(module.labelKey)}
                      {alwaysOn && (
                        <span className="ml-2 text-xs text-magy-muted">{t('settings.modules.alwaysOn')}</span>
                      )}
                    </span>
                    <Switch
                      checked={modules[module.key]}
                      disabled={alwaysOn}
                      onCheckedChange={() => toggleModule(module.key)}
                    />
                  </div>
                );
              })}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={enableAllModules}
              className="self-start text-magy-lime-text hover:text-magy-lime-text"
            >
              {t('settings.modules.enableAll')}
            </Button>
          </CardContent>
        </Card>

        {/* 🔐 Account & security */}
        <SyncCard />

        {/* 🔐 Account & security */}
        <AccountCard />

        {/* 💾 Data & backup (Local-First) */}
        <Card className={cardClassName}>
          <CardHeader>
            <CardTitle className="text-lg font-heading text-magy-lime-text">
              {t('settings.backup.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-xs text-magy-muted">{t('settings.backup.description')}</p>

            <div className="flex flex-wrap gap-4">
              <Button
                onClick={exportData}
                className="bg-magy-violet-primary! hover:bg-magy-violet-secondary! text-magy-dark-bg! font-bold"
              >
                {t('settings.backup.export')}
              </Button>

              <label className="cursor-pointer bg-magy-surface-2 hover:bg-magy-surface-hover border border-magy-border text-magy-text px-4 py-2 rounded-md font-bold text-sm flex items-center justify-center">
                {t('settings.backup.import')}
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <Button
                onClick={exportTasksCsv}
                className="bg-magy-teal-primary! text-magy-dark-bg! hover:bg-magy-teal-secondary! font-bold"
              >
                {t('settings.backup.exportCsv')}
              </Button>

              <Button
                onClick={clearAllData}
                variant="destructive"
                className="bg-magy-error! text-magy-dark-bg! hover:bg-red-300! font-bold ml-auto"
              >
                {t('settings.backup.reset')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </Masonry>
    </div>
  );
};
