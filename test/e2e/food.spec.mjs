import { test, expect } from './game.mjs';

// Animals coming to food left on the ground, and eating it (js/creatures/appetite.js).

// An animal of `kind` on open grass, the only one about, the player well off; and `item` on the ground `far` px east
// of it.
const layOut = async (game, kind, item, far = 60) => {
  await game.at('leftHome');
  await game.run(
    ({ kind, item, far }) => {
      loop.update = () => {};
      for (let i = 0; i < MAP_W * MAP_H; i++) {
        const [tx, ty] = [i % MAP_W, Math.floor(i / MAP_W)];
        let open = true;
        for (let dy = -2; dy <= 2 && open; dy++)
          for (let dx = -2; dx <= 9 && open; dx++) open = tileAt(tx + dx, ty + dy) === T.GRASS;
        if (!open || solidAt((tx - 2) * TILE, (ty - 2) * TILE, (tx + 10) * TILE, (ty + 3) * TILE)) continue;
        const spot = { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE };
        const flockOf = { kind, n: 1 };
        animals.length = 0;
        window.testBeast = makeAnimal(flockOf, spot, kind, Math.random);
        Object.assign(testBeast, { state: 'idle', timer: 99 });
        animals.push(testBeast);
        Object.assign(player, { x: spot.x - 250, y: spot.y });
        drops.length = 0;
        spawnDrop(item, spot.x + far, spot.y, 0, 0, 0);
        window.testFood = drops[0];
        return;
      }
    },
    { kind, item, far },
  );
};
const food = (game) =>
  game.run(() => ({
    there: drops.includes(testFood),
    near: Math.hypot(testFood.x - testBeast.x, testFood.y - testBeast.y) < 14,
  }));

for (const [kind, item] of [
  ['rabbit', 'carrot'],
  ['deer', 'apple'],
  ['boar', 'bread'],
  ['fox', 'meat'],
]) {
  test(`a ${kind} comes to ${item}, and eats it only once it has been there a while`, async ({ game }) => {
    await layOut(game, kind, item);
    await game.play(4);
    expect(await food(game)).toEqual({ there: true, near: true });
    await game.play(6);
    expect((await food(game)).there).toBe(false);
  });
}

test('an animal leaves food it does not like, and food too far off', async ({ game }) => {
  await layOut(game, 'rabbit', 'meat');
  await game.play(10);
  expect((await food(game)).there).toBe(true);
  await layOut(game, 'rabbit', 'carrot', 400);
  await game.play(10);
  expect((await food(game)).there).toBe(true);
});

test('food can be taken from under its nose, and one at a time goes to each animal', async ({ game }) => {
  await layOut(game, 'rabbit', 'carrot');
  await game.play(5);
  expect(await food(game)).toEqual({ there: true, near: true });
  await game.run(() => {
    drops.length = 0;
  });
  await game.play(0.5);
  expect(await game.run(() => testBeast.meal)).toBe(null);
  // two rabbits, one carrot: only one of them's after it
  await layOut(game, 'rabbit', 'carrot');
  await game.run(() => {
    const other = makeAnimal({ kind: 'rabbit', n: 1 }, { x: testBeast.x, y: testBeast.y + 12 }, 'rabbit', Math.random);
    animals.push(Object.assign(other, { state: 'idle', timer: 99 }));
  });
  await game.play(3);
  expect(await game.run(() => animals.filter((a) => a.meal === testFood).length)).toBe(1);
});

test('a frightened animal leaves its food and runs', async ({ game }) => {
  await layOut(game, 'deer', 'apple');
  await game.play(4);
  await game.run(() => Object.assign(player, { x: testBeast.x - 20, y: testBeast.y }));
  await game.play(0.5);
  expect(await game.run(() => [testBeast.state, testBeast.meal])).toEqual(['flee', null]);
});

test('sheep, the hens and Fred like their food too', async ({ game }) => {
  await game.at('leftHome');
  const ate = await game.run(() => {
    loop.update = () => {};
    Object.assign(dog, { state: 'home' }, standSpotNear(dog, dogOwner.x - 14, dogOwner.y + 3));
    // out of the pen, so there's nothing between them and it
    Object.assign(player, { x: sheep[0].x + 400, y: sheep[0].y + 300 });
    const left = {};
    for (const [name, beast, item] of [
      ['sheep', sheep[0], 'cabbage'],
      ['hen', hens[0], 'wheat'],
      ['dog', dog, 'meat'],
    ]) {
      drops.length = 0;
      animals.length = 0;
      spawnDrop(item, beast.x + 4, beast.y, 0, 0, 0);
      const it = drops[0];
      for (let t = 0; t < 14; t += MAX_STEP) update(MAX_STEP);
      left[name] = drops.includes(it);
    }
    return left;
  });
  expect(ate).toEqual({ sheep: false, hen: false, dog: false });
});
