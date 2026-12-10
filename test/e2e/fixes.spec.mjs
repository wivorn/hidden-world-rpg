import { test, expect } from './game.mjs';

test('asking the smith for 0 lightning rods never produces NaN or free crafting', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    const smith = npcs.find((n) => n.look.id === 'smith');
    bag.iron = 0;
    bag.lightningRod = 0;
    askCraft(smith, 'make me 0 lightning rods');
    return {
      crafting: !!smith.craft,
      iron: bag.iron,
      rods: bag.lightningRod,
    };
  });
  expect(result).toEqual({ crafting: false, iron: 0, rods: 0 });
});

test('pickUp on an already-removed drop does not delete another drop or duplicate items', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    drops.length = 0;
    bag.wood = 0;
    bag.stone = 0;
    spawnDrop('wood', player.x, player.y, 0, 0, 0);
    spawnDrop('stone', player.x + 8, player.y, 0, 0, 0);
    const woodDrop = drops[0];
    pickUp(woodDrop, true, true);
    // calling pickUp again on the already-picked drop must be a no-op
    pickUp(woodDrop, true, true);
    return {
      wood: bag.wood,
      stone: bag.stone,
      leftItems: drops.map((d) => d.item),
    };
  });
  expect(result).toEqual({ wood: 1, stone: 0, leftItems: ['stone'] });
});

test('the 10th tool uses key 0 and works from touch action buttons', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    for (const id of TOOLS) bag[id] = 1;
    renderInventory();
    const lastTool = hotbar[9];
    const key = slotKey(lastTool);
    selectHand(0);
    pressKey('Digit0', false);
    return { count: hotbar.length, lastTool, key, hand: state.hand };
  });
  expect(result.count).toBeGreaterThanOrEqual(10);
  expect(result.key).toBe('0');
  expect(result.hand).toBe(result.lastTool);
});

test('tanner tent is marked owned once the player already has one', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    bag.tent = 0;
    const before = SHOPS.tanner
      .wares()
      .find((w) => w.id === 'tent')
      .owned();
    bag.tent = 1;
    const after = SHOPS.tanner
      .wares()
      .find((w) => w.id === 'tent')
      .owned();
    return { before, after };
  });
  expect(result).toEqual({ before: false, after: true });
});

test('campfires and tents cannot be placed on temporary dragon-frozen sea ice', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    // find an open water patch far from shores/ships and freeze a 9x9 area of sea ice
    let wx = -1;
    let wy = -1;
    for (let y = 15; y < MAP_H - 15 && wx < 0; y += 2) {
      for (let x = 15; x < MAP_W - 15; x += 2) {
        if (tileAt(x, y) === T.WATER && seaDist[y * MAP_W + x] >= 8) {
          wx = x;
          wy = y;
          break;
        }
      }
    }
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const tx = wx + dx;
        const ty = wy + dy;
        const idx = ty * MAP_W + tx;
        iced.set(idx, { tx, ty, was: map[idx], t: 0, max: 25 });
        map[idx] = T.ICE;
      }
    }
    state.indoors = null;
    player.swimming = false;
    player.dir = 'down';
    player.x = (wx + 0.5) * TILE;
    player.y = (wy - 1) * TILE;
    bag.campfire = 1;
    bag.tent = 1;
    const before = objects.length;
    placeThing('campfire');
    placeThing('tent');
    const afterSeaIce = objects.length - before;
    // clearing temporary iced entries leaves permanent ice where both can be placed
    iced.clear();
    placeThing('campfire');
    const afterCampfire = objects.length - before;
    player.dir = 'up';
    placeThing('tent');
    const afterTent = objects.length - before;
    return { afterSeaIce, afterCampfire, afterTent };
  });
  expect(result).toEqual({ afterSeaIce: 0, afterCampfire: 1, afterTent: 2 });
});

test('a chopped burning tree stops burning immediately', async ({ game }) => {
  await game.at('leftHome');
  const stillBurning = await game.run(() => {
    const tree = state.hittables.find((o) => o.tree && !o.hidden && !o.broken);
    ignite(tree, 0, true);
    tree.fall = { dir: 1, a: 0, v: 0 };
    updateBuild(0.05);
    return burning.includes(tree) || tree.burnT !== undefined;
  });
  expect(stillBurning).toBe(false);
});

test('ocean fishing zone is checked at bobber coordinates even while the player is inside a cave', async ({ game }) => {
  await game.at('leftHome');
  const fishes = await game.run(() => {
    state.indoors = ROOMS.cave;
    // pick an open deep-sea spot above MAP_H
    let sx = 0;
    let sy = 0;
    for (let y = 10; y < MAP_H - 10 && !sx; y += 2) {
      for (let x = 10; x < MAP_W - 10; x += 2) {
        if (tileAt(x, y) === T.WATER && seaDist[y * MAP_W + x] >= 8) {
          sx = (x + 0.5) * TILE;
          sy = (y + 0.5) * TILE;
          break;
        }
      }
    }
    const caught = [];
    for (let i = 0; i < 12; i++) caught.push(pickFish({ x: sx, y: sy, lure: null }));
    return caught;
  });
  expect(fishes.includes('cavefish')).toBe(false);
  expect(fishes.includes('crystalFish')).toBe(false);
});

test('a full cast across a pond lands in the water short of the far bank', async ({ game }) => {
  await game.at('leftHome');
  const cast = await game.run(() => {
    // a narrow pond: a row with land, then 3-5 tiles of water, then land again
    let pond = null;
    for (let y = 10; y < MAP_H - 10 && !pond; y++) {
      for (let x = 10; x < MAP_W - 10 && !pond; x++) {
        if (isWet(tileAt(x, y)) || !isWet(tileAt(x + 1, y))) continue;
        let w = 1;
        while (w < 6 && isFishable(tileAt(x + 1 + w, y))) w++;
        if (w >= 3 && w <= 5 && !isWet(tileAt(x + 1 + w, y))) pond = { x, y, w };
      }
    }
    if (!pond) return null;
    player.x = (pond.x + 0.5) * TILE;
    player.y = (pond.y + 0.5) * TILE + 3;
    player.dir = 'right';
    const spot = castSpot(1);
    return spot && { bobberX: spot[0], farBankX: (pond.x + 1 + pond.w) * TILE, nearBankX: (pond.x + 1) * TILE };
  });
  expect(cast).not.toBeNull();
  expect(cast.bobberX).toBeGreaterThan(cast.nearBankX);
  expect(cast.bobberX).toBeLessThanOrEqual(cast.farBankX - 8);
});
