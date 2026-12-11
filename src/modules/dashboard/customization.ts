import { defineCustomization } from '@/utils/customization';
import { OptionKind } from '@/types/customization';
import { DEFAULT_HISTORY_DAYS, MAX_HISTORY_DAYS, MIN_HISTORY_DAYS } from '@/modules/sleep/types';

const DashboardGroup = {
  Sleep: 'sleep',
} as const;

export const DASHBOARD_CUSTOMIZATION = defineCustomization({
  scope: 'dashboard',
  moduleKey: 'dashboard',
  titleKey: 'dashboard.customize.title',
  groups: [{ id: DashboardGroup.Sleep, titleKey: 'dashboard.customize.group.sleep' }],
  options: {
    sleepShowWeek: {
      group: DashboardGroup.Sleep,
      kind: OptionKind.Toggle,
      labelKey: 'dashboard.customize.sleepShowWeek',
      defaultValue: true,
    },
    sleepShowAwakenings: {
      group: DashboardGroup.Sleep,
      kind: OptionKind.Toggle,
      labelKey: 'dashboard.customize.sleepShowAwakenings',
      defaultValue: true,
    },
    sleepHistoryDays: {
      group: DashboardGroup.Sleep,
      kind: OptionKind.Number,
      labelKey: 'dashboard.customize.sleepHistoryDays',
      min: MIN_HISTORY_DAYS,
      max: MAX_HISTORY_DAYS,
      defaultValue: DEFAULT_HISTORY_DAYS,
    },
  },
});
