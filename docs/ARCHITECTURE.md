# Architecture and release notes

## Runtime structure

The app is a dependency-light static web application. `index.html` loads these files in order:

1. `js/core.js` — calendar, local storage, shared helpers
2. `js/pages.js` — page rendering
3. `js/features.js` — feature helpers
4. `js/app.js` — permissions, event wiring, routing and bootstrap

`sw.js` caches the app shell for offline use. When changing local asset paths, update both `index.html` and the service-worker shell list, and increment the cache name.

## Data lifecycle

Data is stored in browser localStorage under `mct:data`. Exported backups are portable snapshots, not live synchronization. The app attempts to preserve a recovery copy under `mct:data:recovery` if the stored JSON cannot be parsed. Browser storage can still be cleared or exhausted; keep encrypted/off-device backups.

## Synchronization roadmap

Live multi-device sync is intentionally not simulated by GitHub commits or static hosting. A safe implementation needs:
- authenticated user identities, not shared local PINs;
- server-side role checks for every read/write;
- a defined conflict strategy for simultaneous edits;
- audit logs and versioned backups;
- encryption in transit, retention rules, and a privacy review.

Do not connect real group data to a backend until these controls are designed and tested.


## Session selection and attendance helpers

The legacy UI uses shared helpers exposed by `js/app.js`:
- `validSessionKey` validates canonical Jalali `YYYY-MM-DD` keys against real month lengths.
- `sessionSel` prefers a valid visible session selector, then the saved `_lastSession`.
- `curKey` resolves the next scheduled class, then the selected session, then today's Jalali key.
- `curFeeKey` follows the selected session before the next scheduled session.
- `absCount` counts only explicit `absent` attendance states, preferring round two when present.

These helpers are shared by attendance, fees, supporter reports, homework, and dashboards. Keep their behavior covered by browser tests on both desktop and mobile.

## Local role permissions and security boundary

The four local roles (`admin`, `support`, `follow`, and `view`) are mapped through `ROLE_PERMS`. `getEffectivePermissions(user, data)` returns a boolean capability map and `canUser(user, capability, data)` performs a fail-closed capability check. Unknown roles, unknown capabilities, and absent authenticated users receive no capabilities. The built-in local admin fallback is available only when login is not required and no user records exist.

These checks protect application actions and user experience within the current browser session. They are **not server-side authorization**: a person with access to the same device, browser developer tools, or local storage may inspect or alter local state. Do not treat local PINs or role flags as protection for sensitive multi-user data. Production multi-user deployment requires authenticated identities and server-side authorization on every read and write, as described in the synchronization roadmap.
