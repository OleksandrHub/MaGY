import { useEffect } from 'react';
import { useSettingsNavStore } from './store/useSettingsNavStore';
import { ModuleSettingsPage } from './components/ModuleSettingsPage';
import { CUSTOMIZATION_SCHEMAS } from '@/modules/customizationSchemas';
import { MODULES } from './types';
import { SearchIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { matchesSearchFields, normalizeSearchQuery } from '@/utils/search';
import { Input } from '@/components/ui/input';
import { SettingsSection } from './types';
import { SETTINGS_SECTIONS } from './settingsSections';
import type { SettingsCardEntry, SettingsSectionOption } from './types';
import { SETTINGS_CARDS } from './settingsCards';

const MOBILE_HEADER_CLASS =
  'md:hidden sticky z-20 -top-4 -mx-4 -mt-4 mb-6 px-4 pt-4 pb-3 bg-magy-bg border-b border-magy-border';

export const SettingsModule: React.FC = () => {
  const t = useT();
  const activeSection = useSettingsNavStore((state) => state.section);
  const query = useSettingsNavStore((state) => state.query);
  const setQuery = useSettingsNavStore((state) => state.setQuery);
  const moduleKey = useSettingsNavStore((state) => state.moduleKey);
  const closeModule = useSettingsNavStore((state) => state.closeModule);

  useEffect(() => closeModule, [closeModule]);

  const moduleSchema = CUSTOMIZATION_SCHEMAS.find((schema) => schema.moduleKey === moduleKey);
  const moduleOption = MODULES.find((module) => module.key === moduleKey);
  const showsModulePage = !!moduleSchema && !!moduleOption && activeSection === SettingsSection.Modules && !query;

  const isSearching = normalizeSearchQuery(query) !== '';

  const matchesQuery = (card: SettingsCardEntry, section: SettingsSectionOption) =>
    matchesSearchFields([section.labelKey, ...card.searchKeys].map((key) => t(key)), query);

  const visibleCardsOf = (section: SettingsSectionOption) =>
    SETTINGS_CARDS.filter((card) => card.section === section.value && (!isSearching || matchesQuery(card, section)));

  const visibleSections = SETTINGS_SECTIONS.filter((section) =>
    isSearching ? visibleCardsOf(section).length > 0 : section.value === activeSection
  );


  return (
    <div className="font-body">
      <header className={MOBILE_HEADER_CLASS}>
        <h2 className="text-2xl font-heading text-magy-lime-text mb-3">{t('settings.title')}</h2>
        <div className="relative w-full">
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
      </header>

      <div className="flex flex-col gap-8 w-full md:flex-1 md:min-w-0">
        {showsModulePage && <ModuleSettingsPage schema={moduleSchema} title={t(moduleOption.labelKey)} onBack={closeModule} />}
        {!showsModulePage && visibleSections.map((section) => {
          const cards = visibleCardsOf(section);
          return (
            <section key={section.value} className="flex flex-col gap-4">
              {isSearching && (
                <h3 className="text-lg font-heading text-magy-violet-text mb-4">{t(section.labelKey)}</h3>
              )}
              {cards.map(({ id, Component }) => (
                <Component key={id} />
              ))}
            </section>
          );
        })}
        {isSearching && visibleSections.length === 0 && <p className="text-magy-muted">{t('settings.search.empty')}</p>}
      </div>
    </div>
  );
};
