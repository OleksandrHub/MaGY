# Performance notes

Why certain things in this codebase look the way they do. Each entry is a
problem that was measured, not a guess — change the code by all means, but
read the entry first so the same regression is not reintroduced.

---

## Dialogs are mounted on demand, never per card

**Symptom:** the task board took seconds to appear with a few hundred tasks.

**Cause:** every `TaskCard` mounted four dialogs — edit, delete,
event-complete, share. A board of N tasks therefore carried 4N dialog
components, each with its own `useState` calls, date picker and subtask
drafts, for UI that is only ever visible one at a time. The same applied to
`NoteCard`, which mounted a `NoteModal` and a share dialog per note.

**Fix:** task dialogs now live in a single host (`TaskDialogs`) mounted near
the root; cards open one through `useTaskDialogStore`. Note dialogs are
rendered behind an `open &&` guard.

**Do not:** render a dialog unconditionally inside a list item. Either guard it
with its open flag or route it through a dialog host.

---

## `react-day-picker` is behind a lazy facade

`src/components/ui/calendar.tsx` is a thin `React.lazy` wrapper around
`calendar-impl.tsx`. The picker is ~126 kB (40 kB gzipped) and every date field
in the app pulled it into the initial bundle, although it only ever renders
inside an opened popover.

**Do not:** import from `calendar-impl` directly — that defeats the split.

---

## Only the fallback dictionary ships in the bundle

`src/i18n/uk.ts` is bundled because `t()` falls back to Ukrainian for every
missing key. Other languages are dynamic imports resolved by `loadDictionary`,
and a `revision` counter re-renders subscribers once a dictionary lands.

**Do not:** import `en.ts` statically anywhere.

---

## Feature modules are code-split

`src/modules/registry.ts` holds the `React.lazy` definitions. Tasks is
deliberately static: it is the default view, so lazy-loading it would only add
a spinner to the first paint.

Settings used to be static too, as the fallback view when the active module
gets disabled. Once it grew sections, search and the customization panels it
was moved behind `lazy`: that fallback is rare, and a brief spinner there costs
less than shipping the whole settings page to every user on first load.

---

## Store `init()` avoids a full table rewrite

`useTaskStore.init()` only calls `db.tasks.bulkPut` when something actually
changed (`dirty`), because `init` runs twice on login — once on mount and again
after the account database is switched — and rewriting every task was the
slowest part of startup.

**Do not:** drop the `dirty` check.

---

## Firestore availability is not driven by probe reads

`useAdminStore` deliberately does not use a probe read to set `available`: a
slow first read would leave the "unavailable" banner stuck while the live
listeners were working fine. Only snapshot callbacks flip that flag.

---

## Preload hints exclude the cloud chunks

`vite.config.ts` filters `firestore` and the cloud stores out of the
`modulePreload` hints. They are still statically imported by the entry, so they
load once it runs — but they no longer compete for bandwidth with the first
paint, which dropped the preloaded critical path from 409 kB to 249 kB gzipped.

**Do not:** add cloud stores to the preload set; add new deferred chunks to
`DEFERRED_PRELOAD` instead.

## Font CSS is inlined in `index.html`

`public/fonts/fonts.css` (3.5 kB) is inlined into `<head>` so the first paint
waits on one render-blocking stylesheet instead of two. The `url()` paths were
rewritten to absolute `/fonts/...` for that move.

**Do not:** re-add `<link rel="stylesheet" href="/fonts/fonts.css">` — it would
reintroduce the extra blocking request. Edit the inline block, or regenerate it
from `public/fonts/fonts.css`.

## Known remaining cost

Firestore (~157 kB gzipped) is still statically imported by the entry chunk. It
is held there by `useAppBootstrap`, which imports the eight cloud stores to wire
them to the auth lifecycle. It is no longer preloaded (see above), so it is off
the first-paint path, but it still downloads on every visit once the entry runs.

Removing it properly means making those stores' `init()` methods load
`firebase/firestore` dynamically — a large change to live subscription code,
not yet done. Code-splitting also turned one request into ~37; on HTTP/1.1 or a
very slow link that trade-off is worth re-measuring.
