# Visual system

## Font

One family, Onest, for body and headings. Comfortaa and Unbounded were dropped:
their Cyrillic is stylised (т reads as m, и as u), which made Ukrainian titles
hard to read. Files live in `public/fonts/onest-*.woff2` (variable, 100–900),
declared in `index.html` so text renders before the bundle loads.

## Tokens

Surfaces step up in lightness: `--magy-bg` < `--magy-surface` <
`--magy-surface-2` < `--magy-surface-hover`. The shadcn variables (`--card`,
`--border`, `--muted`) point at the same values, so cards and `magy-*`
utilities cannot drift apart. `--radius` is 0.875rem.

## Truncated text

`useOverflowTitles` (mounted in `App`) sets a native `title` on any element
with `text-overflow: ellipsis` that is actually clipped, when the pointer
enters it. New `truncate` elements need no extra markup.

## Dashboard

- Habits appear once: «Today's Focus» skips habit rows while the Habits widget
  is visible.
- «Habits» and project «remaining» count a series as one item.
- «Weekly Progress» counts only tasks due inside the current week; before, any
  future due date inflated the total.

## Text size

Onest has a lower x-height than Comfortaa, so the same size reads smaller.
The root font size is 17px (was 16px), which scales every rem-based utility
and spacing together. Arbitrary `text-[11px]` / `text-[10px]` were replaced
with `text-xs` / `text-[0.6875rem]` so small labels follow the root size.

## Buttons

Call sites colour buttons with `bg-magy-*!` overrides (violet and teal pastels,
solid pink, yellow). `Button` rewrites them in `calmClassName`: violet/teal
become a neutral surface with a border, error/warning/success become a tinted
soft fill with coloured text. The accent (lime, or the colour picked in Settings) is a calm outlined button: a 15% fill, a thin border and accent-coloured text. The default variant matches it. No button is a solid pastel any more.
New code should use the `default`, `secondary`, `outline` and `destructive`
variants instead of colour overrides.

Soft buttons drop `text-magy-dark-bg` (it was meant for the solid fill) so the
coloured text stays readable.

## Card titles

`CardTitle` replaces lime, violet, teal and error title colours with the
neutral card foreground. Per-card colours made the light theme look noisy, and
red titles made whole cards read as warnings.

## Task cards, dialogs, calendar, Pomodoro

- Card badges are uniform outlined chips (`Chip` in `TaskBadges.tsx`), left-
  aligned and wrapping. Colour is reserved for state: overdue (red), due today
  (accent), streak (amber), in progress (teal). Priority is a coloured dot.
- The streak chip shows from 1; before it needed 2, so new streaks were hidden.
- Project selection in the create and edit dialogs is `ProjectPicker`: a
  searchable multi-select popover with removable chips, instead of one button
  per project. The dialogs are wider and keep the submit button pinned.
- The calendar fills the viewport height; the hour grid scrolls inside it.
  Time blocks are 64px per hour, at least 40px tall, and show the full title
  (two lines) instead of a shortened one.
- Pomodoro: timer and settings share the left column, task binding and
  notifications the right, so neither column leaves a gap.

## Notes, Analytics, Reports, Support

- Notes: a click or tap on a card opens it (a click that ends a text selection does not). Only pin stays on the card; share and delete live in a "more" menu. On small screens the note modal is full-screen.
- Analytics: the "What to act on" block on top turns the numbers into advice (postponed tasks, overspending, estimate error, weakest goal, best weekday). The grid has three columns on wide screens.
- Reports: copy, download formats and the work PDF are one Export menu.
- Support: the suggestion form is collapsed behind a button once suggestions exist.
