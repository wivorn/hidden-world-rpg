// The elements sandbox, a level for the editor (index.html?editor, then New... → Elements sandbox): a small island
// for trying every breath and tool on everything they can touch. Round the camp it's laid out like a real place to
// play in, with nothing explained: forest, brambles and a pond to the west, a farm and orchard to the east, snow, a
// frozen pond and barrels iced in behind a ring of glacier ice to the north, ash and lava running to the sea in the
// south-east, a beach and the longship's jetty to the south, and every kind of dragon, the fused breaths too, grown
// and saddled north of the camp. Over a plank causeway off the east coast, the test yard sets out one of each thing
// and patch of ground in rows, at the spots in SANDBOX, for the browser tests and for checking a reaction by hand.

import {
  DRAGON_SPECIES,
  ELEMENT_OF,
  FUSED_FROM,
  GROWN,
  MAP_H,
  MAP_W,
  T,
  TILE,
  WILD,
  breedSpecies,
  mulberry32,
  traitsOf,
  vnoise,
} from '../game.js';
import { GAME_SPECIES, LEVEL_TILES, blankLevel, newThing } from './level.js';

// the island's middle, and its half-width and half-height, in tiles
const C = { x: 300, y: 240, rx: 36, ry: 26 };
// the test yard's first station and the tiles between stations, and the two rows of the causeway out to it
const YARD = { x: C.x + 54, y: C.y - 9 };
const PITCH = 5;
const CAUSEWAY = [C.y + 3, C.y + 4];
// the yard, row by row: things set out, then patches of ground
const YARD_THINGS = [
  ['oak', 'pine', 'bushPink', 'bramble', 'fallenLog', 'fenceH'],
  ['barrel', 'boulder', 'ore', 'goldOre', 'iceCrystal', 'target'],
  ['iceWall', 'campfire', 'bonfire', 'brazier', 'torch', 'logPile'],
];
const YARD_GROUND = ['WATER', 'ICE', 'SNOW', 'LAVA', 'FIELD', 'MUD'];
const yardSpot = (col, row) => ({ x: (YARD.x + col * PITCH + 0.5) * TILE, y: (YARD.y + row * PITCH + 0.9) * TILE });

// Where each thing in the test yard stands, and the middle of each patch of ground there, in pixels: the browser
// tests go to these (`SANDBOX.things.oak`), and so can a reaction checked by hand.
export const SANDBOX = {
  things: Object.fromEntries(YARD_THINGS.flatMap((row, r) => row.map((key, c) => [key, yardSpot(c, r)]))),
  ground: Object.fromEntries(YARD_GROUND.map((id, c) => [id.toLowerCase(), yardSpot(c, YARD_THINGS.length)])),
};

// Each fused breath is bred from the two kinds that breathe what it fuses, with the first seed whose young breathe
// it, so the sandbox has the same three every time it's made.
const FUSED_IDS = { steam: 'sandboxSteam', thunder: 'sandboxThunder', moonbeam: 'sandboxMoonbeam' };
const KIND_BREATHING = Object.fromEntries(Object.entries(ELEMENT_OF).map(([species, el]) => [el, species]));

function fusedSpecies(breath) {
  const id = FUSED_IDS[breath];
  if (DRAGON_SPECIES[id]) return [id, DRAGON_SPECIES[id]];
  const [a, b] = FUSED_FROM[breath].map((el) => ({ species: KIND_BREATHING[el], name: el }));
  for (let seed = 1; seed < 2000; seed++) {
    const pal = breedSpecies(a, b, seed);
    if (traitsOf(pal.genes).breath === breath) return [id, pal];
  }
  return null;
}

// Blocks round an oval, `gap` pixels apart, as the glacier ice stands round the ice cave's mouth.
function ovalRing(cx, cy, rx, ry, gap) {
  const ring = [];
  for (let i = 0; i < 400; i++) {
    const a = (i / 400) * Math.PI * 2;
    const p = [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
    const last = ring[ring.length - 1];
    if (!last || Math.hypot((p[0] - last[0]) * TILE, (p[1] - last[1]) * TILE) >= gap) ring.push(p);
  }
  return ring;
}

export function sandboxLevel() {
  const L = { ...blankLevel(), name: 'Elements sandbox', tiles: new Uint8Array(LEVEL_TILES), things: [] };
  const g = L.tiles;
  const rng = mulberry32(4242);
  const inMap = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
  const at = (x, y) => (inMap(x, y) ? g[y * MAP_W + x] : T.WATER);
  const put = (x, y, t) => {
    if (inMap(x, y)) g[y * MAP_W + x] = t;
  };
  const land = (t) => t !== T.WATER && t !== T.CLIFF;
  const oval = (cx, cy, rx, ry, t, ok = land) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) < 1 && ok(at(x, y))) put(x, y, t);
  };
  const box = (x0, y0, x1, y1, t) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, t);
  };
  // a straight line of tiles, over the ground `ok` allows
  const line = (x0, y0, x1, y1, t, ok) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
    for (let s = 0; s <= n; s++) {
      const x = Math.floor(x0 + ((x1 - x0) * s) / n);
      const y = Math.floor(y0 + ((y1 - y0) * s) / n);
      if (ok(at(x, y))) put(x, y, t);
    }
  };
  const grassy = (t) => t === T.GRASS || t === T.SAND;

  // ---- the ground ----

  // snow across the north, ash in the south-east, grass between, with a ragged coast
  for (let y = C.y - C.ry - 4; y <= C.y + C.ry + 4; y++) {
    for (let x = C.x - C.rx - 4; x <= C.x + C.rx + 4; x++) {
      const u = (x + 0.5 - C.x) / C.rx;
      const v = (y + 0.5 - C.y) / C.ry;
      if (Math.hypot(u, v) >= 1 + (vnoise(x, y, 8, 71) - 0.5) * 0.18) continue;
      const n = (vnoise(x, y, 10, 72) - 0.5) * 0.12;
      put(x, y, v + n < -0.46 ? T.SNOW : u + n > 0.3 && v + n > 0.3 ? T.ASH : T.GRASS);
    }
  }
  // beaches round the grassy coasts, then cliff faces below the south-facing shores that are left
  const shore = [];
  for (let y = C.y - C.ry - 4; y <= C.y + C.ry + 4; y++)
    for (let x = C.x - C.rx - 4; x <= C.x + C.rx + 4; x++) {
      if (at(x, y) !== T.GRASS) continue;
      let wet = false;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) wet ||= at(x + dx, y + dy) === T.WATER;
      if (wet) shore.push([x, y]);
    }
  for (const [x, y] of shore) put(x, y, T.SAND);
  const faced = new Set([T.GRASS, T.SNOW, T.ASH]);
  for (let y = C.y - C.ry - 4; y <= C.y + C.ry + 6; y++)
    for (let x = C.x - C.rx - 4; x <= C.x + C.rx + 4; x++)
      if (at(x, y) === T.WATER && faced.has(at(x, y - 1))) put(x, y, T.CLIFF);

  // the camp in the middle, and roads west to the pond and east to the farm
  const camp = { x: C.x, y: C.y + 3 };
  oval(camp.x, camp.y, 7, 4, T.PATH);
  line(camp.x - 7, camp.y, C.x - 15, C.y + 2, T.DIRT, grassy);
  line(camp.x + 7, camp.y - 1, C.x + 20, C.y - 1, T.DIRT, grassy);
  // the pond, with mud along its south bank for reeds
  const pond = { x: C.x - 21, y: C.y + 2 };
  oval(pond.x, pond.y + 1.2, 6.5, 4, T.MUD, grassy);
  oval(pond.x, pond.y, 5.5, 3.5, T.WATER);
  // the frozen pond in the snow
  const frozen = { x: C.x - 9, y: C.y - 18 };
  oval(frozen.x, frozen.y, 6, 2.6, T.ICE, (t) => t === T.SNOW);
  // the farm's field, hay along its foot
  const farm = { x0: C.x + 20, y0: C.y - 7, x1: C.x + 30, y1: C.y + 1 };
  for (let y = farm.y0; y <= farm.y1; y++)
    for (let x = farm.x0; x <= farm.x1; x++) if (land(at(x, y))) put(x, y, y >= farm.y1 - 1 ? T.HAY : T.FIELD);
  // the lava pool, and its stream down to the sea, steaming where it meets it
  const lava = { x: C.x + 21, y: C.y + 14 };
  oval(lava.x, lava.y, 2.8, 1.8, T.LAVA);
  line(lava.x, lava.y, lava.x + 7, C.y + C.ry + 2, T.LAVA, (t) => t === T.ASH || t === T.SAND);
  // the jetty, straight out from the south beach below the camp
  const jx = C.x - 6;
  let coast = camp.y;
  while (coast < MAP_H - 1 && land(at(jx, coast))) coast++;
  line(jx, camp.y + 4, jx, coast - 1, T.DIRT, grassy);
  box(jx, coast, jx + 1, coast + 7, T.WOOD);
  box(jx - 2, coast + 8, jx + 3, coast + 8, T.WOOD);
  L.ship = { x: (jx + 3.5) * TILE, y: (coast + 6) * TILE, dir: 'down' };
  // the test yard's own isle, its patches of ground, and the causeway out to it
  const yard = {
    x0: YARD.x - 3,
    y0: YARD.y - 4,
    x1: YARD.x + (YARD_THINGS[0].length - 1) * PITCH + 3,
    y1: YARD.y + YARD_THINGS.length * PITCH + 3,
  };
  box(yard.x0, yard.y0, yard.x1, yard.y1, T.GRASS);
  YARD_GROUND.forEach((id, c) => {
    const { x, y } = yardSpot(c, YARD_THINGS.length);
    const [tx, ty] = [Math.floor(x / TILE), Math.floor(y / TILE)];
    box(tx - 1, ty - 1, tx + 1, ty, T[id]);
  });
  let east = C.x;
  while (land(at(east + 1, CAUSEWAY[0]))) east++;
  for (const y of CAUSEWAY) for (let x = east - 2; x < yard.x0; x++) put(x, y, at(x, y) === T.GRASS ? T.DIRT : T.WOOD);

  // ---- what's set out on it ----

  const taken = new Uint8Array(LEVEL_TILES);
  const claim = (tx, ty, r) => {
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) if (inMap(tx + dx, ty + dy)) taken[(ty + dy) * MAP_W + tx + dx] = 1;
  };
  const free = (tx, ty, r) => {
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) if (!inMap(tx + dx, ty + dy) || taken[(ty + dy) * MAP_W + tx + dx]) return false;
    return true;
  };
  // trees and animals keep off the roads, the camp, the field, the water and the yard
  for (let i = 0; i < LEVEL_TILES; i++) if (g[i] !== T.GRASS && g[i] !== T.SNOW && g[i] !== T.ASH) taken[i] = 1;
  for (let y = yard.y0; y <= yard.y1; y++) for (let x = yard.x0; x <= yard.x1; x++) taken[y * MAP_W + x] = 1;
  const add = (type, props, tx, ty) => {
    const t = newThing(type, props, tx * TILE, ty * TILE);
    L.things.push(t);
    return t;
  };
  // set out standing at (tx, ty) in tiles, with the ground `r` tiles round it kept clear of trees
  const prop = (key, tx, ty, r = 1) => {
    claim(Math.floor(tx), Math.floor(ty - 0.01), r);
    return add('object', { key }, tx, ty);
  };
  // planted only where the ground is free, and is one of `soil`
  const plantAt = (key, tx, ty, soil = [T.GRASS]) => {
    const x = Math.floor(tx);
    const y = Math.floor(ty - 0.01);
    if (!soil.includes(at(x, y)) || !free(x, y, 1)) return;
    claim(x, y, 1);
    add('object', { key }, tx, ty);
  };
  // `n` tries at planting what `pick` picks, somewhere in a box of tiles
  const scatter = (x0, y0, x1, y1, n, pick, soil) => {
    for (let i = 0; i < n; i++) plantAt(pick(rng()), x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0), soil);
  };

  // the test yard
  YARD_THINGS.forEach((row, r) =>
    row.forEach((key, c) => {
      const { x, y } = yardSpot(c, r);
      add('object', { key }, x / TILE, y / TILE);
    }),
  );
  for (const y of CAUSEWAY) for (let x = C.x; x < yard.x0; x++) taken[y * MAP_W + x] = 1;

  // the camp: a bonfire, firewood, barrels, a workbench, a campfire and torches, and the start just south of the fire
  L.spawn = { x: (camp.x + 0.5) * TILE, y: (camp.y + 3.4) * TILE };
  claim(camp.x, camp.y + 3, 1);
  prop('bonfire', camp.x + 0.5, camp.y + 0.4, 2);
  prop('logPile', camp.x + 6, camp.y - 1, 2);
  prop('barrel', camp.x + 6.2, camp.y + 2.6);
  prop('barrel', camp.x + 7.4, camp.y + 3);
  prop('workbench', camp.x - 5.5, camp.y - 0.8);
  prop('campfire', camp.x - 5, camp.y + 3.2, 2);
  for (const [dx, dy] of [
    [-7, -3.2],
    [8, -3.2],
    [-7.5, 4.6],
    [8.5, 4.6],
  ])
    prop('torch', camp.x + dx, camp.y + dy);

  // every kind of dragon, grown and saddled, in a row north of the camp, and the fused breaths behind them
  const fused = Object.keys(FUSED_IDS)
    .map(fusedSpecies)
    .filter((f) => f);
  for (const [id, pal] of fused) L.species[id] = pal;
  const rowOf = (list, y) =>
    list.forEach(([id, sp], i) => {
      const tx = C.x + 0.5 + (i - (list.length - 1) / 2) * 5;
      claim(Math.floor(tx), Math.floor(y) - 1, 2);
      add('dragon', { species: id, stage: GROWN, saddled: true, name: sp.defaultName, flip: tx > C.x }, tx, y);
    });
  rowOf(
    GAME_SPECIES.map((id) => [id, DRAGON_SPECIES[id]]),
    C.y - 5,
  );
  rowOf(fused, C.y - 10);

  // the farm: a fence round the field with a gap for the road, a scarecrow, and an orchard below it
  for (let x = farm.x0; x <= farm.x1; x++) {
    prop('fenceH', x + 0.5, farm.y0 - 0.1, 0);
    prop('fenceH', x + 0.5, farm.y1 + 1.2, 0);
  }
  for (let y = farm.y0 + 1; y <= farm.y1 + 1; y++) {
    if (y < C.y - 2 || y > C.y) prop('fenceV', farm.x0 - 0.3, y + 0.2, 0);
    prop('fenceV', farm.x1 + 1.3, y + 0.2, 0);
  }
  prop('scarecrow', (farm.x0 + farm.x1) / 2, (farm.y0 + farm.y1) / 2);
  const orchard = ['appleTree', 'pearTree', 'cherryTree', 'plumTree'];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) plantAt(orchard[(i + j) % 4], farm.x0 + 0.5 + i * 3.2, farm.y1 + 6 + j * 3.6);

  // round the pond: reeds in the mud, lily pads, and logs on the bank
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.1 + (0.8 * i) / 8);
    const x = pond.x + Math.cos(a) * 6;
    const y = pond.y + 1 + Math.sin(a) * 3.8;
    if (at(Math.floor(x), Math.floor(y - 0.01)) === T.MUD) add('object', { key: 'reeds' }, x, y);
  }
  for (const [dx, dy] of [
    [-2, -1],
    [1.5, 0.5],
    [3, -1.5],
  ])
    add('object', { key: 'lilyPad' }, pond.x + dx, pond.y + dy);
  prop('fallenLog', pond.x + 8, pond.y - 4);
  prop('fallenLog', pond.x - 3, pond.y - 6);

  // a thicket of brambles between the camp and the forest, close enough together for a fire to run through
  for (let i = 0; i < 8; i++) prop('bramble', C.x - 15 + (i % 4) * 1.5, C.y + 9.5 + Math.floor(i / 4) * 1.3, 0);

  // north: the barrels iced in behind a ring of glacier ice, crystals, and snowy pines and boulders
  const cache = { x: C.x + 10, y: C.y - 18 };
  claim(Math.floor(cache.x), Math.floor(cache.y), 4);
  for (const [x, y] of ovalRing(cache.x, cache.y, 2.6, 1.7, 10)) add('object', { key: 'iceWall' }, x, y);
  add('object', { key: 'barrel' }, cache.x - 0.5, cache.y + 0.2);
  add('object', { key: 'barrel' }, cache.x + 0.8, cache.y + 0.5);
  prop('iceCrystal', frozen.x + 8, frozen.y - 1);
  prop('iceCrystal', frozen.x - 8, frozen.y + 1);
  scatter(C.x - 32, C.y - 27, C.x + 32, C.y - 12, 80, (r) => (r < 0.8 ? 'snowPine' : 'boulderSnow'), [T.SNOW]);

  // south-east: dead trees, dark boulders and ore in the ash
  const ashy = (r) => (r < 0.4 ? 'deadTree' : r < 0.7 ? 'boulderDark' : r < 0.9 ? 'ore' : 'goldOre');
  scatter(C.x + 10, C.y + 8, C.x + 34, C.y + 25, 45, ashy, [T.ASH]);

  // west: the forest round the pond, then a few oaks, bushes and boulders over the meadows
  const forest = (r) =>
    r < 0.3
      ? 'pine'
      : r < 0.5
        ? 'pine2'
        : r < 0.72
          ? 'oak'
          : r < 0.8
            ? 'fern'
            : r < 0.88
              ? 'bushPink'
              : r < 0.93
                ? 'glowcaps'
                : r < 0.97
                  ? 'fallenLog'
                  : 'boulder';
  scatter(C.x - 36, C.y - 14, C.x - 11, C.y + 22, 160, forest);
  const meadow = (r) => (r < 0.4 ? 'oak' : r < 0.6 ? 'bushYellow' : r < 0.8 ? 'bushPink' : 'boulder');
  scatter(C.x - 11, C.y - 13, C.x + 34, C.y + 24, 45, meadow);

  // the animals, each on its own kind of ground: frogs by the pond, rabbits and deer about the meadows and forest,
  // penguins on the snow
  const nearWater = (tx, ty) => {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (at(tx + dx, ty + dy) === T.WATER) return true;
    return false;
  };
  const roam = (kind, n, x0, y0, x1, y1) => {
    for (let k = 0, placed = 0; k < 2000 && placed < n; k++) {
      const tx = Math.floor(x0 + rng() * (x1 - x0));
      const ty = Math.floor(y0 + rng() * (y1 - y0));
      if (!WILD[kind].tiles.includes(at(tx, ty)) || !free(tx, ty, 0)) continue;
      if (kind === 'frog' && !nearWater(tx, ty)) continue;
      claim(tx, ty, 0);
      add('animal', { kind }, tx + 0.5, ty + 0.8);
      placed++;
    }
  };
  roam('frog', 3, pond.x - 9, pond.y - 6, pond.x + 9, pond.y + 7);
  roam('rabbit', 5, C.x - 12, C.y - 3, C.x + 14, C.y + 20);
  roam('deer', 3, C.x - 34, C.y - 12, C.x - 12, C.y + 20);
  roam('hedgehog', 2, C.x - 30, C.y - 10, C.x - 12, C.y + 18);
  roam('penguin', 4, C.x - 26, C.y - 26, C.x + 4, C.y - 13);
  return L;
}
