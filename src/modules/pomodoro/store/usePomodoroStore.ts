import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { toast } from 'sonner';
import { useTaskStore } from '@/store/useTaskStore';
import { t } from '@/utils/i18n';
import { modeSeconds, nextModeAfterFocus } from '../utils';
import { DEFAULT_SETTINGS, NO_TASK_ID, PomodoroMode, SECONDS_PER_MINUTE } from '../types';
import type { PomodoroSettings } from '../types';

// #region Types

export interface PomodoroState extends PomodoroSettings {
  mode: PomodoroMode;
  running: boolean;
  secondsLeft: number;
  cycleCount: number;
  taskId: string;
  setSettings: (patch: Partial<PomodoroSettings>) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  switchMode: (mode: PomodoroMode) => void;
  setTaskId: (id: string) => void;
  setSecondsLeft: (seconds: number) => void;
  completeSession: () => void;
}

// #endregion

// #region Internal helpers

// Countdown runs in a Web Worker at module scope so it survives navigation and
// background-tab throttling — see docs/dev/performance-notes.md.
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

const playBeep = (count = 3) => {
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

let worker: Worker | null = null;
let doneFired = false;

const stopWorker = () => {
  worker?.postMessage({ type: 'stop' });
};

const startWorker = (seconds: number) => {
  doneFired = false;
  if (!worker) {
    const blob = new Blob([WORKER_CODE], { type: 'application/javascript' });
    worker = new Worker(URL.createObjectURL(blob));
    worker.onmessage = (event) => {
      const { type, remaining } = event.data ?? {};
      if (type === 'tick') {
        usePomodoroStore
          .getState()
          .setSecondsLeft(Math.max(0, Math.ceil(remaining / 1000)));
      } else if (type === 'done') {
        if (doneFired) return;
        doneFired = true;
        usePomodoroStore.getState().completeSession();
      }
    };
  }
  worker.postMessage({ type: 'start', endAt: Date.now() + seconds * 1000 });
};

const notify = (titleKey: string, bodyKey: string) => {
  if (!usePomodoroStore.getState().notificationsEnabled) return;
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    new Notification(t(titleKey), { body: t(bodyKey) });
  } catch {
    /* notification unavailable — ignore */
  }
};

// #endregion

// #region Store

export const usePomodoroStore = create<PomodoroState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_SETTINGS,

      mode: PomodoroMode.Focus,
      running: false,
      secondsLeft: DEFAULT_SETTINGS.focusMinutes * SECONDS_PER_MINUTE,
      cycleCount: 0,
      taskId: NO_TASK_ID,

      // Changing a duration while idle re-syncs the display to the new length;
      // a running session keeps the length it started with.
      setSettings: (patch) =>
        set((state) => {
          const next = { ...state, ...patch };
          const idle = !state.running;
          return {
            ...patch,
            secondsLeft: idle ? modeSeconds(next, state.mode) : state.secondsLeft,
          };
        }),

      setNotificationsEnabled: (enabled) => {
        if (!enabled || typeof Notification === 'undefined') {
          set({ notificationsEnabled: enabled });
          return;
        }
        if (Notification.permission === 'granted') {
          set({ notificationsEnabled: true });
          return;
        }
        void Notification.requestPermission().then((permission) => {
          if (permission === 'granted') {
            set({ notificationsEnabled: true });
            return;
          }
          set({ notificationsEnabled: false });
          toast.error(t('pomodoro.notifyDenied'));
        });
      },

      start: () => {
        const state = get();
        if (state.running) return;
        const seconds =
          state.secondsLeft > 0 ? state.secondsLeft : modeSeconds(state, state.mode);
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
        const state = get();
        // Ignore a stray `done` arriving right after a pause or reset.
        if (!state.running) return;
        if (state.soundEnabled) playBeep();

        if (state.mode !== PomodoroMode.Focus) {
          notify('pomodoro.notifyTitle.break', 'pomodoro.notifyBody.break');
          set({
            mode: PomodoroMode.Focus,
            secondsLeft: state.focusMinutes * SECONDS_PER_MINUTE,
            running: false,
          });
          return;
        }

        if (state.taskId) useTaskStore.getState().logTime(state.taskId, state.focusMinutes);
        const cycleCount = state.cycleCount + 1;
        const mode = nextModeAfterFocus(cycleCount, state.sessionsBeforeLongBreak);
        const secondsLeft = modeSeconds(state, mode);
        notify('pomodoro.notifyTitle.focus', 'pomodoro.notifyBody.focus');
        if (state.autoStartBreaks) startWorker(secondsLeft);
        set({ cycleCount, mode, secondsLeft, running: state.autoStartBreaks });
      },
    }),
    {
      name: 'magy-pomodoro-storage',
      // Only settings persist; the runtime state restarts with the app.
      partialize: (state): PomodoroSettings => ({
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

// #endregion
