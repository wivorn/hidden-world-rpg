import { test, expect } from './game.mjs';

// The weather on the ground (js/world/groundweather.js): rain wetting it, snow dusting it.

test('rain wets the ground round the player: mud on dirt, but no puddles', async ({ game }) => {
  await game.at('leftHome');
  const wet = await game.run(() => {
    loop.update = () => {};
    // in the middle of the biggest patch of dirt, so plenty of the rain lands on it
    let i = -1;
    let most = 0;
    for (let j = 0; j < MAP_W * MAP_H; j++) {
      if (map[j] !== T.DIRT) continue;
      let n = 0;
      for (let dy = -6; dy <= 6; dy++) for (let dx = -10; dx <= 10; dx++) if (map[j + dy * MAP_W + dx] === T.DIRT) n++;
      if (n > most) [i, most] = [j, n];
    }
    Object.assign(player, { x: ((i % MAP_W) + 0.5) * TILE, y: (Math.floor(i / MAP_W) + 0.5) * TILE });
    updateCamera(0, true);
    Object.assign(weather, { kind: 'rain', want: 'rain', level: 1, left: 9999 });
    for (let t = 0; t < 60; t += MAX_STEP) update(MAX_STEP);
    let mud = 0;
    for (const [i, c] of groundChanges) if (c.kind === T.MUD && map[i] === T.MUD) mud++;
    return { puddles: puddles.size, mud };
  });
  expect(wet.puddles).toBe(0);
  expect(wet.mud).toBeGreaterThan(0);
});

test('walking in the rain leaves wet footprints on the grass all the way, and none in the dry', async ({ game }) => {
  await game.at('leftHome');
  const steps = await game.run(() => {
    loop.update = () => {};
    state.indoors = null;
    // a long run of grass to walk along
    const i = Array.from(map).findIndex(
      (t, j) => j < MAP_W * (MAP_H - 1) && Array.from({ length: 14 }, (_, k) => map[j + k]).every((g) => g === T.GRASS),
    );
    const walk = (rain) => {
      Object.assign(weather, { kind: rain ? 'rain' : 'clear', want: rain ? 'rain' : 'clear', level: 1, left: 9999 });
      Object.assign(player, { x: ((i % MAP_W) + 1) * TILE, y: (Math.floor(i / MAP_W) + 0.6) * TILE, dir: 'right' });
      updateCamera(0, true);
      const before = footprintCount();
      keys.add('ArrowRight');
      for (let t = 0; t < 2; t += MAX_STEP) update(MAX_STEP);
      keys.delete('ArrowRight');
      return footprintCount() - before;
    };
    return { dry: walk(false), rain: walk(true) };
  });
  expect(steps.dry).toBe(0);
  // more than the few a puddle leaves (js/world/footprints.js)
  expect(steps.rain).toBeGreaterThan(8);
});

test('snow falling in winter dusts the ground white for a while, and clear skies leave it be', async ({ game }) => {
  await game.at('leftHome');
  const dusted = await game.run(() => {
    loop.update = () => {};
    const count = () => [...groundChanges.values()].filter((c) => c.dusting).length;
    for (let t = 0; t < 20; t += MAX_STEP) update(MAX_STEP);
    const clear = count();
    // a day in winter, and snow coming down
    for (let d = state.dayCount; d < state.dayCount + 400; d++)
      if (dateOf(d).season.snow) {
        state.dayCount = d;
        break;
      }
    Object.assign(weather, { kind: 'rain', want: 'rain', level: 1, left: 9999 });
    for (let t = 0; t < 30; t += MAX_STEP) update(MAX_STEP);
    return { clear, snowing: snowy, winter: count() };
  });
  expect(dusted).toMatchObject({ clear: 0, snowing: true });
  expect(dusted.winter).toBeGreaterThan(0);
});
