import type { Task } from '@/modules/tasks/types';
import type { NoteColor } from '@/types';
import type { WidgetKey } from '../types';
import {
  FolderKanbanIcon,
  TimerIcon,
  BarChart3Icon,
  InboxIcon,
  StickyNoteIcon,
  CalendarDaysIcon,
  ReceiptTextIcon,
  WalletIcon,
  TargetIcon,
  FlameIcon,
  UsersIcon,
  SunIcon,
  MoonIcon,
} from 'lucide-react';

// #region Constants

export const NOTE_DOT_CLASS: Record<NoteColor, string> = {
  lime: 'bg-lime-900',
  violet: 'bg-violet-900',
  teal: 'bg-teal-900',
  warning: 'bg-yellow-900',
  rose: 'bg-rose-900',
  default: 'bg-magy-surface-2',
};

export const MONTH_KEYS = [
  'month.jan',
  'month.feb',
  'month.mar',
  'month.apr',
  'month.may',
  'month.jun',
  'month.jul',
  'month.aug',
  'month.sep',
  'month.oct',
  'month.nov',
  'month.dec',
] as const;

export const WidgetHeaderIcons: Record<WidgetKey, React.ReactNode> = {
  today: <SunIcon className="size-4 text-magy-lime-text" />,
  projects: <FolderKanbanIcon className="size-4 text-magy-violet-text" />,
  pomodoro: <TimerIcon className="size-4 text-magy-teal-text" />,
  weekly: <BarChart3Icon className="size-4 text-magy-lime-text" />,
  inbox: <InboxIcon className="size-4 text-magy-violet-text" />,
  notes: <StickyNoteIcon className="size-4 text-magy-teal-text" />,
  calendar: <CalendarDaysIcon className="size-4 text-magy-lime-text" />,
  tax: <ReceiptTextIcon className="size-4 text-magy-violet-text" />,
  money: <WalletIcon className="size-4 text-magy-lime-text" />,
  goals: <TargetIcon className="size-4 text-magy-violet-text" />,
  habits: <FlameIcon className="size-4 text-magy-teal-text" />,
  team: <UsersIcon className="size-4 text-magy-lime-text" />,
  sleep: <MoonIcon className="size-4 text-magy-violet-text" />,
};

// #endregion

// #region Public API

// Days with active tasks, to draw dots on the mini calendar.
export const activeDays = (tasks: Task[]): Set<string> => {
  const days = new Set<string>();
  tasks.forEach((task) => {
    if (!task.isCompleted && task.dueDate) days.add(task.dueDate);
  });
  return days;
};

// #endregion
