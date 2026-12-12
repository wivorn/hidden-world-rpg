import { test, expect } from './game.mjs';

// The journal's Friends and Discoveries pages (js/story/journal.js): the villagers the player has met with a heart for
// each of five they like them, and what they've found out, each told once in a toast; nothing not yet found shows.

test('a first discovery is told once and listed, and nothing not found yet shows', async ({ game, page }) => {
  await game.at('leftHome');
  const found = await game.run(() => {
    loop.update = () => {};
    state.indoors = null;
    Object.assign(player, { x: 60 * 16, y: 60 * 16 });
    moment('metalArc', player.x + 30, player.y);
    moment('metalArc', player.x + 30, player.y);
    // too far off to be the player's doing
    moment('rainbow', player.x + 900, player.y);
    return { ...journal.found };
  });
  expect(Object.keys(found)).toEqual(['metalArc']);
  await page.waitForFunction(
    () => /Lightning runs through metal/.test(document.getElementById('toast').textContent),
    null,
    {
      timeout: 20000,
    },
  );
  await game.run(() => toggleJournal(true));
  await page.locator('#journal-tab-found').click();
  await expect(page.locator('#journal-tab-found')).toHaveText('DISCOVERIES (1)');
  await expect(page.locator('#journal-list li')).toHaveText([
    'Lightning runs through metal, from one piece to the next.',
  ]);
  expect(await game.run(() => snapshot().player.journal.found)).toEqual(found);
});

test('the Friends page shows each villager met with their hearts, but not Mom', async ({ game, page }) => {
  await game.at('leftHome');
  await game.run(() => {
    for (const n of npcs) n.met = false;
    const baker = npcs.find((n) => n.look.id === 'baker');
    Object.assign(baker, { met: true, friend: 65 });
    mom.met = true;
    toggleJournal(true);
  });
  await page.locator('#journal-tab-friends').click();
  await expect(page.locator('#journal-tab-friends')).toHaveText('FRIENDS (1)');
  await expect(page.locator('#journal-list h3')).toHaveText(['The baker']);
  await expect(page.locator('#journal-list .hearts')).toHaveAttribute('aria-label', '3 of 5 hearts');
  // the arrow keys go on round the tabs
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#journal-tab-found')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#journal-tab-open')).toHaveAttribute('aria-selected', 'true');
});
