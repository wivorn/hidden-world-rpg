import { test, expect } from './game.mjs';

// How much each villager likes the player (js/npcs/friendship.js): it grows with a chat a day, gifts, help and
// wonders they see; mischief to their things takes some, and it comes back over the next mornings.

// The baker outdoors with the player beside them, the game's frames held so nobody wanders off.
async function byTheBaker(game) {
  await game.at('leftHome');
  await game.run(() => {
    loop.update = () => {};
    state.indoors = null;
    const b = npcs.find((n) => n.look.id === 'baker');
    b.inside = null;
    Object.assign(b, { x: 60 * 16, y: 60 * 16, home: { x: 60 * 16, y: 60 * 16 }, job: null, talkT: 0 });
    Object.assign(b, { friend: undefined, hurt: 0, chatDay: undefined, warmedBy: {}, saw: [] });
    Object.assign(player, { x: b.x - 20, y: b.y });
    window.bakerNow = () => ({ points: friendPoints(b), hearts: hearts(b), emote: b.emote });
  });
}

test('mischief to a villager’s things costs a little friendship, and it heals over the mornings', async ({ game }) => {
  await byTheBaker(game);
  const points = await game.run(() => {
    const b = npcs.find((n) => n.look.id === 'baker');
    const start = friendPoints(b);
    moment('burn', b.x + 20, b.y);
    const after = friendPoints(b);
    const mornings = [];
    for (let d = 0; d < 3; d++) {
      emitEvent('morning', { atHome: true });
      mornings.push(friendPoints(b));
    }
    return { start, after, mornings };
  });
  expect(points).toEqual({ start: 20, after: 12, mornings: [16, 20, 20] });
});

test('a chat a day, and a wonder seen, warm a villager once each a day', async ({ game }) => {
  await byTheBaker(game);
  const points = await game.run(() => {
    const b = npcs.find((n) => n.look.id === 'baker');
    talk();
    talk();
    const chatted = friendPoints(b);
    moment('rainbow', b.x - 10, b.y);
    moment('rainbow', b.x - 10, b.y);
    const wondered = friendPoints(b);
    state.dayCount++;
    talk();
    return { chatted, wondered, nextDay: friendPoints(b), met: b.met };
  });
  expect(points).toEqual({ chatted: 22, wondered: 25, nextDay: 27, met: true });
});

test('holding out a gift and pressing SPACE gives it; a loved one counts most, once a day', async ({ game, page }) => {
  await byTheBaker(game);
  const prompt = await game.run(() => {
    give('apple', 3);
    carryItem('apple');
    return interactionPrompt();
  });
  expect(prompt).toMatch(/^SPACE {2}Give the apple to the baker/);
  await page.keyboard.press('Space');
  const first = await game.run(() => ({ ...bakerNow(), apples: bag.apple }));
  expect(first).toEqual({ points: 28, hearts: 1, emote: 'heart', apples: 2 });
  await page.keyboard.press('Space');
  expect(await game.run(() => [bakerNow().points, bag.apple])).toEqual([28, 1]);
});

test('a heart more shows over their head and says so', async ({ game, page }) => {
  await byTheBaker(game);
  const shown = await game.run(() => {
    const b = npcs.find((n) => n.look.id === 'baker');
    b.friend = 38;
    befriend(b, 3);
    return bakerNow();
  });
  expect(shown).toMatchObject({ hearts: 2, emote: 'heart' });
  // after any toasts already waiting
  await page.waitForFunction(
    () => /The baker likes you more/.test(document.getElementById('toast').textContent),
    null,
    {
      timeout: 20000,
    },
  );
});

test('quest steps done for a villager warm them, and friendship is kept in the save', async ({ game }) => {
  await byTheBaker(game);
  const kept = await game.run(() => {
    const smith = npcs.find((n) => n.look.id === 'smith');
    smith.friend = 20;
    emitEvent('questStep', { quest: 'axe', step: 'axe' });
    const saved = JSON.parse(JSON.stringify(snapshot()));
    return [friendPoints(smith), saved.player.npcs[npcs.indexOf(smith)].friend];
  });
  expect(kept).toEqual([30, 30]);
});

test('Mom loves you whatever you do', async ({ game }) => {
  await game.at('leftHome');
  const momHearts = await game.run(() => {
    befriend(mom, -50);
    return hearts(mom);
  });
  expect(momHearts).toBe(5);
});
