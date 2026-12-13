import React, { useMemo, useState } from 'react';
import { useDashboardStore } from '../store/useDashboardStore';
import type { Task } from '@/modules/tasks/types';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { collapseHabitSeries } from '@/modules/tasks/utils';
import type { Project } from '@/modules/projects/types';
import type { Goal, Note, TaxEntry } from '@/types';
import { useTaskStore } from '@/store/useTaskStore';
import { useAuthStore } from '@/store/useAuthStore';
import { usePomodoroStore } from '@/modules/pomodoro/store/usePomodoroStore';
import {
  MODE_BUTTON_CLASS,
  MODE_LABEL_KEY,
  POMODORO_MODES,
  PomodoroMode,
} from '@/modules/pomodoro/types';
import { formatClock } from '@/modules/pomodoro/utils';
import { nextTaxDeadline } from '@/modules/budget/store/useTaxStore';
import { useTaxStore } from '@/modules/budget/store/useTaxStore';
import { useBudgetStore, toUAH, formatMoney } from '@/modules/budget/store/useBudgetStore';
import { weekPlanFact } from '@/modules/analytics/weekPlanFact';
import { formatDuration } from '@/utils/duration';
import { MoneyCurrency, WeeklyMeasure } from '../types';
import { progressOf } from '@/modules/goals/utils';
import { useTeamStore } from '@/modules/team/store/useTeamStore';
import { RoleBadge } from '@/modules/team/components/ProjectMembers';
import { useT } from '@/i18n/useI18nStore';
import { projectProgress } from '@/lib/progress';
import { truncateText } from '@/utils/format';
import {
  addDays,
  currentLocale,
  formatShortDateString,
  parseDateString,
  startOfWeekDateString,
  toDateString,
  todayDateString,
} from '@/modules/tasks/dateUtils';
import { PROJECT_COLOR_HEX, useProjectStore } from '@/modules/projects/store/useProjectStore';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { SegmentedControl } from '@/modules/calendar/components/SegmentedControl';
import { MONTH_KEYS, NOTE_DOT_CLASS, activeDays } from './widgetShared';
import {
  TimerIcon,
  PlayIcon,
  PauseIcon,
  RotateCcwIcon,
  CalendarPlusIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CheckCircle2Icon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDashboardOptions } from '../useDashboardOptions';

// #region Types

interface ProjectsWidgetProps {
  projects: Project[];
  tasks: Task[];
  onNavigateProjects?: () => void;
  onPickProjects?: () => void;
}

interface InboxWidgetProps {
  tasks: Task[];
  onNavigateTasks?: () => void;
}

interface NotesWidgetProps {
  notes: Note[];
  onNavigateNotes?: () => void;
}

interface GoalsWidgetProps {
  goals: Goal[];
  tasks: Task[];
  onNavigateGoals?: () => void;
}

// #endregion

// #region Projects widget

export const ProjectsWidget: React.FC<ProjectsWidgetProps> = ({ projects, tasks, onNavigateProjects, onPickProjects }) => {
  const t = useT();
  const { listRows } = useDashboardOptions();
  const shownProjectIds = useDashboardStore((state) => state.shownProjectIds);
  const active = projects.filter((p) => !p.isArchived);
  const picked = active.filter((project) => shownProjectIds.includes(project.id));
  const visible = picked.length > 0 ? picked : active.slice(0, listRows);

  return (
    <div className="flex flex-col gap-3">
      {active.length === 0 ? (
        <p className="text-sm text-magy-muted py-2">{t('dashboard.projects.empty')}</p>
      ) : (
        visible.map((project) => {
          const projectTasks = tasks.filter((task) => getTaskProjectIds(task).includes(project.id));
          const progress = projectProgress(projectTasks);
          const remaining = collapseHabitSeries(projectTasks).filter((task) => !task.isCompleted).length;
          const hex = PROJECT_COLOR_HEX[project.color];
          return (
            <Button
              key={project.id}
              variant="ghost"
              onClick={onNavigateProjects}
              className="flex flex-col items-stretch gap-1.5 rounded-lg border border-magy-border bg-magy-surface-2/50 p-3 text-left h-auto font-normal hover:bg-magy-surface-hover"
            >
              <div className="flex items-center gap-2">
                <span>{project.emoji}</span>
                <span className="text-sm font-bold text-magy-text truncate flex-1" title={project.name}>
                  {truncateText(project.name)}
                </span>
                <span className="text-xs text-magy-muted shrink-0">
                  {t('dashboard.projects.remaining', { n: remaining })}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-magy-surface-2 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${progress}%`, backgroundColor: hex }}
                />
              </div>
            </Button>
          );
        })
      )}
      {active.length > 0 && onPickProjects && (
        <Button
          variant="link"
          size="sm"
          onClick={onPickProjects}
          className="self-start h-auto p-0 text-xs text-magy-muted hover:text-magy-lime-text"
        >
          {t('dashboard.projects.pick')} →
        </Button>
      )}
    </div>
  );
};

// #endregion

// #region Pomodoro mini widget

export const PomodoroWidget: React.FC = () => {
  const t = useT();
  const { mode, running, secondsLeft, start, pause, reset, switchMode } = usePomodoroStore();

  const modeBg = MODE_BUTTON_CLASS[mode];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span
          className={cn(
            'text-4xl font-heading tabular-nums leading-none',
            mode === PomodoroMode.Focus
              ? 'text-magy-lime-text'
              : mode === PomodoroMode.ShortBreak
                ? 'text-magy-teal-text'
                : 'text-magy-violet-text'
          )}
        >
          {formatClock(secondsLeft)}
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

      <SegmentedControl
        options={POMODORO_MODES.map((m) => ({ value: m, labelKey: MODE_LABEL_KEY[m] }))}
        value={mode}
        onChange={switchMode}
        activeClassName={modeBg}
        size="xs"
        stretch
      />
    </div>
  );
};

// #endregion

// #region Weekly progress

export const WeeklyWidget: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
  const t = useT();
  const { weeklyMeasure, weeklyShowFocus } = useDashboardOptions();
  const projects = useProjectStore((state) => state.projects);
  const byHours = weeklyMeasure === WeeklyMeasure.Hours;

  const stats = useMemo(() => {
    const weekStart = startOfWeekDateString();

    // Tasks whose due date falls within this week (Mon–Sun).
    const weekEnd = toDateString(addDays(parseDateString(weekStart), 6));
    const dueThisWeek = tasks.filter(
      (task) =>
        task.dueDate && task.dueDate >= weekStart && task.dueDate <= weekEnd && !task.isCompleted
    ).length;
    // Tasks completed during this week (by completion date).
    const doneThisWeek = tasks.filter(
      (task) => task.isCompleted && task.completedAt && task.completedAt >= weekStart
    ).length;
    const total = dueThisWeek + doneThisWeek;
    const hours = weekPlanFact(tasks, projects, weekStart).total;
    const percent = byHours
      ? hours.plannedMinutes === 0 ? 0 : Math.min(100, Math.round((hours.actualMinutes / hours.plannedMinutes) * 100))
      : total === 0 ? 0 : Math.round((doneThisWeek / total) * 100);

    // Focus minutes logged this week via Pomodoro.
    const focusMinutes = tasks.reduce((sum, task) => {
      (task.timeLog ?? []).forEach((entry) => {
        const day = String(entry.at).slice(0, 10);
        if (day >= weekStart) sum += entry.minutes;
      });
      return sum;
    }, 0);

    return { percent, doneThisWeek, total, focusMinutes, hours };
  }, [tasks, projects, byHours]);

  const barColor =
    stats.percent >= 80 ? 'bg-magy-teal-primary' : stats.percent >= 40 ? 'bg-magy-lime-primary' : 'bg-magy-violet-primary';

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end justify-between gap-3">
        <span className="text-3xl font-heading text-magy-lime-text">{stats.percent}%</span>
        <span className="text-xs text-magy-muted text-right">
          {byHours
            ? t('dashboard.weekly.hours', { done: formatDuration(stats.hours.actualMinutes), total: formatDuration(stats.hours.plannedMinutes) })
            : t('dashboard.weekly.done', { done: stats.doneThisWeek, total: stats.total })}
        </span>
      </div>
      <div className="h-2 rounded-full bg-magy-surface-2 overflow-hidden">
        <div className={cn('h-full rounded-full transition-all duration-500', barColor)} style={{ width: `${stats.percent}%` }} />
      </div>
      {weeklyShowFocus && (
        <p className="text-xs text-magy-muted mt-1">
          <TimerIcon className="size-3 inline mr-1 text-magy-teal-primary" />
          {t('dashboard.weekly.focus', { hours: (stats.focusMinutes / 60).toFixed(1) })}
        </p>
      )}
    </div>
  );
};

// #endregion

// #region Unscheduled inbox

export const InboxWidget: React.FC<InboxWidgetProps> = ({ tasks, onNavigateTasks }) => {
  const t = useT();
  const { listRows } = useDashboardOptions();
  const postponeTask = useTaskStore((state) => state.postponeTask);
  const unscheduled = tasks.filter((task) => !task.isCompleted && !task.dueDate).slice(0, listRows);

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
            <span className="flex-1 text-sm text-magy-text truncate min-w-0" title={task.title}>
            {truncateText(task.title)}
          </span>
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
        <Button
          variant="link"
          size="sm"
          onClick={onNavigateTasks}
          className="self-start text-xs text-magy-teal-text h-auto p-0 mt-1"
        >
          {t('dashboard.inbox.more')} →
        </Button>
      )}
    </div>
  );
};

// #endregion

// #region Recent notes

export const NotesWidget: React.FC<NotesWidgetProps> = ({ notes, onNavigateNotes }) => {
  const t = useT();
  const { listRows } = useDashboardOptions();
  const recent = useMemo(
    () =>
      [...notes]
        .sort((a, b) => {
          if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
          return b.updatedAt.localeCompare(a.updatedAt);
        })
        .slice(0, listRows),
    [notes, listRows]
  );

  if (recent.length === 0) {
    return <p className="text-sm text-magy-muted py-2">{t('dashboard.notes.empty')}</p>;
  }

  return (
    <div className="flex flex-col gap-1.5">
      {recent.map((note) => (
        <Button
          key={note.id}
          variant="ghost"
          onClick={onNavigateNotes}
          className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left h-auto font-normal hover:bg-magy-surface-hover"
        >
          <span className={cn('size-2.5 rounded-full shrink-0', NOTE_DOT_CLASS[note.color ?? 'default'])} />
          <span className="flex-1 min-w-0">
            <span className="block text-sm text-magy-text truncate">
              {note.pinned && '📌 '}
              {truncateText(note.title || t('notes.untitled'))}
            </span>
            <span className="block text-xs text-magy-muted truncate">
              {note.contentMd.replace(/[#*`>[\]]/g, '').slice(0, 60)}
            </span>
          </span>
        </Button>
      ))}
    </div>
  );
};

// #endregion

// #region Mini calendar

export const MiniCalendarWidget: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
  const t = useT();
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

  const monthLabel = cursor.toLocaleDateString(currentLocale(), {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={() => shiftMonth(-1)}
          aria-label={t('calendar.prev')}
          className="text-magy-muted hover:text-magy-lime-text"
        >
          <ChevronLeftIcon className="size-4" />
        </Button>
        <span className="text-sm font-heading text-magy-text capitalize">{monthLabel}</span>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={() => shiftMonth(1)}
          aria-label={t('calendar.next')}
          className="text-magy-muted hover:text-magy-lime-text"
        >
          <ChevronRightIcon className="size-4" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {weekLabels.map((key) => (
          <span key={key} className="text-[0.6875rem] text-magy-muted py-0.5">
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

// #endregion

// #region Money widget

export const MoneyWidget: React.FC<{ onNavigateBudget?: () => void }> = ({ onNavigateBudget }) => {
  const t = useT();
  const wallets = useBudgetStore((state) => state.wallets);
  const transactions = useBudgetStore((state) => state.transactions);
  const rates = useBudgetStore((state) => state.rates);
  const { hideMoney, moneyCurrency } = useDashboardOptions();
  const [isRevealed, setIsRevealed] = useState(false);
  const isHidden = hideMoney && !isRevealed;
  const show = (uah: number) => formatMoney(Math.round(moneyCurrency === MoneyCurrency.UAH ? uah : uah / (rates[moneyCurrency] ?? 1)), moneyCurrency);
  const hiddenClass = isHidden ? 'blur-sm select-none cursor-pointer' : '';
  const reveal = () => hideMoney && setIsRevealed(!isRevealed);

  // Total assets in UAH (hot + cold).
  const total = wallets.reduce((sum, wallet) => sum + toUAH(wallet.currentBalance, wallet.currency, rates), 0);

  // Income/expenses of the current week (Mon–Sun) in UAH.
  const stats = useMemo(() => {
    const weekStart = startOfWeekDateString();
    let income = 0;
    let expenses = 0;
    transactions.forEach((tx) => {
      if (tx.at.slice(0, 10) < weekStart) return;
      const uah = toUAH(Math.abs(tx.amount), wallets.find((wallet) => wallet.id === tx.walletId)?.currency ?? 'UAH', rates);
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
          <p className="text-[0.6875rem] uppercase text-magy-muted">{t('dashboard.money.balance')}</p>
          <p onClick={reveal} title={hideMoney ? t('dashboard.money.reveal') : undefined} className={cn('text-2xl font-heading text-magy-lime-text', hiddenClass)}>{show(total)}</p>
        </div>
        {onNavigateBudget && (
          <Button
            variant="link"
            size="sm"
            onClick={onNavigateBudget}
            className="text-xs text-magy-teal-text h-auto p-0"
          >
            {t('dashboard.money.details')} →
          </Button>
        )}
      </div>
      <div className="flex gap-4">
        <div className="flex-1">
          <p className="text-[0.6875rem] text-magy-muted mb-1">+ {t('dashboard.money.income')}</p>
          <div className="h-1.5 rounded-full bg-magy-surface-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-magy-teal-primary transition-all duration-500"
              style={{ width: `${(stats.income / maxBar) * 100}%` }}
            />
          </div>
          <p onClick={reveal} className={cn('text-xs font-bold text-magy-teal-text mt-1', hiddenClass)}>{show(stats.income)}</p>
        </div>
        <div className="flex-1">
          <p className="text-[0.6875rem] text-magy-muted mb-1">− {t('dashboard.money.expenses')}</p>
          <div className="h-1.5 rounded-full bg-magy-surface-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-magy-error transition-all duration-500"
              style={{ width: `${(stats.expenses / maxBar) * 100}%` }}
            />
          </div>
          <p onClick={reveal} className={cn('text-xs font-bold text-magy-error-text mt-1', hiddenClass)}>{show(stats.expenses)}</p>
        </div>
      </div>
    </div>
  );
};

// #endregion

// #region Tax deadline reminder

export const TaxDeadlineWidget: React.FC<{ entries: TaxEntry[] }> = ({ entries }) => {
  const t = useT();
  const dueDay = useTaxStore((state) => state.config.dueDay);
  const deadline = useMemo(() => nextTaxDeadline(entries, dueDay), [entries, dueDay]);
  const daysLeft = useMemo(() => {
    if (!deadline) return 0;
    const dueAt = new Date(`${deadline.dueDate}T23:59:59`).getTime();
    // eslint-disable-next-line react-hooks/purity -- «days left» is inherently time-dependent; recomputed only when the deadline changes.
    const nowAt = Date.now();
    return Math.ceil((dueAt - nowAt) / 86400000);
  }, [deadline]);

  if (!deadline) {
    return <p className="text-sm text-magy-muted py-2">{t('dashboard.tax.none')}</p>;
  }

  const periodLabel =
    deadline.period === 'QUARTERLY'
      ? `Q${deadline.periodNumber}`
      : t(MONTH_KEYS[(deadline.periodNumber - 1) % 12]);

  const overdue = daysLeft < 0;
  const tone = overdue ? 'text-magy-error-text' : daysLeft <= 7 ? 'text-magy-warning-text' : 'text-magy-lime-text';
  const countdown = overdue
    ? t('dashboard.tax.overdue', { days: Math.abs(daysLeft) })
    : daysLeft === 0
      ? t('dashboard.tax.today')
      : t('dashboard.tax.daysLeft', { days: daysLeft });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold text-magy-text">
          {periodLabel} {deadline.year}
        </span>
        <span className="text-xs text-magy-muted">
          {t('dashboard.tax.due')}: {deadline.dueDate}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className={cn('text-2xl font-heading tabular-nums', tone)}>
          {deadline.amount.toLocaleString('uk-UA', { maximumFractionDigits: 0 })} ₴
        </span>
        <span className={cn('text-sm font-semibold', tone)}>{countdown}</span>
      </div>
    </div>
  );
};

// #endregion

// #region Goals widget

export const GoalsWidget: React.FC<GoalsWidgetProps> = ({ goals, tasks, onNavigateGoals }) => {
  const t = useT();
  const { listRows } = useDashboardOptions();
  const tasksByProject = (projectId: string) =>
    tasks.filter((task) => getTaskProjectIds(task).includes(projectId));

  if (goals.length === 0) {
    return <p className="text-sm text-magy-muted py-2">{t('dashboard.goals.empty')}</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      {goals.slice(0, listRows).map((goal) => {
        const { percent } = progressOf(goal, tasksByProject);
        const milestones = goal.milestones ?? [];
        const doneMilestones = milestones.filter((milestone) => milestone.isCompleted).length;
        return (
          <Button
            key={goal.id}
            variant="ghost"
            onClick={onNavigateGoals}
            className="flex flex-col items-stretch gap-1.5 rounded-lg border border-magy-border bg-magy-surface-2/50 p-3 text-left h-auto font-normal hover:bg-magy-surface-hover"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-magy-text truncate flex-1" title={goal.title}>
                {truncateText(goal.title)}
              </span>
              <span className="text-xs font-bold text-magy-lime-text tabular-nums shrink-0">
                {percent}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-magy-surface-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-magy-lime-primary transition-all duration-300"
                style={{ width: `${percent}%` }}
              />
            </div>
            <div className="flex items-center gap-2 text-xs text-magy-muted">
              {milestones.length > 0 && (
                <span>
                  {t('dashboard.goals.milestones', { done: doneMilestones, total: milestones.length })}
                </span>
              )}
              {goal.targetDate && <span>📅 {formatShortDateString(goal.targetDate)}</span>}
            </div>
          </Button>
        );
      })}
    </div>
  );
};

// #endregion

// #region Habits widget

export const HabitsWidget: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
  const t = useT();
  const { listRows } = useDashboardOptions();
  const toggleTask = useTaskStore((state) => state.toggleTask);
  const today = todayDateString();

  const habits = useMemo(() => {
    const active = collapseHabitSeries(tasks.filter((task) => !task.isArchived)).filter(
      (task) => task.type === 'HABIT' && !task.isCompleted && !task.skipped
    );
    const score = (task: Task) =>
      task.dueDate && task.dueDate < today ? 0 : task.dueDate === today ? 1 : 2;
    return [...active]
      .sort((a, b) => score(a) - score(b) || (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
      .slice(0, listRows);
  }, [tasks, today, listRows]);

  if (habits.length === 0) {
    return <p className="text-sm text-magy-muted py-2">{t('dashboard.habits.empty')}</p>;
  }

  return (
    <div className="flex flex-col gap-1.5">
      {habits.map((task) => (
        <div key={task.id} className="flex items-center gap-2 rounded-md px-1 -mx-1 py-1">
          <Checkbox
            checked={false}
            onCheckedChange={() => toggleTask(task.id)}
            aria-label={task.title}
            className="border-magy-teal-primary! data-[state=checked]:bg-magy-teal-primary! data-[state=checked]:text-magy-dark-bg! shrink-0"
          />
          <span className="flex-1 text-sm text-magy-text truncate min-w-0" title={task.title}>
            {truncateText(task.title)}
          </span>
          <span
            className={cn(
              'text-xs font-bold tabular-nums shrink-0',
              (task.streak ?? 0) > 0 ? 'text-magy-warning-text' : 'text-magy-muted opacity-60'
            )}
          >
            🔥 {task.streak ?? 0}
          </span>
          {task.dueDate && task.dueDate < today && (
            <span className="text-xs text-magy-error-text shrink-0">
              {formatShortDateString(task.dueDate)}
            </span>
          )}
        </div>
      ))}
    </div>
  );
};

// #endregion

// #region Team widget

export const TeamWidget: React.FC<{ onNavigateProjects?: () => void }> = ({ onNavigateProjects }) => {
  const t = useT();
  const { listRows } = useDashboardOptions();
  const authUser = useAuthStore((state) => state.user);
  const sharedProjects = useTeamStore((state) => state.sharedProjects);

  if (sharedProjects.length === 0) {
    return <p className="text-sm text-magy-muted py-2">{t('dashboard.team.empty')}</p>;
  }

  return (
    <div className="flex flex-col gap-1.5">
      {sharedProjects.slice(0, listRows).map((shared) => {
        const myRole = shared.roles[authUser?.uid ?? ''];
        return (
          <Button
            key={shared.id}
            variant="ghost"
            onClick={onNavigateProjects}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left h-auto font-normal hover:bg-magy-surface-hover"
          >
            <span className="text-lg shrink-0">{shared.emoji}</span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm text-magy-text truncate">{shared.name}</span>
              <span className="block text-xs text-magy-muted truncate">
                {t('team.membersCount', { n: shared.members.length })}
              </span>
            </span>
            {myRole && <RoleBadge role={myRole} />}
          </Button>
        );
      })}
    </div>
  );
};

// #endregion
