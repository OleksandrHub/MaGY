import { useT } from '@/i18n/useI18nStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import type { EditTaskDraft, Task, UpdateEditTaskDraft } from '../../types';
import { TaskComments } from '../TaskComments';
import { EditSubtasks } from './EditSubtasks';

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
      <textarea
        value={draft.title}
        onChange={(event) => update({ title: event.target.value.replace(/\n/g, ' ') })}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          event.currentTarget.form?.requestSubmit();
        }}
        rows={1}
        aria-label={t('create.titleLabel')}
        placeholder={t('create.titlePlaceholder')}
        className="w-full resize-none field-sizing-content bg-transparent text-2xl font-heading font-bold text-magy-text outline-none border-b border-transparent focus:border-magy-lime-primary"
      />
      <textarea
        value={draft.description}
        onChange={(event) => update({ description: event.target.value })}
        rows={3}
        aria-label={t('edit.descriptionLabel')}
        placeholder={t('edit.descriptionPlaceholder')}
        className="w-full resize-y field-sizing-content min-h-20 rounded-lg border border-magy-border bg-transparent p-3 text-sm text-magy-text outline-none focus:border-magy-lime-primary"
      />
      <EditSubtasks subtasks={draft.subtasks} onChange={(subtasks) => update({ subtasks })} />
      <section>
        <h4 className="mb-2 text-xs font-bold uppercase text-magy-muted">{t('comments.title')}</h4>
        <TaskComments taskId={task.id} memberUids={uid ? [uid] : []} candidates={candidates} />
      </section>
    </div>
  );
};
