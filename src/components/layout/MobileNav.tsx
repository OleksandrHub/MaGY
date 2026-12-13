import type React from 'react';
import { useState } from 'react';
import { MenuIcon, XIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { useNavSections } from '@/hooks/useNavItems';
import { useCustomization } from '@/hooks/useCustomization';
import { cn } from '@/lib/utils';
import type { AppView } from '../../App';
import { NAVIGATION_CUSTOMIZATION } from './navigationCustomization';
import { MobileNavPosition } from './types';
import type { NavEntry } from './types';
import { SidebarNavItem } from './SidebarNavItem';
import { SidebarNavGroup, SidebarNavList } from './SidebarNavGroup';

interface MobileNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  entries?: NavEntry[];
}

interface MobileNavButtonProps {
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  height: number;
  showLabel: boolean;
  onClick: () => void;
}

const MobileNavButton: React.FC<MobileNavButtonProps> = ({ label, icon, isActive, height, showLabel, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    aria-current={isActive ? 'page' : undefined}
    style={{ height }}
    className={cn(
      'flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 px-1 text-xs font-body transition-colors cursor-pointer',
      isActive ? 'text-(--nav-accent)' : 'text-(--nav-text)'
    )}
  >
    {icon}
    {showLabel && <span className="truncate max-w-full">{label}</span>}
  </button>
);

export const MobileNav: React.FC<MobileNavProps> = ({ activeView, onNavigate, entries }) => {
  const t = useT();
  const { ungrouped, groups, footer } = useNavSections();
  const { values: navigation } = useCustomization(NAVIGATION_CUSTOMIZATION);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isAtTop = navigation.mobilePosition === MobileNavPosition.Top;

  const go = (view: AppView) => {
    setIsMenuOpen(false);
    onNavigate(view);
  };
  const choose = (entry: NavEntry) => {
    setIsMenuOpen(false);
    entry.onClick();
  };
  const appEntries: NavEntry[] = ungrouped.map((item) => ({
    key: item.view,
    label: t(item.labelKey),
    icon: item.icon,
    isActive: item.view === activeView,
    onClick: () => onNavigate(item.view),
  }));
  const allEntries = entries ?? appEntries;
  const barEntries = allEntries.slice(0, navigation.mobileMaxItems);
  const restEntries = allEntries.slice(navigation.mobileMaxItems);
  const isActiveInBar = barEntries.some((entry) => entry.isActive);
  const listProps = { activeView, showLabels: true, isHorizontal: false, onNavigate: go };

  return (
    <>
      {isMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setIsMenuOpen(false)}>
          <div
            onClick={(event) => event.stopPropagation()}
            className={cn(
              'absolute inset-x-0 max-h-[75vh] overflow-y-auto bg-(--nav-bg) border-magy-border px-3 py-3',
              isAtTop ? 'top-0 border-b rounded-b-2xl' : 'bottom-0 border-t rounded-t-2xl'
            )}
            style={isAtTop ? { paddingTop: navigation.mobileBarHeight } : { paddingBottom: navigation.mobileBarHeight }}
          >
            <ul className="list-none p-0 m-0 flex flex-col gap-0.5">
              {restEntries.map((entry) => (
                <li key={entry.key}>
                  <SidebarNavItem
                    label={entry.label}
                    icon={entry.icon}
                    isActive={entry.isActive}
                    showLabel
                    isHorizontal={false}
                    onClick={() => choose(entry)}
                  />
                </li>
              ))}
              {!entries && (
                <>
                  {groups.map(({ group, items }) => (
                    <SidebarNavGroup key={group.id} group={group} items={items} {...listProps} />
                  ))}
                  {footer.length > 0 && <li className="mt-3" />}
                  <SidebarNavList items={footer} {...listProps} />
                </>
              )}
            </ul>
          </div>
        </div>
      )}
      <nav
        aria-label={t('navigation.mobileMenu')}
        className={cn(
          'md:hidden shrink-0 z-50 relative bg-(--nav-bg) border-magy-border flex items-stretch',
          isAtTop ? 'border-b pt-[env(safe-area-inset-top)]' : 'border-t pb-[env(safe-area-inset-bottom)]'
        )}
      >
        {barEntries.map((entry) => (
          <MobileNavButton
            key={entry.key}
            label={entry.label}
            icon={entry.icon}
            isActive={entry.isActive}
            height={navigation.mobileBarHeight}
            showLabel={navigation.showBottomNavLabels}
            onClick={() => choose(entry)}
          />
        ))}
        <MobileNavButton
          label={t('navigation.mobileMenu')}
          icon={isMenuOpen ? <XIcon size={18} /> : <MenuIcon size={18} />}
          isActive={isMenuOpen || !isActiveInBar}
          height={navigation.mobileBarHeight}
          showLabel={navigation.showBottomNavLabels}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        />
      </nav>
    </>
  );
};
