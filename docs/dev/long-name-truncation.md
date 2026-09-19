# Long names are cut at 20 characters

## One limit, every viewport

`truncateText` cuts a name to `NAME_LIMIT` (20) characters and appends «…».
It is applied to task titles, project names, goal titles and note titles
wherever they appear in a list: cards, badges, calendar chips and dashboard
widgets.

The limit is deliberately not responsive. A viewport-aware version was tried
first — hard 20 on a phone, CSS `truncate` above — and it cost a `matchMedia`
hook threaded through six components for a difference nobody asked to see.
One number is predictable and the rows line up at every width.

Code: `truncateText` in `src/utils/format.ts`.

## CSS `truncate` stays

The class is still on those elements. It is the second line of defence: 20
characters of wide glyphs can still overflow a narrow badge, and `truncate`
cuts whatever is left over at the container edge. The two do not conflict —
by the time CSS sees the string it is already short.

## The full name lives in `title`

Every truncated element carries `title={fullName}`, so the untruncated text is
one hover (or long-press) away. Do not drop that attribute when editing these
components: without it a cut name is unrecoverable from the list view.

## Task card actions wrap on a phone

`TaskCard` renders up to six action icons beside the title. Kept on one row
with `shrink-0`, they left the title a sliver of width on a phone. The header
is now `flex-wrap`, and the action group takes `max-sm:w-full max-sm:justify-end`
so it drops to its own row below the title under `sm`.
