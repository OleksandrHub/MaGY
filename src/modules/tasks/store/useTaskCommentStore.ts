import { create } from 'zustand';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  limit,
  type Unsubscribe,
} from 'firebase/firestore';
import { toast } from 'sonner';
import { getFirestoreDb } from '@/lib/firestore';
import { useI18nStore } from '@/i18n/useI18nStore';
import type { TaskComment } from '@/types';
import { resolveMentions } from '@/utils/mentions';
import { sortByAt } from '@/utils/sort';

interface MentionCandidate {
  uid: string;
  names: string[];
}

interface TaskCommentState {
  /** Comments grouped by taskId (each key has its own live subscription). */
  byTask: Record<string, TaskComment[]>;
  ensureTask: (taskId: string) => void;
  releaseTask: (taskId: string) => void;
  addComment: (
    taskId: string,
    text: string,
    author: { uid: string; name: string },
    candidates: MentionCandidate[],
    memberUids: string[]
  ) => Promise<boolean>;
  editComment: (comment: TaskComment, text: string, candidates: MentionCandidate[]) => Promise<void>;
  deleteComment: (id: string) => Promise<void>;
}

/** Subscription handles with ref-counting (several threads may watch one task). */
const subs = new Map<string, { unsub: Unsubscribe; count: number }>();
/** Comment ids already seen — drives the «you were mentioned» toast once. */
const seenMentionIds = new Set<string>();

export const useTaskCommentStore = create<TaskCommentState>((set, get) => ({
  byTask: {},

  ensureTask: (taskId) => {
    const existing = subs.get(taskId);
    if (existing) {
      existing.count += 1;
      return;
    }
    const db = getFirestoreDb();
    if (!db) return;
    const me = useTaskCommentUidRef.current;
    const t = () => useI18nStore.getState().t;
    const unsub = onSnapshot(
      query(
        collection(db, 'taskComments'),
        where('memberUids', 'array-contains', me),
        where('taskId', '==', taskId),
        limit(100)
      ),
      (snap) => {
        const comments = sortByAt(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }) as TaskComment)
        );
        set((state) => ({ byTask: { ...state.byTask, [taskId]: comments } }));
        // Notify me once when someone mentions me in a new comment.
        for (const c of comments) {
          if (c.authorUid !== me && c.mentions.includes(me) && !seenMentionIds.has(c.id)) {
            seenMentionIds.add(c.id);
            toast.info(t()('comments.mentioned', { author: c.authorName }));
          }
        }
      },
      () => {}
    );
    subs.set(taskId, { unsub, count: 1 });
    // Don't re-toast comments that already existed before subscribing.
    for (const c of get().byTask[taskId] ?? []) seenMentionIds.add(c.id);
  },

  releaseTask: (taskId) => {
    const existing = subs.get(taskId);
    if (!existing) return;
    existing.count -= 1;
    if (existing.count <= 0) {
      existing.unsub();
      subs.delete(taskId);
      set((state) => {
        const next = { ...state.byTask };
        delete next[taskId];
        return { byTask: next };
      });
    }
  },

  addComment: async (taskId, text, author, candidates, memberUids) => {
    const db = getFirestoreDb();
    const clean = text.trim();
    if (!db || !clean) return false;
    try {
      await addDoc(collection(db, 'taskComments'), {
        taskId,
        authorUid: author.uid,
        authorName: author.name,
        text: clean,
        at: new Date().toISOString(),
        mentions: resolveMentions(clean, candidates),
        memberUids,
      });
      return true;
    } catch {
      return false;
    }
  },

  editComment: async (comment, text, candidates) => {
    const db = getFirestoreDb();
    const clean = text.trim();
    if (!db || !clean) return;
    try {
      await updateDoc(doc(db, 'taskComments', comment.id), {
        text: clean,
        editedAt: new Date().toISOString(),
        mentions: resolveMentions(clean, candidates),
      });
    } catch {
      /* best-effort */
    }
  },

  deleteComment: async (id) => {
    const db = getFirestoreDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, 'taskComments', id));
    } catch {
      /* best-effort */
    }
  },
}));

/** Holds the current user's uid without importing the auth store (avoids cycles). */
export const useTaskCommentUidRef = { current: '' };
