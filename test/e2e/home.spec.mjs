import { test, expect } from './game.mjs';

test('Mom keeps them home until they take the breakfast stew', async ({ game, page }) => {
  await game.newGame();
  // Mom's good morning comes first, so it doesn't talk over what she says next
  await expect.poll(() => game.run(() => mom.bubble?.textContent || '')).toContain('Good morning');
  const home = () => game.run(() => state.indoors === ROOMS.home);
  const leave = () =>
    game.run(() => {
      state.momNagT = 0;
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

test('what is in the chest is still there after saving and continuing', async ({ game, page }) => {
  await game.at('leftHome');
  await game.run(() => {
    chestStore.wood = 5;
    hermitStore.rope = 2;
    syncChest(CHESTS[0]);
    saveGame();
  });
  await page.goto('/');
  await page.click('#continue');
  await page.waitForFunction(() => started && !state.fade);
  expect(
    await game.run(() => ({ wood: chestStore.wood, rope: hermitStore.rope, slot: CHESTS[0].slots.includes('wood') })),
  ).toEqual({ wood: 5, rope: 2, slot: true });
});

test('a night in bed at home brings stew to the table in the morning', async ({ game, page }) => {
  await game.at('leftHome');
  await game.run(() => {
    dev.time(22);
    dev.tp('room:home');
    const bed = objects.find((o) => o.key === 'bed' && inRoom(ROOMS.home, o));
    Object.assign(player, standSpotNear(player, bed.x, bed.y + 8));
  });
  expect(await game.run(() => ({ day: state.dayCount, stew: stew.onTable }))).toEqual({ day: 1, stew: 0 });
  await expect.poll(() => game.run(() => promptText)).toContain('Sleep until morning');
  await page.keyboard.press('Space');
  await game.playUntil(() => state.dayCount === 2 && !state.fade);
  expect(await game.run(() => ({ day: state.dayCount, stew: stew.onTable }))).toEqual({ day: 2, stew: 1 });
});
