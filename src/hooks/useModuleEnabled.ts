import { useModuleStore } from '@/store/useModulesStore';
import type { ModuleKey } from '@/types/modules';

// #region Hook

export const useModuleEnabled = (moduleKey: ModuleKey): boolean =>
  useModuleStore((state) => state.modules[moduleKey]);

export const useCommunityEnabled = (): boolean => useModuleEnabled('community');

// #endregion
