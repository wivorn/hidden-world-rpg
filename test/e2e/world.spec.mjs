import { test, expect } from './game.mjs';

// In co-op the host and each guest build their own copy of the world and name changed objects by id
// (js/world/objects.js), so the ids have to come out the same whatever the seed, and after saving and continuing.
const ids = (game) =>
  game.run(() => {
    const list = objects.map((o) => o.id);
    const linked = objects.every((o) => objectById.get(o.id) === o) && objectById.size === objects.length;
    return {
      list: list.slice().sort(),
      linked,
      unique: new Set(list).size === list.length,
      missing: !list.every(Boolean),
    };
  });

test('every object has an id, the same in every copy of the world', async ({ game, page }) => {
  await page.goto('/?seed=1');
  await page.waitForFunction(() => gameRunning);
  const first = await ids(game);
  expect(first).toMatchObject({ linked: true, unique: true, missing: false });
  expect(first.list.length).toBeGreaterThan(2000);
  await page.goto('/?seed=999');
  await page.waitForFunction(() => gameRunning);
  expect((await ids(game)).list).toEqual(first.list);
});

test('objects keep their ids through saving and continuing, a grown dragon too', async ({ game, page }) => {
  await game.at('grownDragon');
  // it flies off to a perch once grown; its object keeps the id it was made with
  expect(await game.playUntil(() => dragons.at(-1).perched, 60)).toBe(true);
  const before = await ids(game);
  expect(before).toMatchObject({ linked: true, unique: true });
  expect(before.list).toContain('dragon#0');
  await game.run(() => saveGame());
  await page.goto('/');
  await page.click('#continue');
  await page.waitForFunction(() => started && !state.fade);
  expect((await ids(game)).list).toEqual(before.list);
});

// The ground is kept in layers (js/world/layers.js); every tile's kind is what its layers add up to.
test('the ground in layers adds up to every tile, and ice lies on top of the water', async ({ game, page }) => {
  await page.goto('/?seed=1');
  await page.waitForFunction(() => gameRunning);
  const layerCheck = await game.run(() => {
    let wrong = 0;
    for (let i = 0; i < map.length; i++) if (kindFromLayers(i) !== map[i]) wrong++;
    const lake = map.findIndex((t, i) => t === T.WATER && inland[i]);
    setTileAt(lake, T.ICE);
    const frozen = { kind: map[lake], water: tileWater[lake] };
    setTileAt(lake, T.HOLE);
    setTileAt(lake, T.WATER);
    const grassy = map.indexOf(T.GRASS);
    return { wrong, frozen, thawed: map[lake], grassGround: tileGround[grassy] };
  });
  expect(layerCheck.wrong).toBe(0);
  expect(layerCheck.frozen).toEqual({ kind: 20, water: 1 });
  expect(layerCheck.thawed).toBe(0);
  expect(layerCheck.grassGround).toBe(1);
});
