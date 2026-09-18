import type { CSSProperties } from 'react';

// #region Types

export interface NamedUser {
  email: string;
  username?: string;
  displayName?: string;
}

// #endregion

// #region Constants

export const AVATAR_COLOR_MAP: Record<string, string> = {
  violet: '#BF7CE8',
  lime: '#C7EA46',
  teal: '#1ABC9C',
  pink: '#F472B6',
  blue: '#60A5FA',
  orange: '#FB923C',
};

export const AVATAR_FALLBACK_COLOR = 'violet';
export const AVATAR_FALLBACK_INITIAL = '?';

export const AVATAR_BG_ALPHA = '26';
export const AVATAR_BORDER_ALPHA = '59';

export const AVATAR_SIZE = {
  Small: 'size-7',
  Default: 'size-9',
  Large: 'size-12',
} as const;

// #endregion

// #region Public API

export const resolveAvatarColor = (key?: string): string =>
  AVATAR_COLOR_MAP[key ?? AVATAR_FALLBACK_COLOR] ?? AVATAR_COLOR_MAP[AVATAR_FALLBACK_COLOR];

export const avatarSwatch = (key?: string): CSSProperties => {
  const color = resolveAvatarColor(key);
  return {
    backgroundColor: color + AVATAR_BG_ALPHA,
    borderColor: color + AVATAR_BORDER_ALPHA,
    color,
  };
};

export const userDisplayName = (user: NamedUser, fallback = ''): string =>
  user.username || user.displayName || user.email || fallback;

export const avatarInitial = (source: NamedUser): string => emailInitial(userDisplayName(source));

export const emailInitial = (email?: string): string =>
  (email || AVATAR_FALLBACK_INITIAL).charAt(0).toUpperCase();

// #endregion
