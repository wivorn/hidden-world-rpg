import { test, expect } from './game.mjs';

test('board the longship at the harbour, sail it, and go ashore again', async ({ game, page }) => {
  await game.at('leftHome');
  // on the dock beside the ship, where SPACE boards it
  await game.run(() => {
    for (let i = 0; i < 40 && nearMount() !== 'ship'; i++) {
      Object.assign(
        player,
        standSpotNear(player, shipObj.x + (i % 7) * 8 - 24, shipObj.y + 30 - Math.floor(i / 7) * 8),
      );
    }
  });
  await expect.poll(() => game.run(() => promptText)).toContain('Board the ship');
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => !!state.sail)).toBe(true);

  const at = await game.run(() => ({ x: shipObj.x, y: shipObj.y }));
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(1500);
  await page.keyboard.up('ArrowDown');
  const moved = await game.run(({ x, y }) => Math.hypot(shipObj.x - x, shipObj.y - y), at);
  expect(moved).toBeGreaterThan(10);

  // back to the dock it left, and ashore
  await game.run(({ x, y }) => Object.assign(shipObj, { x, y }) && Object.assign(state.sail, { vx: 0, vy: 0 }), at);
  await expect.poll(() => game.run(() => promptText)).toMatch(/SPACE {2}(Go ashore|Step ashore|Land)/);
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => !state.sail && !state.hop)).toBe(true);
});
