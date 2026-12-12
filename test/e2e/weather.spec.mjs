import { test, expect } from './game.mjs';

// The weather on the ground (js/world/groundweather.js): rain wetting it, snow dusting it.

test('rain wets the ground round the player: puddles on grass, mud on dirt', async ({ game }) => {
  await game.at('leftHome');
  const wet = await game.run(() => {
    loop.update = () => {};
    // somewhere with dirt about
    const i = Array.from(map).findIndex(
      (t, j) => t === T.DIRT && j < MAP_W * MAP_H && map[j + 1] === T.DIRT && map[j + MAP_W] === T.DIRT,
    );
    Object.assign(player, { x: ((i % MAP_W) + 0.5) * TILE, y: (Math.floor(i / MAP_W) + 0.5) * TILE });
    updateCamera(0, true);
    Object.assign(weather, { kind: 'rain', want: 'rain', level: 1, left: 9999 });
    for (let t = 0; t < 60; t += MAX_STEP) update(MAX_STEP);
    let mud = 0;
    for (const [i, c] of groundChanges) if (c.kind === T.MUD && map[i] === T.MUD) mud++;
    return { puddles: puddles.size, mud };
  });
  expect(wet.puddles).toBeGreaterThan(0);
  expect(wet.puddles).toBeLessThan(40);
  expect(wet.mud).toBeGreaterThan(0);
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
