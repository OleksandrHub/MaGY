# Unstable zustand selectors crash the render loop

## `?? []` inside a selector returns a new reference every snapshot

`TaskComments` selected its thread as
`useTaskCommentStore((state) => state.byTask[taskId] ?? [])`. With no comments
stored, every `getSnapshot` call produced a fresh `[]`, so React saw a changed
snapshot on each render, resubscribed, re-rendered — `Maximum update depth
exceeded`, and the whole Edit-task dialog went down with it.

Fix: select the raw value (`state.byTask[taskId]`, a stable reference) and
fall back to a module-level shared empty array outside the selector.

Rule of thumb: a zustand selector must return a referentially stable value.
Any fallback construction (`?? []`, `?? {}`, `.filter`, `.map`) belongs
outside the selector, memoized or module-level.

Code: `EMPTY_COMMENTS` in `modules/tasks/components/TaskComments.tsx`.
