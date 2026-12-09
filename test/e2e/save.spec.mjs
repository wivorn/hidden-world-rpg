import { test, expect } from './game.mjs';

// A save, continued, saves the same again: everything in it comes back as it was. Continued with the game's frames
// held, so nothing moves on between loading the save and saving it again.

// a dragon following the player is put down beside them, wherever it was
const settled = (save) => ({
  ...save,
  dragons: save.dragons.map(({ x, y, ...d }) => (d.follower ? d : { ...d, x, y })),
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
