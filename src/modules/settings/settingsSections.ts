import { BlocksIcon, DatabaseIcon, KeyRoundIcon, ListChecksIcon, PaletteIcon, PanelLeftIcon, UserIcon } from 'lucide-react';
import { SettingsSection } from './types';
import type { SettingsSectionOption } from './types';

export const SETTINGS_SECTIONS: SettingsSectionOption[] = [
  { value: SettingsSection.General, labelKey: 'settings.section.general', icon: UserIcon },
  { value: SettingsSection.Appearance, labelKey: 'settings.section.appearance', icon: PaletteIcon },
  { value: SettingsSection.Navigation, labelKey: 'settings.section.navigation', icon: PanelLeftIcon },
  { value: SettingsSection.Modules, labelKey: 'settings.section.modules', icon: BlocksIcon },
  { value: SettingsSection.Tasks, labelKey: 'settings.section.tasks', icon: ListChecksIcon },
  { value: SettingsSection.Data, labelKey: 'settings.section.data', icon: DatabaseIcon },
  { value: SettingsSection.Account, labelKey: 'settings.section.account', icon: KeyRoundIcon },
];
