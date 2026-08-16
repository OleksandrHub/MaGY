import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { toast } from 'sonner';
import { useTaskStore } from '@/store/useTaskStore';
import { useI18nStore } from '@/i18n/useI18nStore';

export type PomodoroMode = 'focus' | 'shortBreak' | 'longBreak';

/**
 * Countdown runs in a Web Worker so it stays accurate while the browser tab
 * is in the background (browser timers are throttled there, workers are not).
 * The worker lives at module scope — NOT inside a component — so the timer
 * keeps running even when the Pomodoro module is unmounted (navigation).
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

/** Duration of a mode in seconds, read from the current settings. */
const modeSeconds = (s: PomodoroState, mode: PomodoroMode): number => {
  const minutes =
    mode === 'focus' ? s.focusMinutes : mode === 'shortBreak' ? s.shortBreakMinutes : s.longBreakMinutes;
  return minutes * 60;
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
      const time = ctx.currentTime + i * 0.25;
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.exponentialRampToValueAtTime(0.25, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
      osc.start(time);
      osc.stop(time + 0.22);
    }
  } catch {
    /* audio unavailable — ignore */
  }
};

/** Single worker for the whole app session; created lazily on the first start. */
let worker: Worker | null = null;
/** Guards against the worker firing `done` twice for one session. */
let doneFired = false;

const stopWorker = () => {
  worker?.postMessage({ type: 'stop' });
};

const startWorker = (seconds: number) => {
  doneFired = false;
  if (!worker) {
    const blob = new Blob([WORKER_CODE], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    worker = new Worker(url);
    worker.onmessage = (e) => {
      const { type, remaining } = e.data ?? {};
      if (type === 'tick') {
        usePomodoroStore.getState().setSecondsLeft(Math.max(0, Math.ceil(remaining / 1000)));
      } else if (type === 'done') {
        if (doneFired) return;
        doneFired = true;
        usePomodoroStore.getState().completeSession();
      }
    };
  }
  worker.postMessage({ type: 'start', endAt: Date.now() + seconds * 1000 });
};

/** Browser notification when a session completes (granted permission only). */
const notify = (titleKey: string, bodyKey: string) => {
  const s = usePomodoroStore.getState();
  if (!s.notificationsEnabled) return;
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      new Notification(useI18nStore.getState().t(titleKey), {
        body: useI18nStore.getState().t(bodyKey),
      });
    } catch {
      /* notification unavailable — ignore */
    }
  }
};

export interface PomodoroState {
  /** Focus session length in minutes (classic 25). */
  focusMinutes: number;
  /** Short break in minutes (classic 5). */
  shortBreakMinutes: number;
  /** Long break in minutes (classic 15). */
  longBreakMinutes: number;
  /** How many focus sessions before a long break (classic 4). */
  sessionsBeforeLongBreak: number;
  /** Auto-start the break when a focus session ends. */
  autoStartBreaks: boolean;
  /** Play a sound when a session completes. */
  soundEnabled: boolean;
  /** Show a browser notification when a session completes (works in background). */
  notificationsEnabled: boolean;
  setFocusMinutes: (minutes: number) => void;
  setShortBreakMinutes: (minutes: number) => void;
  setLongBreakMinutes: (minutes: number) => void;
  setSessionsBeforeLongBreak: (count: number) => void;
  setAutoStartBreaks: (enabled: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  /** Enables notifications, requesting browser permission the first time. */
  setNotificationsEnabled: (enabled: boolean) => void;

  /** Current session mode (focus / short break / long break). */
  mode: PomodoroMode;
  /** Whether the countdown is ticking right now. */
  running: boolean;
  /** Seconds left in the current session (kept while paused). */
  secondsLeft: number;
  /** Focus sessions completed in the current cycle (resets at the long break). */
  cycleCount: number;
  /** Bound task id (focus time is logged to it on completion). */
  taskId: string;
  start: () => void;
  pause: () => void;
  reset: () => void;
  switchMode: (mode: PomodoroMode) => void;
  setTaskId: (id: string) => void;
  setSecondsLeft: (seconds: number) => void;
  /** Ends the current session (worker `done`): logs time, notifies, switches mode. */
  completeSession: () => void;
}

/**
 * Pomodoro timer. Settings are persisted; the runtime state (mode, seconds
 * left, running) lives in the store and in a module-level worker, so the
 * timer keeps counting and can notify even while the user is on another
 * module or the browser tab is in the background.
 */
export const usePomodoroStore = create<PomodoroState>()(
  persist(
    (set, get) => ({
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsBeforeLongBreak: 4,
      autoStartBreaks: false,
      soundEnabled: true,
      notificationsEnabled: false,

      /**
       * When a duration changes and the timer is idle, sync the display to the
       * new duration of the current mode immediately (no reload needed). A
       * running session is left untouched — it finishes with its original length.
       */
      setFocusMinutes: (focusMinutes) =>
        set((s) => ({
          focusMinutes,
          secondsLeft: !s.running && s.mode === 'focus' ? focusMinutes * 60 : s.secondsLeft,
        })),
      setShortBreakMinutes: (shortBreakMinutes) =>
        set((s) => ({
          shortBreakMinutes,
          secondsLeft: !s.running && s.mode === 'shortBreak' ? shortBreakMinutes * 60 : s.secondsLeft,
        })),
      setLongBreakMinutes: (longBreakMinutes) =>
        set((s) => ({
          longBreakMinutes,
          secondsLeft: !s.running && s.mode === 'longBreak' ? longBreakMinutes * 60 : s.secondsLeft,
        })),
      setSessionsBeforeLongBreak: (sessionsBeforeLongBreak) => set({ sessionsBeforeLongBreak }),
      setAutoStartBreaks: (autoStartBreaks) => set({ autoStartBreaks }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setNotificationsEnabled: (enabled) => {
        if (enabled && typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
          void Notification.requestPermission().then((permission) => {
            if (permission === 'granted') set({ notificationsEnabled: true });
            else {
              set({ notificationsEnabled: false });
              toast.error(useI18nStore.getState().t('pomodoro.notifyDenied'));
            }
          });
        } else {
          set({ notificationsEnabled: enabled });
        }
      },

      mode: 'focus',
      running: false,
      secondsLeft: 25 * 60,
      cycleCount: 0,
      taskId: '',

      start: () => {
        const s = get();
        if (s.running) return;
        /** A finished (0s) session restarts with the full duration of the mode. */
        const seconds = s.secondsLeft > 0 ? s.secondsLeft : modeSeconds(s, s.mode);
        startWorker(seconds);
        set({ running: true, secondsLeft: seconds });
      },

      pause: () => {
        stopWorker();
        set({ running: false });
      },

      reset: () => {
        stopWorker();
        set({ running: false, secondsLeft: modeSeconds(get(), get().mode) });
      },

      switchMode: (mode) => {
        stopWorker();
        set({ mode, running: false, secondsLeft: modeSeconds(get(), mode) });
      },

      setTaskId: (taskId) => set({ taskId }),
      setSecondsLeft: (secondsLeft) => set({ secondsLeft }),

      completeSession: () => {
        const s = get();
        /** Ignore a stray `done` that arrives right after a pause/reset. */
        if (!s.running) return;
        if (s.soundEnabled) playBeep();

        if (s.mode === 'focus') {
          if (s.taskId) useTaskStore.getState().logTime(s.taskId, s.focusMinutes);
          const nextCycle = s.cycleCount + 1;
          const nextMode: PomodoroMode =
            nextCycle % s.sessionsBeforeLongBreak === 0 ? 'longBreak' : 'shortBreak';
          const nextSeconds = nextMode === 'longBreak' ? s.longBreakMinutes * 60 : s.shortBreakMinutes * 60;
          notify('pomodoro.notifyTitle.focus', 'pomodoro.notifyBody.focus');
          if (s.autoStartBreaks) {
            startWorker(nextSeconds);
            set({ cycleCount: nextCycle, mode: nextMode, secondsLeft: nextSeconds, running: true });
          } else {
            set({ cycleCount: nextCycle, mode: nextMode, secondsLeft: nextSeconds, running: false });
          }
        } else {
          notify('pomodoro.notifyTitle.break', 'pomodoro.notifyBody.break');
          set({ mode: 'focus', secondsLeft: s.focusMinutes * 60, running: false });
        }
      },
    }),
    {
      name: 'magy-pomodoro-storage',
      /** Persist only the settings — runtime state restarts fresh with the app. */
      partialize: (state) => ({
        focusMinutes: state.focusMinutes,
        shortBreakMinutes: state.shortBreakMinutes,
        longBreakMinutes: state.longBreakMinutes,
        sessionsBeforeLongBreak: state.sessionsBeforeLongBreak,
        autoStartBreaks: state.autoStartBreaks,
        soundEnabled: state.soundEnabled,
        notificationsEnabled: state.notificationsEnabled,
      }),
    }
  )
);
