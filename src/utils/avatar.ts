/**
 * Shared avatar palette: brand color keys mapped to hex.
 * Used by every module that renders profile avatars
 * (community, admin, team, …) so colors never drift apart.
 */
export const AVATAR_COLOR_MAP: Record<string, string> = {
  violet: '#BF7CE8',
  lime: '#C7EA46',
  teal: '#1ABC9C',
  pink: '#F472B6',
  blue: '#60A5FA',
  orange: '#FB923C',
};

/** Resolves a profile color key to hex, falling back to violet. */
export const resolveAvatarColor = (key?: string): string =>
  AVATAR_COLOR_MAP[key ?? 'violet'] ?? AVATAR_COLOR_MAP.violet;

/** Fallback letter when a profile has no emoji: first letter of name/email. */
export const avatarInitial = (source: {
  email: string;
  username?: string;
  displayName?: string;
}): string => (source.username || source.displayName || source.email).charAt(0).toUpperCase();
