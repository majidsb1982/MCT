import { test, expect } from '@playwright/test';

test('mobile audit entries remain readable and wrap long identifiers', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await page.evaluate(() => {
    const fixture = document.createElement('div');
    fixture.id = 'mobile-audit-fixture';
    fixture.innerHTML = '<div class="admin-audit-entry"><b>غیرفعال‌سازی کاربر</b><small>شناسه-بسیار-طولانی-برای-آزمون-بدون-فاصله-123456789 · ۱۴۰۵/۰۹/۲۹</small></div>';
    document.querySelector('#app').append(fixture);
  });

  const entry = page.locator('#mobile-audit-fixture .admin-audit-entry');
  const style = await entry.evaluate(element => {
    const computed = getComputedStyle(element);
    return {
      display: computed.display,
      minWidth: computed.minWidth,
      padding: computed.padding,
      borderBottomStyle: computed.borderBottomStyle,
      smallOverflowWrap: getComputedStyle(element.querySelector('small')).overflowWrap,
    };
  });

  expect(style.display, 'Audit rows should use a readable row layout').toBe('flex');
  expect(style.minWidth, 'Audit rows must be allowed to shrink inside mobile cards').toBe('0px');
  expect(parseFloat(style.padding), 'Audit rows need visible touch-friendly spacing').toBeGreaterThanOrEqual(8);
  expect(style.borderBottomStyle, 'Audit rows should be visually separated').toBe('solid');
  expect(style.smallOverflowWrap, 'Long IDs must wrap instead of widening the page').toBe('anywhere');

  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth,
  }));
  expect(widths.page, 'Long audit identifiers must not cause horizontal page overflow')
    .toBeLessThanOrEqual(widths.viewport + 1);
});

test('audit history remains within narrow mobile viewports', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const fixture = document.createElement('section');
    fixture.id = 'mobile-audit-matrix-fixture';
    fixture.style.cssText = 'box-sizing:border-box;width:100%;max-width:100%;min-width:0;padding:12px';
    fixture.innerHTML = '<div class="admin-audit-entry"><b>تغییر دسترسی مدیریتی</b><small>permission-change-target-with-a-very-long-unbroken-identifier-0123456789-ABCDEFGHIJKLMNOPQRSTUVWXYZ · ۱۴۰۵/۱۰/۰۱</small></div>';
    document.querySelector('#app').append(fixture);
  });

  for (const width of [320, 360, 390, 412]) {
    await page.setViewportSize({ width, height: 800 });
    const dimensions = await page.locator('#mobile-audit-matrix-fixture').evaluate(fixture => {
      const row = fixture.querySelector('.admin-audit-entry');
      const detail = row.querySelector('small');
      return {
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        fixture: fixture.getBoundingClientRect().width,
        row: row.getBoundingClientRect().width,
        detail: detail.getBoundingClientRect().width,
        overflowWrap: getComputedStyle(detail).overflowWrap,
        minWidth: getComputedStyle(row).minWidth,
      };
    });

    expect(dimensions.document, `document must not overflow at ${width}px`)
      .toBeLessThanOrEqual(dimensions.viewport + 1);
    expect(dimensions.row, `audit row must stay inside its card at ${width}px`)
      .toBeLessThanOrEqual(dimensions.fixture + 1);
    expect(dimensions.detail, `audit details must have a constrained width at ${width}px`)
      .toBeLessThanOrEqual(dimensions.row + 1);
    expect(dimensions.overflowWrap).toBe('anywhere');
    expect(dimensions.minWidth).toBe('0px');
  }
});


test('real administrator audit history fits narrow mobile viewports', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const data = Store.get();
    data.users = [{ id: 'mobile-audit-admin', name: 'مدیر', role: 'admin', status: 'active' }];
    data.currentUserId = 'mobile-audit-admin';
    data.settings.requireLogin = false;
    data.adminAuditLog = [
      {
        id: 'mobile-audit-1', actorId: 'mobile-audit-admin', action: 'user.deactivate',
        targetIds: ['member-with-a-long-identifier-0123456789-ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
        before: { status: 'active', role: 'follow', permissionGrants: [] },
        after: { status: 'inactive', role: 'follow', permissionGrants: [] },
        occurredAt: '2026-12-20T07:00:00.000Z', outcome: 'success',
      },
      {
        id: 'mobile-audit-2', actorId: 'mobile-audit-admin', action: 'permission.grant',
        targetIds: ['another-very-long-member-identifier-9876543210-ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
        before: { status: 'active', role: 'support', permissionGrants: [] },
        after: { status: 'active', role: 'support', permissionGrants: ['reports'] },
        occurredAt: '2026-12-20T07:01:00.000Z', outcome: 'success',
      },
    ];
    await Store.save();
    route = 'settings';
    render();
  });

  const peopleShortcut = page.locator('.settings-shortcut[data-settings-group="people"]');
  await peopleShortcut.focus();
  await peopleShortcut.press('Enter');
  const card = page.locator('#adminAuditCard');
  await expect(card).toBeVisible();
  await expect(card.locator('.admin-audit-entry')).toHaveCount(2);

  for (const width of [320, 360, 390, 412]) {
    await page.setViewportSize({ width, height: 800 });
    const dimensions = await card.evaluate(element => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      card: element.getBoundingClientRect().width,
      rows: [...element.querySelectorAll('.admin-audit-entry')].map(row => ({
        width: row.getBoundingClientRect().width,
        detail: row.querySelector('small').getBoundingClientRect().width,
        minWidth: getComputedStyle(row).minWidth,
        overflowWrap: getComputedStyle(row.querySelector('small')).overflowWrap,
      })),
    }));

    expect(dimensions.document, `real settings page must not overflow at ${width}px`)
      .toBeLessThanOrEqual(dimensions.viewport + 1);
    for (const row of dimensions.rows) {
      expect(row.width, `audit row must stay inside the real card at ${width}px`)
        .toBeLessThanOrEqual(dimensions.card + 1);
      expect(row.detail).toBeLessThanOrEqual(row.width + 1);
      expect(row.minWidth).toBe('0px');
      expect(row.overflowWrap).toBe('anywhere');
    }
  }
});
