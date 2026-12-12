import { defineCustomization } from '@/utils/customization';
import { OptionKind } from '@/types/customization';

const TasksGroup = {
  Card: 'card',
  Planning: 'planning',
} as const;

const cardToggle = (labelKey: string, defaultValue = true) => ({
  group: TasksGroup.Card,
  kind: OptionKind.Toggle,
  labelKey,
  defaultValue,
});

export const TASKS_CUSTOMIZATION = defineCustomization({
  scope: 'tasks',
  moduleKey: 'tasks',
  titleKey: 'tasks.customize.title',
  groups: [
    { id: TasksGroup.Card, titleKey: 'tasks.customize.group.card' },
    { id: TasksGroup.Planning, titleKey: 'tasks.customize.group.planning' },
  ],
  options: {
    showPriority: cardToggle('tasks.customize.showPriority'),
    showProjects: cardToggle('tasks.customize.showProjects'),
    showEstimate: cardToggle('tasks.customize.showEstimate'),
    showType: cardToggle('tasks.customize.showType', false),
    showSubtasks: cardToggle('tasks.customize.showSubtasks'),
    showDecomposeHint: cardToggle('tasks.customize.showDecomposeHint'),
    planHints: {
      group: TasksGroup.Planning,
      kind: OptionKind.Toggle,
      labelKey: 'tasks.customize.planHints',
      defaultValue: true,
    },
    maxStretchHours: {
      group: TasksGroup.Planning,
      kind: OptionKind.Number,
      labelKey: 'tasks.customize.maxStretchHours',
      min: 1,
      max: 12,
      defaultValue: 4,
      isHidden: (values) => !values.planHints,
    },
    weeklyBufferHours: {
      group: TasksGroup.Planning,
      kind: OptionKind.Number,
      labelKey: 'tasks.customize.weeklyBufferHours',
      min: 0,
      max: 70,
      defaultValue: 14,
    },
    dayCapacityHours: {
      group: TasksGroup.Planning,
      kind: OptionKind.Number,
      labelKey: 'tasks.customize.dayCapacityHours',
      min: 1,
      max: 18,
      defaultValue: 8,
      isHidden: (values) => !values.planHints,
    },
  },
});
