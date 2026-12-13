import { defineCustomization } from '@/utils/customization';
import { ACCENT_PALETTE, OptionKind, SURFACE_PALETTE, TEXT_PALETTE, THEME_COLOR } from '@/types/customization';
import type { StoredOptionValues } from '@/types/customization';
import { hasPoorContrast } from '@/utils/color';
import { NAV_ITEMS } from './navItems';
import { MobileNavPosition, NavPosition } from './types';

const ORDERABLE_NAV_ITEMS = NAV_ITEMS.filter((item) => !item.adminOnly).map((item) => ({
  value: item.view,
  labelKey: item.labelKey,
}));

const NavigationGroup = {
  Desktop: 'desktop',
  Mobile: 'mobile',
  Colors: 'colors',
  Items: 'items',
} as const;

const isHorizontalDesktopNav = (values: StoredOptionValues) =>
  values.desktopPosition === NavPosition.Top || values.desktopPosition === NavPosition.Bottom;

export const NAVIGATION_CUSTOMIZATION = defineCustomization({
  scope: 'navigation',
  titleKey: 'navigation.customize.title',
  groups: [
    { id: NavigationGroup.Desktop, titleKey: 'navigation.customize.group.desktop' },
    { id: NavigationGroup.Mobile, titleKey: 'navigation.customize.group.mobile' },
    { id: NavigationGroup.Colors, titleKey: 'navigation.customize.group.colors' },
    { id: NavigationGroup.Items, titleKey: 'navigation.customize.group.items' },
  ],
  warnings: [
    {
      group: NavigationGroup.Colors,
      messageKey: 'navigation.customize.warning.textContrast',
      isActive: (values) => hasPoorContrast(values.textColor, values.backgroundColor),
    },
    {
      group: NavigationGroup.Colors,
      messageKey: 'navigation.customize.warning.accentContrast',
      isActive: (values) => hasPoorContrast(values.accentColor, values.backgroundColor),
    },
  ],
  options: {
    desktopPosition: {
      group: NavigationGroup.Desktop,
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
      group: NavigationGroup.Desktop,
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
      group: NavigationGroup.Desktop,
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
      group: NavigationGroup.Desktop,
      kind: OptionKind.Toggle,
      labelKey: 'navigation.customize.iconsOnly',
      defaultValue: false,
    },
    showLogo: {
      group: NavigationGroup.Desktop,
      kind: OptionKind.Toggle,
      labelKey: 'navigation.customize.showLogo',
      defaultValue: true,
    },
    showGreeting: {
      group: NavigationGroup.Desktop,
      kind: OptionKind.Toggle,
      labelKey: 'navigation.customize.showGreeting',
      defaultValue: true,
      isHidden: (values) => isHorizontalDesktopNav(values) || values.iconsOnly === true,
    },
    mobilePosition: {
      group: NavigationGroup.Mobile,
      kind: OptionKind.Choice,
      labelKey: 'navigation.customize.mobilePosition',
      choices: [
        { value: MobileNavPosition.Bottom, labelKey: 'navigation.customize.position.bottom' },
        { value: MobileNavPosition.Top, labelKey: 'navigation.customize.position.top' },
      ],
      defaultValue: MobileNavPosition.Bottom,
    },
    mobileBarHeight: {
      group: NavigationGroup.Mobile,
      kind: OptionKind.Number,
      labelKey: 'navigation.customize.mobileBarHeight',
      min: 48,
      max: 88,
      step: 4,
      unit: 'px',
      defaultValue: 64,
    },
    mobileMaxItems: {
      group: NavigationGroup.Mobile,
      kind: OptionKind.Number,
      labelKey: 'navigation.customize.mobileMaxItems',
      min: 2,
      max: 6,
      defaultValue: 4,
    },
    showBottomNavLabels: {
      group: NavigationGroup.Mobile,
      kind: OptionKind.Toggle,
      labelKey: 'navigation.customize.showBottomNavLabels',
      defaultValue: true,
    },
    backgroundColor: {
      group: NavigationGroup.Colors,
      kind: OptionKind.Color,
      labelKey: 'navigation.customize.backgroundColor',
      palette: SURFACE_PALETTE,
      defaultValue: THEME_COLOR,
    },
    textColor: {
      group: NavigationGroup.Colors,
      kind: OptionKind.Color,
      labelKey: 'navigation.customize.textColor',
      palette: TEXT_PALETTE,
      defaultValue: THEME_COLOR,
    },
    accentColor: {
      group: NavigationGroup.Colors,
      kind: OptionKind.Color,
      labelKey: 'navigation.customize.accentColor',
      palette: ACCENT_PALETTE,
      defaultValue: THEME_COLOR,
    },
    itemOrder: {
      group: NavigationGroup.Items,
      kind: OptionKind.Order,
      labelKey: 'navigation.customize.itemOrder',
      items: ORDERABLE_NAV_ITEMS,
    },
  },
});
