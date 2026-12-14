import { useT } from '@/i18n/useI18nStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import type { EditTaskDraft, Task, UpdateEditTaskDraft } from '../../types';
import { TaskComments } from '../TaskComments';
import { EditSubtasks } from './EditSubtasks';
import { TitleField } from './TitleField';

interface EditContentProps {
  task: Task;
  draft: EditTaskDraft;
  update: UpdateEditTaskDraft;
}

export const EditContent: React.FC<EditContentProps> = ({ task, draft, update }) => {
  const t = useT();
  const uid = useAuthStore((state) => state.user?.uid);
  const friends = useCommunityStore((state) => state.friends);
  const candidates = friends.map((friend) => ({
    uid: friend.uid,
    names: [friend.username, friend.displayName, friend.email.split('@')[0]].filter((name): name is string => !!name),
  }));

  return (
    <div className="flex flex-col gap-5 min-w-0 p-5 lg:overflow-y-auto">
      <TitleField value={draft.title} onChange={(title) => update({ title })} />
      <textarea
        value={draft.description}
        onChange={(event) => update({ description: event.target.value })}
        rows={3}
        aria-label={t('edit.descriptionLabel')}
        placeholder={t('edit.descriptionPlaceholder')}
        className="w-full lg:flex-1 shrink-0 resize-none field-sizing-content min-h-32 rounded-lg border border-magy-border bg-transparent p-3 text-sm text-magy-text outline-none focus:border-magy-lime-primary"
      />
      <EditSubtasks subtasks={draft.subtasks} onChange={(subtasks) => update({ subtasks })} />
      <section>
        <h4 className="mb-2 text-xs font-bold uppercase text-magy-muted">{t('comments.title')}</h4>
        <TaskComments taskId={task.id} memberUids={uid ? [uid] : []} candidates={candidates} />
      </section>
    </div>
  );
};
