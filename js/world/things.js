// What things are like: the trees, bushes, fences, boulders and so on that tools and effects act on
// (`state.hittables`). Each kind (see kindOf in js/player/craft.js) is a row here, and whatever asks how a thing burns,
// breaks or is worked goes by its row, so a new kind of thing is a row rather than its name in every list.

import {
  ITEMS,
  MAP_H,
  MAP_W,
  SPR,
  Sfx,
  TILE,
  breakBoulder,
  breakCrystal,
  breakFence,
  cam,
  chopLog,
  cutBramble,
  cutBush,
  defineFeature,
  drops,
  earshot,
  groundAt,
  hitTarget,
  inBounds,
  kindOf,
  madeOf,
  moment,
  onScreen,
  particles,
  rand,
  reactItems,
  shakeFruit,
  shedLeaves,
  smash,
  state,
  temperatureAt,
} from '../game.js';

// Each kind's row:
//   name      what it's called in a prompt
//   tool      the tool that works on it
//   chore     hitting it wins over hitting an animal that's as close
//   weight    'light' or 'heavy' to push along (js/player/pushing.js); without one it's fixed where it is
//   material  what it's made of (js/world/materials.js): wood `floats`, pushed into water, and bobs away; metal
//             `conducts` lightning
//   fills     pushed into a river or a lake, it makes a stepping stone; the sea's too deep, and it's gone
//   rings     a tool striking it rings off it, instead of biting in
//   burns     'easily' for any fire, or 'hot' for a dragon's fire only
//   burnTime  how long it takes to burn down, in seconds
//   burnt     the sprite it's left as once it has, if it isn't gone (a tree leaves its own stump)
//   snows     snow settles on it
//   knocked   what a roar does to it
//   blasted   what a blast does to it
/** @typedef {{ name?: string, tool?: string, chore?: boolean, rings?: boolean,
 *   weight?: 'light' | 'heavy', material?: string, floats?: boolean, conducts?: boolean, fills?: boolean, burns?: 'easily' | 'hot',
 *   burnTime?: number, burnt?: string, snows?: boolean, knocked?: (o: any) => void, blasted?: (o: any) => void }} ThingKind */
/** @type {Record<string, ThingKind>} */
export const THING_KINDS = madeOf({
  tree: {
    material: 'wood',
    name: 'tree',
    tool: 'axe',
    chore: true,
    burns: 'hot',
    burnTime: 4.5,
    snows: true,
    // a tree stands: a roar only rattles it and shakes its fruit down
    knocked: (o) => shakeFruit(o),
    blasted: (o) => shedLeaves(o, 4),
  },
  stump: { material: 'wood', tool: 'axe', chore: true },
  deadwood: { material: 'wood', name: 'dead tree', burns: 'easily', burnTime: 3 },
  reeds: { material: 'plant', name: 'reeds', burns: 'easily', burnTime: 1.2 },
  cactus: { material: 'plant', name: 'cactus', burns: 'easily', burnTime: 2 },
  scarecrow: { material: 'wood', name: 'scarecrow', burns: 'easily', burnTime: 2.2 },
  logPile: { material: 'wood', name: 'log pile', burns: 'easily', burnTime: 8 },
  bush: {
    material: 'plant',
    name: 'bush',
    tool: 'axe',
    burns: 'easily',
    burnTime: 2.6,
    burnt: 'bushCut',
    knocked: (o) => cutBush(o),
    blasted: (o) => cutBush(o),
  },
  bramble: {
    material: 'plant',
    name: 'brambles',
    tool: 'axe',
    chore: true,
    burns: 'easily',
    burnTime: 1.8,
    burnt: 'brambleBurnt',
    knocked: (o) => cutBramble(o),
  },
  log: {
    material: 'wood',
    name: 'log',
    tool: 'axe',
    chore: true,
    burns: 'easily',
    burnTime: 12,
    knocked: (o) => chopLog(o),
  },
  fence: {
    material: 'wood',
    name: 'fence',
    tool: 'axe',
    chore: true,
    burns: 'hot',
    burnTime: 3.5,
    knocked: (o) => breakFence(o),
  },
  barrel: {
    material: 'wood',
    name: 'barrel',
    tool: 'axe',
    chore: true,
    weight: 'light',
    floats: true,
    burns: 'easily',
    burnTime: 4,
    knocked: (o) => smash(o),
    blasted: (o) => smash(o),
  },
  target: {
    material: 'wood',
    name: 'target',
    tool: 'axe',
    burns: 'hot',
    burnTime: 3,
    knocked: (o) => hitTarget(o),
  },
  ore: { material: 'metal', tool: 'pickaxe', chore: true, rings: true },
  gold: { material: 'metal', tool: 'pickaxe', chore: true, rings: true },
  boulder: {
    material: 'stone',
    tool: 'pickaxe',
    chore: true,
    weight: 'heavy',
    fills: true,
    rings: true,
    knocked: (o) => breakBoulder(o),
    blasted: (o) => breakBoulder(o),
  },
  crystal: {
    material: 'ice',
    tool: 'pickaxe',
    chore: true,
    rings: true,
    knocked: (o) => breakCrystal(o),
    blasted: (o) => breakCrystal(o),
  },
});

// Which kind each sprite is, but for trees (TREES in craft.js).
export const SPRITE_KINDS = {
  barrel: 'barrel',
  bushPink: 'bush',
  bushYellow: 'bush',
  fern: 'bush',
  fenceH: 'fence',
  fenceV: 'fence',
  target: 'target',
  ore: 'ore',
  goldOre: 'gold',
  boulder: 'boulder',
  boulderSnow: 'boulder',
  boulderDark: 'boulder',
  bramble: 'bramble',
  fallenLog: 'log',
  looseRock: 'boulder',
  iceCrystal: 'crystal',
  deadTree: 'deadwood',
  deadSnag: 'deadwood',
  splitTree: 'deadwood',
  reeds: 'reeds',
  cactus: 'cactus',
  cactusTall: 'cactus',
  barrelCactus: 'cactus',
  scarecrow: 'scarecrow',
  logPile: 'logPile',
};

// What thing `o` is like just now: its kind's row, or nothing at all once it's felled, broken or gone.
const NOTHING = /** @type {ThingKind} */ ({});
export const likeOf = (o) => THING_KINDS[kindOf(o)] || NOTHING;

// ---------- wet things ----------

// Anything that burns is too wet to catch for SOAK_TIME once it's had water on it, and drips till it's dry.
const SOAK_TIME = 40;
const soaked = new Set();
export const isSoaked = (o) => o.wetT > 0;

export function soak(o) {
  o.wetT = SOAK_TIME;
  soaked.add(o);
}

// Fire that can't catch on something wet goes off it in steam.
export function steamOff(o) {
  if (Math.abs(state.time - (o.steamedAt ?? -9)) < 0.5) return;
  o.steamedAt = state.time;
  moment('wetWontBurn', o.x, o.y, { thing: o });
  Sfx.hiss(0.4 * earshot(o.x, o.y));
  for (let i = 0; i < 5; i++)
    particles.push({
      type: 'steam',
      x: o.x + (rand() - 0.5) * 14,
      y: o.y - 4 - rand() * 10,
      vx: (rand() - 0.5) * 8,
      vy: -14 - rand() * 8,
      life: 0,
      max: 0.9,
    });
}

function drip(o) {
  const img = SPR[o.key].img;
  if (!img || !onScreen(o.x, o.y, cam.x, cam.y, 40)) return;
  particles.push({
    type: 'drop',
    x: o.x + (rand() - 0.5) * img.width * 0.6,
    y: o.y - img.height * (0.15 + rand() * 0.35),
    vx: 0,
    vy: 10,
    life: 0,
    max: 0.4,
  });
}

// ---------- warm and cold ground ----------

// Things lying on the ground, by how warm it is (temperatureAt in js/world/conditions.js): ice melts after so many
// seconds, never on cold ground; on scorching ground it's gone at once, food cooks and wood burns.
const HEAT_EVERY = 0.5;
const ICE_MELTS = { warm: 4, mild: 60, chilly: Infinity, freezing: Infinity };
let heatT = 0;

function heatItems(dt) {
  if ((heatT -= dt) > 0) return;
  heatT = HEAT_EVERY;
  for (const d of [...drops]) {
    if (d.z > 0 || !drops.includes(d)) continue;
    const [tx, ty] = [Math.floor(d.x / TILE), Math.floor((d.y - 1) / TILE)];
    if (!inBounds(tx, ty) || ty >= MAP_H) continue;
    const t = temperatureAt(ty * MAP_W + tx, groundAt(d.x, d.y - 1));
    if (t === 'scorching') reactItems(['heat', 'thaw'], d.x, d.y, 1);
    else if (ITEMS[d.item].melts && (d.warmT = (d.warmT || 0) + HEAT_EVERY) >= ICE_MELTS[t])
      reactItems(['thaw'], d.x, d.y, 1);
  }
}

defineFeature({
  id: 'things',
  update(dt) {
    heatItems(dt);
    for (const o of soaked) {
      if ((o.wetT -= dt) <= 0 || o.hidden) soaked.delete(o);
      else if (rand() < dt * 3) drip(o);
    }
  },
});
