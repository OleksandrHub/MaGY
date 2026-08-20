import React, { useMemo, useState } from 'react';
import type { Task } from '@/modules/tasks/types';
import { getTaskProjectIds } from '@/modules/tasks/types';
import type { Project } from '@/modules/projects/types';
import type { Note } from '@/types';
import { useTaskStore } from '@/store/useTaskStore';
import { usePomodoroStore, type PomodoroMode } from '@/modules/pomodoro/store/usePomodoroStore';
import { nextTaxDeadline } from '@/modules/budget/store/useTaxStore';
import { useTaxStore } from '@/modules/budget/store/useTaxStore';
import { useBudgetStore, toUAH, formatUAH } from '@/modules/budget/store/useBudgetStore';
import { useI18nStore, useT } from '@/i18n/useI18nStore';
import { projectProgress } from '@/lib/progress';
import { addDays, toDateString, todayDateString } from '@/modules/tasks/dateUtils';
import { PROJECT_COLOR_HEX } from '@/modules/projects/store/useProjectStore';
import { Button } from '@/components/ui/button';
import {
  FolderKanbanIcon,
  TimerIcon,
  BarChart3Icon,
  InboxIcon,
  StickyNoteIcon,
  CalendarDaysIcon,
  PlayIcon,
  PauseIcon,
  RotateCcwIcon,
  CalendarPlusIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CheckCircle2Icon,
  SunIcon,
  ReceiptTextIcon,
  WalletIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Projects widget                                                     */
/* ------------------------------------------------------------------ */

interface ProjectsWidgetProps {
  projects: Project[];
  tasks: Task[];
  onNavigateProjects?: () => void;
}

/** Active project cards with progress bars and remaining task counts. */
export const ProjectsWidget: React.FC<ProjectsWidgetProps> = ({ projects, tasks, onNavigateProjects }) => {
  const t = useT();
  const active = projects.filter((p) => !p.isArchived);

  return (
    <div className="flex flex-col gap-3">
      {active.length === 0 ? (
        <p className="text-sm text-magy-muted py-2">{t('dashboard.projects.empty')}</p>
      ) : (
        active.slice(0, 4).map((project) => {
          const projectTasks = tasks.filter((task) => getTaskProjectIds(task).includes(project.id));
          const progress = projectProgress(projectTasks);
          const remaining = projectTasks.filter((task) => !task.isCompleted).length;
          const hex = PROJECT_COLOR_HEX[project.color];
          return (
            <button
              key={project.id}
              type="button"
              onClick={onNavigateProjects}
              className="flex flex-col gap-1.5 rounded-lg border border-magy-border bg-magy-surface-2/50 p-3 text-left cursor-pointer hover:border-magy-border hover:bg-magy-surface-hover transition-colors"
            >
              <div className="flex items-center gap-2">
                <span>{project.emoji}</span>
                <span className="text-sm font-bold text-magy-text truncate flex-1">{project.name}</span>
                <span className="text-[11px] text-magy-muted shrink-0">
                  {t('dashboard.projects.remaining', { n: remaining })}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-magy-surface-2 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${progress}%`, backgroundColor: hex }}
                />
              </div>
            </button>
          );
        })
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Pomodoro mini widget                                                */
/* ------------------------------------------------------------------ */

const MINI_MODE_KEYS: Record<PomodoroMode, string> = {
  focus: 'pomodoro.mode.focus',
  shortBreak: 'pomodoro.mode.short',
  longBreak: 'pomodoro.mode.long',
};

/** Quick start/pause timer straight from the dashboard. */
export const PomodoroWidget: React.FC = () => {
  const t = useT();
  const { mode, running, secondsLeft, start, pause, reset, switchMode } = usePomodoroStore();

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  const modeBg =
    mode === 'focus'
      ? 'bg-magy-lime-primary! text-magy-dark-bg!'
      : mode === 'shortBreak'
        ? 'bg-magy-teal-primary! text-magy-dark-bg!'
        : 'bg-magy-violet-primary! text-magy-dark-bg!';

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex rounded-lg overflow-hidden border border-magy-border self-center">
        {(Object.keys(MINI_MODE_KEYS) as PomodoroMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={cn(
              'px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer',
              mode === m ? modeBg : 'bg-magy-surface text-magy-muted hover:text-magy-text'
            )}
          >
            {t(MINI_MODE_KEYS[m])}
          </button>
        ))}
      </div>

      <span className={cn('text-3xl font-heading tabular-nums', mode === 'focus' ? 'text-magy-lime-text' : mode === 'shortBreak' ? 'text-magy-teal-text' : 'text-magy-violet-text')}>
        {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
      </span>

      <div className="flex items-center gap-2">
        <Button
          onClick={() => (running ? pause() : start())}
          size="sm"
          className={modeBg}
          aria-label={running ? t('pomodoro.pause') : t('pomodoro.start')}
        >
          {running ? <PauseIcon className="size-4" /> : <PlayIcon className="size-4" />}
          {running ? t('pomodoro.pause') : t('pomodoro.start')}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={reset}
          aria-label={t('pomodoro.reset')}
          className="text-magy-muted hover:text-magy-text"
        >
          <RotateCcwIcon className="size-4" />
        </Button>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Weekly progress                                                     */
/* ------------------------------------------------------------------ */

/** Percentage of tasks completed this week + focus hours from timeLog. */
export const WeeklyWidget: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
  const t = useT();

  const stats = useMemo(() => {
    const now = new Date();
    const monday = addDays(now, 1 - ((now.getDay() + 6) % 7)); // Monday of this week
    const weekStart = toDateString(monday);

    /** Tasks whose due date falls within this week (Mon–Sun). */
    const dueThisWeek = tasks.filter(
      (task) => task.dueDate && task.dueDate >= weekStart && !task.isCompleted
    ).length;
    /** Tasks completed during this week (by completion date). */
    const doneThisWeek = tasks.filter(
      (task) => task.isCompleted && task.completedAt && task.completedAt >= weekStart
    ).length;
    const total = dueThisWeek + doneThisWeek;
    const percent = total === 0 ? 0 : Math.round((doneThisWeek / total) * 100);

    /** Focus minutes logged this week via Pomodoro. */
    const focusMinutes = tasks.reduce((sum, task) => {
      (task.timeLog ?? []).forEach((entry) => {
        const day = String(entry.at).slice(0, 10);
        if (day >= weekStart) sum += entry.minutes;
      });
      return sum;
    }, 0);

    return { percent, doneThisWeek, total, focusMinutes };
  }, [tasks]);

  const barColor =
    stats.percent >= 80 ? 'bg-magy-teal-primary' : stats.percent >= 40 ? 'bg-magy-lime-primary' : 'bg-magy-violet-primary';

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end justify-between">
        <span className="text-3xl font-heading text-magy-lime-text">{stats.percent}%</span>
        <span className="text-xs text-magy-muted">
          {t('dashboard.weekly.done', { done: stats.doneThisWeek, total: stats.total })}
        </span>
      </div>
      <div className="h-2 rounded-full bg-magy-surface-2 overflow-hidden">
        <div className={cn('h-full rounded-full transition-all duration-500', barColor)} style={{ width: `${stats.percent}%` }} />
      </div>
      <p className="text-xs text-magy-muted mt-1">
        <TimerIcon className="size-3 inline mr-1 text-magy-teal-primary" />
        {t('dashboard.weekly.focus', { hours: (stats.focusMinutes / 60).toFixed(1) })}
      </p>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Unscheduled inbox                                                   */
/* ------------------------------------------------------------------ */

interface InboxWidgetProps {
  tasks: Task[];
  onNavigateTasks?: () => void;
}

/** Tasks without a due date — quick actions: schedule for tomorrow or today. */
export const InboxWidget: React.FC<InboxWidgetProps> = ({ tasks, onNavigateTasks }) => {
  const t = useT();
  const postponeTask = useTaskStore((state) => state.postponeTask);
  const unscheduled = tasks.filter((task) => !task.isCompleted && !task.dueDate).slice(0, 6);

  const schedule = (task: Task, days: number) => {
    postponeTask(task.id, toDateString(addDays(new Date(), days)));
  };

  return (
    <div className="flex flex-col gap-1.5">
      {unscheduled.length === 0 ? (
        <p className="text-sm text-magy-muted py-2">{t('dashboard.inbox.empty')}</p>
      ) : (
        unscheduled.map((task) => (
          <div key={task.id} className="flex items-center gap-2 rounded-md px-1 -mx-1 py-1">
            <span className="flex-1 text-sm text-magy-text truncate min-w-0">{task.title}</span>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => schedule(task, 1)}
              aria-label={t('dashboard.inbox.tomorrow')}
              title={t('dashboard.inbox.tomorrow')}
              className="text-magy-muted hover:text-magy-teal-text shrink-0"
            >
              <CalendarPlusIcon className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => schedule(task, 0)}
              aria-label={t('dashboard.inbox.today')}
              title={t('dashboard.inbox.today')}
              className="text-magy-muted hover:text-magy-lime-text shrink-0"
            >
              <CheckCircle2Icon className="size-3.5" />
            </Button>
          </div>
        ))
      )}
      {unscheduled.length > 0 && onNavigateTasks && (
        <button
          type="button"
          onClick={onNavigateTasks}
          className="self-start text-[11px] text-magy-teal-text hover:underline cursor-pointer mt-1"
        >
          {t('dashboard.inbox.more')} →
        </button>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Recent notes                                                        */
/* ------------------------------------------------------------------ */

interface NotesWidgetProps {
  notes: Note[];
  onNavigateNotes?: () => void;
}

/** Latest (or pinned) notes with a colored accent. */
export const NotesWidget: React.FC<NotesWidgetProps> = ({ notes, onNavigateNotes }) => {
  const t = useT();
  const recent = useMemo(
    () =>
      [...notes]
        .sort((a, b) => {
          if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
          return b.updatedAt.localeCompare(a.updatedAt);
        })
        .slice(0, 5),
    [notes]
  );

  if (recent.length === 0) {
    return <p className="text-sm text-magy-muted py-2">{t('dashboard.notes.empty')}</p>;
  }

  return (
    <div className="flex flex-col gap-1.5">
      {recent.map((note) => (
        <button
          key={note.id}
          type="button"
          onClick={onNavigateNotes}
          className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left cursor-pointer hover:bg-magy-surface-hover transition-colors"
        >
          <span
            className={cn(
              'size-2.5 rounded-full shrink-0',
              note.color === 'lime' && 'bg-lime-900',
              note.color === 'violet' && 'bg-violet-900',
              note.color === 'teal' && 'bg-teal-900',
              note.color === 'warning' && 'bg-yellow-900',
              (!note.color || note.color === 'default') && 'bg-magy-surface-2'
            )}
          />
          <span className="flex-1 min-w-0">
            <span className="block text-sm text-magy-text truncate">
              {note.pinned && '📌 '}
              {note.title || t('notes.untitled')}
            </span>
            <span className="block text-[11px] text-magy-muted truncate">
              {note.contentMd.replace(/[#*`>[\]]/g, '').slice(0, 60)}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Mini calendar                                                       */
/* ------------------------------------------------------------------ */

/** Days with active tasks, to draw dots on the mini calendar. */
const activeDays = (tasks: Task[]): Set<string> => {
  const days = new Set<string>();
  tasks.forEach((task) => {
    if (!task.isCompleted && task.dueDate) days.add(task.dueDate);
  });
  return days;
};

/** Compact month view: today highlighted, dots on days that have tasks. */
export const MiniCalendarWidget: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
  const t = useT();
  const language = useI18nStore((state) => state.language);
  const today = todayDateString();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const dots = useMemo(() => activeDays(tasks), [tasks]);
  const weekLabels = ['weekday.mon', 'weekday.tue', 'weekday.wed', 'weekday.thu', 'weekday.fri', 'weekday.sat', 'weekday.sun'];

  const shiftMonth = (delta: number) =>
    setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1));

  const cells: (string | null)[] = [];
  const firstWeekday = (cursor.getDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(toDateString(new Date(cursor.getFullYear(), cursor.getMonth(), day)));
  }

  const monthLabel = cursor.toLocaleDateString(language === 'en' ? 'en-US' : 'uk-UA', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          aria-label={t('calendar.prev')}
          className="cursor-pointer p-1 text-magy-muted hover:text-magy-lime-text"
        >
          <ChevronLeftIcon className="size-4" />
        </button>
        <span className="text-sm font-heading text-magy-text capitalize">{monthLabel}</span>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          aria-label={t('calendar.next')}
          className="cursor-pointer p-1 text-magy-muted hover:text-magy-lime-text"
        >
          <ChevronRightIcon className="size-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {weekLabels.map((key) => (
          <span key={key} className="text-[10px] text-magy-muted py-0.5">
            {t(key)}
          </span>
        ))}
        {cells.map((date, index) =>
          date === null ? (
            <span key={`empty-${index}`} />
          ) : (
            <span
              key={date}
              className={cn(
                'relative mx-auto flex size-7 items-center justify-center rounded-md text-xs',
                date === today
                  ? 'bg-magy-lime-primary! text-magy-dark-bg! font-bold'
                  : 'text-magy-text'
              )}
            >
              {Number(date.slice(8))}
              {dots.has(date) && date !== today && (
                <span className="absolute bottom-0.5 size-1 rounded-full bg-magy-violet-primary" />
              )}
            </span>
          )
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Money widget (module 9, budget)                                     */
/* ------------------------------------------------------------------ */

/** Total assets + this week's income/expenses with a mini bar summary. */
export const MoneyWidget: React.FC<{ onNavigateBudget?: () => void }> = ({ onNavigateBudget }) => {
  const t = useT();
  const wallets = useBudgetStore((state) => state.wallets);
  const transactions = useBudgetStore((state) => state.transactions);
  const rates = useBudgetStore((state) => state.rates);

  const walletById = (id: string) => wallets.find((wallet) => wallet.id === id);

  /** Total assets in UAH (hot + cold). */
  const total = wallets.reduce((sum, wallet) => sum + toUAH(wallet.currentBalance, wallet.currency, rates), 0);

  /** Income/expenses of the current week (Mon–Sun) in UAH. */
  const stats = useMemo(() => {
    const now = new Date();
    const monday = addDays(now, 1 - ((now.getDay() + 6) % 7));
    const weekStart = toDateString(monday);
    let income = 0;
    let expenses = 0;
    transactions.forEach((tx) => {
      if (tx.at.slice(0, 10) < weekStart) return;
      const uah = toUAH(Math.abs(tx.amount), walletById(tx.walletId)?.currency ?? 'UAH', rates);
      if (tx.amount >= 0) income += uah;
      else expenses += uah;
    });
    return { income: Math.round(income), expenses: Math.round(expenses) };
  }, [transactions, wallets, rates]);

  const maxBar = Math.max(1, stats.income, stats.expenses);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[10px] uppercase text-magy-muted">{t('dashboard.money.balance')}</p>
          <p className="text-2xl font-heading text-magy-lime-text">{formatUAH(Math.round(total))}</p>
        </div>
        {onNavigateBudget && (
          <button
            type="button"
            onClick={onNavigateBudget}
            className="text-[11px] text-magy-teal-text hover:underline cursor-pointer"
          >
            {t('dashboard.money.details')} →
          </button>
        )}
      </div>
      <div className="flex gap-4">
        <div className="flex-1">
          <p className="text-[10px] text-magy-muted mb-1">+ {t('dashboard.money.income')}</p>
          <div className="h-1.5 rounded-full bg-magy-surface-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-magy-teal-primary transition-all duration-500"
              style={{ width: `${(stats.income / maxBar) * 100}%` }}
            />
          </div>
          <p className="text-xs font-bold text-magy-teal-text mt-1">{formatUAH(stats.income)}</p>
        </div>
        <div className="flex-1">
          <p className="text-[10px] text-magy-muted mb-1">− {t('dashboard.money.expenses')}</p>
          <div className="h-1.5 rounded-full bg-magy-surface-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-magy-error transition-all duration-500"
              style={{ width: `${(stats.expenses / maxBar) * 100}%` }}
            />
          </div>
          <p className="text-xs font-bold text-magy-error-text mt-1">{formatUAH(stats.expenses)}</p>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Tax deadline reminder (module 9, tax ledger)                        */
/* ------------------------------------------------------------------ */

/** Next unpaid tax deadline with days remaining, or a hint when all paid. */
export const TaxDeadlineWidget: React.FC<{ entries: import('@/types').TaxEntry[] }> = ({ entries }) => {
  const t = useT();
  const dueDay = useTaxStore((state) => state.config.dueDay);
  const deadline = useMemo(() => nextTaxDeadline(entries, dueDay), [entries, dueDay]);

  if (!deadline) {
    return <p className="text-sm text-magy-muted py-2">{t('dashboard.tax.none')}</p>;
  }

  const periodLabel =
    deadline.period === 'QUARTERLY'
      ? `Q${deadline.periodNumber}`
      : t(
          [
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
          ][(deadline.periodNumber - 1) % 12]
        );

  const daysLeft = Math.ceil(
    (new Date(`${deadline.dueDate}T23:59:59`).getTime() - Date.now()) / 86400000
  );
  const overdue = daysLeft < 0;

  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn(
          'rounded-lg border p-3 flex flex-col gap-1',
          overdue
            ? 'border-magy-error/60 bg-magy-error/10'
            : daysLeft <= 7
              ? 'border-magy-warning/60 bg-magy-warning/10'
              : 'border-magy-border bg-magy-surface-2/50'
        )}
      >
        <div className="flex items-center gap-2">
          <ReceiptTextIcon
            className={cn(
              'size-4',
              overdue ? 'text-magy-error-text' : daysLeft <= 7 ? 'text-magy-warning-text' : 'text-magy-violet-primary'
            )}
          />
          <span className="text-sm font-bold text-magy-text">
            {t('dashboard.tax.deadline')} · {periodLabel} {deadline.year}
          </span>
        </div>
        <p className="text-xs text-magy-muted">
          {t('dashboard.tax.due')}: {deadline.dueDate}
        </p>
        <p
          className={cn(
            'text-sm font-bold',
            overdue ? 'text-magy-error-text' : daysLeft <= 7 ? 'text-magy-warning-text' : 'text-magy-lime-text'
          )}
        >
          {overdue
            ? t('dashboard.tax.overdue', { days: Math.abs(daysLeft) })
            : daysLeft === 0
              ? t('dashboard.tax.today')
              : t('dashboard.tax.daysLeft', { days: daysLeft })}
          {' · '}
          {deadline.amount.toLocaleString('uk-UA', { maximumFractionDigits: 0 })} ₴
        </p>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Widget header icons (shared with the module)                        */
/* ------------------------------------------------------------------ */

export const WidgetHeaderIcons = {
  today: <SunIcon className="size-4 text-magy-lime-text" />,
  projects: <FolderKanbanIcon className="size-4 text-magy-violet-text" />,
  pomodoro: <TimerIcon className="size-4 text-magy-teal-text" />,
  weekly: <BarChart3Icon className="size-4 text-magy-lime-text" />,
  inbox: <InboxIcon className="size-4 text-magy-violet-text" />,
  notes: <StickyNoteIcon className="size-4 text-magy-teal-text" />,
  calendar: <CalendarDaysIcon className="size-4 text-magy-lime-text" />,
  tax: <ReceiptTextIcon className="size-4 text-magy-violet-text" />,
  money: <WalletIcon className="size-4 text-magy-lime-text" />,
};
