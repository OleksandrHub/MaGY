import React, { useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import type { TaskType, TaskPriority, HabitRule } from '../types';
import { toDateString, formatDateString } from '../dateUtils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { HabitRuleField } from './HabitRuleField';
import { CalendarIcon } from 'lucide-react';

export const CreateTaskModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TaskType>('ONE_TIME');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [subtasks, setSubtasks] = useState<string[]>(['']);
  const [dueDate, setDueDate] = useState<string | undefined>(undefined);
  const [habitRule, setHabitRule] = useState<HabitRule | undefined>(undefined);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const { addTask } = useTaskStore();

  const handleAddSubtaskInput = () => setSubtasks([...subtasks, '']);

  const handleSubtaskChange = (index: number, value: string) => {
    const updated = [...subtasks];
    updated[index] = value;
    setSubtasks(updated);
  };

  const handleTypeChange = (value: TaskType) => {
    setType(value);
    // Формула повторення потрібна лише для HABIT
    if (value !== 'HABIT') setHabitRule(undefined);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const filteredSubtasks = subtasks.filter((st) => st.trim() !== '');
    addTask(title, type, priority, filteredSubtasks, dueDate, habitRule);

    // Скидаємо форму та закриваємо модалку
    setTitle('');
    setType('ONE_TIME');
    setPriority('MEDIUM');
    setSubtasks(['']);
    setDueDate(undefined);
    setHabitRule(undefined);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="bg-magy-lime-primary text-magy-dark-bg hover:bg-magy-lime-secondary font-body font-bold mb-6">
            + Нова задача
          </Button>
        }
      />

      <DialogContent className="bg-[#1E1E1E] border border-[#333] text-magy-light-text font-body max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-primary">
            Створити задачу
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

          {/* Тип та Пріоритет */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Тип задачі</label>
              <select
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as TaskType)}
                className="w-full bg-[#2C2C2C] border border-[#444] rounded-md p-2 text-sm text-magy-light-text"
              >
                <option value="ONE_TIME">Одноразова</option>
                <option value="EVENT_TRIGGERED">Повторювана (Event)</option>
                <option value="HABIT">Звичка (Habit)</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-400 mb-1 block">Пріоритет</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full bg-[#2C2C2C] border border-[#444] rounded-md p-2 text-sm text-magy-light-text"
              >
                <option value="LOW">Низький</option>
                <option value="MEDIUM">Середній</option>
                <option value="HIGH">Високий</option>
              </select>
            </div>
          </div>

          {/* Формула повторення (лише для HABIT) */}
          {type === 'HABIT' && (
            <HabitRuleField habitRule={habitRule} onChange={setHabitRule} />
          )}

          {/* Дедлайн (кастомний календар) */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Дедлайн (необов'язково)</label>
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

          {/* Послідовні підзадачі */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">
              Підзадачі (послідовні кроки)
            </label>
            {subtasks.map((st, index) => (
              <Input
                key={index}
                value={st}
                onChange={(e) => handleSubtaskChange(index, e.target.value)}
                placeholder={`Крок ${index + 1}`}
                className="bg-[#2C2C2C] border-[#444] text-magy-light-text text-sm mb-2"
              />
            ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleAddSubtaskInput}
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
            Створити задачу
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
