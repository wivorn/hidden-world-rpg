import { test, expect } from './game.mjs';

test('a new game starts at home, Mom says good morning, and the hero walks', async ({ game, page }) => {
  await game.newGame('Tester');
  expect(await game.run(() => ({ home: state.indoors === ROOMS.home, name: player.name }))).toEqual({
    home: true,
    name: 'Tester',
  });
  await expect.poll(() => game.run(() => mom.bubble?.textContent || '')).toContain('Good morning, Tester');

  const at = () => game.run(() => ({ x: Math.round(player.x), y: Math.round(player.y) }));
  const before = await at();
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(400);
  await page.keyboard.up('ArrowLeft');
  expect((await at()).x).toBeLessThan(before.x);

  // a few seconds of play; the errors fixture fails the test on any error
  await page.waitForTimeout(2000);
  expect(await game.run(() => gameCrashed)).toBe(false);
});

test('hints are on with a button on a desktop, and off with no button on a touch screen', async ({
  game,
  isMobile,
}) => {
  await game.newGame();
  expect(
    await game.run(() => ({ touch: touchScreen.matches, hintsOn: viewer.hintsOn, buttonHidden: hintsBtn.hidden })),
  ).toEqual(
    isMobile
      ? { touch: true, hintsOn: false, buttonHidden: true }
      : { touch: false, hintsOn: true, buttonHidden: false },
  );
});

test('on a touch screen, an action button picks up the backpack', async ({ game, page, isMobile }) => {
  test.skip(!isMobile, 'touch screens only');
  await game.newGame();
  await game.run(() => Object.assign(player, { x: backpack.x, y: backpack.y + 14 }));
  const button = page.locator('#actions').getByRole('button', { name: 'Pick up your backpack' });
  await expect(button).toBeVisible();
  await game.press(button);
  await expect.poll(() => game.run(() => has('backpack'))).toBe(true);
});

test.describe('the touch joystick', () => {
  test.use({ hasTouch: true });

  test('a thumb dragged on the world walks the hero that way', async ({ game, page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chrome', 'drives real touches through Chromium');
    await game.at('leftHome');
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x, y) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const before = await game.run(() => player.x);
    await touch('touchStart', 400, 400);
    await touch('touchMove', 360, 400);
    await touch('touchMove', 330, 400);
    await expect(page.locator('#stick')).toBeVisible();
    await game.play(0.5);
    expect(await game.run(() => player.x)).toBeLessThan(before - 10);
    await touch('touchEnd');
    await expect(page.locator('#stick')).toBeHidden();
  });
});

test('a dialogue key in the address is taken out of it, and the start screen says how it went', async ({ page }) => {
  await page.goto('/#dialogue=hash-key');
  await page.waitForFunction(() => gameRunning);
  expect(new URL(page.url()).hash).toBe('');
  expect(await page.evaluate(() => localStorage.getItem('hw-dialogue-key'))).toBe('hash-key');
  await expect(page.locator('#dialogue-notice')).toBeVisible();

  await page.goto('/?dialogue=test-key');
  await page.waitForFunction(() => gameRunning);
  expect(new URL(page.url()).searchParams.has('dialogue')).toBe(false);
  expect(await page.evaluate(() => localStorage.getItem('hw-dialogue-key'))).toBe('test-key');
  await expect(page.locator('#dialogue-notice')).toBeVisible();
});

test('with a saved game the screen opens on CONTINUE, and NEW GAME leads to the hero cards and back', async ({
  game,
  page,
}) => {
  await game.at('leftHome');
  const name = await game.run(() => {
    saveGame();
    return player.name;
  });
  await page.goto('/');
  await page.waitForFunction(() => gameRunning);
  await expect(page.locator('#start-menu')).toBeVisible();
  await expect(page.locator('#start-pick')).toBeHidden();
  await expect(page.locator('#continue-name')).toHaveText(name.toUpperCase());
  await expect(page.locator('#continue-when')).toHaveText(/^DAY \d+ · (SPRING|SUMMER|AUTUMN|WINTER)$/);
  await expect(page.locator('#continue')).toBeFocused();

  await game.press(page.locator('#start-new'));
  await expect(page.locator('#start-pick')).toBeVisible();
  await game.press(page.locator('#start-pick-back'));
  await expect(page.locator('#start-menu')).toBeVisible();

  await game.press(page.locator('#continue'));
  await page.waitForFunction(() => started && !state.fade);
});

test('a new player starts at the hero cards, and can turn the sound off there', async ({ game, page }) => {
  await game.open();
  await expect(page.locator('#start-menu')).toBeHidden();
  await expect(page.locator('#start-pick-back')).toBeHidden();
  await expect(page.locator('#hero-name')).toBeFocused();
  await game.press(page.locator('#start-sound'));
  await expect(page.locator('#start-sound')).toHaveAttribute('aria-pressed', 'false');
  expect(await game.run(() => Sfx.muted)).toBe(true);
});

test('the village tune plays on the start screen and on into the game', async ({ game, page }) => {
  await game.open();
  expect(await game.run(() => Sfx.tune)).toBe('village');
  await page.fill('#hero-name', 'Tester');
  await page.click('#start-next');
  await page.click('#start-go');
  await page.waitForFunction(() => started && !state.fade);
  expect(await game.run(() => Sfx.tune)).toBe('village');
});
