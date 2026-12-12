import { test, expect } from './game.mjs';

test('each story point in the dev console starts a game there', async ({ game }) => {
  await game.at('newGame');
  expect(await game.run(() => ({ place: dev.state().place, stew: stew.breakfast }))).toEqual({
    place: 'room:home',
    stew: 1,
  });

  await game.at('leftHome');
  expect(
    await game.run(() => ({
      place: dev.state().place,
      backpack: has('backpack'),
      belt: has('toolBelt'),
      stew: bag.stew,
    })),
  ).toEqual({ place: 'outdoors', backpack: true, belt: true, stew: 1 });

  await game.at('firstDragon');
  expect(
    await game.run(() => ({
      follower: state.follower?.species,
      naming: !!viewer.naming,
      near: Math.hypot(state.follower.x - player.x, state.follower.y - player.y) < 40,
    })),
  ).toEqual({ follower: 'nightFury', naming: false, near: true });
});

test('the dev console commands', async ({ game }) => {
  await game.at('leftHome');
  expect(
    await game.run(() => {
      dev.give('wood', 3);
      dev.time(21);
      const night = isNight();
      const day = state.dayCount;
      dev.nextDay();
      dev.tp('room:home');
      const inside = state.indoors === ROOMS.home;
      dev.tp('home');
      dev.flag('momAxe', 1);
      return {
        wood: bag.wood,
        night,
        nextDay: state.dayCount === day + 1,
        stew: stew.onTable,
        inside,
        outside: !state.indoors,
        momAxe: story.momAxe,
      };
    }),
  ).toEqual({ wood: 3, night: true, nextDay: true, stew: 1, inside: true, outside: true, momAxe: 1 });
});

test('a mistyped name in the dev console says what there is', async ({ game }) => {
  await game.at('newGame');
  const error = (code) =>
    game.run((c) => {
      try {
        eval(c);
        return null;
      } catch (e) {
        return e.message;
      }
    }, code);
  expect(await error(`dev.give('axee')`)).toContain('axe');
  expect(await error(`dev.tp('nowhere')`)).toContain('forge');
  expect(await error(`dev.skip('dragon')`)).toContain('firstDragon');
});

test('the debug overlay draws over the world without errors, indoors and out', async ({ game, page }) => {
  await game.at('newGame');
  await page.keyboard.press('Backquote');
  await expect(page.locator('#dev-stats')).toContainText('fps');
  await game.run(() => dev.tp('home'));
  await expect(page.locator('#dev-stats')).toContainText('outdoors');
  await page.keyboard.press('Backquote');
  await expect(page.locator('#dev-stats')).toBeHidden();
});

test('the level editor opens over the game', async ({ page }) => {
  await page.goto('/?editor');
  await page.waitForFunction(
    () => gameRunning && typeof hatchNearest === 'function' && typeof defaultLevel === 'function',
  );
  expect(await page.evaluate(() => document.documentElement.classList.contains('editor'))).toBe(true);
});

test("the level editor's play mode leaves out the story and never saves", async ({ game, page }) => {
  await page.goto('/?editor');
  await page.waitForFunction(() => gameRunning && typeof toPlay === 'function');
  // a picture of each sea creature, drawn without the waves
  const pictures = await game.run(() => Object.keys(SEA_KINDS).filter((k) => seaArt(k)).length);
  expect(pictures).toBeGreaterThan(0);
  await game.run(() => toPlay());
  await game.play(3);
  expect(
    await game.run(() => ({
      level: !!state.level,
      bareSea: !!viewer.bareSea,
      saved: localStorage.getItem('hw-save'),
      play: ed.mode,
    })),
  ).toEqual({ level: true, bareSea: false, saved: null, play: 'play' });
  // and saving does nothing
  await game.run(() => saveGame(true));
  expect(await game.run(() => localStorage.getItem('hw-save'))).toBeNull();
});

test('the same seed in the address gives the same random numbers from the start', async ({ page }) => {
  // the game's frames held: the sheep turn about as it runs, and how far it has got by now differs
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
  });
  const run = async () => {
    await page.goto('/?seed=1234');
    await page.waitForFunction(() => typeof snapshot === 'function');
    return page.evaluate(() => ({ seed: randomSeed, sheep: sheep.map((s) => [s.dir, s.phase]) }));
  };
  const first = await run();
  expect(first.seed).toBe(1234);
  expect(await run()).toEqual(first);
});

test('dev.ground() says what the ground under the player is, and what is happening on it', async ({ game }) => {
  await game.at('leftHome');
  const under = await game.run(() => {
    const i = Math.floor((player.y - 1) / TILE) * MAP_W + Math.floor(player.x / TILE);
    affectGround(['cold'], player.x, player.y, 2);
    return { was: dev.ground(), i };
  });
  expect(under.was).toMatchObject({ kind: 'ICE', frozen: true, wet: 0, burning: false, slippery: true });
});

test('dev.friends() shows and sets how much each villager likes the player', async ({ game }) => {
  await game.at('leftHome');
  const friends = await game.run(() => [dev.friends().smith.hearts, dev.friends('smith', 4).smith]);
  expect(friends).toEqual([1, { hearts: 4, points: 80, saw: [] }]);
});

test('the level editor names each kind of ground from its row', async ({ game, page }) => {
  await page.goto('/?editor');
  await page.waitForFunction(() => gameRunning && typeof terrainName === 'function');
  const names = await game.run(() => ['PATH', 'SPRING', 'GRASS'].map(terrainName));
  expect(names).toEqual(['Cobbles', 'Hot spring', 'Grass']);
});
