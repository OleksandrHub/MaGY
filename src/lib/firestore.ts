import { getFirestore, type Firestore } from 'firebase/firestore';
import { getFirebaseApp } from '@/lib/firebase';

let db: Firestore | undefined;

/**
 * Lazily initializes Firestore on the shared Firebase app. Returns undefined
 * when Firebase is not configured — the Community module then shows its
 * offline/unconfigured state instead of crashing.
 */
export const getFirestoreDb = (): Firestore | undefined => {
  if (db) return db;
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return undefined;
  db = getFirestore(firebaseApp);
  return db;
};
