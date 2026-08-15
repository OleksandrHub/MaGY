import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let app: FirebaseApp | undefined;
let auth: Auth | undefined;

/**
 * Lazily initializes Firebase. Returns undefined until the env vars are set,
 * so the app still runs locally without credentials.
 */
export const getFirebaseAuth = (): Auth | undefined => {
  if (auth) return auth;
  if (!firebaseConfig.apiKey || !firebaseConfig.authDomain) return undefined;
  if (!app) app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  return auth;
};
