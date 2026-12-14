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

## 3. No comments in new or rewritten code

Code must read without comments: no JSDoc, no explanatory `//` lines, no
`// #region` markers. When a line needs explaining, give the explanation a
name instead:

```ts
const isPointerLeavingElement = (event: React.DragEvent<HTMLElement>) =>
  !event.currentTarget.contains(event.relatedTarget as Node | null);

if (dropTargetId === id && isPointerLeavingElement(event)) { … }   // yes
if (!e.currentTarget.contains(e.relatedTarget) && …) { … }         // no
```

A file that needs regions to be navigable is too big — split it (rule 12).

Older files still carry regions and comments. Leave them while only touching a
few lines; strip them when the file is rewritten (rule 15).

## 4. Incident knowledge belongs in `docs/dev/`

Why a check exists, what broke without it, what was measured — none of it goes
in the code. Write it in `docs/dev/<topic>.md`, named after the feature or file
it describes, so it can be found by name rather than by a pointer comment.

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
| `utils/hash.ts` | short non-cryptographic hash of a string (change detection) |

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

## 11. React components

A component is a function of its props. One component per file, named like
the file (`ProjectCard.tsx` exports `ProjectCard`). Inside, keep this order:

1. hooks — `useT`, store selectors, `useState`, custom hooks; never inside
   `if`, loops or callbacks
2. derived values — plain `const`s; no `useEffect` + `useState` for anything
   that can be computed from props or state
3. handlers
4. early `return`s
5. JSX

Split components by role:

- **Page / container** (`modules/<name>/index.tsx`) — reads stores, owns
  dialog state and confirmations, wires callbacks.
- **Presentational** (`modules/<name>/components/*`) — gets data through props
  and reports actions through `onXxx` callbacks. No store access, no
  `confirm()`, no dialogs of its own.

No render functions inside a component (`const renderCard = () => <…/>` that
grows past a few lines) — make it a component.

## 12. Size limits

- A component file over ~200 lines, or a store over ~300, is split before new
  features are added to it.
- A component taking more than ~12 props is doing two jobs — split it or
  group the props into an object.

## 13. Behaviour shared between components is a hook

What Angular would solve with a directive or a service, React solves with a
custom hook in `src/hooks/` (shared) or `modules/<name>/hooks/` (one module).
A hook that attaches behaviour to elements returns props to spread:

```tsx
const { getItemProps } = useDragReorder({ onMove });
items.map((item) => <div key={item.id} {...getItemProps(item.id)} />);
```

Name a hook after what it does, not where it is used: `useDragReorder`, not
`useProjectReorder`. The `use` prefix is required — the hooks lint rules rely
on it.

## 14. Stores hold state, not UI

In new or rewritten stores: state, actions that change it, persistence. Toasts,
confirmations and navigation are the caller's job, so an action can be reused
silently (bulk operations, imports, sync). An action that must affect another
store's data says so in its name (`archiveWithTasks`, not a hidden side effect
of `toggleArchive`).

Never mutate state in place — always build new arrays and objects (`map`,
`filter`, spread). React only re-renders on a new reference.

## 15. Rewrite gradually, module by module

No big-bang rewrite. A module is rewritten when real work brings us to it:

1. cover its store logic with tests first, when test tooling exists
2. bring it to rules 3 and 11–14
3. move its user-facing options onto the customization layer (rule 16)

Unrelated modules are not reformatted in passing — that buries real changes in
noise.

## 16. Everything the user sees is customizable

This is the product's core idea. Order, visibility, size, colours and wording
of what the user sees should be adjustable by them — a hard-coded choice is
a missing setting.

When adding UI, ask what the user might want to change about it and make that
a setting rather than a constant. Reuse shared primitives (`useDragReorder`,
`MoveDirection` in `src/types/ordering.ts`) instead of writing a module's own
move or reorder logic.

Module options go through the shared customization layer — a schema in
`modules/<name>/customization.ts`, read with `useCustomization`. No new
per-module persisted settings, setters or settings cards. See
`docs/dev/customization.md`.

