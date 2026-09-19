import React, { useMemo, useState } from 'react';
import { useTeamStore } from '../store/useTeamStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { matchesQueryFields } from '@/utils/search';
import { paginate } from '@/utils/paginate';
import { groupTasksByStatus } from '@/modules/projects/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { TaskComments } from '@/modules/tasks/components/TaskComments';
import { SearchIcon } from 'lucide-react';

// #region Types

interface MirrorTaskListProps {
  projectId: string;
}

// #endregion

// #region Component

export const MirrorTaskList: React.FC<MirrorTaskListProps> = ({ projectId }) => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const shared = useTeamStore((state) => state.sharedProjects.find((p) => p.id === projectId));
  const mirrorTasks = useTeamStore((state) => state.mirrorTasks);
  const toggleMirrorTask = useTeamStore((state) => state.toggleMirrorTask);

  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [prevProjectId, setPrevProjectId] = useState(projectId);
  if (projectId !== prevProjectId) {
    setPrevProjectId(projectId);
    setPage(1);
  }

  // @mention directory for mirror-task threads (name + email prefix).
  const mentionCandidates = useMemo(
    () =>
      (shared?.members ?? []).map((m) => ({
        uid: m.uid,
        names: [m.displayName, m.email.split('@')[0]].filter(Boolean),
      })),
    [shared]
  );

  const filtered = useMemo(
    () =>
      mirrorTasks.filter(
        (task) =>
          !task.isArchived &&
          matchesQueryFields(task, query, (item) => [item.title, item.assigneeName])
      ),
    [mirrorTasks, query]
  );

  const visible = paginate(filtered, page, pageSize);
  const groups = groupTasksByStatus(visible.items);

  if (!shared) return null;

  const myRole = shared.roles[authUser?.uid ?? ''];

  const renderRow = (task: (typeof filtered)[number]) => (
    <div key={task.id} className="flex flex-col gap-1 rounded-lg bg-magy-surface-2/40 px-2 py-1.5">
      <div className="flex items-center gap-2">
        <Checkbox
          checked={task.isCompleted}
          disabled={myRole === 'VIEWER'}
          onCheckedChange={() => void toggleMirrorTask(projectId, task.id)}
          className="border-magy-teal-primary! data-[state=checked]:bg-magy-teal-primary! data-[state=checked]:text-magy-dark-bg!"
        />
        <span
          className={`text-sm font-body flex-1 ${task.isCompleted ? 'line-through text-magy-muted' : 'text-magy-text'}`}
        >
          {task.title}
        </span>
        {task.dueDate && (
          <span className="text-[11px] text-magy-muted shrink-0">{task.dueDate}</span>
        )}
        {task.assigneeName && (
          <span className="text-[11px] text-magy-violet-text shrink-0">
            👤 {task.assigneeName}
          </span>
        )}
      </div>
      {myRole !== 'VIEWER' && (
        <div className="pl-7">
          <TaskComments
            taskId={task.id}
            memberUids={shared.memberUids}
            candidates={mentionCandidates}
            collapsible
          />
        </div>
      )}
    </div>
  );

  const groupSections: { key: 'todo' | 'overdue' | 'done'; items: typeof filtered }[] = [
    { key: 'overdue', items: groups.overdue },
    { key: 'todo', items: groups.todo },
    { key: 'done', items: groups.done },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-magy-muted pointer-events-none" />
        <Input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder={t('projects.tasksSearchPlaceholder')}
          aria-label={t('projects.tasksSearchPlaceholder')}
          className="pl-8 bg-magy-surface-2 border-magy-border text-magy-text"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-magy-muted">
          {t(query ? 'calendar.taskView.noMatch' : 'team.tasksEmpty')}
        </p>
      ) : (
        groupSections.map(
          (section) =>
            section.items.length > 0 && (
              <div key={section.key} className="flex flex-col gap-1.5">
                <p className="text-[11px] uppercase text-magy-muted font-bold">
                  {t(`projects.taskGroup.${section.key}`)} · {section.items.length}
                </p>
                {section.items.map(renderRow)}
              </div>
            )
        )
      )}

      {filtered.length > pageSize && (
        <Pagination
          total={filtered.length}
          page={visible.page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      )}
    </div>
  );
};

// #endregion
