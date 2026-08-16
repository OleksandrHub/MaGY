import React from 'react';
import { useSettingsStore, WEEKDAY_KEYS, type AccentColor, type ThemeMode, type UserLevel, type WeekdayKey } from './store/useSettingsStore';
import { useModuleStore } from '../../store/useModulesStore';
import { useTaskStore } from '../../store/useTaskStore';
import { useAuthStore } from '../../store/useAuthStore';
import { getFirebaseAuth } from '../../lib/firebase';
import { signOut } from 'firebase/auth';
import { useI18nStore, useT } from '../../i18n/useI18nStore';
import type { Language } from '../../i18n/translations';
import type { ModuleKey } from '../../types/modules';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
];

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
              <Input
                type="number"
                min={1}
                max={30}
                value={habitAheadCount}
                onChange={(e) => {
                  setHabitAheadCount(Number(e.target.value));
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
              <Input
                type="number"
                min={0}
                max={365}
                value={compactHistoryDays}
                onChange={(e) => {
                  setCompactHistoryDays(Number(e.target.value));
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
              <Input
                type="number"
                min={1}
                max={10}
                value={postponeThreshold}
                onChange={(e) => setPostponeThreshold(Number(e.target.value))}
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
                  <Input
                    type="number"
                    min={0}
                    max={16}
                    value={dayCapacity[day].sleepHours}
                    onChange={(e) =>
                      setDayCapacity(day, {
                        ...dayCapacity[day],
                        sleepHours: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className={`${inputClassName} h-8 text-sm`}
                  />
                  <Input
                    type="number"
                    min={0}
                    max={16}
                    value={dayCapacity[day].routineHours}
                    onChange={(e) =>
                      setDayCapacity(day, {
                        ...dayCapacity[day],
                        routineHours: Math.max(0, Number(e.target.value)),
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
