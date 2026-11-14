import React from 'react';
import type { Task } from '../types';
import { HabitSeriesCard } from './HabitSeriesCard';
import { TaskCard } from './TaskCard';

// #region Component

export const TaskListCard: React.FC<{ task: Task }> = ({ task }) =>
  task.seriesId ? <HabitSeriesCard task={task} /> : <TaskCard task={task} />;

// #endregion
