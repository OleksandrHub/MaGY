import React from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  ListTodo,
  CalendarDays,
  CalendarClock,
  Timer,
  StickyNote,
  Target,
  Wallet,
  BarChart3,
  FileText,
  BookOpen,
  Users,
  ShieldCheck,
  MessageSquareHeart,
  Moon,
  Settings as SettingsIcon,
} from 'lucide-react';
import type { AppView } from '../../App';
import type { ModuleConfig, ModuleKey } from '../../types/modules';

export interface NavItem {
  view: AppView;
  // Module config key; undefined for Settings, which is always available.
  moduleKey?: ModuleKey;
  // Only shown to users with admin rights (admin portal).
  adminOnly?: boolean;
  labelKey: string;
  icon: React.ReactNode;
}

// Modules that need an account — hidden for guests, see docs/dev/guest-mode.md.
export const ACCOUNT_ONLY_MODULES = new Set<ModuleKey>(['blog', 'community', 'support']);

export const isModuleAvailable = (
  moduleKey: ModuleKey,
  modules: ModuleConfig,
  signedIn: boolean
): boolean => modules[moduleKey] && (signedIn || !ACCOUNT_ONLY_MODULES.has(moduleKey));

// Shared navigation list used by the desktop Sidebar and the mobile BottomNav.
export const NAV_ITEMS: NavItem[] = [
  { view: 'dashboard', moduleKey: 'dashboard', labelKey: 'modules.dashboard', icon: <LayoutDashboard size={18} /> },
  { view: 'projects', moduleKey: 'projects', labelKey: 'modules.projects', icon: <FolderKanban size={18} /> },
  { view: 'tasks', moduleKey: 'tasks', labelKey: 'nav.tasks', icon: <ListTodo size={18} /> },
  { view: 'sleep', moduleKey: 'sleep', labelKey: 'modules.sleep', icon: <Moon size={18} /> },
  { view: 'calendar', moduleKey: 'calendar', labelKey: 'modules.calendar', icon: <CalendarDays size={18} /> },
  { view: 'schedule', moduleKey: 'schedule', labelKey: 'modules.schedule', icon: <CalendarClock size={18} /> },
  { view: 'pomodoro', moduleKey: 'pomodoro', labelKey: 'modules.pomodoro', icon: <Timer size={18} /> },
  { view: 'notes', moduleKey: 'notes', labelKey: 'modules.notes', icon: <StickyNote size={18} /> },
  { view: 'goals', moduleKey: 'goals', labelKey: 'modules.goals', icon: <Target size={18} /> },
  { view: 'budget', moduleKey: 'budget', labelKey: 'modules.budget', icon: <Wallet size={18} /> },
  { view: 'analytics', moduleKey: 'analytics', labelKey: 'modules.analytics', icon: <BarChart3 size={18} /> },
  { view: 'reports', moduleKey: 'reports', labelKey: 'modules.reports', icon: <FileText size={18} /> },
  { view: 'blog', moduleKey: 'blog', labelKey: 'modules.blog', icon: <BookOpen size={18} /> },
  { view: 'community', moduleKey: 'community', labelKey: 'modules.community', icon: <Users size={18} /> },
  { view: 'support', moduleKey: 'support', labelKey: 'modules.support', icon: <MessageSquareHeart size={18} /> },
  { view: 'settings', labelKey: 'nav.settings', icon: <SettingsIcon size={18} /> },
  { view: 'admin', adminOnly: true, labelKey: 'nav.admin', icon: <ShieldCheck size={18} /> },
];
