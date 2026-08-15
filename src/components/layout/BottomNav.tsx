import React from 'react';
import { ListTodo, Settings as SettingsIcon } from 'lucide-react';
import { useModuleStore } from '../../store/useModulesStore';
import { useT } from '@/i18n/useI18nStore';
import type { AppView } from '../../App';
import { cn } from '@/lib/utils';

interface BottomNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

const NAV_ITEMS: { view: AppView; icon: React.ReactNode; labelKey: string }[] = [
  { view: 'tasks', icon: <ListTodo className="size-6" />, labelKey: 'nav.tasks' },
  { view: 'settings', icon: <SettingsIcon className="size-6" />, labelKey: 'nav.settings' },
];

/**
 * Telegram-style bottom navigation, visible on screens below `md`.
 * `main` gets bottom padding so content is not hidden behind this bar.
 */
export const BottomNav: React.FC<BottomNavProps> = ({ activeView, onNavigate }) => {
  const modules = useModuleStore((state) => state.modules);
  const t = useT();

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-magy-surface border-t border-magy-border flex items-stretch pb-[env(safe-area-inset-bottom)]"
      aria-label={t('nav.settings')}
    >
      {NAV_ITEMS.filter((item) => item.view === 'settings' || modules.tasks).map((item) => {
        const isActive = activeView === item.view;
        return (
          <button
            key={item.view}
            type="button"
            onClick={() => onNavigate(item.view)}
            className={cn(
              'flex-1 flex flex-col items-center gap-0.5 py-2.5 text-xs font-body transition-colors cursor-pointer',
              isActive ? 'text-magy-lime-text' : 'text-magy-muted'
            )}
          >
            {item.icon}
            <span>{t(item.labelKey)}</span>
          </button>
        );
      })}
    </nav>
  );
};
