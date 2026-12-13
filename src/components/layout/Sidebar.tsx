import type React from 'react';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { useNavSections } from '@/hooks/useNavItems';
import { useCustomization } from '@/hooks/useCustomization';
import { cn } from '@/lib/utils';
import type { AppView } from '../../App';
import { NAVIGATION_CUSTOMIZATION } from './navigationCustomization';
import { isHorizontalNavPosition, sidebarWidthOf } from './navLayout';
import { SIDEBAR_BORDER_CLASS } from './types';
import { SidebarNavGroup, SidebarNavList } from './SidebarNavGroup';

interface SidebarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  renderPanel?: (layout: { showLabels: boolean; isHorizontal: boolean }) => React.ReactNode;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeView, onNavigate, renderPanel }) => {
  const t = useT();
  const userName = useSettingsStore((state) => state.userName);
  const { ungrouped, groups, footer } = useNavSections();
  const { values: navigation } = useCustomization(NAVIGATION_CUSTOMIZATION);

  const isHorizontal = isHorizontalNavPosition(navigation.desktopPosition);
  const showLabels = !navigation.iconsOnly;
  const showGreeting = navigation.showGreeting && showLabels && !isHorizontal && !renderPanel;
  const showHeader = navigation.showLogo || showGreeting;
  const listProps = { activeView, showLabels, isHorizontal, onNavigate };
  const sizeStyle: React.CSSProperties = isHorizontal
    ? { height: navigation.desktopBarHeight }
    : { width: sidebarWidthOf(navigation) };

  return (
    <aside
      style={sizeStyle}
      className={cn(
        'box-border bg-(--nav-bg) border-magy-border',
        SIDEBAR_BORDER_CLASS[navigation.desktopPosition],
        isHorizontal ? 'w-full flex items-center gap-6 px-4 overflow-x-auto' : 'h-full px-3 py-6 overflow-y-auto'
      )}
    >
      {showHeader && (
        <div className={cn('shrink-0', !isHorizontal && 'mb-6', showLabels && !isHorizontal && 'px-3')}>
          {navigation.showLogo && (
            <h2 className={cn('m-0 text-[26px] tracking-[-0.02em] text-(--nav-accent)', !showLabels && 'text-center')}>
              {showLabels ? 'MaGY' : 'M'}
            </h2>
          )}
          {showGreeting && (
            <p className={cn('m-0 text-sm text-(--nav-text) font-body', navigation.showLogo && 'mt-1')}>
              {t('nav.greeting', { name: userName })}
            </p>
          )}
        </div>
      )}
      {renderPanel ? renderPanel({ showLabels, isHorizontal }) : (
      <nav className={cn(isHorizontal && 'flex-1 min-w-0')}>
        <ul className={cn('list-none p-0 m-0 flex gap-0.5', isHorizontal ? 'flex-row items-center' : 'flex-col')}>
          <SidebarNavList items={ungrouped} {...listProps} />
          {groups.map(({ group, items }) => (
            <SidebarNavGroup key={group.id} group={group} items={items} {...listProps} />
          ))}
          {footer.length > 0 && !isHorizontal && <li className="mt-3" />}
          <SidebarNavList items={footer} {...listProps} />
        </ul>
      </nav>
      )}
    </aside>
  );
};
