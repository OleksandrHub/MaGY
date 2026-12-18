import { Suspense, useEffect, useState } from 'react';
import { useAuthStore, AuthStatus } from './store/useAuthStore';
import { AuthModule, OnboardingScreen, VerifyEmailScreen } from './modules/auth';
import { Sidebar } from './components/layout/Sidebar';
import { SettingsSidebarPanel } from './modules/settings/navigation';
import { useSettingsNavEntries } from './modules/settings/useSettingsNavEntries';
import { MobileNav } from './components/layout/MobileNav';
import { NAVIGATION_CUSTOMIZATION } from './components/layout/navigationCustomization';
import { navStyleOf } from './components/layout/navLayout';
import { DESKTOP_LAYOUT_DIRECTION_CLASS, MAIN_FLOATING_CLEARANCE_CLASS, MobileNavPosition } from './components/layout/types';
import { useCustomization } from './hooks/useCustomization';
import { useThemeColors } from './hooks/useThemeColors';
import { usePrefersLightScheme } from './hooks/usePrefersLightScheme';
import { ThemeMode } from './modules/settings/types';
import { cn } from './lib/utils';
import { TasksModule } from './modules/tasks';
import {
  DashboardModule,
  SettingsModule,
  ProjectsModule,
  NotesModule,
  CalendarModule,
  PomodoroModule,
  GoalsModule,
  AnalyticsModule,
  ReportsModule,
  BudgetModule,
  CommunityModule,
  BlogModule,
  SupportModule,
  AdminModule,
  PlaceholderModule,
  SleepModule,
  ScheduleModule,
  ChatDock,
  ChatNotifications,
  TaskDialogs,
  SleepMorningPrompt,
  FactCheckPrompt,
} from './modules/registry';
import { useAppBootstrap } from './hooks/useAppBootstrap';
import { usePersistedState } from './hooks/usePersistedState';
import { useScrollMemory } from './hooks/useScrollMemory';
import { useOverflowTitles } from './hooks/useOverflowTitles';
import { useSettingsStore } from './modules/settings/store/useSettingsStore';
import { useModuleStore } from './store/useModulesStore';
import { useI18nStore } from './i18n/useI18nStore';
import { NAV_ITEMS, isModuleAvailable } from './components/layout/navItems';
import { OfflineBanner } from './components/OfflineBanner';
import { DriveSyncBanner } from './components/DriveSyncBanner';
import { GuestReminder } from './components/GuestReminder';
import { GuestTransferDialog } from './components/GuestTransferDialog';
import { isDriveSyncConfigured } from './sync/googleAuth';
import { Toaster } from '@/components/ui/sonner';
import type { ModuleKey } from './types/modules';
import { openModuleSettings } from './utils/settingsLink';


// #region Types

export type AppView = ModuleKey | 'settings' | 'admin';

// #endregion

// #region Internal components

const BootSplash: React.FC = () => {
  const t = useI18nStore((state) => state.t);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="magy-starfield min-h-screen flex flex-col items-center justify-center gap-4 bg-magy-bg font-body px-6 text-center">
      <p className="font-heading text-3xl text-magy-lime-text tracking-widest">MaGY</p>
      <div className="size-9 rounded-full border-[3px] border-magy-lime-primary/30 border-t-magy-lime-primary animate-spin" />
      <p className="text-xs text-magy-muted">{t('app.loading')}</p>
      {slow && <p className="text-xs text-magy-warning-text/90 max-w-xs">{t('app.loadingSlow')}</p>}
    </div>
  );
};

// #endregion

// #region Constants

const isKnownView = (value: unknown): boolean => NAV_ITEMS.some((item) => item.view === value);

// #endregion

// #region Internal components

const ModuleFallback: React.FC = () => (
  <div className="flex items-center justify-center py-20">
    <div className="size-7 rounded-full border-[3px] border-magy-lime-primary/30 border-t-magy-lime-primary animate-spin" />
  </div>
);

// #endregion

// #region Component

function App() {
  useOverflowTitles();
  const [activeView, setActiveView] = usePersistedState<AppView>('app.view', 'tasks', isKnownView);
  const [returnView, setReturnView] = usePersistedState<AppView>('app.returnView', 'tasks', isKnownView);
  const isSettingsPortal = activeView === 'settings';
  const navigate = (view: AppView) => {
    if (view === 'settings' && !isSettingsPortal) setReturnView(activeView);
    setActiveView(view);
  };
  const exitSettings = () => setActiveView(returnView === 'settings' ? 'tasks' : returnView);
  const settingsEntries = useSettingsNavEntries(exitSettings);
  const openSettingsOf = (moduleKey: ModuleKey) => () =>
    openModuleSettings(moduleKey, (view) => navigate(view as AppView));

  const [mainElement, setMainElement] = useState<HTMLElement | null>(null);
  const { localReady } = useAppBootstrap();

  const themeMode = useSettingsStore((state) => state.themeMode);
  const prefersLight = usePrefersLightScheme();
  useThemeColors(themeMode === ThemeMode.Light || (themeMode === ThemeMode.System && prefersLight));
  const modules = useModuleStore((state) => state.modules);
  const authStatus = useAuthStore((state) => state.status);
  const authUser = useAuthStore((state) => state.user);
  const guest = useAuthStore((state) => state.guest);
  const onboardingDone = useSettingsStore((state) => state.onboardingDone);
  const { values: navigation } = useCustomization(NAVIGATION_CUSTOMIZATION);
  const isMobileNavAtTop = navigation.mobilePosition === MobileNavPosition.Top;
  const mobileNav = (
    <MobileNav activeView={activeView} onNavigate={navigate} entries={isSettingsPortal ? settingsEntries : undefined} />
  );

  useScrollMemory(mainElement, activeView);

  // An unresolved session must not evict a remembered account-only view.
  const signedIn = !!authUser || authStatus !== AuthStatus.Ready;
  if (activeView !== 'settings' && activeView !== 'admin' && !isModuleAvailable(activeView as ModuleKey, modules, signedIn)) {
    const fallback =
      NAV_ITEMS.find((item) => item.moduleKey && isModuleAvailable(item.moduleKey, modules, signedIn))?.view ?? 'settings';
    setActiveView(fallback);
  }


  // Only local data gates the UI. Firebase may still be resolving: tasks live
  // in IndexedDB and must not wait on the network — see docs/dev/startup-gating.md.
  if (!localReady) {
    return <BootSplash />;
  }
  if (authStatus === AuthStatus.Ready && !authUser && !guest) {
    return (
      <>
        <AuthModule />
        <Toaster />
      </>
    );
  }
  if (authStatus === AuthStatus.Ready && (authUser || guest) && !onboardingDone) {
    return (
      <>
        <OnboardingScreen />
        <Toaster />
      </>
    );
  }
  if (authStatus === AuthStatus.Ready && authUser && !authUser.emailVerified) {
    return (
      <>
        <VerifyEmailScreen />
        <Toaster />
      </>
    );
  }

  return (
    <div className="magy-starfield flex flex-col h-dvh overflow-hidden bg-magy-bg font-body" style={navStyleOf(navigation)}>
      <OfflineBanner />
      {authUser && isDriveSyncConfigured() && <DriveSyncBanner />}
      {guest && !authUser && authStatus === AuthStatus.Ready && <GuestReminder />}
      {authUser?.emailVerified && authStatus === AuthStatus.Ready && <GuestTransferDialog key={authUser.uid} uid={authUser.uid} />}
      {isMobileNavAtTop && mobileNav}
      <div className={cn('flex flex-1 min-h-0 overflow-hidden', DESKTOP_LAYOUT_DIRECTION_CLASS[navigation.desktopPosition])}>
        <div className="hidden md:block shrink-0">
          <Sidebar
            activeView={activeView}
            onNavigate={navigate}
            renderPanel={isSettingsPortal ? (layout) => <SettingsSidebarPanel onExit={exitSettings} {...layout} /> : undefined}
          />
        </div>
        <main ref={setMainElement} className={`flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden p-4 md:p-8 ${MAIN_FLOATING_CLEARANCE_CLASS}`}>
        <Suspense fallback={<ModuleFallback />}>
        {activeView === 'settings' ? (
          <SettingsModule />
        ) : activeView === 'dashboard' ? (
          <DashboardModule onNavigate={(view) => navigate(view as AppView)} />
        ) : activeView === 'tasks' ? (
          <TasksModule onOpenSettings={openSettingsOf('tasks')} />
        ) : activeView === 'projects' ? (
          <ProjectsModule onOpenSettings={openSettingsOf('projects')} />
        ) : activeView === 'sleep' ? (
          <SleepModule onOpenSettings={openSettingsOf('sleep')} />
        ) : activeView === 'schedule' ? (
          <ScheduleModule onOpenSettings={openSettingsOf('schedule')} />
        ) : activeView === 'notes' ? (
          <NotesModule />
        ) : activeView === 'calendar' ? (
          <CalendarModule />
        ) : activeView === 'pomodoro' ? (
          <PomodoroModule />
        ) : activeView === 'goals' ? (
          <GoalsModule />
        ) : activeView === 'analytics' ? (
          <AnalyticsModule />
        ) : activeView === 'reports' ? (
          <ReportsModule />
        ) : activeView === 'budget' ? (
          <BudgetModule />
        ) : activeView === 'blog' ? (
          <BlogModule />
        ) : activeView === 'community' ? (
          <CommunityModule onNavigate={(view) => setActiveView(view as AppView)} />
        ) : activeView === 'support' ? (
          <SupportModule />
        ) : activeView === 'admin' ? (
          <AdminModule />
        ) : (
          <PlaceholderModule moduleKey={activeView} />
        )}
        </Suspense>
        </main>
      </div>
      {!isMobileNavAtTop && mobileNav}
      <Suspense fallback={null}>
        {/* One host for every task dialog, instead of four per card. */}
        <TaskDialogs />
        {modules.community && !isSettingsPortal && <ChatDock />}
        {modules.sleep && <SleepMorningPrompt />}
        <FactCheckPrompt />
        <ChatNotifications onOpenProjects={() => setActiveView('projects')} />
      </Suspense>
      <Toaster />
    </div>
  );
}

// #endregion

export default App;
