import type React from 'react';
import { SearchIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { NavEntry } from '@/components/layout/types';
import { SidebarNavItem } from '@/components/layout/SidebarNavItem';
import { useSettingsNavStore } from './store/useSettingsNavStore';
import { useSettingsNavEntries } from './useSettingsNavEntries';


interface SettingsSidebarPanelProps {
  onExit: () => void;
  showLabels: boolean;
  isHorizontal: boolean;
}

export const SettingsSidebarPanel: React.FC<SettingsSidebarPanelProps> = ({ onExit, showLabels, isHorizontal }) => {
  const t = useT();
  const query = useSettingsNavStore((state) => state.query);
  const setQuery = useSettingsNavStore((state) => state.setQuery);
  const [exit, ...sections] = useSettingsNavEntries(onExit);
  const showSearch = showLabels && !isHorizontal;

  const renderEntry = (entry: NavEntry) => (
    <li key={entry.key}>
      <SidebarNavItem
        label={entry.label}
        icon={entry.icon}
        isActive={entry.isActive}
        showLabel={showLabels}
        isHorizontal={isHorizontal}
        onClick={entry.onClick}
      />
    </li>
  );

  return (
    <nav className={cn(isHorizontal && 'flex-1 min-w-0 flex items-center gap-4')}>
      {showSearch && (
        <div className="mb-4 px-1">
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-magy-muted pointer-events-none" />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('settings.search.placeholder')}
              aria-label={t('settings.search.placeholder')}
              className="pl-9 bg-magy-surface border-magy-border text-magy-text"
            />
          </div>
        </div>
      )}
      <ul className={cn('list-none p-0 m-0 flex gap-0.5', isHorizontal ? 'flex-row items-center' : 'flex-col')}>
        {sections.map(renderEntry)}
        {!isHorizontal && <li className="mt-3" />}
        {renderEntry(exit)}
      </ul>
    </nav>
  );
};
