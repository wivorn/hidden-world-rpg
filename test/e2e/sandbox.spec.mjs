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

// The same rule wherever it can apply: what one breath does to a thing, every breath with that effect does.
test('thunder breaks glacier ice, lightning cooks what it kills, and steam waters crops', async ({ game, page }) => {
  await openSandbox(game, page);
  await game.run(() => toPlay());
  await game.play(1);
  const after = await game.run(() => {
    const { iceWall: ice, ore: rock } = SANDBOX.things;
    const field = SANDBOX.ground.field;
    breathHit(ice.x, ice.y - 4, 'thunder', state.PLASMA, true);
    const rabbit = spawnThing(newThing('animal', { kind: 'rabbit' }, rock.x + 6, rock.y), true);
    breathHit(rabbit.x, rabbit.y, 'lightning', state.PLASMA, true);
    const plot = { tx: Math.floor(field.x / TILE), ty: Math.floor((field.y - 1) / TILE), crop: null, stage: 0 };
    plots.push(Object.assign(plot, { wet: -1, grew: -1 }));
    breathHit(field.x, field.y - 4, 'steam', state.PLASMA, true);
    return {
      melting: iceRing.some((o) => Math.hypot(o.x - ice.x, o.y - ice.y) < 2 && o.meltT !== undefined),
      roasted: rabbit.roasted,
      watered: plot.wet === state.dayCount,
    };
  });
  expect(after).toEqual({ melting: true, roasted: true, watered: true });
});
