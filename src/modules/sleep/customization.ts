import { defineCustomization } from '@/utils/customization';
import { OptionKind } from '@/types/customization';
import {
  DEFAULT_HISTORY_DAYS,
  DEFAULT_MORNING_END_HOUR,
  DEFAULT_MORNING_START_HOUR,
  HOURS_PER_DAY,
  MAX_HISTORY_DAYS,
  MIN_HISTORY_DAYS,
} from './types';

export const SLEEP_CUSTOMIZATION = defineCustomization({
  scope: 'sleep',
  moduleKey: 'sleep',
  titleKey: 'sleep.customize.title',
  options: {
    dayHint: {
      kind: OptionKind.Toggle,
      labelKey: 'sleep.customize.dayHint',
      defaultValue: true,
    },
    morningPrompt: {
      kind: OptionKind.Toggle,
      labelKey: 'sleep.customize.morningPrompt',
      defaultValue: true,
    },
    morningStartHour: {
      kind: OptionKind.Number,
      labelKey: 'sleep.customize.morningStartHour',
      min: 0,
      max: HOURS_PER_DAY - 1,
      defaultValue: DEFAULT_MORNING_START_HOUR,
      isHidden: (values) => !values.morningPrompt,
    },
    morningEndHour: {
      kind: OptionKind.Number,
      labelKey: 'sleep.customize.morningEndHour',
      min: 1,
      max: HOURS_PER_DAY,
      defaultValue: DEFAULT_MORNING_END_HOUR,
      isHidden: (values) => !values.morningPrompt,
    },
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
