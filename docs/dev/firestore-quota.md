# Firestore quota — what actually grows

The project runs on the Firebase **Spark** (free) plan:

| Limit | Value |
| --- | --- |
| Stored data | 1 GiB |
| Document writes | 20 000 / day |
| Document reads | 50 000 / day |

Measured contributions, largest first.

## 1. Sync snapshots — the real cost

`useSyncStore.push()` serializes **the entire local database** (tasks, projects,
notes, goals, wallets, transactions, tax entries + config) into JSON and splits
it into `CHUNK_CHARS` (250 000 char) documents under
`sync/{uid}/snapshots/{id}/chunks/{index}`.

Two properties make this the dominant term:

- every push uploads a **full copy**, not a diff — changing one task rewrites
  everything;
- nothing expired automatically before `KEEP_SNAPSHOTS` was introduced.

A 500 KB snapshot pushed 3×/day is ~0.5 GB/year — half the entire plan, from
one user, with no deletions.

**Mitigation:** `pruneSnapshots()` runs after every successful push and keeps
only the newest `KEEP_SNAPSHOTS` (5). Storage now plateaus instead of growing.
The UI surfaces `usedBytes()` / `quotaRatio()` and warns from
`QUOTA_WARN_RATIO` (80%).

If snapshots ever need to grow again, the fix is incremental sync (upload
changed rows only), not a bigger retention window.

## 2. Presence heartbeat — the write-quota term

`users/{uid}.onlineAt` was written every 60 s per open tab: 1440 writes/day
per device, ~7% of the daily write quota for a green dot, doubling with a
second device.

**Mitigation:** `HEARTBEAT_MS` is 5 min and `beat()` skips writes while
`document.visibilityState === 'hidden'`, so background tabs cost nothing.
`PRESENCE_ONLINE_MS` was widened to 12 min to tolerate two missed beats —
these two constants must always be changed together, or users flicker offline.

## 3. Chat messages — negligible

~250 bytes per message. Even 200 messages/day is ~17 MB/year, against a 1 GiB
ceiling. Messages are already paginated (`CHAT_PAGE_SIZE` = 50) so reads stay
bounded too. No action needed.

## 4. Tasks — not in Firestore at all

Tasks, notes, goals and budget rows live in local IndexedDB (Dexie). They only
reach Firestore inside sync snapshots, so their cost is covered by §1.
Growing task counts affect render performance, not the Firebase bill.

## Query rules that affect cost

Security rules gate collection queries on membership fields, so every query
**must** filter on the same field the rule checks
(`participantUids` / `memberUids`) — otherwise Firestore rejects the whole
query with `permission-denied` before reading anything. Composite indexes for
those pairs live in `firestore.indexes.json`.
