import { defineCustomization } from '@/utils/customization';
import { OptionKind } from '@/types/customization';

export const SCHEDULE_CUSTOMIZATION = defineCustomization({
  scope: 'schedule',
  moduleKey: 'schedule',
  titleKey: 'schedule.customize.title',
  options: {
    dayCapacityHours: {
      kind: OptionKind.Number,
      labelKey: 'schedule.customize.dayCapacityHours',
      min: 1,
      max: 18,
      defaultValue: 10,
    },
    maxStretchHours: {
      kind: OptionKind.Number,
      labelKey: 'schedule.customize.maxStretchHours',
      min: 1,
      max: 12,
      defaultValue: 4,
    },
    weeklyBufferHours: {
      kind: OptionKind.Number,
      labelKey: 'schedule.customize.weeklyBufferHours',
      min: 0,
      max: 70,
      defaultValue: 14,
    },
  },
});
