import { test, expect } from './game.mjs';

// Villagers who see what the player does (js/npcs/witness.js): they react on the spot, grumble at mischief done to
// their own things, and bring up what they saw the next time the player talks to them.

// The carpenter at their workbench with the player beside them, the game's frames held so nobody wanders off.
async function byTheCarpenter(game) {
  await game.at('leftHome');
  await game.run(() => {
    loop.update = () => {};
    const c = npcs.find((n) => n.look.id === 'carpenter');
    Object.assign(c, { x: c.job.station.x, y: c.job.station.y, emote: null, emoteT: 0, talkT: 0, saw: [] });
    c.remarkedAt = undefined;
    Object.assign(player, { x: c.x - 40, y: c.y });
    state.indoors = null;
    // what the carpenter shows, says and remembers
    window.carpenterNow = () => ({
      emote: c.emote,
      said: c.talkT > 0 ? c.bubble.textContent : null,
      saw: c.saw.map((s) => s.kind + ':' + s.tone),
    });
  });
}

test('mischief by a villager’s workbench gets a grumble, and they bring it up later', async ({ game }) => {
  await byTheCarpenter(game);
  const seen = await game.run(() => {
    const c = npcs.find((n) => n.look.id === 'carpenter');
    moment('burn', c.x + 20, c.y);
    return carpenterNow();
  });
  expect(seen.emote).toBe('angry');
  expect(seen.said).toBe('Mind my timber! That took years to season.');
  expect(seen.saw).toEqual(['burn:mischief']);
  const recall = await game.run(() => {
    const c = npcs.find((n) => n.look.id === 'carpenter');
    return [nextLine(c), nextLine(c)];
  });
  expect(recall[0]).toMatch(/^Somebody was setting things alight earlier, right by my place/);
  expect(recall[1]).not.toMatch(/setting things alight/);
});

test('a wonder far from anyone’s things: they look, one says so, and not again for a while', async ({ game }) => {
  await byTheCarpenter(game);
  const seen = await game.run(() => {
    const c = npcs.find((n) => n.look.id === 'carpenter');
    moment('rainbow', c.x - 20, c.y);
    const first = c.talkT > 0 ? c.bubble.textContent : null;
    c.talkT = 0;
    moment('metalArc', c.x - 20, c.y);
    return { first, emote: c.emote, again: c.talkT > 0, tones: c.saw.map((s) => s.tone) };
  });
  expect(seen.first).toMatch(/rainbow|colours/i);
  expect(seen.emote).toBe('exclaim');
  expect(seen.again).toBe(false);
  expect(seen.tones).toEqual(['wonder', 'wonder']);
});

test('nobody minds what they could not see', async ({ game }) => {
  await byTheCarpenter(game);
  const seen = await game.run(() => {
    const c = npcs.find((n) => n.look.id === 'carpenter');
    // too far from the carpenter, and then too far from the player to be their doing
    moment('burn', c.x + 400, c.y);
    player.x = c.x + 600;
    moment('burn', c.x + 20, c.y);
    // the rain wetting the ground is nobody's doing
    player.x = c.x - 40;
    hushMoments(() => moment('mud', c.x + 20, c.y));
    return carpenterNow();
  });
  expect(seen).toEqual({ emote: null, said: null, saw: [] });
});

test('a sighting is forgotten after a few days, and kept in the save till then', async ({ game }) => {
  await byTheCarpenter(game);
  const kept = await game.run(() => {
    const c = npcs.find((n) => n.look.id === 'carpenter');
    moment('putOut', c.x - 20, c.y);
    const saved = JSON.parse(JSON.stringify(snapshot()));
    c.saw = [];
    loadWorld(saved.world);
    const back = c.saw.map((s) => s.kind);
    state.dayCount += 3;
    return { back, later: nextLine(c) };
  });
  expect(kept.back).toEqual(['putOut']);
  expect(kept.later).not.toMatch(/putting that fire out/);
});

test('setting a thing alight beside a villager is seen', async ({ game }) => {
  await byTheCarpenter(game);
  const seen = await game.run(() => {
    const c = npcs.find((n) => n.look.id === 'carpenter');
    const tree = objects.find((o) => likeOf(o).burns && Math.hypot(o.x - c.x, o.y - c.y) < 600);
    Object.assign(c, { x: tree.x + 60, y: tree.y });
    Object.assign(player, { x: tree.x - 60, y: tree.y });
    ignite(tree, 0, true);
    return c.saw.map((s) => s.kind);
  });
  expect(seen).toEqual(['burn']);
});

test('every villager’s lines are for moments that happen, and every moment can be brought up', async ({ game }) => {
  await game.at('leftHome');
  const wrong = await game.run(() => {
    const kinds = Object.keys(MOMENTS);
    const looks = npcs.map((n) => n.look.id);
    return [
      ...Object.keys(WITNESS_LINES).filter((k) => !kinds.includes(k)),
      ...Object.keys(VILLAGER_LINES).filter((id) => !looks.includes(id)),
      ...Object.values(VILLAGER_LINES).flatMap((lines) => Object.keys(lines).filter((k) => !kinds.includes(k))),
      ...kinds.filter((k) => !RECALLS[k] && k !== 'puddle'),
      ...kinds.filter((k) => MOMENTS[k].discovery && !DISCOVERIES[MOMENTS[k].discovery]),
    ];
  });
  expect(wrong).toEqual([]);
});
