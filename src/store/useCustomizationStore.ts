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

      resetOptions: (scope, keys) =>
        set((state) => ({
          valuesByScope: {
            ...state.valuesByScope,
            [scope]: Object.fromEntries(
              Object.entries(state.valuesByScope[scope] ?? {}).filter(([key]) => !keys.includes(key))
            ),
          },
        })),
    }),
    { name: CUSTOMIZATION_STORAGE_KEY }
  )
);
