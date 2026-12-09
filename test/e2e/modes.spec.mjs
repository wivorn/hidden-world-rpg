import { test, expect } from './game.mjs';

test('sit on a stool at home and get up again', async ({ game, page }) => {
  await game.at('leftHome');
  await game.run(() => {
    dev.tp('room:home');
    const stool = objects.find((o) => o.key === 'stool' && inRoom(ROOMS.home, o));
    Object.assign(player, standSpotNear(player, stool.x, stool.y + 7));
  });
  await expect.poll(() => game.run(() => promptText)).toContain('Sit on the stool');
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => !!player.seat && !state.hop)).toBe(true);
  await expect.poll(() => game.run(() => promptText)).toContain('Get up');
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => !player.seat && !state.hop)).toBe(true);
});

test('ride the grown dragon: get on, take off, fly, and land', async ({ game, page }) => {
  await game.at('grownDragon');
  // it settles on a perch beside the player once it's grown
  await expect.poll(() => game.run(() => dragons.at(-1).perched), { timeout: 15_000 }).toBe(true);
  await game.run(() => {
    const d = dragons.at(-1);
    Object.assign(player, standSpotNear(player, d.x, d.y + 16));
  });
  await expect.poll(() => game.run(() => promptText)).toContain(`Ride`);
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => state.flight?.mode), { timeout: 10_000 }).toBe('fly');

  const from = await game.run(() => ({ x: state.flight.x, y: state.flight.y }));
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(1200);
  await page.keyboard.up('ArrowLeft');
  expect(await game.run(({ x }) => state.flight.x < x - 20, from)).toBe(true);

  // back over open ground, and down
  await game.run(({ x, y }) => Object.assign(state.flight, { x, y }), from);
  await expect.poll(() => game.run(() => promptText)).toContain('SPACE  Land');
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => !state.flight && !state.hop), { timeout: 10_000 }).toBe(true);
});
