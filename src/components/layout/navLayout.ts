import type React from 'react';
import type { CustomizationValues } from '@/types/customization';
import type { NAVIGATION_CUSTOMIZATION } from './navigationCustomization';
import { ICONS_ONLY_SIDEBAR_WIDTH, MobileNavPosition, NavPosition } from './types';

type NavigationValues = CustomizationValues<typeof NAVIGATION_CUSTOMIZATION>;

export const isHorizontalNavPosition = (position: NavPosition) =>
  position === NavPosition.Top || position === NavPosition.Bottom;

export const sidebarWidthOf = (navigation: NavigationValues) =>
  navigation.iconsOnly ? ICONS_ONLY_SIDEBAR_WIDTH : navigation.sidebarWidth;

export const navInsetStyleOf = (navigation: NavigationValues): React.CSSProperties => {
  const mobileBottom = navigation.mobilePosition === MobileNavPosition.Bottom ? navigation.mobileBarHeight : 0;
  const desktopBottom = navigation.desktopPosition === NavPosition.Bottom ? navigation.desktopBarHeight : 0;
  const desktopRight = navigation.desktopPosition === NavPosition.Right ? sidebarWidthOf(navigation) : 0;
  return {
    '--nav-mobile-bottom': `${mobileBottom}px`,
    '--nav-desktop-bottom': `${desktopBottom}px`,
    '--nav-desktop-right': `${desktopRight}px`,
  } as React.CSSProperties;
};
