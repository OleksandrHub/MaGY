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
