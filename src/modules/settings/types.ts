import type { AccentColor, ThemeMode, UserLevel, WeekdayKey } from './store/useSettingsStore';
import type { Language } from '@/i18n/translations';
import type { ModuleKey } from '@/types/modules';
import type { SyncCounts } from '@/store/useSyncStore';

/** Local counts of this device (used for the conflict comparison). */
export interface LocalSummary {
  counts: SyncCounts;
  total: number;
}

export interface AccentOption {
  value: AccentColor;
  labelKey: string;
  hex: string;
}

export interface ThemeOption {
  value: ThemeMode;
  labelKey: string;
}

export interface UserLevelOption {
  value: UserLevel;
  labelKey: string;
  descKey: string;
}

export interface LanguageOption {
  value: Language;
  labelKey: string;
}

export interface ModuleOption {
  key: ModuleKey;
  labelKey: string;
}

export interface CountLabel {
  key: keyof SyncCounts;
  labelKey: string;
}

export type { WeekdayKey };
