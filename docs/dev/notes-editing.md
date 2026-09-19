# Notes editing

Why the note editor is built the way it is. Every entry below is a usability
bug the user hit in real use, not a hypothetical — read the entry before
changing the behaviour back.

---

## A click that ends a selection must not open the editor

**Symptom:** copying a fragment out of a note was close to impossible. The
user pressed the mouse down, dragged across the text, released — and the
rendered view was instantly replaced by the raw Markdown textarea. The
selection was lost with it, so the copy never happened.

**Cause:** the rendered content was wrapped in `<div onClick={() =>
setEditing(true)}>`. A drag-select fires `click` on mouse-up exactly like a
plain click does, so selecting text and asking to edit were the same gesture.

**Fix:** `hasTextSelection()` in `utils.ts` checks
`window.getSelection()` before the switch, and the click is ignored while a
non-collapsed selection exists. Entering edit mode is now an explicit act:
double-click, the pencil button, or a click on empty space below the text.

Do not reintroduce a bare `onClick` on the rendered view.

## One scroll region, never two

**Symptom:** "при редагуванні з'являється другий скрол" — as soon as the
editor opened, the modal had a scrollbar inside a scrollbar.

**Cause:** the panel was `max-h-[85vh] overflow-y-auto` while the textarea
sized itself with `rows={Math.max(8, md.split('\n').length)}`. The textarea
grew with the content, pushing the panel past its max height, so both the
panel and the page scrolled — and the toolbar scrolled out of reach.

**Fix:** the panel is a fixed-height flex column (`h-[85vh]`); header,
toolbar and footer are `shrink-0`; only the content area between them
scrolls, and the textarea fills it with `h-full` instead of counting lines.

## Note cards stay dark with light text

Notes keep the dark theme's surfaces and white text. A light "paper" variant
was tried and rejected by the user — do not reintroduce it.

The colours are theme tokens (`--magy-note-*` in `index.css`), not hardcoded
Tailwind shades, so they stay adjustable in one place and the light theme can
override them. What the old code got wrong was the *shade*: `bg-lime-900` and
friends are near-black, which read as muddy rather than coloured.

The picker swatches are the card surfaces themselves, so what you pick is
what you get; a test asserts the two stay in sync.

`NoteColor.Amber` deliberately stores the legacy value `'warning'` so notes
saved before the rename keep their colour without a migration.

## The Markdown sanitizer is an allow-list

`markdown.ts` passes `marked` output through DOMPurify with an explicit
`ALLOWED_TAGS` / `ALLOWED_ATTR` list covering only what Markdown can
legitimately produce. Everything else — `<script>`, `<iframe>`, `<object>`,
event handlers such as `onerror`, `javascript:` URLs, raw `<img>` and `<svg>`
— is stripped before the HTML reaches `dangerouslySetInnerHTML`, so note
content cannot inject or execute code.

Note bodies are rendered in two places (the card preview and the modal), both
via `renderMarkdown`. Do not call `marked.parse` directly anywhere, and do not
widen the allow-list without a reason recorded here.

## Pinned notes need to be visible, not just sorted

**Symptom:** "не видно які нотатки закріплені а які ні". Pinning moved a note
to the front of one flat wall of cards, and the only other signal was the pin
icon's colour — invisible unless you looked for it.

**Fix:** pinned notes render in their own labelled section above the rest,
and a pinned card carries a ring plus a badge. Sorting alone is not a
sufficient cue when every card looks the same.
