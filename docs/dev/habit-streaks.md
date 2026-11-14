# Habit streaks (🔥)

A streak is the number of consecutive occurrences of a series that were
completed, counted in schedule order (by `dueDate`), not by the day the user
pressed the checkbox. It is derived, never incremented: `recomputeStreaks` in
`habitSeries.ts` rewrites `streak` on every row of every series.

- A completed occurrence adds one.
- An open occurrence dated before today is a miss and resets the count.
- Today's and future open occurrences do not break the streak.
- A skipped occurrence is neutral: it neither adds nor resets.

This makes catching up on several missed days in one sitting count correctly,
makes every-other-day and weekly habits count (the old rule needed a completion
«yesterday»), and un-completing an occurrence takes it back out of the count.

Where it runs: `persist` and `persistChanged` in `useTaskStore` (every
mutation), `skipTask`, and the `init` migration, so existing rows are corrected
on the next start.
