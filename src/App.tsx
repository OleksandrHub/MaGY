import { useEffect, useState } from 'react';
import { useAuthStore } from './store/useAuthStore';
import { useTaskStore } from './store/useTaskStore';
import { useProjectStore } from './modules/projects/store/useProjectStore';
import { useNoteStore } from './modules/notes/store/useNoteStore';
import { AuthModule, OnboardingScreen, VerifyEmailScreen } from './modules/auth';
import { Sidebar } from './components/layout/Sidebar';
import { BottomNav } from './components/layout/BottomNav';
import { DashboardModule } from './modules/dashboard';
import { TasksModule } from './modules/tasks';
import { ProjectsModule } from './modules/projects';
import { NotesModule } from './modules/notes';
import { CalendarModule } from './modules/calendar';
import { PomodoroModule } from './modules/pomodoro';
import { GoalsModule } from './modules/goals';
import { AnalyticsModule } from './modules/analytics';
import { BudgetModule } from './modules/budget';
import { CommunityModule } from './modules/community';
import { BlogModule } from './modules/blog';
import { SupportModule } from './modules/support';
import { AdminModule } from './modules/admin';
import { SettingsModule } from './modules/settings';
import { PlaceholderModule } from './modules/placeholder';
import { useSettingsStore, type AccentColor } from './modules/settings/store/useSettingsStore';
import { useGoalStore } from './modules/goals/store/useGoalStore';
import { useBudgetStore } from './modules/budget/store/useBudgetStore';
import { useTaxStore } from './modules/budget/store/useTaxStore';
import { useCommunityStore } from './modules/community/store/useCommunityStore';
import { useSupportStore } from './modules/support/store/useSupportStore';
import { useBlogStore, useBlogUidRef, useBlogEmailRef, useBlogNameRef } from './modules/blog/store/useBlogStore';
import { useAdminStore } from './modules/admin/store/useAdminStore';
import { useSyncStore, useSyncUidRef } from './store/useSyncStore';
import { useChatStore, useChatUidRef } from './modules/chat/store/useChatStore';
import { useTaskCommentUidRef } from './modules/tasks/store/useTaskCommentStore';
import {
  useTeamStore,
  useTeamUidRef,
  useTeamEmailRef,
  useTeamNameRef,
  useTeamEmojiRef,
} from './modules/team/store/useTeamStore';
import { useModuleStore } from './store/useModulesStore';
import { useI18nStore } from './i18n/useI18nStore';
import { ChatDock } from './modules/chat/components/ChatDock';
import { ChatNotifications } from './modules/chat/components/ChatNotifications';
import { getDatabaseOwnerUid, openSharedDatabase, switchToUserDatabase, wasNewEmptyDatabase } from './lib/db';
import { NewDeviceSyncDialog } from './modules/settings/components/NewDeviceSyncDialog';
import { NAV_ITEMS } from './components/layout/navItems';
import { OfflineBanner } from './components/OfflineBanner';
import { Toaster } from '@/components/ui/sonner';
import type { ModuleKey } from './types/modules';

/** All navigable views: implemented modules plus placeholders for the rest. */
export type AppView = ModuleKey | 'settings' | 'admin';

/**
 * Branded splash while Firebase Auth resolves (replaces the blank screen).
 * After 4s without auth it explains the wait (usually a slow network or a
 * blocker delaying googleapis) instead of staring blankly.
 */
const BootSplash: React.FC = () => {
  const t = useI18nStore((state) => state.t);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-magy-bg font-body px-6 text-center">
      <p className="font-heading text-3xl text-magy-lime-text tracking-widest">MaGY</p>
      <div className="size-9 rounded-full border-[3px] border-magy-lime-primary/30 border-t-magy-lime-primary animate-spin" />
      <p className="text-xs text-magy-muted">{t('app.loading')}</p>
      {slow && <p className="text-[11px] text-magy-warning-text/90 max-w-xs">{t('app.loadingSlow')}</p>}
    </div>
  );
};

/**
 * Per-accent palette applied to the "lime slot": primary/secondary (surfaces,
 * hovers), text (headings, active nav) and the shadcn --primary/--ring tokens
 * (switch tracks, checkboxes, focus rings). In light mode the text variant uses
 * a darker shade so contrast on white stays >= 4.5:1.
 */
const ACCENT_HEXES: Record<AccentColor, { primary: string; secondary: string; text: string; textLight: string }> = {
  lime: { primary: '#C7EA46', secondary: '#A1C938', text: '#C7EA46', textLight: '#4D7C0F' },
  violet: { primary: '#BF7CE8', secondary: '#E4B6FF', text: '#BF7CE8', textLight: '#6D28D9' },
  teal: { primary: '#1ABC9C', secondary: '#48C9B0', text: '#1ABC9C', textLight: '#0F766E' },
};

function App() {
  const [activeView, setActiveView] = useState<AppView>('tasks');
  /** True right after a login opened a brand-new, empty local database. */
  const [offerNewDeviceSync, setOfferNewDeviceSync] = useState(false);
  const accentColor = useSettingsStore((state) => state.accentColor);
  const themeMode = useSettingsStore((state) => state.themeMode);
  const modules = useModuleStore((state) => state.modules);
  const authStatus = useAuthStore((state) => state.status);
  const authUser = useAuthStore((state) => state.user);
  const onboardingDone = useSettingsStore((state) => state.onboardingDone);
  const initAuth = useAuthStore((state) => state.initAuth);

  const initTasks = useTaskStore((state) => state.init);
  const initProjects = useProjectStore((state) => state.init);
  const initNotes = useNoteStore((state) => state.init);
  const initGoals = useGoalStore((state) => state.init);
  const initBudget = useBudgetStore((state) => state.init);
  const initTax = useTaxStore((state) => state.init);
  const initCommunity = useCommunityStore((state) => state.init);
  const resetCommunity = useCommunityStore((state) => state.reset);
  const initSupport = useSupportStore((state) => state.init);
  const resetSupport = useSupportStore((state) => state.reset);
  const initBlog = useBlogStore((state) => state.init);
  const resetBlog = useBlogStore((state) => state.reset);
  const initAdmin = useAdminStore((state) => state.init);
  const resetAdmin = useAdminStore((state) => state.reset);
  const initSync = useSyncStore((state) => state.init);
  const resetSync = useSyncStore((state) => state.reset);
  const initTeam = useTeamStore((state) => state.init);
  const resetTeam = useTeamStore((state) => state.reset);
  const initChat = useChatStore((state) => state.init);
  const resetChat = useChatStore((state) => state.reset);
  const openChatDock = useChatStore((state) => state.openDock);

  useEffect(() => {
    initAuth();
    /** Hydrate the Local-First database (IndexedDB) into the in-memory stores. */
    initTasks();
    initProjects();
    initNotes();
    initGoals();
    initBudget();
    initTax();
  }, [initAuth, initTasks, initProjects, initNotes, initGoals, initBudget, initTax]);

  /**
   * Cloud data (community, chat, team…) lives in Firestore — start the live
   * subscriptions once the user is authenticated, and tear them down on
   * sign-out. Local entity data is per-account: the account's IndexedDB is
   * opened first and the local stores are reloaded from it, so profiles
   * never see each other's tasks, notes, goals or budget.
   */
  useEffect(() => {
    if (authStatus === 'ready' && authUser && authUser.emailVerified) {
      const displayName = useSettingsStore.getState().userName;
      useSyncUidRef.current = authUser.uid;
      useTeamUidRef.current = authUser.uid;
      useTeamEmailRef.current = authUser.email;
      useTeamNameRef.current = displayName;
      const profile = useCommunityStore.getState().profile;
      useTeamEmojiRef.current = profile?.avatarEmoji ?? '🙂';
      useBlogUidRef.current = authUser.uid;
      useBlogEmailRef.current = authUser.email;
      useBlogNameRef.current = displayName;
      useChatUidRef.current = authUser.uid;
      useTaskCommentUidRef.current = authUser.uid;
      void (async () => {
        /** Skip the reload when this account's DB is already open (effect re-run). */
        if (getDatabaseOwnerUid() !== authUser.uid) {
          await switchToUserDatabase(authUser.uid);
          if (wasNewEmptyDatabase()) setOfferNewDeviceSync(true);
          await Promise.all([initTasks(), initProjects(), initNotes(), initGoals(), initBudget(), initTax()]);
        }
        initCommunity({ uid: authUser.uid, email: authUser.email }, displayName);
        initSupport({ uid: authUser.uid, email: authUser.email, displayName });
        initBlog({ uid: authUser.uid, email: authUser.email, displayName });
        initAdmin({ uid: authUser.uid, email: authUser.email });
        initSync({ uid: authUser.uid });
        initTeam({ uid: authUser.uid });
      })();
    } else {
      useSyncUidRef.current = '';
      useTeamUidRef.current = '';
      useTeamEmailRef.current = '';
      useTeamNameRef.current = '';
      useBlogUidRef.current = '';
      useBlogEmailRef.current = '';
      useBlogNameRef.current = '';
      useChatUidRef.current = '';
      useTaskCommentUidRef.current = '';
      resetCommunity();
      resetSupport();
      resetBlog();
      resetAdmin();
      resetSync();
      resetTeam();
      queueMicrotask(() => setOfferNewDeviceSync(false));
      /** Back to the shared device database; reload locals so no account data lingers in memory. */
      if (getDatabaseOwnerUid() !== null) {
        void (async () => {
          await openSharedDatabase();
          await Promise.all([initTasks(), initProjects(), initNotes(), initGoals(), initBudget(), initTax()]);
        })();
      }
    }
  }, [authStatus, authUser, initCommunity, resetCommunity, initSupport, resetSupport, initBlog, resetBlog, initAdmin, resetAdmin, initSync, resetSync, initTeam, resetTeam, initTasks, initProjects, initNotes, initGoals, initBudget, initTax]);

  /**
   * The DM chat (floating dock + Firestore presence/typing/message
   * subscriptions) is part of Community — it must not run, and the dock must
   * not be visible, while that module is disabled. This effect starts/stops
   * it both on login/logout and on the module toggle itself, so switching
   * Community off mid-session tears the chat down immediately.
   */
  useEffect(() => {
    if (authStatus === 'ready' && authUser && authUser.emailVerified && modules.community) {
      initChat({ uid: authUser.uid });
    } else {
      resetChat();
    }
  }, [authStatus, authUser, modules.community, initChat, resetChat]);

  /**
   * If the currently open module gets disabled in Settings, fall back to the
   * first enabled module (or Settings when nothing is left). Adjusting state
   * during render is React-recommended for this pattern, not inside an effect.
   */
  if (activeView !== 'settings' && activeView !== 'admin' && !modules[activeView as ModuleKey]) {
    const fallback =
      NAV_ITEMS.find((item) => item.moduleKey && modules[item.moduleKey])?.view ?? 'settings';
    setActiveView(fallback);
  }

  /**
   * Theme and accent are applied to <html>: modals and popovers render in
   * portals (outside the root div), so classes/vars on the app root would not
   * reach them.
   */
  useEffect(() => {
    const root = document.documentElement;
    const isLight = themeMode === 'light';
    root.classList.toggle('light', isLight);

    const apply = (prop: string, value: string | null) => {
      if (value === null) root.style.removeProperty(prop);
      else root.style.setProperty(prop, value);
    };

    if (accentColor === 'lime') {
      /** Default lime: let the stylesheet define everything for each theme. */
      apply('--color-lime-primary', null);
      apply('--color-lime-secondary', null);
      apply('--color-lime-text', null);
      apply('--primary', null);
      apply('--ring', null);
    } else {
      const accent = ACCENT_HEXES[accentColor];
      apply('--color-lime-primary', accent.primary);
      apply('--color-lime-secondary', accent.secondary);
      apply('--color-lime-text', isLight ? accent.textLight : accent.text);
      apply('--primary', accent.primary);
      apply('--ring', accent.primary);
    }

    return () => {
      root.classList.remove('light');
      ['--color-lime-primary', '--color-lime-secondary', '--color-lime-text', '--primary', '--ring'].forEach((prop) =>
        root.style.removeProperty(prop)
      );
    };
  }, [accentColor, themeMode]);

  /** Auth gate: Firebase unconfigured → app runs as before; otherwise require a verified account. */
  if (authStatus === 'loading') {
    return <BootSplash />;
  }
  if (authStatus === 'ready' && !authUser) {
    return (
      <>
        <AuthModule />
        <Toaster />
      </>
    );
  }
  /** First-run onboarding: asked right after sign-in, before email verification. */
  if (authStatus === 'ready' && authUser && !onboardingDone) {
    return (
      <>
        <OnboardingScreen />
        <Toaster />
      </>
    );
  }
  if (authStatus === 'ready' && authUser && !authUser.emailVerified) {
    return (
      <>
        <VerifyEmailScreen />
        <Toaster />
      </>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-magy-bg font-body">
      {/* Offline banner first: a full-width row that pushes all content down */}
      <OfflineBanner />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Sidebar is desktop-only; it does not scroll with the content */}
        <div className="hidden md:block shrink-0">
          <Sidebar activeView={activeView} onNavigate={setActiveView} />
        </div>
        {/* Content scrolls independently; bottom padding clears the mobile nav */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-24 md:pb-8">
        {activeView === 'settings' ? (
          <SettingsModule />
        ) : activeView === 'dashboard' ? (
          <DashboardModule onNavigate={(view) => setActiveView(view as AppView)} />
        ) : activeView === 'tasks' ? (
          <TasksModule />
        ) : activeView === 'projects' ? (
          <ProjectsModule />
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
        </main>
      </div>
      {/* Telegram-style bottom nav, mobile only */}
      <BottomNav activeView={activeView} onNavigate={setActiveView} />
      {/* Floating chat dock: part of Community — hidden while that module is off */}
      {modules.community && <ChatDock />}
      {/* New-message toasts: DM notifications only fire while Community (and
       * therefore the chat subscriptions) are enabled; project chat toasts
       * are independent of it. */}
      <ChatNotifications
        onOpenDm={(peerUid) => openChatDock(peerUid)}
        onOpenProjects={() => setActiveView('projects')}
      />
      <NewDeviceSyncDialog open={offerNewDeviceSync} onClose={() => setOfferNewDeviceSync(false)} />
      <Toaster />
    </div>
  );
}

export default App;
