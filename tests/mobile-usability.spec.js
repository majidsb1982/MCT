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
