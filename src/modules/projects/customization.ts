import { defineCustomization } from '@/utils/customization';
import { OptionKind } from '@/types/customization';
import { ProjectSortMode } from './types';

const ProjectsGroup = {
  List: 'list',
  Card: 'card',
} as const;

export const PROJECTS_CUSTOMIZATION = defineCustomization({
  scope: 'projects',
  moduleKey: 'projects',
  titleKey: 'projects.customize.title',
  groups: [
    { id: ProjectsGroup.List, titleKey: 'projects.customize.group.list' },
    { id: ProjectsGroup.Card, titleKey: 'projects.customize.group.card' },
  ],
  options: {
    sortMode: {
      group: ProjectsGroup.List,
      kind: OptionKind.Choice,
      labelKey: 'projects.customize.sortMode',
      choices: [
        { value: ProjectSortMode.Manual, labelKey: 'projects.customize.sort.manual' },
        { value: ProjectSortMode.Name, labelKey: 'projects.customize.sort.name' },
        { value: ProjectSortMode.Deadline, labelKey: 'projects.customize.sort.deadline' },
        { value: ProjectSortMode.Progress, labelKey: 'projects.customize.sort.progress' },
        { value: ProjectSortMode.Newest, labelKey: 'projects.customize.sort.newest' },
      ],
      defaultValue: ProjectSortMode.Manual,
    },
    maxColumns: {
      group: ProjectsGroup.List,
      kind: OptionKind.Number,
      labelKey: 'projects.customize.maxColumns',
      min: 1,
      max: 4,
      defaultValue: 4,
    },
    showArchived: {
      group: ProjectsGroup.List,
      kind: OptionKind.Toggle,
      labelKey: 'projects.customize.showArchived',
      defaultValue: true,
    },
    showDeadline: {
      group: ProjectsGroup.Card,
      kind: OptionKind.Toggle,
      labelKey: 'projects.customize.showDeadline',
      defaultValue: true,
    },
    showProgress: {
      group: ProjectsGroup.Card,
      kind: OptionKind.Toggle,
      labelKey: 'projects.customize.showProgress',
      defaultValue: true,
    },
    showWeeklyTarget: {
      group: ProjectsGroup.Card,
      kind: OptionKind.Toggle,
      labelKey: 'projects.customize.showWeeklyTarget',
      defaultValue: true,
    },
    showOverdue: {
      group: ProjectsGroup.Card,
      kind: OptionKind.Toggle,
      labelKey: 'projects.customize.showOverdue',
      defaultValue: true,
    },
    showNextTask: {
      group: ProjectsGroup.Card,
      kind: OptionKind.Toggle,
      labelKey: 'projects.customize.showNextTask',
      defaultValue: true,
    },
    showTaskStats: {
      group: ProjectsGroup.Card,
      kind: OptionKind.Toggle,
      labelKey: 'projects.customize.showTaskStats',
      defaultValue: true,
    },
  },
});
