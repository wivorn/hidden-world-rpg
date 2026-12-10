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

// Every tile has a height (js/world/layers.js), and wherever the ground drops away to the south it breaks off in a
// rock face or a waterfall (castFaces in js/world/terrain.js), unless it's steps, a slope or the mountain's own faces.
test('the ground has heights, and every drop to the south shows a face, steps or a slope', async ({ game, page }) => {
  await page.goto('/?seed=1');
  await page.waitForFunction(() => gameRunning);
  const dropCheck = await game.run(() => {
    const unshown = [];
    for (let y = 0; y < MAP_H - 1; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const i = y * MAP_W + x;
        const below = i + MAP_W;
        if (tier[i] || tier[below] || tileHeight[i] <= tileHeight[below] || tileSlope[i]) continue;
        if (!isLand(map[below]) || map[below] === T.STAIRS) continue;
        if ([T.SAND, T.MUD, T.WOOD, T.LAVA].includes(map[i])) continue;
        unshown.push([x, y]);
      }
    }
    return {
      unshown: unshown.slice(0, 5),
      sea: heightAt(0, 0),
      hall: heightAt(OX + 78, OY + 40),
      village: heightAt(OX + 78, OY + 60),
    };
  });
  expect(dropCheck).toEqual({ unshown: [], sea: 0, hall: 2, village: 1 });
});

// Hawk Rock's plateau stands two levels over the lowland: a ladder only reaches it from the scree slope piled against
// its bluff, one level below; anywhere else it takes the hook.
test('Hawk Rock: a ladder reaches the plateau from the scree, and only a hook from the lowland', async ({ game }) => {
  await game.at('leftHome');
  const hawkReach = await game.run(() => {
    const hawk = isle('hawk');
    const climbFrom = (x) => {
      let y = hawk.y + HAWK.strip + 1;
      while (!isLand(tileAt(x, y))) y++;
      Object.assign(player, { x: (x + 0.5) * TILE, y: y * TILE + 4, dir: 'up' });
      return cliffAhead()?.k;
    };
    const screeX = hawk.x + HAWK.low[0] + 2;
    return {
      scree: climbFrom(screeX),
      lowland: climbFrom(hawk.x + 12),
      screeLevel: heightAt(screeX, hawk.y + HAWK.scree),
      plateauLevel: heightAt(hawk.x, hawk.y + HAWK.strip),
    };
  });
  expect(hawkReach).toEqual({ scree: 2, lowland: 4, screeLevel: 2, plateauLevel: 3 });
});

// Where the coast runs at a slant, the tile on the step is split along its diagonal with land in one half. The foam
// lapping at the shore follows the slant there, and none of it is drawn on the land.
test('shore foam stays off the land half of a slanted coast tile', async ({ game }) => {
  await game.at('leftHome');
  const foam = await game.run(() => {
    const open = (t) => t === T.WATER || t === T.WOOD;
    let tile = null;
    for (let i = 0; i < map.length && !tile; i++) {
      const [x, y] = [i % MAP_W, Math.floor(i / MAP_W)];
      const cut = map[i] === T.WATER && seaDist[i] === 1 && !murk[i] && splitAt(x, y);
      if (cut && !open(cut.t)) tile = { x, y, cut };
    }
    const { x, y, cut } = tile;
    const counts = { land: 0, water: 0 };
    // a whole cycle of the foam lapping in and out
    for (let n = 0; n < 40; n++) {
      state.time = n * 0.125;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, 80, 80);
      drawShoreFoam(x * TILE - 32, y * TILE - 32);
      const px = ctx.getImageData(32, 32, TILE, TILE).data;
      ctx.restore();
      for (let j = 0; j < TILE; j++)
        for (let i = 0; i < TILE; i++) {
          if (!px[(j * TILE + i) * 4 + 3]) continue;
          const reach = (cut.sx < 0 ? i : 15 - i) + (cut.sy < 0 ? j : 15 - j);
          counts[reach < 15 ? 'land' : 'water']++;
        }
    }
    return counts;
  });
  expect(foam.land).toBe(0);
  expect(foam.water).toBeGreaterThan(0);
});
