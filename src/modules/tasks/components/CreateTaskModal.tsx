import React, { useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';
import type { TaskType, TaskPriority, TaskRecurrence } from '../types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon } from 'lucide-react';

const RECURRENCE_OPTIONS: { value: TaskRecurrence; label: string }[] = [
  { value: 'DAILY', label: 'Щодня' },
  { value: 'WEEKLY', label: 'Щотижня' },
  { value: 'MONTHLY', label: 'Щомісяця' },
  { value: 'CUSTOM', label: 'Налаштувати' },
];

const formatDate = (date: Date): string =>
  date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', year: 'numeric' });

const isRecurrentType = (type: TaskType): boolean => type === 'HABIT' || type === 'EVENT_TRIGGERED';

export const CreateTaskModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TaskType>('ONE_TIME');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [subtasks, setSubtasks] = useState<string[]>(['']);
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined);
  const [recurrence, setRecurrence] = useState<TaskRecurrence | undefined>(undefined);

  const { addTask } = useTaskStore();

  const handleAddSubtaskInput = () => setSubtasks([...subtasks, '']);

  const handleSubtaskChange = (index: number, value: string) => {
    const updated = [...subtasks];
    updated[index] = value;
    setSubtasks(updated);
  };

  const handleTypeChange = (value: TaskType) => {
    setType(value);
    // Скидаємо частоту повторення, якщо тип більше не потребує її
    if (!isRecurrentType(value)) setRecurrence(undefined);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const filteredSubtasks = subtasks.filter((st) => st.trim() !== '');
    addTask(
      title,
      type,
      priority,
      filteredSubtasks,
      dueDate,
      isRecurrentType(type) ? recurrence : undefined
    );

    // Скидаємо форму та закриваємо модалку
    setTitle('');
    setType('ONE_TIME');
    setPriority('MEDIUM');
    setSubtasks(['']);
    setDueDate(undefined);
    setRecurrence(undefined);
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

          {/* Частота повторення (лише для HABIT / EVENT_TRIGGERED) */}
          {isRecurrentType(type) && (
            <div>
              <label className="text-xs text-gray-400 mb-1 block">
                Частота повторення
              </label>
              <select
                value={recurrence ?? ''}
                onChange={(e) => setRecurrence(e.target.value as TaskRecurrence | undefined)}
                className="w-full bg-[#2C2C2C] border border-[#444] rounded-md p-2 text-sm text-magy-light-text"
              >
                <option value="">Не обрано</option>
                {RECURRENCE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Дедлайн (кастомний календар) */}
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Дедлайн (необов'язково)</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start bg-[#2C2C2C] border-[#444] text-magy-light-text hover:bg-[#333] hover:text-magy-light-text font-body font-normal"
                >
                  <CalendarIcon className="text-magy-lime-primary" />
                  {dueDate ? formatDate(dueDate) : 'Обрати дату'}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                className="w-auto bg-[#1E1E1E] border border-[#333] text-magy-light-text p-2"
              >
                <Calendar
                  mode="single"
                  selected={dueDate}
                  onSelect={(date) => date && setDueDate(date)}
                  className="bg-transparent"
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
