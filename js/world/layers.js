// The ground in layers: what each tile is made of (`tileGround`), what lies on top of it (`tileSurface`: grass, snow,
// ice, planks) and the liquid in it (`tileWater`). The tile kinds in `T` are what the layers add up to: grass is soil
// with grass on it, a frozen lake is lakebed and water with ice on top, so thawing it just takes the ice away. Every
// change to the ground goes through setTile or setTileAt, which keeps the layers and `map` (each tile's kind, kept
// for drawing and for everything that asks what a tile is) in step.
//
// A puddle (`tilePuddle`, js/world/puddles.js) is one more layer, over all of those, which the tile's kind doesn't go by.
//
// Each tile has a height too (`tileHeight`), in whole levels: the open sea is 0, the land 1, the great hall's terrace
// 2, the mountain's ledges higher still. Rock faces and waterfalls are where the height drops away to the south (see
// castFaces in terrain.js); they're still kinds of tile of their own here, painted on the tiles at the drop's foot.

import { MAP_H, MAP_W, ROWS, T, inBounds, invalidateShape, madeOf, map, wetness } from '../game.js';

const GROUNDS = {
  BED: 0, // under the sea and lakes
  SOIL: 1,
  SAND: 2,
  ROCK: 3,
  ASH: 4,
  MUD: 5,
  PAVING: 6,
  CLIFF: 7,
  MOUNT: 8,
  STAIRS: 9,
  FLOOR: 10,
  WALL: 11,
  VOID: 12,
  DOOR: 13,
  CAVE: 14,
};
const SURFACES = {
  NONE: 0,
  GRASS: 1,
  JUNGLE: 2,
  SNOW: 3,
  ICE: 4,
  FIELD: 5,
  HAY: 6,
  DECK: 7, // planks: boardwalks, bridges and jetties
  HOLE: 8, // ice with a hole cut in it for fishing
  SCORCHED: 9, // burnt, till the grass grows back
  CRUST: 10, // black rock skinned over lava
  STEP: 11, // a boulder in the water, to step on
};
const LIQUIDS = { DRY: 0, WATER: 1, SPRING: 2, LAVA: 3, FALL: 4 };

export const tileGround = new Uint8Array(MAP_W * ROWS);
const tileSurface = new Uint8Array(MAP_W * ROWS);
// The map starts as open sea.
export const tileWater = new Uint8Array(MAP_W * ROWS).fill(LIQUIDS.WATER);
// 1 where a puddle lies on the tile.
export const tilePuddle = new Uint8Array(MAP_W * ROWS);
export const tileHeight = new Uint8Array(MAP_W * ROWS);
// 1 where the ground slopes gently down to lower ground beside it, as scree does, instead of breaking off in a face.
export const tileSlope = new Uint8Array(MAP_W * ROWS);
// Downhill Direction8 on sloped tiles (0 = flat, 1..8 = N, NE, E, SE, S, SW, W, NW). Used for slope physics & flow.
export const tileSlopeDir = new Uint8Array(MAP_W * ROWS);
// Explicit sub-tile geometric shape (1 byte/tile): low 3 bits = corner split (0 flat, 1..4 NW/NE/SW/SE),
// bit 0x08 = cliff boundary, bit 0x10 = walkable slope boundary, bit 0x20 = manually authored (kept across recompiles).
export const tileShape = new Uint8Array(MAP_W * ROWS);

export const SHAPE = { FLAT: 0, NW: 1, NE: 2, SW: 3, SE: 4, CLIFF: 8, SLOPE: 16, MANUAL: 32 };
export const SHAPE_CORNER = [null, [-1, -1], [1, -1], [-1, 1], [1, 1]];
export const SLOPE_VEC = [
  [0, 0],
  [0, -1],
  [Math.SQRT1_2, -Math.SQRT1_2],
  [1, 0],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0, 1],
  [-Math.SQRT1_2, Math.SQRT1_2],
  [-1, 0],
  [-Math.SQRT1_2, -Math.SQRT1_2],
];

// Elevation in sub-tier bed units (1 integer tileHeight = 8 bed units), ready for future tileCut / tileBerm digging.
export const BED_UNIT = 8;
export const bedHeight = (i) => tileHeight[i] * BED_UNIT;
export const heightAt = (x, y) => (inBounds(x, y) ? tileHeight[y * MAP_W + x] : 0);

// Every kind of tile, and all the rules that go by it. A new kind of ground is a row here, and how it looks in
// js/world/tiles.js.
//
// The layer it's set in, with its value there, is one of:
//   ground   what the tile's made of, with nothing on it
//   water    a liquid, filling the tile over its ground
//   land     lies on dry ground
//   float    lies on top of whatever's there, water too
// and the rules are:
//   walk     dry land (planks and floors are stood on too, but aren't land: see standsOn)
//   solid    stops anyone walking (or swimming, if it isn't `wet`)
//   wet      can be swum and fished in
//   freezes  frost turns it to ice for a while
//   burns    fire spreads across it
//   chars    fire leaves it burnt black for a while
//   slopes   goes gently down to lower ground beside it, instead of breaking off in a face or a ledge
//   step     what a footstep on it sounds like, if not grass
//   slows    walking on it goes at this much of the usual pace
//   prints   whoever walks on it leaves footprints (js/world/footprints.js)
//   conducts lightning runs through it, as through water and anything wet (shockWater in js/dragons/breath.js)
//   puddles  water poured on it lies in puddles (or, on sand, soaks in: js/world/puddles.js)
//   patch    laid on other ground for a while (js/world/ground.js), it's drawn in a ragged patch over it
//   digs     the shovel digs it, for planting
//   slippery the player and animals slide on it
//   indoor   only inside a building or a cave
//   made     only ever made by something happening (a fire, a boulder rolled in), never laid in a level
//   temperature  'scorching', 'warm', 'chilly' or 'freezing'; without one it's mild, or as the island it's on is
//            (temperatureAt in js/world/conditions.js). Ice melts fast on warm ground and at once on scorching, which cooks
//            and burns what's dropped on it, and lasts on cold ground (js/world/reactions.js, js/world/things.js)
//   name     what it's called, in a prompt or the level editor
//   material what it's made of (js/world/materials.js), giving it whatever it doesn't say for itself
// and what effects do to it (GROUND in js/world/reactions.js):
//   wetTo    water turns it to this kind for a while: dirt to mud, snow to ice
//   cools    water or frost crusts it over as this: lava
//   regrows  water brings it back sooner: burnt grass
//   thaws    something hot melts it: ice
//   dries    fire dries it back to what it was: mud that was dirt
//   remelts  fire melts it back to what it was: crusted lava
/** @typedef {{ ground?: number, water?: number, land?: number, float?: number, walk?: boolean, solid?: boolean,
 *   wet?: boolean, freezes?: boolean, burns?: boolean, chars?: boolean, slopes?: boolean, step?: string, slows?: number, grip?: number, prints?: boolean, conducts?: boolean,
 *   puddles?: boolean, patch?: boolean, digs?: boolean, slippery?: boolean, indoor?: boolean, made?: boolean,
 *   material?: string, floats?: boolean, sinks?: boolean, melts?: boolean,
 *   temperature?: 'scorching' | 'warm' | 'chilly' | 'freezing', name?: string, wetTo?: number, cools?: number,
 *   regrows?: boolean, thaws?: boolean, dries?: boolean, remelts?: boolean }} TileKind */
/** @type {Record<number, TileKind>} */
const TILE_KINDS = madeOf({
  [T.DIRT]: { ground: GROUNDS.SOIL, walk: true, freezes: true, name: 'dirt', wetTo: T.MUD, material: 'earth' },
  [T.SAND]: {
    ground: GROUNDS.SAND,
    walk: true,
    freezes: true,
    slopes: true,
    step: 'sand',
    grip: 32,
    temperature: 'warm',
    puddles: true,
    prints: true,
    name: 'sand',
    material: 'earth',
  },
  [T.ROCK]: {
    ground: GROUNDS.ROCK,
    walk: true,
    freezes: true,
    step: 'stone',
    puddles: true,
    name: 'rock',
    material: 'stone',
  },
  [T.ASH]: {
    ground: GROUNDS.ASH,
    walk: true,
    freezes: true,
    step: 'ash',
    temperature: 'warm',
    name: 'ash',
    wetTo: T.MUD,
    prints: true,
    material: 'earth',
  },
  [T.MUD]: {
    ground: GROUNDS.MUD,
    walk: true,
    freezes: true,
    slopes: true,
    patch: true,
    dries: true,
    step: 'mud',
    slows: 0.6,
    grip: 20,
    conducts: true,
    prints: true,
    name: 'mud',
    material: 'earth',
  },
  [T.PATH]: {
    ground: GROUNDS.PAVING,
    walk: true,
    freezes: true,
    step: 'stone',
    puddles: true,
    name: 'cobbles',
    material: 'stone',
  },
  [T.CLIFF]: { ground: GROUNDS.CLIFF, solid: true, name: 'cliff', material: 'stone' },
  [T.MOUNT]: { ground: GROUNDS.MOUNT, solid: true, name: 'mountain', material: 'stone' },
  [T.STAIRS]: { ground: GROUNDS.STAIRS, walk: true, step: 'stone', name: 'stairs', material: 'stone' },
  [T.FLOOR]: { ground: GROUNDS.FLOOR, puddles: true, indoor: true, name: 'floor', material: 'wood' },
  [T.WALL]: { ground: GROUNDS.WALL, solid: true, indoor: true, name: 'wall', material: 'wood' },
  [T.VOID]: { ground: GROUNDS.VOID, solid: true, indoor: true, name: 'darkness', material: 'stone' },
  [T.DOOR]: { ground: GROUNDS.DOOR, indoor: true, name: 'doorway', material: 'wood' },
  [T.CAVE]: { ground: GROUNDS.CAVE, walk: true, indoor: true, name: 'cave floor', material: 'stone' },
  [T.WATER]: { water: LIQUIDS.WATER, solid: true, wet: true, freezes: true, name: 'water', material: 'water' },
  [T.SPRING]: {
    water: LIQUIDS.SPRING,
    solid: true,
    wet: true,
    temperature: 'warm',
    name: 'hot spring',
    material: 'water',
  },
  [T.LAVA]: {
    water: LIQUIDS.LAVA,
    solid: true,
    slopes: true,
    temperature: 'scorching',
    name: 'lava',
    cools: T.CRUST,
    material: 'lava',
  },
  [T.FALL]: { water: LIQUIDS.FALL, solid: true, name: 'waterfall', material: 'water' },
  [T.GRASS]: {
    land: SURFACES.GRASS,
    walk: true,
    freezes: true,
    burns: true,
    chars: true,
    puddles: true,
    name: 'grass',
    material: 'plant',
  },
  [T.JUNGLE]: {
    land: SURFACES.JUNGLE,
    walk: true,
    freezes: true,
    burns: true,
    chars: true,
    puddles: true,
    name: 'jungle',
    material: 'plant',
  },
  [T.SNOW]: {
    land: SURFACES.SNOW,
    walk: true,
    freezes: true,
    step: 'snow',
    patch: true,
    name: 'snow',
    wetTo: T.ICE,
    temperature: 'chilly',
    slows: 0.85,
    grip: 28,
    prints: true,
    material: 'ice',
    slippery: false,
    melts: false,
    floats: false,
  },
  [T.FIELD]: {
    land: SURFACES.FIELD,
    walk: true,
    freezes: true,
    burns: true,
    digs: true,
    name: 'field',
    material: 'plant',
  },
  [T.HAY]: {
    land: SURFACES.HAY,
    walk: true,
    freezes: true,
    burns: true,
    chars: true,
    puddles: true,
    name: 'hay',
    material: 'plant',
  },
  [T.SCORCHED]: {
    land: SURFACES.SCORCHED,
    walk: true,
    freezes: true,
    step: 'ash',
    patch: true,
    made: true,
    name: 'burnt grass',
    regrows: true,
    material: 'earth',
    prints: true,
  },
  [T.ICE]: {
    float: SURFACES.ICE,
    walk: true,
    step: 'ice',
    name: 'ice',
    thaws: true,
    temperature: 'freezing',
    material: 'ice',
    prints: true,
  },
  [T.WOOD]: { float: SURFACES.DECK, slopes: true, step: 'wood', name: 'boardwalk', material: 'wood' },
  [T.CRUST]: {
    float: SURFACES.CRUST,
    walk: true,
    step: 'stone',
    temperature: 'scorching',
    patch: true,
    made: true,
    remelts: true,
    name: 'lava crust',
    material: 'stone',
  },
  [T.STEP]: {
    float: SURFACES.STEP,
    walk: true,
    step: 'stone',
    patch: true,
    made: true,
    name: 'stepping stone',
    material: 'stone',
  },
  // takes a line, but is too small to swim or dive into, so it isn't wet
  [T.HOLE]: { float: SURFACES.HOLE, solid: true, made: true, name: 'fishing hole', material: 'ice' },
});
// A kind's whole row, the layer value aside, for looking at (dev.ground()).
export const tileKind = (t) => TILE_KINDS[t];
export const isLand = (t) => !!TILE_KINDS[t].walk;
export const isSolidTile = (t) => !!TILE_KINDS[t].solid;
export const isWet = (t) => !!TILE_KINDS[t].wet;
export const isFishable = (t) => isWet(t) || t === T.HOLE;
export const freezes = (t) => !!TILE_KINDS[t].freezes;
export const burnable = (t) => !!TILE_KINDS[t].burns;
// Whether tile i would catch fire now: nothing with a puddle on it does.
export const catchesFire = (i) => burnable(map[i]) && !wetness(i);
export const chars = (t) => !!TILE_KINDS[t].chars;
export const isPatch = (t) => !!TILE_KINDS[t].patch;
export const holdsPuddle = (i) => !!TILE_KINDS[map[i]].puddles;
export const digs = (t) => !!TILE_KINDS[t].digs;
// Kinds the level editor doesn't offer: what's only indoors, or only ever made by something happening.
export const inEditor = (t) => !TILE_KINDS[t].indoor && !TILE_KINDS[t].made;
// Ground someone can stand on: land, and planks, floors and ice too; not water, nor anything solid.
export const standsOn = (t) => !TILE_KINDS[t].solid && !TILE_KINDS[t].wet && !!AS[t];
// Whether tile i goes gently down to lower ground beside it.
export const slopesDown = (i) => !!TILE_KINDS[map[i]].slopes || tileSlope[i] === 1 || tileSlopeDir[i] > 0;

/** @type {Record<number, ['ground' | 'water' | 'land' | 'float', number]>} */
const AS = {};
for (const [t, k] of Object.entries(TILE_KINDS)) {
  if (k.ground !== undefined) AS[t] = ['ground', k.ground];
  else if (k.water !== undefined) AS[t] = ['water', k.water];
  else if (k.land !== undefined) AS[t] = ['land', k.land];
  else AS[t] = ['float', k.float];
}

// Natural ground, which stays under water, grass or snow laid on it. Anything else gives way to the layer's own.
const NATURAL = new Set([GROUNDS.BED, GROUNDS.SOIL, GROUNDS.SAND, GROUNDS.ROCK, GROUNDS.ASH, GROUNDS.MUD]);
// What a surface that needs dry land lies on when the ground under it isn't natural land.
const LAND_UNDER = { [SURFACES.SNOW]: GROUNDS.ROCK };

const kindOfGround = [];
for (const [t, [layer, v]] of Object.entries(AS)) if (layer === 'ground') kindOfGround[v] = Number(t);
kindOfGround[GROUNDS.BED] = T.DIRT;
const kindOfSurface = [];
const kindOfWater = [];
for (const [t, [layer, v]] of Object.entries(AS)) {
  if (layer === 'land' || layer === 'float') kindOfSurface[v] = Number(t);
  if (layer === 'water') kindOfWater[v] = Number(t);
}

// The kind of tile its layers add up to: what's on top, else the liquid, else the ground.
export function kindFromLayers(i) {
  if (tileSurface[i]) return kindOfSurface[tileSurface[i]];
  if (tileWater[i]) return kindOfWater[tileWater[i]];
  return kindOfGround[tileGround[i]];
}

// Sets tile i to kind `t`, in the layer that kind belongs to, with no puddle on it.
export function setTileAt(i, t) {
  const [layer, v] = AS[t];
  const g = tileGround[i];
  if (layer === 'ground') {
    tileGround[i] = v;
    tileSurface[i] = SURFACES.NONE;
    tileWater[i] = LIQUIDS.DRY;
  } else if (layer === 'water') {
    if (!NATURAL.has(g)) tileGround[i] = GROUNDS.BED;
    tileSurface[i] = SURFACES.NONE;
    tileWater[i] = v;
  } else if (layer === 'land') {
    if (!NATURAL.has(g) || g === GROUNDS.BED) tileGround[i] = LAND_UNDER[v] ?? GROUNDS.SOIL;
    tileSurface[i] = v;
    tileWater[i] = LIQUIDS.DRY;
  } else {
    tileSurface[i] = v;
  }
  tilePuddle[i] = 0;
  map[i] = t;
  if (i < MAP_W * MAP_H) invalidateShape(i % MAP_W, Math.floor(i / MAP_W));
}

export const setTile = (x, y, t) => {
  if (inBounds(x, y)) setTileAt(y * MAP_W + x, t);
};

// Sets every tile from a list of kinds, starting at the first: a level's tiles.
export function putTiles(kinds) {
  for (let i = 0; i < kinds.length; i++) setTileAt(i, kinds[i]);
}

// Every array that says what a tile is, for borrowing a tile for a moment (see borrow in tiles.js) and editor undo.
export const tileLayers = [map, tileGround, tileSurface, tileWater, tileHeight, tileSlope, tileSlopeDir, tileShape];
