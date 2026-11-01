# Code rules

Conventions for this codebase. They exist because breaking them has cost us
something before — see `docs/dev/performance-notes.md` for the incidents.

---

## 1. Types, interfaces and constants live in their own files

Per module, not in one global folder:

```
src/modules/<name>/types.ts       — types, interfaces and constants of the module
src/store/types/<name>.ts         — types of a root-level store
src/types/                        — only what is shared across modules
```

A component's own `Props` interface stays next to the component. Everything
else — anything a second file could plausibly import — goes in the module's
`types.ts`.

## 2. No bare string literals for a fixed set of values

Declare a constant object plus a derived type, and compare against the
constant:

```ts
// src/store/types/auth.ts
export type AuthStatus = (typeof AuthStatus)[keyof typeof AuthStatus];

export const AuthStatus = {
  Loading: 'loading',
  Ready: 'ready',
} as const;
```

```ts
if (authStatus === AuthStatus.Loading) { … }   // yes
if (authStatus === 'loading') { … }            // no
```

Use `as const` objects rather than TypeScript `enum`: they erase to plain
values, work with `import type`, and do not generate runtime code.

## 3. Regions only — no JSDoc

`/** … */` blocks are not used in this codebase. Structure a file with
`// #region` / `// #endregion` instead: `Types`, `Constants`, `Public API`,
`Internal helpers`, `Store`, `Component`, `Hook`.

Anything that would have gone in a doc comment — why a check exists, what
breaks without it, what was measured — goes in `docs/dev/` (rule 4).

## 4. Incident knowledge belongs in `docs/dev/`

When a comment would explain a past bug or a performance finding, write the
entry in `docs/dev/` and leave a one-line pointer at the code:

```ts
// Single dialog host for task dialogs — see docs/dev/performance-notes.md.
```

## 5. Never render a dialog unconditionally inside a list item

Guard it with its open flag, or route it through a dialog host
(`TaskDialogs` + `useTaskDialogStore`). A list of N items must not mount N
hidden dialogs.

## 6. Repeated logic becomes a shared utility

A helper written a second time in another module belongs in `src/utils/`, not
copied. If it could plausibly serve a third caller, put it there the first time
it is extracted.

What lives there now:

| Utility | Replaces |
| --- | --- |
| `utils/firestoreAction.ts` | `getFirestoreDb()` + `if (!db) return` + `try/catch` + toast |
| `utils/i18n.ts` | `const t = () => useI18nStore.getState().t` in a store |
| `utils/storeRef.ts` | `export const useXRef = { current: '' }` |
| `utils/search.ts` | substring matching across fields |
| `utils/avatar.ts` | avatar colour and initial |
| `utils/ui.ts` | shared UI literals (`BUSY_LABEL`) |
| `utils/dateRange.ts` | «from … to» date filtering over ISO timestamps |
| `utils/withTimeout.ts` | racing a Firestore call against a deadline |
| `utils/paginate.ts` | slicing a list into a clamped page |
| `utils/sort.ts` | ordering records by their `at` timestamp |
| `utils/firestoreError.ts` | reading Firestore error codes (missing index, denied) |
| `utils/mentions.ts` | `@username` parsing and resolution |
| `utils/format.ts` | byte and percentage formatting |
| `utils/idle.ts` | deferring work until the browser is idle |
| `utils/uiState.ts` | remembered UI state, read through `hooks/usePersistedState.ts` |

Module-specific helpers stay in that module's `utils.ts`. The test is whether a
second module could call it without dragging in module concepts.

Every translation key a utility falls back to must exist in both `uk.ts` and
`en.ts` — a missing key renders as the raw key string.

## 7. Reuse the components in `src/components/`

Before building UI, check what is already there:

```
src/components/ui/      — primitives: Button, Input, Card, Dialog, Badge,
                          Popover, Calendar, Pagination, Switch, Tabs, …
src/components/         — app-level: Masonry, GuidedTip, TimeInput,
                          OfflineBanner, layout/
```

Use them instead of raw `<button>`, `<input>` or a hand-rolled dialog — they
carry the theme tokens, focus states and accessibility wiring.

When a piece of UI is needed a second time, extract it into a component rather
than copying the markup. Where it goes follows the same test as rule 6: shared
across modules → `src/components/`; specific to one module → that module's
`components/` folder. Creating a new shared component is expected, not a last
resort — a fourth copy of the same row markup is the bug.

Props live next to the component only when nothing else imports them;
otherwise they belong in the module's `types.ts` (rule 1).

## 8. Keep the initial bundle honest

- Feature modules are lazy — add new ones to `src/modules/registry.ts`.
- Do not import `calendar-impl` or `i18n/en` directly; both are deliberately
  behind a lazy boundary.
- Before adding a static import to `App.tsx`, `useAppBootstrap.ts`, `Sidebar`
  or `BottomNav`, check what it drags in. These four are in the startup chunk,
  so anything they touch ships to every user on first load.

## 9. Verify before claiming

`pnpm exec tsc -b` and `pnpm exec eslint <files>` must be clean before work is reported as
done. Measure bundle claims against a real `vite build`, and say plainly what
was not verified — in particular anything that needs a browser.

## 10. Commits are the user's

Do not run `git commit`, branch or push. Leave changes in the working tree.
