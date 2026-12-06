import React from 'react';
import { useT } from '@/i18n/useI18nStore';
import { useNavItems } from '@/hooks/useNavItems';
import type { AppView } from '../../App';
import { cn } from '@/lib/utils';

interface BottomNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeView, onNavigate }) => {
  const { items, showBottomNavLabels } = useNavItems();
  const t = useT();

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
            aria-label={t(item.labelKey)}
            className={cn(
              'flex-1 min-w-16 shrink-0 flex flex-col items-center justify-center gap-0.5 py-2.5 px-1 text-xs font-body transition-colors cursor-pointer',
              isActive ? 'text-magy-lime-text' : 'text-magy-muted'
            )}
          >
            {item.icon}
            {showBottomNavLabels && <span className="truncate max-w-full">{t(item.labelKey)}</span>}
          </button>
        );
      })}
    </nav>
  );
};
