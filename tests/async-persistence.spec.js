import { test, expect } from '@playwright/test';

async function openApp(page) {
  await page.goto('/');
}

test('accessibility and OLED settings roll back when asynchronous persistence fails', async ({ page }) => {
  await openApp(page);
  const result = await page.evaluate(async () => {
    const data = Store.get();
    data.settings.a11y = false;
    data.settings.oled = false;
    data.settings.theme = 'light';
    document.body.classList.remove('a11y-on', 'oled');
    const save = Store.save;
    Store.save = async () => false;
    try {
      await toggleA11y();
      const a11y = {
        setting: data.settings.a11y,
        body: document.body.classList.contains('a11y-on'),
      };
      await toggleOled();
      const oled = {
        enabled: data.settings.oled,
        theme: data.settings.theme,
        body: document.body.classList.contains('oled'),
      };
      return { a11y, oled };
    } finally {
      Store.save = save;
    }
  });
  expect(result.a11y).toEqual({ setting: false, body: false });
  expect(result.oled).toEqual({ enabled: false, theme: 'light', body: false });
});

test('clearing task assignments restores the previous map when save fails', async ({ page }) => {
  await openApp(page);
  const result = await page.evaluate(async () => {
    const data = Store.get();
    data.assignments = { attend: { member1: 'lead1' }, fee: { member2: 'lead2' } };
    const save = Store.save;
    Store.save = async () => false;
    try {
      await clearSplit('attend');
      return JSON.parse(JSON.stringify(data.assignments));
    } finally {
      Store.save = save;
    }
  });
  expect(result).toEqual({ attend: { member1: 'lead1' }, fee: { member2: 'lead2' } });
});

test('only-my filter restores its prior value and checkbox when save fails', async ({ page }) => {
  await openApp(page);
  const result = await page.evaluate(async () => {
    const data = Store.get();
    data.settings.onlyMine = false;
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = 'onlyMineCb';
    document.body.appendChild(checkbox);
    checkbox.checked = true;
    const save = Store.save;
    Store.save = async () => false;
    try {
      wireMineToggle('attend');
      await checkbox.onchange();
      return { value: data.settings.onlyMine, checked: checkbox.checked };
    } finally {
      Store.save = save;
      checkbox.remove();
    }
  });
  expect(result).toEqual({ value: false, checked: false });
});

test('undo history is not shown or mutated when its save fails', async ({ page }) => {
  await openApp(page);
  const result = await page.evaluate(async () => {
    const data = Store.get();
    data.undoStack = [];
    document.getElementById('undoBar')?.remove();
    const save = Store.save;
    Store.save = async () => false;
    try {
      await pushUndo({ type: 'att', key: 'k', mid: 'm', prev: null, label: 'ثبت حضور' });
      return {
        stack: data.undoStack,
        visible: !!document.querySelector('#undoBar.show'),
      };
    } finally {
      Store.save = save;
    }
  });
  expect(result).toEqual({ stack: [], visible: false });
});

test('performing undo restores both the record and history when save fails', async ({ page }) => {
  await openApp(page);
  const result = await page.evaluate(async () => {
    const data = Store.get();
    data.sessions = { k: { m: 'present' } };
    data.undoStack = [{ type: 'att', key: 'k', mid: 'm', prev: null, label: 'ثبت حضور' }];
    const save = Store.save;
    Store.save = async () => false;
    try {
      await performUndo();
      return {
        status: data.sessions.k.m,
        undoCount: data.undoStack.length,
      };
    } finally {
      Store.save = save;
    }
  });
  expect(result).toEqual({ status: 'present', undoCount: 1 });
});

test('backup timestamp remains unchanged when persistence fails', async ({ page }) => {
  await openApp(page);
  const result = await page.evaluate(async () => {
    const data = Store.get();
    data.settings.lastBackupAt = 123;
    const save = Store.save;
    Store.save = async () => false;
    try {
      await markBackupDone();
      return data.settings.lastBackupAt;
    } finally {
      Store.save = save;
    }
  });
  expect(result).toBe(123);
});

test('automatic theme does not change the stored theme when persistence fails', async ({ page }) => {
  await openApp(page);
  const result = await page.evaluate(async () => {
    const data = Store.get();
    data.settings.autoTheme = true;
    const darkNow = new Date().getHours() >= 19 || new Date().getHours() < 7;
    data.settings.theme = darkNow ? 'light' : 'dark';
    const before = data.settings.theme;
    document.body.classList.toggle('dark', !darkNow);
    const save = Store.save;
    Store.save = async () => false;
    try {
      await applyAutoTheme();
      return { before, after: data.settings.theme };
    } finally {
      Store.save = save;
    }
  });
  expect(result.after).toBe(result.before);
});
