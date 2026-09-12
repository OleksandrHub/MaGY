/** A typing mark is fresh for 6s after the last keystroke. */
export const TYPING_TTL_MS = 6000;

/** A user counts as online when their heartbeat is fresher than 3 minutes. */
export const PRESENCE_ONLINE_MS = 3 * 60 * 1000;

/** How often the app writes its presence heartbeat (`users/{uid}.onlineAt`). */
export const HEARTBEAT_MS = 60 * 1000;

/** Max messages pulled per chat subscription (sorted client-side, no composite index). */
export const CHAT_LIMIT = 200;

/** chatKey prefix for 1-on-1 chats: `dm:<minUid>_<maxUid>`. */
export const DM_KEY_PREFIX = 'dm:';

/** chatKey prefix for project chats: `project:<projectId>`. */
export const PROJECT_KEY_PREFIX = 'project:';
