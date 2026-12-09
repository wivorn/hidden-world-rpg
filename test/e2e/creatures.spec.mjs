import { test, expect } from './game.mjs';

test('with every sheep back in the pen the shepherd thanks them with wool, and it stays done', async ({
  game,
  page,
}) => {
  await game.at('leftHome');
  expect(await game.run(() => ({ loose: sheepLoose(), done: flockDone }))).toEqual({ loose: true, done: false });
  // every sheep back in the pen, as herding would leave them
  await game.run(() =>
    sheep.forEach((s, i) =>
      Object.assign(s, { x: PEN.x0 + 24 + (i % 3) * 36, y: PEN.y0 + 22 + Math.floor(i / 3) * 26, state: 'idle' }),
    ),
  );
  await expect.poll(() => game.run(() => ({ done: flockDone, wool: bag.wool || 0 }))).toEqual({ done: true, wool: 3 });

  await game.run(() => saveGame());
  await page.goto('/');
  await page.click('#continue');
  await page.waitForFunction(() => started && !state.fade);
  expect(
    await game.run(() => ({
      done: flockDone,
      penMended: state.hittables.filter((o) => o.pen).every((o) => !o.broken && !o.col.off),
      allIn: !sheepLoose(),
    })),
  ).toEqual({ done: true, penMended: true, allIn: true });
});

test('the lost dog can be found, carried home to the girl, and stays home', async ({ game, page }) => {
  await game.at('leftHome');
  await game.run(() => Object.assign(player, standSpotNear(player, dog.x, dog.y + 10)));
  await expect.poll(() => game.run(() => promptText)).toContain('Pick up the dog');
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => dog.state)).toBe('carried');

  await game.run(() => Object.assign(player, standSpotNear(player, dogOwner.x, dogOwner.y + 14)));
  await expect.poll(() => game.run(() => promptText)).toContain('Give Fred back');
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => dog.state)).toBe('home');

  await game.run(() => saveGame());
  await page.goto('/');
  await page.click('#continue');
  await page.waitForFunction(() => started && !state.fade);
  expect(await game.run(() => dog.state)).toBe('home');
});
