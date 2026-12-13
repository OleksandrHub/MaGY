import { useMemo } from 'react';
import { useBudgetStore } from '@/modules/budget/store/useBudgetStore';
import { nextTaxDeadline, useTaxStore } from '@/modules/budget/store/useTaxStore';
import { useTeamStore } from '@/modules/team/store/useTeamStore';
import { useScheduleStore } from '@/modules/schedule/store/useScheduleStore';
import { useSupportStore } from '@/modules/support/store/useSupportStore';
import type { Goal, Note, TaxEntry } from '@/types';
import type { Project } from '@/modules/projects/types';
import type { Task } from '@/modules/tasks/types';
import { WidgetKey } from './types';

interface EmptyWidgetsInput {
  tasks: Task[];
  projects: Project[];
  notes: Note[];
  goals: Goal[];
  taxEntries: TaxEntry[];
}

export const useEmptyWidgets = ({ tasks, projects, notes, goals, taxEntries }: EmptyWidgetsInput): ReadonlySet<WidgetKey> => {
  const wallets = useBudgetStore((state) => state.wallets);
  const dueDay = useTaxStore((state) => state.config.dueDay);
  const sharedProjects = useTeamStore((state) => state.sharedProjects);
  const targets = useScheduleStore((state) => state.targets);
  const suggestions = useSupportStore((state) => state.suggestions);

  return useMemo(() => {
    const isEmpty: Partial<Record<WidgetKey, boolean>> = {
      [WidgetKey.Projects]: !projects.some((project) => !project.isArchived),
      [WidgetKey.Inbox]: !tasks.some((task) => !task.isCompleted && !task.dueDate && !task.isArchived),
      [WidgetKey.Notes]: notes.length === 0,
      [WidgetKey.Goals]: goals.length === 0,
      [WidgetKey.Tax]: !nextTaxDeadline(taxEntries, dueDay),
      [WidgetKey.Money]: wallets.length === 0,
      [WidgetKey.Habits]: !tasks.some((task) => task.type === 'HABIT' && !task.isCompleted && !task.skipped && !task.isArchived),
      [WidgetKey.Team]: sharedProjects.length === 0,
      [WidgetKey.Schedule]: targets.length === 0,
      [WidgetKey.Support]: suggestions.length === 0,
    };
    return new Set((Object.keys(isEmpty) as WidgetKey[]).filter((key) => isEmpty[key]));
  }, [tasks, projects, notes, goals, taxEntries, dueDay, wallets, sharedProjects, targets, suggestions]);
};
