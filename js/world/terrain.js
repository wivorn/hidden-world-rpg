// The world map: the tile kinds, the map arrays, and generating the islands and the sea from seeded noise.

import {
  JUNGLE_MAZE,
  TILE,
  buildRooms,
  hash,
  lavaShore,
  setTile,
  setTileAt,
  springTiles,
  terraceMountain,
  tier,
  tileHeight,
  tileSlope,
} from '../game.js';

export const MAP_W = 640;
export const MAP_H = 480;
// The village island is authored in its own 136x112 coordinate space, placed here in the world.
export const OX = 172;
export const OY = 124;
export const T = {
  WATER: 0,
  GRASS: 1,
  PATH: 2,
  WOOD: 3,
  DIRT: 4,
  CLIFF: 5,
  STAIRS: 6,
  FALL: 7,
  HAY: 8,
  SAND: 9,
  FLOOR: 10,
  WALL: 11,
  VOID: 12,
  DOOR: 13,
  ROCK: 14,
  SNOW: 15,
  MOUNT: 16,
  SPRING: 17,
  ASH: 18,
  LAVA: 19,
  ICE: 20,
  FIELD: 21,
  JUNGLE: 22,
  CAVE: 23,
  HOLE: 24,
  MUD: 25,
};
// Building interiors live in a strip of rows below the outdoor map; the ice cave is the tallest.
export const ROOM_Y = MAP_H + 2;
export const ROWS = MAP_H + 68;

export const map = new Uint8Array(MAP_W * ROWS);
export const woodNS = new Uint8Array(MAP_W * ROWS);
export const seaDist = new Uint8Array(MAP_W * ROWS);
// Lakes, rivers and pools: water that gets no sea cliffs.
export const inland = new Uint8Array(MAP_W * MAP_H);
// Steps into the mountain mass, for its snow; 255 marks the volcano's black rock.
export const elev = new Uint8Array(MAP_W * MAP_H);

export const inBounds = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < ROWS;
export const tileAt = (x, y) => (inBounds(x, y) ? map[y * MAP_W + x] : T.WATER);
const WALKABLE = new Set([
  T.GRASS,
  T.PATH,
  T.DIRT,
  T.HAY,
  T.STAIRS,
  T.SAND,
  T.ROCK,
  T.SNOW,
  T.ASH,
  T.ICE,
  T.FIELD,
  T.JUNGLE,
  T.CAVE,
  T.MUD,
]);
export const isLand = (t) => WALKABLE.has(t);
export const isSolidTile = (t) =>
  t === T.WATER ||
  t === T.CLIFF ||
  t === T.FALL ||
  t === T.WALL ||
  t === T.VOID ||
  t === T.MOUNT ||
  t === T.LAVA ||
  t === T.SPRING ||
  t === T.HOLE;
export const isWet = (t) => t === T.WATER || t === T.SPRING;
// An ice-fishing hole takes a line but is too small to swim or dive into, so it isn't wet.
export const isFishable = (t) => isWet(t) || t === T.HOLE;

// village-local tile access
export const lt = (x, y) => tileAt(x + OX, y + OY);
const ls = (x, y, t) => setTile(x + OX, y + OY, t);

// Smooth value noise in 0..1 with features about `s` tiles across.
export function vnoise(x, y, s, seed) {
  const fx = x / s;
  const fy = y / s;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const u = fx - ix;
  const v = fy - iy;
  const su = u * u * (3 - 2 * u);
  const sv = v * v * (3 - 2 * v);
  const a = hash(ix, iy, seed);
  const b = hash(ix + 1, iy, seed);
  const c = hash(ix, iy + 1, seed);
  const d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}

function fillA(x0, y0, x1, y1, t, only) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!only || only.includes(tileAt(x, y))) setTile(x, y, t);
    }
  }
}
const fill = (x0, y0, x1, y1, t, only) => fillA(x0 + OX, y0 + OY, x1 + OX, y1 + OY, t, only);

function boardwalkA(x0, y0, x1, y1, northSouth) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const t = tileAt(x, y);
      if (t === T.WATER || t === T.CLIFF) {
        setTile(x, y, T.WOOD);
        woodNS[y * MAP_W + x] = northSouth ? 1 : 0;
      }
    }
  }
}
const boardwalk = (x0, y0, x1, y1, ns) => boardwalkA(x0 + OX, y0 + OY, x1 + OX, y1 + OY, ns);

// An east-west bridge over whatever water lies in the box, squared off to span it in one piece.
function bridge(x0, y0, x1, y1) {
  let a = x1;
  let b = x0;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++)
      if (lt(x, y) === T.WATER) {
        a = Math.min(a, x);
        b = Math.max(b, x);
      }
  for (let y = y0; y <= y1; y++) {
    for (let x = a - 1; x <= b + 1; x++) {
      ls(x, y, T.WOOD);
      woodNS[(y + OY) * MAP_W + x + OX] = 0;
    }
  }
}

// Calls fn for every tile within `r` of the polyline.
export function alongLine(pts, r, fn) {
  const seen = new Set();
  for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, ay] = pts[k];
    const [bx, by] = pts[k + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    for (let y = Math.floor(Math.min(ay, by) - r); y <= Math.ceil(Math.max(ay, by) + r); y++) {
      for (let x = Math.floor(Math.min(ax, bx) - r); x <= Math.ceil(Math.max(ax, bx) + r); x++) {
        const u = Math.max(0, Math.min(1, ((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / len2));
        if (Math.hypot(x + 0.5 - ax - u * dx, y + 0.5 - ay - u * dy) >= r || seen.has(x * 4096 + y)) continue;
        seen.add(x * 4096 + y);
        fn(x, y);
      }
    }
  }
}

// Calls fn for every tile inside an ellipse whose edge is roughened by noise.
export function inBlob(cx, cy, rx, ry, seed, rough, fn) {
  for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y++) {
    for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
      const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
      if (d < 1 + (vnoise(x, y, 3, seed) - 0.5) * rough) fn(x, y);
    }
  }
}

export const wetL = (x, y) => {
  ls(x, y, T.WATER);
  if (inBounds(x + OX, y + OY)) inland[(y + OY) * MAP_W + x + OX] = 1;
};
const wetA = (x, y) => {
  setTile(x, y, T.WATER);
  if (inBounds(x, y)) inland[y * MAP_W + x] = 1;
};

export const ISLANDS = [
  { id: 'hermit', x: 396, y: 70, rx: 28, ry: 18, ground: T.GRASS, beach: 1, seed: 11 },
  { id: 'jungle', x: 410, y: 280, rx: 22, ry: 15, ground: T.JUNGLE, beach: 2, seed: 12 },
  // the swamp: a lobe of mud and murky pools joined to the jungle isle's south-east corner, where the crocodiles live
  { id: 'swamp', x: 424, y: 297, rx: 18, ry: 10, ground: T.MUD, beach: 0, seed: 24 },
  { id: 'ruin', x: 52, y: 292, rx: 20, ry: 15, ground: T.GRASS, beach: 1, seed: 13 },
  { id: 'frozen', x: 70, y: 60, rx: 20, ry: 14, ground: T.SNOW, beach: 0, seed: 14 },
  { id: 'speck', x: 262, y: 324, rx: 22, ry: 14, ground: T.SAND, beach: 0, seed: 15 },
  { id: 'volcano', x: 250, y: 50, rx: 24, ry: 17, ground: T.ASH, beach: 0, seed: 16 },
  { id: 'hawk', x: 60, y: 180, rx: 24, ry: 16, ground: T.GRASS, beach: 0, seed: 17 },
  // little islets scattered across the open sea, each with a chest of something to find: four hold a piece of a
  // map that marks where a dragon egg lies (`mark`, a place on the world map), and one the sailor's rune note
  {
    id: 'isletNorth',
    x: 160,
    y: 38,
    rx: 7,
    ry: 5,
    ground: T.SNOW,
    beach: 2,
    seed: 18,
    islet: { trees: 'snowPine', loot: ['iron', 'iron', 'emerald'], mark: 'cave' },
  },
  {
    id: 'isletEast',
    x: 346,
    y: 150,
    rx: 7,
    ry: 5,
    ground: T.GRASS,
    beach: 2,
    seed: 19,
    islet: { trees: 'pine2', loot: ['ruby', 'gold', 'goblet'], mark: 'ruin' },
  },
  {
    id: 'isletWest',
    x: 140,
    y: 246,
    rx: 6,
    ry: 5,
    ground: T.GRASS,
    beach: 2,
    seed: 20,
    islet: { trees: 'oak', loot: ['gold', 'gold', 'emerald'], note: true },
  },
  {
    id: 'isletSouth',
    x: 340,
    y: 322,
    rx: 7,
    ry: 5,
    ground: T.SAND,
    beach: 0,
    seed: 21,
    islet: { trees: 'palm', loot: ['ruby', 'emerald', 'goblet'], mark: 'speck' },
  },
  {
    id: 'isletFar',
    x: 446,
    y: 172,
    rx: 6,
    ry: 5,
    ground: T.JUNGLE,
    beach: 2,
    seed: 22,
    islet: { trees: 'palm', loot: ['crown', 'gold'], mark: 'jungle' },
  },
  { id: 'tor', x: 560, y: 128, rx: 22, ry: 15, ground: T.GRASS, beach: 0, seed: 23 },
];
export const isle = (id) => ISLANDS.find((i) => i.id === id);

// The barrow on top of Stormcrown Tor, in tiles; the skrill's egg lies on its crown. `sockets` are the six stone
// sockets for lightning rods at the corners of a hexagon round it, east first and going clockwise.
export const TOR_AT = {
  x: isle('tor').x + 1,
  y: isle('tor').y - 1,
  sockets: [0, 1, 2, 3, 4, 5].map((i) => [Math.cos((i * Math.PI) / 3) * 3.6, Math.sin((i * Math.PI) / 3) * 2.4 + 0.2]),
};

// The maelstrom's eye, in tiles, out in the open sea to the far south-east.
export const MAELSTROM = { x: 520, y: 395 };

// The sky island, in tiles: the middle of its maze, high over the open sea east of the jungle isle (see skyisle.js).
export const SKY_ISLE = { x: 520, y: 250 };
// Its maze of cloud banks, `cell` pixels to a square: `#` is cloud bank, `S` the gap the sun shines in through,
// `P` a prism, `G` the great prism and `i` the island round it. The sunbeam comes in through `S` heading south.
// `facings` are where the prisms start, in reading order. Each prism turns the beam between two sides: facing 0
// joins north and east, 1 east and south, 2 south and west, 3 west and north.
export const SKY_MAZE = {
  cell: 56,
  rows: [
    '#####S#####',
    '#P...P...P#',
    '#.##.#.##.#',
    '#.#.....#.#',
    '#P..iGi..P#',
    '#.#.iii.#.#',
    '#.#..#..#.#',
    '#....#....#',
    '####...####',
  ],
  facings: [3, 1, 2, 1, 2],
};

// The dragon roost's ground point on the hermit's isle, and the box of tiles cleared around it.
export const ROOST_AT = { x: isle('hermit').x + 14, y: isle('hermit').y - 1 };
export const inRoostSite = (x, y) => Math.abs(x - ROOST_AT.x) < 7 && y > ROOST_AT.y - 3.5 && y < ROOST_AT.y + 6.5;
// The dragon nursery's, west of the hut, with its fence's lines in tiles from that point.
export const NURSERY_AT = { x: isle('hermit').x - 14, y: isle('hermit').y + 0.5 };
export const NURSERY_PEN = { x: 4.6, top: -2.4, bottom: 4.2 };
export const inNurserySite = (x, y) =>
  Math.abs(x - NURSERY_AT.x) < 5.4 && y > NURSERY_AT.y - 3.2 && y < NURSERY_AT.y + 5;

// The rune stones that wake the ruin's egg, in order; each broken wall carves one of them.
// All nine stones wake in this order. The ruin's broken walls only remember the first four; a sailor's note in a
// skerry chest has the whole of it.
export const RUIN_ORDER = [6, 1, 8, 3, 0, 5, 2, 7, 4];
// Two rings of reef round the ruin isle, each with a single gap: in from the east, round by the north, in from the west.
export const REEF_RINGS = [
  { grow: [8, 7], gap: Math.PI },
  { grow: [17, 15], gap: 0 },
];
const REEF_GAP = 3.5;
export const reef = new Uint8Array(MAP_W * MAP_H);
export const isReef = (tx, ty) => inBounds(tx, ty) && ty < MAP_H && reef[ty * MAP_W + tx] === 1;
// Hawk Rock, in rows and columns from the isle's middle: the plateau, down to row `strip`, stands two levels above the
// lowland and is ringed by cliff; its bluff runs down to row `bluff`, but for the `low` columns, where a scree slope
// piled against it leaves one level to climb, down to row `scree`. The rapids cross the plateau along the `stream` rows,
// pouring off its east rim; a rock spur splits the lowland at the `spur` columns, but for a gap at the `gap` rows.
export const HAWK = {
  strip: 3,
  bluff: 7,
  scree: 9,
  low: [-14, -10],
  stream: [-1, 1],
  spur: [-5, -4],
  gap: [11, 12],
  cache: [2, -8],
};
export const rapids = new Uint8Array(MAP_W * MAP_H);
export const isRapids = (tx, ty) => inBounds(tx, ty) && ty < MAP_H && rapids[ty * MAP_W + tx] === 1;
// Swamp water: lake water that touches mud, and all the water joined to it. It's drawn murky green-brown and still.
export const murk = new Uint8Array(MAP_W * MAP_H);
export const isMurk = (tx, ty) => inBounds(tx, ty) && ty < MAP_H && murk[ty * MAP_W + tx] === 1;
// The volcano's cone stands on the black-rock tiles of its foot; x, y is the middle of its base.
export const VOLCANO = { x: 250, y: 53 };

// village landmarks, in village tiles
const mtnEdge = (x) =>
  30.5 + 2.2 * Math.sin(x * 0.13 + 1) + (vnoise(x, 0, 6, 21) - 0.5) * 5 - Math.max(0, 38 - x) * 1.7;
const SPRINGS = [
  [105.5, 36.6, 2.8, 2],
  [112.2, 35.2, 3.6, 2.5],
  [118.2, 38.4, 2.5, 1.7],
];
export const CLEARING = { x: 20, y: 57, rx: 6.5, ry: 4.5 };
// The last row of the great hall's terrace, in village rows; the face below it runs right across the island.
const TERRACE_EDGE = 42;
export const BAY = { x: 85, y: 104, rx: 10.5, ry: 6.5 };

export function computeSeaDist() {
  const q = [];
  for (let i = 0; i < map.length; i++) {
    if (map[i] === T.WATER || map[i] === T.WOOD || i >= MAP_W * MAP_H) seaDist[i] = 255;
    else {
      seaDist[i] = 0;
      q.push(i);
    }
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    const x = i % MAP_W;
    const y = (i - x) / MAP_W;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!inBounds(x + dx, y + dy)) continue;
        const j = i + dy * MAP_W + dx;
        if (seaDist[j] > seaDist[i] + 1) {
          seaDist[j] = seaDist[i] + 1;
          q.push(j);
        }
      }
    }
  }
}

// Lake water touching mud is swamp water, and so is all the lake water joined to it.
export function markMurk() {
  murk.fill(0);
  const q = [];
  const spread = (j) => {
    if (j < 0 || j >= MAP_W * MAP_H || murk[j] || map[j] !== T.WATER || !inland[j]) return;
    murk[j] = 1;
    q.push(j);
  };
  for (let i = 0; i < MAP_W * MAP_H; i++) {
    const x = i % MAP_W;
    if (
      map[i] === T.WATER &&
      inland[i] &&
      [i - MAP_W, i + MAP_W, x > 0 ? i - 1 : -1, x < MAP_W - 1 ? i + 1 : -1].some((j) => map[j] === T.MUD)
    )
      spread(i);
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    const x = i % MAP_W;
    for (const j of [i - MAP_W, i + MAP_W, x > 0 ? i - 1 : -1, x < MAP_W - 1 ? i + 1 : -1]) spread(j);
  }
}

// Rock bands two tiles thick in open water; the rings wobble together so the channel between them keeps its width.
function markReefs() {
  const r = isle('ruin');
  for (let y = r.y - 40; y <= r.y + 40; y++) {
    for (let x = r.x - 48; x <= r.x + 48; x++) {
      if (!inBounds(x, y) || y >= MAP_H) continue;
      const i = y * MAP_W + x;
      if (map[i] !== T.WATER || inland[i] || seaDist[i] < 2) continue;
      const dx = x + 0.5 - r.x;
      const dy = y + 0.5 - r.y;
      for (const ring of REEF_RINGS) {
        const rx = r.rx + ring.grow[0];
        const ry = r.ry + ring.grow[1];
        const a = Math.atan2(dy / ry, dx / rx);
        const reach = Math.hypot(rx * Math.cos(a), ry * Math.sin(a));
        const wobble = 0.8 * Math.sin(a * 3 + 1) + 0.6 * Math.sin(a * 5 + 2);
        const off = Math.hypot(dx, dy) - reach - wobble;
        const gapAt = Math.abs(Math.atan2(Math.sin(a - ring.gap), Math.cos(a - ring.gap))) * reach;
        if (Math.abs(off) < 1 && gapAt > REEF_GAP) reef[i] = 1;
      }
    }
  }
}

export function computeElev() {
  const q = [];
  for (let i = 0; i < MAP_W * MAP_H; i++) {
    if (elev[i] === 255) continue;
    if (map[i] === T.MOUNT) elev[i] = 254;
    else {
      elev[i] = 0;
      q.push(i);
    }
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    const x = i % MAP_W;
    for (const j of [i - MAP_W, i + MAP_W, x > 0 ? i - 1 : -1, x < MAP_W - 1 ? i + 1 : -1]) {
      if (j < 0 || j >= MAP_W * MAP_H || elev[j] !== 254) continue;
      elev[j] = Math.min(250, elev[i] + 1);
      q.push(j);
    }
  }
}

export function generateMap() {
  // the village island
  for (let y = -3; y < 115; y++) {
    for (let x = -3; x < 139; x++) {
      const nx = (x + 0.5 - 68) / 64;
      const ny = (y + 0.5 - 56) / 52;
      const n = vnoise(x, y, 10, 7) - 0.5 + (vnoise(x, y, 4, 8) - 0.5) * 0.35;
      if (Math.abs(nx) ** 2.6 + Math.abs(ny) ** 2.6 < 1 + n * 0.3) ls(x, y, T.GRASS);
    }
  }
  for (const isl of ISLANDS) {
    const s = Math.max(3, Math.min(isl.rx, isl.ry) / 2.2);
    for (let y = isl.y - isl.ry - 3; y <= isl.y + isl.ry + 3; y++) {
      for (let x = isl.x - isl.rx - 3; x <= isl.x + isl.rx + 3; x++) {
        const d = Math.abs((x + 0.5 - isl.x) / isl.rx) ** 2.6 + Math.abs((y + 0.5 - isl.y) / isl.ry) ** 2.6;
        if (d < 1 + (vnoise(x, y, s, isl.seed) - 0.5) * 0.5) setTile(x, y, isl.ground);
      }
    }
  }

  // smooth out single-tile noise
  const copy = map.slice();
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      const i = y * MAP_W + x;
      let n = 0;
      let land = T.GRASS;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const t = copy[i + dy * MAP_W + dx];
          if ((dx || dy) && t !== T.WATER) {
            n++;
            land = t;
          }
        }
      }
      if (copy[i] !== T.WATER && n < 3) setTileAt(i, T.WATER);
      else if (copy[i] === T.WATER && n > 5) setTileAt(i, land);
    }
  }

  // beaches: whole shoreline on sandy isles, north shores elsewhere
  for (const isl of ISLANDS) {
    if (!isl.beach) continue;
    const r = isl.beach;
    const marks = [];
    for (let y = isl.y - isl.ry - 3; y <= isl.y + isl.ry + 3; y++) {
      for (let x = isl.x - isl.rx - 3; x <= isl.x + isl.rx + 3; x++) {
        if (tileAt(x, y) !== isl.ground) continue;
        let wet = r === 1 && tileAt(x, y - 1) === T.WATER;
        if (r === 2)
          for (let dy = -r; dy <= r; dy++)
            for (let dx = -r; dx <= r; dx++) if (tileAt(x + dx, y + dy) === T.WATER) wet = true;
        if (wet) marks.push([x, y]);
      }
    }
    for (const [x, y] of marks) setTile(x, y, T.SAND);
  }

  villageTerrain();
  terraceMountain();
  islandTerrain();
  markMurk();

  // the open sea lies at 0, and land nothing has raised at 1
  for (let i = 0; i < MAP_W * MAP_H; i++)
    tileHeight[i] = map[i] === T.WATER && !inland[i] ? 0 : Math.max(1, tileHeight[i]);
  castFaces();

  villageGround();
  buildRooms();
  computeSeaDist();
  markReefs();
  computeElev();
  for (let i = 0; i < MAP_W * MAP_H; i++) {
    if (map[i] === T.SPRING) springTiles.push(i);
    if (
      map[i] === T.LAVA &&
      (map[i - 1] === T.WATER || map[i + 1] === T.WATER || map[i + MAP_W] === T.WATER || map[i + MAP_W] === T.CLIFF)
    )
      lavaShore.push(i);
  }
}

// Where the ground drops away to the south it breaks off in a rock face FACE_ROWS rows high for each level it drops,
// painted over the lower ground at its foot, and water pouring over the drop is a waterfall. Sand, mud, scree slopes
// and planks go gently down instead, and a river meets the sea at the sea's own level. The mountain carves its own
// faces (terraceMountain).
const FACE_ROWS = 2;
const SLOPING = new Set([T.SAND, T.MUD, T.LAVA, T.WOOD]);

function castFaces() {
  for (let x = 0; x < MAP_W; x++) {
    for (let y = 0; y < MAP_H - 1; y++) {
      const i = y * MAP_W + x;
      if (tier[i] || tileSlope[i] || SLOPING.has(map[i])) continue;
      const pours = isWet(map[i]) || map[i] === T.FALL;
      for (let r = 1; y + r < MAP_H; r++) {
        const j = i + r * MAP_W;
        const drop = tileHeight[i] - tileHeight[j];
        if (drop <= 0 || r > drop * FACE_ROWS || tier[j] || (pours && !tileHeight[j])) break;
        setTileAt(j, pours ? T.FALL : T.CLIFF);
      }
    }
  }
}

// Mountains across the north (terraced by terraceMountain), the stream and waterfall,
// the river through the forest, the hot springs, and the harbour bay.
function villageTerrain() {
  for (let y = -3; y < 42; y++) {
    for (let x = 22; x < 139; x++) if (lt(x, y) === T.GRASS && y < mtnEdge(x)) ls(x, y, T.MOUNT);
  }
  // scree at the mountains' feet
  for (let y = 4; y < 44; y++) {
    for (let x = 22; x < 139; x++) {
      if (lt(x, y) !== T.GRASS) continue;
      let near = 9;
      for (let d = 1; d <= 3 && near > 3; d++) {
        if (lt(x, y - d) === T.MOUNT || lt(x - d, y) === T.MOUNT || lt(x + d, y) === T.MOUNT) near = d;
      }
      if (near === 1 || (near <= 3 && vnoise(x, y, 3, 24) > 0.3 + near * 0.12)) ls(x, y, T.ROCK);
    }
  }
  for (let y = 18; y < 43; y++) for (let x = 53; x <= 55; x++) if (lt(x, y) !== T.MOUNT) wetL(x, y);
  inBlob(53.5, 48.3, 4.2, 2.9, 25, 0.4, wetL);
  alongLine(
    [
      [52, 48.5],
      [45, 51],
      [39, 55.5],
      [34, 61],
      [29, 68],
      [23, 76],
      [17, 83],
      [11, 90],
      [4, 98],
    ],
    1.8,
    wetL,
  );
  inBlob(111, 36.5, 12, 6, 27, 0.5, (x, y) => {
    if (lt(x, y) === T.GRASS) ls(x, y, T.ROCK);
  });
  for (const [cx, cy, rx, ry] of SPRINGS)
    inBlob(cx, cy, rx, ry, 28, 0.8, (x, y) => {
      if (lt(x, y) === T.ROCK) ls(x, y, T.SPRING);
    });
  // the great hall's terrace, a level above the rest of the village, the mountain rising behind it
  for (let y = -3; y <= TERRACE_EDGE; y++) {
    for (let x = -3; x < 139; x++) {
      if (!inBounds(x + OX, y + OY)) continue;
      const i = (y + OY) * MAP_W + x + OX;
      if (map[i] !== T.WATER || inland[i]) tileHeight[i] = 2;
    }
  }
  inBlob(BAY.x, BAY.y, BAY.rx, BAY.ry, 26, 0.3, (x, y) => ls(x, y, T.WATER));
  for (let y = Math.floor(BAY.y - BAY.ry - 3); y <= BAY.y + BAY.ry + 3; y++) {
    for (let x = Math.floor(BAY.x - BAY.rx - 3); x <= BAY.x + BAY.rx + 3; x++) {
      if (
        lt(x, y) === T.GRASS &&
        ((x + 0.5 - BAY.x) / (BAY.rx + 2.5)) ** 2 + ((y + 0.5 - BAY.y) / (BAY.ry + 2.5)) ** 2 < 1
      )
        ls(x, y, T.SAND);
    }
  }
}

function villageGround() {
  const G = [T.GRASS];
  const GR = [T.GRASS, T.ROCK];
  const trail = (pts, t = T.DIRT) =>
    alongLine(pts, 1.1, (x, y) => {
      if (GR.includes(lt(x, y))) ls(x, y, t);
    });

  // steps down the face below the great hall's terrace: the trail west to the forest, the main road, the farm track
  fill(35, 43, 37, 44, T.STAIRS);
  fill(77, 43, 79, 44, T.STAIRS);
  fill(106, 43, 107, 44, T.STAIRS);
  // the great hall's forecourt at the terrace's edge, and the trails from it
  fill(71, 41, 85, 42, T.PATH, GR);
  trail([
    [70.5, 41.5],
    [66.5, 38.5],
    [64, 35],
    [63.8, 31],
  ]);
  trail([
    [63.5, 37],
    [57, 37],
    [47, 38],
    [40.5, 41],
    [36.5, 42.2],
    [36.5, 45.6],
    [33, 47.5],
    [28, 51.5],
    [22.5, 55.5],
  ]);
  trail([
    [86, 41.5],
    [96, 40.5],
    [103, 40.5],
    [106.5, 42.5],
  ]);
  trail([
    [106.5, 45],
    [107, 52],
    [106.5, 58.5],
  ]);
  boardwalk(53, 36, 55, 38, false);

  // the main road from the hall down to the square, and on south to the gate and the harbour
  fill(77, 45, 79, 52, T.PATH, G);
  for (let y = 50; y < 71; y++) {
    for (let x = 64; x < 93; x++) {
      if (((x + 0.5 - 78.5) / 10.5) ** 2 + ((y + 0.5 - 60.5) / 7.5) ** 2 < 1 && lt(x, y) === T.GRASS) ls(x, y, T.PATH);
    }
  }
  fill(77, 67, 79, 97, T.PATH, G);
  fill(52, 59, 67, 61, T.PATH, G);
  fill(38, 59, 51, 61, T.DIRT, G);
  bridge(30, 59, 40, 61);
  trail([
    [30.5, 60],
    [26, 58.5],
    [22, 57],
  ]);
  inBlob(CLEARING.x, CLEARING.y + 0.5, 3.2, 2, 29, 0.6, (x, y) => {
    if (lt(x, y) === T.GRASS) ls(x, y, T.DIRT);
  });
  fill(54, 58, 63, 58, T.DIRT, G);
  fill(90, 59, 106, 61, T.PATH, G);
  fill(107, 59, 116, 60, T.DIRT, G);
  fill(56, 78, 90, 79, T.PATH, G);
  fill(56, 86, 90, 87, T.PATH, G);
  fill(94, 74, 100, 79, T.DIRT, G);
  fill(112, 52, 119, 55, T.HAY, G);
  for (const [x, y] of [
    [108, 65],
    [117, 65],
    [108, 73],
    [117, 73],
  ])
    fill(x, y, x + 6, y + 5, T.FIELD, G);
  fill(115, 61, 116, 78, T.DIRT, G);
  boardwalk(79, 97, 80, 105, true);
}

function islandTerrain() {
  const h = isle('hermit');
  fillA(h.x + 3, h.y + 1, h.x + 6, h.y + 3, T.FIELD, [T.GRASS]);
  inBlob(h.x - 2, h.y + 1.5, 3.5, 1.6, 30, 0.5, (x, y) => {
    if (tileAt(x, y) === T.GRASS) setTile(x, y, T.DIRT);
  });

  // old paving round the ring of standing stones, and its avenue to the north beach
  const r = isle('ruin');
  const pave = (x, y) => {
    if (tileAt(x, y) !== T.GRASS || hash(x, y, 33) < 0.12) return;
    setTile(x, y, hash(x, y, 34) < 0.8 ? T.PATH : T.DIRT);
  };
  inBlob(r.x, r.y + 0.5, 7, 5, 35, 0.3, pave);
  for (let y = r.y - 16; y < r.y - 4; y++) for (let x = r.x - 1; x <= r.x + 1; x++) pave(x, y);

  // an oasis among the dunes: a spring-fed pool in a ring of grass
  const d = isle('speck');
  inBlob(d.x + 11, d.y + 5, 5, 3.4, 40, 0.5, (x, y) => {
    if (tileAt(x, y) === T.SAND) setTile(x, y, T.GRASS);
  });
  inBlob(d.x + 11, d.y + 5, 2.8, 1.7, 41, 0.4, wetA);

  hawkTerrain();
  swampTerrain();

  const f = isle('frozen');
  inBlob(f.x + 3, f.y - 1, 6, 3.5, 36, 0.5, (x, y) => {
    if (tileAt(x, y) === T.SNOW) setTile(x, y, T.ICE);
  });
  inBlob(f.x - 8, f.y + 6, 2.5, 1.5, 37, 0.5, (x, y) => {
    if (tileAt(x, y) === T.SNOW) setTile(x, y, T.ICE);
  });

  // the cone stands on solid black rock matching its sprite's outline
  const H = 95 / TILE;
  for (let y = Math.floor(VOLCANO.y - H); y < VOLCANO.y; y++) {
    const t = ((VOLCANO.y - y - 0.5) / H) ** (1 / 1.6);
    const half = 1 + (1 - t) * 4.25 - 0.3;
    for (let x = Math.floor(VOLCANO.x - half); x < VOLCANO.x + half; x++) {
      if (Math.abs(x + 0.5 - VOLCANO.x) >= half || tileAt(x, y) !== T.ASH) continue;
      setTile(x, y, T.MOUNT);
      elev[y * MAP_W + x] = 255;
    }
  }
  const lava = (x, y) => {
    if (tileAt(x, y) === T.ASH) setTile(x, y, T.LAVA);
  };
  alongLine(
    [
      [VOLCANO.x + 0.7, VOLCANO.y],
      [VOLCANO.x - 0.3, VOLCANO.y + 4],
      [VOLCANO.x + 1.2, VOLCANO.y + 8],
      [VOLCANO.x + 0.2, VOLCANO.y + 12],
      [VOLCANO.x + 1.2, VOLCANO.y + 18],
    ],
    0.9,
    lava,
  );
  alongLine(
    [
      [VOLCANO.x + 1.5, VOLCANO.y],
      [VOLCANO.x + 4, VOLCANO.y + 3],
      [VOLCANO.x + 6.5, VOLCANO.y + 5.5],
    ],
    0.8,
    lava,
  );
  inBlob(VOLCANO.x + 7, VOLCANO.y + 6, 1.8, 1.2, 38, 0.4, lava);

  // Stormcrown Tor: bare rock breaking through the heath, but for the ground round the barrow at the top
  const t = isle('tor');
  for (let y = t.y - t.ry - 3; y <= t.y + t.ry + 3; y++) {
    for (let x = t.x - t.rx - 3; x <= t.x + t.rx + 3; x++) {
      const near = Math.hypot((x + 0.5 - TOR_AT.x) / 7, (y + 0.5 - TOR_AT.y) / 5) < 1;
      if (!near && tileAt(x, y) === T.GRASS && vnoise(x, y, 3, 42) > 0.7) setTile(x, y, T.ROCK);
    }
  }
}

// The swamp: mud, and pools of still water, one broad lagoon in the middle and smaller ones round it. The pools keep
// two tiles of mud between them and the sea.
function swampTerrain() {
  const s = isle('swamp');
  const reach = (x, y) => Math.hypot((x + 0.5 - s.x) / s.rx, (y + 0.5 - s.y) / s.ry);
  const ashore = (x, y) => {
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++)
        if (tileAt(x + dx, y + dy) === T.WATER && !inland[(y + dy) * MAP_W + x + dx]) return false;
    return true;
  };
  // nothing below the jungle maze's south wall but plain mud, so its walls stand whole on dry ground
  const j = isle('jungle');
  const { cols, rows, pitch } = JUNGLE_MAZE;
  const clear = (x, y) =>
    y > Math.round(j.y - (rows * pitch) / 2) + rows * pitch + 1 ||
    x > Math.round(j.x - (cols * pitch) / 2) + cols * pitch + 1;
  const pool = (x, y) => {
    if (tileAt(x, y) === T.MUD && ashore(x, y) && clear(x, y)) wetA(x, y);
  };
  inBlob(s.x + 1, s.y + 0.5, 6, 3.2, 2401, 0.5, pool);
  for (let y = s.y - s.ry - 3; y <= s.y + s.ry + 3; y++) {
    for (let x = s.x - s.rx - 3; x <= s.x + s.rx + 3; x++) {
      if (tileAt(x, y) !== T.MUD || reach(x, y) > 0.85 || !clear(x, y)) continue;
      if (vnoise(x, y, 3.5, 2402) < 0.3) pool(x, y);
    }
  }
}

function hawkTerrain() {
  const k = isle('hawk');
  const x0 = k.x - k.rx - 3;
  const x1 = k.x + k.rx + 3;
  const y0 = k.y - k.ry - 3;
  const y1 = k.y + k.ry + 3;
  const land = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && tileAt(x, y) !== T.WATER;
  const coast = (x, y) =>
    [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].some(([a, b]) => !land(x + a, y + b));
  const inside = (v, [a, b], o) => v >= o + a && v <= o + b;
  const plan = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (!land(x, y)) continue;
      const dy = y - k.y;
      let t = T.GRASS;
      let h = 1;
      if (dy <= HAWK.strip) {
        const stream = inside(y, HAWK.stream, k.y);
        if (coast(x, y)) t = stream && x > k.x ? T.FALL : T.CLIFF;
        else if (stream) t = T.WATER;
        h = 3;
      } else if (inside(x, HAWK.low, k.x) && dy <= HAWK.scree) {
        t = T.ROCK;
        h = 2;
      } else if (dy <= HAWK.bluff) {
        // the bluff's face, cast by the plateau above (castFaces)
      } else if (inside(x, HAWK.spur, k.x) && !inside(y, HAWK.gap, k.y)) {
        t = T.CLIFF;
      } else if (coast(x, y)) {
        t = T.SAND;
      }
      plan.push([x, y, t, h]);
    }
  }
  for (const [x, y, t, h] of plan) {
    const i = y * MAP_W + x;
    if (t === T.WATER) {
      wetA(x, y);
      rapids[i] = 1;
    } else {
      setTile(x, y, t);
    }
    tileHeight[i] = h;
    tileSlope[i] = h === 2 ? 1 : 0;
  }
}
