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

test('bulk preview deduplicates targets, reports blocked targets, and does not mutate data', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'support', name: 'حامی', role: 'support', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  const result = await page.evaluate(() => {
    const before = Store.get().users.map(user => ({ id: user.id, status: user.status }));
    const preview = previewUserBatchAction(
      ['support', 'support', 'admin', 'missing', 'follow'],
      'deactivate',
      {},
      currentUser()
    );
    const after = Store.get().users.map(user => ({ id: user.id, status: user.status }));
    return { preview, before, after };
  });

  expect(result.before).toEqual(result.after);
  expect(result.preview.targets.map(target => target.userId)).toEqual([
    'support', 'admin', 'missing', 'follow'
  ]);
  expect(result.preview.blocked.map(target => target.userId)).toContain('admin');
  expect(result.preview.blocked.map(target => target.userId)).toContain('missing');
  expect(result.preview.eligible.map(target => target.userId)).toEqual(['support', 'follow']);
});

test('bulk apply denies non-admin actors even when called directly', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'support', name: 'حامی', role: 'support', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ], 'support');

  const result = await page.evaluate(async () => ({
    result: await applyUserBatchAction(['follow'], 'deactivate', {}, currentUser()),
    status: Store.get().users.find(user => user.id === 'follow').status,
  }));

  expect(result.status).toBe('active');
  expect(result.result.success).toBe(0);
  expect(result.result.failed).toBe(1);
});

test('bulk grant and revoke change only one additive capability and preserve role', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active', permissionGrants: ['reports'] },
  ]);

  const result = await page.evaluate(async () => {
    const actor = currentUser();
    const beforeRole = Store.get().users.find(user => user.id === 'follow').role;
    const grant = await applyUserBatchAction(['follow'], 'grantCapability', { capability: 'backup' }, actor);
    const afterGrant = Store.get().users.find(user => user.id === 'follow');
    const grantState = {
      role: afterGrant.role,
      grants: [...afterGrant.permissionGrants],
      backup: canUser(afterGrant, 'backup'),
      reports: canUser(afterGrant, 'reports'),
    };
    const revoke = await applyUserBatchAction(['follow'], 'revokeCapability', { capability: 'backup' }, actor);
    const afterRevoke = Store.get().users.find(user => user.id === 'follow');
    return {
      beforeRole,
      grant,
      grantState,
      revoke,
      revokeState: {
        role: afterRevoke.role,
        grants: [...afterRevoke.permissionGrants],
        backup: canUser(afterRevoke, 'backup'),
        reports: canUser(afterRevoke, 'reports'),
      },
    };
  });

  expect(result.grant.success).toBe(1);
  expect(result.grantState).toEqual({
    role: 'follow', grants: ['reports', 'backup'], backup: true, reports: true,
  });
  expect(result.revoke.success).toBe(1);
  expect(result.revokeState).toEqual({
    role: 'follow', grants: ['reports'], backup: false, reports: true,
  });
});

test('bulk apply rolls back a failed target and reports it as failed', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  const result = await page.evaluate(async () => {
    const save = Store.save;
    Store.save = async () => false;
    let batch;
    try {
      batch = await applyUserBatchAction(['follow'], 'grantCapability', { capability: 'backup' }, currentUser());
    } finally {
      Store.save = save;
    }
    const user = Store.get().users.find(item => item.id === 'follow');
    return { batch, grants: user.permissionGrants || [], backup: canUser(user, 'backup') };
  });

  expect(result.batch.success).toBe(0);
  expect(result.batch.failed).toBe(1);
  expect(result.grants).toEqual([]);
  expect(result.backup).toBe(false);
});

test('user selection and select-all operate only on the current filter and fit mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'support', name: 'حامی', role: 'support', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
    { id: 'inactive', name: 'غیرفعال', role: 'follow', status: 'inactive' },
  ]);

  await page.evaluate(() => { route = 'settings'; render(); });
  const peopleShortcut = page.locator('.settings-shortcut[data-settings-group="people"]');
  await peopleShortcut.focus();
  await peopleShortcut.press('Enter');
  await expect(page.locator('.user-select-all-label')).toBeVisible();
  await page.locator('.user-select-all-label').click();
  await expect(page.locator('#userBatchCount')).toContainText('۴');
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth,
    toolbar: document.querySelector('#userBatchBar')?.getBoundingClientRect().width || 0,
    touchTargets: [...document.querySelectorAll('#userBatchBar button')].map(button =>
      Math.min(button.getBoundingClientRect().width, button.getBoundingClientRect().height)
    ),
  }));
  expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport + 1);
  expect(dimensions.toolbar).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.touchTargets.every(size => size >= 32)).toBe(true);

  await page.locator('#userFilter').selectOption('inactive');
  await expect(page.locator('#userBatchCount')).toContainText('۰');
  await expect(page.locator('.user-select-checkbox')).toHaveCount(1);
});


test('an additive settings grant does not count a support user as an administrator', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر اصلی', role: 'admin', status: 'active' },
    { id: 'support', name: 'حامی دارای مجوز', role: 'support', status: 'active', permissionGrants: ['settings'] },
  ], 'support');

  const result = await page.evaluate(() => {
    const preview = previewUserBatchAction(['admin'], 'deactivate', {}, currentUser());
    return {
      role: currentUser().role,
      canManage: canUser(currentUser(), 'settings'),
      activeAdmins: countActiveAdministrators(Store.get()),
      blocked: preview.blocked.map(target => target.userId),
    };
  });

  expect(result).toEqual({
    role: 'support',
    canManage: true,
    activeAdmins: 1,
    blocked: ['admin'],
  });
});


test('cancelling the preview leaves every selected user unchanged', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  await page.evaluate(() => { route = 'settings'; render(); });
  const peopleShortcut = page.locator('.settings-shortcut[data-settings-group="people"]');
  await peopleShortcut.focus();
  await peopleShortcut.press('Enter');
  await page.locator('.user-select-label:has(.user-select-checkbox[data-user-id="follow"])').click();
  await page.locator('#userBatchDeactivate').click();
  await expect(page.locator('#userBatchConfirm')).toBeVisible();
  await expect(page.locator('body')).toContainText('پیگیر');
  await page.locator('#userBatchCancel').click();

  const status = await page.evaluate(() =>
    Store.get().users.find(user => user.id === 'follow').status
  );
  expect(status).toBe('active');
});

test('confirming a bulk action displays a per-user result', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  await page.evaluate(() => { route = 'settings'; render(); });
  const peopleShortcut = page.locator('.settings-shortcut[data-settings-group="people"]');
  await peopleShortcut.focus();
  await peopleShortcut.press('Enter');
  await page.locator('.user-select-label:has(.user-select-checkbox[data-user-id="follow"])').click();
  await page.locator('#userBatchDeactivate').click();
  await page.locator('#userBatchConfirm').click();

  await expect(page.locator('#userBatchResultClose')).toBeVisible();
  await expect(page.locator('body')).toContainText('پیگیر');
  await expect(page.locator('body')).toContainText('موفق');
  const status = await page.evaluate(() =>
    Store.get().users.find(user => user.id === 'follow').status
  );
  expect(status).toBe('inactive');
});

test('bulk apply reports a partial save failure without undoing successful targets', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'support', name: 'حامی', role: 'support', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  const result = await page.evaluate(async () => {
    const save = Store.save;
    let calls = 0;
    Store.save = async () => ++calls === 1;
    let batch;
    try {
      batch = await applyUserBatchAction(
        ['support', 'follow'],
        'grantCapability',
        { capability: 'backup' },
        currentUser()
      );
    } finally {
      Store.save = save;
    }
    const users = Store.get().users;
    return {
      batch,
      support: users.find(user => user.id === 'support').permissionGrants || [],
      follow: users.find(user => user.id === 'follow').permissionGrants || [],
    };
  });

  expect(result.batch.success).toBe(1);
  expect(result.batch.failed).toBe(1);
  expect(result.support).toEqual(['backup']);
  expect(result.follow).toEqual([]);
});

test('a signed-in non-admin cannot impersonate a different persisted administrator for lifecycle or bulk actions', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر ثبت‌شده', role: 'admin', status: 'active' },
    { id: 'support', name: 'حامی واردشده', role: 'support', status: 'active' },
    { id: 'follow-1', name: 'پیگیر یک', role: 'follow', status: 'active' },
    { id: 'follow-2', name: 'پیگیر دو', role: 'follow', status: 'active' },
    { id: 'inactive-follow', name: 'پیگیر غیرفعال', role: 'follow', status: 'inactive' },
  ], 'support');

  const result = await page.evaluate(async () => {
    const impersonatedAdmin = Store.get().users.find(user => user.id === 'admin');
    const direct = await deactivateUser('follow-1', impersonatedAdmin);
    const batch = await applyUserBatchAction(['follow-2'], 'deactivate', {}, impersonatedAdmin);
    const restore = await restoreUser('inactive-follow', impersonatedAdmin);
    const users = Store.get().users;
    return {
      signedIn: currentUser()?.id,
      direct,
      batch,
      restore,
      directTarget: users.find(user => user.id === 'follow-1').status,
      batchTarget: users.find(user => user.id === 'follow-2').status,
      restoreTarget: users.find(user => user.id === 'inactive-follow').status,
    };
  });

  expect(result.signedIn).toBe('support');
  expect(result.direct).toBe(false);
  expect(result.batch.success).toBe(0);
  expect(result.restore).toBe(false);
  expect(result.directTarget).toBe('active');
  expect(result.batchTarget).toBe('active');
  expect(result.restoreTarget).toBe('inactive');
});
