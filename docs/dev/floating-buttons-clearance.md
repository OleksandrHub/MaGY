# Content must clear the floating sync and chat buttons

The sync pill (`DriveSyncBanner`) and the chat button (`ChatDock`) are `fixed`
in the bottom corner, so they sit on top of whatever the scrolling `<main>`
shows there. On a long page the last row, such as the pagination under a
project's task list, ended up beneath them and could not be clicked.

`<main>` now has extra bottom padding (`MAIN_FLOATING_CLEARANCE_CLASS` in
`src/components/layout/types.ts`, 6rem). The buttons reach about 4.5rem above
the bottom of the content area (`FLOATING_CHAT_BUTTON_POSITION`: 1.5rem offset
plus a 3rem button), so 6rem leaves a gap under them once the page is scrolled
to the end.

If the position or size of the floating buttons changes, update the clearance
with them.
