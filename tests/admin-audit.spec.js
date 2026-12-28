import { test, expect } from '@playwright/test';

async function seedUsers(page, users, currentUserId = 'admin') {
  await page.goto('/');
  await page.evaluate(async ({ users, currentUserId }) => {
    const data = Store.get();
    data.users = users.map(user => ({ ...user }));
    data.currentUserId = currentUserId;
    data.settings.requireLogin = false;
    await Store.save();
    render();
  }, { users, currentUserId });
}

test('successful lifecycle and capability changes create minimal before-and-after audit events', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    {
      id: 'follow', name: 'پیگیر', role: 'follow', status: 'active',
      pin: '2468', pinHash: { h: 'private-hash', s: 'private-salt', i: 210000 },
      privateNote: 'یادداشت خصوصی نباید وارد ممیزی شود',
    },
  ]);

  const result = await page.evaluate(async () => {
    const deactivated = await deactivateUser('follow', currentUser(), false);
    const restored = await restoreUser('follow', currentUser(), false);
    const granted = await applyUserBatchAction(['follow'], 'grantCapability', { capability: 'backup' }, currentUser());
    const revoked = await applyUserBatchAction(['follow'], 'revokeCapability', { capability: 'backup' }, currentUser());
    return {
      deactivated, restored, granted, revoked,
      events: Store.get().adminAuditLog || [],
    };
  });

  expect(result.deactivated).toBe(true);
  expect(result.restored).toBe(true);
  expect(result.granted.success).toBe(1);
  expect(result.revoked.success).toBe(1);
  expect(result.events.map(event => event.action)).toEqual([
    'permission.revoke', 'permission.grant', 'user.restore', 'user.deactivate',
  ]);
  expect(result.events[0]).toMatchObject({
    actorId: 'admin', targetIds: ['follow'], action: 'permission.revoke',
    before: { status: 'active', role: 'follow', permissionGrants: ['backup'] },
    after: { status: 'active', role: 'follow', permissionGrants: [] },
    outcome: 'success',
  });
  expect(result.events[1]).toMatchObject({
    actorId: 'admin', targetIds: ['follow'], action: 'permission.grant',
    before: { status: 'active', role: 'follow', permissionGrants: [] },
    after: { status: 'active', role: 'follow', permissionGrants: ['backup'] },
    outcome: 'success',
  });
  expect(result.events[2]).toMatchObject({
    actorId: 'admin', action: 'user.restore', targetIds: ['follow'],
    before: { status: 'inactive', role: 'follow' },
    after: { status: 'active', role: 'follow' },
    outcome: 'success',
  });
  expect(result.events[3]).toMatchObject({
    actorId: 'admin', action: 'user.deactivate', targetIds: ['follow'],
    before: { status: 'active', role: 'follow' },
    after: { status: 'inactive', role: 'follow' },
    outcome: 'success',
  });
  const serialized = JSON.stringify(result.events);
  expect(serialized).not.toContain('2468');
  expect(serialized).not.toContain('private-hash');
  expect(serialized).not.toContain('private-salt');
  expect(serialized).not.toContain('یادداشت خصوصی');
});

test('failed or rolled-back lifecycle persistence does not append a successful audit event', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  const result = await page.evaluate(async () => {
    const save = Store.save;
    Store.save = async () => false;
    let ok;
    try {
      ok = await deactivateUser('follow', currentUser(), false);
    } finally {
      Store.save = save;
    }
    return {
      ok,
      status: Store.get().users.find(user => user.id === 'follow').status,
      events: Store.get().adminAuditLog || [],
    };
  });

  expect(result.ok).toBe(false);
  expect(result.status).toBe('active');
  expect(result.events.filter(event => event.outcome === 'success')).toHaveLength(0);
});

test('administrative audit history survives reload and backup import', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  const expected = {
    id: 'audit-fixture', actorId: 'admin', action: 'permission.grant',
    targetIds: ['follow'],
    before: { status: 'active', role: 'follow', permissionGrants: [] },
    after: { status: 'active', role: 'follow', permissionGrants: ['backup'] },
    occurredAt: '2026-12-20T07:00:00.000Z', outcome: 'success',
  };
  await page.evaluate(async event => {
    Store.get().adminAuditLog = [event];
    await Store.save();
  }, expected);
  await page.reload();

  const result = await page.evaluate(async () => {
    const afterReload = Store.get().adminAuditLog || [];
    const backup = JSON.parse(JSON.stringify(Store.get()));
    await Store.importObj(backup);
    return {
      afterReload,
      afterImport: Store.get().adminAuditLog || [],
    };
  });

  expect(result.afterReload).toEqual([expected]);
  expect(result.afterImport).toEqual([expected]);
});

test('only an active base-role administrator can see administrative audit history', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  await page.evaluate(() => { route = 'settings'; render(); });
  const adminShortcut = page.locator('.settings-shortcut[data-settings-group="people"]');
  await adminShortcut.focus();
  await adminShortcut.press('Enter');
  await expect(page.locator('#adminAuditCard')).toBeVisible();

  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'support', name: 'حامی', role: 'support', status: 'active', permissionGrants: ['settings'] },
  ], 'support');
  await page.evaluate(() => { route = 'settings'; render(); });
  const supportShortcut = page.locator('.settings-shortcut[data-settings-group="people"]');
  await supportShortcut.focus();
  await supportShortcut.press('Enter');
  await expect(page.locator('#adminAuditCard')).toHaveCount(0);
});


test('backup import strips private fields from untrusted administrative audit events', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const imported = await Store.importObj({
      v: 27,
      members: [],
      users: [{ id: 'audit-admin', name: 'مدیر', role: 'admin', status: 'active' }],
      currentUserId: 'audit-admin',
      settings: {},
      adminAuditLog: [{
        id: 'audit-import-1',
        actorId: 'audit-admin',
        action: 'user.deactivate',
        targetIds: ['audit-target'],
        before: {
          status: 'active',
          role: 'view',
          permissionGrants: ['reports', 'credential-secret'],
          pin: '1234',
          privateNote: 'یادداشت محرمانه',
        },
        after: {
          status: 'inactive',
          role: 'view',
          permissionGrants: [],
          pinHash: 'secret-hash',
        },
        occurredAt: '2026-12-11T08:00:00.000Z',
        outcome: 'success',
        privateNote: 'یادداشت محرمانه',
        credential: 'secret-token',
      }],
    });
    return { imported, audit: Store.get().adminAuditLog };
  });

  expect(result.imported).toBe(true);
  expect(result.audit).toEqual([{
    id: 'audit-import-1',
    actorId: 'audit-admin',
    action: 'user.deactivate',
    targetIds: ['audit-target'],
    before: { status: 'active', role: 'view', permissionGrants: ['reports'] },
    after: { status: 'inactive', role: 'view', permissionGrants: [] },
    occurredAt: '2026-12-11T08:00:00.000Z',
    outcome: 'success',
  }]);
});
