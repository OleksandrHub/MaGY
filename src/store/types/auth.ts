// #region Types

export interface AuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  hasPassword: boolean;
}

export interface KnownAccount {
  uid: string;
  email: string;
  hidden?: boolean;
  slot?: string;
  hasPassword?: boolean;
}

export type AuthStatus = (typeof AuthStatus)[keyof typeof AuthStatus];

export interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
  knownAccounts: KnownAccount[];
  pendingEmail: string | null;
  // Uses the app without an account — see docs/dev/guest-mode.md.
  guest: boolean;

  initAuth: () => void;
  setUser: (user: AuthUser | null) => void;
  setPendingEmail: (email: string | null) => void;
  setGuest: (guest: boolean) => void;
  signOut: () => Promise<void>;
  switchAccount: (email: string) => Promise<void>;
  addAccount: (email?: string) => Promise<void>;
  cancelAddAccount: () => void;
  setAccountHidden: (uid: string, hidden: boolean) => void;
  forgetAccount: (uid: string) => Promise<void>;
  refreshKnownAccounts: () => void;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<AuthActionResult>;
  deleteAccount: (password: string) => Promise<AuthActionResult>;
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
}

// #endregion

// #region Constants

export const AuthStatus = {
  Loading: 'loading',
  Restoring: 'restoring',
  Ready: 'ready',
  Unconfigured: 'unconfigured',
} as const;

export const AUTH_STORAGE_KEYS = {
  KnownAccounts: 'magy-known-accounts-v1',
  LastSession: 'magy-last-session-v1',
  Guest: 'magy-guest-mode',
} as const;

export const MAX_KNOWN_ACCOUNTS = 10;

export const AUTH_ERROR_KEYS: Record<string, string> = {
  'auth/wrong-password': 'auth.error.invalidCredentials',
  'auth/invalid-credential': 'auth.error.invalidCredentials',
  'auth/weak-password': 'auth.error.weakPassword',
  'auth/requires-recent-login': 'auth.error.recentLogin',
  'auth/too-many-requests': 'auth.error.tooManyRequests',
};

export const AUTH_ERROR_FALLBACK_KEY = 'auth.error.generic';

// #endregion
