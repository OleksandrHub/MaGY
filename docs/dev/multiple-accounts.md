# Several accounts on one device

Each account keeps its own Firebase Auth session in a named Firebase app, the
"slot" (`src/lib/authSlot.ts`). The default app is the slot `''`, so sessions
from older versions survive. Switching sets the slot and reloads the page.
"Add account" opens a fresh slot with the sign-in screen.

The Drive token is dropped on every switch. `claimDriveFile` remembers which
account a `magy-data.json` belongs to on this device and refuses another one,
so two accounts never merge through a shared Google Drive. The guard is local:
it does not protect two different devices.

The known-accounts list keeps one entry per email.
