import { useState } from 'react';
import { SearchIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { matchesSearchFields, normalizeSearchQuery } from '@/utils/search';
import { Masonry } from '@/components/Masonry';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { SettingsSection } from './types';
import { SETTINGS_SECTIONS } from './settingsSections';
import type { SettingsCardEntry, SettingsSectionOption } from './types';
import { isSettingsSection } from './utils';
import { SETTINGS_CARDS } from './settingsCards';
import { SettingsNav } from './components/SettingsNav';

const SINGLE_CARD_MAX_WIDTH = 'max-w-2xl';

const STICKY_HEADER_CLASS =
  'sticky z-20 -top-4 md:-top-8 -mx-4 md:-mx-8 -mt-4 md:-mt-8 mb-6 px-4 md:px-8 pt-4 md:pt-8 pb-3 bg-magy-bg border-b border-magy-border';

export const SettingsModule: React.FC = () => {
  const t = useT();
  const [activeSection, setActiveSection] = usePersistedState<SettingsSection>(
    'settings.section',
    SettingsSection.General,
    isSettingsSection
  );
  const [query, setQuery] = useState('');

  const isSearching = normalizeSearchQuery(query) !== '';

  const matchesQuery = (card: SettingsCardEntry, section: SettingsSectionOption) =>
    matchesSearchFields([section.labelKey, ...card.searchKeys].map((key) => t(key)), query);

  const visibleCardsOf = (section: SettingsSectionOption) =>
    SETTINGS_CARDS.filter((card) => card.section === section.value && (!isSearching || matchesQuery(card, section)));

  const visibleSections = SETTINGS_SECTIONS.filter((section) =>
    isSearching ? visibleCardsOf(section).length > 0 : section.value === activeSection
  );

  const selectSection = (section: SettingsSection) => {
    setActiveSection(section);
    setQuery('');
  };

  return (
    <div className="font-body">
      <header className={STICKY_HEADER_CLASS}>
        <div className="flex items-center justify-between gap-4 flex-wrap mb-3">
          <h2 className="text-2xl font-heading text-magy-lime-text">{t('settings.title')}</h2>
          <div className="relative w-full sm:w-72">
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
        <SettingsNav activeSection={isSearching ? null : activeSection} onSelect={selectSection} />
      </header>

      <div className="flex flex-col gap-8">
        {visibleSections.map((section) => {
          const cards = visibleCardsOf(section);
          return (
            <section key={section.value}>
              {isSearching && (
                <h3 className="text-lg font-heading text-magy-violet-text mb-4">{t(section.labelKey)}</h3>
              )}
              <Masonry maxColumns={2} className={cn(cards.length === 1 && SINGLE_CARD_MAX_WIDTH)}>
                {cards.map(({ id, Component }) => (
                  <Component key={id} />
                ))}
              </Masonry>
            </section>
          );
        })}
        {isSearching && visibleSections.length === 0 && <p className="text-magy-muted">{t('settings.search.empty')}</p>}
      </div>
    </div>
  );
};
