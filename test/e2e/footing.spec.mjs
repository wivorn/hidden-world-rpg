import { test, expect } from './game.mjs';

// What the ground's like underfoot (footing in js/world/conditions.js): how much it slows whoever's on it, whether
// it's slippery, and what a step on it sounds like.

test('mud and snow slow the player down, and each sounds its own underfoot', async ({ game }) => {
  await game.at('leftHome');
  const walked = await game.run(() => {
    loop.update = () => {};
    animals.length = 0;
    const out = {};
    for (const kind of ['GRASS', 'MUD', 'SNOW', 'ICE']) {
      const i = Array.from(map).findIndex((t, j) => {
        if (t !== T[kind] || j >= MAP_W * MAP_H) return false;
        for (let k = -1; k <= 6; k++) if (map[j + k] !== t || map[j + k + MAP_W] !== t) return false;
        return true;
      });
      Object.assign(player, { x: ((i % MAP_W) + 0.5) * TILE, y: (Math.floor(i / MAP_W) + 0.9) * TILE, dir: 'right' });
      const from = player.x;
      keys.add('ArrowRight');
      for (let t = 0; t < 0.5; t += MAX_STEP) update(MAX_STEP);
      keys.delete('ArrowRight');
      out[kind] = { far: Math.round(player.x - from), ...footing(player.x, player.y) };
    }
    return out;
  });
  expect(walked.MUD.far).toBeLessThan(walked.GRASS.far * 0.7);
  expect(walked.SNOW.far).toBeLessThan(walked.GRASS.far);
  expect(walked.SNOW.far).toBeGreaterThan(walked.MUD.far);
  expect([walked.GRASS.step, walked.MUD.step, walked.SNOW.step, walked.ICE.step]).toEqual([
    'grass',
    'mud',
    'snow',
    'ice',
  ]);
  expect([walked.GRASS.slippery, walked.ICE.slippery]).toEqual([false, true]);
});

test('frost makes any ground slippery, and a puddle splashes', async ({ game }) => {
  await game.at('leftHome');
  const feel = await game.run(() => {
    const { x, y } = player;
    const before = footing(x, y);
    affectGround(['cold'], x, y, 2);
    const frozen = footing(x, y);
    hurryBack(Math.floor((y - 1) / TILE) * MAP_W + Math.floor(x / TILE));
    for (let t = 0; t < 0.2; t += MAX_STEP) update(MAX_STEP);
    addPuddle(Math.floor((y - 1) / TILE) * MAP_W + Math.floor(x / TILE), 30);
    return [before.slippery, frozen.slippery, footing(x, y).step];
  });
  expect(feel).toEqual([false, true, 'puddle']);
});
