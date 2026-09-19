# Task time blocks replace settings day slots

## Time blocks live on the task, not in Settings

An earlier model configured free blocks per weekday in Settings
(`dayCapacity`, `DaySlotsRow`, `utils/capacitySlots.ts`) and attributed tasks
to blocks via a single `scheduledTime`. That put the schedule where the user
never looks while planning, so the blocks moved into the task form:
`Task.timeBlocks: { id, start, minutes }[]`, edited with `TimeBlocksField`
in both the create and edit modals next to the total estimate.

`scheduledTime` stays as a derived mirror (earliest block start) because the
calendar week/day views and drag-and-drop read it. It is recomputed on every
`addTask` / `updateTask` / `updateTaskSeries` write; never edited directly.

## DayCapacity reads today's blocks

The Tasks-module widget lists today's blocks (`start–end`, title, minutes),
the planned total, the estimate-without-blocks remainder, and pairwise
overlaps between blocks. No capacity baseline exists anymore, so there are
no bars and no settings toggle. The create modal reuses the same overlap
check as a soft barrier before adding a same-day task.

Code: `DayCapacity.tsx`, `timeBlocksOverlap` in `modules/tasks/utils.ts`.

## TimeInput is a plain 24h text field

Native `type="time"` follows the browser/OS locale and shows AM/PM for some
users; `lang="en-GB"` does not fix Firefox/Safari. `TimeInput` is now a text
field with digit auto-shaping (`1430` → `14:30`) and `normalizeTime24` as the
single parser, so the value is always `HH:mm`.

Code: `src/components/TimeInput.tsx`, `normalizeTime24` in `lib/formatDateTime.ts`.
