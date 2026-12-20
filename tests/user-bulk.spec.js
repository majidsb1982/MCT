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

test('bulk preview deduplicates explicit targets and blocks the final active administrator without mutation', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'second-admin', name: 'مدیر دوم', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  const result = await page.evaluate(() => {
    if (typeof previewUserBatchAction !== 'function') return { available: false };
    const before = Store.get().users.map(user => ({ id: user.id, status: user.status }));
    const preview = previewUserBatchAction(['follow', 'follow', 'second-admin', 'missing'], 'deactivate', {}, currentUser());
    const after = Store.get().users.map(user => ({ id: user.id, status: user.status }));
    Store.get().users.find(user => user.id === 'second-admin').status = 'inactive';
    const lastAdmin = previewUserBatchAction(['admin'], 'deactivate', {}, currentUser());
    return { available: true, before, after, preview, lastAdmin };
  });

  expect(result.available).toBe(true);
  expect(result.before).toEqual(result.after);
  expect(result.preview.targets.map(target => target.userId)).toEqual(['follow', 'second-admin', 'missing']);
  expect(result.preview.eligible.map(target => target.userId)).toEqual(['follow', 'second-admin']);
  expect(result.preview.blocked.map(target => target.userId)).toEqual(['missing']);
  expect(result.lastAdmin.blocked[0].reason).toContain('آخرین مدیر');
});

test('direct bulk calls reject a non-administrator and preserve every target', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'support', name: 'حامی', role: 'support', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ], 'support');

  const result = await page.evaluate(async () => {
    if (typeof applyUserBatchAction !== 'function') return { available: false };
    const batch = await applyUserBatchAction(['follow'], 'deactivate', {}, currentUser());
    return { available: true, batch, status: Store.get().users.find(user => user.id === 'follow').status };
  });

  expect(result.available).toBe(true);
  expect(result.status).toBe('active');
  expect(result.batch.success).toBe(0);
  expect(result.batch.failed).toBe(1);
});

test('a delegated settings grant does not make a non-admin eligible for bulk user administration', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'support', name: 'حامی', role: 'support', status: 'active', permissionGrants: ['settings'] },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ], 'support');

  const result = await page.evaluate(async () => {
    if (typeof applyUserBatchAction !== 'function') return { available: false };
    const batch = await applyUserBatchAction(['follow'], 'deactivate', {}, currentUser());
    return { available: true, batch, status: Store.get().users.find(user => user.id === 'follow').status };
  });

  expect(result.available).toBe(true);
  expect(result.status).toBe('active');
  expect(result.batch.success).toBe(0);
  expect(result.batch.failed).toBe(1);
});

test('bulk capability changes preserve the base role and unrelated grants', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active', permissionGrants: ['reports'] },
  ]);

  const result = await page.evaluate(async () => {
    if (typeof applyUserBatchAction !== 'function') return { available: false };
    const actor = currentUser();
    const grant = await applyUserBatchAction(['follow'], 'grantCapability', { capability: 'backup' }, actor);
    const afterGrant = Store.get().users.find(user => user.id === 'follow');
    const grantState = { role: afterGrant.role, grants: [...afterGrant.permissionGrants] };
    const revoke = await applyUserBatchAction(['follow'], 'revokeCapability', { capability: 'backup' }, actor);
    const afterRevoke = Store.get().users.find(user => user.id === 'follow');
    return { available: true, grant, grantState, revoke, revokeState: { role: afterRevoke.role, grants: [...afterRevoke.permissionGrants] } };
  });

  expect(result.available).toBe(true);
  expect(result.grant.success).toBe(1);
  expect(result.grantState).toEqual({ role: 'follow', grants: ['reports', 'backup'] });
  expect(result.revoke.success).toBe(1);
  expect(result.revokeState).toEqual({ role: 'follow', grants: ['reports'] });
});

test('bulk operations report partial persistence failure per target', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'first', name: 'اول', role: 'follow', status: 'active' },
    { id: 'second', name: 'دوم', role: 'follow', status: 'active' },
  ]);

  const result = await page.evaluate(async () => {
    if (typeof applyUserBatchAction !== 'function') return { available: false };
    const save = Store.save;
    let calls = 0;
    Store.save = async () => {
      calls += 1;
      return calls === 2 ? false : save();
    };
    let batch;
    try {
      batch = await applyUserBatchAction(['first', 'second'], 'grantCapability', { capability: 'backup' }, currentUser());
    } finally {
      Store.save = save;
    }
    return {
      available: true,
      batch,
      first: Store.get().users.find(user => user.id === 'first').permissionGrants || [],
      second: Store.get().users.find(user => user.id === 'second').permissionGrants || [],
    };
  });

  expect(result.available).toBe(true);
  expect(result.batch.success).toBe(1);
  expect(result.batch.failed).toBe(1);
  expect(result.batch.results.map(item => item.success)).toEqual([true, false]);
  expect(result.first).toEqual(['backup']);
  expect(result.second).toEqual([]);
});

test('failed persistence rolls back the affected capability and reports failure', async ({ page }) => {
  await seedUsers(page, [
    { id: 'admin', name: 'مدیر', role: 'admin', status: 'active' },
    { id: 'follow', name: 'پیگیر', role: 'follow', status: 'active' },
  ]);

  const result = await page.evaluate(async () => {
    if (typeof applyUserBatchAction !== 'function') return { available: false };
    const save = Store.save;
    Store.save = async () => false;
    let batch;
    try {
      batch = await applyUserBatchAction(['follow'], 'grantCapability', { capability: 'backup' }, currentUser());
    } finally {
      Store.save = save;
    }
    return { available: true, batch, grants: Store.get().users.find(user => user.id === 'follow').permissionGrants || [] };
  });

  expect(result.available).toBe(true);
  expect(result.batch.success).toBe(0);
  expect(result.batch.failed).toBe(1);
  expect(result.grants).toEqual([]);
});

test('user selection and select-all stay within the active filter on a narrow mobile screen', async ({ page }) => {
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
  await page.locator('.user-select-checkbox[data-user-id="support"]').check();
  await page.locator('.user-select-checkbox[data-user-id="follow"]').check();
  await expect(page.locator('#userBatchCount')).toContainText('۲');
  await page.locator('#userBatchClear').click();
  await expect(page.locator('#userBatchCount')).toContainText('۰');
  await page.locator('.user-select-all-label').click();
  await expect(page.locator('#userBatchCount')).toContainText('۴');
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth,
    toolbar: document.querySelector('#userBatchBar')?.getBoundingClientRect().width || 0,
    buttons: [...document.querySelectorAll('#userBatchBar button')].map(button => {
      const rect = button.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    }),
  }));
  expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport + 1);
  expect(dimensions.toolbar).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.buttons.every(button => button.width >= 44 && button.height >= 44)).toBe(true);
  await page.locator('.user-select-all-label').click();
  await expect(page.locator('#userBatchCount')).toContainText('۰');

  await page.locator('#userFilter').selectOption('inactive');
  await expect(page.locator('#userBatchCount')).toContainText('۰');
  await expect(page.locator('.user-select-checkbox')).toHaveCount(1);
});

test('cancelling a bulk preview leaves selected users unchanged', async ({ page }) => {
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
  await page.locator('#userBatchCancel').click();

  const status = await page.evaluate(() => Store.get().users.find(user => user.id === 'follow').status);
  expect(status).toBe('active');
});

test('confirming a bulk action reports each target outcome', async ({ page }) => {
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
  await expect(page.locator('body')).toContainText('موفق');
  const status = await page.evaluate(() => Store.get().users.find(user => user.id === 'follow').status);
  expect(status).toBe('inactive');
});
