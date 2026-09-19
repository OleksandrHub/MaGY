# Selective reset never breaks sync or sign-in

## Resetting data is not signing out

The «settings» scope used to clear `AUTH_STORAGE_KEYS.KnownAccounts` and
`AUTH_STORAGE_KEYS.LastSession` along with the app config. Clearing local
task data therefore logged the device out and dropped its pairing, so the
user came back to a sign-in screen and a device that no longer synced —
for an action they read as "clear my tasks".

Those two keys are gone from `RESETTABLE_STORAGE_KEYS`. No reset scope may
touch account or sync state; deleting cloud data is the separate «cloud»
scope, and signing out is the account card.

Code: `RESETTABLE_STORAGE_KEYS` in `src/modules/settings/types.ts`.

## Local data is per entity, not all-or-nothing

One «local data» tick wiped tasks, projects, notes, goals, budget and taxes
together. Each is now its own scope (`ResetScope.Tasks`, `.Projects`,
`.Notes`, `.Goals`, `.Budget`), mapped to its Dexie tables by
`RESET_SCOPE_TABLES` and cleared by `clearTables`.

`kv` is app-internal and is not offered as a scope — only the full
`clearDatabase` (used by the sync restore path) clears it.

Code: `resetSelected` in `src/modules/settings/store/useSettingsStore.ts`;
`clearTables` in `src/lib/db.ts`.

## Nothing is ticked by default

The dialog used to open with local data and settings already selected, one
misread confirm away from a wipe. It now opens empty, and `resetSelected`
refuses an empty selection.

## Clearing a table still reloads

The Zustand stores hold the rows in memory; only a reload rebuilds them from
the trimmed database. A cloud-only reset skips the reload and resets the team
store instead.
