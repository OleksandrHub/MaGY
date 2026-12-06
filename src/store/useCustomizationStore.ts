import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CUSTOMIZATION_STORAGE_KEY } from './types/customization';
import type { CustomizationState } from './types/customization';

export const useCustomizationStore = create<CustomizationState>()(
  persist(
    (set) => ({
      valuesByScope: {},

      setValue: (scope, key, value) =>
        set((state) => ({
          valuesByScope: {
            ...state.valuesByScope,
            [scope]: { ...state.valuesByScope[scope], [key]: value },
          },
        })),

      resetScope: (scope) =>
        set((state) => ({
          valuesByScope: Object.fromEntries(
            Object.entries(state.valuesByScope).filter(([storedScope]) => storedScope !== scope)
          ),
        })),
    }),
    { name: CUSTOMIZATION_STORAGE_KEY }
  )
);
