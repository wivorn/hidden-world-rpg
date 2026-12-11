import { test, expect } from './game.mjs';

// Pushing things along the ground (js/player/pushing.js).

// A barrel (or other `key`) on window.testThing in the middle of open grass, the player just west of it facing it,
// and the frames held: the game's played on by hand.
const setUp = async (game, key = 'barrel') => {
  await game.at('leftHome');
  await game.run((k) => {
    loop.update = () => {};
    animals.length = 0;
    for (let i = 0; i < MAP_W * MAP_H; i++) {
      const [tx, ty] = [i % MAP_W, Math.floor(i / MAP_W)];
      let open = true;
      for (let dy = -2; dy <= 2 && open; dy++)
        for (let dx = -2; dx <= 9 && open; dx++) open = tileAt(tx + dx, ty + dy) === T.GRASS;
      if (!open || solidAt((tx - 2) * TILE, (ty - 2) * TILE, (tx + 10) * TILE, (ty + 3) * TILE)) continue;
      window.testThing = state.hittables.find((o) => o.key === k && o.y < MAP_H * TILE);
      Object.assign(testThing, { x: (tx + 0.5) * TILE, y: (ty + 0.7) * TILE });
      placeCollider(testThing);
      Object.assign(player, { x: testThing.col.x0 - 8, y: testThing.y - 1, dir: 'right' });
      window.testFrom = testThing.x;
      return;
    }
  }, key);
};
// Holds the key to walk east for `secs`, and says how far the thing has gone in all.
const walkEast = (game, secs) =>
  game.run((s) => {
    keys.add('ArrowRight');
    for (let t = 0; t < s; t += MAX_STEP) update(MAX_STEP);
    keys.delete('ArrowRight');
    return testThing.x - testFrom;
  }, secs);

test('walking into a barrel pushes it along ahead, and a boulder more slowly', async ({ game }) => {
  await setUp(game);
  const barrel = await walkEast(game, 2);
  expect(barrel).toBeGreaterThan(30);
  // the player's right behind it
  expect(await game.run(() => testThing.col.x0 - player.x)).toBeLessThan(10);
  await setUp(game, 'boulder');
  const boulder = await walkEast(game, 2);
  expect(boulder).toBeGreaterThan(10);
  expect(boulder).toBeLessThan(barrel);
});

test('a tree stays put, and a pushed thing stops at whatever is in the way', async ({ game }) => {
  await setUp(game, 'pine');
  expect(await walkEast(game, 1)).toBe(0);
  await setUp(game);
  // a pine three tiles off
  await game.run(() => {
    const blocker = state.hittables.find((o) => o.key === 'pine' && kindOf(o));
    Object.assign(blocker, { x: testThing.x + 48, y: testThing.y });
    placeCollider(blocker);
  });
  expect(await walkEast(game, 3)).toBeLessThan(48);
});

test('on ice it shoots off and slides on by itself', async ({ game }) => {
  await setUp(game);
  await game.run(() => affectGround(['cold'], testThing.x + 60, testThing.y, 80));
  const pushed = await walkEast(game, 0.8);
  await game.play(1);
  expect((await game.run(() => testThing.x - testFrom)) - pushed).toBeGreaterThan(20);
});

test('what is pushed stays there in a saved game, and grows back where it first stood', async ({ game, page }) => {
  await game.at('leftHome');
  const id = await game.run(() => {
    const o = state.hittables.find((t) => t.key === 'barrel');
    Object.assign(o, { home: { x: o.x, y: o.y }, x: o.x + 20 });
    placeCollider(o);
    saveGame();
    return o.id;
  });
  await page.goto('/');
  await page.click('#continue');
  await page.waitForFunction(() => started && !state.fade);
  const moved = () =>
    game.run((k) => {
      const o = objectById.get(k);
      return [o.home ? o.x - o.home.x : 0, (o.col.x0 + o.col.x1) / 2 === o.x];
    }, id);
  expect(await moved()).toEqual([20, true]);
  await game.run((k) => {
    const o = objectById.get(k);
    Object.assign(player, { x: o.x + 2000, y: o.y });
    smash(o);
    o.regrowT = 0.1;
  }, id);
  await game.play(0.5);
  expect(await moved()).toEqual([0, true]);
  expect(await game.run((k) => objectById.get(k).hidden, id)).toBe(false);
});

// Water from three tiles east of the thing to seven, five tiles high: a lake, or part of the sea.
const pond = (game, isLake) =>
  game.run((lake) => {
    const i = Math.floor(testThing.y / TILE) * MAP_W + Math.floor(testThing.x / TILE);
    window.testWater = i + 3;
    for (let row = -2; row <= 2; row++)
      for (let col = 3; col <= 7; col++) {
        setTileAt(i + col + row * MAP_W, T.WATER);
        inland[i + col + row * MAP_W] = lake ? 1 : 0;
      }
  }, isLake);

test('a barrel pushed into water bobs away, and is back home once nobody is about', async ({ game }) => {
  await setUp(game);
  await pond(game, true);
  await walkEast(game, 1.6);
  const off = () => game.run(() => [!!testThing.afloat, isWet(groundAt(testThing.x, testThing.y - 1))]);
  expect(await off()).toEqual([true, true]);
  const was = await game.run(() => testThing.x);
  await game.play(1.5);
  expect((await game.run(() => testThing.x)) - was).toBeGreaterThan(10);
  expect(await off()).toEqual([true, true]);
  await game.run(() => {
    Object.assign(player, { x: player.x - 1500, swimming: false });
    testThing.regrowT = 0.1;
  });
  await game.play(0.5);
  expect(await game.run(() => [!!testThing.afloat, testThing.x - testFrom, testThing.col.off])).toEqual([
    false,
    0,
    false,
  ]);
});

test('a swimmer pushes what is afloat along ahead of them, as far as the bank', async ({ game }) => {
  await setUp(game);
  await pond(game, true);
  await walkEast(game, 1.6);
  const start = await game.run(() => {
    const row = Math.floor((testThing.y - 1) / TILE);
    // in the water just behind it, at the near side
    Object.assign(testThing, { x: ((testWater % MAP_W) + 2) * TILE, y: (row + 0.7) * TILE });
    Object.assign(testThing.afloat, { vx: 0, vy: 0, dx: 0, dy: 0 });
    Object.assign(player, { x: testThing.x - 18, y: testThing.y, swimming: true, dir: 'right' });
    return testThing.x;
  });
  await walkEast(game, 1);
  const now = await game.run(() => [testThing.x, testThing.x - player.x]);
  expect(now[0] - start).toBeGreaterThan(15);
  expect(now[1]).toBeGreaterThan(5);
  // at the far bank it goes no further, and holds them up
  await walkEast(game, 3);
  const end = await game.run(() => [testThing.x, isWet(groundAt(testThing.x, testThing.y - 1)), player.x]);
  expect(end[1]).toBe(true);
  expect(end[2]).toBeLessThan(end[0]);
});

test('a boulder pushed into a lake is a stepping stone, saved, and one pushed into the sea is gone', async ({
  game,
  page,
}) => {
  await setUp(game, 'boulder');
  await pond(game, true);
  await walkEast(game, 4);
  const there = (i) => game.run((k) => Object.keys(T).find((t) => T[t] === map[k]), i);
  const stone = await game.run(() => testWater);
  expect(await there(stone)).toBe('STEP');
  expect(await game.run(() => [testThing.hidden, isLand(T.STEP)])).toEqual([true, true]);

  await setUp(game, 'boulder');
  await pond(game, false);
  await walkEast(game, 4);
  expect(await there(await game.run(() => testWater))).toBe('WATER');
  expect(await game.run(() => testThing.hidden)).toBe(true);

  // a stepping stone in a real lake outlasts the game it was made in
  await game.at('leftHome');
  const real = await game.run(() => {
    const i = Array.from(map).findIndex((t, k) => t === T.WATER && inland[k]);
    changeGround(i, T.STEP, 1e9);
    saveGame();
    return i;
  });
  await page.goto('/');
  await page.click('#continue');
  await page.waitForFunction(() => started && !state.fade);
  expect(await there(real)).toBe('STEP');
});
