// What happens to the things and animals an effect reaches. A dragon's breath (and, in time, a torch, a watering can
// or the rain) gives off effects rather than aiming at anything in particular: heat, flame, cold, wet, a knock, a
// push, a blast, a cut, a strike. Each thing and animal it reaches reacts by the rows below, so one rule holds
// everywhere: whatever melts snow off a tree here melts it off every tree, and a new kind of thing, or of breath,
// is a row or two rather than a branch in every breath.
//
// The effects:
//   heat    melts snow off a tree before anything else, sets brambles and logs alight, melts glacier ice
//   flame   sets trees and bushes alight too (heat alone only catches brambles and logs)
//   cold    snows over trees (from further off), puts out fires, freezes animals
//   wet     puts out fires, washes snow off trees
//   knock   knocks things over and shakes them, as a roar does; melts glacier ice
//   push    bowls animals over
//   blast   breaks what it hits apart
//   cut     slices through, felling a tree whole; melts glacier ice
//   strike  kills small prey caught right where it lands
//   roast   ...and roasts it

import {
  alive,
  animals,
  blastApart,
  blowBack,
  burning,
  cutThrough,
  douse,
  freeze,
  huntable,
  hurtAnimal,
  ignite,
  kindOf,
  knockOver,
  meltAt,
  prey,
  rand,
  snowOver,
  startle,
  state,
  unsnow,
} from '../game.js';

const snowCovered = (o) => o.snowy > 0;
const alight = (o) => o.burnT !== undefined;
export const kind =
  (...kinds) =>
  (o, k) =>
    kinds.includes(k);

// Each thing in reach takes the first row it matches whose effect is among those given; a row with `and` lets it go
// on down the list after.
const THINGS = [
  { on: 'cold', if: alight, do: douse },
  { on: 'cold', if: kind('tree'), do: snowOver },
  { on: 'wet', if: alight, do: douse },
  { on: 'wet', if: snowCovered, do: unsnow },
  { on: 'knock', if: snowCovered, do: unsnow, and: true },
  { on: 'knock', do: knockOver },
  { on: 'cut', if: snowCovered, do: unsnow, and: true },
  { on: 'cut', do: (o, k, x) => cutThrough(o, k, x) },
  // the snow has to melt off before anything can catch
  { on: 'heat', if: snowCovered, do: unsnow },
  { on: 'heat', if: kind('bramble', 'log'), do: (o) => ignite(o, rand() * 0.2) },
  { on: 'flame', if: kind('tree', 'bush'), do: (o) => ignite(o, rand() * 0.3, true) },
  { on: 'blast', do: blastApart },
];

// Frost reaches trees from further off than anything else, to snow over them.
const FARTHER = { cold: { tree: 1.6 } };

// Then, over everywhere in reach: fires put out, or the glacier ice melted.
const AREA = [
  {
    on: ['cold', 'wet'],
    do(x, y, r) {
      for (const o of [...burning]) if (Math.hypot(o.x - x, o.y - y) < r) douse(o);
    },
  },
  { on: ['heat', 'knock', 'cut', 'blast'], do: (x, y, r) => meltAt(x, y + 4, r) },
];

// Small prey this close to where a strike lands is killed outright.
const STRIKE_REACH = 18;

// Each animal takes the first row it matches; then every wild one in reach that isn't frozen stock-still runs off.
const ANIMALS = [
  { on: 'cold', if: (a, d, r, wild) => wild && d < r, do: freeze },
  { on: 'push', if: (a, d, r, wild, o) => wild && d < r + o.push, do: (a, x, y) => blowBack(a, x, y) },
  {
    on: 'strike',
    if: (a, d) => d < STRIKE_REACH && huntable(a),
    do(a, x, y, does) {
      if (does.includes('roast')) a.roasted = true;
      hurtAnimal(a, 99);
    },
  },
];

// The effects in `does` land at (x, y), reaching `r` px. `push` px more for bowling animals over, and `scare` px
// more for startling them.
export function applyEffects(does, x, y, r, { push = 0, scare = 50 } = {}) {
  const has = (on) => does.includes(on);
  for (const o of state.hittables) {
    const k = kindOf(o);
    const reach = r * Math.max(1, ...does.map((on) => FARTHER[on]?.[k] || 1));
    if (!k || Math.hypot(o.x - x, o.y - 4 - y) > reach) continue;
    for (const row of THINGS) {
      if (!has(row.on) || (row.if && !row.if(o, k))) continue;
      row.do(o, k, x);
      if (!row.and) break;
    }
  }
  for (const row of AREA) if (row.on.some(has)) row.do(x, y, r);
  for (const a of [...prey()]) {
    if (!alive(a)) continue;
    const d = Math.hypot(a.x - x, a.y - y);
    const wild = animals.includes(a);
    const row = ANIMALS.find((w) => has(w.on));
    if (row && row.if(a, d, r, wild, { push })) row.do(a, x, y, does);
    if (wild && d < r + scare && !(a.frozenT > 0)) startle(a);
  }
}
