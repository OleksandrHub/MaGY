import React, { useState } from 'react';
import type { Task, HabitRule } from '../types';
import { useTaskStore } from '@/store/useTaskStore';
import { toDateString, formatDateString } from '../dateUtils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { HabitRuleField } from './HabitRuleField';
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
  const { updateTask } = useTaskStore();

  const [title, setTitle] = useState(task.title);
  const [dueDate, setDueDate] = useState<string | undefined>(task.dueDate);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [habitRule, setHabitRule] = useState<HabitRule | undefined>(task.habitRule);
  const [subtasks, setSubtasks] = useState<SubtaskDraft[]>(
    task.subtasks.map((st) => ({ id: st.id, title: st.title, isCompleted: st.isCompleted }))
  );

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

    updateTask(task.id, {
      title: title.trim(),
      dueDate,
      subtasks: filteredSubtasks,
      habitRule: task.type === 'HABIT' ? habitRule : undefined,
    });

    onOpenChange(false);
  };

  const handleSubtaskChange = (id: string, value: string) => {
    setSubtasks((prev) => prev.map((st) => (st.id === id ? { ...st, title: value } : st)));
  };

  const handleRemoveSubtask = (id: string) => {
    setSubtasks((prev) => prev.filter((st) => st.id !== id));
  };

  const handleAddSubtask = () => {
    setSubtasks((prev) => [...prev, { id: crypto.randomUUID(), title: '', isCompleted: false }]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#1E1E1E] border border-[#333] text-magy-light-text font-body max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-primary">
            Редагувати задачу
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          {/* Назва задачі */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Назва задачі</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Наприклад: Підготувати звіт за Q3"
              className="bg-[#2C2C2C] border-[#444] text-magy-light-text focus:border-magy-violet-primary"
            />
          </div>

          {/* Формула повторення (лише для HABIT) */}
          {task.type === 'HABIT' && (
            <HabitRuleField habitRule={habitRule} onChange={setHabitRule} />
          )}

          {/* Дедлайн (кастомний календар) */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Дедлайн</label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start bg-[#2C2C2C] border-[#444] text-magy-light-text hover:bg-[#333] hover:text-magy-light-text font-body font-normal"
                >
                  <CalendarIcon className="text-magy-lime-primary" />
                  {dueDate ? formatDateString(dueDate) : 'Обрати дату'}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                className="w-72 bg-[#1E1E1E] border border-[#333] text-magy-light-text p-2"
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
                    className="w-full text-magy-teal-primary hover:text-teal-300"
                  >
                    Очистити дату
                  </Button>
                )}
              </PopoverContent>
            </Popover>
          </div>

          {/* Підзадачі */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">
              Підзадачі (послідовні кроки)
            </label>
            {subtasks.map((st) => (
              <div key={st.id} className="flex items-center gap-2 mb-2">
                <Input
                  value={st.title}
                  onChange={(e) => handleSubtaskChange(st.id, e.target.value)}
                  placeholder="Крок"
                  className="bg-[#2C2C2C] border-[#444] text-magy-light-text text-sm flex-1"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleRemoveSubtask(st.id)}
                  aria-label="Видалити підзадачу"
                  className="text-magy-error hover:text-red-400"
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
              className="text-magy-teal-primary text-xs hover:text-teal-300 p-0 h-auto"
            >
              + Додати крок
            </Button>
          </div>

          {/* Кнопка збереження */}
          <Button
            type="submit"
            className="bg-magy-violet-primary hover:bg-magy-violet-secondary text-magy-dark-bg font-bold mt-2"
          >
            Зберегти зміни
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
