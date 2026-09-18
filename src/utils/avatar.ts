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

// #endregion

// #region Public API

export const resolveAvatarColor = (key?: string): string =>
  AVATAR_COLOR_MAP[key ?? AVATAR_FALLBACK_COLOR] ?? AVATAR_COLOR_MAP[AVATAR_FALLBACK_COLOR];

export const avatarInitial = (source: {
  email: string;
  username?: string;
  displayName?: string;
}): string => emailInitial(source.username || source.displayName || source.email);

export const emailInitial = (email?: string): string =>
  (email || AVATAR_FALLBACK_INITIAL).charAt(0).toUpperCase();

// #endregion
