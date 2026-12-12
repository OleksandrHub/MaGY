import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SLOT_STORAGE_KEY } from '../types';
import { BlockFactStatus } from '@/modules/tasks/types';
import type { SlotState } from '../types';

export const useSlotStore = create<SlotState>()(
  persist(
    (set, get) => ({
      slots: [],

      addSlot: (draft) => set({ slots: [...get().slots, { id: crypto.randomUUID(), ...draft }] }),

      logSession: (draft) =>
        set({
          slots: [
            ...get().slots,
            {
              id: crypto.randomUUID(),
              ...draft,
              fact: { status: BlockFactStatus.AsPlanned, start: draft.start, minutes: draft.minutes },
            },
          ],
        }),

      updateSlot: (slotId, changes) =>
        set({ slots: get().slots.map((slot) => (slot.id === slotId ? { ...slot, ...changes } : slot)) }),

      removeSlot: (slotId) => set({ slots: get().slots.filter((slot) => slot.id !== slotId) }),

      setSlotFact: (slotId, fact) =>
        set({ slots: get().slots.map((slot) => (slot.id === slotId ? { ...slot, fact } : slot)) }),

      remapTaskIds: (taskIdMap) =>
        set({ slots: get().slots.map((slot) => ({ ...slot, taskId: taskIdMap.get(slot.taskId) ?? slot.taskId })) }),

      removeSlotsOn: (dates) => {
        const kept = get().slots.filter((slot) => !dates.includes(slot.date));
        const removed = get().slots.length - kept.length;
        set({ slots: kept });
        return removed;
      },
    }),
    { name: SLOT_STORAGE_KEY, version: 1 }
  )
);
