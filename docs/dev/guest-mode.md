# Guest mode

The app is local-first, so an account is only needed for cloud features.
Forcing sign-up before the first look lost users, so the sign-in screen has
"Try without signing up".

## How it works

- `useAuthStore.guest` is persisted in `localStorage` under `magy-guest-mode`.
  `App` skips `AuthModule` when it is set; onboarding still runs once.
- A guest uses the shared device database (`SHARED_DB_NAME`), the same one a
  signed-out device always used.
- Any successful sign-in clears the flag, so after a later sign-out the user
  lands on the sign-in screen again, not in the shared database.
- Settings → "No account" card clears the flag to bring the sign-in screen
  back.

## Account-only modules

Blog, Community and Support read and write Firestore and are initialized only
for a signed-in user. `ACCOUNT_ONLY_MODULES` in `navItems.tsx` hides them for
guests (`isModuleAvailable`), whatever the module toggles say.

## Moving guest data into an account

On the first sign-in of an account on this device, `switchToUserDatabase`
copies the shared database into the empty account database. If this account
was already used on the device (migration marker set) or its database is not
empty, the guest data is not copied and stays in the shared database.

## Settings per account

Data has its own database per account, settings live in `localStorage`.
`applyConfigScope` (`src/store/configScope.ts`) parks the live settings under
`<key>@<owner>` when the account changes, loads the ones of the new owner and
reloads the page. Language stays device-wide. An account that signs in for the
first time keeps the guest settings. On a device updated while signed out, the
live settings are assigned to the last known account.
