# Drive sync: work plan

Status on 2026-12-17: automatic sync, the schedule file and the restamping fix
are written and compile, but have not been run against two real devices.

## 1. Verify on two devices

Do this before turning automatic sync on for daily use.

1. Run the same build on both devices (the deployed app still has the old
   code until `pnpm deploy`).
2. On device A tick a task and press push. On device B press pull. The tick
   must appear. Repeat in the other direction.
3. Edit different tasks on A and B between syncs. Both edits must survive.
4. Edit the same task on both. The newer one wins; nothing else changes.
5. Restore a snapshot on A, push at once, then pull on B.
6. Turn automatic sync on, change a task, wait about a minute and check that
   `magy-data.json` changed once and `magy-schedule.json` shows the task.
7. Read `magy-schedule.json` through the Drive connector in Claude to confirm
   the connector sees a file created by the app. If it does not, move the
   export to a place Claude can read.

## 2. Tests

Run `pnpm add -D vitest fake-indexeddb`, then `pnpm test`. Written so far:
`src/sync/__tests__/merge.test.ts` (checked) and `stamps.test.ts` (not yet run).
Until Vitest is installed `tsc -b` fails on the test imports. Still to cover:

- `mergeSnapshot` and `mergeCollection`: newer wins, legacy stamps lose, ties
  resolve the same on both sides, tombstones beat older records.
- Stamp hook (with `fake-indexeddb`): rewriting a record with identical content
  keeps its stamp, a content change restamps, remote transactions never stamp.
- Engine with a fake Drive API: push writes nothing when the merged file equals
  the cloud file, a version change between read and write retries, pull with
  `onlyIfChanged` skips the download on an equal version.
- `buildScheduleExport`: window, grouping, overdue flag, no archived tasks.

## 3. Writers that rewrite whole lists

Stores that still call `bulkPut` with a full list: budget (21 calls), tax (8),
projects (8), goals (5), settings (5), and the archive and completed-cleanup
paths in `useTaskStore`. The hook guard stops restamping of unchanged records,
but each call still writes the whole table. Add one helper in `src/lib/` that
takes the previous and next lists and puts only the changed rows, then move
the stores over one at a time, budget first.

Done: `putChanged(table, rows)` in `src/lib/putChanged.ts` reads the stored
rows, ignores `updatedAt`/`updatedBy`, writes only rows that differ, and runs
calls on one table in order so a quick second write cannot be overtaken by the
first. `useBudgetStore` uses it for wallets and transactions. Still to move:
tax, budget plans and categories, projects, goals, settings and the archive
paths in `useTaskStore`.

## 4. Visibility

Show in the sync card what the last push and pull changed (for example
"3 tasks changed"), so a mass rewrite is noticed at once.

Done: see "What the last run changed" in `drive-sync.md`.

## 5. Later

- Prune tombstones after 30 days (already planned in the original design).
- Keep the losing version of a record in a small conflict log on Drive when
  both devices edited it between syncs.
- Option to leave chosen projects or tables out of `magy-schedule.json` and the
  main file.
