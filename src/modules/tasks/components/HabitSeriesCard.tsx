import React from 'react';
import { TaskCard } from './TaskCard';
import { SeriesSwitcher } from './SeriesSwitcher';
import { useHabitSeries } from './useHabitSeries';
import type { Task } from '../types';

export const HabitSeriesCard: React.FC<{ task: Task }> = ({ task }) => {
  const { rows, viewed, setPickedId } = useHabitSeries(task);

  return <TaskCard task={viewed} footer={<SeriesSwitcher rows={rows} viewed={viewed} onPick={setPickedId} />} />;
};
