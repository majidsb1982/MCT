# MCT Human-Centered Workflows Implementation Plan

> **For agentic workers:** Use the host's available task-by-task implementation workflow. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stabilize the current MCT release, then deliver safe, auditable user and permission management without breaking existing offline data or role behavior.

**Architecture:** Keep the existing static PWA and local-first storage model. Preserve the current `admin`, `support`, `follow`, and `view` role behavior while introducing explicit per-user capabilities and soft-deletion metadata incrementally; enforce permissions in action handlers as well as navigation. Do not present chat, cloud authentication, or multi-device synchronization as available until a secure backend exists.

**Tech Stack:** JavaScript ES modules and classic browser scripts, Vite, localStorage/Web Crypto storage, Node.js built-in test runner, ESLint, Playwright.

## Global Constraints

- Preserve all current users, roles, permissions, member records, and historical data during migration.
- Keep the application Persian and RTL; design and test narrow mobile viewports first.
- Permission checks must run at the operation/data-action boundary, not only by hiding buttons.
- Private notes and sensitive member information must not leak into supporter reports, exports, or unauthorized views.
- Existing offline behavior remains the supported operating mode. Do not imply that local PINs provide server-grade authentication.
- Do not implement internal messaging or multi-device sync in this plan.
- A failed save must preserve the last valid data and must never display a success message.
- Group actions require a preview, explicit confirmation, per-target outcome reporting, and audit history.
- The last active administrator must not be deleted, deactivated, or stripped of administrative capability.
- Every schema change must be additive, versioned, and covered by migration/rollback tests.
- Work on feature branches and submit focused pull requests; do not write directly to `main`.

---

## Repository Evidence and File Responsibilities

Observed paths and commands:

- `index.html`: static shell and script loading order.
- `css/app.css`: shared visual system, responsive layout, fixed header and bottom navigation.
- `js/core.js`: local data initialization, schema migrations, load recovery, serialized asynchronous saves, import/reset.
- `js/modules/store.js`: encryption/decryption, IndexedDB helpers, default data and ID generation.
- `js/app.js`: current `ROLE_PERMS`, routing, permission helpers, action wiring and bootstrap.
- `js/pages.js`: page rendering and forms.
- `js/features.js`: supplementary actions and UI features.
- `js/modules/ui.js`: shared UI helpers and icon definitions.
- `sw.js`: offline asset cache and cache version.
- `tests/unit/store.test.js`: Node built-in unit tests for storage and recovery.
- `tests/smoke.spec.js`: Playwright browser workflows and responsive checks.
- `package.json`: `npm run lint`, `npm run build`, `npm run test:unit`, `npm run test:smoke`, and `npm test`.

The application currently stores schema version 25 in `js/core.js`. The current `ROLE_PERMS` matrix is defined in `js/app.js`. The observed UI is split across large page and app files; keep changes local to those responsibilities and do not perform unrelated file-wide refactors.

## Task 0: Stabilize the mobile shell and establish a green baseline

**Files:**
- Review only: PR #40 changes in `css/app.css`, `index.html`, `js/modules/ui.js`, `sw.js`, `tests/smoke.spec.js`.
- Modify only if a reproducible failure is found: the specific file responsible and its focused test.

**Interfaces:**
- Consumes: current PR #40 branch `fix/mobile-layout-and-nav-icons`, based on main commit `19859535c60e72d449eaf3c1cd1e706633cc3fbc`.
- Produces: a verified mobile-shell baseline; PR #40 remains unmerged until browser checks pass.

- [ ] **Step 1: Verify the current PR state and diff**
  - Confirm PR #40 is open, targets `main`, and has no unexpected files or data-model changes.
  - Confirm the CSS shell recovery, four navigation SVGs, asset version bump to v133, and new browser assertions are the complete intended scope.
  - Do not merge while the browser workflow is cancelled or pending.

- [ ] **Step 2: Run the local-equivalent checks**
  Run: `npm run lint && npm run test:unit && npm run build && npm run test:smoke`
  Expected: lint, all unit tests, production build, and Node smoke checks exit successfully. Record the exact test totals and build result.

- [ ] **Step 3: Run desktop and mobile Playwright**
  Run: `npm test`
  Expected: browser checks pass at 1280×800 and 375×812; no horizontal overflow; header, dashboard, and bottom navigation are visible; navigation icons are SVGs; no `undefined` labels or uncaught page errors occur.

- [ ] **Step 4: Repair only demonstrated failures**
  Add a failing regression assertion before changing code. Re-run the focused Playwright test and then all checks from Step 2. If the hosted browser workflow remains cancelled, rerun it through GitHub Actions or record the unavailable gate; do not report the PR as fully verified.

- [ ] **Step 5: Review and merge gate**
  Expected: all required checks are completed and successful, PR diff is limited to the intended mobile repair, and mergeability is confirmed. Merge PR #40 only after this gate; otherwise leave it open and document the exact blocker.

## Task 1: Characterize and enforce the existing permission model

**Files:**
- Modify: `js/app.js` (current `ROLE_PERMS` and permission/action helpers).
- Test: `tests/smoke.spec.js` (browser-level role and action-boundary regression cases).
- Modify documentation: `docs/ARCHITECTURE.md` (permission boundary and local-only security limitation).

**Interfaces:**
- Consumes: current role IDs `admin`, `support`, `follow`, `view`; current `ROLE_PERMS`; current `can()` and `requirePerm()` behavior.
- Produces: `getEffectivePermissions(user, data)` returning a plain capability map, and `canUser(user, capability, data)` returning a boolean. These are local authorization helpers, not server authentication.

- [ ] **Step 1: Add failing permission characterization tests**
  - For each of the four existing roles, assert the current access matrix for home, attendance, fees, members, homework, tasks, settings, reports, private notes, delete, backup, report, supporter sharing, and edit.
  - Assert that a missing user, unknown role, or unknown capability is denied by default.
  - Assert that a user denied a sensitive operation cannot execute it by calling the action directly, even if its UI control is manually made visible.
  - Assert that private notes are absent from supporter-facing report text and export output.

- [ ] **Step 2: Verify the expected failures**
  Run: `npm test -- --grep "permission|private note|role"`
  Expected: the new tests fail only where explicit operation-boundary enforcement or test coverage is missing. Existing unrelated tests remain unchanged.

- [ ] **Step 3: Implement the minimum capability boundary**
  - Derive the baseline capability map from the existing `ROLE_PERMS`; do not silently tighten or broaden any existing role.
  - Implement `getEffectivePermissions(user, data)` and `canUser(user, capability, data)` in `js/app.js`, keeping the current `can()` and `requirePerm()` entry points compatible.
  - Route each sensitive action through the same permission helper immediately before data mutation or export.
  - Treat absent, malformed, and unknown permission values as denied.
  - Keep role-based navigation as a presentation layer only; it is not the security boundary.
  - Document that same-device local roles/PINs do not provide server-side security.

- [ ] **Step 4: Verify focused permission tests**
  Run: `npm test -- --grep "permission|private note|role"`
  Expected: all new role matrix, direct-action denial, and private-note isolation assertions pass.

- [ ] **Step 5: Run integration checks**
  Run: `npm run lint && npm run test:unit && npm run build && npm test`
  Expected: all checks pass and existing role workflows remain unchanged.

- [ ] **Step 6: Commit the passing deliverable**
  ```bash
  git add js/app.js tests/smoke.spec.js docs/ARCHITECTURE.md
  git commit -m "fix: enforce existing role permissions at action boundaries"
  ```

## Task 2: Add backward-compatible user lifecycle and recovery

**Files:**
- Modify: `js/core.js` (next additive schema migration after v25).
- Modify: `js/app.js` (user lifecycle operations and administrator guard).
- Test: `tests/unit/store.test.js` (migration, persistence, import and rollback).
- Test: `tests/smoke.spec.js` (admin and non-admin lifecycle flows).

**Interfaces:**
- Consumes: `Store.get()`, `Store.save()`, `Store.importObj()`, `Store.uid()`, current `data.users` entries and Task 1's `canUser()`.
- Produces: `deactivateUser(userId, actor)`, `restoreUser(userId, actor)`, and `countActiveAdministrators(data)`. Deactivation is soft-delete; it preserves the user record and historical references.

- [ ] **Step 1: Add failing migration and lifecycle tests**
  - Load a v25 fixture with users using each current role and assert all IDs, names, PIN hashes, roles, and current-user references survive migration.
  - Assert migration adds lifecycle metadata without changing existing role permissions.
  - Assert deactivation marks a user inactive without removing the record or changing historical references.
  - Assert restoration returns the same user ID and role.
  - Assert an unauthorized actor cannot deactivate or restore users.
  - Assert the last active administrator cannot be deactivated or lose admin capability.
  - Assert a failed save restores the exact pre-operation in-memory state.
  - Assert import of a legacy backup still succeeds and receives the new defaults.

- [ ] **Step 2: Verify the expected failures**
  Run: `npm run test:unit`
  Expected: new migration and lifecycle tests fail before implementation; existing storage tests continue to pass.

- [ ] **Step 3: Implement the additive schema migration**
  - Increment the schema version by one from the observed v25.
  - Add only the lifecycle fields required to distinguish active and soft-deleted users; preserve existing fields and unknown future fields.
  - Treat legacy users with no lifecycle field as active.
  - Do not rewrite PIN material, role IDs, user IDs, or current-user references.
  - Ensure import and reset continue to use the same schema defaults and safe save/rollback behavior.

- [ ] **Step 4: Implement lifecycle operations**
  - `countActiveAdministrators(data)` counts only active users whose effective permissions still include administration.
  - `deactivateUser(userId, actor)` checks the actor's permission, rejects unknown/already inactive targets, blocks removal of the final active administrator, applies soft-delete metadata, awaits `Store.save()`, and restores the previous record if saving fails.
  - `restoreUser(userId, actor)` checks permission, rejects unknown/already active targets, restores the existing record, awaits `Store.save()`, and rolls back on failure.
  - Do not implement permanent deletion in this task.
  - Display success only after the awaited save returns true; show a useful failure message and preserve the dialog/state otherwise.

- [ ] **Step 5: Verify migration and lifecycle tests**
  Run: `npm run test:unit`
  Expected: all existing and new tests pass, including old-backup import, last-admin protection, and failed-save rollback.

- [ ] **Step 6: Run browser integration checks**
  Run: `npm test`
  Expected: administrator can deactivate and restore a user; a non-admin cannot; the last active administrator remains active; state persists after reload.

- [ ] **Step 7: Commit the passing deliverable**
  ```bash
  git add js/core.js js/app.js tests/unit/store.test.js tests/smoke.spec.js
  git commit -m "feat: add safe user deactivation and recovery"
  ```

## Task 3: Deliver controlled bulk user and permission management

**Files:**
- Modify: `js/pages.js` (user-management page, selection and confirmation UI).
- Modify: `js/app.js` (bulk operation orchestration and permission enforcement).
- Modify: `css/app.css` (responsive selection toolbar and action states).
- Test: `tests/smoke.spec.js` (selection, preview, confirmation, partial failure, mobile).
- Modify: `docs/GUIDE.md` (administrator workflow).

**Interfaces:**
- Consumes: Task 1's `canUser()`, Task 2's `deactivateUser()` and `restoreUser()`, existing `modal()`, `confirm2()`, `toast()`, `render()`, and `Store.save()`.
- Produces: `previewUserBatchAction(userIds, action, payload)` returning eligible targets and blocked reasons; `applyUserBatchAction(userIds, action, payload, actor)` returning per-user success/failure results. Supported initial actions: deactivate, restore, grant capability, revoke capability.

- [ ] **Step 1: Add failing browser tests**
  - Assert the user list supports selecting one, multiple, and all currently visible eligible users, with a correct selected count.
  - Assert deselect-all clears the selection and changing filters does not accidentally apply an action to hidden/unselected users.
  - Assert the preview lists every target and blocked reason before confirmation.
  - Assert cancel leaves all users unchanged.
  - Assert confirming a bulk action reports each success and failure separately.
  - Assert a bulk action cannot deactivate the last active administrator.
  - Assert non-admin users cannot invoke bulk actions by calling the handler directly.
  - At 375×812, assert the selection toolbar and action controls fit without horizontal overflow and remain touch-usable.

- [ ] **Step 2: Verify the expected failures**
  Run: `npm test -- --grep "bulk user|user selection|administrator"`
  Expected: new tests fail because the bulk-management workflow is not yet available.

- [ ] **Step 3: Implement preview and batch orchestration**
  - Normalize the requested target IDs to unique existing users; do not silently include users outside the submitted selection.
  - Preview the action without mutating data. Include blocked targets and reasons, including the last-admin guard.
  - On confirmation, process eligible targets and collect a result for each target.
  - For permission grant/revoke, change only the explicitly selected capability; preserve the user's base role and all unrelated capabilities.
  - Re-check actor permission and target invariants immediately before each mutation.
  - Await persistence; if a save fails, roll back that target and report failure. Never report a failed target as successful.
  - Prevent duplicate submissions while the batch is running.

- [ ] **Step 4: Implement mobile-first selection UI**
  - Add selection checkboxes and select-all control to the user list.
  - Show a compact sticky action bar with selected count and actions only to administrators.
  - Require a preview and explicit confirmation for every bulk action.
  - Show completed/failed counts and retain failed targets selected for correction or retry.
  - Preserve the list filter and scroll position after closing the result view.
  - Use the existing visual tokens and 44px-or-larger touch targets; at narrow widths wrap controls vertically rather than forcing horizontal scrolling.

- [ ] **Step 5: Verify focused browser tests**
  Run: `npm test -- --grep "bulk user|user selection|administrator"`
  Expected: all selection, authorization, preview, cancellation, per-target result, and mobile layout assertions pass.

- [ ] **Step 6: Run full integration checks**
  Run: `npm run lint && npm run test:unit && npm run test:smoke && npm run build && npm test`
  Expected: all checks pass; existing attendance, fees, homework, reports, backup and recovery flows remain functional.

- [ ] **Step 7: Commit the passing deliverable**
  ```bash
  git add js/pages.js js/app.js css/app.css tests/smoke.spec.js docs/GUIDE.md
  git commit -m "feat: add controlled bulk user administration"
  ```

## Task 4: Add auditable permission and lifecycle history

**Files:**
- Modify: `js/core.js` (default data/migration only if a dedicated audit collection is needed).
- Modify: `js/app.js` (audit event writer at successful mutation boundaries).
- Test: `tests/unit/store.test.js` (audit persistence and rollback).
- Test: `tests/smoke.spec.js` (audit visibility and unauthorized access).
- Modify: `docs/ARCHITECTURE.md` and `docs/GUIDE.md`.

**Interfaces:**
- Consumes: successful lifecycle and bulk operations from Tasks 2–3, current `activityLog`, `Store.save()`, and administrator permission checks.
- Produces: `appendAdminAuditEvent({actorId, action, targetIds, before, after, occurredAt, outcome})` and an administrator-only audit view. Audit entries must not contain PINs, PIN hashes, private notes, or unnecessary member health details.

- [ ] **Step 1: Add failing audit tests**
  - Assert successful user deactivation, restoration, and capability changes create an audit event with actor, action, target, timestamp, and before/after permission state.
  - Assert failed or rolled-back mutations are not recorded as successful.
  - Assert audit events survive reload and backup export/import.
  - Assert secrets and private notes are not present in audit payloads.
  - Assert non-admin users cannot read the administrative audit view.

- [ ] **Step 2: Verify the expected failures**
  Run: `npm run test:unit`
  Expected: audit-specific assertions fail until successful mutation boundaries emit sanitized events.

- [ ] **Step 3: Implement sanitized audit recording**
  - Record events only after the associated data mutation is successfully persisted.
  - Store stable actor and target IDs, action, timestamp, outcome, and minimal before/after capability/lifecycle values.
  - Bound the event payload to the minimum needed for accountability; never copy full user records.
  - If audit persistence fails, roll back the associated admin operation rather than leaving an untraceable successful permission change.
  - Keep audit visibility restricted to administrators.

- [ ] **Step 4: Verify audit tests**
  Run: `npm run test:unit`
  Expected: audit persistence, sanitization, rollback, and backup round-trip tests pass.

- [ ] **Step 5: Run full regression suite**
  Run: `npm run lint && npm run test:unit && npm run test:smoke && npm run build && npm test`
  Expected: all checks pass and no private data is exposed in reports, exports, or non-admin pages.

- [ ] **Step 6: Commit the passing deliverable**
  ```bash
  git add js/core.js js/app.js tests/unit/store.test.js tests/smoke.spec.js docs/ARCHITECTURE.md docs/GUIDE.md
  git commit -m "feat: audit administrative permission changes"
  ```

## Explicitly Deferred Work

- The broader role-based dashboard, unified member record, and end-to-end session/attendance/fees/homework workflow redesign are a separate implementation plan after the permission foundation is stable.
- Internal member messaging, private group chat, backend authentication, server-side authorization, cloud hosting, and multi-device synchronization are not implemented here. They require a separate security and privacy architecture decision.
- Permanent user deletion is not part of the initial lifecycle delivery; this plan provides soft-delete and restoration only.

## Unresolved Product Decisions

1. Whether capability grants are additive overrides only, or whether explicit per-user denies are also needed. Initial implementation should support only the additive grant/revoke operations specified above until a deny policy is approved.
2. The retention duration and maximum number of administrative audit events in the local-only application.
3. Whether a future permanent-delete action should require a second administrator or another independent approval step.
4. The eventual backend, hosting region, budget, identity provider, and data-retention policy for any online edition.
