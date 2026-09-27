# Pomodoro task picker

Why binding a task to the timer looks the way it does. Both entries below are
bugs the user reported ("одна й та ж задача повторюється"), not hypotheticals.

---

## A habit series is many rows, not one task

**Symptom:** the same task appeared over and over in the picker — "Робота"
seven times in a row.

**Cause:** a habit materializes as **one task row per date**, each with its own
id and subtasks, all sharing a `seriesId` (see `generateOccurrences` in
`store/useTaskStore.ts`). The store keeps ~7 future occurrences ahead, so a
plain list of active tasks shows the habit once per materialized date.

**The previous "fix" made it worse:** the selector filtered
`!task.isCompleted && !task.seriesId`. That removes every habit occurrence, so
the duplicates disappeared — and with them the habits themselves. A daily 8h
work habit, the single most useful thing to run a timer against, could not be
selected at all. It also still showed duplicates for legacy habits, which have
no `seriesId` until the backfill in `useTaskStore` runs.

**Fix:** `bindableTasks` in `src/utils/taskPicker.ts` groups by `seriesId` and offers each
series **once**, choosing the occurrence that matters now: today's, else the
most recent overdue one, else the next upcoming one. The picker shows how many
dates the series has so the collapse is visible rather than silent.

Do not "fix" a duplicate-habit symptom by excluding `seriesId` again. Group,
do not drop.

## Two tasks may legitimately share a title

**Symptom:** the dropdown listed the same name twice with no way to tell which
was which.

**Cause:** duplicating a task (`duplicateTask`) copies the title verbatim, and
a plain `<option>` rendered only `task.title`. Two rows read identically even
though they were different tasks with different dates and projects.

**Fix:** the picker is a list of rows, not a `<select>`, so every entry
carries its project and due date and same-titled tasks can be told apart.

## Time is logged to a specific occurrence

`completeSession` logs focus minutes to the bound task id. For a habit that is
one **dated occurrence**, which is what Analytics needs: only `timeLog`
entries carry real timestamps, so only they can be attributed to a day
(see the sphere-balance notes). Binding a whole series would make the logged
time undatable.

## Shared picker

`TaskPicker` / `TaskPickerRow` live in `src/components/` and are used by
Pomodoro, the calendar timeline and Reports. Search runs over the whole list
before pagination, so a match is found even when it is not among the first
rows. Reports pass `includeCompleted` to `bindableTasks`; completed entries
get the `Completed` due kind instead of reading as overdue.
