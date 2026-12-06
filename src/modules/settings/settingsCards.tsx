import { NAVIGATION_CUSTOMIZATION } from '@/components/layout/navigationCustomization';
import { CUSTOMIZATION_SCHEMAS } from '@/modules/customizationSchemas';
import { searchKeysOf } from '@/utils/customization';
import { ACCENTS, LANGUAGES, MODULES, SettingsSection, THEMES } from './types';
import type { SettingsCardEntry } from './types';
import { ProfileCard } from './components/ProfileCard';
import { LanguageCard } from './components/LanguageCard';
import { AppearanceCard } from './components/AppearanceCard';
import { CustomizationCard } from './components/CustomizationCard';
import { ModulesCard } from './components/ModulesCard';
import { TasksCard } from './components/TasksCard';
import { HabitsCard } from './components/HabitsCard';
import { HistoryCard } from './components/HistoryCard';
import { SyncCard } from './components/SyncCard';
import { DataCard } from './components/DataCard';
import { AccountCard } from './components/AccountCard';

const MODULE_SCHEMA_SEARCH_KEYS = CUSTOMIZATION_SCHEMAS.filter((schema) => schema.moduleKey).flatMap((schema) =>
  searchKeysOf(schema)
);

const NAVIGATION_CARDS: SettingsCardEntry[] = (NAVIGATION_CUSTOMIZATION.groups ?? []).map((group) => ({
  id: `navigation-${group.id}`,
  section: SettingsSection.Navigation,
  searchKeys: searchKeysOf(NAVIGATION_CUSTOMIZATION, group.id),
  Component: () => <CustomizationCard schema={NAVIGATION_CUSTOMIZATION} groupId={group.id} />,
}));

export const SETTINGS_CARDS: SettingsCardEntry[] = [
  {
    id: 'profile',
    section: SettingsSection.General,
    searchKeys: ['settings.profile.title', 'settings.profile.nameLabel'],
    Component: ProfileCard,
  },
  {
    id: 'language',
    section: SettingsSection.General,
    searchKeys: ['settings.language.title', ...LANGUAGES.map((language) => language.labelKey)],
    Component: LanguageCard,
  },
  {
    id: 'appearance',
    section: SettingsSection.Appearance,
    searchKeys: [
      'settings.appearance.title',
      'settings.appearance.themeLabel',
      'settings.appearance.accentLabel',
      ...THEMES.map((theme) => theme.labelKey),
      ...ACCENTS.map((accent) => accent.labelKey),
    ],
    Component: AppearanceCard,
  },
  ...NAVIGATION_CARDS,
  {
    id: 'modules',
    section: SettingsSection.Modules,
    searchKeys: [
      'settings.modules.title',
      'settings.modules.description',
      ...MODULES.map((module) => module.labelKey),
      ...MODULE_SCHEMA_SEARCH_KEYS,
    ],
    Component: ModulesCard,
  },
  {
    id: 'tasks',
    section: SettingsSection.Tasks,
    searchKeys: [
      'settings.tasks.title',
      'settings.tasks.autoArchive',
      'settings.tasks.levelLabel',
      'settings.tasks.thresholdLabel',
    ],
    Component: TasksCard,
  },
  {
    id: 'habits',
    section: SettingsSection.Tasks,
    searchKeys: ['settings.habits.title', 'settings.habits.description', 'settings.habits.compactLabel'],
    Component: HabitsCard,
  },
  {
    id: 'history',
    section: SettingsSection.Tasks,
    searchKeys: [
      'settings.history.title',
      'settings.history.description',
      'settings.history.keepHistory',
      'settings.history.clear',
    ],
    Component: HistoryCard,
  },
  {
    id: 'sync',
    section: SettingsSection.Data,
    searchKeys: [
      'settings.sync.title',
      'settings.sync.description',
      'settings.sync.deviceLabel',
      'settings.sync.push',
      'settings.sync.restore',
    ],
    Component: SyncCard,
  },
  {
    id: 'backup',
    section: SettingsSection.Data,
    searchKeys: [
      'settings.backup.title',
      'settings.backup.description',
      'settings.backup.export',
      'settings.backup.exportCsv',
      'settings.backup.import',
      'settings.backup.reset',
    ],
    Component: DataCard,
  },
  {
    id: 'account',
    section: SettingsSection.Account,
    searchKeys: [
      'settings.account.title',
      'settings.account.changePassword',
      'settings.account.deleteAccount',
      'settings.session.accounts',
      'settings.session.signOut',
    ],
    Component: AccountCard,
  },
];
