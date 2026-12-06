# MaGY

Local-first personal productivity app: tasks, projects, calendar, notes,
goals, budget and more, as lazily loaded modules. React 19, TypeScript, Vite,
Zustand, Dexie (IndexedDB), Tailwind, Firebase for sync and community.

The core idea is that the user can customize everything they see.

@RULES.md

## Commands

- `pnpm dev` — dev server
- `pnpm exec tsc -b` — type check
- `pnpm exec eslint <files>` — lint
- `pnpm build` — production build

## Where things are

- `src/modules/<name>/` — one feature: `index.tsx` (page), `components/`,
  `hooks/`, `store/`, `types.ts`, `utils.ts`
- `src/modules/registry.ts` — module list and lazy loading
- `src/components/ui/` — UI primitives; `src/components/` — app-level shared UI
- `src/hooks/`, `src/utils/`, `src/types/` — shared across modules
- `src/i18n/uk.ts`, `src/i18n/en.ts` — every UI string, in both languages
- `docs/dev/` — why things are the way they are; `docs/specs/` — module specs

## Language

Code, identifiers and docs are in English. Talk to the user in Ukrainian.
