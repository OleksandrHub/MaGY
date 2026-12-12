import { lazy } from 'react';

// #region Views

export const DashboardModule = lazy(() =>
  import('./dashboard').then((m) => ({ default: m.DashboardModule }))
);
export const SettingsModule = lazy(() =>
  import('./settings').then((m) => ({ default: m.SettingsModule }))
);
export const ProjectsModule = lazy(() =>
  import('./projects').then((m) => ({ default: m.ProjectsModule }))
);
export const NotesModule = lazy(() => import('./notes').then((m) => ({ default: m.NotesModule })));
export const CalendarModule = lazy(() =>
  import('./calendar').then((m) => ({ default: m.CalendarModule }))
);
export const PomodoroModule = lazy(() =>
  import('./pomodoro').then((m) => ({ default: m.PomodoroModule }))
);
export const GoalsModule = lazy(() => import('./goals').then((m) => ({ default: m.GoalsModule })));
export const AnalyticsModule = lazy(() =>
  import('./analytics').then((m) => ({ default: m.AnalyticsModule }))
);
export const ReportsModule = lazy(() =>
  import('./reports').then((m) => ({ default: m.ReportsModule }))
);
export const BudgetModule = lazy(() =>
  import('./budget').then((m) => ({ default: m.BudgetModule }))
);
export const CommunityModule = lazy(() =>
  import('./community').then((m) => ({ default: m.CommunityModule }))
);
export const BlogModule = lazy(() => import('./blog').then((m) => ({ default: m.BlogModule })));
export const SupportModule = lazy(() =>
  import('./support').then((m) => ({ default: m.SupportModule }))
);
export const AdminModule = lazy(() => import('./admin').then((m) => ({ default: m.AdminModule })));
export const SleepModule = lazy(() => import('./sleep').then((m) => ({ default: m.SleepModule })));
export const ScheduleModule = lazy(() => import('./schedule').then((m) => ({ default: m.ScheduleModule })));
export const PlaceholderModule = lazy(() =>
  import('./placeholder').then((m) => ({ default: m.PlaceholderModule }))
);

// #endregion

// #region Root-level surfaces

export const ChatDock = lazy(() =>
  import('./chat/components/ChatDock').then((m) => ({ default: m.ChatDock }))
);
export const ChatNotifications = lazy(() =>
  import('./chat/components/ChatNotifications').then((m) => ({
    default: m.ChatNotifications,
  }))
);
export const TaskDialogs = lazy(() =>
  import('./tasks/components/TaskDialogs').then((m) => ({ default: m.TaskDialogs }))
);
export const SleepMorningPrompt = lazy(() =>
  import('./sleep/components/SleepMorningPrompt').then((m) => ({ default: m.SleepMorningPrompt }))
);
export const FactCheckPrompt = lazy(() =>
  import('./tasks/components/FactCheckPrompt').then((m) => ({ default: m.FactCheckPrompt }))
);
export const NewDeviceSyncDialog = lazy(() =>
  import('./settings/components/NewDeviceSyncDialog').then((m) => ({
    default: m.NewDeviceSyncDialog,
  }))
);

// #endregion
