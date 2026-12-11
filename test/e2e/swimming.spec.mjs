import { test, expect } from './game.mjs';

// Getting into the water on foot (wadeIn in js/world/chunks.js).

// Stands the player on a tile of `kind` with water on the side of it `key` walks to, and holds the key; then, if
// they're swimming, the key back the other way. Says what became of them each time. `at` narrows down which water.
const walkIn = (game, kind, key, at = 'any') =>
  game.run(
    ({ kind, key, at }) => {
      loop.update = () => {};
      let hopped = false;
      const [dx, dy] = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[key];
      const back = { ArrowRight: 'ArrowLeft', ArrowLeft: 'ArrowRight', ArrowDown: 'ArrowUp', ArrowUp: 'ArrowDown' }[
        key
      ];
      // holds a key till they're in the water, or out of it; true if they get there within three seconds
      const hold = (code, swimming) => {
        keys.add(code);
        for (let t = 0; t < 3 && player.swimming !== swimming; t += MAX_STEP) {
          update(MAX_STEP);
          hopped ||= !!state.hop;
        }
        keys.delete(code);
        return player.swimming === swimming;
      };
      for (let y = 4; y < MAP_H - 4; y++) {
        for (let x = 4; x < MAP_W - 4; x++) {
          if (tileAt(x, y) !== T[kind]) continue;
          // two tiles of it to stand on, and two of water beyond
          const ok = [-1, 0].every((k) => tileAt(x + dx * k, y + dy * k) === T[kind]);
          const wet = [1, 2].every((k) => isWet(tileAt(x + dx * k, y + dy * k)) && !isReef(x + dx * k, y + dy * k));
          const rough = isRapids(x + dx, y + dy);
          const drop = heightAt(x, y) - heightAt(x + dx, y + dy);
          if (!ok || !wet || rough !== (at === 'rapids') || drop > 1 !== (at === 'cliff')) continue;
          const [px, py] = [(x + 0.5) * TILE, (y + 0.7) * TILE];
          if (blocked(px - 5, py - 4, px + 5, py, player)) continue;
          Object.assign(player, { x: px, y: py, swimming: false });
          const swam = hold(key, true);
          return { swam, hopped, out: swam && hold(back, false) };
        }
      }
      return null;
    },
    { kind, key, at },
  );

test('walking off a beach or a bank hops into the water to swim, and walking back is getting out', async ({ game }) => {
  await game.at('leftHome');
  for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'])
    expect([key, await walkIn(game, 'SAND', key)]).toEqual([key, { swam: true, hopped: true, out: true }]);
  expect(await walkIn(game, 'GRASS', 'ArrowUp')).toEqual({ swam: true, hopped: true, out: true });
  expect(await walkIn(game, 'MUD', 'ArrowRight')).toEqual({ swam: true, hopped: true, out: true });
});

test('it takes a jump to go in off a jetty or a high cliff, or into rapids', async ({ game }) => {
  await game.at('leftHome');
  expect(await walkIn(game, 'WOOD', 'ArrowRight')).toEqual({ swam: false, hopped: false, out: false });
  expect(await walkIn(game, 'SNOW', 'ArrowUp', 'cliff')).toEqual({ swam: false, hopped: false, out: false });
  expect(await walkIn(game, 'GRASS', 'ArrowUp', 'rapids')).toEqual({ swam: false, hopped: false, out: false });
});
