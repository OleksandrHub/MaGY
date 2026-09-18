import { toast } from 'sonner';
import type { Firestore } from 'firebase/firestore';
import { getFirestoreDb } from '@/lib/firestore';
import { t } from './i18n';

// #region Types

export interface FirestoreActionOptions {
  successKey?: string;
  errorKey?: string;
}

// #endregion

// #region Public API

export const runFirestoreAction = async (
  action: (db: Firestore) => Promise<void>,
  { successKey, errorKey = 'common.error' }: FirestoreActionOptions = {}
): Promise<boolean> => {
  const db = getFirestoreDb();
  if (!db) return false;
  try {
    await action(db);
    if (successKey) toast.success(t(successKey));
    return true;
  } catch {
    toast.error(t(errorKey));
    return false;
  }
};

export const withFirestore = async <T,>(
  action: (db: Firestore) => Promise<T>
): Promise<T | undefined> => {
  const db = getFirestoreDb();
  if (!db) return undefined;
  try {
    return await action(db);
  } catch {
    return undefined;
  }
};

// #endregion
