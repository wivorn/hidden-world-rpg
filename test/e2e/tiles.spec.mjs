import { test, expect } from './game.mjs';

// Every kind of ground is whole: a row of TILE_KINDS with a name and a material (js/world/layers.js), a look and a
// colour on the map (TILE_LOOKS in js/world/tiles.js) unless it's only ever drawn with a room, and every kind a rule
// turns it into lasts a while (LASTS in js/world/reactions.js). Adding a kind of ground and forgetting a part of it
// fails here.

test('every kind of ground has a row, a name, a material, a look and a map colour, and its rules make sense', async ({
  game,
}) => {
  await game.at('leftHome');
  const problems = await game.run(() => {
    const found = [];
    const changesInto = new Set();
    for (const [id, t] of Object.entries(T)) {
      const k = tileKind(t);
      if (!k) {
        found.push(`${id}: no row in TILE_KINDS`);
        continue;
      }
      if (!k.name) found.push(`${id}: no name`);
      if (!MATERIALS[k.material]) found.push(`${id}: no material, or one that isn't in MATERIALS`);
      if (!k.indoor && !hasLook(t)) found.push(`${id}: no look in TILE_LOOKS`);
      if (!k.indoor && typeof mapColor(t, 0) !== 'string') found.push(`${id}: no map colour`);
      for (const rule of ['wetTo', 'cools']) {
        if (k[rule] === undefined) continue;
        if (!tileKind(k[rule])) found.push(`${id}: ${rule} isn't a kind of ground`);
        changesInto.add(k[rule]);
      }
      if (k.chars) changesInto.add(T.SCORCHED);
      if (k.freezes) changesInto.add(T.ICE);
    }
    for (const t of changesInto)
      if (!LASTS[t]) found.push(`${Object.keys(T).find((id) => T[id] === t)}: no time in LASTS for how long it lasts`);
    return found;
  });
  expect(problems).toEqual([]);
});
