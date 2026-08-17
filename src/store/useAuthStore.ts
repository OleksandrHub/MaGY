import { create } from 'zustand';
import {
  onAuthStateChanged,
  updatePassword,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  type User,
} from 'firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase';

export interface AuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

type AuthStatus = 'loading' | 'ready' | 'unconfigured';

interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
  initAuth: () => void;
  setUser: (user: AuthUser | null) => void;
  /**
   * Reauthenticates with the current password and sets a new one.
   * Returns false + a translation key on failure (wrong password, weak…).
   */
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  /**
   * Reauthenticates with the current password and permanently deletes the
   * account. Returns false + a translation key on failure.
   */
  deleteAccount: (password: string) => Promise<{ ok: boolean; error?: string }>;
}

const toAuthUser = (user: User): AuthUser => ({
  uid: user.uid,
  email: user.email ?? '',
  emailVerified: user.emailVerified,
});

/** Maps a Firebase Auth error code to a UI translation key. */
const mapAuthError = (error: unknown): string => {
  const code = (error as { code?: string })?.code ?? '';
  if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') return 'auth.error.invalidCredentials';
  if (code === 'auth/weak-password') return 'auth.error.weakPassword';
  if (code === 'auth/requires-recent-login') return 'auth.error.recentLogin';
  if (code === 'auth/too-many-requests') return 'auth.error.tooManyRequests';
  return 'auth.error.generic';
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: 'loading',

  /** Subscribes once; sets 'unconfigured' when Firebase env vars are missing. */
  initAuth: () => {
    const auth = getFirebaseAuth();
    if (!auth) {
      set({ status: 'unconfigured' });
      return;
    }
    onAuthStateChanged(auth, (user) => {
      set({ user: user ? toAuthUser(user) : null, status: 'ready' });
    });
  },

  setUser: (user) => set({ user }),

  changePassword: async (currentPassword, newPassword) => {
    const auth = getFirebaseAuth();
    const user = auth?.currentUser;
    if (!auth || !user || !user.email) return { ok: false, error: 'auth.error.generic' };
    try {
      await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(user.email, currentPassword)
      );
      await updatePassword(user, newPassword);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mapAuthError(error) };
    }
  },

  deleteAccount: async (password) => {
    const auth = getFirebaseAuth();
    const user = auth?.currentUser;
    if (!auth || !user || !user.email) return { ok: false, error: 'auth.error.generic' };
    try {
      await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(user.email, password)
      );
      await deleteUser(user);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mapAuthError(error) };
    }
  },
}));
