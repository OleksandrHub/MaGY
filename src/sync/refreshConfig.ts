import { useI18nStore } from '@/i18n/useI18nStore';
import { useScheduleStore } from '@/modules/schedule/store/useScheduleStore';
import { useBudgetStore } from '@/modules/budget/store/useBudgetStore';
import { useTaxStore } from '@/modules/budget/store/useTaxStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useSleepStore } from '@/modules/sleep/store/useSleepStore';
import { useCustomizationStore } from '@/store/useCustomizationStore';
import { useModuleStore } from '@/store/useModulesStore';
import { useNavGroupsStore } from '@/store/useNavGroupsStore';

const PERSISTED_STORES = [
  useI18nStore,
  useScheduleStore,
  useBudgetStore,
  useTaxStore,
  useSettingsStore,
  useSleepStore,
  useCustomizationStore,
  useModuleStore,
  useNavGroupsStore,
];

export const refreshConfig = async (keys: readonly string[]): Promise<void> => {
  const stores = PERSISTED_STORES.filter((store) => keys.includes(store.persist.getOptions().name ?? ''));
  await Promise.all(stores.map((store) => store.persist.rehydrate()));
};
