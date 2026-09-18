import { create } from 'zustand';
import {
  onAuthStateChanged,
  updatePassword,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase';
import { deleteDatabaseForUser } from '@/lib/db';
import { useSyncStore } from '@/store/useSyncStore';

export interface AuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

/** An account remembered on this device for quick switching (email only — never passwords). */
export interface KnownAccount {
  uid: string;
  email: string;
  /** Hidden accounts stay on the device (with their local data) but are not listed. */
  hidden?: boolean;
}

type AuthStatus = 'loading' | 'ready' | 'unconfigured';

interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
  /** Accounts seen on this device (for the switcher in Settings). */
  knownAccounts: KnownAccount[];
  /** Email prefilled on the login screen after «switch account». */
  pendingEmail: string | null;
  initAuth: () => void;
  setUser: (user: AuthUser | null) => void;
  setPendingEmail: (email: string | null) => void;
  /** Signs out; the App effect tears down all live stores. */
  signOut: () => Promise<void>;
  /** Switches to a known account: prefills its email, then signs out. */
  switchAccount: (email: string) => Promise<void>;
  /** Hides/unhides an account in the switcher (data stays on the device). */
  setAccountHidden: (uid: string, hidden: boolean) => void;
  /**
   * Removes an account from this device's list and wipes its private local
   * database. Does not delete anything remotely. Never touches the signed-in
   * account.
   */
  forgetAccount: (uid: string) => Promise<void>;
  refreshKnownAccounts: () => void;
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

/** localStorage list of accounts seen on this device (uid + email only). */
const KNOWN_ACCOUNTS_KEY = 'magy-known-accounts-v1';
const MAX_KNOWN_ACCOUNTS = 10;

const readKnownAccounts = (): KnownAccount[] => {
  try {
    const raw = localStorage.getItem(KNOWN_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as KnownAccount[];
    return Array.isArray(parsed)
      ? parsed.filter((a) => a && typeof a.uid === 'string' && typeof a.email === 'string')
      : [];
  } catch {
    return [];
  }
};

const writeKnownAccounts = (accounts: KnownAccount[]): void => {
  try {
    localStorage.setItem(KNOWN_ACCOUNTS_KEY, JSON.stringify(accounts.slice(0, MAX_KNOWN_ACCOUNTS)));
  } catch {
    /* private mode — switching just won't remember accounts */
  }
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  status: 'loading',
  knownAccounts: readKnownAccounts(),
  pendingEmail: null,

  /** Subscribes once; sets 'unconfigured' when Firebase env vars are missing. */
  initAuth: () => {
    const auth = getFirebaseAuth();
    if (!auth) {
      set({ status: 'unconfigured' });
      return;
    }
    onAuthStateChanged(auth, (user) => {
      if (user) {
        const authUser = toAuthUser(user);
        /** Remember this account for the switcher; a fresh login clears the prefill. */
        const previous = readKnownAccounts().find((a) => a.uid === authUser.uid);
        const known = [
          { uid: authUser.uid, email: authUser.email, hidden: previous?.hidden },
          ...readKnownAccounts().filter((a) => a.uid !== authUser.uid),
        ];
        writeKnownAccounts(known);
        set({ user: authUser, status: 'ready', knownAccounts: known, pendingEmail: null });
      } else {
        set({ user: null, status: 'ready' });
      }
    });
  },

  setUser: (user) => set({ user }),

  setPendingEmail: (email) => set({ pendingEmail: email }),

  signOut: async () => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    /** Best-effort snapshot before leaving — other devices see the latest state. */
    if (auth.currentUser) {
      await useSyncStore.getState().push().catch(() => {});
    }
    await firebaseSignOut(auth);
  },

  switchAccount: async (email) => {
    set({ pendingEmail: email });
    await get().signOut();
  },

  setAccountHidden: (uid, hidden) => {
    const known = readKnownAccounts().map((a) =>
      a.uid === uid ? { ...a, hidden: hidden || undefined } : a
    );
    writeKnownAccounts(known);
    set({ knownAccounts: known });
  },

  forgetAccount: (uid) => {
    if (get().user?.uid === uid) return Promise.resolve();
    const known = readKnownAccounts().filter((a) => a.uid !== uid);
    writeKnownAccounts(known);
    set({ knownAccounts: known });
    /** Best-effort: the list entry is gone even if the wipe fails. */
    return deleteDatabaseForUser(uid).catch(() => {});
  },

  refreshKnownAccounts: () => set({ knownAccounts: readKnownAccounts() }),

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
