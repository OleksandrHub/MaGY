// #region Types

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
  isAdmin: boolean;
}

export type UserFilter = (typeof UserFilter)[keyof typeof UserFilter];

export interface AvatarSource {
  email: string;
  username?: string;
  displayName?: string;
  avatarEmoji?: string;
  avatarColor?: string;
}

export interface UserStats {
  total: number;
  admins: number;
  banned: number;
}

export interface AdminState {
  available: boolean;
  ready: boolean;
  canView: boolean;
  isAdmin: boolean;
  users: AdminUserRow[];
  init: (user: { uid: string; email: string }) => void;
  reset: () => void;
  promote: (uid: string, email: string) => Promise<void>;
  demote: (uid: string) => Promise<void>;
  setBanned: (uid: string, banned: boolean) => Promise<void>;
}

export interface AdminToolbarProps {
  total: number;
  adminsCount: number;
  bannedCount: number;
  filteredCount: number;
  search: string;
  onSearchChange: (value: string) => void;
  filter: UserFilter;
  onFilterChange: (filter: UserFilter) => void;
  onReset: () => void;
}

export interface UserGridProps {
  total: number;
  filtered: AdminUserRow[];
  pageItems: AdminUserRow[];
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  selfUid?: string;
}

export interface UserCardProps {
  user: AdminUserRow;
  isSelf: boolean;
}

export interface AdminAvatarProps {
  row: AvatarSource;
}

// #endregion

// #region Constants

export const UserFilter = {
  All: 'ALL',
  Admins: 'ADMINS',
  Banned: 'BANNED',
} as const;

// #endregion
