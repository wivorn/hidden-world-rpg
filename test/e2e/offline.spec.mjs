import { test, expect } from './game.mjs';

// The built game's service worker (scripts/sw.js) keeps the build, so after one visit it loads with no network.
test('the built game loads offline once it has loaded online', async ({ game, page, context, errors }, testInfo) => {
  test.skip(testInfo.project.name !== 'built-chrome', 'only the build has the service worker');
  // offline, the error-report script and the font from other sites can't load, which the game takes in its stride
  errors.expect(/ERR_INTERNET_DISCONNECTED|Failed to load resource/);
  await game.open();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => gameRunning);
  await game.newGame();
  expect(await game.run(() => state.indoors === ROOMS.home)).toBe(true);
});
