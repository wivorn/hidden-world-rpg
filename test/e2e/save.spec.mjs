import { test, expect } from './game.mjs';

// A save, continued, saves the same again: everything in it comes back as it was. Continued with the game's frames
// held, so nothing moves on between loading the save and saving it again.

// a dragon following the player is put down beside them, wherever it was
const settled = ({ world, player, ...save }) => ({
  ...save,
  player,
  world: { ...world, dragons: world.dragons.map(({ x, y, ...d }, i) => (i === player.follower ? d : { ...d, x, y })) },
});
for (const point of ['leftHome', 'firstDragon', 'grownDragon']) {
  test(`a save at ${point} comes back exactly as it was saved`, async ({ game, page, context }) => {
    await game.at(point);
    await game.play(20);
    const saved = await game.run(() => {
      saveGame();
      return JSON.parse(localStorage.getItem('hw-save'));
    });

    const again = await context.newPage();
    await again.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
    });
    await again.goto('/');
    await again.waitForFunction(() => typeof snapshot === 'function' && !document.getElementById('continue').hidden);
    await again.click('#continue');
    expect(settled(await again.evaluate(() => JSON.parse(JSON.stringify(snapshot()))))).toEqual(settled(saved));
  });
}

// A fresh page with the game's frames held, as the start screen leaves it before Continue.
async function heldPage(context) {
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
  });
  await page.goto('/');
  await page.waitForFunction(() => typeof snapshot === 'function');
  return page;
}

test('a save from before the world and player were saved apart still continues', async ({ context }) => {
  const v1 = JSON.stringify((await import('./saves/v1-first-dragon.json', { with: { type: 'json' } })).default);
  const setup = await heldPage(context);
  await setup.evaluate((s) => localStorage.setItem('hw-save', s), v1);
  const page = await heldPage(context);
  await expect(page.locator('#continue-name')).toHaveText('ELI');
  await expect(page.locator('#continue-when')).toHaveText('DAY 1 · SPRING');
  await page.click('#continue');
  const old = JSON.parse(v1);
  expect(
    await page.evaluate(() => ({
      v: snapshot().v,
      name: player.name,
      at: [player.x, player.y],
      wood: bag.wood,
      coins: state.coins,
      follower: state.follower?.species,
      day: state.dayCount,
      // the hero from before the customiser, as parts
      look: player.look.parts.hairStyle + ' ' + player.look.parts.tunic,
    })),
  ).toEqual({
    v: 2,
    name: 'Eli',
    at: [old.player.x, old.player.y],
    wood: 7,
    coins: 42,
    follower: 'nightFury',
    day: 1,
    look: 'short #3e6c99',
  });
});

// In co-op a guest's game loads only the host's world part (js/save.js), and plays it as a player of its own.
test('the world part of a save alone makes the same world, with none of the player in it', async ({
  game,
  context,
}) => {
  await game.at('firstDragon');
  await game.play(10);
  const world = await game.run(() => {
    dev.give('wood', 5);
    return JSON.parse(JSON.stringify(saveWorld()));
  });
  const guest = await heldPage(context);
  expect(
    await guest.evaluate((w) => {
      loadWorld(w);
      return {
        world: JSON.parse(JSON.stringify(saveWorld())),
        bag: Object.keys(bag).length,
        follower: state.follower,
        carried: state.carried,
        flight: state.flight,
        sail: state.sail,
      };
    }, world),
  ).toEqual({ world, bag: 0, follower: null, carried: null, flight: null, sail: null });
});
