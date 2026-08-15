import React from 'react';
import { useTaskStore } from '../../store/useTaskStore';
import { TaskCard } from './components/TaskCard';

export const TasksModule: React.FC = () => {
  const { tasks } = useTaskStore();

  return React.createElement(
    'div',
    { className: 'max-w-3xl' },
    React.createElement(
      'h2',
      { className: 'text-2xl font-heading text-magy-lime-primary mb-6' },
      'Задачі та Підзадачі',
    ),
    tasks.length === 0
      ? React.createElement('p', { className: 'text-gray-400' }, 'Список задач порожній.')
      : tasks.map((task) => React.createElement(TaskCard, { key: task.id, task })),
  );
};