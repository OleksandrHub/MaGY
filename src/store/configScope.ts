import {
  ACCOUNT_CONFIG_KEYS,
  CONFIG_OWNER_KEY,
  CONFIG_SAVED_PREFIX,
  PENDING_EMAIL_KEY,
  SHARED_CONFIG_SCOPE,
} from './types/configScope';

const scopedKey = (key: string, scope: string) => `${key}@${scope}`;

const save = (scope: string) => {
  for (const key of ACCOUNT_CONFIG_KEYS) {
    const value = localStorage.getItem(key);
    if (value === null) localStorage.removeItem(scopedKey(key, scope));
    else localStorage.setItem(scopedKey(key, scope), value);
  }
  localStorage.setItem(CONFIG_SAVED_PREFIX + scope, '1');
};

const load = (scope: string) => {
  for (const key of ACCOUNT_CONFIG_KEYS) {
    const value = localStorage.getItem(scopedKey(key, scope));
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  }
};

export const applyConfigScope = (uid: string | null, lastUid: string | null): boolean => {
  try {
    const target = uid ?? SHARED_CONFIG_SCOPE;
    const owner = localStorage.getItem(CONFIG_OWNER_KEY) ?? uid ?? lastUid ?? SHARED_CONFIG_SCOPE;
    if (owner === target) {
      localStorage.setItem(CONFIG_OWNER_KEY, target);
      return false;
    }
    save(owner);
    const inheritsGuest = owner === SHARED_CONFIG_SCOPE && !localStorage.getItem(CONFIG_SAVED_PREFIX + target);
    if (!inheritsGuest) load(target);
    localStorage.setItem(CONFIG_OWNER_KEY, target);
    return !inheritsGuest;
  } catch {
    return false;
  }
};

export const dropConfigScope = (scope: string): void => {
  for (const key of ACCOUNT_CONFIG_KEYS) localStorage.removeItem(scopedKey(key, scope));
  localStorage.removeItem(CONFIG_SAVED_PREFIX + scope);
};

export const keepPendingEmail = (email: string | null): void => {
  if (email) sessionStorage.setItem(PENDING_EMAIL_KEY, email);
};

export const takePendingEmail = (): string | null => {
  try {
    const email = sessionStorage.getItem(PENDING_EMAIL_KEY);
    sessionStorage.removeItem(PENDING_EMAIL_KEY);
    return email;
  } catch {
    return null;
  }
};
