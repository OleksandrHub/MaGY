# The app remembers where you were

Closing the app used to drop the open module, every filter and the scroll
position, because all of it lived in `useState`.

## One blob, device-local

`usePersistedState(key, fallback, isValid)` replaces `useState` for navigation
and filter state. Values live in one localStorage entry, `magy-ui-state`, so a
single key covers reset and sign-out.

It is deliberately absent from `APP_CONFIG_KEYS`: where one device was left is
not something a sync snapshot should impose on another. The «settings» reset
scope clears it, and so does signing out — stored ids belong to the account.

Dialogs and pagination are not remembered: a reopened dialog or a page number
that no longer fits is more surprising than helpful.

## Stored values can go stale

An enum value can be renamed, a wallet or project deleted. Two guards apply:

- `isValid` rejects a malformed value at read time (`isOneOf`, `isString`).
- Entity ids are checked at render against the live list, falling back to «all».
  They cannot be checked at read time because stores hydrate later, and shared
  projects load later still. `ProjectsModule` shows the list while the selected
  project is unknown, because `ProjectDetail` renders nothing in that case and
  has no back button.

`App` treats an unresolved session as signed in when picking a fallback view;
otherwise a reload evicted a remembered account-only module before auth settled.

## Scroll restore has to wait for layout

Restoring once was not enough. `Masonry` starts with one column and re-lays out
after mount, which moved `scrollTop` from 600 to 416, and that shifted value was
then saved as if the user had scrolled there. `useScrollMemory` now keeps
re-applying the target until the position has held for `SETTLE_MS`, gives up at
`RESTORE_TIMEOUT_MS`, and stops at once on wheel, touch, key or pointer input.
Scroll events are not saved while restoring.

## The calendar date expires

`calendar.anchor` is honoured only on the day it was saved. Opening the calendar
tomorrow on yesterday's date looks like a bug, even though the view and filter
are still restored.

Code: `src/hooks/usePersistedState.ts`, `src/hooks/useScrollMemory.ts`,
`src/utils/uiState.ts`.
