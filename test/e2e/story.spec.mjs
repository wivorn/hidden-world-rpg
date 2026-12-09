import { test, expect } from './game.mjs';

test("Mom's reminder about the backpack starts the quest, and its tag never shows", async ({ game }) => {
  await game.newGame();
  expect(await game.run(() => story.momBag)).toBe(0);
  // "Don't forget your backpack" comes a few seconds after the good morning, on game time
  await expect.poll(() => game.run(() => story.momBag), { timeout: 10_000 }).toBe(1);
  expect(await game.run(() => ({ quest: !!journal.started.backpack, said: mom.bubble.textContent }))).toEqual({
    quest: true,
    said: "Don't forget your backpack when you go out!",
  });
});

test("the smith's crafting tip only counts if the player is close enough to hear it", async ({ game }) => {
  await game.at('leftHome');
  const tip = () =>
    game.run(() => {
      const smith = npcs.find((n) => n.look.id === 'smith');
      npcSay(
        smith,
        smith.lines.find((l) => l.includes('{set:craftTold}')),
      );
      return { told: story.craftTold, said: smith.bubble.textContent.includes('{') };
    });
  expect(await tip()).toEqual({ told: 0, said: false });
  await game.run(() => {
    const smith = npcs.find((n) => n.look.id === 'smith');
    Object.assign(player, standSpotNear(player, smith.x, smith.y + 14));
  });
  expect(await tip()).toEqual({ told: 1, said: false });
});

test('a live reply from Mom about the axe starts that quest, as her scripted lines do', async ({ game }) => {
  await game.newGame();
  await game.run(() => npcSay(mom, 'You should ask the smith to make you an axe, love.', true));
  expect(await game.run(() => story.momAxe)).toBe(1);
  await expect.poll(() => game.run(() => !!journal.started.axe)).toBe(true);
});

test('story flags are kept in the save', async ({ game, page }) => {
  await game.at('leftHome');
  await game.run(() => {
    setStoryFlag('torSeen');
    saveGame();
  });
  await page.goto('/');
  await page.click('#continue');
  await page.waitForFunction(() => started && !state.fade);
  expect(await game.run(() => ({ torSeen: story.torSeen, ottar: story.ottarSeen }))).toEqual({ torSeen: 1, ottar: 0 });
});
