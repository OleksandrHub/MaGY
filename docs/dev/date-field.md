# Dates are picked with `DateField`, never `<input type="date">`

## The native input was wrong twice over

The tax entry form used `<Input type="date">`. Two problems, both visible to
the user:

- It renders the **OS/browser** date picker, not the app's. Nothing about it
  matches the theme, and `[color-scheme:dark]` only tints the widget's chrome.
- Its field order follows the **browser locale**, not the app language. On a
  browser set to en-US that is MM/DD/YYYY, so a Ukrainian-language app asked
  for the month first.

Neither is fixable from CSS or props — the control belongs to the platform.

## One shared picker

`src/components/DateField.tsx` is a Popover wrapping the app's own `Calendar`.
It reads and writes `YYYY-MM-DD` strings and renders the value through
`formatDateString`, which uses the **app** locale (uk → `19 вер. 2026`, day
first).

It moved out of `src/modules/support/` when the tax form became its second
caller (RULES.md rule 6). Its translation key moved with it:
`support.filter.dateClear` → `date.clear`.

## `clearable`

Defaults to true, showing a «clear» button that emits `''`. Pass
`clearable={false}` where the date is required — the tax entry does, since an
entry with no date cannot be filed into a quarter.

## Do not reach for the native input again

If a new form needs a date, use `DateField`. The `Calendar` underneath is
lazy-loaded (`calendar-impl`), so it costs nothing until a picker is opened —
see RULES.md rule 8.
