import { useEffect, useState } from 'react';
import { migrateLegacyAccentColor } from '@/modules/settings/migrateLegacyAccentColor';
import { useAuthStore, AuthStatus } from '../store/useAuthStore';
import { useTaskStore } from '../store/useTaskStore';
import { useProjectStore } from '../modules/projects/store/useProjectStore';
import { useNoteStore } from '../modules/notes/store/useNoteStore';
import { useSettingsStore } from '../modules/settings/store/useSettingsStore';
import { useGoalStore } from '../modules/goals/store/useGoalStore';
import { useBudgetStore } from '../modules/budget/store/useBudgetStore';
import { useTaxStore } from '../modules/budget/store/useTaxStore';
import { useBudgetPlanStore } from '../modules/budget/store/useBudgetPlanStore';
import { useBudgetCategoryStore } from '../modules/budget/store/useBudgetCategoryStore';
import { useCommunityStore } from '../modules/community/store/useCommunityStore';
import { useSupportStore } from '../modules/support/store/useSupportStore';
import {
  useBlogStore,
  useBlogUidRef,
  useBlogEmailRef,
  useBlogNameRef,
} from '../modules/blog/store/useBlogStore';
import { useAdminStore } from '../modules/admin/store/useAdminStore';
import { useSyncStore, useSyncUidRef } from '../store/useSyncStore';
import { useChatStore, useChatUidRef } from '../modules/chat/store/useChatStore';
import { useTaskCommentUidRef } from '../modules/tasks/store/useTaskCommentStore';
import {
  useTeamStore,
  useTeamUidRef,
  useTeamEmailRef,
  useTeamNameRef,
  useTeamEmojiRef,
} from '../modules/team/store/useTeamStore';
import { useModuleStore } from '../store/useModulesStore';
import { runWhenIdle } from '../utils/idle';
import { COMMUNITY_INIT_TIMEOUT_MS } from './types';
import { DEFAULT_AVATAR_EMOJI } from '../utils/ui';
import type { AppBootstrap } from './types';
import {
  getDatabaseOwnerUid,
  openSharedDatabase,
  settlePulledBaseline,
  switchToUserDatabase,
  wasNewEmptyDatabase,
} from '../lib/db';

// #region Hook

export function useAppBootstrap(): AppBootstrap {
  const [offerNewDeviceSync, setOfferNewDeviceSync] = useState(false);
  const [localReady, setLocalReady] = useState(false);

  const authStatus = useAuthStore((state) => state.status);
  const authUser = useAuthStore((state) => state.user);
  const initAuth = useAuthStore((state) => state.initAuth);
  const modules = useModuleStore((state) => state.modules);

  const initTasks = useTaskStore((state) => state.init);
  const initProjects = useProjectStore((state) => state.init);
  const initNotes = useNoteStore((state) => state.init);
  const initGoals = useGoalStore((state) => state.init);
  const initBudget = useBudgetStore((state) => state.init);
  const initTax = useTaxStore((state) => state.init);
  const initBudgetPlan = useBudgetPlanStore((state) => state.init);
  const initBudgetCategories = useBudgetCategoryStore((state) => state.init);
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

  useEffect(() => {
    migrateLegacyAccentColor();
    initAuth();

    const restored = useAuthStore.getState();
    const hydrate = () =>
      Promise.all([initTasks(), initProjects(), initNotes(), initGoals(), initBudget(), initTax(), initBudgetPlan(), initBudgetCategories()]);

    if (restored.status === AuthStatus.Restoring && restored.user) {
      void (async () => {
        await switchToUserDatabase(restored.user!.uid);
        await hydrate();
        await settlePulledBaseline();
        setLocalReady(true);
      })();
    } else {
      void hydrate().finally(() => setLocalReady(true));
    }
  }, [initAuth, initTasks, initProjects, initNotes, initGoals, initBudget, initTax, initBudgetPlan, initBudgetCategories]);

  useEffect(() => {
    if (authStatus === AuthStatus.Restoring) return;

    if (authStatus === AuthStatus.Ready && authUser && authUser.emailVerified) {
      const displayName = useSettingsStore.getState().userName;
      useSyncUidRef.current = authUser.uid;
      useTeamUidRef.current = authUser.uid;
      useTeamEmailRef.current = authUser.email;
      useTeamNameRef.current = displayName;
      const profile = useCommunityStore.getState().profile;
      useTeamEmojiRef.current = profile?.avatarEmoji ?? DEFAULT_AVATAR_EMOJI;
      useBlogUidRef.current = authUser.uid;
      useBlogEmailRef.current = authUser.email;
      useBlogNameRef.current = displayName;
      useChatUidRef.current = authUser.uid;
      useTaskCommentUidRef.current = authUser.uid;
      void (async () => {
        if (getDatabaseOwnerUid() !== authUser.uid) {
          await switchToUserDatabase(authUser.uid);
          if (wasNewEmptyDatabase()) setOfferNewDeviceSync(true);
          await Promise.all([initTasks(), initProjects(), initNotes(), initGoals(), initBudget(), initTax(), initBudgetPlan(), initBudgetCategories()]);
          await settlePulledBaseline();
        }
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
      resetSupport();
      resetBlog();
      resetAdmin();
      resetSync();
      resetTeam();
      queueMicrotask(() => setOfferNewDeviceSync(false));
      if (getDatabaseOwnerUid() !== null) {
        void (async () => {
          await openSharedDatabase();
          await Promise.all([initTasks(), initProjects(), initNotes(), initGoals(), initBudget(), initTax(), initBudgetPlan(), initBudgetCategories()]);
        })();
      }
    }
  }, [authStatus, authUser, initSupport, resetSupport, initBlog, resetBlog, initAdmin, resetAdmin, initSync, resetSync, initTeam, resetTeam, initTasks, initProjects, initNotes, initGoals, initBudget, initTax, initBudgetPlan, initBudgetCategories]);

  const communityUid =
    authStatus === AuthStatus.Ready && authUser?.emailVerified && modules.community
      ? authUser.uid
      : '';
  const communityEmail = authUser?.email ?? '';

  useEffect(() => {
    if (authStatus === AuthStatus.Restoring) return;

    if (!communityUid) {
      resetCommunity();
      resetChat();
      return;
    }

    const displayName = useSettingsStore.getState().userName;
    const handle = runWhenIdle(
      () => {
        initCommunity({ uid: communityUid, email: communityEmail }, displayName);
        initChat({ uid: communityUid });
      },
      { timeout: COMMUNITY_INIT_TIMEOUT_MS }
    );
    return handle.cancel;
  }, [
    authStatus,
    communityUid,
    communityEmail,
    initCommunity,
    resetCommunity,
    initChat,
    resetChat,
  ]);

  return {
    offerNewDeviceSync,
    dismissNewDeviceSync: () => setOfferNewDeviceSync(false),
    localReady,
  };
}

// #endregion
