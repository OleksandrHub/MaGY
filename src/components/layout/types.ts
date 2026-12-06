export type NavPosition = (typeof NavPosition)[keyof typeof NavPosition];

export const NavPosition = {
  Left: 'left',
  Right: 'right',
  Top: 'top',
  Bottom: 'bottom',
} as const;

export type MobileNavPosition = (typeof MobileNavPosition)[keyof typeof MobileNavPosition];

export const MobileNavPosition = {
  Bottom: 'bottom',
  Top: 'top',
} as const;

export const ICONS_ONLY_SIDEBAR_WIDTH = 72;

export const DESKTOP_LAYOUT_DIRECTION_CLASS: Record<NavPosition, string> = {
  [NavPosition.Left]: 'md:flex-row',
  [NavPosition.Right]: 'md:flex-row-reverse',
  [NavPosition.Top]: 'md:flex-col',
  [NavPosition.Bottom]: 'md:flex-col-reverse',
};

export const SIDEBAR_BORDER_CLASS: Record<NavPosition, string> = {
  [NavPosition.Left]: 'border-r',
  [NavPosition.Right]: 'border-l',
  [NavPosition.Top]: 'border-b',
  [NavPosition.Bottom]: 'border-t',
};

export const FLOATING_CHAT_PANEL_POSITION =
  'right-4 bottom-[calc(var(--nav-mobile-bottom)+6rem)] md:right-[calc(var(--nav-desktop-right)+1.5rem)] md:bottom-[calc(var(--nav-desktop-bottom)+6rem)]';

export const FLOATING_CHAT_BUTTON_POSITION =
  'right-4 bottom-[calc(var(--nav-mobile-bottom)+2rem)] md:right-[calc(var(--nav-desktop-right)+1.5rem)] md:bottom-[calc(var(--nav-desktop-bottom)+1.5rem)]';

export const FLOATING_SYNC_BUTTON_POSITION =
  'right-20 bottom-[calc(var(--nav-mobile-bottom)+2.25rem)] md:right-[calc(var(--nav-desktop-right)+6rem)] md:bottom-[calc(var(--nav-desktop-bottom)+1.75rem)]';
