import type { ModuleKey } from '@/types/modules';
import { readUiState, writeUiState } from './uiState';

const SETTINGS_SECTION_KEY = 'settings.section';
const SETTINGS_MODULES_SECTION = 'modules';
const FOCUS_MODULE_KEY = 'settings.focusModule';

export const openModuleSettings = (moduleKey: ModuleKey, navigate: (view: string) => void): void => {
  writeUiState(SETTINGS_SECTION_KEY, SETTINGS_MODULES_SECTION);
  writeUiState(FOCUS_MODULE_KEY, moduleKey);
  navigate('settings');
};

export const takeFocusedModule = (): string | null => {
  const moduleKey = readUiState<string | null>(FOCUS_MODULE_KEY, null);
  writeUiState(FOCUS_MODULE_KEY, null);
  return moduleKey;
};
