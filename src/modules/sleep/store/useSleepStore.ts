import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_SLEEP_NORM, SLEEP_STORAGE_KEY } from '../types';
import type { SleepSegment, SleepSegmentDraft, SleepState } from '../types';
import { segmentMinutes, sortByNight, splitByAwakening, withBedtime, withDay, withWakeTime } from '../utils';

const withId = (draft: SleepSegmentDraft): SleepSegment => ({ id: crypto.randomUUID(), ...draft });

export const useSleepStore = create<SleepState>()(
  persist(
    (set, get) => {
      const nightOf = (date: string) => sortByNight(get().log[date] ?? []);

      const saveNight = (date: string, segments: SleepSegment[] | null): boolean => {
        if (!segments) return false;
        set({ log: withDay(get().log, date, sortByNight(segments)) });
        return true;
      };

      return {
        norm: DEFAULT_SLEEP_NORM,
        log: {},

        setNorm: (norm) => set({ norm }),

        setBedtime: (date, clock) => saveNight(date, withBedtime(nightOf(date), clock)),

        setWakeTime: (date, clock) => saveNight(date, withWakeTime(nightOf(date), clock)),

        addAwakening: (date, awakening) => {
          const night = nightOf(date);
          const split = splitByAwakening(night, awakening);
          if (!split) return false;
          return saveNight(date, [
            ...night.slice(0, split.index),
            withId(split.before),
            withId(split.after),
            ...night.slice(split.index + 1),
          ]);
        },

        removeAwakening: (date, index) => {
          const night = nightOf(date);
          const before = night[index];
          const after = night[index + 1];
          if (!before || !after) return;
          saveNight(date, [
            ...night.slice(0, index),
            { ...before, end: after.end },
            ...night.slice(index + 2),
          ]);
        },

        clearNight: (date) => set({ log: withDay(get().log, date, []) }),

        dismissPrompt: (date) => set({ promptDismissedOn: date }),

        fillWithNorm: (date) => {
          const { norm } = get();
          if (segmentMinutes(norm) === 0) return;
          saveNight(date, [withId({ start: norm.start, end: norm.end })]);
        },
      };
    },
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
