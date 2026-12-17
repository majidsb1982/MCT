import { test, expect } from '@playwright/test';

test('session helpers validate Jalali keys and prefer the visible selection', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => {
    const data = Store.get();
    data._lastSession = '1405-09-24';
    const stored = sessionSel();
    const select = document.createElement('select');
    select.name = 'session-select';
    select.innerHTML = '<option value="1405-09-24">stored</option><option value="1405-09-25">visible</option>';
    select.value = '1405-09-25';
    document.body.appendChild(select);
    const visible = sessionSel();
    select.remove();
    return { stored, visible };
  });

  expect(result).toEqual({ stored: '1405-09-24', visible: '1405-09-25' });
});

test('curKey resolves the next scheduled extra session', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => {
    const data = Store.get();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const j = Jalali.toJ(tomorrow.getFullYear(), tomorrow.getMonth() + 1, tomorrow.getDate());
    const key = Jalali.toKey(j);
    data.classes = [];
    data.extra = [{ key, start: '23:59', end: '23:59' }];
    data._lastSession = '';
    return { expected: key, actual: curKey() };
  });
  expect(result.actual).toBe(result.expected);
});

test('absCount counts only explicit absent states across valid sessions', async ({ page }) => {
  await page.goto('/');
  const count = await page.evaluate(() => {
    const data = Store.get();
    data.sessions = {
      '1405-09-24': { member1: { p1: 'absent' } },
      '1405-09-25': { member1: { p2: 'absent' } },
      '1405-09-26': { member1: { p1: 'present', p2: 'present' } },
      'not-a-session': { member1: { p1: 'absent' } }
    };
    return absCount('member1');
  });
  expect(count).toBe(2);
});

test('curFeeKey follows the selected session before the next scheduled class', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => {
    const data = Store.get();
    data._lastSession = '1405-09-24';
    return curFeeKey();
  });
  expect(result).toBe('1405-09-24');
});

test('validSessionKey accepts real Jalali dates and rejects impossible dates', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => ({
    valid: validSessionKey('1405-09-24'),
    invalidMonth: validSessionKey('1405-13-01'),
    invalidDay: validSessionKey('1405-09-32'),
    invalidShape: validSessionKey('1405/09/24')
  }));
  expect(result).toEqual({ valid: true, invalidMonth: false, invalidDay: false, invalidShape: false });
});
