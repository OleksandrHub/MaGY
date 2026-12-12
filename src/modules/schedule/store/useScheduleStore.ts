import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MAX_WEEKLY_MINUTES, SCHEDULE_STORAGE_KEY } from '../types';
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
        const others = get().targets.filter((target) => target.taskKey !== taskKey);
        set({ targets: [...others, { taskKey, weeklyMinutes: Math.min(MAX_WEEKLY_MINUTES, Math.max(0, weeklyMinutes)) }] });
      },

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
