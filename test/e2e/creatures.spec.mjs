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
  await page.waitForFunction(() => started && !fade);
  expect(
    await game.run(() => ({
      done: flockDone,
      penMended: hittables.filter((o) => o.pen).every((o) => !o.broken && !o.col.off),
      allIn: !sheepLoose(),
    })),
  ).toEqual({ done: true, penMended: true, allIn: true });
});
