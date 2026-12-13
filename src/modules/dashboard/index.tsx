import React, { useState } from 'react';
import { useDashboardStore } from './store/useDashboardStore';
import { DashboardColumns, DashboardDensity, WIDGET_META, WidgetKey } from './types';
import { DASHBOARD_CUSTOMIZATION } from './customization';
import { useEmptyWidgets } from './emptyWidgets';
import { useCustomization } from '@/hooks/useCustomization';
import { openModuleSettings } from '@/utils/settingsLink';
import { useTaskStore } from '@/store/useTaskStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useNoteStore } from '@/modules/notes/store/useNoteStore';
import { useTaxStore } from '@/modules/budget/store/useTaxStore';
import { useGoalStore } from '@/modules/goals/store/useGoalStore';
import { useModuleStore } from '@/store/useModulesStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { WidgetColumns } from './components/WidgetColumns';
import { shortestColumn, splitIntoColumns } from './layout';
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
import { MODULE_WIDGETS } from './components/moduleWidgetRegistry';
import { GuidedTip } from '@/components/GuidedTip';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SlidersHorizontalIcon, GripVerticalIcon, PlusIcon, XIcon, CheckIcon, PencilIcon, ChevronDownIcon } from 'lucide-react';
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
    placement,
    editMode,
    setEditMode,
    toggleWidget,
    placeWidget,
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

  // Widgets whose module is disabled are hidden from the grid too.
  const { values } = useCustomization(DASHBOARD_CUSTOMIZATION);
  const columns = values.columns as DashboardColumns;
  const isCompact = values.density === DashboardDensity.Compact;
  const emptyWidgets = useEmptyWidgets({ tasks, projects, notes, goals, taxEntries });

  const enabledWidgets = widgets.filter((key) => {
    const dep = WIDGET_META[key].moduleKey;
    return !dep || modules[dep];
  });
  const visibleWidgets = values.hideEmptyWidgets && !editMode ? enabledWidgets.filter((key) => !emptyWidgets.has(key)) : enabledWidgets;

  const habitsShown = visibleWidgets.includes(WidgetKey.Habits);

  const goTo = (view: string) => () => onNavigate(view);


  const renderWidget = (key: WidgetKey) => {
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
        content = <ProjectsWidget
            projects={projects}
            tasks={tasks}
            onNavigateProjects={goTo('projects')}
            onPickProjects={() => openModuleSettings('dashboard', onNavigate)}
          />;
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
      default: {
        const moduleWidget = MODULE_WIDGETS[key];
        if (moduleWidget) content = <moduleWidget.component onOpen={goTo(moduleWidget.view)} />;
      }
    }

    return (
      <Card
        key={key}
        className={cn(
          'bg-magy-surface border border-magy-border text-magy-text shadow-md',
          editMode && 'ring-1 ring-magy-violet-primary/30'
        )}
      >
        <CardHeader className={cn(isCompact ? 'px-4 pt-3 pb-1' : 'pb-2')}>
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
        <CardContent className={cn(isCompact ? 'px-4 pt-0 pb-3' : 'pt-1')}>{content}</CardContent>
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
                    onClick={() => placeWidget(key, shortestColumn(splitIntoColumns(widgets, placement, columns)), null)}
                    className="cursor-pointer"
                  >
                    {t(WIDGET_META[key].labelKey)}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {editMode && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openModuleSettings('dashboard', onNavigate)}
              className="text-magy-muted hover:text-magy-lime-text"
            >
              <SlidersHorizontalIcon className="size-4" />
              {t('dashboard.edit.more')}
            </Button>
          )}
          <Button
            onClick={() => setEditMode(!editMode)}
            variant={editMode ? 'default' : 'ghost'}
            size="sm"
            className={editMode ? 'bg-magy-violet-primary! text-magy-dark-bg! font-bold' : 'text-magy-muted hover:text-magy-lime-text'}
          >
            {editMode ? <CheckIcon className="size-4" /> : <PencilIcon className="size-4" />}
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
        <WidgetColumns
          widgets={visibleWidgets}
          placement={placement}
          maxColumns={columns}
          editMode={editMode}
          renderWidget={renderWidget}
          onPlace={placeWidget}
        />
      )}
    </div>
  );
};

// #endregion
