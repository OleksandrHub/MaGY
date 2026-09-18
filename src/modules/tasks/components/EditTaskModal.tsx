import React, { useState } from 'react';
import type { Task, HabitRule, TaskPriority } from '../types';
import { getTaskProjectIds } from '../types';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { userDisplayName } from '@/utils/avatar';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { toDateString, formatDateString } from '../dateUtils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { HabitRuleField } from './HabitRuleField';
import { TaskComments } from './TaskComments';
import { TimeInput } from '@/components/TimeInput';
import { Trash2Icon, CalendarIcon } from 'lucide-react';

interface EditTaskModalProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface SubtaskDraft {
  id: string;
  title: string;
  isCompleted: boolean;
}

export const EditTaskModal: React.FC<EditTaskModalProps> = ({ task, open, onOpenChange }) => {
  const { updateTask, updateTaskSeries } = useTaskStore();
  const t = useT();
  const projects = useProjectStore((state) => state.projects);
  const activeProjects = projects.filter((p) => !p.isArchived);
  const authUser = useAuthStore((state) => state.user);
  const friends = useCommunityStore((state) => state.friends);
  const communityEnabled = useCommunityEnabled();

  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? '');
  const [projectIds, setProjectIds] = useState<string[]>(getTaskProjectIds(task));
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [dueDate, setDueDate] = useState<string | undefined>(task.dueDate);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [scheduledTime, setScheduledTime] = useState<string | undefined>(task.scheduledTime);
  const [estimatedMinutes, setEstimatedMinutes] = useState<number | undefined>(task.estimatedMinutes);
  const [habitRule, setHabitRule] = useState<HabitRule | undefined>(task.habitRule);
  const [subtasks, setSubtasks] = useState<SubtaskDraft[]>(
    task.subtasks.map((st) => ({ id: st.id, title: st.title, isCompleted: st.isCompleted }))
  );
  const [assigneeUid, setAssigneeUid] = useState<string | undefined>(task.assigneeUid);
  /** @mention directory for the comment thread (name + email prefix). */
  const mentionCandidates = friends.map((f) => ({
    uid: f.uid,
    names: [f.username, f.displayName, f.email.split('@')[0]].filter((n): n is string => !!n),
  }));
  /** Edit scope for recurring (HABIT) tasks: this occurrence or the whole series. */
  const [scope, setScope] = useState<'ONE' | 'SERIES'>('ONE');
  const isSeries = task.type === 'HABIT' && !!task.seriesId;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const filteredSubtasks = subtasks
      .filter((st) => st.title.trim() !== '')
      .map((st, index) => ({
        id: st.id,
        title: st.title.trim(),
        isCompleted: st.isCompleted,
        order: index + 1,
      }));

    const assignee = assigneeUid
      ? friends.find((f) => f.uid === assigneeUid) ??
        (authUser?.uid === assigneeUid
          ? {
              uid: authUser.uid,
              displayName: useAuthStore.getState().user?.email.split('@')[0] ?? 'Me',
              email: useAuthStore.getState().user?.email ?? '',
            }
          : undefined)
      : undefined;

    /** Template fields shared by every occurrence of the series. */
    const templateUpdates = {
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      projectIds,
      /** Exact time-blocking slot (e.g. "15:33") used by the calendar. */
      scheduledTime: scheduledTime || undefined,
      estimatedMinutes,
      habitRule: task.type === 'HABIT' ? habitRule : undefined,
      assigneeUid: assignee ? assignee.uid : undefined,
      assigneeName: assignee
        ? (assignee.displayName || assignee.email?.split('@')[0] || 'User')
        : undefined,
    };

    if (isSeries && scope === 'SERIES') {
      /** Whole series: every occurrence gets the template, keeping its own date. */
      updateTaskSeries(task.seriesId!, { ...templateUpdates, subtasks: filteredSubtasks });
    } else {
      updateTask(task.id, { ...templateUpdates, dueDate, subtasks: filteredSubtasks });
    }

    onOpenChange(false);
  };

  const handleSubtaskChange = (id: string, value: string) => {
    setSubtasks((prev) => prev.map((st) => (st.id === id ? { ...st, title: value } : st)));
  };

  const toggleProject = (id: string) => {
    setProjectIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  const handleRemoveSubtask = (id: string) => {
    setSubtasks((prev) => prev.filter((st) => st.id !== id));
  };

  const handleAddSubtask = () => {
    setSubtasks((prev) => [...prev, { id: crypto.randomUUID(), title: '', isCompleted: false }]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {t('edit.title')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('create.titleLabel')}</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('create.titlePlaceholder')}
              className="bg-magy-surface-2 border-magy-border text-magy-text focus:border-magy-violet-primary"
            />
          </div>

          {isSeries && (
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('edit.scopeLabel')}</label>
              <div className="flex gap-1 bg-magy-surface-2 rounded-md p-1">
                {(['ONE', 'SERIES'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setScope(value)}
                    className={`flex-1 py-2 text-sm rounded-md cursor-pointer transition-colors ${
                      scope === value
                        ? 'bg-magy-violet-primary text-magy-dark-bg font-bold'
                        : 'text-magy-muted hover:text-magy-text'
                    }`}
                  >
                    {t(value === 'ONE' ? 'edit.scopeOne' : 'edit.scopeSeries')}
                  </button>
                ))}
              </div>
              {scope === 'SERIES' && (
                <p className="text-[11px] text-magy-muted mt-1">{t('edit.scopeSeriesHint')}</p>
              )}
            </div>
          )}

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('create.projectLabel')}</label>
            {activeProjects.length === 0 ? (
              <p className="text-xs text-magy-muted bg-magy-surface-2 rounded-md p-2">
                {t('create.noProject')}
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {activeProjects.map((project) => {
                  const selected = projectIds.includes(project.id);
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => toggleProject(project.id)}
                      className={`px-2.5 py-1.5 rounded-md text-sm border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-magy-violet-primary text-magy-dark-bg border-magy-violet-primary font-bold'
                          : 'bg-magy-surface-2 text-magy-muted border-magy-border hover:text-magy-text'
                      }`}
                    >
                      {project.emoji} {project.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">
              {t('create.priorityLabel')}
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
            >
              <option value="LOW">{t('create.priority.low')}</option>
              <option value="MEDIUM">{t('create.priority.medium')}</option>
              <option value="HIGH">{t('create.priority.high')}</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">
              {t('edit.descriptionLabel')}
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('edit.descriptionPlaceholder')}
              rows={3}
              className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text focus:border-magy-violet-primary resize-y"
            />
          </div>

          {task.type === 'HABIT' && (
            <HabitRuleField habitRule={habitRule} onChange={setHabitRule} />
          )}

          {communityEnabled && (
            <div>
              <label className="text-xs text-magy-muted mb-1 block">
                {t('edit.assigneeLabel')}
              </label>
              <select
                value={assigneeUid ?? ''}
                onChange={(e) => setAssigneeUid(e.target.value === '' ? undefined : e.target.value)}
                className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
              >
                <option value="">{t('edit.assigneeNone')}</option>
                {authUser && (
                  <option value={authUser.uid}>
                    🙂 {authUser.email.split('@')[0]} ({t('team.you')})
                  </option>
                )}
                {friends.map((friend) => (
                  <option key={friend.uid} value={friend.uid}>
                    {friend.avatarEmoji ?? '🙂'} {userDisplayName(friend)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-magy-muted mb-1 block">
                {t('edit.timeLabel')}
              </label>
              <TimeInput
                value={scheduledTime}
                onChange={setScheduledTime}
                className="bg-magy-surface-2 border-magy-border text-magy-text"
              />
            </div>
            <div>
              <label className="text-xs text-magy-muted mb-1 block">
                {t('edit.durationLabel')}
              </label>
              <Input
                type="number"
                min={1}
                value={estimatedMinutes ?? ''}
                onChange={(e) =>
                  setEstimatedMinutes(e.target.value === '' ? undefined : Number(e.target.value))
                }
                placeholder="60"
                className="bg-magy-surface-2 border-magy-border text-magy-text text-sm"
              />
            </div>
          </div>

          {scope !== 'SERIES' && (
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('create.deadline')}</label>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-start bg-magy-surface-2 border-magy-border text-magy-text hover:bg-magy-surface-hover hover:text-magy-text font-body font-normal"
                  >
                    <CalendarIcon className="text-magy-lime-text" />
                    {dueDate ? formatDateString(dueDate) : t('create.pickDate')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-72 bg-magy-surface border border-magy-border text-magy-text p-2"
                >
                  <Calendar
                    mode="single"
                    selected={dueDate ? new Date(`${dueDate}T00:00:00`) : undefined}
                    onSelect={(date) => {
                      if (date) {
                        setDueDate(toDateString(date));
                        setCalendarOpen(false);
                      }
                    }}
                  />
                  {dueDate && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDueDate(undefined)}
                      className="w-full text-magy-teal-text hover:text-magy-teal-text"
                    >
                      {t('create.clearDate')}
                    </Button>
                  )}
                </PopoverContent>
              </Popover>
            </div>
          )}

          <div>
            <label className="text-xs text-magy-muted mb-1 block">
              {t('create.subtasksLabel')}
            </label>
            {subtasks.map((st) => (
              <div key={st.id} className="flex items-center gap-2 mb-2">
                <Input
                  value={st.title}
                  onChange={(e) => handleSubtaskChange(st.id, e.target.value)}
                  placeholder={t('create.stepPlaceholder', { n: 1 })}
                  className="bg-magy-surface-2 border-magy-border text-magy-text text-sm flex-1"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleRemoveSubtask(st.id)}
                  aria-label={t('edit.removeSubtask.aria')}
                  className="text-magy-error-text hover:text-magy-error-text"
                >
                  <Trash2Icon />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleAddSubtask}
              className="text-magy-teal-text text-xs hover:text-magy-teal-text p-0 h-auto"
            >
              {t('create.addStep')}
            </Button>
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">
              {t('comments.title')}
            </label>
            <TaskComments
              taskId={task.id}
              memberUids={authUser?.uid ? [authUser.uid] : []}
              candidates={mentionCandidates}
            />
          </div>

          <Button
            type="submit"
            className="bg-magy-violet-primary! hover:bg-magy-violet-secondary! text-magy-dark-bg! font-bold mt-2"
          >
            {t('edit.save')}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
