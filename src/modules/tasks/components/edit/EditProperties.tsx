import { useT } from '@/i18n/useI18nStore';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { EDIT_SCOPES, EditScope } from '../../types';
import type { EditTaskDraft, Task, UpdateEditTaskDraft } from '../../types';
import { HabitRuleField } from '../HabitRuleField';
import { ImportanceField } from '../ImportanceField';
import { AssigneeField } from './AssigneeField';
import { DueDateField } from './DueDateField';
import { PlanningFields } from './PlanningFields';
import { ProjectField } from './ProjectField';
import { SegmentedChoice } from './SegmentedChoice';

interface EditPropertiesProps {
  task: Task;
  draft: EditTaskDraft;
  update: UpdateEditTaskDraft;
}

export const EditProperties: React.FC<EditPropertiesProps> = ({ task, draft, update }) => {
  const t = useT();
  const communityEnabled = useCommunityEnabled();

  return (
    <aside className="min-w-0 border-magy-border bg-magy-surface-2/40 p-5 max-lg:border-t lg:border-l lg:overflow-y-auto grid content-start gap-5 xl:grid-cols-2 xl:items-start">
      <div className="flex flex-col gap-5 min-w-0">
        {task.type === 'HABIT' && task.seriesId && (
          <div>
            <SegmentedChoice
              label={t('edit.scopeLabel')}
              options={EDIT_SCOPES}
              value={draft.scope}
              onChange={(scope) => update({ scope })}
            />
            {draft.scope === EditScope.Series && (
              <p className="mt-1 text-xs text-magy-muted">{t('edit.scopeSeriesHint')}</p>
            )}
          </div>
        )}
        {draft.scope !== EditScope.Series && (
          <DueDateField value={draft.dueDate} onChange={(dueDate) => update({ dueDate })} />
        )}
        <ImportanceField value={draft.importance} onChange={(importance) => update({ importance })} />
        <ProjectField selectedIds={draft.projectIds} onChange={(projectIds) => update({ projectIds })} />
        {communityEnabled && (
          <AssigneeField value={draft.assigneeUid} onChange={(assigneeUid) => update({ assigneeUid })} />
        )}
      </div>
      <div className="flex flex-col gap-5 min-w-0">
        {task.type === 'HABIT' && (
          <HabitRuleField habitRule={draft.habitRule} onChange={(habitRule) => update({ habitRule })} />
        )}
        <PlanningFields
          estimatedMinutes={draft.estimatedMinutes}
          timeBlocks={draft.timeBlocks}
          onEstimateChange={(estimatedMinutes) => update({ estimatedMinutes })}
          onBlocksChange={(timeBlocks) => update({ timeBlocks })}
          isRest={draft.isRest}
          onRestChange={(isRest) => update({ isRest })}
        />
      </div>
    </aside>
  );
};
