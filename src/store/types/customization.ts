import type { StoredOptionValue, StoredOptionValues } from '@/types/customization';

export const CUSTOMIZATION_STORAGE_KEY = 'magy-customization-storage';

export interface CustomizationState {
  valuesByScope: Record<string, StoredOptionValues>;
  setValue: (scope: string, key: string, value: StoredOptionValue) => void;
  resetOptions: (scope: string, keys: readonly string[]) => void;
}
