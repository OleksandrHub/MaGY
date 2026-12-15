import { useT } from '@/i18n/useI18nStore';
import { TASK_TYPES } from '../../types';
import type { CreateTaskDraft, UpdateCreateTaskDraft } from '../../types';
import { HabitRuleField } from '../HabitRuleField';
import { ImportanceField } from '../ImportanceField';
import { DueDateField } from './DueDateField';
import { PlanningFields } from './PlanningFields';
import { ProjectField } from './ProjectField';
import { SegmentedChoice } from './SegmentedChoice';

interface CreatePropertiesProps {
  draft: CreateTaskDraft;
  update: UpdateCreateTaskDraft;
}

export const CreateProperties: React.FC<CreatePropertiesProps> = ({ draft, update }) => {
  const t = useT();

  return (
    <aside className="min-w-0 border-magy-border bg-magy-surface-2/40 p-5 max-lg:border-t lg:border-l lg:overflow-y-auto grid content-start gap-5 xl:grid-cols-2 xl:items-start">
      <div className="flex flex-col gap-5 min-w-0">
        <SegmentedChoice
          label={t('create.typeLabel')}
          options={TASK_TYPES}
          value={draft.type}
          onChange={(type) => update(type === 'HABIT' ? { type } : { type, habitRule: undefined })}
        />
        <DueDateField value={draft.dueDate} onChange={(dueDate) => update({ dueDate })} />
        <ImportanceField value={draft.importance} onChange={(importance) => update({ importance })} />
        <ProjectField selectedIds={draft.projectIds} onChange={(projectIds) => update({ projectIds })} />
      </div>
      <div className="flex flex-col gap-5 min-w-0">
        {draft.type === 'HABIT' && (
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
