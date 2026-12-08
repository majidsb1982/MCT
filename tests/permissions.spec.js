import { test, expect } from '@playwright/test';

test('existing role permissions stay unchanged and unknown roles fail closed', async ({ page }) => {
  await page.goto('/');

  const result = await page.evaluate(async () => {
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
    const unknownRole = Object.fromEntries(permissions.map(permission => [permission, can(permission)]));
    return { matrix, unknownRole };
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
  expect(Object.values(result.unknownRole).every(Boolean)).toBe(false);
  expect(Object.values(result.unknownRole).some(Boolean)).toBe(false);
});
