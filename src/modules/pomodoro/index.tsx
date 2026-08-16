import React, { useMemo } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { usePomodoroStore, type PomodoroMode } from './store/usePomodoroStore';
import { useT } from '@/i18n/useI18nStore';
import { todayDateString } from '../tasks/dateUtils';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { PlayIcon, PauseIcon, RotateCcwIcon, CheckCircle2Icon } from 'lucide-react';

const MODE_KEYS: Record<PomodoroMode, string> = {
  focus: 'pomodoro.mode.focus',
  shortBreak: 'pomodoro.mode.short',
  longBreak: 'pomodoro.mode.long',
};

/**
 * Pomodoro module. The timer itself (countdown, worker, notifications) lives
 * in usePomodoroStore, so it keeps running even when this module is not the
 * active view — the component is just a view over the store's state.
 */
export const PomodoroModule: React.FC = () => {
  const t = useT();
  const {
    mode,
    running,
    secondsLeft,
    cycleCount,
    taskId,
    focusMinutes,
    shortBreakMinutes,
    longBreakMinutes,
    sessionsBeforeLongBreak,
    autoStartBreaks,
    soundEnabled,
    notificationsEnabled,
    setFocusMinutes,
    setShortBreakMinutes,
    setLongBreakMinutes,
    setSessionsBeforeLongBreak,
    setAutoStartBreaks,
    setSoundEnabled,
    start,
    pause,
    reset,
    switchMode,
    setTaskId,
    setNotificationsEnabled,
  } = usePomodoroStore();
  const { tasks } = useTaskStore();

  const durationSeconds =
    mode === 'focus' ? focusMinutes * 60 : mode === 'shortBreak' ? shortBreakMinutes * 60 : longBreakMinutes * 60;

  /** Tasks that can be bound: due today/overdue first, then any active task. */
  const today = todayDateString();
  const bindableTasks = useMemo(() => {
    const active = tasks.filter((task) => !task.isCompleted && !task.seriesId);
    return [...active]
      .sort((a, b) => {
        const aToday = a.dueDate === today ? 0 : 1;
        const bToday = b.dueDate === today ? 0 : 1;
        return aToday - bToday || (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999');
      })
      .slice(0, 40);
  }, [tasks, today]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const progress = durationSeconds > 0 ? 1 - secondsLeft / durationSeconds : 0;
  /** Ring sized so the mm:ss text always fits inside (240px box, 105 radius). */
  const R = 105;
  const SIZE = 260;
  const circumference = 2 * Math.PI * R;

  const modeColor =
    mode === 'focus'
      ? 'text-magy-lime-primary'
      : mode === 'shortBreak'
        ? 'text-magy-teal-primary'
        : 'text-magy-violet-primary';

  const modeBg =
    mode === 'focus'
      ? 'bg-magy-lime-primary! text-magy-dark-bg!'
      : mode === 'shortBreak'
        ? 'bg-magy-teal-primary! text-magy-dark-bg!'
        : 'bg-magy-violet-primary! text-magy-dark-bg!';

  return (
    <div className="font-body">
      <h2 className="text-2xl font-heading text-magy-lime-text mb-6">{t('pomodoro.title')}</h2>

      <div className="flex flex-col gap-5">
        {/* Mode tabs */}
        <div className="flex rounded-lg overflow-hidden border border-magy-border self-start">
          {(Object.keys(MODE_KEYS) as PomodoroMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={`px-4 py-2 text-sm font-bold transition-colors cursor-pointer ${
                mode === m ? modeBg : 'bg-magy-surface text-magy-muted hover:text-magy-text'
              }`}
            >
              {t(MODE_KEYS[m])}
            </button>
          ))}
        </div>

        {/* Two-column layout on wide screens: timer + task/settings side by side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* Timer ring */}
          <Card className="bg-magy-surface border-magy-border text-magy-text">
            <CardContent className="flex flex-col items-center py-10">
              <div className="relative" style={{ width: SIZE, height: SIZE }}>
                <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 -rotate-90">
                  <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" strokeWidth="10" className="stroke-magy-surface-2" />
                  <circle
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={R}
                    fill="none"
                    strokeWidth="10"
                    strokeLinecap="round"
                    className={modeColor}
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference * (1 - progress)}
                    style={{ transition: 'stroke-dashoffset 0.9s linear' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`text-4xl font-heading tabular-nums ${modeColor}`}>
                    {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
                  </span>
                  <span className="mt-2 text-xs text-magy-muted uppercase tracking-wide">
                    {t(MODE_KEYS[mode])}
                  </span>
                  {mode === 'focus' && (
                    <span className="mt-1 text-xs text-magy-muted">
                      {t('pomodoro.cycle', { count: cycleCount % sessionsBeforeLongBreak, total: sessionsBeforeLongBreak })}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-8 flex items-center gap-3">
                <Button
                  onClick={() => (running ? pause() : start())}
                  className={modeBg}
                  aria-label={running ? t('pomodoro.pause') : t('pomodoro.start')}
                >
                  {running ? <PauseIcon /> : <PlayIcon />}
                  {running ? t('pomodoro.pause') : t('pomodoro.start')}
                </Button>
                <Button
                  variant="ghost"
                  onClick={reset}
                  aria-label={t('pomodoro.reset')}
                  className="text-magy-muted hover:text-magy-text"
                >
                  <RotateCcwIcon />
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-5">
            {/* Task binding */}
            <Card className="bg-magy-surface border-magy-border text-magy-text">
              <CardHeader>
                <CardTitle className="text-lg font-heading text-magy-violet-text">
                  {t('pomodoro.taskTitle')}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <select
                  value={taskId}
                  onChange={(e) => setTaskId(e.target.value)}
                  className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
                >
                  <option value="">{t('pomodoro.noTask')}</option>
                  {bindableTasks.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.dueDate === today ? '● ' : ''}
                      {task.title}
                      {task.estimatedMinutes ? ` (${task.estimatedMinutes}′)` : ''}
                    </option>
                  ))}
                </select>
                {taskId && (
                  <p className="text-xs text-magy-muted flex items-center gap-1">
                    <CheckCircle2Icon className="size-3.5 text-magy-teal-primary" />
                    {t('pomodoro.loggingHint')}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Settings */}
            <Card className="bg-magy-surface border-magy-border text-magy-text">
              <CardHeader>
                <CardTitle className="text-lg font-heading text-magy-teal-text">
                  {t('pomodoro.settings')}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: t('pomodoro.focusMin'), value: focusMinutes, set: setFocusMinutes },
                    { label: t('pomodoro.shortMin'), value: shortBreakMinutes, set: setShortBreakMinutes },
                    { label: t('pomodoro.longMin'), value: longBreakMinutes, set: setLongBreakMinutes },
                    { label: t('pomodoro.sessionsBeforeLong'), value: sessionsBeforeLongBreak, set: setSessionsBeforeLongBreak },
                  ].map((field) => (
                    <div key={field.label}>
                      <label className="text-xs text-magy-muted mb-1 block">{field.label}</label>
                      <input
                        type="number"
                        min={1}
                        max={180}
                        value={field.value}
                        onChange={(e) => field.set(Math.max(1, Number(e.target.value)))}
                        className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-magy-text">{t('pomodoro.autoStart')}</span>
                  <Switch checked={autoStartBreaks} onCheckedChange={setAutoStartBreaks} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-magy-text">{t('pomodoro.sound')}</span>
                  <Switch checked={soundEnabled} onCheckedChange={setSoundEnabled} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-magy-text">{t('pomodoro.notify')}</span>
                  <Switch checked={notificationsEnabled} onCheckedChange={setNotificationsEnabled} />
                </div>
                <p className="text-[11px] text-magy-muted">{t('pomodoro.notifyHint')}</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};
