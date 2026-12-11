import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_SLEEP_NORM, SLEEP_STORAGE_KEY } from '../types';
import type { SleepState } from '../types';
import { canAddSegment, segmentMinutes, sortByNight, withDay } from '../utils';

export const useSleepStore = create<SleepState>()(
  persist(
    (set, get) => ({
      norm: DEFAULT_SLEEP_NORM,
      log: {},

      setNorm: (norm) => set({ norm }),

      addSegment: (date, draft) => {
        const current = get().log[date] ?? [];
        if (!canAddSegment(current, draft)) return false;
        const added = { id: crypto.randomUUID(), start: draft.start, end: draft.end };
        set({ log: withDay(get().log, date, sortByNight([...current, added])) });
        return true;
      },

      updateSegment: (date, segmentId, draft) => {
        const current = get().log[date] ?? [];
        const others = current.filter((segment) => segment.id !== segmentId);
        if (!canAddSegment(others, draft)) return false;
        const updated = current.map((segment) =>
          segment.id === segmentId ? { ...segment, start: draft.start, end: draft.end } : segment
        );
        set({ log: withDay(get().log, date, sortByNight(updated)) });
        return true;
      },

      removeSegment: (date, segmentId) => {
        const remaining = (get().log[date] ?? []).filter((segment) => segment.id !== segmentId);
        set({ log: withDay(get().log, date, remaining) });
      },

      dismissPrompt: (date) => set({ promptDismissedOn: date }),

      fillWithNorm: (date) => {
        const { norm, log } = get();
        if (segmentMinutes(norm) === 0) return;
        set({
          log: withDay(log, date, [{ id: crypto.randomUUID(), start: norm.start, end: norm.end }]),
        });
      },
    }),
    {
      name: SLEEP_STORAGE_KEY,
      version: 1,
      partialize: (state) => ({
        norm: state.norm,
        log: state.log,
        promptDismissedOn: state.promptDismissedOn,
      }),
    }
  )
);
