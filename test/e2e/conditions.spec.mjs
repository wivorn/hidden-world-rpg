import { test, expect } from './game.mjs';

// What happens on the ground (js/world/conditions.js): lightning running through anything wet, puddles freezing and
// thawing, and footprints.

// The middle of a run of `kind` at least `wide` tiles across, on window.testAt, with the frames held and no animals.
const findRun = (game, kind, wide = 6) =>
  game.run(
    ({ kind, wide }) => {
      loop.update = () => {};
      animals.length = 0;
      const i = Array.from(map).findIndex((t, j) => {
        if (t !== T[kind] || j >= MAP_W * MAP_H) return false;
        for (let k = 0; k < wide; k++) for (const row of [-1, 0, 1]) if (map[j + k + row * MAP_W] !== t) return false;
        return true;
      });
      window.testAt = { i, x: ((i % MAP_W) + 0.5) * TILE, y: (Math.floor(i / MAP_W) + 0.8) * TILE };
      return i >= 0;
    },
    { kind, wide },
  );

test('lightning on mud runs through it, stunning an animal standing in it and giving the player a jolt', async ({
  game,
}) => {
  await game.at('leftHome');
  expect(await findRun(game, 'MUD')).toBe(true);
  const zapped = await game.run(() => {
    const rabbit = makeAnimal({ kind: 'rabbit', n: 1 }, { x: testAt.x + 48, y: testAt.y }, 'rabbit', Math.random);
    animals.push(Object.assign(rabbit, { state: 'idle', timer: 99 }));
    Object.assign(player, { x: testAt.x + 24, y: testAt.y });
    breathHit(testAt.x, testAt.y, 'lightning', state.PLASMA, true);
    const charged = chargedAt(testAt.i);
    for (let t = 0; t < 0.5; t += MAX_STEP) update(MAX_STEP);
    return { charged, stunned: rabbit.stunT > 0, jumped: player.jumpT >= 0 };
  });
  expect(zapped).toEqual({ charged: true, stunned: true, jumped: true });
});

test('a puddle carries lightning too, and dry grass does not', async ({ game }) => {
  await game.at('leftHome');
  await findRun(game, 'GRASS');
  const reach = await game.run(() => {
    const far = testAt.i + 3;
    breathHit(testAt.x, testAt.y, 'lightning', state.PLASMA, true);
    const dry = shocks.some((s) => s.seen.has(far));
    for (let t = 0; t < 1; t += MAX_STEP) update(MAX_STEP);
    for (let k = 0; k <= 3; k++) addPuddle(testAt.i + k, 30);
    breathHit(testAt.x, testAt.y, 'lightning', state.PLASMA, true);
    return { dry, wet: shocks.some((s) => s.seen.has(far)) };
  });
  expect(reach).toEqual({ dry: false, wet: true });
});

test('a frozen puddle is a puddle again when it thaws', async ({ game }) => {
  await game.at('leftHome');
  await findRun(game, 'GRASS');
  const kinds = await game.run(() => {
    const k = () => Object.keys(T).find((t) => T[t] === map[testAt.i]);
    addPuddle(testAt.i, 40);
    affectGround(['cold'], testAt.x, testAt.y - 4, 2);
    const frozen = [k(), tilePuddle[testAt.i]];
    hurryBack(testAt.i);
    for (let t = 0; t < 0.5; t += MAX_STEP) update(MAX_STEP);
    return { frozen, thawed: [k(), tilePuddle[testAt.i]] };
  });
  expect(kinds).toEqual({ frozen: ['ICE', 0], thawed: ['GRASS', 1] });
});

test('walking leaves footprints in snow, and none on grass', async ({ game }) => {
  await game.at('leftHome');
  const left = {};
  for (const kind of ['GRASS', 'SNOW']) {
    await findRun(game, kind);
    left[kind] = await game.run(() => {
      Object.assign(player, { x: testAt.x, y: testAt.y, dir: 'right' });
      updateCamera(0, true);
      const before = footprintCount();
      keys.add('ArrowRight');
      for (let t = 0; t < 0.8; t += MAX_STEP) update(MAX_STEP);
      keys.delete('ArrowRight');
      return footprintCount() - before;
    });
  }
  expect(left.GRASS).toBe(0);
  expect(left.SNOW).toBeGreaterThan(3);
});

test('lightning jumps along a ironTrail of iron, stunning an animal at the far end of it', async ({ game }) => {
  await game.at('leftHome');
  const stunned = await game.run(() => {
    loop.update = () => {};
    const ironTrail = (n) => {
      animals.length = 0;
      drops.length = 0;
      const { x, y } = player;
      for (let k = 1; k <= n; k++) spawnDrop('iron', x + 40 + k * 30, y, 0, 0, 0);
      const rabbit = makeAnimal({ kind: 'rabbit', n: 1 }, { x: x + 40 + 3 * 30 + 6, y }, 'rabbit', Math.random);
      animals.push(Object.assign(rabbit, { state: 'idle', timer: 99 }));
      arcThroughMetal(x + 40, y);
      return rabbit.stunT > 0;
    };
    return { iron: ironTrail(3), none: ironTrail(0) };
  });
  expect(stunned).toEqual({ iron: true, none: false });
});

test('after a puddle the feet leave a few wet prints on grass, and then none', async ({ game }) => {
  await game.at('leftHome');
  await findRun(game, 'GRASS', 12);
  const left = await game.run(() => {
    Object.assign(player, { x: testAt.x, y: testAt.y, dir: 'right' });
    updateCamera(0, true);
    addPuddle(testAt.i, 30);
    const walk = (s) => {
      const before = footprintCount();
      keys.add('ArrowRight');
      for (let t = 0; t < s; t += MAX_STEP) update(MAX_STEP);
      keys.delete('ArrowRight');
      return footprintCount() - before;
    };
    return { wet: walk(1), dry: walk(1) };
  });
  expect(left.wet).toBeGreaterThan(2);
  expect(left.wet).toBeLessThanOrEqual(8);
  expect(left.dry).toBe(0);
});
