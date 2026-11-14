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

Code: `extendHabits` and `extendSeriesTo` in `src/store/useTaskStore.ts`;
the button is `TaskListActions`.

## The user picks the end date

`extendHabits(endDate)` materializes every date each rule produces from now
through the date the user chose in `ExtendHabitsDialog`. The dialog opens on a
week out as a suggestion only; nothing in the code decides the horizon.

Two fixed horizons were tried first and both failed the same way — the app
chose a cutoff the user had no say in:

- **Sunday of the current week.** Pressed on a Saturday, a Mon–Fri habit got
  nothing at all: the only day inside the horizon was Sunday, which the rule
  never matches, and the toast still claimed habits were "already extended".
  How much you got depended on which weekday you happened to press.
- **A rolling seven days.** Better, but still someone else's number: a habit
  you want mapped out for the month took four presses, and there was no way to
  ask for it.

Do not reintroduce a fixed horizon, and do not turn the picked date into a
saved setting that extends on its own — a stored `habitAheadCount` was what
originally filled the list with dates the user never asked for. The date is
chosen per press, deliberately.

Code: `ExtendHabitsDialog` in `src/modules/tasks/components/`;
`defaultHabitHorizon` in `src/modules/tasks/dateUtils.ts` is only the dialog's
opening suggestion.

## The loop stops at the end date, it does not build and filter

`generateOccurrences` takes `untilDate` and breaks as soon as the next date
passes it. `MAX_EXTEND_OCCURRENCES` (180) is only a guard for a rule that never
terminates.

It first built the full 180 and let the caller filter down to the picked date.
That froze the phone on a single press of «Extend habits»: every occurrence
allocates a `crypto.randomUUID()` for the task **plus one per subtask**, per
series. Ten habits with five subtasks each meant ~1800 task objects and ~10 800
uuids, nearly all of them discarded immediately — enough synchronous work to
lock the main thread in the PWA.

Generate only what is asked for. If a future caller needs a different cap,
pass a date, not a count.

Code: `generateOccurrences` and `extendSeriesTo` in `src/store/useTaskStore.ts`.

## Extension resumes from yesterday, never from the distant past

A series is topped up after its last materialized date — but clamped to
yesterday at the earliest. A habit left alone for a month has its last date far
behind; walking forward from there spends the loop budget on dates that are
already past, and the end-date filter then drops every one of them, so the
button appears to do nothing on exactly the habits that need it most.

Code: `resumeFrom` in `extendSeriesTo`.

## A skipped occurrence leaves the list for good

Skipping means "this one can no longer be done". Such a row is filtered out of
every task-list view; the Calendar still shows it as ⏭ so the retrospective
stays honest.

Code: the `task.skipped` branch in `matchesFilter`, `src/modules/tasks/utils.ts`.

## Archiving a habit stops the whole series

`extendHabits` used to pick every series with at least one non-archived row.
Restoring a single date from the archive (unarchive touches only the tapped
task), or data archived before series-wide archiving existed, left such a
series "alive" and the button kept creating new dates for a habit the user had
archived.

Rule now: a series with **any** archived row is stopped and never extended.
`init` also finishes partly archived series (archives their remaining rows) so
old data matches. To resume a habit, create it again.

Code: `extendHabits` and the migration in `init`, `src/store/useTaskStore.ts`.

## One card per habit, dates inside the card

The list shows exactly one card per habit series in every view
(`collapseHabitSeries`: the earliest open date, otherwise the latest one).
Storage is unchanged — still one row per date, each with its own subtasks.

`HabitSeriesCard` wraps `TaskCard` for the series; the footer row of the card holds ‹ › to step through the
existing dates (past and future), and «Extend to…» opens the same date picker
for this habit only (`extendSeries`). Nothing is computed automatically; dates
exist only after the user extends. The global «Extend habits» button stays.
Until the user steps away, the card follows the series' current date.

## Extending fills gaps and never inherits "skipped"

Deleting «only this date» from the middle of a series used to make the next
extension a no-op: the series' latest date was already past the chosen one, so
nothing was created, and the missing dates never came back.

`extendSeriesTo` now walks the rule's chain from the last date on or before
today (so interval habits keep their phase) up to the chosen date, steps over
dates that already exist and creates only the missing ones from today on.

New dates are copied from the series' latest open date, falling back to the
latest date: template edits (`updateTaskSeries`) never touch completed or
skipped rows, so those hold a stale template. The copy is reset
(`skipped`, `skippedAt`, `streak`, `lastCompletedDate`); a copy of a skipped
row used to be born skipped and was hidden from every list.

Code: `extendSeriesTo` in `src/modules/tasks/habitSeries.ts`.

## Jumping to a date

The date in the card footer opens a calendar grid (`SeriesDatePicker`). Only
dates that exist in the series are selectable; completed dates are bold and
skipped ones struck through. Picking a day shows that date's own row.
