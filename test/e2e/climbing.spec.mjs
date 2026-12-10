import { test, expect } from './game.mjs';

// Getting between heights (js/world/mountain.js): nobody stands across the end of a ledge, but a slope one level up or
// down, or steps, can be walked; mountain rock can be climbed by hand, and every other cliff takes a ladder or a hook,
// though anyone can hop down a low one.

test('walking stops at the end of a ledge, but goes up and down slopes and steps', async ({ game }) => {
  await game.at('leftHome');
  const edges = await game.run(() => {
    // a box straddling the line between two tiles, east-west or north-south
    const across = (x, y, east) =>
      east
        ? acrossLevels((x + 1) * TILE - 5, y * TILE + 6, (x + 1) * TILE + 5, y * TILE + 10)
        : acrossLevels(x * TILE + 3, (y + 1) * TILE - 2, x * TILE + 13, (y + 1) * TILE + 2);
    const find = (fits) => {
      for (let i = 0; i < MAP_W * MAP_H; i++) if (fits(i)) return [i % MAP_W, Math.floor(i / MAP_W)];
      return null;
    };
    const ledgeEnd = find(
      (i) =>
        isLand(map[i]) &&
        isLand(map[i + 1]) &&
        tier[i] > 1 &&
        tier[i + 1] === tier[i] - 1 &&
        !splitAt(i % MAP_W, Math.floor(i / MAP_W)),
    );
    const jetty = find(
      (i) => map[i] === T.SAND && map[i + MAP_W] === T.WOOD && tileHeight[i] !== tileHeight[i + MAP_W],
    );
    const hawk = isle('hawk');
    return {
      ledgeEnd: across(...ledgeEnd, true),
      scree: across(hawk.x + HAWK.low[1], hawk.y + HAWK.scree - 1, true),
      jetty: across(...jetty, false),
      stairs: across(OX + 36, OY + 42, false),
    };
  });
  expect(edges).toEqual({ ledgeEnd: true, scree: false, jetty: false, stairs: false });
});

test('only mountain rock is climbed by hand; any low cliff can be hopped down', async ({ game }) => {
  await game.at('leftHome');
  const climbs = await game.run(() => {
    const standAt = (x, y, dir) => Object.assign(player, { x, y, dir });
    // the foot of the pass's first climb up the mountain
    const f = flights.find((fl) => fl.k === 1);
    standAt((f.x + 1) * TILE, (f.y + 2) * TILE + 4, 'up');
    const mountain = !!faceClimb();
    // the face below the great hall's terrace, anywhere there's room at its foot and its top
    let shelf = null;
    for (let x = OX + 40; x < OX + 130 && !shelf; x++) {
      standAt((x + 0.5) * TILE, (OY + 45) * TILE + 4, 'up');
      const c = cliffAhead();
      if (c) shelf = { rows: c.k, climb: !!faceClimb(), hint: obstacleHint() };
    }
    standAt(player.x, shelf ? (OY + 42) * TILE + 12 : player.y, 'down');
    return { mountain, ...shelf, hopDown: !!ledgeDrop() };
  });
  expect(climbs).toMatchObject({ mountain: true, rows: 2, climb: false, hopDown: true });
  expect(climbs.hint).toContain('ladder');
});
