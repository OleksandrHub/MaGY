import { useEffect, useState } from 'react';
import { useModuleSettingsView } from './store/useModuleSettingsView';
import { ModuleSettingsPage } from './components/ModuleSettingsPage';
import { CUSTOMIZATION_SCHEMAS } from '@/modules/customizationSchemas';
import { MODULES } from './types';
import { takeFocusedModule } from '@/utils/settingsLink';
import { ArrowLeftIcon, SearchIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { matchesSearchFields, normalizeSearchQuery } from '@/utils/search';
import { Input } from '@/components/ui/input';
import { SettingsSection } from './types';
import { SETTINGS_SECTIONS } from './settingsSections';
import type { SettingsCardEntry, SettingsSectionOption } from './types';
import { isSettingsSection } from './utils';
import { SETTINGS_CARDS } from './settingsCards';
import { SettingsNav } from './components/SettingsNav';

const STICKY_HEADER_CLASS =
  'sticky z-20 -top-4 -mx-4 -mt-4 mb-6 px-4 pt-4 pb-3 bg-magy-bg border-b border-magy-border md:top-0 md:m-0 md:p-0 md:border-0 md:w-60 md:shrink-0 md:flex md:flex-col md:gap-4 md:max-h-[calc(100dvh-4rem)] md:overflow-y-auto';

interface SettingsModuleProps {
  onExit: () => void;
}

export const SettingsModule: React.FC<SettingsModuleProps> = ({ onExit }) => {
  const t = useT();
  const [activeSection, setActiveSection] = usePersistedState<SettingsSection>(
    'settings.section',
    SettingsSection.General,
    isSettingsSection
  );
  const [query, setQuery] = useState('');
  const moduleKey = useModuleSettingsView((state) => state.moduleKey);
  const openModule = useModuleSettingsView((state) => state.open);
  const closeModule = useModuleSettingsView((state) => state.close);

  useEffect(() => {
    const focused = takeFocusedModule();
    if (focused) openModule(focused);
    return closeModule;
  }, [openModule, closeModule]);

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

  const selectSection = (section: SettingsSection) => {
    setActiveSection(section);
    setQuery('');
    closeModule();
  };

  return (
    <div className="font-body md:flex md:gap-8 md:items-start">
      <header className={STICKY_HEADER_CLASS}>
        <Button
          variant="ghost"
          size="sm"
          onClick={onExit}
          className="mb-2 -ml-2 self-start text-magy-muted hover:text-magy-lime-text md:mb-0"
        >
          <ArrowLeftIcon className="size-4" />
          {t('settings.exit')}
        </Button>
        <div className="flex items-center justify-between gap-4 flex-wrap mb-3 md:flex-col md:items-stretch md:mb-0">
          <h2 className="text-2xl font-heading text-magy-lime-text">{t('settings.title')}</h2>
          <div className="relative w-full sm:w-72 md:w-full">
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
