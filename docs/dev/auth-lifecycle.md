# Auth lifecycle

`AuthStatus` (`src/store/types/auth.ts`) drives both what renders and when the
cloud comes up. The four states are not interchangeable.

| State | Meaning | App renders | Cloud subscriptions |
| --- | --- | --- | --- |
| `Loading` | Nothing known yet | Boot splash | Down |
| `Restoring` | A remembered session is on screen from local data while Firebase confirms it | Full app | **Down** |
| `Ready` | Firebase has answered; `user` is authoritative | App, login or verify screen | Up when verified |
| `Unconfigured` | Firebase env vars missing | Full app, local only | Never |

## Why `Restoring` exists

`onAuthStateChanged` resolves over the network. Blocking the first paint on it
meant the whole app sat behind a splash until googleapis answered — absurd for
a local-first app whose data is already in IndexedDB and whose last account uid
is already in `localStorage`.

On start, `restorableSession()` reads the last **verified** session from
`magy-last-session-v1`. If there is one, the store starts at `Restoring` with
that user, the UI renders immediately from local data, and Firebase confirms in
the background.

## Rules that must hold

- **`Restoring` is a rendering hint, never an authorization decision.** Firestore
  rules on the server remain the only thing that grants access.
- **Cloud subscriptions must not start during `Restoring`.** Both effects in
  `useAppBootstrap` return early on it. Starting them before Firebase vouches
  for the user would issue requests on an unconfirmed identity.
- **Teardown must not run during `Restoring` either.** The `else` branch swaps
  back to the shared database; running it would pull the account's data out
  from under the UI that is already showing it.
- **Hydrate the right database.** When a session is restored, the mount effect
  calls `switchToUserDatabase(uid)` before hydrating, otherwise the shared
  database's (wrong or empty) data appears for a moment.
- **A stale session resolves to the login screen.** If Firebase answers with
  `null`, `writeLastSession(null)` clears the hint and the gate falls through to
  `AuthModule`.

## What clears the remembered session

- Sign-out and account switch, via `onAuthStateChanged(null)`
- `forgetAccount(uid)`, when it wipes that account's local database
- A failed restore, as above
