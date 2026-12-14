export const SILENT_GOOGLE_ERRORS = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

export const GOOGLE_SIGN_IN_ERROR_KEYS: Record<string, string> = {
  'auth/popup-blocked': 'auth.error.popupBlocked',
  'auth/operation-not-allowed': 'auth.error.googleDisabled',
  'auth/account-exists-with-different-credential': 'auth.error.emailInUse',
};

export const GOOGLE_SIGN_IN_FALLBACK_KEY = 'auth.error.generic';
