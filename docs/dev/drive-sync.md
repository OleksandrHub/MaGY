# Drive sync: record stamps, tombstones and snapshots

Data syncs through a `magy-data.json` file on the user's Google Drive. Code
lives in `src/sync/`. It replaced the Firestore snapshot flow; old snapshots
stay in Firestore under `sync/{uid}` and the app no longer reads them.

Signing out drops the Drive token. Nothing is sent on sign-out: unsent changes stay in the account's local database.

Sync is manual, there are no timers or change triggers. Pull reads the file,
merges it into the local data and applies the result locally; it never writes
to Drive. Push reads the file, merges local data into it and writes the merged
result; it never changes local data, so records that are newer on Drive survive.
Neither mode shortcuts on a remembered file version, both always read the file.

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
  `updatedBy` (device id from `src/sync/device.ts`, `web-xxxxxxxx`).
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

The first sync of a day that changes anything copies the cloud file as it was
before the change. A manual backup stores the state of this device. A failed
backup stops that cycle, so nothing is overwritten without a copy.

A restore first backs up the current state of the device, so it can be undone.

Restoring stamps every restored record and tombstones every removed one with
the current time. With the old stamps the next merge would bring the newer
cloud versions straight back.
