import { test, expect } from '@playwright/test';

test('mobile navigation keeps five reachable touch targets at narrow widths', async ({ page }) => {
  for (const width of [320, 360, 375, 412]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const metrics = await page.locator('#nav').evaluate(nav => {
      const rect = nav.getBoundingClientRect();
      const buttons = [...nav.querySelectorAll('button')];
      return {
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        navLeft: rect.left,
        navRight: rect.right,
        buttons: buttons.map(button => {
          const box = button.getBoundingClientRect();
          return { width: box.width, height: box.height, left: box.left, right: box.right };
        })
      };
    });
    expect(metrics.document, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(metrics.viewport + 1);
    expect(metrics.buttons, 'all five primary destinations must remain available').toHaveLength(5);
    for (const button of metrics.buttons) {
      expect(button.width, `navigation target too narrow at ${width}px`).toBeGreaterThanOrEqual(44);
      expect(button.height, `navigation target too short at ${width}px`).toBeGreaterThanOrEqual(44);
      expect(button.left).toBeGreaterThanOrEqual(metrics.navLeft - 1);
      expect(button.right).toBeLessThanOrEqual(metrics.navRight + 1);
    }
  }
});

test('member form primary action remains reachable inside the mobile sheet', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await page.locator('#nav button[aria-label="اعضا"]').click();
  await page.getByRole('button', { name: /افزودن عضو جدید/ }).click();

  const modal = page.locator('.overlay .modal').last();
  const save = modal.locator('#fSave');
  await expect(save).toBeVisible();
  await save.scrollIntoViewIfNeeded();

  const geometry = await modal.evaluate((element) => {
    const modalBox = element.getBoundingClientRect();
    const saveBox = element.querySelector('#fSave').getBoundingClientRect();
    return {
      modalTop: modalBox.top,
      modalBottom: modalBox.bottom,
      saveTop: saveBox.top,
      saveBottom: saveBox.bottom,
      viewportHeight: window.innerHeight,
      scrollable: element.scrollHeight > element.clientHeight
    };
  });

  expect(geometry.modalTop).toBeGreaterThanOrEqual(0);
  expect(geometry.modalBottom).toBeLessThanOrEqual(geometry.viewportHeight + 1);
  expect(geometry.saveTop).toBeGreaterThanOrEqual(geometry.modalTop - 1);
  expect(geometry.saveBottom).toBeLessThanOrEqual(geometry.modalBottom + 1);
  await expect(save).toBeEnabled();
});
