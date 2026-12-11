import React, { useRef, useState } from 'react';
import { useDashboardStore } from './store/useDashboardStore';
import { COLUMN_OPTIONS, DashboardColumns, WIDGET_META, WidgetKey } from './types';
import { MoveDirection } from '@/types/ordering';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useNoteStore } from '@/modules/notes/store/useNoteStore';
import { useTaxStore } from '@/modules/budget/store/useTaxStore';
import { useGoalStore } from '@/modules/goals/store/useGoalStore';
import { useModuleStore } from '@/store/useModulesStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { Masonry } from '@/components/Masonry';
import { TodayWidget } from './components/TodayWidget';
import { SleepMiniWidget } from '@/modules/sleep/components/SleepMiniWidget';
import { SleepDayHint } from '@/modules/sleep/components/SleepDayHint';
import {
  ProjectsWidget,
  PomodoroWidget,
  WeeklyWidget,
  InboxWidget,
  NotesWidget,
  MiniCalendarWidget,
  TaxDeadlineWidget,
  MoneyWidget,
  GoalsWidget,
  HabitsWidget,
  TeamWidget,
} from './components/widgets';
import { WidgetHeaderIcons } from './components/widgetShared';
import { GuidedTip } from '@/components/GuidedTip';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { GripVerticalIcon, PlusIcon, XIcon, Settings2Icon, Maximize2Icon, Minimize2Icon, ArrowUpIcon, ArrowDownIcon, ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

// #region Types

interface DashboardModuleProps {
  onNavigate: (view: string) => void;
}

// #endregion

// #region Component

export const DashboardModule: React.FC<DashboardModuleProps> = ({ onNavigate }) => {
  const t = useT();
  const {
    widgets,
    widths,
    columns,
    setColumns,
    editMode,
    setEditMode,
    toggleWidget,
    toggleWidth,
    moveWidget,
    moveWidgetToIndex,
    pinnedTaskIds,
    pinTask,
    unpinTask,
  } = useDashboardStore();
  const tasks = useTaskStore((state) => state.tasks);
  const projects = useProjectStore((state) => state.projects);
  const notes = useNoteStore((state) => state.notes);
  const taxEntries = useTaxStore((state) => state.entries);
  const goals = useGoalStore((state) => state.goals);
  const modules = useModuleStore((state) => state.modules);
  const guidedMode = useSettingsStore((state) => state.guidedMode);
  const [tipDismissed, setTipDismissed] = useState(false);
  const dragKey = useRef<WidgetKey | null>(null);

  // Widgets whose module is disabled are hidden from the grid too.
  const visibleWidgets = widgets.filter((key) => {
    const dep = WIDGET_META[key].moduleKey;
    return !dep || modules[dep];
  });

  const habitsShown = visibleWidgets.includes(WidgetKey.Habits);

  const goTo = (view: string) => () => onNavigate(view);

  // Wide widgets go first as banners, so the narrow ones pack below without
  // gaps — a wide widget in the middle would break the masonry columns.
  const orderedWidgets = [
    ...visibleWidgets.filter((key) => widths[key]),
    ...visibleWidgets.filter((key) => !widths[key]),
  ];

  // Drag-and-drop: inserts the dragged widget right where the target sits.
  // Dropping onto an earlier widget places it before it, onto a later one —
  // after it (mirroring how lists feel under the cursor). moveWidgetToIndex
  // splices out first, so the target index is already correct in both cases.
  const handleDrop = (targetKey: WidgetKey) => {
    if (dragKey.current && dragKey.current !== targetKey) {
      moveWidgetToIndex(dragKey.current, widgets.indexOf(targetKey));
    }
    dragKey.current = null;
  };

  const renderWidget = (key: WidgetKey) => {
    const wide = widths[key];
    const dep = WIDGET_META[key].moduleKey;
    if (dep && !modules[dep]) return null;

    let content: React.ReactNode = null;
    switch (key) {
      case WidgetKey.Today:
        content = (
          <TodayWidget
            tasks={habitsShown ? tasks.filter((task) => task.type !== 'HABIT') : tasks}
            pinnedTaskIds={pinnedTaskIds}
            onPin={pinTask}
            onUnpin={unpinTask}
            onNavigateTasks={goTo('tasks')}
          />
        );
        break;
      case WidgetKey.Projects:
        content = <ProjectsWidget projects={projects} tasks={tasks} onNavigateProjects={goTo('projects')} />;
        break;
      case WidgetKey.Pomodoro:
        content = <PomodoroWidget />;
        break;
      case WidgetKey.Weekly:
        content = <WeeklyWidget tasks={tasks} />;
        break;
      case WidgetKey.Inbox:
        content = <InboxWidget tasks={tasks} onNavigateTasks={goTo('tasks')} />;
        break;
      case WidgetKey.Notes:
        content = <NotesWidget notes={notes} onNavigateNotes={goTo('notes')} />;
        break;
      case WidgetKey.Calendar:
        content = <MiniCalendarWidget tasks={tasks} />;
        break;
      case WidgetKey.Tax:
        content = <TaxDeadlineWidget entries={taxEntries} />;
        break;
      case WidgetKey.Money:
        content = <MoneyWidget onNavigateBudget={goTo('budget')} />;
        break;
      case WidgetKey.Goals:
        content = <GoalsWidget goals={goals} tasks={tasks} onNavigateGoals={goTo('goals')} />;
        break;
      case WidgetKey.Habits:
        content = <HabitsWidget tasks={tasks} />;
        break;
      case WidgetKey.Team:
        content = <TeamWidget onNavigateProjects={goTo('projects')} />;
        break;
      case WidgetKey.Sleep:
        content = <SleepMiniWidget onOpen={goTo('sleep')} />;
        break;
    }

    return (
      <Card
        key={key}
        draggable={editMode}
        onDragStart={() => {
          dragKey.current = key;
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => handleDrop(key)}
        className={cn(
          'bg-magy-surface border border-magy-border text-magy-text shadow-md',
          editMode && 'cursor-grab active:cursor-grabbing ring-1 ring-magy-violet-primary/30'
        )}
      >
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            {editMode && (
              <GripVerticalIcon className="size-4 text-magy-violet-primary shrink-0" />
            )}
            <CardTitle className="text-sm font-heading flex items-center gap-2 flex-1 text-magy-text">
              {WidgetHeaderIcons[key]}
              {t(WIDGET_META[key].labelKey)}
            </CardTitle>
            {editMode && (
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => toggleWidth(key)}
                  aria-label={t('dashboard.edit.width')}
                  title={t('dashboard.edit.width')}
                  className="text-magy-muted hover:text-magy-lime-text"
                >
                  {wide ? <Minimize2Icon className="size-3.5" /> : <Maximize2Icon className="size-3.5" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => moveWidget(key, MoveDirection.Up)}
                  aria-label={t('dashboard.edit.up')}
                  className="text-magy-muted hover:text-magy-lime-text"
                >
                  <ArrowUpIcon className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => moveWidget(key, MoveDirection.Down)}
                  aria-label={t('dashboard.edit.down')}
                  className="text-magy-muted hover:text-magy-lime-text"
                >
                  <ArrowDownIcon className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => toggleWidget(key)}
                  aria-label={t('dashboard.edit.remove')}
                  className="text-magy-muted hover:text-magy-error-text"
                >
                  <XIcon className="size-3.5" />
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-1">{content}</CardContent>
      </Card>
    );
  };

  // Widgets available in the catalog that are not currently shown.
  const catalog = (Object.keys(WIDGET_META) as WidgetKey[]).filter(
    (key) => !visibleWidgets.includes(key)
  );

  return (
    <div className="font-body">
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <span className="text-2xl">📊</span>
          <h2 className="text-2xl font-heading text-magy-lime-text">{t('dashboard.title')}</h2>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div
            className="flex rounded-lg overflow-hidden border border-magy-border"
            role="group"
            aria-label={t('dashboard.columns.label')}
            title={t('dashboard.columns.label')}
          >
            {COLUMN_OPTIONS.map((option) => (
              <Button
                key={option}
                variant="ghost"
                size="icon-xs"
                onClick={() => setColumns(option)}
                aria-label={`${t('dashboard.columns.label')}: ${option}`}
                aria-pressed={columns === option}
                className={cn(
                  'rounded-none tabular-nums',
                  columns === option
                    ? 'bg-magy-lime-primary! text-magy-dark-bg! font-bold'
                    : 'text-magy-muted hover:text-magy-text'
                )}
              >
                {option}
              </Button>
            ))}
          </div>
          {editMode && catalog.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-magy-surface border-magy-border text-magy-text font-body font-normal"
                  >
                    <PlusIcon className="size-4" />
                    <span className="flex-1 text-left truncate">{t('dashboard.edit.add')}…</span>
                    <ChevronDownIcon className="size-4 shrink-0" />
                  </Button>
                }
              />
              <DropdownMenuContent className="bg-magy-surface border border-magy-border text-magy-text">
                {catalog.map((key) => (
                  <DropdownMenuItem
                    key={key}
                    onClick={() => toggleWidget(key)}
                    className="cursor-pointer"
                  >
                    {t(WIDGET_META[key].labelKey)}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <Button
            onClick={() => setEditMode(!editMode)}
            variant={editMode ? 'default' : 'ghost'}
            size="sm"
            className={editMode ? 'bg-magy-violet-primary! text-magy-dark-bg! font-bold' : 'text-magy-muted hover:text-magy-lime-text'}
          >
            <Settings2Icon className="size-4" />
            {editMode ? t('dashboard.edit.done') : t('dashboard.edit.title')}
          </Button>
        </div>
      </div>

      {guidedMode && !tipDismissed && (
        <GuidedTip messageKey="dashboard.tip" onDismiss={() => setTipDismissed(true)} />
      )}

      <SleepDayHint />

      {visibleWidgets.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <PlusIcon className="size-10 text-magy-violet-primary" />
          <p className="text-magy-muted">{t('dashboard.empty')}</p>
          <Button
            onClick={() => setEditMode(true)}
            className="bg-magy-lime-primary! text-magy-dark-bg! font-bold"
          >
            {t('dashboard.edit.title')}
          </Button>
        </div>
      ) : (
        <Masonry
          maxColumns={columns}
          twoColBreakpoint={1280}
          threeColBreakpoint={columns >= DashboardColumns.Three ? 1280 : 1760}
          fourColBreakpoint={columns >= DashboardColumns.Four ? 1280 : 9999}
          wide={orderedWidgets.map((key) => widths[key])}
        >
          {orderedWidgets.map((key) => renderWidget(key))}
        </Masonry>
      )}
    </div>
  );
};

// #endregion
