import { test, expect } from './game.mjs';

// What things are like (js/world/things.js), and what effects do to things and to items lying on the ground
// (js/world/reactions.js).

// The first thing of `kind`, put on window.testThing.
const findThing = (game, kind) =>
  game.run((k) => {
    window.testThing = state.hittables.find((o) => kindOf(o) === k && !o.snowy);
    return !!window.testThing;
  }, kind);
const testThingLit = (game) => game.run(() => testThing.burnT !== undefined);

test('dead trees, reeds and scarecrows burn, and grow back', async ({ game }) => {
  await game.at('leftHome');
  for (const kind of ['deadwood', 'reeds', 'scarecrow']) {
    expect([kind, await findThing(game, kind)]).toEqual([kind, true]);
    await game.run(() => ignite(testThing));
    expect([kind, await testThingLit(game)]).toEqual([kind, true]);
    await game.play(4);
    expect([kind, await game.run(() => testThing.hidden)]).toEqual([kind, true]);
    await game.run(() => (testThing.regrowT = 0.1));
    await game.play(0.5);
    expect([kind, await game.run(() => testThing.hidden)]).toEqual([kind, false]);
  }
});

test('a torch sets any small plant alight, but not a tree', async ({ game }) => {
  await game.at('leftHome');
  // no snake to bite them in the jungle
  await game.run(() => {
    animals.length = 0;
  });
  for (const key of ['bushPink', 'fern', 'bramble', 'reeds', 'cactus', 'pine']) {
    await game.run((k) => {
      bag.torch = 1;
      Object.assign(flame, { out: true, left: TORCH_BURN });
      window.testThing = state.hittables.find((o) => o.key === k && kindOf(o));
      Object.assign(player, { x: testThing.x, y: testThing.y + 5 });
      const held = torchTarget();
      if (held) holdTorchTo(held);
    }, key);
    await game.play(0.6);
    expect([key, await testThingLit(game)]).toEqual([key, key !== 'pine']);
    await game.run(() => [...burning].forEach((o) => douse(o)));
  }
});

test('SHIFT+F points the torch ahead, with nothing there to burn too, and does not put it out', async ({
  game,
  page,
}) => {
  await game.at('leftHome');
  await game.run(() => {
    for (const each of ['backpack', 'torch']) bag[each] = 1;
    hotbar.splice(0, hotbar.length, 'torch');
    selectHand(0);
    Object.assign(flame, { out: true, left: TORCH_BURN });
    // on a path, with nothing about that burns
    const i = Array.from(map).findIndex(
      (t, k) => t === T.PATH && map[k - MAP_W] === T.PATH && map[k + MAP_W] === T.PATH,
    );
    Object.assign(player, { x: ((i % MAP_W) + 0.5) * TILE, y: (Math.floor(i / MAP_W) + 0.6) * TILE, dir: 'down' });
  });
  await game.play(0.1);
  await page.keyboard.press('Shift+F');
  expect(await game.run(() => [!!player.thrust, flame.out])).toEqual([true, true]);
  await game.play(0.6);
  expect(await game.run(() => [!!player.thrust, flame.out])).toEqual([false, true]);
});

test('taking up the watering can puts a lit torch away, and no other tool does', async ({ game }) => {
  await game.at('leftHome');
  const stillLit = (tool) =>
    game.run((id) => {
      for (const each of ['backpack', 'torch', 'wateringCan', 'axe']) bag[each] = 1;
      hotbar.splice(0, hotbar.length, 'torch', 'wateringCan', 'axe');
      selectHand(0);
      Object.assign(flame, { out: true, left: 50 });
      selectHand(hotbar.indexOf(id));
      updateTorch(MAX_STEP);
      return [flame.out, bag.torch, flame.left > 49];
    }, tool);
  expect(await stillLit('axe')).toEqual([true, 1, true]);
  expect(await stillLit('wateringCan')).toEqual([false, 1, true]);
});

test('going in the water puts a torch out, but keeps it to light again', async ({ game }) => {
  await game.at('leftHome');
  await game.run(() => {
    bag.torch = 1;
    Object.assign(flame, { out: true, left: 50 });
    player.swimming = true;
    for (let t = 0; t < 0.1; t += MAX_STEP) updateTorch(MAX_STEP);
    player.swimming = false;
  });
  expect(await game.run(() => [bag.torch, flame.out, flame.left])).toEqual([1, false, 50]);
  await game.run(() => toggleTorch());
  expect(await game.run(() => [torchLit(), bag.torch])).toEqual([true, 1]);
});

test('a soaked thing will not catch fire till it has dried out', async ({ game }) => {
  await game.at('leftHome');
  await findThing(game, 'bramble');
  const giveOff = (effect) =>
    game.run((e) => applyEffects([e], testThing.x, testThing.y - 4, 4, { scare: null }), effect);
  await giveOff('wet');
  await giveOff('heat');
  expect(await testThingLit(game)).toBe(false);
  await game.run(() => (testThing.wetT = 0.1));
  await game.play(0.5);
  await giveOff('heat');
  expect(await testThingLit(game)).toBe(true);
});

test('fire roasts food on the ground, sets wood alight and melts ice cubes to a puddle, and leaves the rest', async ({
  game,
}) => {
  await game.at('leftHome');
  const left = await game.run(() => {
    const spot = Array.from(map).findIndex(
      (t, i) =>
        t === T.GRASS &&
        !solidAt((i % MAP_W) * 16, Math.floor(i / MAP_W) * 16, (i % MAP_W) * 16 + 16, Math.floor(i / MAP_W) * 16 + 16),
    );
    const [x, y] = [((spot % MAP_W) + 0.5) * TILE, (Math.floor(spot / MAP_W) + 0.5) * TILE];
    drops.length = 0;
    for (const id of ['meat', 'fish', 'apple', 'wood', 'iceCube', 'gold', 'bread']) spawnDrop(id, x, y, 0, 0, 0);
    reactItems(['thaw', 'heat'], x, y, 8);
    return {
      items: drops.map((d) => d.item),
      wet: tilePuddle[spot],
      flames: marks.filter((m) => m.kind === 'flames').length,
    };
  });
  expect(left).toEqual({ items: ['roast', 'grilledFish', 'bakedApple', 'wood', 'gold', 'bread'], wet: 1, flames: 1 });
});

test('wood burns a good while before it is gone, and water puts it out and saves it', async ({ game }) => {
  await game.at('leftHome');
  const lightWood = () =>
    game.run(() => {
      drops.length = 0;
      spawnDrop('wood', player.x + 60, player.y, 0, 0, 0);
      reactItems(['heat'], drops[0].x, drops[0].y, 4);
      window.testLog = drops[0];
    });
  const state = () => game.run(() => [drops.includes(testLog), onFire(testLog)]);
  await lightWood();
  await game.play(10);
  expect(await state()).toEqual([true, true]);
  await game.play(6);
  expect(await state()).toEqual([false, false]);
  await lightWood();
  await game.play(1);
  await game.run(() => applyEffects(['wet'], testLog.x, testLog.y, 8, { scare: null }));
  expect(await state()).toEqual([true, false]);
});

test('warm ground: ice melts quickly on it, and at once on lava, which cooks and burns what lands on it; it lasts on snow', async ({
  game,
}) => {
  await game.at('leftHome');
  const onGround = (kind, items) =>
    game.run(
      ({ kind, items }) => {
        loop.update = () => {};
        const i = Array.from(map).findIndex(
          (t, j) => t === T[kind] && j < MAP_W * MAP_H && [1, -1, MAP_W, -MAP_W].every((n) => map[j + n] === t),
        );
        const [x, y] = [((i % MAP_W) + 0.5) * TILE, (Math.floor(i / MAP_W) + 0.5) * TILE];
        Object.assign(player, { x: x + 200, y });
        animals.length = 0;
        affectGround(['cold'], x, y, 2);
        const ice = groundChanges.get(i)?.left;
        // and then, with the ground as it was, things dropped on it
        hurryBack(i);
        for (let s = 0; s < 0.1; s += MAX_STEP) update(MAX_STEP);
        drops.length = 0;
        for (const id of items) spawnDrop(id, x, y, 0, 0, 0);
        const left = (t) => {
          for (let s = 0; s < t; s += MAX_STEP) update(MAX_STEP);
          return drops.map((d) => d.item + (onFire(d) ? ' alight' : ''));
        };
        return { ice: ice && Math.round(ice), soon: left(1), later: left(5) };
      },
      { kind, items },
    );
  const sand = await onGround('SAND', ['iceCube']);
  expect(sand.ice).toBeLessThan(12);
  expect([sand.soon, sand.later]).toEqual([['iceCube'], []]);
  const grass = await onGround('GRASS', ['iceCube']);
  expect(grass.ice).toBeGreaterThan(20);
  expect(grass.later).toEqual(['iceCube']);
  expect((await onGround('SNOW', ['iceCube'])).ice).toBeGreaterThan(45);
  const lava = await onGround('LAVA', ['iceCube', 'meat', 'wood', 'gold']);
  expect(lava.soon).toEqual(['roast', 'wood alight', 'gold']);
});

test('an ice cube lasts about a minute on mild ground, and for good on snow', async ({ game }) => {
  await game.at('leftHome');
  const left = await game.run(() => {
    loop.update = () => {};
    animals.length = 0;
    const out = {};
    for (const kind of ['GRASS', 'SNOW']) {
      const i = Array.from(map).findIndex(
        (t, j) => t === T[kind] && j < MAP_W * MAP_H && [1, -1, MAP_W, -MAP_W].every((n) => map[j + n] === t),
      );
      const [x, y] = [((i % MAP_W) + 0.5) * TILE, (Math.floor(i / MAP_W) + 0.5) * TILE];
      Object.assign(player, { x: x + 200, y });
      drops.length = 0;
      spawnDrop('iceCube', x, y, 0, 0, 0);
      const there = (s) => {
        for (let t = 0; t < s; t += MAX_STEP) update(MAX_STEP);
        return drops.length;
      };
      out[kind] = [there(50), there(15)];
    }
    return out;
  });
  expect(left).toEqual({ GRASS: [1, 0], SNOW: [1, 1] });
});

test('the ice cave is cold and the fire cave warm, a hot spring floats things, and frost keeps lava crusted', async ({
  game,
}) => {
  await game.at('leftHome');
  const found = await game.run(() => {
    const inRoom = (id) => {
      const r = ROOMS[id];
      for (let y = r.ry; y < r.ry + r.h; y++)
        for (let x = r.rx; x < r.rx + r.w; x++) if (map[y * MAP_W + x] === T.CAVE) return y * MAP_W + x;
      return -1;
    };
    const spring = Array.from(map).findIndex((t) => t === T.SPRING);
    const [sx, sy] = [((spring % MAP_W) + 0.5) * TILE, (Math.floor(spring / MAP_W) + 0.5) * TILE];
    const lava = Array.from(map).findIndex((t, j) => t === T.LAVA && j < MAP_W * MAP_H);
    const [lx, ly] = [((lava % MAP_W) + 0.5) * TILE, (Math.floor(lava / MAP_W) + 0.5) * TILE];
    affectGround(['wet'], lx, ly, 2);
    groundChanges.get(lava).left = 1;
    affectGround(['cold'], lx, ly, 2);
    return {
      iceCave: temperatureAt(inRoom('cave')),
      fireCave: temperatureAt(inRoom('fireCave')),
      springFloats: wetAt(sx, sy),
      crustLeft: groundChanges.get(lava).left > 5,
    };
  });
  expect(found).toEqual({ iceCave: 'chilly', fireCave: 'warm', springFloats: true, crustLeft: true });
});
