import type React from 'react';
import { useT } from '@/i18n/useI18nStore';
import { useNavItems } from '@/hooks/useNavItems';
import { useCustomization } from '@/hooks/useCustomization';
import { cn } from '@/lib/utils';
import type { AppView } from '../../App';
import { NAVIGATION_CUSTOMIZATION } from './navigationCustomization';
import { MobileNavPosition } from './types';

interface MobileNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({ activeView, onNavigate }) => {
  const t = useT();
  const { items } = useNavItems();
  const { values: navigation } = useCustomization(NAVIGATION_CUSTOMIZATION);
  const isAtTop = navigation.mobilePosition === MobileNavPosition.Top;

  return (
    <nav
      aria-label={t('nav.settings')}
      className={cn(
        'md:hidden shrink-0 z-40 bg-(--nav-bg) border-magy-border flex items-stretch overflow-x-auto',
        isAtTop ? 'border-b pt-[env(safe-area-inset-top)]' : 'border-t pb-[env(safe-area-inset-bottom)]'
      )}
    >
      {items.map((item) => {
        const isActive = activeView === item.view;
        return (
          <button
            key={item.view}
            type="button"
            onClick={() => onNavigate(item.view)}
            aria-label={t(item.labelKey)}
            aria-current={isActive ? 'page' : undefined}
            style={{ height: navigation.mobileBarHeight }}
            className={cn(
              'flex-1 min-w-16 shrink-0 flex flex-col items-center justify-center gap-0.5 px-1 text-xs font-body transition-colors cursor-pointer',
              isActive ? 'text-(--nav-accent)' : 'text-(--nav-text)'
            )}
          >
            {item.icon}
            {navigation.showBottomNavLabels && <span className="truncate max-w-full">{t(item.labelKey)}</span>}
          </button>
        );
      })}
    </nav>
  );
};
