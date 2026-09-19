import { create } from 'zustand';
import { toast } from 'sonner';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  limit,
  startAfter,
  addDoc,
  arrayUnion,
  type QueryDocumentSnapshot,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFirestoreDb } from '@/lib/firestore';
import { useI18nStore } from '@/i18n/useI18nStore';
import type { TeamProject, TeamRole, ActivityEntry, ProjectMessage } from '@/types';
import type { Task } from '@/modules/tasks/types';
import { getTaskProjectIds } from '@/modules/tasks/types';
import { sortByAt } from '@/utils/sort';
import { isMissingIndex } from '@/utils/firestoreError';
import { CHAT_PAGE_SIZE } from '@/modules/chat/types';
import type { Project } from '@/modules/projects/types';
import type { CommunityUser } from '@/modules/community/store/useCommunityStore';
import { db as dexie } from '@/lib/db';
import { useTaskStore } from '@/store/useTaskStore';

// Member row stored inside a teamProjects doc (denormalized for the UI).
export interface TeamMember {
  uid: string;
  role: TeamRole;
  email: string;
  displayName: string;
  avatarEmoji: string;
  avatarColor: string;
  joinedAt: string;
}

// A shared project with its members (joined from the Firestore doc).
export interface SharedProject extends TeamProject {
  members: TeamMember[];
}

interface TeamState {
  available: boolean;
  ready: boolean;
  // Projects I own or am a member of.
  sharedProjects: SharedProject[];
  // Activity feed of the currently open project (live).
  activity: ActivityEntry[];
  // Mirrored tasks of the currently open shared project (live).
  mirrorTasks: Task[];
  // Chat of the currently open shared project, chronological (oldest first).
  projectMessages: ProjectMessage[];
  // True when the project chat may hold older messages (last page was full).
  hasMoreProjectChat: boolean;
  loadingMoreChat: boolean;
  publishing: boolean;
  // Newest project chat message from someone else, for the toast layer.
  incomingProjectMessage: ProjectMessage | null;
  init: (user: { uid: string }) => void;
  reset: () => void;
  // Owner shares a project: creates/updates the teamProjects doc.
  shareProject: (
    project: Project,
    friends: { user: CommunityUser; role: TeamRole }[]
  ) => Promise<void>;
  // An owner changes a member's role (any role, with last-owner guard).
  updateMember: (projectId: string, uid: string, role: TeamRole | null) => Promise<void>;
  // An owner removes a member (never the last owner).
  removeMember: (projectId: string, uid: string) => Promise<void>;
  // An owner stops sharing: deletes the teamProjects doc + its tasks/activity.
  unshare: (projectId: string) => Promise<void>;
  // Deletes every project I own (doc + tasks + chat + activity). Returns the count.
  deleteOwnedTeamData: () => Promise<number>;
  // Owner pushes the local task list into the team mirror.
  publishTasks: (projectId: string, tasks: Task[]) => Promise<void>;
  // Any editor toggles a mirrored task (writes to the Firestore mirror).
  toggleMirrorTask: (projectId: string, taskId: string) => Promise<void>;
  // Owner merges member-side mirror changes back into local Dexie.
  pullMirrorChanges: (projectId: string) => Promise<void>;
  // Opens live subscriptions (activity + mirror tasks) for a project.
  subscribeProject: (projectId: string) => void;
  // Tears down the per-project subscriptions.
  unsubscribeProject: () => void;
  // Sends a chat message into the open shared project.
  sendProjectMessage: (projectId: string, text: string) => Promise<boolean>;
  // Edits my own project chat message (sets `editedAt` → «edited» badge).
  editProjectMessage: (messageId: string, projectId: string, text: string) => Promise<void>;
  // Deletes my own project chat message.
  deleteProjectMessage: (messageId: string, projectId: string) => Promise<void>;
  // Marks the open project's chat as read by me.
  markProjectRead: (projectId: string) => Promise<void>;
  // Loads one more page of older project chat messages.
  loadMoreProjectChat: (projectId: string) => Promise<void>;
  // Clears the pending toast notification once it has been shown/handled.
  clearIncomingProjectMessage: () => void;
  // Appends an activity entry (any member of the project).
  logActivity: (
    projectId: string,
    entry: Pick<ActivityEntry, 'action' | 'entityName'>,
    actor?: { uid: string; name: string; emoji: string }
  ) => Promise<void>;
}

const t = () => useI18nStore.getState().t;

// Firestore rejects `undefined` field values, but most entity fields are
// optional (dueDate, description, habitRule, ...). Strips undefined keys
// (recursively) so writes never fail with "Unsupported field value".
const sanitize = <T,>(value: T): T => {
  if (Array.isArray(value)) {
    return value.map((item) => sanitize(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (item !== undefined) out[key] = sanitize(item);
    }
    return out as T;
  }
  return value;
};

// Builds a TeamMember row from a friend profile + role.
const toMember = (
  user: CommunityUser,
  role: TeamRole,
  joinedAt: string
): TeamMember => ({
  uid: user.uid,
  role,
  email: user.email,
  displayName: user.displayName || user.username || user.email.split('@')[0],
  avatarEmoji: user.avatarEmoji || '🙂',
  avatarColor: user.avatarColor || 'violet',
  joinedAt,
});

export const useTeamStore = create<TeamState>((set, get) => {
  let projectUnsubs: Unsubscribe[] = [];
  let chatUnsub: Unsubscribe | null = null;
  // Oldest doc loaded in the open project's chat — the cursor for "load older".
  let oldestChatDoc: QueryDocumentSnapshot<DocumentData> | null = null;

  // Live listeners for the currently open shared project.
  const subscribe = (projectId: string) => {
    get().unsubscribeProject();
    const fdb = getFirestoreDb();
    if (!fdb) return;

    const myUid = useTeamUidRef.current;
    projectUnsubs.push(
      // Rules require the query to match the rule: array-contains on memberUids.
      // Per-project listeners are best-effort: success recovers the global
      // flag, but an error here must not stick the banner while the main
      // teamProjects listener works.
      onSnapshot(
        query(
          collection(fdb, 'activity'),
          where('memberUids', 'array-contains', myUid),
          orderBy('at', 'desc'),
          limit(100)
        ),
        (snap) => {
          const activity = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }) as ActivityEntry)
            .filter((entry) => entry.projectId === projectId);
          set({ activity, available: true });
        },
        () => {}
      ),
      onSnapshot(
        query(
          collection(fdb, 'teamProjects', projectId, 'tasks'),
          where('memberUids', 'array-contains', myUid)
        ),
        (snap) => {
          const mirrorTasks = snap.docs.map(
            (d) => ({ id: d.id, ...d.data() }) as Task
          );
          set({ mirrorTasks, available: true });
        },
        () => {}
      )
    );
    subscribeChat(projectId);
  };

  // Project chat listener (separate so paging/fallback never restart
  // activity+tasks) — always the newest CHAT_PAGE_SIZE messages. Older pages
  // are loaded separately (once, via getDocs + startAfter) and merged below
  // the live tail, so paging in history never tears down the live stream.
  const subscribeChat = (
    projectId: string,
    ordered = true,
    fdb: NonNullable<ReturnType<typeof getFirestoreDb>> | null = null
  ) => {
    const db = fdb ?? getFirestoreDb();
    if (!db) return;
    if (chatUnsub) {
      chatUnsub();
      projectUnsubs = projectUnsubs.filter((u) => u !== chatUnsub);
    }
    const myUid = useTeamUidRef.current;
    chatUnsub = onSnapshot(
      query(
        collection(db, 'teamProjects', projectId, 'messages'),
        where('memberUids', 'array-contains', myUid),
        ...(ordered ? [orderBy('at', 'desc')] : []),
        limit(CHAT_PAGE_SIZE)
      ),
      (snap) => {
        const tail = sortByAt(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ProjectMessage)
        );
        oldestChatDoc = snap.docs[snap.docs.length - 1] ?? null;
        const { projectMessages: prevMessages } = get();
        const tailIds = new Set(tail.map((m) => m.id));
        const older = prevMessages.filter((m) => !tailIds.has(m.id) && m.at < (tail[0]?.at ?? ''));
        const projectMessages = [...older, ...tail];

        // Surface a toast for a genuinely new incoming message (not my own,
        // not the initial page load).
        const prevIds = new Set(prevMessages.map((m) => m.id));
        const fresh = tail.filter((m) => !prevIds.has(m.id) && m.senderUid !== myUid);
        const newest = fresh[fresh.length - 1];
        if (newest && prevMessages.length > 0) {
          set({ incomingProjectMessage: newest });
        }

        set({
          projectMessages,
          hasMoreProjectChat: snap.docs.length >= CHAT_PAGE_SIZE,
          loadingMoreChat: false,
          available: true,
        });
      },
      (error) => {
        // Index not built yet → same query without orderBy (sorted locally).
        if (ordered && isMissingIndex(error)) {
          subscribeChat(projectId, false, db);
          return;
        }
        set({ loadingMoreChat: false });
      }
    );
    projectUnsubs.push(chatUnsub);
  };

  return {
    available: false,
    ready: false,
    sharedProjects: [],
    activity: [],
    mirrorTasks: [],
    projectMessages: [],
    hasMoreProjectChat: false,
    loadingMoreChat: false,
    publishing: false,
    incomingProjectMessage: null,

    init: (user) => {
      get().reset();
      const fdb = getFirestoreDb();
      if (!fdb || !user.uid) {
        set({ available: false, ready: true });
        return;
      }
      // Projects I own OR am a member of — one query via memberUids.
      onSnapshot(
        query(collection(fdb, 'teamProjects'), where('memberUids', 'array-contains', user.uid)),
        (snap) => {
          const sharedProjects: SharedProject[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ownerId: (data.ownerId as string) ?? '',
              name: (data.name as string) ?? '',
              emoji: (data.emoji as string) ?? '📁',
              color: (data.color as string) ?? 'violet',
              deadline: data.deadline as string | undefined,
              memberUids: (data.memberUids as string[]) ?? [],
              roles: (data.roles as Record<string, TeamRole>) ?? {},
              updatedAt: (data.updatedAt as string) ?? '',
              members: (data.members as TeamMember[]) ?? [],
            };
          });
          set({ sharedProjects, available: true, ready: true });
        },
        () => set({ available: false, ready: true })
      );
    },

    reset: () => {
      get().unsubscribeProject();
      set({
        available: false,
        ready: false,
        sharedProjects: [],
        activity: [],
        mirrorTasks: [],
        projectMessages: [],
        hasMoreProjectChat: false,
        loadingMoreChat: false,
      });
    },

    shareProject: async (project, friends) => {
      const fdb = getFirestoreDb();
      const myUid = useTeamUidRef.current;
      if (!fdb || !myUid) return;
      try {
        const now = new Date().toISOString();
        const existing = get().sharedProjects.find((p) => p.id === project.id);
        const existingMembers = existing?.members ?? [];
        // Owner is always the first member; friends keep their role or join as MEMBER.
        const members: TeamMember[] = [
          existingMembers.find((m) => m.uid === myUid) ??
            toMember(
              { uid: myUid, email: useTeamEmailRef.current } as CommunityUser,
              'OWNER',
              now
            ),
          ...friends.map(({ user, role }) => {
            const current = existingMembers.find((m) => m.uid === user.uid);
            return current ?? toMember(user, role, now);
          }),
        ];
        const memberUids = members.map((m) => m.uid);
        const roles = Object.fromEntries(members.map((m) => [m.uid, m.role])) as Record<string, TeamRole>;
        await setDoc(
          doc(fdb, 'teamProjects', project.id),
          sanitize({
            ownerId: myUid,
            name: project.name,
            emoji: project.emoji,
            color: project.color,
            deadline: project.deadline,
            members,
            memberUids,
            roles,
            updatedAt: now,
          }),
          { merge: true }
        );
        // Publish the current tasks so members immediately see them.
        void get().publishTasks(project.id, useTaskStore.getState().tasks.filter((task) => getTaskProjectIds(task).includes(project.id)));
        toast.success(t()('toast.projectShared'));
      } catch {
        toast.error(t()('team.error'));
      }
    },

    updateMember: async (projectId, uid, role) => {
      const fdb = getFirestoreDb();
      if (!fdb) return;
      try {
        const ref = doc(fdb, 'teamProjects', projectId);
        const snap = await getDoc(ref);
        if (!snap.exists()) return;
        const data = snap.data() as SharedProject;
        const target = data.members.find((m) => m.uid === uid);
        if (!target) return;
        // The last owner can neither be demoted nor removed — the project
        // must always have someone able to manage it.
        if (target.role === 'OWNER' && role !== 'OWNER') {
          const ownerCount = data.members.filter((m) => m.role === 'OWNER').length;
          if (ownerCount <= 1) {
            toast.error(t()('team.lastOwnerError'));
            return;
          }
        }
        const members = data.members.map((m) => (m.uid === uid ? { ...m, role: role ?? m.role } : m));
        const roles = Object.fromEntries(members.map((m) => [m.uid, m.role])) as Record<string, TeamRole>;
        await updateDoc(ref, { members, roles, updatedAt: new Date().toISOString() });
        if (role && role !== target.role) {
          toast.success(t()('toast.roleUpdated'));
          void get().logActivity(projectId, {
            action: 'ROLE_CHANGED',
            entityName: target.displayName,
          });
        }
      } catch {
        toast.error(t()('team.error'));
      }
    },

    removeMember: async (projectId, uid) => {
      const fdb = getFirestoreDb();
      if (!fdb) return;
      try {
        const ref = doc(fdb, 'teamProjects', projectId);
        const snap = await getDoc(ref);
        if (!snap.exists()) return;
        const data = snap.data() as SharedProject;
        const target = data.members.find((m) => m.uid === uid);
        if (target?.role === 'OWNER') {
          const ownerCount = data.members.filter((m) => m.role === 'OWNER').length;
          if (ownerCount <= 1) {
            toast.error(t()('team.lastOwnerError'));
            return;
          }
        }
        const members = data.members.filter((m) => m.uid !== uid);
        const memberUids = members.map((m) => m.uid);
        const roles = Object.fromEntries(members.map((m) => [m.uid, m.role])) as Record<string, TeamRole>;
        await updateDoc(ref, { members, memberUids, roles, updatedAt: new Date().toISOString() });
        toast.success(t()('toast.memberRemoved'));
      } catch {
        toast.error(t()('team.error'));
      }
    },

    unshare: async (projectId) => {
      const fdb = getFirestoreDb();
      if (!fdb) return;
      try {
        // Remove mirrored tasks first (subcollection), then activity, then the doc.
        const myUid = useTeamUidRef.current;
        const taskSnap = await getDocs(
          query(collection(fdb, 'teamProjects', projectId, 'tasks'), where('memberUids', 'array-contains', myUid))
        );
        const actSnap = await getDocs(
          query(collection(fdb, 'activity'), where('memberUids', 'array-contains', myUid))
        );
        // Filter to this project's activity only (the query is per-member).
        const projectAct = actSnap.docs.filter((d) => d.data().projectId === projectId);
        await Promise.all([
          ...taskSnap.docs.map((d) => deleteDoc(d.ref)),
          ...projectAct.map((d) => deleteDoc(d.ref)),
          deleteDoc(doc(fdb, 'teamProjects', projectId)),
        ]);
        toast.success(t()('toast.projectUnshared'));
      } catch {
        toast.error(t()('team.error'));
      }
    },

    deleteOwnedTeamData: async () => {
      const fdb = getFirestoreDb();
      const myUid = useTeamUidRef.current;
      if (!fdb || !myUid) return 0;
      try {
        const snap = await getDocs(
          query(collection(fdb, 'teamProjects'), where('memberUids', 'array-contains', myUid))
        );
        const owned = snap.docs.filter((d) => (d.data().roles as Record<string, TeamRole> | undefined)?.[myUid] === 'OWNER');
        for (const projectDoc of owned) {
          const projectId = projectDoc.id;
          const [taskSnap, messageSnap, actSnap] = await Promise.all([
            getDocs(collection(fdb, 'teamProjects', projectId, 'tasks')),
            getDocs(collection(fdb, 'teamProjects', projectId, 'messages')),
            getDocs(query(collection(fdb, 'activity'), where('memberUids', 'array-contains', myUid))),
          ]);
          const projectAct = actSnap.docs.filter((d) => d.data().projectId === projectId);
          await Promise.all([
            ...taskSnap.docs.map((d) => deleteDoc(d.ref)),
            ...messageSnap.docs.map((d) => deleteDoc(d.ref)),
            ...projectAct.map((d) => deleteDoc(d.ref)),
            deleteDoc(projectDoc.ref),
          ]);
        }
        return owned.length;
      } catch {
        toast.error(t()('team.error'));
        return 0;
      }
    },

    publishTasks: async (projectId, tasks) => {
      const fdb = getFirestoreDb();
      const myUid = useTeamUidRef.current;
      if (!fdb || !myUid) return;
      const project = get().sharedProjects.find((p) => p.id === projectId);
      if (!project) return;
      const editors = project.members
        .filter((m) => m.role === 'OWNER' || m.role === 'MEMBER')
        .map((m) => m.uid);
      const ownerUids = project.members.filter((m) => m.role === 'OWNER').map((m) => m.uid);
      set({ publishing: true });
      try {
        const tasksCol = collection(fdb, 'teamProjects', projectId, 'tasks');
        const writes = tasks.map((task) =>
          setDoc(
            doc(tasksCol, task.id),
            sanitize({
              ...task,
              projectId,
              ownerId: project.ownerId,
              ownerUids,
              memberUids: project.memberUids,
              editorUids: editors,
            }),
            { merge: true }
          )
        );
        await Promise.all(writes);
      } catch {
        toast.error(t()('team.error'));
      } finally {
        set({ publishing: false });
      }
    },

    toggleMirrorTask: async (projectId, taskId) => {
      const fdb = getFirestoreDb();
      const myUid = useTeamUidRef.current;
      if (!fdb || !myUid) return;
      const task = get().mirrorTasks.find((task) => task.id === taskId);
      if (!task) return;
      try {
        const next = !task.isCompleted;
        await updateDoc(doc(fdb, 'teamProjects', projectId, 'tasks', taskId), {
          isCompleted: next,
          completedAt: next ? new Date().toISOString().slice(0, 10) : null,
        });
        if (next) {
          void get().logActivity(projectId, {
            action: 'TASK_COMPLETED',
            entityName: task.title,
          });
        }
      } catch {
        toast.error(t()('team.error'));
      }
    },

    pullMirrorChanges: async (projectId) => {
      const fdb = getFirestoreDb();
      if (!fdb) return;
      try {
        const myUid = useTeamUidRef.current;
        const snap = await getDocs(
          query(collection(fdb, 'teamProjects', projectId, 'tasks'), where('memberUids', 'array-contains', myUid))
        );
        const remote = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Task);
        if (remote.length === 0) return;
        const local = useTaskStore.getState().tasks;
        let changed = false;
        const merged = local.map((task) => {
          const other = remote.find((r) => r.id === task.id);
          if (!other) return task;
          // Member completed a task — carry that back into the owner's local copy.
          if (other.isCompleted && !task.isCompleted) {
            changed = true;
            return {
              ...task,
              isCompleted: true,
              completedAt: other.completedAt ?? task.completedAt,
              status: task.type === 'ONE_TIME' ? 'COMPLETED' : task.status,
            };
          }
          // Assignee/name changes made by members propagate too.
          if (
            other.assigneeUid !== task.assigneeUid ||
            other.assigneeName !== task.assigneeName
          ) {
            changed = true;
            return {
              ...task,
              assigneeUid: other.assigneeUid,
              assigneeName: other.assigneeName,
            };
          }
          return task;
        });
        if (changed) {
          useTaskStore.setState({ tasks: merged });
          void dexie.tasks.bulkPut(merged);
        }
      } catch {
        /* pull is best-effort */
      }
    },

    subscribeProject: (projectId) => subscribe(projectId),

    unsubscribeProject: () => {
      projectUnsubs.forEach((u) => u());
      projectUnsubs = [];
      chatUnsub = null;
      oldestChatDoc = null;
      set({
        activity: [],
        mirrorTasks: [],
        projectMessages: [],
        hasMoreProjectChat: false,
        loadingMoreChat: false,
        incomingProjectMessage: null,
      });
    },

    loadMoreProjectChat: async (projectId) => {
      const { loadingMoreChat } = get();
      const fdb = getFirestoreDb();
      if (!fdb || loadingMoreChat || !oldestChatDoc) return;
      const cursor = oldestChatDoc;
      const myUid = useTeamUidRef.current;
      set({ loadingMoreChat: true });
      try {
        const snap = await getDocs(
          query(
            collection(fdb, 'teamProjects', projectId, 'messages'),
            where('memberUids', 'array-contains', myUid),
            orderBy('at', 'desc'),
            startAfter(cursor),
            limit(CHAT_PAGE_SIZE)
          )
        );
        const olderPage = sortByAt(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ProjectMessage)
        );
        if (snap.docs.length > 0) oldestChatDoc = snap.docs[snap.docs.length - 1];
        set((state) => ({
          projectMessages: [...olderPage, ...state.projectMessages],
          hasMoreProjectChat: snap.docs.length >= CHAT_PAGE_SIZE,
          loadingMoreChat: false,
        }));
      } catch {
        set({ loadingMoreChat: false });
      }
    },

    clearIncomingProjectMessage: () => set({ incomingProjectMessage: null }),

    sendProjectMessage: async (projectId, text) => {
      const fdb = getFirestoreDb();
      const myUid = useTeamUidRef.current;
      const project = get().sharedProjects.find((p) => p.id === projectId);
      const clean = text.trim();
      if (!fdb || !myUid || !project || !clean) return false;
      try {
        await addDoc(collection(fdb, 'teamProjects', projectId, 'messages'), {
          projectId,
          senderUid: myUid,
          senderName: useTeamNameRef.current || myUid.slice(0, 8),
          senderEmoji: useTeamEmojiRef.current,
          text: clean,
          at: new Date().toISOString(),
          readBy: [myUid],
          memberUids: project.memberUids,
        });
        return true;
      } catch {
        return false;
      }
    },

    editProjectMessage: async (messageId, projectId, text) => {
      const fdb = getFirestoreDb();
      const clean = text.trim();
      if (!fdb || !clean) return;
      try {
        await updateDoc(doc(fdb, 'teamProjects', projectId, 'messages', messageId), {
          text: clean,
          editedAt: new Date().toISOString(),
        });
      } catch {
        /* best-effort */
      }
    },

    deleteProjectMessage: async (messageId, projectId) => {
      const fdb = getFirestoreDb();
      if (!fdb) return;
      try {
        await deleteDoc(doc(fdb, 'teamProjects', projectId, 'messages', messageId));
      } catch {
        /* best-effort */
      }
    },

    markProjectRead: async (projectId) => {
      const fdb = getFirestoreDb();
      const myUid = useTeamUidRef.current;
      if (!fdb || !myUid) return;
      const unseen = get().projectMessages.filter(
        (m) => m.senderUid !== myUid && !m.readBy.includes(myUid)
      );
      if (unseen.length === 0) return;
      await Promise.all(
        unseen.map((m) =>
          updateDoc(doc(fdb, 'teamProjects', projectId, 'messages', m.id), {
            readBy: arrayUnion(myUid),
          }).catch(() => {})
        )
      );
    },

    logActivity: async (projectId, entry, actor) => {
      const fdb = getFirestoreDb();
      const myUid = useTeamUidRef.current;
      const project = get().sharedProjects.find((p) => p.id === projectId);
      if (!fdb || !myUid || !project) return;
      try {
        await addDoc(collection(fdb, 'activity'), {
          projectId,
          actorUid: actor?.uid ?? myUid,
          actorName: actor?.name ?? useTeamNameRef.current,
          actorEmoji: actor?.emoji ?? useTeamEmojiRef.current,
          action: entry.action,
          entityName: entry.entityName,
          at: new Date().toISOString(),
          memberUids: project.memberUids,
        });
      } catch {
        /* activity logging is best-effort */
      }
    },
  };
});

// Holds the current user's uid/name without importing the auth store (avoids cycles).
export const useTeamUidRef = { current: '' };
export const useTeamEmailRef = { current: '' };
export const useTeamNameRef = { current: '' };
export const useTeamEmojiRef = { current: '🙂' };
