import { useT } from '@/i18n/useI18nStore';
import { Masonry } from '@/components/Masonry';
import { ProfileCard } from './components/ProfileCard';
import { LanguageCard } from './components/LanguageCard';
import { AppearanceCard } from './components/AppearanceCard';
import { HabitsCard } from './components/HabitsCard';
import { TasksCard } from './components/TasksCard';
import { BudgetCard } from './components/BudgetCard';
import { HistoryCard } from './components/HistoryCard';
import { ModulesCard } from './components/ModulesCard';
import { SyncCard } from './components/SyncCard';
import { AccountCard } from './components/AccountCard';
import { DataCard } from './components/DataCard';

// #region Component

export const SettingsModule: React.FC = () => {
  const t = useT();

  return (
    <div className="font-body">
      <h2 className="text-2xl font-heading text-magy-lime-text mb-6">{t('settings.title')}</h2>

      <Masonry>
        <ProfileCard />
        <LanguageCard />
        <AppearanceCard />
        <HabitsCard />
        <TasksCard />
        <BudgetCard />
        <HistoryCard />
        <ModulesCard />
        <SyncCard />
        <AccountCard />
        <DataCard />
      </Masonry>
    </div>
  );
};

// #endregion
