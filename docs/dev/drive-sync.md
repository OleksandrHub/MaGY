# Drive sync: record stamps, tombstones and snapshots

Data syncs through a `magy-data.json` file on the user's Google Drive. Code
lives in `src/sync/`. It replaced the Firestore snapshot flow; old snapshots
stay in Firestore under `sync/{uid}` and the app no longer reads them.

Signing out drops the Drive token. Nothing is sent on sign-out: unsent changes stay in the account's local database.

Pull reads the file, merges it into the local data and applies the result
locally; it never writes to Drive. Push reads the file, merges local data into it
and writes the merged result; it never changes local data, so records that are
newer on Drive survive. The buttons always read the file. Automatic sync (below)
is off until the user turns it on in settings.

There is no backend, so there is no refresh token: an access token lasts about
an hour. When it expires the button asks to connect again (one click, no
auto-opened windows). The Drive account email is stored per MaGY account
(`src/sync/driveHint.ts`) and passed as `login_hint`, so Google can skip the
account chooser.

Sync needs a signed-in account. Guests get no sync card and no sync button, and
`runDriveSync` reports `Disabled` for them.

## Where the plan's assumptions met the code

- There is no single `store`: data lives in nine Dexie tables
  (`LOCAL_TABLE_NAMES` in `src/lib/db.ts`), each fronted by its own Zustand
  store. App config lives in localStorage under `APP_CONFIG_KEYS`.
- Every record already has a stable `id` (`crypto.randomUUID()`).

## Stamps are set by Dexie hooks, not by stores

`installSyncStamps` (`src/sync/stamps.ts`) hooks every table:

- `creating` and content-changing `updating` set `updatedAt` (ISO) and
  `updatedBy` (device id from `src/sync/device.ts`, `web-xxxxxxxx`). A change
  counts as content only when the new value differs from the stored one
  (compared as JSON), so rewriting a record with identical content keeps its
  stamp.
- Stores keep in-memory copies without stamp fields and often `put` them
  back. Dexie sees that as "remove `updatedAt`"; the hook restores the stored
  stamp instead of restamping, otherwise every idempotent rewrite would make
  the record look freshly edited and win every merge.
- Writes inside a transaction passed to `markRemoteTransaction` are not
  stamped: `applySnapshot` must keep the winner's stamp, or changes would
  bounce between devices forever.

Notes already had `updatedAt`; the hook keeps it current, so the notes list
order is unchanged in meaning.

## Deletion: a tombstone table instead of `deleted: true` in place

Fourteen call sites hard-delete records and every list in the UI would need a
filter. Instead the `deleting` hook writes `{ table, id, updatedAt, updatedBy }`
into the `tombstones` table (Dexie v8) after the delete succeeds.
`buildSnapshot` merges live records with tombstones, so the file still carries
`deleted: true` records exactly as the plan's format describes. `clear()`
(selective reset) fires no hooks and leaves no tombstones: a reset device gets
its data back from Drive on the next sync.

Tombstones are never pruned yet (plan: after 30 days).

## Records written before stamps existed

They have no `updatedAt`. Instead of stamping them "now" (the device that
migrates last would win everything), they read as `1970-01-01T00:00:00.000Z`
/ `legacy`. Any real edit beats them. When both sides are legacy, the file
wins, so a fresh device adopts the file instead of pushing its defaults.
The same rule covers config keys seen for the first time.

## Ties

`isNewer` compares `updatedAt`, then `updatedBy`, then the JSON of the record,
so both sides of a merge always pick the same winner.

## Config

`settings` from the plan became a `config` collection: one record per
`APP_CONFIG_KEYS` entry, so a language change on one device does not overwrite
schedule edits on another. localStorage has no hooks, so each key's stamp is
kept in `magy-sync-config-stamps` with a hash of its value; a changed hash at
build time means a local edit. Only `APP_CONFIG_KEYS` are ever written from a
file.

## applySnapshot

`applySnapshot(merged, local)` writes only records whose merged winner is not
the very object from `local`, and skips any record whose current stamp no
longer matches `local` — it was edited while the sync ran, and the next cycle
picks it up. The result lists the changed
tables and config keys for the engine to act on.

`migrate` also accepts the old Firestore payload (`app: 'magy-sync'`,
`version: 2`), so the last cloud snapshot can seed the first Drive file.

## Received changes

Tables are reloaded by `src/sync/refreshStores.ts`, persisted config stores by
`src/sync/refreshConfig.ts` (rehydrate). Without the rehydrate a store would
keep the old value in memory and write it back over the received one. A new key
in `APP_CONFIG_KEYS` needs its store added there. A toast lists what arrived.

## Backups

`magy-backup-<date>_<time>.json` files next to the data file, marked with the
`magyBackup` app property; record counts and the device name live in app
properties too, so listing does not download them. The newest five are kept,
older ones go to the Drive trash. A backup with a name of its own (`label` app
property) is left out of that rotation and stays until deleted by hand.

Rotation (`trimBackups` in `src/sync/backups.ts`) runs in two places: right
after a backup is created, and whenever the sync card lists the backups. It
used to run only after a create, which left more than five when a device that
never created a backup (or an older build) was the one that looked. Two details
make it hold:

- The file just created is counted even if Drive's search has not listed it
  yet. The listing is eventually consistent; without this the newest copy was
  missing from the count and one extra backup always survived.
- Trashing uses `allSettled`: a failed trash of an old copy must not fail the
  sync cycle or the listing.

Named backups are never counted and never trashed by rotation; only the user
deletes them.

The first sync of a day that changes anything copies the cloud file as it was
before the change. A manual backup stores the state of this device. A failed
backup stops that cycle, so nothing is overwritten without a copy.

A restore first backs up the current state of the device, so it can be undone.

Restoring stamps every restored record and tombstones every removed one with
the current time. With the old stamps the next merge would bring the newer
cloud versions straight back.

## Automatic sync

`src/sync/autoSync.ts`, started by `useDriveSyncWatch`, switched by the
`autoSync` flag in `useDriveSyncStore` (localStorage `magy-drive-auto-sync`,
off by default, toggle in the settings sync card). It never opens a sign-in
window: when the token expired, status is `NeedsLogin` and it does nothing.

- Push is debounced 10 s after the last local change and never closer than
  1 min to the previous push. Hiding the tab flushes it at once. The sync card
  shows a countdown to the next push (`nextPushAt` in the store). A push cycle
  pulls first, so local data already holds what is on Drive.
- Pull runs on start, when the tab becomes visible, when the network comes
  back (at most once a minute) and every 10 min while the tab is visible.
  Automatic pulls pass `onlyIfChanged`: the file is downloaded only when its
  Drive `version` differs from `remoteVersion` in the sync state.
- `remoteVersion` is saved after a pull, and after a push only when the merged
  result equals the local snapshot (local already had everything on Drive).
  Otherwise the next pull must download the file.
- Automatic runs are quiet: a toast appears only when something arrived.
- A push writes nothing when the merged file equals the cloud file.

## Schedule file for Claude

`src/sync/scheduleExport.ts` writes `magy-schedule.json` after every push
cycle, only when its content hash changed (`magy-drive-schedule-<db>` keeps the
file id and the hash). It is one-way: nothing reads it back into the app.

Content: tasks (not slots) from 7 days back to 60 days ahead grouped by day
and sorted by time, plus active tasks without a date. Per task: title, time,
estimate, actual minutes, priority, importance, state (`todo`, `in_progress`,
`done`, `skipped`), `overdue`, type, project names, rest flag and subtask
counts. Subtask titles with done flags are included only from yesterday to
7 days ahead, to keep the file small. Archived tasks, descriptions, notes and
money data are never exported. A failed export does not fail the sync.

## Incident 2026-12-17: whole-list writes restamp every record

Symptom: ticks made on one device never reached another; all 478 tasks on
Drive carried `updatedAt` within 4 ms of each other from a single device.

Cause: merge picks the newer `updatedAt`, but several writers rewrite whole
lists through `bulkPut`, and the hook stamped every rewritten record as "now":

- `persist` in `useTaskStore` wrote the entire task list on every change.
- `useTaskStore.init` rewrote the whole table when one row changed during
  migration, and `init` runs after every pull that changed tasks.
- A snapshot restore stamps all restored records with one time by design.

The device that acted last then won every record, including ones it never
touched, so edits made on the other device lost the merge, and a push from
that device found nothing to write.

Fixes: the hook compares content before stamping, `persist` writes only
changed tasks, and `init` writes only rows changed by migration. Other stores
still call `bulkPut` with whole lists (see `drive-sync-plan.md`); the hook
guard makes that harmless for unchanged records.

After a restore, push before pulling on another device: the restore makes
this device's records the newest by design.

## What the last run changed

`ApplyResult` carries `recordCounts` (records applied per table on a pull, or
records that differ from the cloud file on a push, found by comparing stamps and
the deleted flag) and `pushedSettings`. The runner stores the last non-empty
result in `useDriveSyncStore.lastResult` (localStorage `magy-drive-last-result`)
and the sync card shows it, so a mass rewrite shows up as a large count. Runs
that change nothing do not overwrite it.

See `drive-sync-plan.md` for open work.
