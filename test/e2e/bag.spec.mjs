import { test, expect } from './game.mjs';

// The backpack's slots, and carrying a thing out of them (js/player/bag.js).

const withThings = async (game) => {
  await game.at('leftHome');
  await game.run(() => {
    for (const each of ['backpack', 'axe']) bag[each] = 1;
    bag.apple = 2;
    bag.wood = 2;
    renderInventory();
  });
};
const inHands = (game) => game.run(() => carriedOut());

test('opening the backpack takes nothing out; picking a thing takes it out and closes it', async ({ game, page }) => {
  await withThings(game);
  await page.keyboard.press('b');
  expect([await game.run(() => trayOpen), await inHands(game)]).toEqual([true, null]);
  await game.press(page.locator('#pack-slots button[data-item="wood"]'));
  expect([await game.run(() => trayOpen), await inHands(game)]).toEqual([false, 'wood']);
  // and opening and closing it again leaves them holding it
  for (const open of [true, false]) {
    await page.keyboard.press('b');
    expect([await game.run(() => trayOpen), await inHands(game)]).toEqual([open, 'wood']);
  }
});

test('what is carried goes back for a tool, for Tab, or picked again in the backpack', async ({ game, page }) => {
  await withThings(game);
  const slot = page.locator('#pack-slots button[data-item="apple"]');
  await page.keyboard.press('b');
  await game.press(slot);
  await page.keyboard.press('b');
  await game.press(slot);
  expect(await inHands(game)).toBe(null);
  for (const key of ['1', 'Tab']) {
    await game.press(slot);
    expect([key, await inHands(game)]).toEqual([key, 'apple']);
    await page.keyboard.press(key);
    expect([key, await inHands(game)]).toEqual([key, null]);
    await page.keyboard.press('b');
  }
});
