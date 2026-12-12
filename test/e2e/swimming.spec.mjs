import { test, expect } from './game.mjs';

// Getting into the water on foot: the edge stops anyone walking, and it takes a jump (SPACE) to go in, but for a warm
// pool, which walking into lowers them into (wadeIn in js/world/chunks.js).

// Stands the player on the beach facing the sea, holds the key toward it, then presses SPACE.
test('walking stops at the edge of the water, and SPACE jumps in', async ({ game, page }) => {
  await game.at('leftHome');
  const walked = await game.run(() => {
    loop.update = () => {};
    for (let y = 4; y < MAP_H - 4; y++)
      for (let x = 4; x < MAP_W - 4; x++) {
        if (tileAt(x, y) !== T.SAND || tileAt(x - 1, y) !== T.SAND) continue;
        if (![1, 2, 3].every((k) => tileAt(x + k, y) === T.WATER && !isReef(x + k, y))) continue;
        const [px, py] = [(x + 0.5) * TILE, (y + 0.7) * TILE];
        if (blocked(px - 5, py - 4, px + 5, py, player)) continue;
        Object.assign(player, { x: px, y: py, dir: 'right', swimming: false });
        keys.add('ArrowRight');
        for (let t = 0; t < 2; t += MAX_STEP) update(MAX_STEP);
        keys.delete('ArrowRight');
        return player.swimming;
      }
    return null;
  });
  expect(walked).toBe(false);
  await page.keyboard.press('Space');
  await game.play(1);
  expect(await game.run(() => player.swimming)).toBe(true);
});

test('walking into a hot spring lowers the player into it', async ({ game }) => {
  await game.at('leftHome');
  const swam = await game.run(() => {
    loop.update = () => {};
    for (let i = MAP_W; i < MAP_W * (MAP_H - 1); i++) {
      if (map[i] !== T.SPRING || isWet(map[i - 1])) continue;
      const [x, y] = [((i % MAP_W) - 0.5) * TILE, (Math.floor(i / MAP_W) + 0.7) * TILE];
      if (blocked(x - 5, y - 4, x + 5, y, player)) continue;
      Object.assign(player, { x, y, dir: 'right', swimming: false });
      keys.add('ArrowRight');
      for (let t = 0; t < 1.5 && !player.swimming; t += MAX_STEP) update(MAX_STEP);
      keys.delete('ArrowRight');
      return player.swimming;
    }
    return null;
  });
  expect(swam).toBe(true);
});
