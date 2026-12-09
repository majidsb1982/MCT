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


## User lifecycle schema (v26)

- User records now carry a `status` field: legacy users without an explicit status are migrated to `active`.
- The v25 → v26 migration preserves user IDs, names, roles, PIN hashes, legacy PIN values, and the current-user reference.
- Importing a v25 backup applies the same lifecycle migration before the data is persisted.
- This schema step does not yet deactivate or delete users; soft-deactivation, restoration, and last-active-administrator protection are delivered in the next user-management step.
- The application remains local-first. This status field is application state, not server-enforced authentication or authorization.


## مدیریت گروهی و مجوزهای افزوده

- `permissionGrants` is an additive per-user capability list. Effective permissions are the union of the user's existing role permissions and explicitly granted capabilities; the base role is preserved.
- Revocation removes only a matching additive grant. It cannot remove a capability supplied by the base role.
- `previewUserBatchAction(userIds, action, payload, actor)` normalizes unique target IDs and returns eligible and blocked targets with reasons without mutating state.
- `applyUserBatchAction(...)` rechecks the persisted administrator and target constraints immediately before each target, persists sequentially, and returns a per-target result. A failed save rolls back that target.
- The administrator count is based on active users whose base role is `admin`; an additive `settings` grant does not convert another role into an administrator for last-admin protection.
- Selection is scoped to the current user-list filter; changing the filter clears selection. Bulk operations require a preview and explicit confirmation.
- These are local application controls only. They are not server-enforced authorization.
