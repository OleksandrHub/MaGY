import { SettingsSection } from './types';

const SETTINGS_SECTION_VALUES: readonly unknown[] = Object.values(SettingsSection);

export const isSettingsSection = (value: unknown): value is SettingsSection => SETTINGS_SECTION_VALUES.includes(value);
