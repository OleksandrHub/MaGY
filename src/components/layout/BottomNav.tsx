import React from 'react';
import { NAV_ITEMS, isModuleAvailable } from './navItems';
import { useAuthStore } from '../../store/useAuthStore';
import { useModuleStore } from '../../store/useModulesStore';
import { useAdminAccessStore } from '../../store/useAdminAccessStore';
import { useT } from '@/i18n/useI18nStore';
import type { AppView } from '../../App';
import { cn } from '@/lib/utils';

interface BottomNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

// Telegram-style bottom navigation, visible on screens below `md`.
// Shows every enabled module; scrolls horizontally when too many are on.
// `main` gets bottom padding so content is not hidden behind this bar.
export const BottomNav: React.FC<BottomNavProps> = ({ activeView, onNavigate }) => {
  const modules = useModuleStore((state) => state.modules);
  const canViewAdmin = useAdminAccessStore((state) => state.canView);
  const signedIn = useAuthStore((state) => !!state.user);
  const t = useT();

  const items = NAV_ITEMS.filter(
    (item) =>
      (!item.moduleKey || isModuleAvailable(item.moduleKey, modules, signedIn)) &&
      (!item.adminOnly || canViewAdmin)
  );

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-magy-surface border-t border-magy-border flex items-stretch overflow-x-auto pb-[env(safe-area-inset-bottom)]"
      aria-label={t('nav.settings')}
    >
      {items.map((item) => {
        const isActive = activeView === item.view;
        return (
          <button
            key={item.view}
            type="button"
            onClick={() => onNavigate(item.view)}
            className={cn(
              'flex-1 min-w-16 shrink-0 flex flex-col items-center gap-0.5 py-2.5 px-1 text-xs font-body transition-colors cursor-pointer',
              isActive ? 'text-magy-lime-text' : 'text-magy-muted'
            )}
          >
            {item.icon}
            <span className="truncate max-w-full">{t(item.labelKey)}</span>
          </button>
        );
      })}
    </nav>
  );
};
