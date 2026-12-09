import { test, expect } from './game.mjs';

test('Mom keeps them home until they take the breakfast stew', async ({ game, page }) => {
  await game.newGame();
  // Mom's good morning comes first, so it doesn't talk over what she says next
  await expect.poll(() => game.run(() => mom.bubble?.textContent || '')).toContain('Good morning');
  const home = () => game.run(() => indoors === ROOMS.home);
  const leave = () =>
    game.run(() => {
      momNagT = 0;
      leaveRoom();
    });

  await game.run(() => {
    pickUpBackpack();
    pickUpBelt();
  });
  await leave();
  await page.waitForTimeout(900);
  expect(await home()).toBe(true);
  await expect.poll(() => game.run(() => mom.bubble?.textContent || '')).toContain('Your stew!');

  // up to the table, and SPACE
  await game.run(() => Object.assign(player, { x: stewBowlAt().x, y: stewTable.y + 10 }));
  await expect.poll(() => game.run(() => promptText)).toMatch(/stew/i);
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => bag.stew || 0)).toBe(1);

  await leave();
  await expect.poll(home).toBe(false);
});

test('the chest takes a whole stack from the backpack and gives it back', async ({ game, page }) => {
  await game.newGame();
  await game.run(() => {
    pickUpBackpack();
    give('wood', 5);
    const o = chestObjOf(CHESTS[0]);
    Object.assign(player, standSpotNear(player, o.x, o.y + 8));
  });
  await expect.poll(() => game.run(() => promptText)).toContain('Open the chest');
  await page.keyboard.press('Space');
  await expect(page.locator('#chest')).toBeVisible();

  await game.press(page.locator('#chest-bag button[data-item="wood"]'));
  await expect(page.locator('#chest-store button[data-item="wood"]')).toContainText('5');
  expect(await game.run(() => ({ bag: bag.wood || 0, chest: chestStore.wood }))).toEqual({ bag: 0, chest: 5 });

  await game.press(page.locator('#chest-store button[data-item="wood"]'));
  await expect(page.locator('#chest-bag button[data-item="wood"]')).toContainText('5');
  expect(await game.run(() => ({ bag: bag.wood, chest: chestStore.wood || 0 }))).toEqual({ bag: 5, chest: 0 });
});
