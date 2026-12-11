import { defineCustomization } from '@/utils/customization';
import { OptionKind } from '@/types/customization';

export const TASKS_CUSTOMIZATION = defineCustomization({
  scope: 'tasks',
  moduleKey: 'tasks',
  titleKey: 'tasks.customize.title',
  options: {
    planHints: {
      kind: OptionKind.Toggle,
      labelKey: 'tasks.customize.planHints',
      defaultValue: true,
    },
    maxStretchHours: {
      kind: OptionKind.Number,
      labelKey: 'tasks.customize.maxStretchHours',
      min: 1,
      max: 12,
      defaultValue: 4,
      isHidden: (values) => !values.planHints,
    },
    dayCapacityHours: {
      kind: OptionKind.Number,
      labelKey: 'tasks.customize.dayCapacityHours',
      min: 1,
      max: 18,
      defaultValue: 8,
      isHidden: (values) => !values.planHints,
    },
  },
});
