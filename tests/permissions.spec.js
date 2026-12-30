import { test, expect } from '@playwright/test';

test('permission role matrix remains stable for all existing roles', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => {
    const data = Store.get();
    const roles = ['admin', 'support', 'follow', 'view'];
    const permissions = [
      'home', 'attend', 'fees', 'members', 'homework', 'tasks', 'settings',
      'help', 'more', 'reports', 'privateNotes', 'delete', 'backup', 'report',
      'shareSupport', 'edit'
    ];
    const matrix = {};
    for (const role of roles) {
      data.users = [{ id: 'permission-user', name: 'کاربر آزمون', role }];
      data.currentUserId = 'permission-user';
      matrix[role] = Object.fromEntries(permissions.map(permission => [permission, can(permission)]));
    }
    data.users = [{ id: 'unknown-user', name: 'نقش ناشناخته', role: 'unrecognized-role' }];
    data.currentUserId = 'unknown-user';
    const unknownRole = permissions.map(permission => can(permission));
    const unknownCapability = can('not-a-real-capability');
    return { matrix, unknownRole, unknownCapability };
  });

  expect(result.matrix).toEqual({
    admin: {
      home: true, attend: true, fees: true, members: true, homework: true, tasks: true,
      settings: true, help: true, more: true, reports: true, privateNotes: true,
      delete: true, backup: true, report: true, shareSupport: true, edit: true
    },
    support: {
      home: true, attend: true, fees: false, members: true, homework: true, tasks: true,
      settings: false, help: true, more: true, reports: true, privateNotes: false,
      delete: false, backup: false, report: true, shareSupport: true, edit: false
    },
    follow: {
      home: true, attend: true, fees: true, members: true, homework: true, tasks: true,
      settings: false, help: true, more: true, reports: true, privateNotes: false,
      delete: false, backup: false, report: true, shareSupport: true, edit: true
    },
    view: {
      home: true, attend: true, fees: false, members: true, homework: true, tasks: true,
      settings: false, help: true, more: true, reports: true, privateNotes: false,
      delete: false, backup: false, report: true, shareSupport: false, edit: false
    }
  });
  expect(result.unknownRole.every(Boolean)).toBe(false);
  expect(result.unknownRole.some(Boolean)).toBe(false);
  expect(result.unknownCapability).toBe(false);
});

test('permission checks deny every capability when no user is authenticated', async ({ page }) => {
  await page.goto('/');
  const permissions = await page.evaluate(() => {
    const data = Store.get();
    data.users = [];
    data.currentUserId = null;
    data.settings.requireLogin = true;
    return ['home', 'attend', 'fees', 'members', 'settings', 'delete', 'backup']
      .map(permission => can(permission));
  });
  expect(permissions.some(Boolean)).toBe(false);
});

test('permission checks block direct sensitive actions for support users', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => {
    const data = Store.get();
    data.users = [
      { id: 'support-user', name: 'حامی', role: 'support' },
      { id: 'target-user', name: 'کاربر هدف', role: 'view' }
    ];
    data.currentUserId = 'support-user';
    const before = JSON.stringify(data.users);
    delUser('target-user');
    const deletionToast = document.querySelector('#toast')?.textContent || '';
    userForm();
    const formToast = document.querySelector('#toast')?.textContent || '';
    return {
      users: JSON.stringify(data.users),
      before,
      deletionToast,
      formToast,
      modalVisible: !!document.querySelector('.modal-overlay')
    };
  });

  expect(result.users).toBe(result.before);
  expect(result.deletionToast).toContain('دسترسی');
  expect(result.formToast).toContain('دسترسی');
  expect(result.modalVisible).toBe(false);
});

test('permission boundary keeps private notes out of supporter reports', async ({ page }) => {
  await page.goto('/');
  const report = await page.evaluate(() => {
    const data = Store.get();
    data.users = [{ id: 'support-user', name: 'حامی', role: 'support' }];
    data.currentUserId = 'support-user';
    window.sessionSel = () => '';
    window.absCount = () => 0;
    data.members = [{
      id: 'member-private-note',
      name: 'عضو نمونه',
      careFlag: true,
      privateNote: 'PRIVATE-CLINICAL-NOTE-DO-NOT-SHARE',
      needs: []
    }];
    reportForSupporters();
    return document.querySelector('#supRep')?.value || '';
  });

  expect(report).toContain('عضو نمونه');
  expect(report).not.toContain('PRIVATE-CLINICAL-NOTE-DO-NOT-SHARE');
});
