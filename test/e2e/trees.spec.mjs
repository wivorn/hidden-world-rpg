import { test, expect } from './game.mjs';

// Trees once stopped falling when another script's `fell` replaced craft.js's; this chops one right down.
test('chopping a pine with the axe fells it and drops wood', async ({ game, page }) => {
  await game.at('leftHome');
  await game.run(() => {
    dev.give('axe');
    const tree = state.hittables.find(
      (o) => o.key === 'pine' && o.y < MAP_H * TILE && Math.hypot(o.x - PLAZA.x * TILE, o.y - PLAZA.y * TILE) < 900,
    );
    window.testTree = tree;
    Object.assign(player, standSpotNear(player, tree.x, tree.y + 6));
    updateCamera(0, true);
    selectHand(hotbar.indexOf('axe'));
  });

  for (let i = 0; i < 6 && (await game.run(() => kindOf(testTree))) === 'tree'; i++) {
    await page.keyboard.press('f');
    await page.waitForTimeout(600);
  }
  expect(await game.run(() => testTree.key)).not.toBe('pine');
  await expect
    .poll(() => game.run(() => drops.filter((d) => d.item === 'wood').length), { timeout: 5000 })
    .toBeGreaterThan(0);
});
