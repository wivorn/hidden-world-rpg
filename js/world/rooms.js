// Interiors: every building's room, laid out as rows below the map, with its walls, rugs and furniture.

import {
  EMBLEM,
  MAP_H,
  MAP_W,
  PAL,
  ROOM_Y,
  ROWS,
  T,
  TILE,
  alongLine,
  drawShield,
  glyph,
  hash,
  inBlob,
  lavaTile,
  line,
  mulberry32,
  px,
  rect,
  setTile,
  shade,
  speckle,
  state,
  tileAt,
} from '../game.js';

// Furniture and NPC spots are in floor tiles from the room's top-left; `wall` items hang on the
// back wall at a floor column. The doorway is the bottom-middle tile.
export const ROOMS = {
  home: {
    name: 'your house',
    w: 10,
    h: 6,
    wall: [
      ['window', 1.5],
      // the shelf clear of the mirror (6.3, below), the shield clear of the shelf
      ['shelf', 8],
      ['shield', 9.5],
    ],
    rugs: [[2.5, 3, 4, 2.4, '#a8432f']],
    furniture: [
      ['bed', 1, 2.1],
      ['hearth', 4.5, 0.2],
      ['mirror', 6.3, 0],
      ['backpack', 2.4, 1.6],
      ['toolBelt', 3.4, 1.7],
      ['bareTable', 7, 3.9],
      ['stool', 5.6, 3.7],
      ['stool', 8.4, 3.7],
      ['chest', 9.2, 1],
      ['barrel', 0.6, 5.7],
    ],
  },
  // the gardener's, behind her seed shop
  cottage: {
    name: "the gardener's cottage",
    w: 8,
    h: 5,
    wall: [
      ['window', 2],
      ['shelf', 6],
    ],
    rugs: [[3, 2.6, 3, 2, '#5a8a32']],
    furniture: [
      ['bed', 1, 2.1],
      ['hearth', 4, 0.2],
      ['planter', 6.4, 1.4],
      ['table', 6, 3.6],
      ['stool', 4.7, 3.4],
    ],
  },
  hall: {
    name: 'the great hall',
    w: 16,
    h: 9,
    wall: [
      ['shield', 1.5],
      ['tapestry', 4],
      ['shield', 6],
      ['tapestry', 13],
      ['shield', 15.5],
    ],
    rugs: [[6.5, 2, 4, 6.5, '#8a1d21']],
    furniture: [
      ['wallMap', 11, 0],
      ['throne', 8.5, 1.3],
      ['bonfire', 8.5, 5.6],
      ['torch', 0.6, 0.9],
      ['torch', 16.4, 0.9],
      ['bench', 3, 3.2],
      ['longTable', 3, 4.9],
      ['bench', 3, 6.2],
      ['bench', 13.5, 3.2],
      ['longTable', 13.5, 4.9],
      ['bench', 13.5, 6.2],
    ],
  },
  smithy: {
    name: 'the forge',
    w: 8,
    h: 5,
    wall: [
      ['rack', 1.5],
      ['window', 4],
      ['rack', 6.5],
    ],
    rugs: [],
    furniture: [
      ['bed', 7, 2.1],
      ['hearth', 4, 0.2],
      ['anvil', 4, 2.8],
      ['vat', 2.4, 4.5],
      ['table', 1.5, 1.6],
      ['barrel', 0.6, 4.6],
    ],
  },
  hut: {
    name: "the hermit's hut",
    w: 6,
    h: 4,
    wall: [
      ['shelf', 1.2],
      ['window', 5],
    ],
    rugs: [[2.2, 2.4, 2.5, 1.5, '#6a6a3a']],
    furniture: [
      ['bed', 0.9, 2.1],
      ['hearth', 3.5, 0.2],
      ['stool', 4.7, 2.7],
      ['chest', 5.4, 1],
    ],
  },
  // Carved out of rock by carveCave rather than walled; its spots are in tiles from the top-left.
  cave: { name: 'the ice cave', cave: true, w: 70, h: 64, wall: [], rugs: [], furniture: [] },
  sandCave: { name: 'the sand cave', cave: true, sand: true, w: 44, h: 34, wall: [], rugs: [], furniture: [] },
  // laid out after the caves so rooms already in old saves keep their place
  weaverHouse: {
    name: "the weaver's house",
    w: 8,
    h: 5,
    wall: [
      ['window', 2],
      ['shelf', 6],
    ],
    rugs: [[2.2, 2.4, 3, 2, '#3d7d78']],
    furniture: [
      ['bed', 1, 2.1],
      ['hearth', 4, 0.2],
      ['loom', 6.5, 1.9],
      ['yarnBasket', 7.3, 4.5],
      ['yarnBasket', 6.2, 4.7],
      ['stool', 3.6, 3.4],
    ],
  },
  seamstressHouse: {
    name: "the seamstress's house",
    w: 8,
    h: 5,
    wall: [
      ['shelf', 2],
      ['window', 5.5],
    ],
    rugs: [[2.6, 2.4, 3, 2, '#b04a6e']],
    furniture: [
      ['bed', 7, 2.1],
      ['hearth', 3.5, 0.2],
      ['dressForm', 0.8, 1.7],
      ['dressForm', 2, 1.7],
      ['table', 5, 3.9],
      ['stool', 3.6, 3.7],
    ],
  },
  tannery: {
    name: 'the tannery',
    w: 8,
    h: 5,
    wall: [
      ['rack', 1.5],
      ['window', 5],
    ],
    rugs: [],
    furniture: [
      ['bed', 1, 2.1],
      ['hearth', 4, 0.2],
      ['hideFrame', 6.6, 2],
      ['vat', 7.2, 4.5],
      ['barrel', 0.6, 4.6],
      ['stool', 3.6, 3.2],
    ],
  },
  bakery: {
    name: 'the bakery',
    w: 9,
    h: 5,
    wall: [
      ['shelf', 3],
      ['window', 6.5],
    ],
    rugs: [[3.2, 2.6, 3, 1.8, '#c98a3c']],
    furniture: [
      ['oven', 1.4, 1.5],
      ['table', 4.7, 3.4],
      ['stool', 3.3, 3.2],
      ['stool', 6.1, 3.2],
      ['bed', 8, 2.1],
      ['barrel', 0.6, 4.6],
    ],
  },
  workshop: {
    name: "the carpenter's workshop",
    w: 9,
    h: 5,
    wall: [
      ['rack', 1.5],
      ['window', 4.5],
      ['shelf', 7.4],
    ],
    rugs: [],
    furniture: [
      ['workbench', 4.5, 2.2],
      ['logPile', 1.4, 1.4],
      ['stool', 4.5, 3.6],
      ['bed', 8, 2.1],
      ['barrel', 0.6, 4.6],
    ],
  },
  shepherdHouse: {
    name: "the shepherd's house",
    w: 8,
    h: 5,
    wall: [
      ['window', 2],
      ['shelf', 6],
    ],
    rugs: [[2.5, 2.6, 3, 2, '#8f3b2e']],
    furniture: [
      ['bed', 1, 2.1],
      ['bed', 2.5, 2.1],
      ['hearth', 4.6, 0.2],
      ['table', 6, 3.1],
      ['stool', 4.7, 2.9],
      ['yarnBasket', 7.3, 4.6],
    ],
  },
  archerHouse: {
    name: "the archer's house",
    w: 8,
    h: 5,
    wall: [
      ['rack', 1.5],
      ['window', 4],
      ['shield', 6.8],
    ],
    rugs: [[2.4, 2.6, 3, 2, '#55703c']],
    furniture: [
      ['bed', 7, 2.1],
      ['hearth', 3.5, 0.2],
      ['table', 2, 3.6],
      ['stool', 3.4, 3.4],
      ['barrel', 0.6, 4.6],
      ['barrel', 7.4, 4.6],
    ],
  },
  guardHouse: {
    name: "the guard's house",
    w: 9,
    h: 5,
    wall: [
      ['shield', 1.2],
      ['window', 3],
      ['shield', 7.5],
    ],
    rugs: [[3, 2.6, 3, 2, '#6b4a2e']],
    furniture: [
      ['bed', 1, 2.1],
      ['bed', 2.6, 2.1],
      ['hearth', 5, 0.2],
      ['table', 7, 3.4],
      ['stool', 5.6, 3.2],
      ['barrel', 8.4, 4.6],
    ],
  },
  fisherHouse: {
    name: "the sailor's house",
    w: 8,
    h: 5,
    wall: [
      ['window', 2],
      ['shelf', 6],
    ],
    rugs: [[2.5, 2.6, 3, 2, '#3b5c6c']],
    furniture: [
      ['bed', 5.4, 2.1],
      ['bed', 7, 2.1],
      ['hearth', 3.2, 0.2],
      ['table', 1.8, 3.3],
      ['stool', 3.2, 3.1],
      ['barrel', 0.6, 4.6],
      ['barrel', 1.6, 4.8],
    ],
  },
  chiefHouse: {
    name: "the chief's house",
    w: 10,
    h: 6,
    wall: [
      ['shield', 1.5],
      ['tapestry', 5],
      ['shield', 8.5],
    ],
    rugs: [[3.5, 2.6, 4, 2.4, '#7a4f2e']],
    furniture: [
      ['bed', 1, 2.1],
      ['hearth', 5, 0.2],
      ['table', 7.5, 3.6],
      ['stool', 6.1, 3.4],
      ['stool', 8.9, 3.4],
      ['barrel', 0.6, 5.7],
      ['barrel', 9.4, 5.7],
    ],
  },
  woodcutterHut: {
    name: "the woodcutter's hut",
    w: 7,
    h: 4,
    wall: [
      ['window', 1.5],
      ['rack', 5.2],
    ],
    rugs: [[2, 2.2, 2.5, 1.5, '#6a6a3a']],
    furniture: [
      ['bed', 0.9, 2.1],
      ['hearth', 3.5, 0.2],
      ['logPile', 5.6, 1.6],
      ['stool', 4.8, 3],
    ],
  },
  fireCave: { name: 'the fire cave', cave: true, fire: true, w: 34, h: 46, wall: [], rugs: [], furniture: [] },
  fishShack: {
    name: "the fisherman's shack",
    w: 6,
    h: 4,
    wall: [
      ['window', 1.5],
      ['rack', 4.5],
    ],
    rugs: [[2.2, 2.2, 2.4, 1.5, '#3b5c6c']],
    furniture: [
      ['bed', 0.9, 2.1],
      ['barrel', 5.4, 3.7],
      ['barrel', 4.5, 3.9],
      ['stool', 3.4, 2.6],
    ],
  },
  // reached only by being swallowed by the maelstrom, and left only on the jet (see whirlpool.js)
  grotto: { name: 'the drowned grotto', cave: true, sea: true, w: 76, h: 62, wall: [], rugs: [], furniture: [] },
};

// The ice cave is a maze of cells `pitch` tiles apart; the mouth opens under the `entry` cell of the bottom row,
// and the strip above the top row hides the egg's chamber.
const MAZE = { cols: 11, rows: 8, pitch: 6, x0: 5.5, y0: 15.5, entry: 5, seed: 4417 };
const mazeX = (c) => MAZE.x0 + c * MAZE.pitch;
const mazeY = (r) => MAZE.y0 + r * MAZE.pitch;

// The drowned grotto under the maelstrom, in tiles from its top-left: calm basins joined by channels whose current
// runs one way only, from the first point of each to its last. The ship drops into the `arrive` basin; the egg lies
// on the islet in the `egg` basin, and the jet that throws the ship back up to the sea rises in the `jet` basin.
export const GROTTO = {
  basins: {
    arrive: [38, 52, 9, 5.5],
    left: [18, 36, 6, 4.5],
    leftTop: [18, 14, 6, 4.5],
    egg: [38, 10, 10, 6.5],
    jet: [38, 32, 5.5, 4.5],
    right: [58, 36, 6, 4.5],
    rightTop: [58, 14, 6, 4.5],
  },
  channels: [
    [
      [31, 48],
      [22, 43],
      [18, 40],
    ],
    [
      [18, 32],
      [18, 18],
    ],
    [
      [24, 13],
      [29, 11],
    ],
    [
      [13, 11],
      [5, 17],
      [5, 49],
      [13, 57.5],
      [29, 56.5],
    ],
    [
      [38, 17],
      [38, 27],
    ],
    [
      [33, 33],
      [24, 35],
    ],
    [
      [45, 48],
      [54, 43],
      [58, 40],
    ],
    [
      [58, 32],
      [58, 18],
    ],
    [
      [63, 11],
      [71, 17],
      [71, 49],
      [63, 57.5],
      [47, 56.5],
    ],
  ],
  width: 3.6,
  islet: [38, 9.6, 3.8, 2.5],
  egg: [38, 9.4],
};

// Lay the rooms out left to right: walls take one column each side, two rows on top, one below.
{
  let x = 2;
  for (const r of Object.values(ROOMS)) {
    r.rx = x;
    r.ry = ROOM_Y;
    if (r.sea) {
      // no door: its `door` spot is where the ship comes down, under the eye of the maelstrom
      r.door = r.rx + GROTTO.basins.arrive[0];
      r.doorY = r.ry + GROTTO.basins.arrive[1];
      r.px = { x0: r.rx * TILE, y0: r.ry * TILE, x1: (r.rx + r.w) * TILE, y1: (r.ry + r.h) * TILE };
    } else if (r.cave) {
      r.door = r.rx + Math.floor(r.sand || r.fire ? r.w / 2 : mazeX(MAZE.entry));
      r.doorY = r.ry + r.h - 1;
      r.px = { x0: r.rx * TILE, y0: r.ry * TILE, x1: (r.rx + r.w) * TILE, y1: (r.ry + r.h) * TILE };
    } else {
      r.door = r.rx + 1 + Math.floor(r.w / 2);
      r.doorY = r.ry + r.h + 2;
      r.px = { x0: r.rx * TILE, y0: r.ry * TILE, x1: (r.rx + r.w + 2) * TILE, y1: (r.ry + r.h + 3) * TILE };
    }
    x += r.w + 5;
  }
}
export const inCave = () => !!state.indoors?.cave;
export const caveSpot = (x, y) => [ROOMS.cave.rx + x, ROOMS.cave.ry + y];
export const sandSpot = (x, y) => [ROOMS.sandCave.rx + x, ROOMS.sandCave.ry + y];
export const fireSpot = (x, y) => [ROOMS.fireCave.rx + x, ROOMS.fireCave.ry + y];
export const grottoSpot = (x, y) => [ROOMS.grotto.rx + x, ROOMS.grotto.ry + y];

// Basins and channels flooded, and a sandy islet in the egg's basin.
function carveGrotto(r) {
  const at = (t) => (x, y) => {
    if (x > 0 && y > 0 && x < r.w - 1 && y < r.h - 1) setTile(r.rx + x, r.ry + y, t);
  };
  Object.values(GROTTO.basins).forEach(([x, y, rx, ry], i) => inBlob(x, y, rx, ry, 4701 + i, 0.2, at(T.WATER)));
  for (const pts of GROTTO.channels) alongLine(pts, GROTTO.width, at(T.WATER));
  inBlob(...GROTTO.islet, 4720, 0.15, at(T.CAVE));
}

// The fire cave inside the volcano: from the mouth a tunnel climbs in switchbacks, stairs on every rise, past lava
// seeping out of the walls, to the chamber at the top and its pool of lava. `r.steps` holds the stair tiles.
export const FIRE_POOL = { x: 17.5, y: 8.5, rx: 4, ry: 2.2 };
function carveFireCave(r) {
  const inside = (x, y) => x > 0 && y > 0 && x < r.w - 1 && y < r.h - 1;
  const floor = (x, y) => {
    if (inside(x, y)) setTile(r.rx + x, r.ry + y, T.CAVE);
  };
  const mid = r.door - r.rx + 0.5;
  const turns = [
    [mid, r.h - 1],
    [mid, 40],
    [6, 40],
    [6, 32],
    [28, 32],
    [28, 24],
    [8, 24],
    [8, 16],
    [mid, 12],
  ];
  alongLine(turns, 1.6, floor);
  inBlob(mid, 10, 11, 6.5, 4601, 0.25, floor);
  r.steps = new Set();
  for (const [x, y0, y1] of [
    [6, 33, 39],
    [28, 25, 31],
    [8, 17, 23],
  ]) {
    for (let y = y0; y <= y1; y++)
      for (let dx = -1; dx <= 1; dx++) r.steps.add((r.ry + y) * MAP_W + r.rx + Math.floor(x + dx));
  }
  const seep = (x, y) => {
    if (inside(x, y) && tileAt(r.rx + x, r.ry + y) === T.WALL) setTile(r.rx + x, r.ry + y, T.LAVA);
  };
  for (const [x, y, rx, ry] of [
    [12, 42.6, 1.6, 0.9],
    [3.4, 36, 0.9, 1.6],
    [17, 34.6, 1.8, 0.9],
    [30.6, 28, 0.9, 1.6],
    [18, 21.4, 1.8, 0.9],
    [5.4, 20, 0.9, 1.4],
  ]) {
    inBlob(x, y, rx, ry, 4602 + x, 0.2, seep);
  }
  inBlob(FIRE_POOL.x, FIRE_POOL.y, FIRE_POOL.rx, FIRE_POOL.ry, 4610, 0.15, (x, y) => {
    if (inside(x, y)) setTile(r.rx + x, r.ry + y, T.LAVA);
  });
  setTile(r.door, r.doorY, T.DOOR);
}

// The sand cave behind the sphinx: a pillared hall, a vault off each back corner and the sanctum at the far end.
function carveSandCave(r) {
  const floor = (x, y) => {
    if (x > 0 && y > 0 && x < r.w - 1 && y < r.h - 1) setTile(r.rx + x, r.ry + y, T.CAVE);
  };
  const mid = r.door - r.rx + 0.5;
  alongLine(
    [
      [mid, r.h - 1],
      [mid, r.h - 9],
    ],
    1.6,
    floor,
  );
  inBlob(mid, 18, 15, 7.5, 4501, 0.25, floor);
  inBlob(6, 9, 4, 3, 4502, 0.3, floor);
  alongLine(
    [
      [10, 15],
      [6.5, 10],
    ],
    1.3,
    floor,
  );
  inBlob(39, 9, 4, 3, 4503, 0.3, floor);
  alongLine(
    [
      [35, 15],
      [38.5, 10],
    ],
    1.3,
    floor,
  );
  inBlob(mid, 5, 6, 3, 4504, 0.25, floor);
  alongLine(
    [
      [mid, 11],
      [mid, 6],
    ],
    1.4,
    floor,
  );
  setTile(r.door, r.doorY, T.DOOR);
}

// A winding maze, the same every game: one way between any two cells, and plenty of dead ends. A grotto pool,
// gold seams and crystal grottoes sit at the ends of some; from the dead end farthest along the top row a
// one-tile crack climbs to the egg's chamber, which no other tunnel comes near. Where things go is kept in
// `r.spots`, in tiles from the cave's top-left, for placeIslands.
function carveCave(r) {
  const at = (x, y, t) => {
    if (x > 0 && y > 0 && x < r.w - 1 && y < r.h - 1) setTile(r.rx + x, r.ry + y, t);
  };
  const floor = (x, y) => at(x, y, T.CAVE);
  const { cols, rows, entry, seed } = MAZE;
  const rng = mulberry32(seed);
  const id = (c, w) => w * cols + c;
  const cells = Array.from({ length: cols * rows }, (_, i) => ({ c: i % cols, w: Math.floor(i / cols), links: [] }));
  const STEPS = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  // depth-first from the mouth, picking a random unvisited neighbour each step
  const start = cells[id(entry, rows - 1)];
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const cell = stack[stack.length - 1];
    const next = STEPS.filter(([dc]) => cell.c + dc >= 0 && cell.c + dc < cols)
      .map(([dc, dw]) => cells[id(cell.c + dc, cell.w + dw)])
      .filter((n) => n && !seen.has(n));
    if (!next.length) {
      stack.pop();
      continue;
    }
    const n = next[Math.floor(rng() * next.length)];
    cell.links.push(n);
    n.links.push(cell);
    seen.add(n);
    stack.push(n);
  }

  const cx = (cell) => mazeX(cell.c);
  const cy = (cell) => mazeY(cell.w);
  for (const cell of cells) {
    inBlob(cx(cell), cy(cell), 1.7 + rng() * 0.6, 1.5 + rng() * 0.5, seed + id(cell.c, cell.w), 0.4, floor);
    for (const n of cell.links) {
      if (id(n.c, n.w) < id(cell.c, cell.w)) continue;
      const bend = (rng() - 0.5) * 1.6;
      const mx = (cx(cell) + cx(n)) / 2 + (n.w !== cell.w ? bend : 0);
      const my = (cy(cell) + cy(n)) / 2 + (n.c !== cell.c ? bend : 0);
      alongLine(
        [
          [cx(cell), cy(cell)],
          [mx, my],
          [cx(n), cy(n)],
        ],
        1.2 + rng() * 0.3,
        floor,
      );
    }
  }
  const mouthX = mazeX(entry);
  alongLine(
    [
      [mouthX, r.h - 1],
      [mouthX, cy(start)],
    ],
    1.5,
    floor,
  );
  inBlob(mouthX, r.h - 3.5, 2.6, 1.8, seed - 1, 0.3, floor);
  setTile(r.door, r.doorY, T.DOOR);

  // how far each cell is from the mouth, walking
  const dist = new Map([[start, 0]]);
  for (const q = [start]; q.length;) {
    const cell = q.shift();
    for (const n of cell.links)
      if (!dist.has(n)) {
        dist.set(n, dist.get(cell) + 1);
        q.push(n);
      }
  }
  const farthest = (list) => list.reduce((a, b) => (dist.get(b) > dist.get(a) ? b : a));
  const ends = cells.filter((cell) => cell.links.length === 1 && cell !== start);
  // a spot in the cell pushed back against a wall with no tunnel through it
  const nook = (cell, k = 1.1) => {
    const open = STEPS.filter(([dc, dw]) => !cell.links.some((n) => n.c - cell.c === dc && n.w - cell.w === dw));
    const [dc, dw] = open[Math.floor(rng() * open.length)] || [0, 0];
    return [cx(cell) + dc * k, cy(cell) + dw * k];
  };

  const top = ends.filter((cell) => cell.w === 0);
  const eggEnd = farthest(top.length ? top : cells.filter((cell) => cell.w === 0));
  const ex = Math.max(7, Math.min(r.w - 8, cx(eggEnd) + (eggEnd.c < cols / 2 ? 3 : -3)));
  const side = Math.sign(ex - cx(eggEnd));
  alongLine(
    [
      [cx(eggEnd), cy(eggEnd) - 1],
      [cx(eggEnd), 11.5],
      [cx(eggEnd) + side, 10],
      [ex, 7.5],
    ],
    1,
    floor,
  );
  inBlob(ex, 5.5, 4.5, 2.6, seed + 999, 0.4, floor);

  const taken = new Set([eggEnd, start, ...eggEnd.links]);
  const pick = (list) => {
    const free = list.filter((cell) => !taken.has(cell));
    if (!free.length) return null;
    const cell = farthest(free);
    taken.add(cell);
    return cell;
  };
  const pool = pick(ends.filter((cell) => cell.c < cols / 2));
  const poolAt = nook(pool, 1.2);
  inBlob(cx(pool), cy(pool), 2.5, 2.1, seed + 7, 0.3, floor);
  inBlob(...poolAt, 1.3, 1, seed + 8, 0.3, (x, y) => at(x, y, T.WATER));
  const goldEnds = [1, 2, 3, 4].map(() => pick(ends.filter((cell) => cell.c >= cols / 2))).filter(Boolean);
  const crystalEnds = [1, 2].map(() => pick(ends)).filter(Boolean);
  const rest = cells.filter((cell) => !taken.has(cell));
  const shuffled = rest
    .map((cell) => [rng(), cell])
    .sort((a, b) => a[0] - b[0])
    .map(([, cell]) => cell);
  r.spots = {
    egg: [ex, 6.2],
    eggCrystals: [
      [ex - 3, 5],
      [ex + 3.2, 6.6],
    ],
    glowcaps: [...shuffled.slice(0, 14).map((cell) => nook(cell)), [cx(pool) - (poolAt[0] - cx(pool)), cy(pool) + 0.8]],
    gold: goldEnds.map((cell) => nook(cell, 1.3)),
    crystals: crystalEnds.map((cell) => nook(cell, 1.2)),
    stalagmites: shuffled.slice(14, 26).map((cell) => nook(cell, 1.3)),
  };
}

// Absolute tile coordinates of a spot given in a room's floor tiles.
export const roomSpot = (r, x, y) => [r.rx + 1 + x, r.ry + 2 + y];

export function buildRooms() {
  for (let y = MAP_H; y < ROWS; y++) for (let x = 0; x < MAP_W; x++) setTile(x, y, T.VOID);
  for (const r of Object.values(ROOMS)) {
    if (r.cave) {
      for (let y = r.ry; y < r.ry + r.h; y++) for (let x = r.rx; x < r.rx + r.w; x++) setTile(x, y, T.WALL);
      if (r.sand) carveSandCave(r);
      else if (r.fire) carveFireCave(r);
      else if (r.sea) carveGrotto(r);
      else carveCave(r);
      continue;
    }
    for (let y = r.ry; y <= r.ry + r.h + 2; y++) {
      for (let x = r.rx; x <= r.rx + r.w + 1; x++) {
        const inside = x > r.rx && x <= r.rx + r.w && y >= r.ry + 2 && y <= r.ry + r.h + 1;
        setTile(x, y, inside ? T.FLOOR : T.WALL);
      }
    }
    setTile(r.door, r.ry + r.h + 2, T.DOOR);
  }
}

const BEAM = '#3a2414';

function drawWallItem(g, kind, cx, top) {
  if (kind === 'window') {
    rect(g, cx - 7, top + 6, 14, 13, PAL.woodDeep);
    rect(g, cx - 6, top + 7, 12, 11, '#9fd2fa');
    rect(g, cx - 6, top + 7, 12, 3, '#d6efff');
    rect(g, cx - 1, top + 7, 2, 11, PAL.woodDark);
    rect(g, cx - 6, top + 12, 12, 1, PAL.woodDark);
    rect(g, cx - 8, top + 18, 16, 2, PAL.woodLight);
  } else if (kind === 'shelf') {
    rect(g, cx - 13, top + 17, 26, 2, PAL.woodLight);
    rect(g, cx - 13, top + 19, 26, 1, PAL.woodDeep);
    for (const x of [cx - 10, cx + 9]) rect(g, x, top + 20, 2, 4, PAL.woodDeep);
    const jars = [
      ['#c8553a', 3, 4],
      ['#d8c8a0', 3, 3],
      ['#4f7a8c', 2, 5],
      ['#b8874f', 3, 4],
      ['#8a8f5a', 2, 3],
    ];
    jars.forEach(([c, rx, h], i) => {
      const x = cx - 10 + i * 5;
      rect(g, x - rx + 1, top + 17 - h, rx * 2 - 1, h, c);
      px(g, x - rx + 1, top + 17 - h, shade(c, 0.35));
    });
  } else if (kind === 'shield') {
    drawShield(g, cx, top + 13, 6, PAL.red, PAL.cream);
  } else if (kind === 'tapestry') {
    rect(g, cx - 9, top + 3, 18, 2, PAL.woodDeep);
    rect(g, cx - 8, top + 5, 16, 20, PAL.red);
    rect(g, cx - 8, top + 5, 16, 1, '#d44a44');
    rect(g, cx + 6, top + 5, 2, 20, '#8a1d21');
    glyph(g, EMBLEM, cx - 4, top + 10, PAL.gold);
    for (let i = 0; i < 4; i++) rect(g, cx - 7 + i * 4, top + 25, 2, 2, PAL.gold);
  } else if (kind === 'rack') {
    rect(g, cx - 12, top + 8, 24, 2, PAL.woodDark);
    for (const [x, metal] of [
      [-8, true],
      [-2, false],
      [5, true],
    ]) {
      rect(g, cx + x, top + 10, 2, 14, PAL.woodLight);
      if (metal) rect(g, cx + x - 2, top + 10, 5, 4, '#8b8b94');
      else rect(g, cx + x - 2, top + 10, 6, 3, '#56565e');
    }
  }
}

export function drawRoom(g, r) {
  const X = r.rx * TILE;
  const Y = r.ry * TILE;
  const W = (r.w + 2) * TILE;
  const fy = Y + 2 * TILE;
  const fh = r.h * TILE;
  // floorboards
  for (let row = 0; row * 4 < fh; row++) {
    const y = fy + row * 4;
    const c = row % 3 === 0 ? '#a87444' : row % 3 === 1 ? '#9b6a3c' : '#8f6035';
    rect(g, X + TILE, y, r.w * TILE, 4, c);
    rect(g, X + TILE, y + 3, r.w * TILE, 1, '#6f4524');
    for (let x = X + TILE + ((row * 11) % 24); x < X + W - TILE; x += 24 + (row % 2) * 8)
      rect(g, x, y, 1, 3, '#6f4524');
  }
  for (const [x, y, w, h, c] of r.rugs) {
    const rx = X + TILE + x * TILE;
    const ry = fy + y * TILE;
    rect(g, rx, ry, w * TILE, h * TILE, shade(c, -0.3));
    rect(g, rx + 2, ry + 2, w * TILE - 4, h * TILE - 4, c);
    rect(g, rx + 5, ry + 5, w * TILE - 10, h * TILE - 10, shade(c, 0.15));
    rect(g, rx + 7, ry + 7, w * TILE - 14, h * TILE - 14, c);
  }
  g.fillStyle = 'rgba(0,0,0,0.22)';
  g.fillRect(X + TILE, fy, r.w * TILE, 5);
  // back wall of stacked logs
  for (let i = 0; i < 4; i++) {
    const y = Y + i * 8;
    rect(g, X, y, W, 8, i % 2 ? '#7d4a24' : '#6a3d1d');
    rect(g, X, y + 1, W, 1, '#9b6334');
    rect(g, X, y + 7, W, 1, '#4a2914');
  }
  rect(g, X, Y, W, 3, BEAM);
  rect(g, X, fy - 2, W, 2, BEAM);
  for (const [kind, x] of r.wall) drawWallItem(g, kind, X + TILE + Math.round(x * TILE), Y);
  // side and front walls, seen from above
  for (const x of [X, X + W - TILE]) {
    rect(g, x, Y, TILE, (r.h + 3) * TILE, BEAM);
    rect(g, x === X ? x + TILE - 3 : x, fy, 3, fh + TILE, '#5a3418');
  }
  const by = fy + fh;
  rect(g, X, by, W, TILE, BEAM);
  rect(g, X + TILE, by, r.w * TILE, 3, '#5a3418');
  const dx = r.door * TILE;
  rect(g, dx, by, TILE, TILE, '#8f6035');
  rect(g, dx + 2, by + 1, TILE - 4, TILE - 3, '#c9a36a');
  for (let y = by + 4; y < by + TILE - 2; y += 3) rect(g, dx + 3, y, TILE - 6, 1, '#a8804f');
}

const caveOpen = (t) => t === T.CAVE || t === T.WATER || t === T.DOOR;

export function caveTile(g, x, y) {
  const X = x * TILE;
  const Y = y * TILE;
  const t = tileAt(x, y);
  if (t === T.CAVE) {
    speckle(g, x, y, X, Y, '#2c3444', '#3c4658', '#20262f', 10);
    if (hash(x, y, 61) < 0.14) {
      const ix = X + 2 + Math.floor(hash(x, y, 62) * 8);
      const iy = Y + 3 + Math.floor(hash(x, y, 63) * 9);
      rect(g, ix, iy, 5, 2, '#4e6a82');
      rect(g, ix + 1, iy, 2, 1, '#8fb4cc');
    }
    if (!caveOpen(tileAt(x, y - 1))) {
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(X, Y, 16, 4);
    }
  } else if (t === T.WATER) {
    rect(g, X, Y, 16, 16, '#0f2a36');
    if (hash(x, y, 64) < 0.6)
      rect(g, X + 2 + Math.floor(hash(x, y, 65) * 9), Y + 3 + Math.floor(hash(x, y, 66) * 10), 5, 1, '#2a5a6a');
    if (!caveOpen(tileAt(x, y - 1))) rect(g, X, Y, 16, 2, '#3a4456');
  } else if (t === T.DOOR) {
    rect(g, X, Y, 16, 16, '#9fb8c8');
    rect(g, X + 2, Y, 12, 16, '#dceaf2');
    rect(g, X + 4, Y + 6, 8, 10, '#f4f8fb');
  } else if (caveOpen(tileAt(x, y + 1))) {
    // a rock face above open floor, frosted along the top
    rect(g, X, Y, 16, 16, '#3a4456');
    rect(g, X, Y, 16, 4, '#141822');
    rect(g, X, Y + 13, 16, 3, '#262d3a');
    for (let i = 0; i < 3; i++) {
      const ix = X + 2 + Math.floor(hash(x, y, 70 + i) * 12);
      rect(g, ix, Y + 4, 1, 3 + Math.floor(hash(x, y, 73 + i) * 5), '#7fa0b8');
    }
    if (hash(x, y, 76) < 0.4) rect(g, X + 3 + Math.floor(hash(x, y, 77) * 9), Y + 8, 3, 2, '#4e5a70');
  } else {
    let edge = false;
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ])
      if (caveOpen(tileAt(x + dx, y + dy))) edge = true;
    rect(g, X, Y, 16, 16, edge ? '#141822' : '#06080c');
  }
}

// Swept sandstone underfoot; carved faces above, now and then cut with old signs.
export function sandCaveTile(g, x, y) {
  const X = x * TILE;
  const Y = y * TILE;
  const t = tileAt(x, y);
  if (t === T.CAVE) {
    speckle(g, x, y, X, Y, '#b08850', '#c49a5e', '#94703e', 12);
    if (hash(x, y, 81) < 0.25)
      rect(
        g,
        X + Math.floor(hash(x, y, 82) * 10),
        Y + 2 + Math.floor(hash(x, y, 83) * 12),
        4 + Math.floor(hash(x, y, 84) * 4),
        1,
        '#8a6436',
      );
    if (!caveOpen(tileAt(x, y - 1))) {
      g.fillStyle = 'rgba(30,14,0,0.4)';
      g.fillRect(X, Y, 16, 4);
    }
  } else if (t === T.DOOR) {
    rect(g, X, Y, 16, 16, '#e4cd8a');
    rect(g, X + 2, Y, 12, 16, '#f1dfa6');
  } else if (caveOpen(tileAt(x, y + 1))) {
    rect(g, X, Y, 16, 16, '#9a6a36');
    rect(g, X, Y, 16, 4, '#2a1808');
    rect(g, X, Y + 4, 16, 1, '#b8844a');
    rect(g, X, Y + 13, 16, 3, '#7a4e26');
    if (hash(x, y, 85) < 0.35) {
      const sign = Math.floor(hash(x, y, 86) * 4);
      const gx = X + 5;
      const gy = Y + 6;
      const c = '#5e3a1a';
      if (sign === 0) {
        rect(g, gx + 2, gy, 2, 2, c);
        rect(g, gx + 2, gy + 3, 2, 4, c);
        rect(g, gx, gy + 3, 6, 1, c);
      } else if (sign === 1) {
        rect(g, gx, gy + 2, 6, 2, c);
        px(g, gx + 3, gy + 3, '#e8c070');
        rect(g, gx + 1, gy + 5, 1, 2, c);
      } else if (sign === 2) {
        line(g, gx, gy + 6, gx + 3, gy, c);
        line(g, gx + 3, gy, gx + 6, gy + 6, c);
      } else {
        rect(g, gx, gy + 1, 1, 6, c);
        rect(g, gx + 2, gy + 3, 1, 4, c);
        rect(g, gx + 4, gy, 1, 7, c);
      }
    }
  } else {
    let edge = false;
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ])
      if (caveOpen(tileAt(x + dx, y + dy))) edge = true;
    rect(g, X, Y, 16, 16, edge ? '#2a1808' : '#0c0602');
  }
}

// Deep green-blue water flecked with light; pale sand on the islet; dark wet rock above, grown over with kelp and
// coral where it meets the water.
const GROTTO_CORAL = ['#e0607a', '#f0a050', '#c86ad8', '#5ad8c0'];
export function grottoTile(g, x, y) {
  const X = x * TILE;
  const Y = y * TILE;
  const t = tileAt(x, y);
  if (t === T.WATER) {
    rect(g, X, Y, 16, 16, '#0d3444');
    if (hash(x, y, 101) < 0.5)
      rect(g, X + 1 + Math.floor(hash(x, y, 102) * 10), Y + 2 + Math.floor(hash(x, y, 103) * 12), 4, 1, '#1c5466');
    if (hash(x, y, 104) < 0.15)
      px(g, X + Math.floor(hash(x, y, 105) * 15), Y + Math.floor(hash(x, y, 106) * 15), '#4fb8c8');
    if (!caveOpen(tileAt(x, y - 1))) rect(g, X, Y, 16, 2, '#1a3038');
  } else if (t === T.CAVE) {
    speckle(g, x, y, X, Y, '#b8ae88', '#cfc49c', '#9a9070', 12);
    if (hash(x, y, 107) < 0.2) {
      const sx = X + 3 + Math.floor(hash(x, y, 108) * 9);
      const sy = Y + 4 + Math.floor(hash(x, y, 109) * 8);
      rect(g, sx, sy, 3, 2, '#f4e8d4');
      px(g, sx + 1, sy, '#e0a8a0');
    }
  } else if (caveOpen(tileAt(x, y + 1))) {
    rect(g, X, Y, 16, 16, '#1e3a40');
    rect(g, X, Y, 16, 4, '#081418');
    rect(g, X, Y + 13, 16, 3, '#14282c');
    for (let i = 0; i < 2; i++) {
      const kx = X + 2 + Math.floor(hash(x, y, 110 + i) * 12);
      const h = 4 + Math.floor(hash(x, y, 112 + i) * 7);
      for (let k = 0; k < h; k++) px(g, kx + (k % 4 < 2 ? 0 : 1), Y + 16 - k, k % 3 ? '#2f7a4a' : '#4fa060');
    }
    if (hash(x, y, 114) < 0.45) {
      const c = GROTTO_CORAL[Math.floor(hash(x, y, 115) * 4)];
      const cx = X + 3 + Math.floor(hash(x, y, 116) * 10);
      rect(g, cx - 1, Y + 12, 3, 4, c);
      px(g, cx - 2, Y + 11, c);
      px(g, cx + 2, Y + 10, c);
      px(g, cx, Y + 12, shade(c, 0.4));
    }
  } else {
    let edge = false;
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ])
      if (caveOpen(tileAt(x + dx, y + dy))) edge = true;
    rect(g, X, Y, 16, 16, edge ? '#0c1c20' : '#03080a');
    if (edge && hash(x, y, 117) < 0.3)
      px(
        g,
        X + Math.floor(hash(x, y, 118) * 15),
        Y + Math.floor(hash(x, y, 119) * 15),
        GROTTO_CORAL[Math.floor(hash(x, y, 120) * 4)],
      );
  }
}

// Black rock underfoot, warmer and redder near the lava; stairs cut across the rises; scorched faces above.
const fireOpen = (t) => t === T.CAVE || t === T.DOOR || t === T.LAVA;
export function fireCaveTile(g, x, y) {
  const X = x * TILE;
  const Y = y * TILE;
  const t = tileAt(x, y);
  if (t === T.LAVA) return lavaTile(g, x, y, X, Y);
  if (t === T.CAVE) {
    speckle(g, x, y, X, Y, '#5e4a42', '#735a4e', '#4a3a34', 10);
    if (ROOMS.fireCave.steps.has(y * MAP_W + x)) {
      for (const sy of [0, 8]) {
        rect(g, X, Y + sy, 16, 2, '#2e221e');
        rect(g, X, Y + sy + 2, 16, 1, '#8a6e60');
      }
    } else if (hash(x, y, 91) < 0.18) {
      rect(g, X + 2 + Math.floor(hash(x, y, 92) * 9), Y + 3 + Math.floor(hash(x, y, 93) * 10), 4, 1, '#7a2a10');
    }
    if (!fireOpen(tileAt(x, y - 1))) {
      g.fillStyle = 'rgba(0,0,0,0.4)';
      g.fillRect(X, Y, 16, 4);
    }
  } else if (t === T.DOOR) {
    rect(g, X, Y, 16, 16, '#c8a070');
    rect(g, X + 2, Y, 12, 16, '#e8c890');
  } else if (fireOpen(tileAt(x, y + 1))) {
    rect(g, X, Y, 16, 16, '#4e3a34');
    rect(g, X, Y, 16, 4, '#160c0a');
    rect(g, X, Y + 13, 16, 3, '#33231f');
    if (hash(x, y, 94) < 0.45)
      line(g, X + 3 + Math.floor(hash(x, y, 95) * 8), Y + 5, X + 5 + Math.floor(hash(x, y, 96) * 8), Y + 11, '#8a2a0e');
  } else {
    let edge = false;
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ])
      if (fireOpen(tileAt(x + dx, y + dy))) edge = true;
    rect(g, X, Y, 16, 16, edge ? '#1e1210' : '#080404');
  }
}
