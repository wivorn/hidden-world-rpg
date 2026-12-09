import { test as base, expect } from '@playwright/test';

// js/boot.js puts the game's names on window, so code passed to `game.run()` can read and call them (`player`, `bag`,
// `beginGame()`). Only exported names are there: scripts/imports.mjs keeps exported every name a test here uses.
class Game {
  constructor(page) {
    this.page = page;
  }

  run(fn, arg) {
    return this.page.evaluate(fn, arg);
  }

  // The start screen, with the game loop running. Each test has its own browser context, so storage starts empty.
  async open() {
    await this.page.goto('/');
    await this.page.waitForFunction(() => gameRunning);
  }

  // A new game through the start screen, as a player would start one: a hero and a name, NEXT, then START with the
  // look as it comes.
  async newGame(name = 'Tester') {
    await this.open();
    await this.page.fill('#hero-name', name);
    await this.page.click('#start-next');
    await this.page.click('#start-go');
    await expect(this.page.locator('#start')).toHaveCount(0);
    // SPACE does nothing until the fade in from the start screen is over
    await this.page.waitForFunction(() => !state.fade);
  }

  // A new game at a story point from the dev console (js/dev/dev.js), past the start screen: 'newGame', 'leftHome',
  // 'firstDragon'. The dev console's commands are then there too, as `dev` in code passed to run().
  async at(point) {
    await this.page.goto(`/?dev&at=${point}`);
    await this.page.waitForFunction(() => gameRunning && started && !state.fade);
  }

  // Plays `seconds` of game time at once, in the loop's own steps, for a test waiting on something timed (a line
  // scheduled a few seconds on). Waiting for the frames instead is slow and flaky on a slow machine, where a frame
  // moves the game at most a twentieth of a second.
  play(seconds) {
    return this.run((s) => {
      for (let t = 0; t < s; t += MAX_STEP) update(MAX_STEP);
    }, seconds);
  }

  // Plays the game on until `fn()` (run in the page) is true, for at most `seconds` of game time; returns its last value.
  playUntil(fn, seconds = 30) {
    return this.run(
      ({ src, s }) => {
        const done = (0, eval)(src);
        for (let t = 0; t < s && !done(); t += MAX_STEP) update(MAX_STEP);
        return done();
      },
      { src: String(fn), s: seconds },
    );
  }

  // Click on a desktop, tap on a touch screen: taps go through the page's own touch handling.
  async press(locator) {
    const touch = await this.run(() => touchScreen.matches);
    await (touch ? locator.tap() : locator.click());
  }
}

export const test = base.extend({
  // Any error in the page fails the test, unless the test said to expect it.
  errors: [
    async ({ page }, use) => {
      const seen = [];
      const expected = [];
      page.on('pageerror', (e) => seen.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') seen.push(m.text());
      });
      await use({ expect: (re) => expected.push(re), seen });
      expect(
        seen.filter((text) => !expected.some((re) => re.test(text))),
        'errors in the page',
      ).toEqual([]);
    },
    { auto: true },
  ],

  game: async ({ page }, use) => {
    await use(new Game(page));
  },
});

export { expect };
