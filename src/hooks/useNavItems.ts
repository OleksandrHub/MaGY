import { NAV_ITEMS, isModuleAvailable } from '@/components/layout/navItems';
import type { NavItem } from '@/components/layout/navItems';
import { NAVIGATION_CUSTOMIZATION } from '@/components/layout/navigationCustomization';
import { useAuthStore } from '@/store/useAuthStore';
import { useModuleStore } from '@/store/useModulesStore';
import { useAdminAccessStore } from '@/store/useAdminAccessStore';
import { useCustomization } from './useCustomization';

export const useNavItems = () => {
  const modules = useModuleStore((state) => state.modules);
  const canViewAdmin = useAdminAccessStore((state) => state.canView);
  const signedIn = useAuthStore((state) => !!state.user);
  const { values } = useCustomization(NAVIGATION_CUSTOMIZATION);

  const isVisible = (item: NavItem) =>
    (!item.moduleKey || isModuleAvailable(item.moduleKey, modules, signedIn)) && (!item.adminOnly || canViewAdmin);

  const positionOf = (item: NavItem) => {
    const position = values.itemOrder.indexOf(item.view);
    return position === -1 ? Number.MAX_SAFE_INTEGER : position;
  };

  const items = NAV_ITEMS.filter(isVisible).sort((a, b) => positionOf(a) - positionOf(b));

  return { items, showBottomNavLabels: values.showBottomNavLabels };
};
