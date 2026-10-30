# Sync reminder

Sync is manual: a device pushes a full snapshot, another device pulls it.
There is no merge — only pull (replace) and push. Users forgot to do either, so
`SyncBanner` shows a small cloud button with a colored dot in the bottom-right
corner (left of the chat button) in three cases. A full-width banner was too
intrusive; the message and actions open in a popover on click.

| State | Condition | Action |
| --- | --- | --- |
| `Unsent` | local write after the last sync | push |
| `Outdated` | newest snapshot is not ours and is newer than our last sync | pull (replace) |
| `Diverged` | both of the above, or outdated on a device that never synced | pull (with confirm) or push |

## How "changed" is known

`src/lib/syncMarkers.ts` keeps, per IndexedDB name (so per account), in
`localStorage` under `magy-sync-markers-<dbName>`:

- `localChangeAt`: set by Dexie `creating` / `updating` / `deleting` hooks
  registered in the `MaGYDatabase` constructor, so every instance (after an
  account switch) is tracked. A bulkPut fires one hook per row, so persisting
  and notifying are coalesced into one microtask. An `updating` hook with no
  modifications (a put of an unchanged row) is not a change.
- `syncedAt` + `snapshotId`: set after push, pull and merge. This write is
  synchronous because pull and merge reload the page right away.

Only the synced tables are hooked. App config (`APP_CONFIG_KEYS`) is not
tracked, so a settings-only change does not raise `Unsent`.

## Edge cases

- **Own snapshot looks newer.** Firestore's `onSnapshot` delivers our pushed
  snapshot before `batch.commit()` resolves, so before `markSynced` runs. The
  button stays hidden while `pushing` / `pulling`.
- **Devices that synced before markers existed.** They have `syncedAt = 0`.
  If the newest snapshot has this device's name, it is adopted as the baseline
  (`adoptLegacyBaseline`). Otherwise the device is `Diverged`: its local edits
  were never tracked, so only a merge is guaranteed not to lose data.
- **Deleting the newest snapshot.** An older snapshot becomes the newest one,
  but its `pushedAt` is not after `syncedAt`, so the device is not reported as
  outdated.
- **"Later" button.** Dismisses per session, keyed by state, `syncedAt` and
  the newest snapshot id. New edits do not bring the button back, but a new
  sync state or a new snapshot does.
- **Startup writes after a pull.** Pull reloads the page, and store inits may
  rewrite rows (habit backfill, compaction, seeding an empty table). Pull sets
  `baselinePending`; after hydration `settlePulledBaseline` waits for those
  writes and moves `syncedAt` past them, so a fresh pull never shows `Unsent`.
- **Startup writes.** Task init rewrites the table only when a backfill
  actually changed something (see `useTaskStore.init`), so an ordinary load
  does not mark the device as changed.
- **Partial restore.** The restore dialog can replace only some tables
  (e.g. wallets, transactions, taxes). It does not write app config and does
  not move the sync baseline: the replaced rows are local changes, so the
  device shows `Unsent` until the user pushes the mixed state.
