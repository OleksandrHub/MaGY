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
