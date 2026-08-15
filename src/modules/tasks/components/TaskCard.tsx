import React, { useState } from 'react';
import type { Task } from '../types';
import { useTaskStore } from '@/store/useTaskStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { addDays, toDateString, todayDateString, formatShortDateString } from '../dateUtils';
import { habitRuleLabel } from '../habitRule';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowUpIcon, ArrowDownIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { EditTaskModal } from './EditTaskModal';
import { DeleteTaskDialog } from './DeleteTaskDialog';
import { EventCompleteDialog } from './EventCompleteDialog';

const QUICK_POSTPONE_OPTIONS: { label: string; days: number }[] = [
  { label: 'Завтра', days: 1 },
  { label: 'Через 3 дні', days: 3 },
  { label: 'Наступного тижня', days: 7 },
];

interface TaskCardProps {
  task: Task;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task }) => {
  const { toggleTask, toggleSubtask, postponeTask, moveSubtask } = useTaskStore();
  const postponeThreshold = useSettingsStore((state) => state.postponeThreshold);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [postponeOpen, setPostponeOpen] = useState(false);
  const [eventCompleteOpen, setEventCompleteOpen] = useState(false);

  const today = todayDateString();
  const isOverdue = task.dueDate ? task.dueDate < today : false;
  const isDueToday = task.dueDate === today;

  const handleToggle = () => {
    if (task.type === 'EVENT_TRIGGERED' && !task.isCompleted) {
      // Подія виконана — відкриваємо діалог вибору наступної дати
      setEventCompleteOpen(true);
      return;
    }
    toggleTask(task.id);
  };

  return (
    <Card className="bg-magy-surface border border-magy-border text-magy-text mb-4 shadow-md">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="flex items-center gap-3 min-w-0">
          <Checkbox
            checked={task.isCompleted}
            onCheckedChange={handleToggle}
            className="border-magy-violet-primary data-[state=checked]:bg-magy-lime-primary data-[state=checked]:text-magy-dark-bg"
          />
          <CardTitle
            className={`text-lg font-body break-words ${task.isCompleted ? 'line-through text-magy-muted' : 'text-magy-text'
              }`}
          >
            {task.title}
          </CardTitle>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {task.dueDate && (
            <Badge
              className={
                !task.isCompleted && isOverdue
                  ? 'bg-magy-error text-magy-dark-bg font-bold'
                  : !task.isCompleted && isDueToday
                    ? 'bg-magy-lime-primary text-magy-dark-bg font-bold'
                    : 'bg-magy-surface-2 text-magy-muted border border-magy-violet-primary/40'
              }
            >
              {isOverdue && !task.isCompleted ? '⚠️ ' : ''}
              {isDueToday && !task.isCompleted ? 'Сьогодні · ' : ''}
              {formatShortDateString(task.dueDate)}
            </Badge>
          )}
          {task.habitRule && (
            <Badge className="bg-magy-teal-primary text-magy-dark-bg font-bold max-w-[150px] truncate">
              {habitRuleLabel(task.habitRule)}
            </Badge>
          )}
          <Badge className="bg-magy-violet-primary text-magy-dark-bg font-bold">
            {task.type}
          </Badge>
          {task.priority === 'HIGH' && (
            <Badge className="bg-magy-error text-magy-dark-bg">HIGH</Badge>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setEditOpen(true)}
            aria-label="Редагувати задачу"
            className="text-magy-muted hover:text-magy-lime-text"
          >
            <PencilIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setDeleteOpen(true)}
            aria-label="Видалити задачу"
            className="text-magy-muted hover:text-magy-error-text"
          >
            <Trash2Icon />
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {/* Послідовні підзадачі */}
        {task.subtasks.length > 0 && (
          <div className="mt-3 pl-6 flex flex-col gap-2 border-l-2 border-magy-violet-primary/30">
            {task.subtasks.map((st, index) => {
              const isLocked =
                index > 0 && !task.subtasks[index - 1].isCompleted && !st.isCompleted;
              const canMoveUp = index > 0;
              const canMoveDown = index < task.subtasks.length - 1;

              return (
                <div key={st.id} className="flex items-center gap-2">
                  <Checkbox
                    checked={st.isCompleted}
                    disabled={isLocked}
                    onCheckedChange={() => toggleSubtask(task.id, st.id)}
                    className="border-magy-teal-primary data-[state=checked]:bg-magy-teal-primary"
                  />
                  <span                      className={`text-sm font-body flex-1 ${st.isCompleted
                        ? 'line-through text-magy-muted'
                        : isLocked
                          ? 'text-magy-muted cursor-not-allowed'
                          : 'text-magy-text'
                      }`}
                  >
                    Крок {st.order}: {st.title} {isLocked && '🔒 (Заблоковано)'}
                  </span>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      disabled={!canMoveUp}
                      onClick={() => moveSubtask(task.id, st.id, 'up')}
                      aria-label={`Перемістити крок «${st.title}» вище`}
                      className="text-magy-muted hover:text-magy-lime-text disabled:opacity-30"
                    >
                      <ArrowUpIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      disabled={!canMoveDown}
                      onClick={() => moveSubtask(task.id, st.id, 'down')}
                      aria-label={`Перемістити крок «${st.title}» нижче`}
                      className="text-magy-muted hover:text-magy-lime-text disabled:opacity-30"
                    >
                      <ArrowDownIcon />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {task.postponeCount >= postponeThreshold && !task.isCompleted && (
          <div className="mt-4 p-3 bg-magy-warning/10 border border-magy-warning rounded-lg text-xs text-magy-warning-text flex items-center justify-between">
            <span>💡 Цю задачу відкладено {task.postponeCount} рази. Розбити її на дрібніші кроки?</span>
            <Button size="sm" className="bg-magy-warning text-magy-dark-bg font-bold hover:bg-yellow-400">
              Декомпозувати
            </Button>
          </div>
        )}

        <div className="mt-3 flex justify-end gap-2">
          <Popover open={postponeOpen} onOpenChange={setPostponeOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="text-magy-muted hover:text-magy-lime-text"
              >
                Відкласти на дату
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 bg-magy-surface border border-magy-border text-magy-text">
              <div className="flex flex-col gap-1">
                <p className="text-xs text-magy-muted mb-1">Перенести задачу на:</p>
                {QUICK_POSTPONE_OPTIONS.map((option) => (
                  <Button
                    key={option.label}
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      postponeTask(task.id, toDateString(addDays(new Date(), option.days)));
                      setPostponeOpen(false);
                    }}
                    className="justify-start w-full text-magy-text hover:text-magy-lime-text hover:bg-magy-surface-hover"
                  >
                    {option.label}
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
                  Перенести в незаплановані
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

      <EditTaskModal task={task} open={editOpen} onOpenChange={setEditOpen} />
      <DeleteTaskDialog task={task} open={deleteOpen} onOpenChange={setDeleteOpen} />
      <EventCompleteDialog task={task} open={eventCompleteOpen} onOpenChange={setEventCompleteOpen} />
    </Card>
  );
};
