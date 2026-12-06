import { useT } from '@/i18n/useI18nStore';
import { Masonry } from '@/components/Masonry';
import { ProfileCard } from './components/ProfileCard';
import { LanguageCard } from './components/LanguageCard';
import { AppearanceCard } from './components/AppearanceCard';
import { HabitsCard } from './components/HabitsCard';
import { TasksCard } from './components/TasksCard';
import { HistoryCard } from './components/HistoryCard';
import { ModulesCard } from './components/ModulesCard';
import { SyncCard } from './components/SyncCard';
import { AccountCard } from './components/AccountCard';
import { DataCard } from './components/DataCard';
import { ModuleCustomizationCard } from './components/ModuleCustomizationCard';
import { CUSTOMIZATION_SCHEMAS } from '@/modules/customizationSchemas';
import { useModuleStore } from '@/store/useModulesStore';

// #region Component

export const SettingsModule: React.FC = () => {
  const t = useT();
  const modules = useModuleStore((state) => state.modules);
  const enabledSchemas = CUSTOMIZATION_SCHEMAS.filter((schema) => !schema.moduleKey || modules[schema.moduleKey]);

  return (
    <div className="font-body">
      <h2 className="text-2xl font-heading text-magy-lime-text mb-6">{t('settings.title')}</h2>

      <Masonry>
        <ProfileCard />
        <LanguageCard />
        <AppearanceCard />
        <HabitsCard />
        <TasksCard />
        <HistoryCard />
        <ModulesCard />
        {enabledSchemas.map((schema) => (
          <ModuleCustomizationCard key={schema.scope} schema={schema} />
        ))}
        <SyncCard />
        <AccountCard />
        <DataCard />
      </Masonry>
    </div>
  );
};

// #endregion
