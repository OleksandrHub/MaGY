import { defineCustomization } from '@/utils/customization';
import { OptionKind } from '@/types/customization';
import { ProjectSortMode } from './types';

export const PROJECTS_CUSTOMIZATION = defineCustomization({
  scope: 'projects',
  moduleKey: 'projects',
  titleKey: 'projects.customize.title',
  options: {
    sortMode: {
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
      kind: OptionKind.Number,
      labelKey: 'projects.customize.maxColumns',
      min: 1,
      max: 4,
      defaultValue: 3,
    },
    showArchived: {
      kind: OptionKind.Toggle,
      labelKey: 'projects.customize.showArchived',
      defaultValue: true,
    },
    showDeadline: {
      kind: OptionKind.Toggle,
      labelKey: 'projects.customize.showDeadline',
      defaultValue: true,
    },
    showProgress: {
      kind: OptionKind.Toggle,
      labelKey: 'projects.customize.showProgress',
      defaultValue: true,
    },
    showTaskStats: {
      kind: OptionKind.Toggle,
      labelKey: 'projects.customize.showTaskStats',
      defaultValue: true,
    },
  },
});
