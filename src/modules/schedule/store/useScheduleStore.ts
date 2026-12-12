import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MAX_TIMES_PER_WEEK, MAX_WEEKLY_MINUTES, SCHEDULE_STORAGE_KEY } from '../types';

const clampWeekly = (minutes: number) => Math.min(MAX_WEEKLY_MINUTES, Math.max(0, minutes));
import type { ScheduleState } from '../types';
import { isValidSlot } from '../utils';

export const useScheduleStore = create<ScheduleState>()(
  persist(
    (set, get) => ({
      slots: [],
      targets: [],

      addSlot: (draft) => {
        if (isValidSlot(draft)) set({ slots: [...get().slots, { id: crypto.randomUUID(), ...draft }] });
      },

      updateSlot: (slotId, changes) =>
        set({
          slots: get().slots.map((slot) => {
            const next = { ...slot, ...changes };
            return slot.id === slotId && isValidSlot(next) ? next : slot;
          }),
        }),

      removeSlot: (slotId) => set({ slots: get().slots.filter((slot) => slot.id !== slotId) }),

      setTarget: (taskKey, weeklyMinutes) => {
        if (get().targets.some((target) => target.taskKey === taskKey)) {
          get().updateTarget(taskKey, { weeklyMinutes });
          return;
        }
        set({ targets: [...get().targets, { taskKey, weeklyMinutes: clampWeekly(weeklyMinutes) }] });
      },

      updateTarget: (taskKey, changes) =>
        set({
          targets: get().targets.map((target) =>
            target.taskKey === taskKey
              ? {
                  ...target,
                  ...changes,
                  weeklyMinutes: clampWeekly(changes.weeklyMinutes ?? target.weeklyMinutes),
                  timesPerWeek: Math.min(MAX_TIMES_PER_WEEK, Math.max(0, changes.timesPerWeek ?? target.timesPerWeek ?? 0)) || undefined,
                }
              : target
          ),
        }),

      remapTargetKeys: (keyMap) =>
        set({ targets: get().targets.map((target) => ({ ...target, taskKey: keyMap.get(target.taskKey) ?? target.taskKey })) }),

      removeTarget: (taskKey) => set({ targets: get().targets.filter((target) => target.taskKey !== taskKey) }),

      removeSlotsOn: (dates) => {
        const kept = get().slots.filter((slot) => !dates.includes(slot.date));
        const removed = get().slots.length - kept.length;
        set({ slots: kept });
        return removed;
      },
    }),
    { name: SCHEDULE_STORAGE_KEY, version: 1 }
  )
);
