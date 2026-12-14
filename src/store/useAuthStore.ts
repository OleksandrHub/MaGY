import { create } from 'zustand';
import { clearToken } from '@/sync/googleAuth';
import {
  onAuthStateChanged,
  updatePassword,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase';
import { deleteDatabaseForUser } from '@/lib/db';
import {
  AuthStatus,
  AUTH_ERROR_FALLBACK_KEY,
  AUTH_ERROR_KEYS,
  AUTH_STORAGE_KEYS,
  MAX_KNOWN_ACCOUNTS,
  type AuthState,
  type AuthUser,
  type KnownAccount,
} from './types/auth';
import { clearUiState } from '@/utils/uiState';
import { dropConfigScope, takePendingEmail } from './configScope';

export type { AuthUser, KnownAccount, AuthState, AuthActionResult } from './types/auth';
export { AuthStatus } from './types/auth';

// #region Internal helpers

const toAuthUser = (user: User): AuthUser => ({
  uid: user.uid,
  email: user.email ?? '',
  emailVerified: user.emailVerified,
  hasPassword: user.providerData.some((profile) => profile.providerId === EmailAuthProvider.PROVIDER_ID),
});

const mapAuthError = (error: unknown): string => {
  const code = (error as { code?: string })?.code ?? '';
  return AUTH_ERROR_KEYS[code] ?? AUTH_ERROR_FALLBACK_KEY;
};

const readKnownAccounts = (): KnownAccount[] => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEYS.KnownAccounts);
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
    localStorage.setItem(AUTH_STORAGE_KEYS.KnownAccounts, JSON.stringify(accounts.slice(0, MAX_KNOWN_ACCOUNTS)));
  } catch {
    /* private mode — switching just won't remember accounts */
  }
};

const readLastSession = (): AuthUser | null => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEYS.LastSession);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed && typeof parsed.uid === 'string' && typeof parsed.email === 'string'
      ? { uid: parsed.uid, email: parsed.email, emailVerified: !!parsed.emailVerified, hasPassword: parsed.hasPassword !== false }
      : null;
  } catch {
    return null;
  }
};

const writeLastSession = (user: AuthUser | null): void => {
  try {
    if (user) localStorage.setItem(AUTH_STORAGE_KEYS.LastSession, JSON.stringify(user));
    else localStorage.removeItem(AUTH_STORAGE_KEYS.LastSession);
  } catch {
    /* private mode — the app just falls back to the splash on next start */
  }
};

const readGuest = (): boolean => {
  try {
    return localStorage.getItem(AUTH_STORAGE_KEYS.Guest) === '1';
  } catch {
    return false;
  }
};

const writeGuest = (guest: boolean): void => {
  try {
    if (guest) localStorage.setItem(AUTH_STORAGE_KEYS.Guest, '1');
    else localStorage.removeItem(AUTH_STORAGE_KEYS.Guest);
  } catch {
    /* private mode — guest mode lasts for this session only */
  }
};

const restorableSession = (): AuthUser | null => {
  const session = readLastSession();
  return session?.emailVerified ? session : null;
};

// #endregion

// #region Store

export const useAuthStore = create<AuthState>((set, get) => ({
  user: restorableSession(),
  status: restorableSession() ? AuthStatus.Restoring : AuthStatus.Loading,
  knownAccounts: readKnownAccounts(),
  pendingEmail: takePendingEmail(),
  guest: readGuest(),

  initAuth: () => {
    const auth = getFirebaseAuth();
    if (!auth) {
      set({ status: AuthStatus.Unconfigured });
      return;
    }
    onAuthStateChanged(auth, (user) => {
      if (user) {
        const authUser = toAuthUser(user);
        const previous = readKnownAccounts().find((a) => a.uid === authUser.uid);
        const known = [
          { uid: authUser.uid, email: authUser.email, hidden: previous?.hidden },
          ...readKnownAccounts().filter((a) => a.uid !== authUser.uid),
        ];
        writeKnownAccounts(known);
        writeLastSession(authUser);
        writeGuest(false);
        set({ user: authUser, status: AuthStatus.Ready, knownAccounts: known, pendingEmail: null, guest: false });
      } else {
        writeLastSession(null);
        set({ user: null, status: AuthStatus.Ready });
      }
    });
  },

  setUser: (user) => set({ user }),

  setPendingEmail: (email) => set({ pendingEmail: email }),

  setGuest: (guest) => {
    writeGuest(guest);
    set({ guest });
  },

  signOut: async () => {
    const auth = getFirebaseAuth();
    if (!auth) return;
    if (auth.currentUser) {
      const { runDriveSync } = await import('@/sync/runner');
      await runDriveSync();
      clearToken();
    }
    await firebaseSignOut(auth);
    clearUiState();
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
    if (readLastSession()?.uid === uid) writeLastSession(null);
    set({ knownAccounts: known });
    dropConfigScope(uid);
    return deleteDatabaseForUser(uid).catch(() => {});
  },

  refreshKnownAccounts: () => set({ knownAccounts: readKnownAccounts() }),

  changePassword: async (currentPassword, newPassword) => {
    const auth = getFirebaseAuth();
    const user = auth?.currentUser;
    if (!auth || !user || !user.email) return { ok: false, error: AUTH_ERROR_FALLBACK_KEY };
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
    if (!auth || !user || !user.email) return { ok: false, error: AUTH_ERROR_FALLBACK_KEY };
    try {
      if (get().user?.hasPassword === false) await reauthenticateWithPopup(user, new GoogleAuthProvider());
      else await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
      await deleteUser(user);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: mapAuthError(error) };
    }
  },
}));

// #endregion
