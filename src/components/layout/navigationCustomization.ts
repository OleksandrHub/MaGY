import { defineCustomization } from '@/utils/customization';
import { OptionKind } from '@/types/customization';
import type { StoredOptionValues } from '@/types/customization';
import { NAV_ITEMS } from './navItems';
import { MobileNavPosition, NavPosition } from './types';

const ORDERABLE_NAV_ITEMS = NAV_ITEMS.filter((item) => !item.adminOnly).map((item) => ({
  value: item.view,
  labelKey: item.labelKey,
}));

const isHorizontalDesktopNav = (values: StoredOptionValues) =>
  values.desktopPosition === NavPosition.Top || values.desktopPosition === NavPosition.Bottom;

export const NAVIGATION_CUSTOMIZATION = defineCustomization({
  scope: 'navigation',
  titleKey: 'navigation.customize.title',
  options: {
    desktopPosition: {
      kind: OptionKind.Choice,
      labelKey: 'navigation.customize.desktopPosition',
      choices: [
        { value: NavPosition.Left, labelKey: 'navigation.customize.position.left' },
        { value: NavPosition.Right, labelKey: 'navigation.customize.position.right' },
        { value: NavPosition.Top, labelKey: 'navigation.customize.position.top' },
        { value: NavPosition.Bottom, labelKey: 'navigation.customize.position.bottom' },
      ],
      defaultValue: NavPosition.Left,
    },
    sidebarWidth: {
      kind: OptionKind.Number,
      labelKey: 'navigation.customize.sidebarWidth',
      min: 160,
      max: 360,
      step: 8,
      unit: 'px',
      defaultValue: 248,
      isHidden: (values) => isHorizontalDesktopNav(values) || values.iconsOnly === true,
    },
    desktopBarHeight: {
      kind: OptionKind.Number,
      labelKey: 'navigation.customize.desktopBarHeight',
      min: 48,
      max: 96,
      step: 4,
      unit: 'px',
      defaultValue: 64,
      isHidden: (values) => !isHorizontalDesktopNav(values),
    },
    iconsOnly: {
      kind: OptionKind.Toggle,
      labelKey: 'navigation.customize.iconsOnly',
      defaultValue: false,
    },
    showLogo: {
      kind: OptionKind.Toggle,
      labelKey: 'navigation.customize.showLogo',
      defaultValue: true,
    },
    showGreeting: {
      kind: OptionKind.Toggle,
      labelKey: 'navigation.customize.showGreeting',
      defaultValue: true,
      isHidden: (values) => isHorizontalDesktopNav(values) || values.iconsOnly === true,
    },
    mobilePosition: {
      kind: OptionKind.Choice,
      labelKey: 'navigation.customize.mobilePosition',
      choices: [
        { value: MobileNavPosition.Bottom, labelKey: 'navigation.customize.position.bottom' },
        { value: MobileNavPosition.Top, labelKey: 'navigation.customize.position.top' },
      ],
      defaultValue: MobileNavPosition.Bottom,
    },
    mobileBarHeight: {
      kind: OptionKind.Number,
      labelKey: 'navigation.customize.mobileBarHeight',
      min: 48,
      max: 88,
      step: 4,
      unit: 'px',
      defaultValue: 64,
    },
    showBottomNavLabels: {
      kind: OptionKind.Toggle,
      labelKey: 'navigation.customize.showBottomNavLabels',
      defaultValue: true,
    },
    itemOrder: {
      kind: OptionKind.Order,
      labelKey: 'navigation.customize.itemOrder',
      items: ORDERABLE_NAV_ITEMS,
    },
  },
});
