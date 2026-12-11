import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';
import { SETTINGS_SECTIONS } from '../settingsSections';
import type { SettingsSection } from '../types';

interface SettingsNavProps {
  activeSection: SettingsSection | null;
  onSelect: (section: SettingsSection) => void;
}

export const SettingsNav: React.FC<SettingsNavProps> = ({ activeSection, onSelect }) => {
  const t = useT();

  return (
    <nav aria-label={t('settings.title')}>
      <ul className="list-none p-0 m-0 flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
        {SETTINGS_SECTIONS.map(({ value, labelKey, icon: Icon }) => {
          const isActive = value === activeSection;
          return (
            <li key={value} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(value)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors cursor-pointer',
                  isActive
                    ? 'bg-magy-surface-2 text-magy-lime-text font-semibold'
                    : 'text-magy-muted hover:text-magy-text hover:bg-magy-surface-hover/40'
                )}
              >
                <Icon className="size-4 shrink-0" />
                {t(labelKey)}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
