// What happens to the things, animals and ground an effect reaches. A dragon's breath (or a torch, or a watering can)
// gives off effects rather than aiming at anything in particular, and each thing and animal it reaches
// reacts by the rows below, so one rule holds everywhere: whatever melts the snow off one tree melts it off every
// tree, and a new kind of thing, or of breath, is a row or two rather than a branch in every breath.
//
// The effects:
//   thaw     melts the snow off trees, glacier ice, and ice on the ground, to puddles; snow has to melt before what's under it can catch
//   heat     sets brambles and logs alight
//   flame    sets trees and bushes alight too; chars grass, dries mud, melts through crusted lava
//   cold     snows over trees (from further off), puts out fires (burning grass too), freezes animals, the ground and
//            water, and crusts lava over
//   wet      puts out fires (burning grass too), washes the snow off trees, turns dirt and ash to mud, leaves puddles
//            on other ground, ices snow over, crusts lava over and brings burnt grass back
//   douse    puts out fires (burning grass too)
//   knock    knocks things over and shakes them, as a roar does
//   shatter  breaks glacier ice
//   push     bowls animals over
//   blast    breaks what it hits apart
//   cut      slices through, felling a tree whole, and through glacier ice
//   strike   kills small prey caught right where it lands, and cooks it
//   sleep    lulls animals to sleep
//   charm    holds animals spellbound

import {
  MAP_H,
  MAP_W,
  Sfx,
  T,
  TILE,
  alive,
  animals,
  blastApart,
  blowBack,
  boxDist,
  burning,
  catchesFire,
  changeGround,
  changedTo,
  charm,
  chars,
  cutThrough,
  douse,
  earshot,
  freeze,
  freezes,
  groundChanges,
  holdsPuddle,
  huntable,
  hurryBack,
  hurtAnimal,
  ignite,
  kindOf,
  knockOver,
  lull,
  map,
  marks,
  meltAt,
  meltIce,
  objects,
  particles,
  pourPuddle,
  prey,
  putOutGrass,
  rand,
  shipObj,
  snowOver,
  solidAt,
  standingIce,
  startle,
  state,
  tileAhead,
  unsnow,
} from '../game.js';

const snowCovered = (o) => o.snowy > 0;
const alight = (o) => o.burnT !== undefined;
const ofKind =
  (...kinds) =>
  (o, k) =>
    kinds.includes(k);
// what a thing is called in a prompt, by its kind
const NAMES = { tree: 'tree', bush: 'bush', bramble: 'brambles', log: 'log' };

// Each thing in reach takes the first row it matches whose effect is among those given; a row with `and` lets it go
// on down the list after. `say` is what a tool held to the thing would do, for the prompt (see toolTarget).
const THINGS = [
  { on: 'cold', if: alight, do: douse, say: () => 'Put out the fire' },
  { on: 'cold', if: ofKind('tree'), do: snowOver },
  { on: 'wet', if: alight, do: douse, say: () => 'Put out the fire' },
  { on: 'wet', if: snowCovered, do: unsnow, say: (o, k) => `Wash the snow off the ${NAMES[k]}` },
  { on: 'knock', if: snowCovered, do: unsnow, and: true },
  { on: 'knock', do: knockOver },
  { on: 'cut', if: snowCovered, do: unsnow, and: true },
  { on: 'cut', do: (o, k, x) => cutThrough(o, k, x) },
  { on: 'thaw', if: snowCovered, do: unsnow, say: (o, k) => `Melt the snow off the ${NAMES[k]}` },
  {
    on: 'heat',
    if: ofKind('bramble', 'log'),
    do: (o) => ignite(o, rand() * 0.2),
    say: (o, k) => (alight(o) ? null : `Set the ${NAMES[k]} alight`),
  },
  { on: 'flame', if: ofKind('tree', 'bush'), do: (o) => ignite(o, rand() * 0.3, true) },
  { on: 'blast', do: blastApart },
];

// Frost reaches trees from further off than anything else, to snow over them.
const FARTHER = { cold: { tree: 1.6 } };

// Then, over everywhere in reach: fires put out, burning grass and all, and glacier ice melted or broken. A row's
// `targets` are what a tool can be held to for it, and `say` what it would do.
const AREA = [
  {
    on: ['cold', 'wet', 'douse'],
    do(x, y, r) {
      for (const o of [...burning]) if (Math.hypot(o.x - x, o.y - y) < r) douse(o);
      putOutGrass(x, y, r);
    },
  },
  {
    on: ['thaw', 'cut', 'shatter'],
    do: (x, y, r) => meltAt(x, y + 4, r),
    targets: () => standingIce(),
    say: 'Melt the ice',
  },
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
    do(a) {
      a.roasted = true;
      hurtAnimal(a, 99);
    },
  },
  { on: 'sleep', if: (a, d, r, wild) => wild && d < r, do: lull },
  { on: 'charm', if: (a, d, r, wild) => wild && d < r, do: charm },
];

// The ground: each tile in reach takes the first row whose effect is among those given and that fits it. Most of it
// changes back after a while (js/world/ground.js). `say` is what a tool giving off the effect would do, for the prompt
// (see groundTarget).
const ICE_TIME = 25;
const CRUST_TIME = 12;
const MUD_TIME = 40;
const SCORCH_TIME = 60;
const WASHED_TIME = 5;
// frost near the ship doesn't freeze her in
const atShip = (tx, ty) => shipObj && Math.hypot(shipObj.x - (tx + 0.5) * TILE, shipObj.y - (ty + 0.5) * TILE) < 40;
const GROUND = [
  { on: 'cold', if: (t, i) => changedTo(i, T.ICE), do: (i) => changeGround(i, T.ICE, ICE_TIME) },
  { on: 'cold', if: (t) => t === T.LAVA, do: (i) => changeGround(i, T.CRUST, CRUST_TIME) },
  {
    on: 'cold',
    if: (t, i, tx, ty) => freezes(t) && !(t === T.WATER && atShip(tx, ty)),
    do: (i) => changeGround(i, T.ICE, ICE_TIME + rand() * 8),
  },
  { on: 'wet', if: (t) => t === T.LAVA, do: (i) => changeGround(i, T.CRUST, CRUST_TIME), say: 'Cool the lava' },
  {
    on: 'wet',
    if: (t) => t === T.DIRT,
    do: (i) => changeGround(i, T.MUD, MUD_TIME + rand() * 20),
    say: 'Wet the dirt',
  },
  {
    on: 'wet',
    if: (t) => t === T.ASH,
    do(i) {
      hissAt(i);
      changeGround(i, T.MUD, MUD_TIME + rand() * 20);
    },
    say: 'Cool the ash',
  },
  // more water keeps mud from drying out
  { on: 'wet', if: (t, i) => changedTo(i, T.MUD), do: (i) => changeGround(i, T.MUD, MUD_TIME + rand() * 20) },
  {
    on: 'wet',
    if: (t) => t === T.SNOW,
    do: (i) => changeGround(i, T.ICE, ICE_TIME + rand() * 8),
    say: 'Ice over the snow',
  },
  { on: 'wet', if: (t, i) => holdsPuddle(i), do: pourPuddle },
  // a good soaking brings burnt grass back
  { on: 'wet', if: (t) => t === T.SCORCHED, do: (i) => regrowSoon(i), say: 'Water the burnt grass' },
  { on: 'thaw', if: (t) => t === T.ICE, do: meltIce, say: 'Melt the ice' },
  // fire dries out mud, and melts through crust
  { on: 'flame', if: (t, i) => changedTo(i, T.MUD) || changedTo(i, T.CRUST), do: hurryBack },
  {
    on: 'flame',
    if: (t, i) => chars(t) && catchesFire(i),
    do: (i) => changeGround(i, T.SCORCHED, SCORCH_TIME + rand() * 30),
    say: 'Burn the grass',
  },
];

// Steam off hot ash, and one hiss for all of it wetted at once.
let hissedAt = -1;
function hissAt(i) {
  const [x, y] = [((i % MAP_W) + 0.5) * TILE, (Math.floor(i / MAP_W) + 0.5) * TILE];
  if (Math.abs(state.time - hissedAt) > 0.3) {
    hissedAt = state.time;
    Sfx.hiss(0.6 * earshot(x, y));
  }
  for (let k = 0; k < 3; k++)
    particles.push({
      type: 'steam',
      x: x + (rand() - 0.5) * 12,
      y: y - 2,
      vx: (rand() - 0.5) * 8,
      vy: -14 - rand() * 10,
      life: 0,
      max: 0.9 + rand() * 0.5,
    });
}

function regrowSoon(i) {
  const c = groundChanges.get(i);
  if (c) c.left = Math.min(c.left, WASHED_TIME);
}

const groundRow = (does, i, tx, ty) => GROUND.find((row) => does.includes(row.on) && row.if(map[i], i, tx, ty));

// What a tool giving off `does` would do to the ground just ahead of the player: where, and the words for what (`say`),
// or null. Not under anything standing there.
export function groundTarget(does) {
  if (state.indoors) return null;
  const [tx, ty] = tileAhead();
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return null;
  const [x, y] = [tx * TILE, ty * TILE];
  const say = groundRow(does, ty * MAP_W + tx, tx, ty)?.say;
  if (!say || solidAt(x + 3, y + 3, x + TILE - 3, y + TILE - 3)) return null;
  return { x: x + TILE / 2, y: y + TILE / 2, say };
}

// The effects in `does` land on the ground at (x, y), on the tile there and any whose middle is within `r` px.
export function affectGround(does, x, y, r) {
  tilesNear(x, y, r, (i, tx, ty) => groundRow(does, i, tx, ty)?.do(i));
}

// Calls fn for the tile at (x, y), and any other whose middle is within `r` px.
export function tilesNear(x, y, r, fn) {
  const [x0, y0] = [Math.floor(x / TILE), Math.floor((y - 1) / TILE)];
  for (let ty = Math.floor((y - r) / TILE); ty <= Math.floor((y + r) / TILE); ty++) {
    for (let tx = Math.floor((x - r) / TILE); tx <= Math.floor((x + r) / TILE); tx++) {
      if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) continue;
      if (Math.hypot((tx + 0.5) * TILE - x, (ty + 0.5) * TILE - y) > r && !(tx === x0 && ty === y0)) continue;
      fn(ty * MAP_W + tx, tx, ty);
    }
  }
}

// The effects in `does` land at (x, y), reaching `r` px: `push` px further for bowling animals over, and `scare` px
// further for sending them running (null for not at all). Gives back how many things and animals reacted.
export function applyEffects(does, x, y, r, { push = 0, scare = 50 } = {}) {
  const has = (on) => does.includes(on);
  let reacted = 0;
  for (const o of state.hittables) {
    const k = kindOf(o);
    const reach = r * Math.max(1, ...does.map((on) => FARTHER[on]?.[k] || 1));
    if (!k || Math.hypot(o.x - x, o.y - 4 - y) > reach) continue;
    for (const row of THINGS) {
      if (!has(row.on) || (row.if && !row.if(o, k))) continue;
      row.do(o, k, x);
      reacted++;
      if (!row.and) break;
    }
  }
  for (const row of AREA) if (row.on.some(has)) row.do(x, y, r);
  for (const a of [...prey()]) {
    if (!alive(a)) continue;
    const d = Math.hypot(a.x - x, a.y - y);
    const wild = animals.includes(a);
    const row = ANIMALS.find((w) => has(w.on) && w.if(a, d, r, wild, { push }));
    if (row) {
      row.do(a, x, y);
      reacted++;
    }
    if (scare !== null && wild && d < r + scare && !(a.frozenT > 0)) startle(a);
  }
  return reacted;
}

// What a tool giving off `does` could be held to: the nearest thing within `reach` px of the player that it would do
// something to, with the words for what (`say`), or null.
export function toolTarget(does, reach) {
  let best = null;
  const offer = (o, say) => {
    const d = boxDist(o.col);
    if (say && d < reach && !(best && d >= best.d)) best = { o, d, say };
  };
  for (const o of state.hittables) {
    const k = kindOf(o);
    if (!k || !o.col || boxDist(o.col) >= reach) continue;
    const row = THINGS.find((w) => does.includes(w.on) && (!w.if || w.if(o, k)));
    if (row?.say) offer(o, row.say(o, k));
  }
  for (const row of AREA)
    if (row.targets && row.on.some((on) => does.includes(on))) for (const o of row.targets()) offer(o, row.say);
  return best;
}

// Fire at (x, y), for an arrow to catch alight in: a campfire, bonfire, brazier, torch or forge, a thing burning, or
// burning grass.
const FIRES = new Set(['campfire', 'bonfire', 'brazier', 'torch', 'forge']);
const nearBox = (c, x, y, m) => c && !c.off && x > c.x0 - m && x < c.x1 + m && y > c.y0 - m && y < c.y1 + m;
export function fireAt(x, y) {
  return (
    burning.some((o) => o.burnT >= 0 && (nearBox(o.col, x, y, 4) || Math.hypot(o.x - x, o.y - 4 - y) < 10)) ||
    marks.some((m) => m.kind === 'flames' && Math.hypot(m.x - x, m.y - y) < m.r) ||
    objects.some((o) => FIRES.has(o.key) && !o.hidden && nearBox(o.col, x, y, 4))
  );
}
