import { test, expect } from '@playwright/test';

async function seedUsers(page, users, currentUserId = 'admin') {
  await page.goto('/');
  await page.evaluate(async ({ users, currentUserId }) => {
    const data = Store.get();
    data.users = users.map(user => ({ ...user }));
    data.currentUserId = currentUserId;
    data.settings.requireLogin = false;
    await Store.save();
  }, { users, currentUserId });
}

test('admin audit events contain only sanitized identity and permission state', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  const result = await page.evaluate(() => {
    const event = appendAdminAuditEvent({
      actorId: 'admin',
      action: 'user.deactivate',
      targetIds: ['follow', 'follow'],
      before: {
        status: 'active',
        role: 'follow',
        permissionGrants: ['reports', 'credential-secret'],
        pin: '1234',
        pinHash: { h: 'secret-hash', s: 'secret-salt' },
        privateNotes: 'یادداشت محرمانه',
        medicalDetails: 'اطلاعات حساس',
      },
      after: {
        status: 'inactive',
        role: 'follow',
        permissionGrants: ['reports'],
        privateNotes: 'نباید ذخیره شود',
      },
      occurredAt: '2026-12-09T08:00:00.000Z',
      outcome: 'success',
    });
    const stored = Store.get().adminAuditLog[0];
    return { event, stored, serialized: JSON.stringify(stored) };
  });

  expect(result.stored).toMatchObject({
    actorId: 'admin',
    action: 'user.deactivate',
    targetIds: ['follow'],
    before: { status: 'active', role: 'follow', permissionGrants: ['reports'] },
    after: { status: 'inactive', role: 'follow', permissionGrants: ['reports'] },
    occurredAt: '2026-12-09T08:00:00.000Z',
    outcome: 'success',
  });
  expect(result.serialized).not.toContain('1234');
  expect(result.serialized).not.toContain('secret-hash');
  expect(result.serialized).not.toContain('یادداشت محرمانه');
  expect(result.serialized).not.toContain('اطلاعات حساس');
});

test('successful deactivation and restoration each create an audit event', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active', permissionGrants: ['reports'] },
  ]);

  const result = await page.evaluate(async () => {
    await deactivateUser('follow', currentUser());
    await restoreUser('follow', currentUser());
    return Store.get().adminAuditLog.map(event => ({
      actorId: event.actorId,
      action: event.action,
      targetIds: event.targetIds,
      before: event.before,
      after: event.after,
      outcome: event.outcome,
    }));
  });

  expect(result.map(event => event.action)).toEqual(['user.restore', 'user.deactivate']);
  expect(result[0]).toMatchObject({
    actorId: 'admin',
    targetIds: ['follow'],
    before: { status: 'inactive', role: 'follow', permissionGrants: ['reports'] },
    after: { status: 'active', role: 'follow', permissionGrants: ['reports'] },
    outcome: 'success',
  });
});

test('failed user persistence rolls back both the user mutation and its audit event', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  const result = await page.evaluate(async () => {
    const save = Store.save;
    Store.save = async () => false;
    let ok;
    try {
      ok = await deactivateUser('follow', currentUser());
    } finally {
      Store.save = save;
    }
    return {
      ok,
      status: Store.get().users.find(user => user.id === 'follow').status,
      auditCount: (Store.get().adminAuditLog || []).length,
    };
  });

  expect(result).toEqual({ ok: false, status: 'active', auditCount: 0 });
});

test('audit history survives reload and backup import', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
  ]);

  await page.evaluate(async () => {
    appendAdminAuditEvent({
      actorId: 'admin',
      action: 'permission.grant',
      targetIds: ['admin'],
      before: { role: 'admin', permissionGrants: [] },
      after: { role: 'admin', permissionGrants: ['reports'] },
      outcome: 'success',
    });
    await Store.save();
    const backup = JSON.parse(JSON.stringify(Store.get()));
    await Store.importObj(backup);
  });
  await page.reload();

  const result = await page.evaluate(() => ({
    version: Store.get().v,
    count: Store.get().adminAuditLog.length,
    action: Store.get().adminAuditLog[0]?.action,
  }));
  expect(result).toEqual({ version: 27, count: 1, action: 'permission.grant' });
});

test('administrative audit view is visible to an active admin only', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'support', name: 'حامی', role: 'support', status: 'active', permissionGrants: ['settings'] },
  ]);

  const adminVisible = await page.evaluate(() => {
    Pages.settings(document.getElementById('app'));
    return !!document.getElementById('adminAuditCard');
  });
  const supportAccess = await page.evaluate(async () => {
    Store.get().currentUserId = 'support';
    await Store.save();
    Pages.settings(document.getElementById('app'));
    return {
      canManageSettings: canUser(currentUser(), 'settings'),
      auditVisible: !!document.getElementById('adminAuditCard'),
    };
  });

  expect(adminVisible).toBe(true);
  expect(supportAccess).toEqual({ canManageSettings: true, auditVisible: false });
});


test('bulk capability grant and revoke are recorded as separate minimal audit events', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  const result = await page.evaluate(async () => {
    await applyUserBatchAction(['follow'], 'grantCapability', { capability: 'backup' }, currentUser());
    await applyUserBatchAction(['follow'], 'revokeCapability', { capability: 'backup' }, currentUser());
    return Store.get().adminAuditLog.map(event => ({
      action: event.action,
      actorId: event.actorId,
      targetIds: event.targetIds,
      before: event.before,
      after: event.after,
    }));
  });

  expect(result.map(event => event.action)).toEqual(['permission.revoke', 'permission.grant']);
  expect(result[0]).toMatchObject({
    actorId: 'admin',
    targetIds: ['follow'],
    before: { permissionGrants: ['backup'] },
    after: { permissionGrants: [] },
  });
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
