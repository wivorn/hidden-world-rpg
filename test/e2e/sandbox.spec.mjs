import { test, expect } from './game.mjs';

// The elements sandbox (js/dev/sandbox.js), opened from the level editor's New... menu, as a player would.
async function openSandbox(game, page) {
  await page.goto('/?editor');
  await page.waitForFunction(() => gameRunning && typeof sandboxLevel === 'function');
  await page.selectOption('select[aria-label="New level"]', 'sandbox');
}

test('the elements sandbox sets out everything, every dragon and the test yard', async ({ game, page }) => {
  await openSandbox(game, page);
  const level = await game.run(() => ({
    name: ed.L.name,
    // everything in the level came to life in the game
    missing: ed.L.things.filter((t) => !live.get(t)).map((t) => `${t.type} ${t.key || t.kind || t.species}`),
    breaths: [...new Set(ed.L.things.filter((t) => t.type === 'dragon').map((t) => breathOf(t.species)))].sort(),
    glacier: iceRing.length,
    // each thing in the yard stands at its spot, and each patch of ground lies under its own
    yard: Object.entries(SANDBOX.things).filter(
      ([key, at]) => !objects.some((o) => o.key === key && Math.hypot(o.x - at.x, o.y - at.y) < 2),
    ),
    ground: Object.entries(SANDBOX.ground).filter(
      ([id, at]) => tileAt(Math.floor(at.x / TILE), Math.floor((at.y - 1) / TILE)) !== T[id.toUpperCase()],
    ),
  }));
  expect(level).toEqual({
    name: 'Elements sandbox',
    missing: [],
    breaths: ['fire', 'frost', 'lightning', 'moonbeam', 'plasma', 'rainbow', 'sonic', 'steam', 'thunder', 'water'],
    glacier: expect.any(Number),
    yard: [],
    ground: [],
  });
  expect(level.glacier).toBeGreaterThan(10);
});

test("the sandbox plays, and its glacier ice melts like the ice cave's", async ({ game, page }) => {
  await openSandbox(game, page);
  await game.run(() => toPlay());
  await game.play(2);
  expect(
    await game.run(() => ({
      play: ed.mode,
      onLand: isLand(tileAt(Math.floor(player.x / TILE), Math.floor((player.y - 1) / TILE))),
      dragons: dragons.length,
    })),
  ).toEqual({ play: 'play', onLand: true, dragons: 10 });
  const ice = await game.run(() => {
    const at = SANDBOX.things.iceWall;
    meltAt(at.x, at.y, 4);
    return iceRing.findIndex((o) => Math.hypot(o.x - at.x, o.y - at.y) < 2);
  });
  expect(ice).toBeGreaterThanOrEqual(0);
  expect(await game.playUntil(`() => iceRing[${ice}].hidden`, 5)).toBe(true);
});
