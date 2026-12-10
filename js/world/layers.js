// The ground in layers: what each tile is made of (`tileGround`), what lies on top of it (`tileSurface`: grass, snow,
// ice, planks) and the liquid in it (`tileWater`). The tile kinds in `T` are what the layers add up to: grass is soil
// with grass on it, a frozen lake is lakebed and water with ice on top, so thawing it just takes the ice away. Every
// change to the ground goes through setTile or setTileAt, which keeps the layers and `map` (each tile's kind, kept
// for drawing and for everything that asks what a tile is) in step.
//
// Each tile has a height too (`tileHeight`), in whole levels: the open sea is 0, the land 1, the great hall's terrace
// 2, the mountain's ledges higher still. Rock faces and waterfalls are where the height drops away to the south (see
// castFaces in terrain.js); they're still kinds of tile of their own here, painted on the tiles at the drop's foot.

import { MAP_W, ROWS, T, inBounds, map } from '../game.js';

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
};
const LIQUIDS = { DRY: 0, WATER: 1, SPRING: 2, LAVA: 3, FALL: 4 };

export const tileGround = new Uint8Array(MAP_W * ROWS);
const tileSurface = new Uint8Array(MAP_W * ROWS);
// The map starts as open sea.
export const tileWater = new Uint8Array(MAP_W * ROWS).fill(LIQUIDS.WATER);
export const tileHeight = new Uint8Array(MAP_W * ROWS);
// 1 where the ground slopes gently down to lower ground beside it, as scree does, instead of breaking off in a face.
export const tileSlope = new Uint8Array(MAP_W * ROWS);
export const heightAt = (x, y) => (inBounds(x, y) ? tileHeight[y * MAP_W + x] : 0);

// Each kind of tile as the layer it's set in: [layer, value]. A kind of ground clears what's on it; a liquid fills
// the tile over its ground; a surface lies on top.
/** @type {Record<number, ['ground' | 'water' | 'land' | 'float', number]>} */
const AS = {
  [T.DIRT]: ['ground', GROUNDS.SOIL],
  [T.SAND]: ['ground', GROUNDS.SAND],
  [T.ROCK]: ['ground', GROUNDS.ROCK],
  [T.ASH]: ['ground', GROUNDS.ASH],
  [T.MUD]: ['ground', GROUNDS.MUD],
  [T.PATH]: ['ground', GROUNDS.PAVING],
  [T.CLIFF]: ['ground', GROUNDS.CLIFF],
  [T.MOUNT]: ['ground', GROUNDS.MOUNT],
  [T.STAIRS]: ['ground', GROUNDS.STAIRS],
  [T.FLOOR]: ['ground', GROUNDS.FLOOR],
  [T.WALL]: ['ground', GROUNDS.WALL],
  [T.VOID]: ['ground', GROUNDS.VOID],
  [T.DOOR]: ['ground', GROUNDS.DOOR],
  [T.CAVE]: ['ground', GROUNDS.CAVE],
  [T.WATER]: ['water', LIQUIDS.WATER],
  [T.SPRING]: ['water', LIQUIDS.SPRING],
  [T.LAVA]: ['water', LIQUIDS.LAVA],
  [T.FALL]: ['water', LIQUIDS.FALL],
  [T.GRASS]: ['land', SURFACES.GRASS],
  [T.JUNGLE]: ['land', SURFACES.JUNGLE],
  [T.SNOW]: ['land', SURFACES.SNOW],
  [T.FIELD]: ['land', SURFACES.FIELD],
  [T.HAY]: ['land', SURFACES.HAY],
  [T.ICE]: ['float', SURFACES.ICE],
  [T.WOOD]: ['float', SURFACES.DECK],
  [T.HOLE]: ['float', SURFACES.HOLE],
};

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

// Sets tile i to kind `t`, in the layer that kind belongs to.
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
  map[i] = t;
}

export const setTile = (x, y, t) => {
  if (inBounds(x, y)) setTileAt(y * MAP_W + x, t);
};

// Sets every tile from a list of kinds, starting at the first: a level's tiles.
export function putTiles(kinds) {
  for (let i = 0; i < kinds.length; i++) setTileAt(i, kinds[i]);
}

// Every array that says what a tile is, for borrowing a tile for a moment (see borrow in tiles.js).
export const tileLayers = [map, tileGround, tileSurface, tileWater, tileHeight, tileSlope];
