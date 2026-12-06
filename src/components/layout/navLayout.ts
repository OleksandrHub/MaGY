import type React from 'react';
import { THEME_COLOR } from '@/types/customization';
import type { CustomizationValues } from '@/types/customization';
import type { NAVIGATION_CUSTOMIZATION } from './navigationCustomization';
import { ICONS_ONLY_SIDEBAR_WIDTH, MobileNavPosition, NavPosition } from './types';

type NavigationValues = CustomizationValues<typeof NAVIGATION_CUSTOMIZATION>;

export const isHorizontalNavPosition = (position: NavPosition) =>
  position === NavPosition.Top || position === NavPosition.Bottom;

export const sidebarWidthOf = (navigation: NavigationValues) =>
  navigation.iconsOnly ? ICONS_ONLY_SIDEBAR_WIDTH : navigation.sidebarWidth;

const navColorVariablesOf = (navigation: NavigationValues): Record<string, string> => {
  const variables: Record<string, string> = {};
  if (navigation.backgroundColor !== THEME_COLOR) {
    variables['--nav-bg'] = navigation.backgroundColor;
    variables['--nav-hover-bg'] = 'color-mix(in srgb, var(--nav-text-hover) 12%, transparent)';
  }
  if (navigation.textColor !== THEME_COLOR) {
    variables['--nav-text'] = navigation.textColor;
    variables['--nav-text-hover'] = navigation.textColor;
  }
  if (navigation.accentColor !== THEME_COLOR) {
    variables['--nav-accent'] = navigation.accentColor;
  }
  return variables;
};

export const navStyleOf = (navigation: NavigationValues): React.CSSProperties => {
  const mobileBottom = navigation.mobilePosition === MobileNavPosition.Bottom ? navigation.mobileBarHeight : 0;
  const desktopBottom = navigation.desktopPosition === NavPosition.Bottom ? navigation.desktopBarHeight : 0;
  const desktopRight = navigation.desktopPosition === NavPosition.Right ? sidebarWidthOf(navigation) : 0;
  return {
    '--nav-mobile-bottom': `${mobileBottom}px`,
    '--nav-desktop-bottom': `${desktopBottom}px`,
    '--nav-desktop-right': `${desktopRight}px`,
    ...navColorVariablesOf(navigation),
  } as React.CSSProperties;
};
