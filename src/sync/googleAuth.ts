import {
  DRIVE_SCOPE,
  DRIVE_TOKEN_KEY,
  GOOGLE_IDENTITY_SCRIPT,
  TOKEN_EXPIRY_MARGIN_MS,
  type GoogleIdentityServices,
  type GoogleTokenResponse,
  type StoredToken,
} from './types';

let identityLoading: Promise<GoogleIdentityServices> | null = null;

export const getGoogleClientId = (): string => import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';

export const isDriveSyncConfigured = (): boolean => getGoogleClientId() !== '';

export const loadGoogleIdentity = (): Promise<GoogleIdentityServices> => {
  if (window.google) return Promise.resolve(window.google);
  identityLoading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GOOGLE_IDENTITY_SCRIPT;
    script.async = true;
    script.onload = () => (window.google ? resolve(window.google) : reject(new Error('gis-missing')));
    script.onerror = () => {
      identityLoading = null;
      reject(new Error('gis-load-failed'));
    };
    document.head.append(script);
  });
  return identityLoading;
};

const readToken = (): StoredToken | null => {
  try {
    const raw = localStorage.getItem(DRIVE_TOKEN_KEY);
    return raw ? (JSON.parse(raw) as StoredToken) : null;
  } catch {
    return null;
  }
};

const saveToken = (response: GoogleTokenResponse): string => {
  const token: StoredToken = {
    value: response.access_token,
    expiresAt: Date.now() + response.expires_in * 1000 - TOKEN_EXPIRY_MARGIN_MS,
  };
  localStorage.setItem(DRIVE_TOKEN_KEY, JSON.stringify(token));
  return token.value;
};

export const clearToken = (): void => localStorage.removeItem(DRIVE_TOKEN_KEY);

export const validToken = (): string | null => {
  const token = readToken();
  return token && Date.now() < token.expiresAt ? token.value : null;
};

export const requestToken = async (prompt = '', loginHint?: string): Promise<string> => {
  const identity = await loadGoogleIdentity();
  return new Promise((resolve, reject) => {
    const client = identity.accounts.oauth2.initTokenClient({
      client_id: getGoogleClientId(),
      scope: DRIVE_SCOPE,
      login_hint: loginHint,
      callback: (response) => (response.error ? reject(new Error(response.error)) : resolve(saveToken(response))),
      error_callback: (error) => reject(new Error(error.type)),
    });
    client.requestAccessToken({ prompt });
  });
};
