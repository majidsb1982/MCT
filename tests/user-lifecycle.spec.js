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

test('administrator deactivates a user without deleting the record', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow-1', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  const result = await page.evaluate(async () => {
    const ok = await deactivateUser('follow-1', currentUser());
    const data = Store.get();
    const user = data.users.find(item => item.id === 'follow-1');
    return {
      ok,
      count: data.users.length,
      status: user?.status,
      deactivatedBy: user?.deactivatedBy,
      deactivatedAt: user?.deactivatedAt,
    };
  });

  expect(result).toMatchObject({
    ok: true,
    count: 2,
    status: 'inactive',
    deactivatedBy: 'admin',
  });
  expect(result.deactivatedAt).toBeTruthy();
});

test('only an administrator can deactivate users', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'support', name: 'حامی', role: 'support', status: 'active' },
    { id: 'follow-1', name: 'پیگیر', role: 'follow', status: 'active' },
  ], 'support');

  const result = await page.evaluate(async () => ({
    ok: await deactivateUser('follow-1', currentUser()),
    status: Store.get().users.find(user => user.id === 'follow-1').status,
  }));

  expect(result).toEqual({ ok: false, status: 'active' });
});

test('the last active administrator cannot be deactivated', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'support', name: 'حامی', role: 'support', status: 'active' },
  ]);

  const result = await page.evaluate(async () => ({
    ok: await deactivateUser('admin', currentUser()),
    status: Store.get().users.find(user => user.id === 'admin').status,
    admins: countActiveAdministrators(Store.get()),
  }));

  expect(result).toEqual({ ok: false, status: 'active', admins: 1 });
});

test('an administrator can restore a deactivated user', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    {
      id: 'follow-1',
      name: 'پیگیر',
      role: 'follow',
      status: 'inactive',
      deactivatedAt: '2026-12-01T10:00:00.000Z',
      deactivatedBy: 'admin',
    },
  ]);

  const result = await page.evaluate(async () => {
    const ok = await restoreUser('follow-1', currentUser());
    const user = Store.get().users.find(item => item.id === 'follow-1');
    return {
      ok,
      id: user?.id,
      role: user?.role,
      status: user?.status,
      hasDeactivatedAt: Object.hasOwn(user || {}, 'deactivatedAt'),
      hasDeactivatedBy: Object.hasOwn(user || {}, 'deactivatedBy'),
    };
  });

  expect(result).toEqual({
    ok: true,
    id: 'follow-1',
    role: 'follow',
    status: 'active',
    hasDeactivatedAt: false,
    hasDeactivatedBy: false,
  });
});

test('failed persistence rolls back a user deactivation', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow-1', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  const result = await page.evaluate(async () => {
    const save = Store.save;
    Store.save = async () => false;
    let ok;
    try {
      ok = await deactivateUser('follow-1', currentUser());
    } finally {
      Store.save = save;
    }
    const user = Store.get().users.find(item => item.id === 'follow-1');
    return { ok, status: user?.status, hasDeactivatedAt: Object.hasOwn(user || {}, 'deactivatedAt') };
  });

  expect(result).toEqual({ ok: false, status: 'active', hasDeactivatedAt: false });
});

test('inactive users cannot retain permissions or log in', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'inactive-admin', name: 'مدیر غیرفعال', role: 'admin', status: 'inactive', pin: '1234' },
  ]);

  const result = await page.evaluate(async () => ({
    canManage: canUser(Store.get().users.find(user => user.id === 'inactive-admin'), 'settings'),
    login: await loginUser('inactive-admin', '1234'),
  }));

  expect(result).toEqual({ canManage: false, login: false });
});

test('automatic local session selection skips inactive administrators', async ({ page }) => {
  await seedUsers(page, [
    { id: 'inactive-admin', name: 'مدیر غیرفعال', role: 'admin', status: 'inactive' },
    { id: 'support', name: 'حامی فعال', role: 'support', status: 'active' },
  ], null);

  const selected = await page.evaluate(() => currentUser()?.id);
  expect(selected).toBe('support');
});


test('a fabricated administrator identity cannot authorize deactivation', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow-1', name: 'پیگیر', role: 'follow', status: 'active' },
  ], 'follow-1');

  const result = await page.evaluate(async () => ({
    ok: await deactivateUser('follow-1', {
      id: 'not-a-real-user',
      name: 'مدیر جعلی',
      role: 'admin',
      status: 'active',
    }),
    status: Store.get().users.find(user => user.id === 'follow-1').status,
  }));

  expect(result).toEqual({ ok: false, status: 'active' });
});

test('a fabricated administrator identity cannot authorize restoration', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow-1', name: 'پیگیر', role: 'follow', status: 'inactive' },
  ], 'follow-1');

  const result = await page.evaluate(async () => ({
    ok: await restoreUser('follow-1', {
      id: 'not-a-real-user',
      name: 'مدیر جعلی',
      role: 'admin',
      status: 'active',
    }),
    status: Store.get().users.find(user => user.id === 'follow-1').status,
  }));

  expect(result).toEqual({ ok: false, status: 'inactive' });
});
