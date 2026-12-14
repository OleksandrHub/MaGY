import type { Task } from '../../types';
import { SeriesSwitcher } from '../SeriesSwitcher';
import { useHabitSeries } from '../useHabitSeries';
import { TaskListRow } from './TaskListRow';

export const HabitSeriesRow: React.FC<{ task: Task }> = ({ task }) => {
  const { rows, viewed, setPickedId } = useHabitSeries(task);

  return <TaskListRow task={viewed} switcher={<SeriesSwitcher rows={rows} viewed={viewed} onPick={setPickedId} />} />;
};
