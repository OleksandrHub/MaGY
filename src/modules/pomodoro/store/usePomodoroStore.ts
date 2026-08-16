import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type PomodoroMode = 'focus' | 'shortBreak' | 'longBreak';

interface PomodoroState {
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
  setNotificationsEnabled: (enabled: boolean) => void;
}

/**
 * Pomodoro timer settings, persisted separately from app settings so the
 * timer keeps its own tuning without cluttering the Settings module.
 */
export const usePomodoroStore = create<PomodoroState>()(
  persist(
    (set) => ({
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsBeforeLongBreak: 4,
      autoStartBreaks: false,
      soundEnabled: true,
      notificationsEnabled: false,

      setFocusMinutes: (focusMinutes) => set({ focusMinutes }),
      setShortBreakMinutes: (shortBreakMinutes) => set({ shortBreakMinutes }),
      setLongBreakMinutes: (longBreakMinutes) => set({ longBreakMinutes }),
      setSessionsBeforeLongBreak: (sessionsBeforeLongBreak) => set({ sessionsBeforeLongBreak }),
      setAutoStartBreaks: (autoStartBreaks) => set({ autoStartBreaks }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setNotificationsEnabled: (notificationsEnabled) => set({ notificationsEnabled }),
    }),
    { name: 'magy-pomodoro-storage' }
  )
);
