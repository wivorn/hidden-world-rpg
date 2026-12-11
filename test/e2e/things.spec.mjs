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

test('fire roasts food on the ground, burns wood and melts ice cubes to a puddle, and leaves the rest', async ({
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
  expect(left).toEqual({ items: ['roast', 'grilledFish', 'bakedApple', 'gold', 'bread'], wet: 1, flames: 1 });
});
