# Habit extension is manual

## A habit is many task rows, not one recurring task

A habit materializes as **one task row per date**: each has its own id and its
own subtasks, and they share a `seriesId`. Nothing in the app "recurs" on its
own — a date exists only if a row was created for it.

Code: `generateOccurrences` in `src/store/useTaskStore.ts`.

## Dates are only created when the user asks

Extension used to run automatically in three places: on completing an
occurrence, on skipping one, and on **every application start** (`normalizeSeries`,
now removed). The user asked for the opposite: press a button once a week and
get dates only through the end of that week.

Creating a habit was a fourth automatic path, and the one that survived
longest: `addTask` called `generateOccurrences` and materialized seven dates
the moment the habit was saved, so a new habit appeared as eight rows. So did
`duplicateTask`. Both now write a single row — the base date — and nothing
else. A habit that was never extended is exactly one task.

All four automatic paths are gone. `extendHabits` is the only thing that
creates habit dates.

Consequently there is no "how many habit tasks ahead" setting: the old
`habitAheadCount` controlled nothing after the automatic paths were removed,
and its settings field promised behaviour the app no longer had. It was
deleted along with `SETTINGS_LIMITS.habitAheadMin/Max`.

Code: `extendHabits` and `extendSeriesToWeekEnd` in `src/store/useTaskStore.ts`;
the button is `TaskListActions`.

## The horizon is the end of the calendar week, not "7 days ahead"

Extending on Saturday must produce dates through **Sunday only** — two days,
not seven. The horizon is Sunday of the current week, so pressing the button
later in the week yields fewer dates, and pressing it twice is a no-op.

Do not reintroduce a rolling `habitAheadCount` horizon: it was what made the
list fill up with dates the user never asked for.

Code: `endOfWeek` / `endOfWeekDateString` in `src/modules/tasks/dateUtils.ts`.

## A skipped occurrence leaves the list for good

Skipping means "this one can no longer be done". Such a row is filtered out of
every task-list view; the Calendar still shows it as ⏭ so the retrospective
stays honest.

Code: the `task.skipped` branch in `matchesFilter`, `src/modules/tasks/utils.ts`.
