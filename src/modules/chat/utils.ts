import { formatChatTime } from '@/lib/formatDateTime';
import { DM_KEY_PREFIX, PROJECT_KEY_PREFIX, PRESENCE_ONLINE_MS, TYPING_TTL_MS } from './types';
import type { DirectMessage } from './types';

// #region Public API

export const formatMessageTime = formatChatTime;

export const dmChatKey = (a: string, b: string): string =>
  `${DM_KEY_PREFIX}${[a, b].sort().join('_')}`;

export const projectChatKey = (projectId: string): string => `${PROJECT_KEY_PREFIX}${projectId}`;

export const dmPeerUid = (message: DirectMessage, me: string): string =>
  message.participantUids.find((uid) => uid !== me) ?? message.senderUid;

export const isFresh = (at: string | undefined, ttlMs: number, now = Date.now()): boolean => {
  if (!at) return false;
  const time = new Date(at).getTime();
  return Number.isFinite(time) && now - time < ttlMs;
};

export const isOnline = (onlineAt?: string, now = Date.now()): boolean =>
  isFresh(onlineAt, PRESENCE_ONLINE_MS, now);

export const isTypingFresh = (at: string, now = Date.now()): boolean =>
  isFresh(at, TYPING_TTL_MS, now);

// #endregion
