import { test, expect } from './game.mjs';

// The customiser (js/ui/customise.js): the new-game screen's and the mirror's at home.
const row = (page, root, part) => page.locator(`${root} .cz-row[data-part="${part}"]`);
const next = (page, root, part) => row(page, root, part).locator('button[aria-label$="next"]');
// how many steps of ◀ ▶ from the first choice of a part to `choice`
const stepsTo = (game, part, choice) => game.run(([p, c]) => Object.keys(HERO_PARTS[p]).indexOf(c), [part, choice]);

test('a hero made on the new-game screen is the one that plays, and is kept in the save', async ({ game, page }) => {
  await game.open();
  // step 1: a hero and a name
  await game.press(page.locator('.hero', { hasText: 'FEMALE' }));
  await expect(page.locator('#hero-name')).toHaveAttribute('placeholder', 'Astra');
  await page.fill('#hero-name', 'Tester');
  await game.press(page.locator('#start-next'));
  // step 2: their look, with no row for male or female, which step 1 chose
  await expect(page.locator('#start-look')).toBeVisible();
  await expect(row(page, '#start', 'sex')).toHaveCount(0);
  for (const [part, times] of [
    ['hairStyle', 2],
    ['tunic', 3],
    ['headwear', await stepsTo(game, 'headwear', 'kerchief')],
    ['build', 1],
  ])
    for (let i = 0; i < times; i++) await game.press(next(page, '#start', part));
  const chosen = await game.run(() => player.look.parts);
  expect(chosen).toMatchObject({
    sex: 'female',
    hairStyle: 'bun', // two along the female list, from braids
    headwear: 'kerchief',
    build: 'broad',
  });
  // BACK keeps the look and the name
  await game.press(page.locator('#start-back'));
  await expect(page.locator('#hero-name')).toHaveValue('Tester');
  await game.press(page.locator('#start-next'));
  expect(await game.run(() => player.look.parts)).toEqual(chosen);

  await game.press(page.locator('#start-go'));
  await page.waitForFunction(() => started && !state.fade);
  expect(await game.run(() => ({ parts: player.look.parts, name: player.name }))).toEqual({
    parts: chosen,
    name: 'Tester',
  });
  // she's a lass to the villagers
  await game.run(() => npcSay(mom, 'Morning, {lad}!'));
  await expect.poll(() => game.run(() => mom.bubble.textContent)).toBe('Morning, lass!');

  await game.run(() => saveGame());
  await page.goto('/');
  // the start screen remembers the last hero made here
  expect(await game.run(() => player.look.parts)).toEqual(chosen);
  await page.click('#continue');
  await page.waitForFunction(() => started && !state.fade);
  expect(await game.run(() => player.look.parts)).toEqual(chosen);
});

test('the arrow keys step through a row, and RANDOM makes a whole new hero of the sex chosen', async ({
  game,
  page,
}) => {
  await game.open();
  await game.press(page.locator('#start-next'));
  const before = await game.run(() => player.look.parts);
  await row(page, '#start', 'hairStyle').locator('button').first().focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  // two steps along the male hero's own list of styles
  expect(await game.run(() => player.look.parts.hairStyle)).toBe(await game.run(() => HAIR_BY_SEX.male[2]));
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowLeft');
  expect(await game.run(() => player.look.parts.hair)).not.toBe(before.hair);

  // a handful of tries: one random hero might happen to be the same as before
  const was = await game.run(() => player.look.key);
  for (let i = 0; i < 5 && (await game.run(() => player.look.key)) === was; i++)
    await game.press(page.locator('#start .cz-random'));
  expect(await game.run(() => player.look.key)).not.toBe(was);
  const after = await game.run(() => ({ parts: player.look.parts, valid: heroParts(player.look.parts) }));
  expect(after.parts).toEqual(after.valid);
  expect(after.parts.sex).toBe('male');
});

test('the mirror at home changes the look, keeping the backpack on; CANCEL puts it back', async ({ game, page }) => {
  await game.at('leftHome');
  const first = await game.run(() => {
    dev.tp('room:home');
    const m = objects.find((o) => o.key === 'mirror');
    Object.assign(player, standSpotNear(player, m.x, m.y + 12));
    return player.look.parts;
  });
  await expect.poll(() => game.run(() => promptText)).toContain('Look in the mirror');
  await page.keyboard.press('Space');
  await expect(page.locator('#mirror')).toBeVisible();
  // a mirror changes hair, hat and clothes: no rows for the rest, and the hat colour open even with no hat on
  for (const part of ['sex', 'build', 'skin', 'eyes', 'eyeColour'])
    await expect(row(page, '#mirror', part)).toHaveCount(0);
  await expect(row(page, '#mirror', 'hat')).not.toHaveClass(/off/);
  // RANDOM there leaves them as they were
  await game.press(page.locator('#mirror .cz-random'));
  const kept = ({ sex, build, skin, eyes, eyeColour }) => ({ sex, build, skin, eyes, eyeColour });
  expect(kept(await game.run(() => player.look.parts))).toEqual(kept(first));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Space');
  await expect(page.locator('#mirror')).toBeVisible();

  await game.press(next(page, '#mirror', 'hairStyle'));
  await game.press(page.locator('#mirror-done'));
  await expect(page.locator('#mirror')).toBeHidden();
  const nextStyle = await game.run(() => HAIR_BY_SEX.male[1]);
  expect(await game.run(() => ({ style: player.look.parts.hairStyle, pack: !!player.look.pack }))).toEqual({
    style: nextStyle,
    pack: true,
  });

  await page.keyboard.press('Space');
  await game.press(next(page, '#mirror', 'hairStyle'));
  await page.keyboard.press('Escape');
  await expect(page.locator('#mirror')).toBeHidden();
  expect(await game.run(() => player.look.parts)).toEqual({ ...first, hairStyle: nextStyle });
});

test('nothing moves as the choices change: the hat colour row stays, dimmed, without a cloth hat', async ({
  game,
  page,
}) => {
  await game.open();
  await game.press(page.locator('#start-next'));
  const at = () => row(page, '#start', 'pants').boundingBox();
  const before = await at();
  await expect(row(page, '#start', 'hat')).toHaveClass(/off/);
  const steps = await stepsTo(game, 'headwear', 'kerchief');
  for (let i = 0; i < steps; i++) await game.press(next(page, '#start', 'headwear'));
  await expect(row(page, '#start', 'hat')).not.toHaveClass(/off/);
  expect(await at()).toEqual(before);
});

test('the male and female heroes each have their own 15 hair styles', async ({ game, page }) => {
  await game.open();
  const lists = await game.run(() => HAIR_BY_SEX);
  expect(lists.male).toHaveLength(15);
  expect(lists.female).toHaveLength(15);
  for (const sex of ['male', 'female']) {
    await game.press(page.locator(`.hero:has(input[value="${sex}"])`));
    await game.press(page.locator('#start-next'));
    const seen = new Set();
    for (let i = 0; i < 15; i++) {
      seen.add(await game.run(() => player.look.parts.hairStyle));
      await game.press(next(page, '#start', 'hairStyle'));
    }
    expect([...seen].sort()).toEqual([...lists[sex]].sort());
    for (let i = 0; i < 10; i++) {
      await game.press(page.locator('#start .cz-random'));
      expect(lists[sex]).toContain(await game.run(() => player.look.parts.hairStyle));
    }
    await game.press(page.locator('#start-back'));
  }
});
