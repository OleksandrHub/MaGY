import { NAV_ITEMS, isModuleAvailable } from '@/components/layout/navItems';
import type { NavItem } from '@/components/layout/navItems';
import { NAVIGATION_CUSTOMIZATION } from '@/components/layout/navigationCustomization';
import { useAuthStore } from '@/store/useAuthStore';
import { useModuleStore } from '@/store/useModulesStore';
import { useAdminAccessStore } from '@/store/useAdminAccessStore';
import { useNavGroupsStore } from '@/store/useNavGroupsStore';
import { FOOTER_NAV_VIEWS } from '@/components/layout/types';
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

export const useNavSections = () => {
  const { items } = useNavItems();
  const groups = useNavGroupsStore((state) => state.groups);
  const byView = new Map(items.map((item) => [item.view as string, item]));
  const grouped = new Set(groups.flatMap((group) => group.views));
  const isFooter = (item: NavItem) => FOOTER_NAV_VIEWS.includes(item.view);

  return {
    ungrouped: items.filter((item) => !grouped.has(item.view) && !isFooter(item)),
    groups: groups.map((group) => ({
      group,
      items: group.views.flatMap((view) => {
        const item = byView.get(view);
        return item && !isFooter(item) ? [item] : [];
      }),
    })),
    footer: items.filter(isFooter),
  };
};
