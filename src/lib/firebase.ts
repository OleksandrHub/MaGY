import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuthSlot } from './authSlot';
import { getAuth, signOut, type Auth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let app: FirebaseApp | undefined;
let auth: Auth | undefined;

// Whether the Firebase env vars are present (configures the app at all).
export const isFirebaseConfigured = (): boolean =>
  !!(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId);

// Lazily initializes the Firebase app. Returns undefined until the env vars
// are set, so the app still runs locally without credentials.
export const getFirebaseApp = (): FirebaseApp | undefined => {
  if (app) return app;
  if (!isFirebaseConfigured()) return undefined;
  app = initializeApp(firebaseConfig, getAuthSlot() || undefined);
  return app;
};

// Lazily initializes Firebase Auth. Returns undefined when unconfigured.
export const getFirebaseAuth = (): Auth | undefined => {
  if (auth) return auth;
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return undefined;
  auth = getAuth(firebaseApp);
  return auth;
};

export const signOutSlot = async (slot: string): Promise<void> => {
  if (!isFirebaseConfigured() || slot === getAuthSlot()) return;
  await signOut(getAuth(initializeApp(firebaseConfig, slot || undefined)));
};
