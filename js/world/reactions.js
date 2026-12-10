// What happens to the things and animals an effect reaches. A dragon's breath (and, in time, a torch, a watering can
// or the rain) gives off effects rather than aiming at anything in particular, and each thing and animal it reaches
// reacts by the rows below, so one rule holds everywhere: whatever melts the snow off one tree melts it off every
// tree, and a new kind of thing, or of breath, is a row or two rather than a branch in every breath.
//
// The effects:
//   thaw     melts the snow off trees, and glacier ice; snow has to melt before anything under it can catch
//   heat     sets brambles and logs alight
//   flame    sets trees and bushes alight too
//   cold     snows over trees (from further off), puts out fires, freezes animals
//   wet      puts out fires, washes the snow off trees
//   douse    puts out fires
//   knock    knocks things over and shakes them, as a roar does
//   shatter  breaks glacier ice
//   push     bowls animals over
//   blast    breaks what it hits apart
//   cut      slices through, felling a tree whole, and through glacier ice
//   strike   kills small prey caught right where it lands
//   roast    ...and roasts it
//   sleep    lulls animals to sleep
//   charm    holds animals spellbound

import {
  alive,
  animals,
  blastApart,
  blowBack,
  burning,
  charm,
  cutThrough,
  douse,
  freeze,
  huntable,
  hurtAnimal,
  ignite,
  kindOf,
  knockOver,
  lull,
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
const ofKind =
  (...kinds) =>
  (o, k) =>
    kinds.includes(k);

// Each thing in reach takes the first row it matches whose effect is among those given; a row with `and` lets it go
// on down the list after.
const THINGS = [
  { on: 'cold', if: alight, do: douse },
  { on: 'cold', if: ofKind('tree'), do: snowOver },
  { on: 'wet', if: alight, do: douse },
  { on: 'wet', if: snowCovered, do: unsnow },
  { on: 'knock', if: snowCovered, do: unsnow, and: true },
  { on: 'knock', do: knockOver },
  { on: 'cut', if: snowCovered, do: unsnow, and: true },
  { on: 'cut', do: (o, k, x) => cutThrough(o, k, x) },
  { on: 'thaw', if: snowCovered, do: unsnow },
  { on: 'heat', if: ofKind('bramble', 'log'), do: (o) => ignite(o, rand() * 0.2) },
  { on: 'flame', if: ofKind('tree', 'bush'), do: (o) => ignite(o, rand() * 0.3, true) },
  { on: 'blast', do: blastApart },
];

// Frost reaches trees from further off than anything else, to snow over them.
const FARTHER = { cold: { tree: 1.6 } };

// Then, over everywhere in reach: fires put out, and glacier ice melted or broken.
const AREA = [
  {
    on: ['cold', 'wet', 'douse'],
    do(x, y, r) {
      for (const o of [...burning]) if (Math.hypot(o.x - x, o.y - y) < r) douse(o);
    },
  },
  { on: ['thaw', 'cut', 'shatter'], do: (x, y, r) => meltAt(x, y + 4, r) },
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
  { on: 'sleep', if: (a, d, r, wild) => wild && d < r, do: lull },
  { on: 'charm', if: (a, d, r, wild) => wild && d < r, do: charm },
];

// The effects in `does` land at (x, y), reaching `r` px: `push` px further for bowling animals over, and `scare` px
// further for sending them running (null for not at all).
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
    if (scare !== null && wild && d < r + scare && !(a.frozenT > 0)) startle(a);
  }
}
