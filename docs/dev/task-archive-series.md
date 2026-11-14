# Task archive + dialogs: what broke and why

## Archive looked dead on habit series

The task list collapses each habit series to a single «current» occurrence
(`collapseHabitSeries`). Both archive paths operated on those collapsed ids:

- «Archive all» received only the visible (collapsed) ids, so hidden future
  occurrences of the same series survived and popped back into view — the
  list never became empty.
- Archiving a single habit occurrence archived just that date; the collapse
  then revealed the next occurrence, so the card seemingly stayed put.

Fix: archiving expands to the whole series. `setTaskArchived(id, true)` and
`archiveAll(ids)` archive every non-archived member of each touched habit
series. Unarchiving a habit restores the whole series too (so it can be extended again); a plain task restores alone. The Archive tab has «Restore all».

`collapseHabitSeries` now also ignores skipped/archived dates when picking
the «current» occurrence, and keeps every archived occurrence visible so the
Archive tab shows full series history instead of one collapsed row.

## Edit modal showed stale data

`TaskDialogs` renders one shared `EditTaskModal` whose draft state is
initialized with `useState(task.…)` — without a remount, opening a second
task kept the first task's draft. Fix: dialogs are keyed by `task.id`
(remount per task) and `EditTaskModal` resyncs its draft via `useEffect`
when the task object changes.

## Delete dialog

Repaired footer layout (cancel first, full-width buttons on mobile,
explicit `type="button"`), keyed remount per task, and unpins the deleted
task(s) from «Today» so no dangling pins remain.

## Pin feedback

Pin/unpin now fires a toast and fills the pin icon while pinned, so the
action is visible even before opening the Dashboard. `TodayWidget` excludes
archived tasks — a pinned-then-archived task no longer lingers there.
