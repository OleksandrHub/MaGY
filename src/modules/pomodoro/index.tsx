import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import { usePomodoroStore, type PomodoroMode } from './store/usePomodoroStore';
import { useT } from '@/i18n/useI18nStore';
import { todayDateString } from '../tasks/dateUtils';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { PlayIcon, PauseIcon, RotateCcwIcon, CheckCircle2Icon } from 'lucide-react';

const MODE_KEYS: Record<PomodoroMode, string> = {
  focus: 'pomodoro.mode.focus',
  shortBreak: 'pomodoro.mode.short',
  longBreak: 'pomodoro.mode.long',
};

/** Plays a short completion beep via the Web Audio API (no asset needed). */
const playBeep = (count = 3) => {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    for (let i = 0; i < count; i += 1) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      const t = ctx.currentTime + i * 0.25;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.start(t);
      osc.stop(t + 0.22);
    }
  } catch {
    /* audio unavailable — ignore */
  }
};

/**
 * Countdown runs in a Web Worker so it stays accurate while the tab is in the
 * background — browser timers are throttled there, workers are not. The worker
 * just ticks remaining ms and posts a `done` message when time is up.
 */
const WORKER_CODE = `
let timer = null;
let endAt = 0;
self.onmessage = (e) => {
  const data = e.data || {};
  if (data.type === 'start') {
    endAt = data.endAt;
    if (timer) clearInterval(timer);
    timer = setInterval(() => {
      const remaining = endAt - Date.now();
      if (remaining <= 0) {
        clearInterval(timer);
        timer = null;
        self.postMessage({ type: 'done' });
      } else {
        self.postMessage({ type: 'tick', remaining });
      }
    }, 250);
  } else if (data.type === 'stop') {
    if (timer) clearInterval(timer);
    timer = null;
  }
};
`;

export const PomodoroModule: React.FC = () => {
  const t = useT();
  const {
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
    setNotificationsEnabled,
  } = usePomodoroStore();
  const { tasks, logTime } = useTaskStore();

  const [mode, setMode] = useState<PomodoroMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(focusMinutes * 60);
  const [running, setRunning] = useState(false);
  /** Focus sessions completed in the current cycle (resets at the long break). */
  const [cycleCount, setCycleCount] = useState(0);
  const [taskId, setTaskId] = useState<string>('');
  /** Background countdown worker (accurate while the tab is hidden). */
  const workerRef = useRef<Worker | null>(null);
  /** Guards against the worker firing `done` twice for one session. */
  const completedRef = useRef(false);
  /** Latest completeSession, read by the worker handler (avoids stale closures). */
  const completeSessionRef = useRef<() => void>(() => {});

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

  const resetTimer = useCallback(
    (nextMode: PomodoroMode = mode) => {
      const seconds =
        nextMode === 'focus'
          ? focusMinutes * 60
          : nextMode === 'shortBreak'
            ? shortBreakMinutes * 60
            : longBreakMinutes * 60;
      setSecondsLeft(seconds);
      setMode(nextMode);
    },
    [mode, focusMinutes, shortBreakMinutes, longBreakMinutes]
  );

  /** Lazy worker creation — one worker per module mount. */
  const getWorker = (): Worker => {
    if (!workerRef.current) {
      const blob = new Blob([WORKER_CODE], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      workerRef.current = new Worker(url);
      workerRef.current.onmessage = (e) => {
        const { type, remaining } = e.data ?? {};
        if (type === 'tick') {
          setSecondsLeft(Math.max(0, Math.ceil(remaining / 1000)));
        } else if (type === 'done') {
          /** Only the first `done` ends the session (auto-start may restart it). */
          if (completedRef.current) return;
          completedRef.current = true;
          setSecondsLeft(0);
          completeSessionRef.current();
        }
      };
    }
    return workerRef.current;
  };

  /** Starts the countdown from the current secondsLeft. */
  const startCountdown = () => {
    completedRef.current = false;
    getWorker().postMessage({ type: 'start', endAt: Date.now() + secondsLeft * 1000 });
  };

  const stopCountdown = () => {
    workerRef.current?.postMessage({ type: 'stop' });
  };

  /** Ends the current session: logs focus time, switches mode, optionally auto-starts. */
  const completeSession = () => {
    if (soundEnabled) playBeep();
    if (mode === 'focus') {
      if (taskId) logTime(taskId, focusMinutes);
      const nextCycle = cycleCount + 1;
      setCycleCount(nextCycle);
      const nextMode: PomodoroMode =
        nextCycle % sessionsBeforeLongBreak === 0 ? 'longBreak' : 'shortBreak';
      setMode(nextMode);
      setSecondsLeft(nextMode === 'longBreak' ? longBreakMinutes * 60 : shortBreakMinutes * 60);
      if (notificationsEnabled && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(t('pomodoro.notifyTitle.focus'), { body: t('pomodoro.notifyBody.focus') });
        } catch {
          /* notification unavailable — ignore */
        }
      }
      setRunning(autoStartBreaks);
      /** Auto-start the next break from this moment. */
      if (autoStartBreaks) startCountdown();
    } else {
      if (notificationsEnabled && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(t('pomodoro.notifyTitle.break'), { body: t('pomodoro.notifyBody.break') });
        } catch {
          /* notification unavailable — ignore */
        }
      }
      setMode('focus');
      setSecondsLeft(focusMinutes * 60);
      setRunning(false);
    }
  };

  /** Keep the worker handler pointed at the latest session logic. */
  completeSessionRef.current = completeSession;

  /** Switching a mode manually resets the timer for that mode. */
  const switchMode = (next: PomodoroMode) => {
    stopCountdown();
    setRunning(false);
    resetTimer(next);
  };

  const toggle = () => {
    if (secondsLeft <= 0) resetTimer();
    if (running) {
      stopCountdown();
      setRunning(false);
    } else {
      startCountdown();
      setRunning(true);
    }
  };

  /** Reset: stop the countdown and restore the full duration for the current mode. */
  const handleReset = () => {
    stopCountdown();
    setRunning(false);
    resetTimer();
  };

  /** Terminate the worker when the module unmounts. */
  useEffect(() => () => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  /** Enables notifications, requesting browser permission the first time. */
  const handleToggleNotifications = (enabled: boolean) => {
    if (enabled && typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
      void Notification.requestPermission().then((permission) => {
        if (permission === 'granted') setNotificationsEnabled(true);
        else {
          setNotificationsEnabled(false);
          toast.error(t('pomodoro.notifyDenied'));
        }
      });
    } else {
      setNotificationsEnabled(enabled);
    }
  };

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
                  onClick={toggle}
                  className={modeBg}
                  aria-label={running ? t('pomodoro.pause') : t('pomodoro.start')}
                >
                  {running ? <PauseIcon /> : <PlayIcon />}
                  {running ? t('pomodoro.pause') : t('pomodoro.start')}
                </Button>
                <Button
                  variant="ghost"
                  onClick={handleReset}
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
                  <Switch checked={notificationsEnabled} onCheckedChange={handleToggleNotifications} />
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
