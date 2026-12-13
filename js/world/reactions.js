// What happens to the things, animals and ground an effect reaches. A dragon's breath (or a torch, or a watering can)
// gives off effects rather than aiming at anything in particular, and each thing and animal it reaches
// reacts by the rows below, so one rule holds everywhere: whatever melts the snow off one tree melts it off every
// tree, and a new kind of thing, or of breath, is a row or two rather than a branch in every breath.
//
// The effects:
//   thaw     melts the snow off trees, glacier ice, and ice on the ground, to puddles; snow has to melt before what's under it can catch
//   heat     sets bushes, brambles and other small plants alight
//   flame    sets trees alight too; chars grass, dries mud, melts through crusted lava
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
  COOKS,
  ITEMS,
  MAP_H,
  MAP_W,
  Sfx,
  T,
  TILE,
  addMark,
  alive,
  animals,
  blastApart,
  blowBack,
  boxDist,
  burning,
  catchesFire,
  changeGround,
  charm,
  chars,
  cutThrough,
  defineFeature,
  douse,
  drops,
  earshot,
  freeze,
  freezes,
  frozenOver,
  groundChanges,
  holdsPuddle,
  huntable,
  hurryBack,
  hurtAnimal,
  ignite,
  isMetalItem,
  kindOf,
  knockOver,
  likeOf,
  lull,
  map,
  marks,
  meltAt,
  meltIce,
  moment,
  objects,
  particles,
  player,
  pourPuddle,
  prey,
  putOutGrass,
  rand,
  sameSpace,
  shipObj,
  smoulder,
  snowOver,
  soak,
  solidAt,
  standingIce,
  startle,
  state,
  temperatureAt,
  tileAhead,
  tileKind,
  underFrost,
  unsnow,
} from '../game.js';

const snowCovered = (o) => o.snowy > 0;
const alight = (o) => o.burnT !== undefined;

// What a thing's like (whether it burns, or snow settles on it) is in js/world/things.js.
//
// Each thing in reach takes the first row it matches whose effect is among those given; a row with `and` lets it go
// on down the list after. `say` is what a tool held to the thing would do, for the prompt (see toolTarget).
const THINGS = [
  { on: 'cold', if: alight, do: douse, say: () => 'Put out the fire' },
  { on: 'cold', if: (o) => likeOf(o).snows, do: snowOver },
  { on: 'wet', if: alight, do: douse, say: () => 'Put out the fire' },
  { on: 'wet', if: snowCovered, do: unsnow, say: (o) => `Wash the snow off the ${likeOf(o).name}` },
  // a soaking, and it's too wet to burn
  { on: 'wet', if: (o) => likeOf(o).burns, do: soak },
  { on: 'knock', if: snowCovered, do: unsnow, and: true },
  { on: 'knock', do: knockOver },
  { on: 'cut', if: snowCovered, do: unsnow, and: true },
  { on: 'cut', do: cutThrough },
  { on: 'thaw', if: snowCovered, do: unsnow, say: (o) => `Melt the snow off the ${likeOf(o).name}` },
  {
    on: 'heat',
    if: (o) => likeOf(o).burns === 'easily',
    do: (o) => ignite(o, rand() * 0.2),
    say: (o) => (alight(o) ? null : `Set the ${likeOf(o).name} alight`),
  },
  { on: 'flame', if: (o) => likeOf(o).burns === 'hot', do: (o) => ignite(o, rand() * 0.3, true) },
  { on: 'blast', do: (o) => blastApart(o) },
];

// Frost reaches trees from further off than anything else, to snow over them.
const FARTHER = { cold: { tree: 1.6 } };

// Permanent fires that can be doused with water/frost and re-lit with fire.
const LIGHTABLES = {
  torch: 'torch',
  brazier: 'brazier',
  bonfire: 'bonfire',
  hearth: 'hearth',
};

const fireInReach = (o, x, y, r) => (o.col ? nearBox(o.col, x, y, r) : Math.hypot(o.x - x, o.y - 4 - y) < r);

function putOutFire(o) {
  if (!LIGHTABLES[o.key] || o.out) return false;
  o.out = true;
  o.blaze = 0;
  for (let k = 0; k < 6; k++)
    particles.push({
      type: 'steam',
      x: o.x + (rand() - 0.5) * 14,
      y: o.y - 8,
      vx: (rand() - 0.5) * 6,
      vy: -16 - rand() * 8,
      life: 0,
      max: 1.2,
    });
  Sfx.hiss(0.6 * earshot(o.x, o.y));
  return true;
}

export function relightFire(o) {
  if (!LIGHTABLES[o.key] || !o.out) return false;
  o.out = false;
  Sfx.stoke(0.6 * earshot(o.x, o.y));
  for (let k = 0; k < 10; k++)
    particles.push({
      type: 'ember',
      x: o.x + (rand() - 0.5) * 12,
      y: o.y - 8,
      vx: (rand() - 0.5) * 32,
      vy: -24 - rand() * 32,
      life: 0,
      max: 0.5 + rand() * 0.5,
    });
  return true;
}

// Then, over everywhere in reach: fires put out or re-lit, burning grass and all, and glacier ice melted or broken. A
// row's `targets` are what a tool can be held to for it, and `say` what it would do.
const AREA = [
  {
    on: ['cold', 'wet', 'douse'],
    do(x, y, r) {
      let n = 0;
      for (const o of [...burning]) {
        if (Math.hypot(o.x - x, o.y - y) < r) {
          douse(o);
          n++;
        }
      }
      for (const o of objects) {
        if (LIGHTABLES[o.key] && !o.hidden && !o.out && fireInReach(o, x, y, r) && putOutFire(o)) n++;
      }
      putOutGrass(x, y, r);
      return n;
    },
    targets: () => objects.filter((o) => LIGHTABLES[o.key] && !o.hidden && !o.out && sameSpace(o)),
    say: (o) => `Put out the ${LIGHTABLES[o.key]}`,
  },
  {
    on: ['heat', 'flame'],
    do(x, y, r) {
      let n = 0;
      for (const o of objects) {
        if (LIGHTABLES[o.key] && !o.hidden && o.out && fireInReach(o, x, y, r) && relightFire(o)) n++;
      }
      return n;
    },
    targets: () => objects.filter((o) => LIGHTABLES[o.key] && !o.hidden && o.out && sameSpace(o)),
    say: (o) => `Light the ${LIGHTABLES[o.key]}`,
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
  { on: 'cold', if: (t, i) => frozenOver(i), do: (i) => changeGround(i, T.ICE, iceTime(i, ICE_TIME)) },
  { on: 'cold', if: (t) => tileKind(t).cools, do: (i) => becomes(i, tileKind(map[i]).cools) },
  // frost keeps crusted lava crusted the longer
  { on: 'cold', if: (t, i) => tileKind(t).remelts && groundChanges.has(i), do: (i) => becomes(i, map[i]) },
  {
    on: 'cold',
    if: (t, i, tx, ty) => freezes(t) && !(t === T.WATER && atShip(tx, ty)),
    do: (i) => becomes(i, T.ICE),
  },
  {
    on: 'wet',
    if: (t) => tileKind(t).cools,
    do: (i) => becomes(i, tileKind(map[i]).cools),
    say: (t) => `Cool the ${tileKind(t).name}`,
  },
  {
    on: 'wet',
    if: (t) => tileKind(t).wetTo,
    do(i) {
      const { wetTo, temperature } = tileKind(map[i]);
      if (temperature === 'warm' || temperature === 'scorching') hissAt(i);
      becomes(i, wetTo);
    },
    say(t) {
      const { wetTo, name, temperature } = tileKind(t);
      return `${temperature === 'warm' ? 'Cool' : wetTo === T.ICE ? 'Ice over' : 'Wet'} the ${name}`;
    },
  },
  // more water keeps what it made wet from drying out
  { on: 'wet', if: (t, i) => wetMade(i), do: (i) => becomes(i, map[i]) },
  { on: 'wet', if: (t, i) => holdsPuddle(i), do: pourPuddle },
  // a good soaking brings burnt grass back
  { on: 'wet', if: (t) => tileKind(t).regrows, do: (i) => regrowSoon(i), say: (t) => `Water the ${tileKind(t).name}` },
  { on: 'thaw', if: (t) => tileKind(t).thaws, do: meltIce, say: (t) => `Melt the ${tileKind(t).name}` },
  // fire dries out mud, and melts through crust
  {
    on: 'flame',
    if: (t, i) => (tileKind(t).dries || tileKind(t).remelts) && groundChanges.has(i),
    do: hurryBack,
  },
  {
    on: 'flame',
    if: (t, i) => chars(t) && catchesFire(i),
    do: (i) => becomes(i, T.SCORCHED),
    say: (t) => `Burn the ${tileKind(t).name}`,
  },
];

// How long each kind something's changed to lasts: so long, and up to so much longer.
export const LASTS = {
  [T.ICE]: [ICE_TIME, 8],
  [T.MUD]: [MUD_TIME, 20],
  [T.CRUST]: [CRUST_TIME, 0],
  [T.SCORCHED]: [SCORCH_TIME, 30],
};
// What each kind of change is, to anyone watching.
const BECOMES_MOMENT = { [T.SCORCHED]: 'grassBurnt', [T.ICE]: 'frozen', [T.MUD]: 'mud', [T.CRUST]: 'crusted' };
function becomes(i, kind) {
  const [base, more] = LASTS[kind];
  const secs = more ? base + rand() * more : base;
  const fresh = map[i] !== kind;
  changeGround(i, kind, kind === T.ICE ? iceTime(i, secs) : secs);
  if (fresh) moment(BECOMES_MOMENT[kind], ((i % MAP_W) + 0.5) * TILE, (Math.floor(i / MAP_W) + 0.5) * TILE);
}
// Tile i is something water made it, for a while.
const wetMade = (i) => {
  const c = groundChanges.get(i);
  return !!c && c.kind === map[i] && tileKind(c.was).wetTo === c.kind;
};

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

// How long ice lasts on tile i, for so many `secs` on mild ground: by how warm or cold what's under it is.
const ICE_LASTS = { scorching: 0.3, warm: 0.3, mild: 1, chilly: 2, freezing: 2 };
const iceTime = (i, secs) => secs * ICE_LASTS[temperatureAt(i, underFrost(i) ?? map[i])];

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
  const i = ty * MAP_W + tx;
  const row = groundRow(does, i, tx, ty);
  const say = row?.say?.(map[i]);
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
      if (!has(row.on) || (row.if && !row.if(o))) continue;
      row.do(o, x);
      reacted++;
      if (!row.and) break;
    }
  }
  for (const row of AREA) if (row.on.some(has)) reacted += row.do(x, y, r) || 0;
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
  reactItems(does, x, y, r);
  return reacted;
}

// Things lying on the ground to be picked up, by what the item's like (ITEMS and COOKS in js/player/craft.js): fire
// roasts raw food, burns wood and melts ice cubes to a puddle.
const ITEM_ROWS = [
  { on: 'heat', if: (d) => COOKS[d.item], do: roast },
  { on: 'heat', if: (d) => ITEMS[d.item].burnTime && !onFire(d), do: burnUp },
  { on: 'heat', if: (d) => isMetalItem(d.item), do: heatMetal },
  { on: 'thaw', if: (d) => ITEMS[d.item].melts, do: meltAway },
];

export function reactItems(does, x, y, r) {
  for (const d of [...drops]) {
    if (d.z > 0 || d.floating || Math.hypot(d.x - x, d.y - y) > r) continue;
    ITEM_ROWS.find((row) => does.includes(row.on) && row.if(d))?.do(d);
  }
}

function roast(d) {
  d.item = COOKS[d.item];
  d.roastT = 2.4;
  Sfx.sizzle();
  for (let i = 0; i < 4; i++)
    particles.push({
      type: 'steam',
      x: d.x + (rand() - 0.5) * 6,
      y: d.y - 6,
      vx: (rand() - 0.5) * 4,
      vy: -14 - rand() * 6,
      life: 0,
      max: 1.1,
    });
}

function heatMetal(d) {
  d.hotT = 9;
}

// Whether an item's lying burning. Put out, it's still there.
export const onFire = (d) => !!d.fire && marks.includes(d.fire);

// It burns for as long as it takes, setting whatever's beside it going too (but not trees), and then it's gone.
function burnUp(d) {
  d.fire = Object.assign(addMark('flames', d.x, d.y, 8), {
    max: ITEMS[d.item].burnTime,
    drop: d,
    small: true,
    burntOut() {
      const i = drops.indexOf(d);
      if (i < 0) return;
      drops.splice(i, 1);
      smoulder.push({ x: d.x, y: d.y, t: 0, max: 5, seed: rand() * 9 });
    },
  });
  Sfx.stoke(0.5 * earshot(d.x, d.y));
}

function meltAway(d) {
  drops.splice(drops.indexOf(d), 1);
  for (let k = 0; k < 4; k++)
    particles.push({
      type: 'steam',
      x: d.x + (rand() - 0.5) * 6,
      y: d.y - 3,
      vx: (rand() - 0.5) * 6,
      vy: -12 - rand() * 8,
      life: 0,
      max: 0.8,
    });
  Sfx.hiss(0.3 * earshot(d.x, d.y));
  const i = Math.floor((d.y - 1) / TILE) * MAP_W + Math.floor(d.x / TILE);
  if (holdsPuddle(i)) pourPuddle(i);
}

// How far the player is from thing `o`: from its edge, or the middle of one that can be walked through.
const distTo = (o) => (o.col ? boxDist(o.col) : Math.hypot(o.x - player.x, o.y - player.y));

// What a tool giving off `does` could be held to: the nearest thing within `reach` px of the player that it would do
// something to, with the words for what (`say`), or null.
export function toolTarget(does, reach) {
  let best = null;
  const offer = (o, say) => {
    const d = distTo(o);
    if (say && d < reach && !(best && d >= best.d)) best = { o, d, say };
  };
  for (const o of state.hittables) {
    if (!kindOf(o) || distTo(o) >= reach) continue;
    const row = THINGS.find((w) => does.includes(w.on) && (!w.if || w.if(o)));
    if (row?.say) offer(o, row.say(o));
  }
  for (const row of AREA)
    if (row.targets && row.on.some((on) => does.includes(on)))
      for (const o of row.targets()) offer(o, typeof row.say === 'function' ? row.say(o) : row.say);
  return best;
}

// Fire at (x, y), for an arrow to catch alight in: a campfire, bonfire, brazier, torch, hearth or forge, a thing
// burning, or burning grass.
const FIRES = new Set(['campfire', 'bonfire', 'brazier', 'torch', 'hearth', 'forge']);
const nearBox = (c, x, y, m) => c && !c.off && x > c.x0 - m && x < c.x1 + m && y > c.y0 - m && y < c.y1 + m;
export function fireAt(x, y) {
  return (
    burning.some((o) => o.burnT >= 0 && (nearBox(o.col, x, y, 4) || Math.hypot(o.x - x, o.y - 4 - y) < 10)) ||
    marks.some((m) => m.kind === 'flames' && Math.hypot(m.x - x, m.y - y) < m.r) ||
    objects.some((o) => FIRES.has(o.key) && !o.hidden && !o.out && nearBox(o.col, x, y, 4))
  );
}

defineFeature({
  id: 'fires',
  save: () => objects.filter((o) => LIGHTABLES[o.key] && o.out).map((o) => o.id),
  load(saved = []) {
    const out = new Set(saved);
    for (const o of objects) if (LIGHTABLES[o.key]) o.out = out.has(o.id);
  },
});
