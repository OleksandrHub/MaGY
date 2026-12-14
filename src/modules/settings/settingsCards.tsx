import { NAVIGATION_CUSTOMIZATION } from '@/components/layout/navigationCustomization';
import { CUSTOMIZATION_SCHEMAS } from '@/modules/customizationSchemas';
import { searchKeysOf } from '@/utils/customization';
import type { CustomizationSchema } from '@/types/customization';
import { LANGUAGES, MODULES, SettingsSection, THEMES } from './types';
import { APPEARANCE_CUSTOMIZATION } from './appearanceCustomization';
import type { SettingsCardEntry } from './types';
import { ProfileCard } from './components/ProfileCard';
import { LanguageCard } from './components/LanguageCard';
import { AppearanceCard } from './components/AppearanceCard';
import { CustomizationCard } from './components/CustomizationCard';
import { ModulesCard } from './components/ModulesCard';
import { NavGroupsCard } from './components/NavGroupsCard';
import { TasksCard } from './components/TasksCard';
import { HabitsCard } from './components/HabitsCard';
import { HistoryCard } from './components/HistoryCard';
import { SyncCard } from './components/SyncCard';
import { DataCard } from './components/DataCard';
import { DataResetCard } from './components/DataResetCard';
import { AccountCard } from './components/AccountCard';

const MODULE_SCHEMA_SEARCH_KEYS = CUSTOMIZATION_SCHEMAS.filter((schema) => schema.moduleKey).flatMap((schema) =>
  searchKeysOf(schema)
);

const groupCardsOf = (schema: CustomizationSchema, section: SettingsSection): SettingsCardEntry[] =>
  (schema.groups ?? []).map((group) => ({
    id: `${schema.scope}-${group.id}`,
    section,
    searchKeys: searchKeysOf(schema, group.id),
    Component: () => <CustomizationCard schema={schema} groupId={group.id} />,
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
      ...THEMES.map((theme) => theme.labelKey),
      ...searchKeysOf(APPEARANCE_CUSTOMIZATION),
    ],
    Component: AppearanceCard,
  },
  ...groupCardsOf(NAVIGATION_CUSTOMIZATION, SettingsSection.Navigation),
  {
    id: 'navigation-groups',
    section: SettingsSection.Navigation,
    searchKeys: ['navigation.groups.title', 'navigation.groups.hint'],
    Component: NavGroupsCard,
  },
  {
    id: 'modules',
    section: SettingsSection.Modules,
    searchKeys: [
      'settings.modules.title',
      'settings.modules.description',
      ...MODULES.flatMap((module) => [module.labelKey, module.descriptionKey]),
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
      'settings.sync.driveDescription',
      'settings.sync.backupsTitle',
      'settings.sync.backupNow',
      'sync.drive.syncNow',
      'sync.drive.connect',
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
    ],
    Component: DataCard,
  },
  {
    id: 'data-danger',
    section: SettingsSection.Data,
    searchKeys: ['settings.danger.title', 'settings.backup.reset'],
    Component: DataResetCard,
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
