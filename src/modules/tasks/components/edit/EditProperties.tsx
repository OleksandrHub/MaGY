import { useT } from '@/i18n/useI18nStore';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { Input } from '@/components/ui/input';
import { EditScope } from '../../types';
import type { EditTaskDraft, Task, UpdateEditTaskDraft } from '../../types';
import { HabitRuleField } from '../HabitRuleField';
import { ImportanceField } from '../ImportanceField';
import { ProjectPicker } from '../ProjectPicker';
import { TimeBlocksField } from '../TimeBlocksField';
import { AssigneeField } from './AssigneeField';
import { DueDateField } from './DueDateField';
import { ScopeSwitch } from './ScopeSwitch';

interface EditPropertiesProps {
  task: Task;
  draft: EditTaskDraft;
  update: UpdateEditTaskDraft;
}

export const EditProperties: React.FC<EditPropertiesProps> = ({ task, draft, update }) => {
  const t = useT();
  const projects = useProjectStore((state) => state.projects);
  const communityEnabled = useCommunityEnabled();

  const toggleProject = (id: string) =>
    update({
      projectIds: draft.projectIds.includes(id)
        ? draft.projectIds.filter((item) => item !== id)
        : [...draft.projectIds, id],
    });

  return (
    <aside className="flex flex-col gap-5 min-w-0 border-magy-border bg-magy-surface-2/40 p-5 max-lg:border-t lg:border-l lg:overflow-y-auto">
      {task.type === 'HABIT' && task.seriesId && (
        <ScopeSwitch value={draft.scope} onChange={(scope) => update({ scope })} />
      )}
      {draft.scope !== EditScope.Series && (
        <DueDateField value={draft.dueDate} onChange={(dueDate) => update({ dueDate })} />
      )}
      <ImportanceField value={draft.importance} onChange={(importance) => update({ importance })} />
      <div>
        <label className="text-xs text-magy-muted mb-1 block">{t('create.projectLabel')}</label>
        <ProjectPicker
          projects={projects.filter((project) => !project.isArchived)}
          selectedIds={draft.projectIds}
          onToggle={toggleProject}
        />
      </div>
      {task.type === 'HABIT' && (
        <HabitRuleField habitRule={draft.habitRule} onChange={(habitRule) => update({ habitRule })} />
      )}
      <div>
        <label className="text-xs text-magy-muted mb-1 block">{t('edit.durationLabel')}</label>
        <Input
          type="number"
          min={1}
          value={draft.estimatedMinutes ?? ''}
          onChange={(event) =>
            update({ estimatedMinutes: event.target.value === '' ? undefined : Number(event.target.value) })
          }
          placeholder="60"
          className="bg-magy-surface border-magy-border text-magy-text text-sm"
        />
      </div>
      <TimeBlocksField
        blocks={draft.timeBlocks}
        onChange={(timeBlocks) => update({ timeBlocks })}
        estimatedMinutes={draft.estimatedMinutes}
      />
      {communityEnabled && (
        <AssigneeField value={draft.assigneeUid} onChange={(assigneeUid) => update({ assigneeUid })} />
      )}
    </aside>
  );
};
