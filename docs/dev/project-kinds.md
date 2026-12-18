# Projects and life areas

## Why two kinds

A project ends: a redesign, a coursework. Its progress, completed over counted
tasks, and its deadline mean something. A life area, such as Health or Money,
never ends. Shown as a percentage it read as a stalled project, and a
deadline made no sense for it.

`Project.kind` is `ProjectKind.Project` or `ProjectKind.Area`
(`src/modules/projects/types.ts`). The field is optional and a missing value
means a project, so stored data needs no migration and the Dexie schema is
unchanged (the field is not indexed).

## What differs for an area

- The edit dialog hides the deadline and clears it on save.
- The card shows `projects.completedThisWeek` instead of the progress bar and
  the "done of total" line, and an "area" badge. The overdue badge and next
  task still show: an area can have dated tasks.
- The project page header drops the percentage.
- The count is tasks whose `completedAt` falls on or after the start of the
  current week (`countCompletedSince`). Each completed habit occurrence counts,
  because here the question is how much was done, not how much remains.

## Defaults

The five starting categories created on a fresh install are areas. Projects
that already exist are not converted: the user changes the type in the edit
dialog.

## Not changed yet

The Goals module derives a goal's progress from its linked projects
(`goalProgress`). An area linked to a goal still contributes its completion
percentage there. If that turns out to be misleading, areas should be excluded
from `goalProgress`.

The type selector in the edit dialog is `w-fit`: stretched to the dialog width, two short options left a long empty box on the right.
