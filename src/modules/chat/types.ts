import type { DirectMessage, ProjectMessage, ChatTyping, DmThread } from '@/types';

// #region Types

export type { DirectMessage, ProjectMessage, ChatTyping, DmThread };

export interface DirectThread {
  peerUid: string;
  messages: DirectMessage[];
  unread: number;
  lastAt: string;
}

export interface ChatState {
  available: boolean;
  ready: boolean;
  denied: boolean;
  threads: DmThread[];
  messages: DirectMessage[];
  hasMore: boolean;
  typingMarks: ChatTyping[];
  peerUid: string | null;
  dockOpen: boolean;
  sending: boolean;
  loadingMore: boolean;
  incoming: DirectMessage | null;
  init: (user: { uid: string }) => void;
  reset: () => void;
  selectPeer: (uid: string | null) => void;
  setDockOpen: (open: boolean) => void;
  openDock: (peerUid?: string | null) => void;
  loadMore: () => Promise<void>;
  sendMessage: (peerUid: string, text: string) => Promise<boolean>;
  editMessage: (id: string, text: string) => Promise<void>;
  deleteMessage: (id: string) => Promise<void>;
  markThreadRead: (peerUid: string) => Promise<void>;
  setTyping: (chatKey: string, memberUids: string[]) => void;
  clearTyping: (chatKey: string) => void;
  clearIncoming: () => void;
}

// #endregion

// #region Props

export type PresenceDotSize = (typeof PresenceDotSize)[keyof typeof PresenceDotSize];

export interface PresenceDotProps {
  onlineAt?: string;
  size?: PresenceDotSize;
  standalone?: boolean;
}

export interface MessageBubbleProps {
  mine: boolean;
  authorLabel?: string;
  text: string;
  at: string;
  editedAt?: string;
  seenByOthers?: boolean;
  onSave?: (text: string) => void;
  onDelete?: () => void;
}

export interface RichTextProps {
  text: string;
}

export interface PeerRowProps {
  uid: string;
  name: string;
  snippet: string;
  unread: number;
  avatarEmoji?: string;
  avatarColor?: string;
  onlineAt?: string;
  selected?: boolean;
  onSelect: (uid: string) => void;
}

export interface ChatPeerListProps {
  onSelect: (uid: string) => void;
}

export interface ChatNotificationsProps {
  onOpenProjects: () => void;
}

// #endregion

// #region Constants

export const TYPING_TTL_MS = 6000;

export const PRESENCE_ONLINE_MS = 12 * 60 * 1000;

export const HEARTBEAT_MS = 5 * 60 * 1000;

export const CHAT_PAGE_SIZE = 50;

export const TYPING_TTL_SECONDS = 120;

export const DM_KEY_PREFIX = 'dm:';

export const PROJECT_KEY_PREFIX = 'project:';

export const TYPING_THROTTLE_MS = 3000;

export const PEER_SEARCH_MIN = 5;

export const THREAD_PREVIEW_LIMIT = 50;

export const TYPING_MARK_LIMIT = 100;

export const PresenceDotSize = {
  Small: 'size-2',
  Default: 'size-2.5',
} as const;

export const CHAT_COLLECTION = {
  DirectMessages: 'directMessages',
  DmThreads: 'dmThreads',
  Typing: 'chatTyping',
  Users: 'users',
} as const;

// #endregion
