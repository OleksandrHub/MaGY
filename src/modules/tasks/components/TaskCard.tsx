import React, { useRef, useState } from 'react';
import { toast } from 'sonner';
import type { Task, TaskPriority, TaskStatus } from '../types';
import { getTaskProjectIds } from '../types';
import { useTaskDialogStore } from '../store/useTaskDialogStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useDashboardStore } from '@/modules/dashboard/store/useDashboardStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useProjectStore, PROJECT_COLOR_HEX } from '@/modules/projects/store/useProjectStore';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { ANONYMOUS_AVATAR_EMOJI } from '@/utils/ui';
import { truncateText } from '@/utils/format';
import { useT } from '@/i18n/useI18nStore';
import { addDays, toDateString, todayDateString, formatShortDateString } from '../dateUtils';
import { habitRuleLabel } from '../habitRule';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowUpIcon, ArrowDownIcon, PencilIcon, Trash2Icon, XIcon, GripVerticalIcon, PlayIcon, Loader2Icon, CopyIcon, SkipForwardIcon, PinIcon, Share2Icon, ArchiveIcon, ArchiveRestoreIcon } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';

const QUICK_POSTPONE_OPTIONS: { labelKey: string; days: number }[] = [
  { labelKey: 'task.postpone.tomorrow', days: 1 },
  { labelKey: 'task.postpone.in3days', days: 3 },
  { labelKey: 'task.postpone.nextWeek', days: 7 },
];

const TYPE_LABELS: Record<Task['type'], string> = {
  ONE_TIME: 'create.type.oneTime',
  EVENT_TRIGGERED: 'create.type.event',
  HABIT: 'create.type.habit',
};

const PRIORITY_BADGES: Record<TaskPriority, { labelKey: string; className: string }> = {
  HIGH: { labelKey: 'create.priority.high', className: 'bg-magy-error! text-magy-dark-bg! font-bold' },
  MEDIUM: { labelKey: 'create.priority.medium', className: 'bg-magy-warning! text-magy-dark-bg! font-bold' },
  LOW: { labelKey: 'create.priority.low', className: 'bg-magy-surface-2 text-magy-muted border border-magy-border' },
};

interface TaskCardProps {
  task: Task;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task }) => {
  const setTaskArchived = useTaskStore((state) => state.setTaskArchived);
  const { toggleTask, toggleSubtask, setTaskStatus, postponeTask, skipTask, duplicateTask, moveSubtask, moveSubtaskToIndex, dismissDecomposeHint } = useTaskStore();
  const postponeThreshold = useSettingsStore((state) => state.postponeThreshold);
  const pinnedTaskIds = useDashboardStore((state) => state.pinnedTaskIds);
  const pinTask = useDashboardStore((state) => state.pinTask);
  const unpinTask = useDashboardStore((state) => state.unpinTask);
  const isPinnedToToday = pinnedTaskIds.includes(task.id);
  const allProjects = useProjectStore((state) => state.projects);
  const taskProjects = React.useMemo(
    () => allProjects.filter((p) => getTaskProjectIds(task).includes(p.id) && !p.isArchived),
    [allProjects, task.projectId, task.projectIds]
  );
  const project = taskProjects[0];
  const t = useT();
  const communityEnabled = useCommunityEnabled();
  const showAssignee = communityEnabled && !!task.assigneeUid && !!task.assigneeName;
  const assigneeEmoji = useCommunityStore((state) => {
    if (!showAssignee) return undefined;
    const profile =
      state.friends.find((f) => f.uid === task.assigneeUid) ??
      (state.profile?.uid === task.assigneeUid ? state.profile : undefined);
    return profile?.avatarEmoji;
  });
  const openDialog = useTaskDialogStore((state) => state.open);
  const [postponeOpen, setPostponeOpen] = useState(false);
  const draggedSubtaskId = useRef<string | null>(null);

  const today = todayDateString();
  const isOverdue = task.dueDate ? task.dueDate < today : false;
  const isDueToday = task.dueDate === today;

  const handleToggle = () => {
    if (task.type === 'EVENT_TRIGGERED' && !task.isCompleted) {
      openDialog('eventComplete', task);
      return;
    }
    toggleTask(task.id);
  };

  const oneTimeStatus: TaskStatus =
    task.type === 'ONE_TIME' ? (task.status ?? (task.isCompleted ? 'COMPLETED' : 'TODO')) : 'TODO';

  const handlePinToggle = () => {
    if (isPinnedToToday) {
      unpinTask(task.id);
      toast.success(t('toast.taskUnpinned'));
    } else {
      pinTask(task.id);
      toast.success(t('toast.taskPinned'));
    }
  };

  return (
    <Card
      className={`bg-magy-surface border border-magy-border text-magy-text shadow-md ${task.isCompleted ? 'opacity-80' : ''
        }`}
      style={project ? { borderLeft: `4px solid ${PROJECT_COLOR_HEX[project.color]}` } : undefined}
    >
      <CardHeader className="pb-2">
        {/* On a phone the action icons drop to their own row: six of them
            beside the title left almost no width for it. */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 min-w-0">
          {task.type === 'ONE_TIME' ? (
            oneTimeStatus === 'TODO' ? (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setTaskStatus(task.id, 'IN_PROGRESS')}
                aria-label={t('task.start')}
                title={t('task.start')}
                className="shrink-0 text-magy-violet-primary! hover:text-magy-violet-secondary!"
              >
                <PlayIcon className="size-5" />
              </Button>
            ) : oneTimeStatus === 'IN_PROGRESS' ? (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setTaskStatus(task.id, 'COMPLETED')}
                aria-label={t('task.complete')}
                title={t('task.complete')}
                className="shrink-0 text-magy-teal-primary! hover:text-magy-teal-secondary!"
              >
                <Loader2Icon className="size-5 animate-spin" />
              </Button>
            ) : (
              <Checkbox
                checked
                onCheckedChange={() => setTaskStatus(task.id, 'TODO')}
                className="border-magy-lime-primary! data-[state=checked]:bg-magy-lime-primary! data-[state=checked]:text-magy-dark-bg! shrink-0"
              />
            )
          ) : (
            <Checkbox
              checked={task.isCompleted}
              onCheckedChange={handleToggle}
              className="border-magy-violet-primary! data-[state=checked]:bg-magy-lime-primary! data-[state=checked]:text-magy-dark-bg! shrink-0"
            />
          )}
          <CardTitle
            className={`text-lg font-body break-words flex-1 min-w-0 ${task.isCompleted ? 'line-through text-magy-muted' : 'text-magy-text'
              }`}
            title={task.title}
          >
            {truncateText(task.title)}
          </CardTitle>
          <div className="flex items-center gap-1 shrink-0 max-sm:w-full max-sm:justify-end">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handlePinToggle}
              aria-label={isPinnedToToday ? t('dashboard.today.unpin') : t('dashboard.today.pin')}
              title={isPinnedToToday ? t('dashboard.today.unpin') : t('dashboard.today.pin')}
              aria-pressed={isPinnedToToday}
              className={isPinnedToToday ? 'text-magy-lime-text' : 'text-magy-muted hover:text-magy-lime-text'}
            >
              <PinIcon className="size-4" fill={isPinnedToToday ? 'currentColor' : 'none'} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setTaskArchived(task.id, !task.isArchived)}
              aria-label={task.isArchived ? t('task.unarchive.aria') : t('task.archive.aria')}
              title={task.isArchived ? t('task.unarchive.aria') : t('task.archive.aria')}
              className="text-magy-muted hover:text-magy-lime-text"
            >
              {task.isArchived ? <ArchiveRestoreIcon className="size-4" /> : <ArchiveIcon className="size-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => duplicateTask(task.id)}
              aria-label={t('task.duplicate.aria')}
              title={t('task.duplicate.aria')}
              className="text-magy-muted hover:text-magy-teal-text"
            >
              <CopyIcon />
            </Button>
            {communityEnabled && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => openDialog('share', task)}
                aria-label={t('task.share.aria')}
                title={t('task.share.aria')}
                className="text-magy-muted hover:text-magy-violet-text"
              >
                <Share2Icon className="size-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => openDialog('edit', task)}
              aria-label={t('task.edit.aria')}
              className="text-magy-muted hover:text-magy-lime-text"
            >
              <PencilIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => openDialog('delete', task)}
              aria-label={t('task.delete.aria')}
              className="text-magy-muted hover:text-magy-error-text"
            >
              <Trash2Icon />
            </Button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          {task.dueDate && (
            <Badge
              className={
                !task.isCompleted && isOverdue
                  ? 'bg-magy-error! text-magy-dark-bg! font-bold'
                  : !task.isCompleted && isDueToday
                    ? 'bg-magy-lime-primary! text-magy-dark-bg! font-bold'
                    : 'bg-magy-surface-2 text-magy-muted border border-magy-violet-primary/40'
              }
            >
              {isOverdue && !task.isCompleted ? '⚠️ ' : ''}
              {isDueToday && !task.isCompleted ? t('task.dueToday') : ''}
              {formatShortDateString(task.dueDate)}
            </Badge>
          )}
          {taskProjects.slice(0, 2).map((tp) => (
            <Badge
              key={tp.id}
              className="bg-magy-surface-2 text-magy-muted border max-w-[160px] truncate"
              style={{ borderColor: PROJECT_COLOR_HEX[tp.color] }}
              title={tp.name}
            >
              {tp.emoji} {truncateText(tp.name)}
            </Badge>
          ))}
          {taskProjects.length > 2 && (
            <Badge
              className="bg-magy-surface-2 text-magy-muted border border-magy-border"
              title={taskProjects.slice(2).map((tp) => `${tp.emoji} ${tp.name}`).join(', ')}
            >
              +{taskProjects.length - 2}
            </Badge>
          )}
          {task.estimatedMinutes ? (
            <Badge
              className="bg-magy-surface-2 text-magy-muted border border-magy-teal-primary/40"
              title={t('task.estimatedTitle', { min: task.estimatedMinutes })}
            >
              ⏱ {t('task.estimatedMinutes', { n: task.estimatedMinutes })}
            </Badge>
          ) : null}
          {task.habitRule && (
            <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold max-w-[160px] truncate">
              {habitRuleLabel(task.habitRule)}
            </Badge>
          )}
          {task.streak && task.streak >= 2 && (
            <Badge className="bg-magy-warning! text-magy-dark-bg! font-bold" title={t('task.streak.title', { count: task.streak })}>
              🔥 {task.streak}
            </Badge>
          )}
          {task.type === 'ONE_TIME' && oneTimeStatus === 'IN_PROGRESS' && (
            <Badge className="bg-magy-teal-primary! text-magy-dark-bg! font-bold">
              ⏳ {t('task.inProgress')}
            </Badge>
          )}
          {showAssignee && task.assigneeName && (
            <Badge
              className="bg-magy-surface-2 text-magy-text border border-magy-violet-primary/40 max-w-[160px] truncate"
              title={t('task.assigneeTitle', { name: task.assigneeName })}
            >
              {assigneeEmoji ?? ANONYMOUS_AVATAR_EMOJI}{' '}
              {truncateText(task.assigneeName)}
            </Badge>
          )}
          <Badge className="bg-magy-violet-primary! text-magy-dark-bg! font-bold">
            {t(TYPE_LABELS[task.type])}
          </Badge>
          <Badge className={PRIORITY_BADGES[task.priority].className}>
            {t(PRIORITY_BADGES[task.priority].labelKey)}
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        {task.subtasks.length > 0 && (
          <div className="mt-4" onDragOver={(e) => e.preventDefault()}>
            <div className="flex items-center justify-between mb-1.5 text-[11px] text-magy-muted">
              <span>
                {t('task.subtasks.done', {
                  done: task.subtasks.filter((st) => st.isCompleted).length,
                  total: task.subtasks.length,
                })}
              </span>
              <span>
                {Math.round(
                  (task.subtasks.filter((st) => st.isCompleted).length / task.subtasks.length) * 100
                )}
                %
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-magy-surface-2 overflow-hidden mb-3">
              <div
                className="h-full rounded-full bg-magy-teal-primary transition-all"
                style={{
                  width: `${Math.round(
                    (task.subtasks.filter((st) => st.isCompleted).length / task.subtasks.length) * 100
                  )}%`,
                }}
              />
            </div>
            <div className="pl-6 flex flex-col gap-2 border-l-2 border-magy-violet-primary/30">
            {task.subtasks.map((st, index) => {
              const isLocked =
                index > 0 && !task.subtasks[index - 1].isCompleted && !st.isCompleted;
              const canMoveUp = index > 0;
              const canMoveDown = index < task.subtasks.length - 1;

              return (
                <div
                  key={st.id}
                  draggable
                  onDragStart={() => {
                    draggedSubtaskId.current = st.id;
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                  }}
                  onDrop={() => {
                    if (draggedSubtaskId.current && draggedSubtaskId.current !== st.id) {
                      moveSubtaskToIndex(task.id, draggedSubtaskId.current, index);
                    }
                    draggedSubtaskId.current = null;
                  }}
                  className="flex items-center gap-2 rounded-md hover:bg-magy-surface-hover/40 px-1 -mx-1 cursor-grab active:cursor-grabbing transition-colors duration-200"
                >
                  <GripVerticalIcon className="size-4 shrink-0 text-magy-muted" />
                  <Checkbox
                    checked={st.isCompleted}
                    disabled={isLocked}
                    onCheckedChange={() => toggleSubtask(task.id, st.id)}
                    className="border-magy-teal-primary! data-[state=checked]:bg-magy-teal-primary!"
                  />
                  <span
                    className={`text-sm font-body flex-1 ${st.isCompleted
                        ? 'line-through text-magy-muted'
                        : isLocked
                          ? 'text-magy-muted cursor-not-allowed'
                          : 'text-magy-text'
                      }`}
                  >
                    {t('task.step', { n: st.order })}: {st.title}{' '}
                    {isLocked && t('task.locked')}
                  </span>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      disabled={!canMoveUp}
                      onClick={() => moveSubtask(task.id, st.id, 'up')}
                      aria-label={t('task.subtask.moveUp.aria', { title: st.title })}
                      className="text-magy-muted hover:text-magy-lime-text disabled:opacity-30"
                    >
                      <ArrowUpIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      disabled={!canMoveDown}
                      onClick={() => moveSubtask(task.id, st.id, 'down')}
                      aria-label={t('task.subtask.moveDown.aria', { title: st.title })}
                      className="text-magy-muted hover:text-magy-lime-text disabled:opacity-30"
                    >
                      <ArrowDownIcon />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        )}

        {task.postponeCount >= postponeThreshold && !task.isCompleted && !task.decomposeHintDismissed && (
          <div className="mt-4 p-3 bg-magy-warning/10 border border-magy-warning rounded-lg text-xs text-magy-warning-text">
            <div className="flex items-center justify-between gap-2">
              <span>{t('task.decompose.hint', { count: task.postponeCount })}</span>
              <button
                type="button"
                onClick={() => dismissDecomposeHint(task.id)}
                aria-label={t('task.decompose.dismiss')}
                className="shrink-0 cursor-pointer text-magy-muted hover:text-magy-text"
              >
                <XIcon size={14} />
              </button>
            </div>
            <div className="mt-2">
              <Button size="sm" className="bg-magy-warning! text-magy-dark-bg! font-bold hover:bg-yellow-400!">
                {t('task.decompose.button')}
              </Button>
            </div>
          </div>
        )}

        <div className="mt-3 flex justify-end gap-2">
          {task.type === 'HABIT' && !task.isCompleted && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => skipTask(task.id)}
              aria-label={t('task.skip')}
              className="text-magy-muted hover:text-magy-warning-text"
            >
              <SkipForwardIcon className="size-4" />
              {t('task.skip')}
            </Button>
          )}
          <Popover open={postponeOpen} onOpenChange={setPostponeOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="text-magy-muted hover:text-magy-lime-text"
              >
                {t('task.postpone')}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 bg-magy-surface border border-magy-border text-magy-text">
              <div className="flex flex-col gap-1">
                <p className="text-xs text-magy-muted mb-1">{t('task.postponeTo')}</p>
                {QUICK_POSTPONE_OPTIONS.map((option) => (
                  <Button
                    key={option.labelKey}
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      postponeTask(task.id, toDateString(addDays(new Date(), option.days)));
                      setPostponeOpen(false);
                    }}
                    className="justify-start w-full text-magy-text hover:text-magy-lime-text hover:bg-magy-surface-hover"
                  >
                    {t(option.labelKey)}
                  </Button>
                ))}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    postponeTask(task.id, undefined);
                    setPostponeOpen(false);
                  }}
                  className="justify-start w-full text-magy-violet-secondary-text hover:text-magy-text hover:bg-magy-surface-hover"
                >
                  {t('task.postpone.unscheduled')}
                </Button>
                <div className="my-2 h-px bg-magy-border" />
                <Calendar
                  mode="single"
                  onSelect={(date) => {
                    if (date) {
                      postponeTask(task.id, toDateString(date));
                      setPostponeOpen(false);
                    }
                  }}
                />
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </CardContent>

    </Card>
  );
};
