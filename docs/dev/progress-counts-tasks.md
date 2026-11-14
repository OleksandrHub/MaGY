# Project progress counts tasks, not subtasks

## One task is one unit

Progress of a project is `completed tasks ÷ (completed + active tasks)`.

It used to be subtask-weighted: a task with subtasks contributed one unit per
subtask, and only a task without subtasks counted as one. That made a single
decomposed task dominate the bar — a project with nine finished tasks and one
unfinished task split into ten steps read as 47%, not 90%. Checking off a step
of one task moved the whole project; finishing a whole task barely did.

Code: `taskGroupCounts` / `taskGroupProgress` in `src/lib/progress.ts`.

## Skipped occurrences are not remaining work

A skipped habit occurrence ("this one can no longer be done") is neither done
nor pending, so it leaves both counts. Counting it as active would leave every
project with habits permanently short of 100%.

Archived tasks are not filtered here — callers pass the task list they already
display, and the archive views are separate.

## The percentage is shown with its counts

The bar alone hid which numbers produced it. Project cards print
`projects.progressCounts` (done / total) next to it so the figure is checkable.

Code: `renderCard` in `src/modules/projects/index.tsx`.

## Goal progress inherits the same unit

`goalProgress` averages its projects' percentages weighted by counted tasks, so
a goal linked to a 40-task project and a 2-task project is not swayed by the
small one.

## A habit series is one task

A habit stores one row per date, so counting rows made a project with three
habits read «Tasks: 142 · 95%» while the Tasks tab showed three cards.

`taskGroupCounts` now folds every series into a single unit: active while any
of its dates is still open, done when nothing is open and at least one date was
completed, left out when every date was skipped. `taskUnitCount` gives the
number printed as «Tasks: N». The project overview chips use the collapsed
list, so the numbers match the cards.

Code: `taskGroupCounts`, `taskUnitCount` in `src/lib/progress.ts`.
