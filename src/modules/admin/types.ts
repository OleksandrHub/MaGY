/** A user row shown in the admin portal. */
export interface AdminUserRow {
  uid: string;
  email: string;
  username?: string;
  displayName?: string;
  avatarEmoji?: string;
  avatarColor?: string;
  private?: boolean;
  friendCount?: number;
  banned?: boolean;
  createdAt?: string;
  /** Whether the user has an admin doc (or is a super admin by email). */
  isAdmin: boolean;
}

/** List filter for the admin toolbar. */
export type UserFilter = 'ALL' | 'ADMINS' | 'BANNED';

/** The minimal profile fields needed to render an avatar. */
export interface AvatarSource {
  email: string;
  username?: string;
  displayName?: string;
  avatarEmoji?: string;
  avatarColor?: string;
}
