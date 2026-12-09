import { test, expect } from './game.mjs';

test('an error during a frame stops the game on the crash screen, without saving', async ({ game, page, errors }) => {
  errors.expect(/test crash/);
  await game.newGame();
  await game.run(() => {
    saveGame();
    window.lastSave = localStorage.getItem('hw-save');
    // a feature whose update throws, as a bug would
    defineFeature({
      id: 'testCrash',
      update() {
        throw new Error('test crash');
      },
    });
  });

  await expect(page.locator('#crash')).toBeVisible();
  await expect(page.locator('#crash-detail')).toHaveText('test crash');
  await expect(page.locator('#crash-reload')).toBeFocused();
  // the game has stopped
  const t = await game.run(() => state.time);
  await page.waitForTimeout(300);
  expect(await game.run(() => state.time)).toBe(t);
  // and leaving doesn't save over the last good save
  await game.run(() => {
    player.x += 40;
    window.dispatchEvent(new Event('pagehide'));
  });
  expect(await game.run(() => localStorage.getItem('hw-save') === window.lastSave)).toBe(true);

  await game.press(page.locator('#crash-reload'));
  await page.waitForFunction(() => gameRunning);
  await expect(page.locator('#crash')).toBeHidden();
});

test('a game script that fails to load says to check the connection', async ({ game, page, errors }) => {
  // the game is one module, so none of it runs
  errors.expect(/./);
  await page.route('**/js/story/stew.js', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('#crash')).toBeVisible();
  await expect(page.locator('#crash-text')).toContainText('didn’t load');
  await expect(page.locator('#crash-reload')).toBeFocused();
});

test('a game script that throws as it loads stops on the crash screen', async ({ page, errors }) => {
  errors.expect(/./);
  // the real file, with a throw before the rest of it runs (its imports and exports still link)
  await page.route('**/js/story/stew.js', async (route) => {
    const real = await (await route.fetch()).text();
    await route.fulfill({ contentType: 'text/javascript', body: `throw new Error("boom while loading");\n${real}` });
  });
  await page.goto('/');
  await expect(page.locator('#crash')).toBeVisible();
  await expect(page.locator('#crash-detail')).toContainText('boom while loading');
});

test('a stylesheet or picture from another site failing to load is no crash', async ({ page, errors }) => {
  errors.expect(/Failed to load resource|ERR_FAILED/);
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.goto('/');
  await page.waitForFunction(() => gameRunning);
  await expect(page.locator('#crash')).toBeHidden();
});
