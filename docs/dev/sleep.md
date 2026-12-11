# Sleep log

A module (`sleep`, own page and nav item) where the user records when they actually
slept and sees the deviation from their usual schedule.

## Model

- `norm` — the usual schedule, two clock times (default 22:00–07:00). Stored
  next to the log, edited in the widget itself.
- `log` — `Record<date, SleepSegment[]>`. The date is the **morning** the user
  woke up, so a night that started at 22:00 on the 10th belongs to the 11th.
- A day holds several segments (22:00–02:00 and 05:00–07:00). Gaps between
  them are counted as awakenings.

## Rules that are easy to get wrong

- A segment whose end is not after its start crosses midnight. Duration is
  `(end - start) mod 1440`; equal times mean zero minutes and are rejected.
- Segments are ordered by their offset from noon, not by clock time, so a night
  reads 22:00 → 05:00 and not 05:00 → 22:00.
- Overlap is checked on the circle of the day: two segments overlap when either
  starts inside the other. Touching segments (end == next start) do not.
- Deviation is `actual - norm`. Oversleeping never counts as bad: the tone is
  good down to -30 min, slight down to -120 min, poor below that.

## Storage

Persisted in `localStorage` under `magy-sleep-storage` (zustand `persist`) and
listed in `APP_CONFIG_KEYS`, so backup and sync carry it. It is not a Dexie
table: adding one means a new database version, a sync payload field and a
reset scope. Move it there if the log ever needs querying across years.

Not listed in `RESETTABLE_STORAGE_KEYS` on purpose: «reset settings» should not
erase recorded nights. There is no reset scope for the log yet.

## Customization

Options live in `modules/sleep/customization.ts` (scope `sleep`, under
Settings → Modules → Sleep and the page header): show recent days, show
awakenings, how many days to list.

The dashboard has only a mini widget (`SleepMiniWidget`): today's numbers and a
button that opens the module.

## Analytics

The analytics wheel uses the average logged sleep over its period when the module
is on and any night is logged; otherwise it falls back to the manual `sleepMinutes`.
