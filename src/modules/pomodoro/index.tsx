import React, { useMemo } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { usePomodoroStore } from './store/usePomodoroStore';
import { useT } from '@/i18n/useI18nStore';
import { Switch } from '@/components/ui/switch';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ModeTabs } from './components/ModeTabs';
import { TimerRing } from './components/TimerRing';
import { TimerControls } from './components/TimerControls';
import { TaskPicker } from '@/components/TaskPicker';
import { bindableTasks } from '@/utils/taskPicker';
import { SessionStats } from './components/SessionStats';
import { SettingsCard } from './components/SettingsCard';
import { modeSeconds } from './utils';
import type { PomodoroSettings } from './types';

// #region Component

export const PomodoroModule: React.FC = () => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const projects = useProjectStore((state) => state.projects);

  const mode = usePomodoroStore((state) => state.mode);
  const running = usePomodoroStore((state) => state.running);
  const secondsLeft = usePomodoroStore((state) => state.secondsLeft);
  const cycleCount = usePomodoroStore((state) => state.cycleCount);
  const taskId = usePomodoroStore((state) => state.taskId);
  const focusMinutes = usePomodoroStore((state) => state.focusMinutes);
  const shortBreakMinutes = usePomodoroStore((state) => state.shortBreakMinutes);
  const longBreakMinutes = usePomodoroStore((state) => state.longBreakMinutes);
  const sessionsBeforeLongBreak = usePomodoroStore((state) => state.sessionsBeforeLongBreak);
  const autoStartBreaks = usePomodoroStore((state) => state.autoStartBreaks);
  const soundEnabled = usePomodoroStore((state) => state.soundEnabled);
  const notificationsEnabled = usePomodoroStore((state) => state.notificationsEnabled);

  const setSettings = usePomodoroStore((state) => state.setSettings);
  const setNotificationsEnabled = usePomodoroStore((state) => state.setNotificationsEnabled);
  const start = usePomodoroStore((state) => state.start);
  const pause = usePomodoroStore((state) => state.pause);
  const reset = usePomodoroStore((state) => state.reset);
  const switchMode = usePomodoroStore((state) => state.switchMode);
  const setTaskId = usePomodoroStore((state) => state.setTaskId);

  const settings: PomodoroSettings = {
    focusMinutes,
    shortBreakMinutes,
    longBreakMinutes,
    sessionsBeforeLongBreak,
    autoStartBreaks,
    soundEnabled,
    notificationsEnabled,
  };

  const pickable = useMemo(() => bindableTasks(tasks, projects), [tasks, projects]);

  return (
    <div className="font-body">
      <h2 className="text-2xl font-heading text-magy-lime-text mb-6">{t('pomodoro.title')}</h2>

      <div className="flex flex-col gap-5">
        <ModeTabs mode={mode} onChange={switchMode} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          <div className="flex flex-col gap-5">
            <Card className="bg-magy-surface border-magy-border text-magy-text">
              <CardContent className="flex flex-col items-center py-10">
                <TimerRing
                  mode={mode}
                  secondsLeft={secondsLeft}
                  durationSeconds={modeSeconds(settings, mode)}
                  cycleCount={cycleCount}
                  sessionsBeforeLongBreak={sessionsBeforeLongBreak}
                />
                <TimerControls
                  mode={mode}
                  running={running}
                  onStart={start}
                  onPause={pause}
                  onReset={reset}
                />
              </CardContent>
            </Card>

            <SettingsCard settings={settings} onChange={setSettings} />
          </div>

          <div className="flex flex-col gap-5">
            <Card className="bg-magy-surface border-magy-border text-magy-text">
              <CardHeader>
                <CardTitle className="text-lg font-heading text-magy-violet-text">
                  {t('pomodoro.taskTitle')}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <TaskPicker
                  tasks={pickable}
                  selectedId={taskId}
                  onSelect={setTaskId}
                  hint={t('pomodoro.task.pickHint')}
                  emptyText={t('pomodoro.task.none')}
                  clearLabel={t('pomodoro.task.clear')}
                  note={running ? t('pomodoro.task.lockedHint') : undefined}
                />
                {taskId && <SessionStats taskId={taskId} focusMinutes={focusMinutes} />}
              </CardContent>
            </Card>

            <Card className="bg-magy-surface border-magy-border text-magy-text">
              <CardContent className="flex flex-col gap-2 py-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-magy-text">{t('pomodoro.notify')}</span>
                  <Switch
                    checked={notificationsEnabled}
                    onCheckedChange={setNotificationsEnabled}
                  />
                </div>
                <p className="text-xs text-magy-muted">{t('pomodoro.notifyHint')}</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

// #endregion
