import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SLOT_STORAGE_KEY } from '../types';
import type { SlotState } from '../types';

export const useSlotStore = create<SlotState>()(
  persist(
    (set, get) => ({
      slots: [],

      addSlot: (draft) => set({ slots: [...get().slots, { id: crypto.randomUUID(), ...draft }] }),

      updateSlot: (slotId, changes) =>
        set({ slots: get().slots.map((slot) => (slot.id === slotId ? { ...slot, ...changes } : slot)) }),

      removeSlot: (slotId) => set({ slots: get().slots.filter((slot) => slot.id !== slotId) }),
    }),
    { name: SLOT_STORAGE_KEY, version: 1 }
  )
);
