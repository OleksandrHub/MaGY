# Projects page: card contents and layout

## Columns follow the content width, not the viewport

`Masonry` defaults assume the full window (2 / 3 / 4 columns from 1280 / 1760 /
2200 px). The projects page sits next to the sidebar, so at 1920 px only three
columns fit and the right and bottom of the screen stayed empty.

The page passes its own breakpoints (`PROJECT_COLUMN_BREAKPOINTS` in
`src/modules/projects/types.ts`): 1040 / 1380 / 1720 px. They are chosen so a
card keeps roughly 320 px after the sidebar and gaps. The `maxColumns` option
now defaults to 4; a value the user already saved is kept.

## A project without tasks is not at 0%

`projectProgress` returns 0 when there is nothing to count, which made an empty
life area ("Health", "Money") look like a stalled project. A card with no
counted tasks prints `projects.noTasks` instead of the bar and the
"done of total" line.

## Black and white accents

A project colour can be any hex. Near-black disappears on the dark surface and
near-white on the light one. When the relative luminance of the accent is
outside `ACCENT_EDGE_LUMINANCE` (below 0.03 or above 0.9) the top strip and the
progress fill get a thin inset ring (`needsAccentOutline`). Ordinary colours
are drawn unchanged.

## Overdue count and next task

Both come from `summarizeOpenWork` in `src/modules/projects/utils.ts`.

- Only open tasks count: not completed, not skipped, not archived. Skipped and
  archived tasks are not work that remains, the same reasoning as in
  `progress-counts-tasks.md`.
- A habit series is collapsed to its representative occurrence
  (`collapseHabitSeries`) so a daily habit is one task, not one per day.
- Overdue means `dueDate` before today. The next task is the open task with the
  earliest `dueDate` that is today or later; tasks without a date are never
  picked.

Each piece has its own toggle in the module settings, "Project card" group:
`showOverdue` and `showNextTask`.

## Search and filter

`ProjectsToolbar` sits above the cards: a name search and a segmented filter
(`ProjectFilter`: all, with overdue tasks, with a deadline). The filter choice is
persisted under `projects.filter`; the search text is not.

- Filtering runs per group (active, archived) before sorting, in
  `filterProjects`. The overdue filter reads the same `summarizeOpenWork` result
  the cards show, computed once per project in the page and passed to the card
  as `openWork`, so the badge and the filter cannot disagree.
- While a search or filter is active, manual reordering is switched off. The
  step and drag moves work on the full list, and moving a card inside a filtered
  view would place it relative to projects the user cannot see.
- An empty result prints `projects.noMatches`, not the "create the first
  project" text.

## One definition of "overdue" on the card and in the project

The card badge and the overview chips inside a project must show the same
number. `groupTasksByStatus` splits any list it is given, and it is also used by
the task list (which has to show archived tasks when the archive filter is on)
and by the team mirror list, so it cannot drop skipped or archived tasks itself.

Instead the overview passes it `withoutDroppedTasks(...)`: completed tasks stay
(they count toward progress), open tasks stay, and tasks that are skipped or
archived without being completed are removed. That is the same rule
`summarizeOpenWork` applies for the card, so both read the same set of tasks.
