import { DEFAULT_AVATAR_EMOJI } from '@/utils/ui';
import type {
  FriendRequest,
  Share,
  ShareEntityType,
  SharePermission,
  UserProfile,
} from '@/types';

// #region Types

export interface CommunityUser {
  uid: string;
  email: string;
  emails?: string[];
  username?: string;
  displayName?: string;
  avatarEmoji?: string;
  avatarColor?: string;
  private?: boolean;
  stars?: string[];
  friendCount?: number;
  onlineAt?: string;
}

export interface FriendRequestWithUser extends FriendRequest {
  user: CommunityUser;
}

export interface ShareWithUser extends Share {
  user: CommunityUser;
}

export interface ProfileUpdateResult {
  ok: boolean;
  error?: string;
}

export interface ShareSnapshot {
  title: string;
  emoji?: string;
  content?: string;
}

export type ShareDirection = (typeof ShareDirection)[keyof typeof ShareDirection];

export interface CommunityState {
  available: boolean;
  ready: boolean;
  profile: CommunityUser | null;
  friends: CommunityUser[];
  incoming: FriendRequestWithUser[];
  outgoing: FriendRequestWithUser[];
  receivedShares: ShareWithUser[];
  sentShares: ShareWithUser[];
  searchResults: CommunityUser[];
  searching: boolean;
  init: (user: { uid: string; email: string }, displayName?: string) => void;
  reset: () => void;
  searchUsers: (query: string) => Promise<void>;
  sendRequest: (toUid: string) => Promise<void>;
  respondRequest: (requestId: string, accept: boolean) => Promise<void>;
  shareEntity: (
    entityType: ShareEntityType,
    entityId: string,
    toUid: string,
    permission: SharePermission,
    snapshot?: ShareSnapshot
  ) => Promise<void>;
  unshare: (shareId: string) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<ProfileUpdateResult>;
  addEmail: (email: string) => Promise<boolean>;
  removeEmail: (email: string) => Promise<boolean>;
  toggleStar: (uid: string) => Promise<void>;
}

export interface PermissionOption {
  value: SharePermission;
  icon: React.ReactNode;
  labelKey: string;
  hintKey: string;
}

// #endregion

// #region Props

export interface CommunityModuleProps {
  onNavigate?: (view: string) => void;
}

export interface AvatarProps {
  user: CommunityUser;
  size?: string;
}

export interface FriendCountProps {
  count?: number;
}

export interface StarButtonProps {
  user: CommunityUser;
}

export interface ProfileShellProps {
  children: React.ReactNode;
}

export interface ProfileCardProps {
  profile: CommunityUser | null;
  onNavigate?: (view: string) => void;
}

export interface UserRowProps {
  user: CommunityUser;
  children?: React.ReactNode;
}

export interface ShareEntityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entityType: ShareEntityType;
  entityId: string;
  entityTitle: string;
  entityEmoji?: string;
  entityContent?: string;
}

// #endregion

// #region Constants

export const ShareDirection = {
  Received: 'received',
  Sent: 'sent',
} as const;

export const COMMUNITY_COLLECTION = {
  Users: 'users',
  FriendRequests: 'friendRequests',
  Shares: 'shares',
} as const;

export const SEARCH_TIMEOUT_MS = 8000;

export const PROFILE_TIMEOUT_MS = 6000;

export const SEARCH_RESULT_LIMIT = 10;

export const FRIEND_SEARCH_MIN = 5;

export const AVATAR_EMOJIS = [
  DEFAULT_AVATAR_EMOJI,
  '😎',
  '🦊',
  '🐱',
  '🐶',
  '🚀',
  '🌙',
  '🔥',
  '💎',
  '🎧',
  '🍀',
  '🌟',
];

export const FRIEND_PAGE_SIZE = 10;

export const SHARE_PAGE_SIZE = 5;

export const PAGE_SIZES = [5, 10, 15];

export const ENTITY_EMOJI: Record<ShareEntityType, string> = {
  PROJECT: '📁',
  TASK: '✅',
  NOTE: '📝',
  GOAL: '🎯',
};

export const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export const CARD_CLASS = 'bg-magy-surface border-magy-border text-magy-text';
export const INPUT_CLASS = 'bg-magy-surface-2 border-magy-border text-magy-text';
export const ROW_CLASS = 'flex items-center gap-2 rounded-lg bg-magy-surface-2 px-3 py-2';

// #endregion
