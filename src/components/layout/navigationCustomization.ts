import { defineCustomization } from '@/utils/customization';
import { OptionKind } from '@/types/customization';
import { NAV_ITEMS } from './navItems';

const ORDERABLE_NAV_ITEMS = NAV_ITEMS.filter((item) => !item.adminOnly).map((item) => ({
  value: item.view,
  labelKey: item.labelKey,
}));

export const NAVIGATION_CUSTOMIZATION = defineCustomization({
  scope: 'navigation',
  titleKey: 'navigation.customize.title',
  options: {
    itemOrder: {
      kind: OptionKind.Order,
      labelKey: 'navigation.customize.itemOrder',
      items: ORDERABLE_NAV_ITEMS,
    },
    showBottomNavLabels: {
      kind: OptionKind.Toggle,
      labelKey: 'navigation.customize.showBottomNavLabels',
      defaultValue: true,
    },
  },
});
