import type { ModuleKey } from '@/types/modules';
import type React from 'react';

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

export const MAIN_FLOATING_CLEARANCE_CLASS = 'pb-24 md:pb-24';

export const GUEST_REMINDER_INTERVAL_MS = 3 * 24 * 60 * 60 * 1000;

export const GUEST_MODULES: ReadonlySet<ModuleKey> = new Set<ModuleKey>(['tasks', 'calendar', 'notes', 'schedule']);

export interface NavGroup {
  id: string;
  title: string;
  titleKey?: string;
  views: string[];
}

export interface NavGroupsState {
  groups: NavGroup[];
  collapsed: string[];
  addGroup: (title: string) => void;
  renameGroup: (groupId: string, title: string) => void;
  removeGroup: (groupId: string) => void;
  moveItem: (view: string, groupId: string | null, beforeView: string | null) => void;
  moveGroup: (groupId: string, beforeGroupId: string) => void;
  toggleCollapsed: (groupId: string) => void;
}

export const NAV_GROUPS_STORAGE_KEY = 'magy-nav-groups-storage';

export const NAV_GROUP_DROP_PREFIX = 'nav-group:';

export const FOOTER_NAV_VIEWS: readonly string[] = ['settings', 'admin'];

export const DEFAULT_NAV_GROUPS: NavGroup[] = [
  {
    id: 'personal',
    title: '',
    titleKey: 'navigation.groups.default.personal',
    views: ['pomodoro', 'notes', 'goals', 'budget', 'sleep'],
  },
  {
    id: 'more',
    title: '',
    titleKey: 'navigation.groups.default.more',
    views: ['analytics', 'reports', 'blog', 'community', 'support'],
  },
];

export const DEFAULT_COLLAPSED_NAV_GROUPS: string[] = ['more'];

export interface NavEntry {
  key: string;
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}
