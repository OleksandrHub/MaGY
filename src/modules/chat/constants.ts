/** A typing mark is fresh for 6s after the last keystroke. */
export const TYPING_TTL_MS = 6000;

/** A user counts as online when their heartbeat is fresher than 3 minutes. */
export const PRESENCE_ONLINE_MS = 3 * 60 * 1000;

/** How often the app writes its presence heartbeat (`users/{uid}.onlineAt`). */
export const HEARTBEAT_MS = 60 * 1000;

/** One page of a thread (newest first on the wire). «Load older» adds a page. */
export const CHAT_PAGE_SIZE = 50;

/** Server-side TTL horizon for typing marks (client ignores them after 6s anyway). */
export const TYPING_TTL_SECONDS = 120;

/** chatKey prefix for 1-on-1 chats: `dm:<minUid>_<maxUid>`. */
export const DM_KEY_PREFIX = 'dm:';

/** chatKey prefix for project chats: `project:<projectId>`. */
export const PROJECT_KEY_PREFIX = 'project:';
