import type { ModuleKey } from '@/types/modules';
import { useSettingsNavStore } from '@/modules/settings/store/useSettingsNavStore';

export const openModuleSettings = (moduleKey: ModuleKey, navigate: (view: string) => void): void => {
  useSettingsNavStore.getState().openModule(moduleKey);
  navigate('settings');
};
