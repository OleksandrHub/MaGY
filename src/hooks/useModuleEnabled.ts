import { isModuleAvailable } from '@/components/layout/navItems';
import { useAuthStore } from '@/store/useAuthStore';
import { useModuleStore } from '@/store/useModulesStore';
import type { ModuleKey } from '@/types/modules';

// #region Hook

export const useModuleAvailable = (moduleKey: ModuleKey): boolean => {
  const signedIn = useAuthStore((state) => !!state.user);
  return useModuleStore((state) => isModuleAvailable(moduleKey, state.modules, signedIn));
};

export const useModuleEnabled = (moduleKey: ModuleKey): boolean =>
  useModuleStore((state) => state.modules[moduleKey]);

export const useCommunityEnabled = (): boolean => useModuleEnabled('community');

// #endregion
