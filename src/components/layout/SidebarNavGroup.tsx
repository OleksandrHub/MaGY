import type React from 'react';
import { ChevronDownIcon, ChevronRightIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';
import { useNavGroupsStore } from '@/store/useNavGroupsStore';
import type { AppView } from '../../App';
import type { NavItem } from './navItems';
import type { NavGroup } from './types';
import { SidebarNavItem } from './SidebarNavItem';

interface SidebarNavListProps {
  items: NavItem[];
  activeView: AppView;
  showLabels: boolean;
  isHorizontal: boolean;
  onNavigate: (view: AppView) => void;
}

export const SidebarNavList: React.FC<SidebarNavListProps> = ({ items, activeView, showLabels, isHorizontal, onNavigate }) => {
  const t = useT();

  return (
    <>
      {items.map((item) => (
        <li key={item.view}>
          <SidebarNavItem
            label={t(item.labelKey)}
            icon={item.icon}
            isActive={item.view === activeView}
            showLabel={showLabels}
            isHorizontal={isHorizontal}
            onClick={() => onNavigate(item.view)}
          />
        </li>
      ))}
    </>
  );
};

interface SidebarNavGroupProps extends SidebarNavListProps {
  group: NavGroup;
}

export const SidebarNavGroup: React.FC<SidebarNavGroupProps> = ({ group, items, ...listProps }) => {
  const t = useT();
  const isCollapsed = useNavGroupsStore((state) => state.collapsed.includes(group.id));
  const toggleCollapsed = useNavGroupsStore((state) => state.toggleCollapsed);
  if (items.length === 0) return null;
  if (listProps.isHorizontal) return <SidebarNavList items={items} {...listProps} />;

  const title = group.title || (group.titleKey ? t(group.titleKey) : '');
  const visibleItems = isCollapsed ? items.filter((item) => item.view === listProps.activeView) : items;
  const Chevron = isCollapsed ? ChevronRightIcon : ChevronDownIcon;

  return (
    <>
      <li className="mt-3">
        {listProps.showLabels ? (
          <button
            type="button"
            onClick={() => toggleCollapsed(group.id)}
            aria-expanded={!isCollapsed}
            className="flex w-full items-center gap-1 rounded-md border-none bg-transparent px-3 py-1 text-left text-xs font-body uppercase tracking-wide text-(--nav-text) opacity-60 hover:opacity-100 cursor-pointer"
          >
            <Chevron className="size-3.5 shrink-0" />
            <span className="truncate">{title}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => toggleCollapsed(group.id)}
            aria-expanded={!isCollapsed}
            aria-label={title}
            title={title}
            className={cn('flex w-full justify-center border-none bg-transparent py-1 text-(--nav-text) opacity-60 hover:opacity-100 cursor-pointer')}
          >
            <Chevron className="size-3.5" />
          </button>
        )}
      </li>
      <SidebarNavList items={visibleItems} {...listProps} />
    </>
  );
};
