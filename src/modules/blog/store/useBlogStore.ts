import { create } from 'zustand';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  type Unsubscribe,
} from 'firebase/firestore';
import { toast } from 'sonner';
import { getFirestoreDb } from '@/lib/firestore';
import { t } from '@/utils/i18n';
import { createUidRef, createEmailRef, createNameRef } from '@/utils/storeRef';
import { withTimeout } from '@/utils/withTimeout';
import { SUPER_ADMIN_EMAILS } from '@/utils/admin';
import {
  ADMINS_COLLECTION,
  BLOG_COLLECTION,
  BLOG_TIMEOUT_MS,
  FALLBACK_AUTHOR_NAME,
} from '../types';
import type { ArticleInput, BlogArticleDoc, BlogState, LocalizedText } from '../types';

export type { BlogArticleDoc } from '../types';

// #region Internal helpers

const emptyState = () => ({
  available: false,
  ready: false,
  isAdmin: false,
  articles: [] as BlogArticleDoc[],
  publishing: false,
});

const asTextMap = (value: unknown): LocalizedText => {
  if (!value || typeof value !== 'object') return {};
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, val]) => [key, String(val ?? '')])
  );
};

const toArticle = (id: string, data: Record<string, unknown>): BlogArticleDoc => ({
  id,
  authorUid: (data.authorUid as string) ?? '',
  authorName: (data.authorName as string) ?? '',
  authorEmail: (data.authorEmail as string) ?? '',
  updatedAt: (data.updatedAt as string) ?? '',
  createdAt: (data.createdAt as string) ?? '',
  tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
  title: asTextMap(data.title),
  summary: asTextMap(data.summary),
  contentMd: asTextMap(data.contentMd),
});

const hasAnyTitle = (title: LocalizedText): boolean =>
  Object.values(title).some((value) => value.trim());

const authorName = (): string =>
  useBlogNameRef.current || useBlogEmailRef.current.split('@')[0] || FALLBACK_AUTHOR_NAME;

const runWrite = async (
  action: () => Promise<unknown>,
  successKey: string,
  onDone?: (ok: boolean) => void
): Promise<boolean> => {
  try {
    await withTimeout(action(), BLOG_TIMEOUT_MS);
    toast.success(t(successKey));
    onDone?.(true);
    return true;
  } catch {
    toast.error(t('blog.error'));
    onDone?.(false);
    return false;
  }
};

// #endregion

// #region Store

export const useBlogStore = create<BlogState>((set, get) => {
  let unsubscribers: Unsubscribe[] = [];

  const subscribe = (user: { uid: string; email: string }) => {
    const db = getFirestoreDb();
    if (!db) {
      set({ available: false, ready: true });
      return;
    }
    const isSuper = SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase());
    set({ isAdmin: isSuper });
    unsubscribers.push(
      onSnapshot(
        doc(db, ADMINS_COLLECTION, user.uid),
        (snap) => set({ isAdmin: snap.exists() || isSuper }),
        () => {}
      ),
      onSnapshot(
        query(collection(db, BLOG_COLLECTION)),
        (snap) => {
          const articles = snap.docs
            .map((d) => toArticle(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          set({ articles, available: true, ready: true });
        },
        () => set({ available: false, ready: true })
      )
    );
  };

  const writeArticle = async (
    input: ArticleInput,
    action: (db: NonNullable<ReturnType<typeof getFirestoreDb>>) => Promise<unknown>,
    successKey: string
  ): Promise<boolean> => {
    const db = getFirestoreDb();
    if (!db) return false;
    if (!hasAnyTitle(input.title)) {
      toast.error(t('blog.editor.titleRequired'));
      return false;
    }
    set({ publishing: true });
    const ok = await runWrite(() => action(db), successKey);
    set({ publishing: false });
    return ok;
  };

  return {
    ...emptyState(),

    init: (user) => {
      get().reset();
      const db = getFirestoreDb();
      if (!db || !user.uid) {
        set({ available: false, ready: true });
        return;
      }
      subscribe(user);
    },

    reset: () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      unsubscribers = [];
      set(emptyState());
    },

    publishArticle: async (input) => {
      const me = useBlogUidRef.current;
      if (!me) return false;
      const now = new Date().toISOString();
      return writeArticle(
        input,
        (db) =>
          addDoc(collection(db, BLOG_COLLECTION), {
            authorUid: me,
            authorName: authorName(),
            authorEmail: useBlogEmailRef.current,
            tags: input.tags,
            createdAt: now,
            updatedAt: now,
            title: input.title,
            summary: input.summary,
            contentMd: input.contentMd,
          }),
        'toast.articlePublished'
      );
    },

    updateArticle: async (id, input) =>
      writeArticle(
        input,
        (db) =>
          updateDoc(doc(db, BLOG_COLLECTION, id), {
            title: input.title,
            summary: input.summary,
            contentMd: input.contentMd,
            tags: input.tags,
            updatedAt: new Date().toISOString(),
          }),
        'toast.articleUpdated'
      ),

    deleteArticle: async (id) => {
      const db = getFirestoreDb();
      if (!db) return;
      await runWrite(
        () => deleteDoc(doc(db, BLOG_COLLECTION, id)),
        'toast.articleDeleted'
      );
    },
  };
});

// #endregion

// #region Public API

export const useBlogUidRef = createUidRef();
export const useBlogEmailRef = createEmailRef();
export const useBlogNameRef = createNameRef();

// #endregion
