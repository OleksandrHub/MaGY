import { defineCustomization } from '@/utils/customization';
import { OptionKind } from '@/types/customization';
import { DEFAULT_HISTORY_DAYS, MAX_HISTORY_DAYS, MIN_HISTORY_DAYS } from './types';

export const SLEEP_CUSTOMIZATION = defineCustomization({
  scope: 'sleep',
  moduleKey: 'sleep',
  titleKey: 'sleep.customize.title',
  options: {
    sleepShowWeek: {
      kind: OptionKind.Toggle,
      labelKey: 'sleep.customize.sleepShowWeek',
      defaultValue: true,
    },
    sleepShowAwakenings: {
      kind: OptionKind.Toggle,
      labelKey: 'sleep.customize.sleepShowAwakenings',
      defaultValue: true,
    },
    sleepHistoryDays: {
      kind: OptionKind.Number,
      labelKey: 'sleep.customize.sleepHistoryDays',
      min: MIN_HISTORY_DAYS,
      max: MAX_HISTORY_DAYS,
      defaultValue: DEFAULT_HISTORY_DAYS,
    },
  },
});
