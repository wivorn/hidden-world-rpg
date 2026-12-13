// Farming (the shovel, watering can, crops and seed packets, soil, planters), and the archery target, pillars,
// banners, torches, the bonfire and the grown dragon's frames.

import {
  CLOUD_TONES,
  DRAGON_AGES,
  DRAGON_FLAP_FRAMES,
  DRAGON_MIRRORS,
  DRAGON_RING,
  DRAGON_SCALES,
  DRAGON_VIEWS,
  EMBLEM,
  PAL,
  SPR,
  buildBabyDragon,
  buildDragonEgg,
  buildHeldEgg,
  cloudSprite,
  clump,
  def,
  dragonMouths,
  drawDragon,
  drawShield,
  ellipse,
  glyph,
  hash,
  line,
  makeCanvas,
  mirror,
  mulberry32,
  outline,
  pixelsOf,
  poly,
  px,
  rect,
  shade,
  sprite,
} from '../game.js';

// A shovel lying on the slant, as it's drawn in a pack: a D-shaped grip at the top right, the long wooden shaft, and
// the broad spade blade at the bottom left, square at its shoulders and coming to a point, light along its upper edge
// and shaded along its lower, with the socket's ridge running down its middle. Every pixel is placed by how far it
// lies along the shovel (u, from the blade's shoulders toward its point) and across it (v), and the dark outline is
// drawn round the lot by hand, so it closes the grip's loop.
export function buildShovel() {
  const W = 16;
  const at = Array.from({ length: W * W }, () => null);
  const [sx, sy] = [5.5, 10.5];
  const [dx, dy] = [-Math.SQRT1_2, Math.SQRT1_2];
  const [gx, gy] = [sx - dx * 11, sy - dy * 11];
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) {
      const [rx, ry] = [x + 0.5 - sx, y + 0.5 - sy];
      const u = rx * dx + ry * dy;
      const v = rx * -dy + ry * dx;
      const g = Math.hypot(x + 0.5 - gx, y + 0.5 - gy);
      const half = u < 4 ? 3 : 3 - (u - 4);
      let c = null;
      if (g > 1.2 && g < 2.2) c = PAL.woodDark;
      else if (u >= -0.4 && u <= 7 && Math.abs(v) <= half) {
        if (Math.abs(v) < 0.8 && u < 2.5) c = '#56565e';
        else if (v > 0 && v > half - 1) c = '#c9ccd4';
        else if (v < 0 && -v > half - 1) c = '#6e6e78';
        else c = v > 0 ? '#a4a6ae' : '#8b8b94';
      } else if (u < -0.4 && u > -9.5 && Math.abs(v) <= 1) c = v > 0 ? PAL.woodLight : PAL.wood;
      at[y * W + x] = c;
    }
  return sprite(
    W,
    W,
    (g) => {
      for (let y = 0; y < W; y++)
        for (let x = 0; x < W; x++) {
          const c = at[y * W + x];
          const near = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([ox, oy]) => {
            const [nx, ny] = [x + ox, y + oy];
            return nx >= 0 && ny >= 0 && nx < W && ny < W && at[ny * W + nx];
          });
          if (c) px(g, x, y, c);
          else if (near) px(g, x, y, '#22160f');
        }
    },
    false,
  );
}

const CAN_PAL = {
  h: '#2f4656',
  d: '#4f6e82',
  m: '#5a7c90',
  b: '#6a8ea4',
  l: '#9ab8c8',
  s: '#b8d4e0',
  r: '#d8eef8',
  w: '#e8f6ff',
};

// Three crisp, hand-pixelled side watering-can poses (0 upright 0°, 1 tilted +22°, 2 pouring +45°) on an exact integer
// grid around the shared upper-back handle grip (3, 5). The entire can (handle, barrel, spout, and sprinkler rose)
// rotates together as one rigid piece so `drawPour` never rotates a bitmap and every edge stays razor-sharp.
const WATERING_CAN_POSES = [
  [
    '................',
    '................',
    '................',
    '...hhhh.........',
    '..hh..h.........',
    '..h.lllll...sw..',
    '..h.bsbbm...drh.',
    '..h.bsmmm.bbdrw.',
    '..hhbbbbmbd.sr..',
    '....dddddd......',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  [
    '................',
    '................',
    '................',
    '...hh...........',
    '..hh.hh.........',
    '..h.lllh........',
    '.hh.bsbll.......',
    '.h.bsmmb........',
    '.hhbbmmb...sw...',
    '..dddmmbbbdrh...',
    '.....dddd.drw...',
    '...........sr...',
    '................',
    '................',
    '................',
    '................',
  ],
  [
    '................',
    '................',
    '................',
    '...hhh..........',
    '..hh.hh.........',
    '.hh.l.hh........',
    '.h.bsl.h........',
    '.hbsbmlh........',
    '.dbbmmbl........',
    '..ddmmb.........',
    '...ddmbb..sw....',
    '....dddbbdrh....',
    '.........rw.....',
    '........sr......',
    '................',
    '................',
  ],
];

function drawCanRows(rows) {
  return sprite(rows[0].length, rows.length, (g) => {
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const c = CAN_PAL[row[x]];
        if (c) px(g, x, y, c);
      }
    }
  });
}

export function buildHeldWateringCan(pose = 0) {
  return drawCanRows(WATERING_CAN_POSES[pose] || WATERING_CAN_POSES[0]);
}

export function buildWateringCan() {
  return drawCanRows(WATERING_CAN_POSES[0].slice(2, 11));
}

export function buildCarrot() {
  return sprite(11, 13, (g) => {
    poly(
      g,
      [
        [3, 4],
        [7, 4],
        [6, 9],
        [4, 12],
      ],
      '#ee8a2a',
    );
    line(g, 4, 5, 4, 8, '#f8b060');
    for (const y of [6, 9]) px(g, 6, y, '#c86a14');
    line(g, 5, 4, 3, 0, '#4e9a3a');
    line(g, 5, 4, 5, 0, '#6ac04a');
    line(g, 5, 4, 8, 1, '#4e9a3a');
  });
}

export function buildPotato() {
  return sprite(11, 10, (g) => {
    ellipse(g, 5, 5, 4, 3, '#b88a50');
    ellipse(g, 4, 4, 2.5, 1.5, '#d4aa70');
    for (const [x, y] of [
      [3, 6],
      [6, 4],
      [7, 6],
    ])
      px(g, x, y, '#7a5428');
  });
}

export function buildTurnip() {
  return sprite(11, 13, (g) => {
    ellipse(g, 5, 8, 4, 3.5, '#f0e8f0');
    ellipse(g, 5, 6, 4, 2, '#a04a9a');
    px(g, 3, 6, '#c870c0');
    line(g, 5, 11, 5, 12, '#d8c8d0');
    line(g, 5, 4, 3, 0, '#5aa83a');
    line(g, 5, 4, 7, 0, '#4e9a3a');
  });
}

export function buildCabbage() {
  return sprite(12, 11, (g) => {
    ellipse(g, 6, 6, 5, 4, '#4e9a3a');
    ellipse(g, 6, 5, 3.5, 3, '#9ad468');
    ellipse(g, 5, 4, 1.5, 1, '#c8ec98');
    line(g, 6, 2, 6, 8, '#6ab84a');
    line(g, 3, 6, 6, 8, '#6ab84a');
    line(g, 9, 6, 6, 8, '#6ab84a');
  });
}

// A sheaf of wheat, bound at the waist with twine.
export function buildWheat() {
  return sprite(11, 14, (g) => {
    for (const [dx, top] of [
      [-3, 3],
      [0, 1],
      [3, 3],
    ]) {
      line(g, 5 + dx, top + 4, 5, 13, '#c8a040');
      for (let y = top; y < top + 4; y++) {
        px(g, 5 + dx - 1, y, y % 2 ? '#e8c25a' : '#c8a040');
        px(g, 5 + dx, y, '#f4dc8a');
      }
      px(g, 5 + dx, top - 1, '#c8a040');
    }
    rect(g, 3, 9, 5, 1, '#8a5a2a');
  });
}

// A paper packet of seeds with the crop painted on the front.
export function buildSeedPacket(crop) {
  return sprite(10, 12, (g) => {
    rect(g, 1, 2, 8, 9, '#ecdcb4');
    rect(g, 1, 2, 8, 1, '#c8b488');
    rect(g, 1, 10, 8, 1, '#c8b488');
    for (const x of [1, 3, 5, 7]) px(g, x, 1, '#ecdcb4');
    ellipse(g, 5, 6, 2.5, 2, crop.color);
    px(g, 5, 3, crop.leaf);
    px(g, 4, 4, crop.leaf);
    px(g, 6, 4, crop.leaf);
  });
}

// A few pips spat out of a fruit, with a dab of the fruit's colour to tell them apart.
export function buildFruitSeeds(fruit, pip) {
  return sprite(10, 9, (g) => {
    for (const [x, y] of [
      [2, 5],
      [5, 6],
      [4, 3],
      [7, 5],
    ]) {
      ellipse(g, x, y, 1, 1.5, pip);
      px(g, x, y - 1, shade(pip, 0.35));
    }
    rect(g, 7, 1, 2, 2, fruit);
  });
}

// A dug tile of soil, its furrows dark and glistening once it's been watered. It fills the whole tile, furrows
// running edge to edge, so dug tiles side by side join into one bed; `open` (bits N 1, E 2, S 4, W 8) are the
// sides with grass beyond, which get a dark lip and lose their corners where two meet.
export function buildSoil(wet, open) {
  return sprite(
    16,
    16,
    (g) => {
      const [base, ridge, furrow, lip] = wet
        ? ['#4e2e18', '#64402a', '#341c0e', '#2a1408']
        : ['#7a5232', '#96693e', '#5a3a22', '#4a2c16'];
      rect(g, 0, 0, 16, 16, base);
      for (const y of [1, 5, 9, 13]) {
        rect(g, 0, y, 16, 1, ridge);
        rect(g, 0, y + 1, 16, 1, furrow);
      }
      for (const [x, y] of [
        [4, 4],
        [10, 0],
        [7, 8],
        [12, 7],
        [2, 12],
        [14, 11],
      ])
        px(g, x, y, shade(base, 0.25));
      if (wet)
        for (const [x, y] of [
          [5, 3],
          [11, 7],
          [8, 11],
          [2, 15],
        ])
          px(g, x, y, '#8aa4b4');
      if (open & 1) rect(g, 0, 0, 16, 1, lip);
      if (open & 2) rect(g, 15, 0, 1, 16, lip);
      if (open & 4) rect(g, 0, 15, 16, 1, lip);
      if (open & 8) rect(g, 0, 0, 1, 16, lip);
      for (const [bits, x, y] of [
        [9, 0, 0],
        [3, 15, 0],
        [6, 15, 15],
        [12, 0, 15],
      ]) {
        if ((open & bits) === bits) g.clearRect(x, y, 1, 1);
      }
    },
    false,
  );
}

// What grows from a seed: [seeded, sprout, young, ripe]; the seeds themselves are drawn on the soil.
export function buildCropStages(c) {
  const sprout = sprite(9, 8, (g) => {
    line(g, 4, 7, 4, 4, shade(c.leaf, -0.2));
    ellipse(g, 2.5, 3.5, 1.5, 1, c.leaf);
    ellipse(g, 6, 3, 1.5, 1, shade(c.leaf, 0.2));
  });
  return [null, sprout, sprite(14, 13, (g) => drawCrop(g, c, false)), sprite(16, 18, (g) => drawCrop(g, c, true))];
}

function drawCrop(g, c, ripe) {
  const light = shade(c.leaf, 0.25);
  const dark = shade(c.leaf, -0.25);
  const w = ripe ? 16 : 14;
  const h = ripe ? 18 : 13;
  const mx = Math.floor(w / 2);
  if (c.shape === 'root') {
    const tips = ripe
      ? [
          [-5, 2],
          [-3, 0],
          [0, 1],
          [3, 0],
          [5, 3],
        ]
      : [
          [-3, 4],
          [0, 3],
          [3, 5],
        ];
    for (const [i, [dx, y]] of tips.entries()) {
      line(g, mx, h - 3, mx + dx, y + 2, i % 2 ? c.leaf : dark);
      ellipse(g, mx + dx, y + 2, 1.5, 1, i % 2 ? light : c.leaf);
    }
    if (ripe) {
      ellipse(g, mx, h - 3, 3, 2, c.top || c.color);
      rect(g, mx - 2, h - 4, 2, 1, shade(c.top || c.color, 0.35));
    }
  } else if (c.shape === 'bush') {
    ellipse(g, mx, h - 6, ripe ? 6 : 4, ripe ? 5 : 4, dark);
    ellipse(g, mx - 1, h - 7, ripe ? 4.5 : 3, ripe ? 3.5 : 2.5, c.leaf);
    ellipse(g, mx - 2, h - 8, 2, 1.5, light);
    if (ripe) {
      for (const [x, y] of [
        [mx - 3, h - 10],
        [mx + 3, h - 9],
        [mx, h - 12],
      ]) {
        px(g, x, y, '#f4f0e6');
        px(g, x, y + 1, '#f2d24a');
      }
      ellipse(g, mx - 4, h - 2, 2, 1.5, c.color);
      ellipse(g, mx + 4, h - 2, 2, 1.5, c.color);
    }
  } else if (c.shape === 'grain') {
    // a tuft of stalks, green and bare until the ears fill out gold
    const stalks = ripe
      ? [
          [-5, 5],
          [-2, 2],
          [1, 4],
          [4, 3],
        ]
      : [
          [-4, 4],
          [-1, 6],
          [2, 4],
          [4, 7],
        ];
    for (const [i, [dx, top]] of stalks.entries()) {
      if (ripe) {
        line(g, mx + dx, h - 1, mx + dx, top + 4, i % 2 ? '#b8a040' : '#a89a3a');
        rect(g, mx + dx, top, 2, 5, c.color);
        px(g, mx + dx, top, shade(c.color, 0.35));
        px(g, mx + dx + 1, top + 2, shade(c.color, -0.2));
        px(g, mx + dx + 1, top - 1, shade(c.color, -0.25));
      } else {
        line(g, mx + dx, h - 1, mx + dx, top, i % 2 ? c.leaf : dark);
        px(g, mx + dx + 1, top + 2, light);
      }
    }
  } else if (c.shape === 'head') {
    for (const dx of ripe ? [-4, 4] : [-3, 3]) ellipse(g, mx + dx, h - 4, ripe ? 3 : 2.5, 2, dark);
    if (ripe) {
      ellipse(g, mx, h - 6, 5, 4.5, c.leaf);
      ellipse(g, mx, h - 7, 3.5, 3, c.color);
      ellipse(g, mx - 1, h - 8, 1.5, 1, shade(c.color, 0.35));
      line(g, mx, h - 10, mx, h - 4, c.leaf);
    } else {
      ellipse(g, mx, h - 5, 3, 3, c.leaf);
      ellipse(g, mx - 1, h - 6, 1.5, 1, light);
    }
  } else {
    // a fruit seed comes up as a bush of it, hung with fruit once it's ripe
    line(g, mx, h - 1, mx, h - 5, PAL.woodDark);
    ellipse(g, mx, h - (ripe ? 9 : 7), ripe ? 7 : 5, ripe ? 6 : 4.5, dark);
    ellipse(g, mx - 1, h - (ripe ? 10 : 8), ripe ? 5 : 3.5, ripe ? 4 : 3, c.leaf);
    ellipse(g, mx - 2, h - (ripe ? 12 : 9), 2, 1.5, light);
    if (ripe) {
      for (const [x, y] of [
        [mx - 4, h - 9],
        [mx + 3, h - 11],
        [mx + 1, h - 7],
        [mx - 1, h - 13],
        [mx + 5, h - 7],
      ]) {
        rect(g, x, y, 2, 2, c.color);
        px(g, x, y, shade(c.color, 0.4));
      }
    }
  }
}

// The gardener's: sacks of seed and a basket of greens on the counter, carrots hanging under the awning.
export function seedGoods(g) {
  for (const [x, c] of [
    [12, '#ee8a2a'],
    [22, '#c8a060'],
    [32, '#9ad468'],
  ]) {
    ellipse(g, x, 34, 4, 4, '#c8a878');
    ellipse(g, x, 31, 3, 1.5, c);
    rect(g, x - 1, 29, 2, 1, '#9a7a4a');
  }
  ellipse(g, 46, 35, 6, 3, '#8a5a30');
  ellipse(g, 46, 33, 5, 2, '#4e9a3a');
  for (const x of [43, 47]) ellipse(g, x, 32, 2, 1.5, '#9ad468');
  for (const [x, y] of [
    [54, 35],
    [57, 34],
    [56, 36],
  ]) {
    ellipse(g, x, y, 2, 1.5, '#f0e8f0');
    px(g, x, y - 1, '#a04a9a');
  }
  for (const x of [14, 52]) {
    line(g, x, 20, x, 23, PAL.woodDeep);
    for (const dx of [-2, 0, 2]) {
      line(g, x, 23, x + dx, 25, '#4e9a3a');
      poly(
        g,
        [
          [x + dx - 1, 25],
          [x + dx + 1, 25],
          [x + dx, 30],
        ],
        '#ee8a2a',
      );
    }
  }
}

// A raised bed of greens by the stall, that the gardener waters.
export function buildPlanter() {
  return sprite(28, 16, (g) => {
    rect(g, 1, 8, 26, 7, PAL.wood);
    rect(g, 1, 8, 26, 1, PAL.woodLight);
    rect(g, 1, 14, 26, 1, PAL.woodDark);
    for (const x of [1, 13, 26]) rect(g, x, 8, 1, 7, PAL.woodDark);
    rect(g, 2, 6, 24, 3, '#5a3a22');
    for (let x = 4; x < 25; x += 5) {
      line(g, x, 7, x - 1, 3, '#4e9a3a');
      line(g, x, 7, x + 1, 2, '#6ab84a');
      px(g, x + 1, 2, '#9ad468');
    }
    ellipse(g, 9, 6, 2, 1.5, '#9ad468');
    ellipse(g, 19, 6, 2, 1.5, '#9ad468');
  });
}

export function buildTarget() {
  return sprite(22, 30, (g) => {
    line(g, 6, 28, 9, 14, PAL.woodDark, 2);
    line(g, 16, 28, 13, 14, PAL.woodDark, 2);
    ellipse(g, 11, 12, 9, 9, PAL.cream);
    ellipse(g, 11, 12, 7, 7, PAL.red);
    ellipse(g, 11, 12, 5, 5, PAL.cream);
    ellipse(g, 11, 12, 3, 3, PAL.red);
    ellipse(g, 11, 12, 1, 1, PAL.gold);
  });
}

export function buildPillar() {
  return sprite(30, 71, (g) => {
    g.translate(0, 1);
    rect(g, 9, 22, 12, 46, PAL.wood);
    rect(g, 9, 22, 2, 46, PAL.woodLight);
    rect(g, 18, 22, 3, 46, PAL.woodDark);
    for (const y of [32, 46, 58]) {
      rect(g, 8, y, 14, 3, PAL.trim);
      rect(g, 8, y, 14, 1, PAL.trimLight);
    }
    rect(g, 6, 65, 18, 4, PAL.rockDark);
    rect(g, 6, 65, 18, 1, PAL.rock);
    poly(
      g,
      [
        [9, 26],
        [21, 26],
        [22, 12],
        [13, 8],
      ],
      PAL.trim,
    );
    poly(
      g,
      [
        [12, 6],
        [22, 3],
        [28, 8],
        [28, 12],
        [22, 11],
        [20, 15],
        [13, 13],
      ],
      PAL.trim,
    );
    line(g, 19, 13, 21, 25, PAL.trimDark, 2);
    line(g, 13, 6, 7, 2, PAL.trimDark, 2);
    line(g, 16, 5, 12, 1, PAL.trimDark, 2);
    rect(g, 22, 10, 6, 1, PAL.trimDark);
    px(g, 23, 11, '#ffffff');
    px(g, 26, 11, '#ffffff');
    rect(g, 20, 5, 2, 2, '#c62b2b');
    rect(g, 14, 8, 6, 1, PAL.trimLight);
  });
}

export function buildBannerFrames(color) {
  const dark = shade(color, -0.3);
  return [0, 1, 0, -1].map((sway) =>
    sprite(14, 46, (g) => {
      rect(g, 6, 3, 2, 42, PAL.woodDark);
      rect(g, 6, 1, 2, 2, PAL.gold);
      for (let y = 7; y <= 38; y++) {
        const off = Math.round((sway * (y - 7)) / 31);
        if (y <= 33) {
          rect(g, 2 + off, y, 10, 1, color);
          px(g, 11 + off, y, dark);
        } else {
          const k = y - 34;
          rect(g, 2 + off, y, 5 - k, 1, color);
          rect(g, 7 + k + off, y, 5 - k, 1, color);
        }
        const gy = y - 15;
        if (gy >= 0 && gy < EMBLEM.length) {
          const row = EMBLEM[gy];
          for (let i = 0; i < row.length; i++) if (row[i] === '#') px(g, 3 + i + off, y, PAL.gold);
        }
      }
      rect(g, 1, 5, 12, 2, PAL.wood);
      rect(g, 1, 5, 12, 1, PAL.woodLight);
    }),
  );
}

function buildTorchBase() {
  return sprite(10, 28, (g) => {
    rect(g, 4, 11, 2, 16, PAL.woodDark);
    rect(g, 2, 8, 6, 3, PAL.rockDark);
    rect(g, 3, 11, 4, 1, PAL.rockDeep);
  });
}

export function buildTorchFrames() {
  const base = buildTorchBase();
  return [0, 1, 2, 3].map((f) => {
    const c = makeCanvas(10, 28);
    const g = c.getContext('2d');
    g.drawImage(base, 0, 0);
    const fl = [0, 1, -1, 1][f];
    ellipse(g, 5, 5, 3, 3 + (f % 2), '#e5481c');
    ellipse(g, 5 + fl * 0.5, 6, 2, 2, '#ff9a26');
    rect(g, 4, 6, 2, 2, '#ffe066');
    px(g, 5 + fl, 1 + (f % 2), '#ff9a26');
    return c;
  });
}

export function buildTorchUnlit() {
  const base = buildTorchBase();
  return sprite(10, 28, (g) => {
    g.drawImage(base, 0, 0);
    rect(g, 3, 7, 4, 1, '#2a221c');
    px(g, 4, 6, '#443c38');
  });
}

function buildBonfireRing(front, charred = false) {
  return sprite(36, 29, (g) => {
    g.translate(1, 0);
    if (!front) {
      line(g, 9, 22, 25, 16, charred ? '#2c221c' : PAL.woodDark, 3);
      line(g, 9, 16, 25, 22, charred ? '#3c3028' : PAL.wood, 3);
      if (charred) {
        ellipse(g, 17, 19, 6, 2.5, '#3b3634');
        ellipse(g, 17, 19, 3.5, 1.5, '#59524e');
      }
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const s = Math.sin(a);
      if (s > 0.05 !== front) continue;
      const x = 17 + Math.cos(a) * 13;
      const y = 19 + s * 6;
      ellipse(g, x, y, 3, 2, i % 3 ? PAL.rock : PAL.rockDark);
      px(g, x - 1, y - 1, PAL.rockLight);
    }
  });
}

export function buildBonfireFrames() {
  const back = buildBonfireRing(false);
  const front = buildBonfireRing(true);
  const frames = [];
  for (let f = 0; f < 6; f++) {
    const c = makeCanvas(36, 29);
    const g = c.getContext('2d');
    g.drawImage(back, 0, 0);
    const layers = [
      ['#e5481c', 1, 0],
      ['#ff9a26', 0.7, 1],
      ['#ffe066', 0.4, 2],
    ];
    for (const [color, scale, ls] of layers) {
      for (let i = 0; i < 5; i++) {
        const x = 11 + i * 3.5;
        const hgt = (8 + Math.round(hash(i, f, 41 + ls) * 9) + (i === 2 ? 5 : 0)) * scale;
        const lean = (hash(i, f, 51) - 0.5) * 4;
        const bw = 3.5 * (0.6 + scale * 0.4);
        poly(
          g,
          [
            [x - bw, 21],
            [x + bw, 21],
            [x + lean, 21 - hgt],
          ],
          color,
        );
      }
    }
    g.drawImage(front, 0, 0);
    frames.push(c);
  }
  return frames;
}

export function buildBonfireUnlit() {
  const back = buildBonfireRing(false, true);
  const front = buildBonfireRing(true);
  return sprite(36, 29, (g) => {
    g.drawImage(back, 0, 0);
    g.drawImage(front, 0, 0);
  });
}

// The grown dragon on the ground side on, wings folded, facing right, in one of DRAGON_POSES: breathing in (`breath`
// 1) or out, mid-stride (`step`), its eyes as `eyes` and tail swung by `wag`. 112x60, with the ground point at
// (56, PERCH_Y) and room for long tails and lying poses. With `saddle` it wears its saddle.
const PERCH_Y = 48;
function buildDragonFrame(pal, { saddle, pose, step, eyes, breath, wag }) {
  const a = DRAGON_AGES[DRAGON_AGES.length - 1];
  return sprite(112, 60, (g) =>
    drawDragon(
      g,
      pal,
      { ...a, chub: a.chub * (1 + breath * 0.06) },
      'right',
      -1,
      true,
      56,
      PERCH_Y - (step < 0 ? 1 : 0),
      {
        saddle,
        step,
        pose,
        wag,
        eyes,
        blink: eyes === 'blink',
      },
    ),
  );
}

// The landed dragon's frame for `o` at time `t`: its pose (`o.pose`), striding while it walks, breathing, blinking,
// eyes as its mood has them (`o.eyes`) or smiling shut while it's being fussed over (`o.patT`), and its tail
// swinging if `o.wag`. Turning round while standing, it swings through the views facing the viewer rather than
// flipping (`o.turnK` going from 0 facing left to 1 facing right). Each is drawn the first time it's wanted, then kept.
const DRAGON_LAND_TURN = 2.8;
function dragonPicker(pal) {
  const kept = new Map();
  const turning = (saddle, view, eyes) => {
    const key = `${+saddle}${view}${eyes}`;
    let img = kept.get(key);
    if (!img) {
      const a = DRAGON_AGES[DRAGON_AGES.length - 1];
      const from = DRAGON_MIRRORS.find(([, to]) => to === view)?.[0];
      img = from
        ? mirror(turning(saddle, from, eyes))
        : sprite(112, 60, (g) =>
            drawDragon(g, pal, a, view, -1, true, 56, PERCH_Y, { saddle, eyes, blink: eyes === 'blink' }),
          );
      kept.set(key, img);
    }
    return img;
  };
  const frame = (saddle, right, pose, step, eyes, breath, wag) => {
    const key = `${+saddle}${+right}${pose}${step}${eyes}${breath}${wag}`;
    let img = kept.get(key);
    if (!img) {
      img = right
        ? buildDragonFrame(pal, { saddle, pose, step, eyes, breath, wag })
        : mirror(frame(saddle, true, pose, step, eyes, breath, wag));
      kept.set(key, img);
    }
    return img;
  };
  const pick = (t, o) => {
    const pose = o.pose || 'stand';
    const walk = o.walking && pose === 'stand';
    const step = walk ? (Math.floor(t * 5) % 2 ? -1 : 1) : 0;
    const blink = (t + o.phase) % 3.7 < 0.18;
    const eyes = o.patT > 0 ? 'happy' : o.eyes === 'shut' ? 'shut' : blink ? 'blink' : o.eyes || 'open';
    const breath = walk ? 0 : Math.floor(t * (o.eyes === 'shut' ? 0.8 : 1.4)) % 2;
    const wag = o.wag ? (Math.floor(t * 5) % 2 ? 1 : -1) : 0;
    const goal = o.faceRight ? 1 : 0;
    const dt = Math.max(0, Math.min(0.1, t - (o.turnAt ?? t)));
    o.turnAt = t;
    o.turnK =
      pose !== 'stand' || o.turnK == null
        ? goal
        : o.turnK + Math.sign(goal - o.turnK) * Math.min(Math.abs(goal - o.turnK), DRAGON_LAND_TURN * dt);
    const i = Math.round((1 - o.turnK) * 8);
    if (i > 0 && i < 8) return turning(!!o.saddled, DRAGON_RING[i], o.patT > 0 ? 'happy' : blink ? 'blink' : 'open');
    return frame(!!o.saddled, !!o.faceRight, pose, step, eyes, breath, wag);
  };
  return { pick, still: frame(false, false, 'stand', 0, 'open', 0, 0) };
}

// Where the rider sits on the flying dragon's back in each view, from the middle of its body.
const DRAGON_SEATS = {
  down: [0, -2],
  up: [0, -2],
  right: [1, -4],
  se: [-1, -3],
  ne: [-1, -4],
  ese: [0, -4],
  sse: [-1, -3],
  ene: [0, -4],
  nne: [-1, -3],
};
// Views whose head comes round in front of the rider, and so goes on a separate `over` layer.
const DRAGON_FRONTS = new Set(['down', 'se', 'ese', 'sse']);

// The grown dragon in the air, 72x60 with the ground point at (36, 40), in all sixteen facings and eight wing
// beats, drawn onto canvases FLY_PAD bigger all round so raised wingtips and bred kinds' big wings and long tails
// fit. Each frame has an `under` layer, an `over` layer (or null) drawn on top of the rider, and a seat (in the
// unpadded 72x60). `mouth` gives where its mouth is in each facing. With `saddle` it wears its saddle.
export const FLY_PAD = 20;
// How far in front of the outlined snout breath starts, so it gathers clear of the face.
const BREATH_GAP = 3;

// Where breath leaves the mouth in one frame, from the ground point: out from `seed` (inside the snout tip) along
// the way the snout points until the drawn head ends, then BREATH_GAP further. Each step looks a pixel either side
// too, so a thin snout tip doesn't stop it short, and it stops at the first gap so a wing ahead can't pull it away.
function breathPoint(layers, seed, gx, gy) {
  const { width: w, height: h } = layers[0];
  const data = layers.map(pixelsOf);
  const solid = (x, y) => {
    const [ix, iy] = [Math.round(x), Math.round(y)];
    return ix >= 0 && iy >= 0 && ix < w && iy < h && data.some((d) => d[(iy * w + ix) * 4 + 3] > 128);
  };
  const [ux, uy] = seed.dir;
  const [x0, y0] = seed.at;
  let edge = 0;
  for (let s = 0; s <= 12; s += 0.5) {
    const [x, y] = [x0 + ux * s, y0 + uy * s];
    if (solid(x, y) || solid(x - uy, y + ux) || solid(x + uy, y - ux)) edge = s;
    else if (s > edge + 1) break;
  }
  const d = edge + 0.5 + BREATH_GAP;
  return [Math.round(x0 + ux * d - gx), Math.round(y0 + uy * d - gy)];
}

function buildFlyingDragon(pal, saddle) {
  const a = DRAGON_AGES[DRAGON_AGES.length - 1];
  const [w, h] = [72 + FLY_PAD * 2, 60 + FLY_PAD * 2];
  const [gx, gy] = [36 + FLY_PAD, 40 + FLY_PAD];
  const set = {};
  // `breath[view][frame]`: where breath leaves the mouth, from the ground point on screen
  set.breath = {};
  for (const view of DRAGON_VIEWS) {
    set.breath[view] = [];
    set[view] = Array.from({ length: DRAGON_FLAP_FRAMES }, (_, f) => {
      const over = DRAGON_FRONTS.has(view) ? makeCanvas(w, h) : null;
      const seed = { at: [gx, gy], dir: [1, 0] };
      const under = sprite(w, h, (g) =>
        drawDragon(g, pal, a, view, f, false, gx, gy, {
          saddle,
          over: over && over.getContext('2d'),
          breath: seed,
        }),
      );
      const top = over && outline(over);
      set.breath[view][f] = breathPoint(top ? [under, top] : [under], seed, gx, gy);
      const [sx, sy] = DRAGON_SEATS[view];
      return { under, over: top, seat: [36 + sx, 29 + sy] };
    });
  }
  for (const [from, to] of DRAGON_MIRRORS) {
    set[to] = set[from].map((fr) => ({
      under: mirror(fr.under),
      over: fr.over && mirror(fr.over),
      seat: [72 - fr.seat[0], fr.seat[1]],
    }));
    set.breath[to] = set.breath[from].map(([x, y]) => [-x, y]);
  }
  set.mouth = dragonMouths(pal, a, false);
  return set;
}

// Every sprite for one kind of dragon: its egg, the young one at each age, and the grown one sitting and flying,
// with and without a saddle. Kinds bred at the roost are added this way while the game runs.
export function buildSpecies(id, pal) {
  const { pick, still } = dragonPicker(pal);
  def(`dragon_${id}`, {
    frames: [still],
    oy: PERCH_Y,
    foot: { w: 46, h: 12 },
    shadow: { rx: 26, ry: 4 },
    pick,
  });
  const egg = buildDragonEgg(pal.egg);
  const cracked = [1, 2, 3].map((n) => buildDragonEgg(pal.egg, n));
  def(`egg_${id}`, {
    img: egg,
    pick: (t, o) => (o.crack ? cracked[o.crack - 1] : egg),
    foot: { w: 14, h: 4 },
    shadow: { rx: 10, ry: 3 },
    light: { dx: 0, dy: -10, r: 22, color: pal.egg.glow },
  });
  SPR.flyDragon[id] = buildFlyingDragon(pal, false);
  SPR.flyDragonSaddled[id] = buildFlyingDragon(pal, true);
  SPR.heldEgg[id] = buildHeldEgg(pal.egg);
  SPR.babyDragon[id] = DRAGON_SCALES.map((_, stage) => buildBabyDragon(pal, stage));
}

export function buildCloud(seed) {
  return cloudSprite(96, 48, clump(mulberry32(seed), 96, 48, 12, 7, 15, 2), CLOUD_TONES.white);
}

// Bow-on (down) and stern-on (up) views of the longship, 64x94, waterline at y=86.
export function buildShipVertical(down) {
  return sprite(64, 94, (g) => {
    const hull = down
      ? [
          [32, 32],
          [43, 37],
          [49, 50],
          [48, 68],
          [41, 81],
          [32, 89],
          [23, 81],
          [16, 68],
          [15, 50],
          [21, 37],
        ]
      : [
          [32, 30],
          [41, 38],
          [48, 52],
          [49, 70],
          [43, 83],
          [32, 88],
          [21, 83],
          [15, 70],
          [16, 52],
          [23, 38],
        ];
    poly(g, hull, PAL.woodDark);
    const deck = hull.map(([x, y]) => [32 + (x - 32) * 0.8, 60 + (y - 60) * 0.88]);
    poly(g, deck, PAL.wood);
    g.save();
    g.beginPath();
    deck.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.clip();
    for (let x = 21; x < 44; x += 4) rect(g, x, 30, 1, 60, PAL.woodDark);
    g.restore();
    const cols = [
      [PAL.red, PAL.cream],
      [PAL.cream, PAL.blue],
    ];
    for (let i = 0; i < 4; i++) {
      drawShield(g, 16, 48 + i * 8, 3, ...cols[i % 2]);
      drawShield(g, 48, 48 + i * 8, 3, ...cols[(i + 1) % 2]);
    }

    if (down) {
      line(g, 32, 34, 32, 22, PAL.woodDark, 4);
      ellipse(g, 32, 20, 3, 3, PAL.woodDark);
      px(g, 32, 20, PAL.trim);
    } else {
      line(g, 32, 34, 32, 9, PAL.woodDark, 4);
      ellipse(g, 32, 6, 4, 3, PAL.trim);
      px(g, 30, 5, '#c62b2b');
      px(g, 34, 5, '#c62b2b');
    }

    rect(g, 30, 8, 4, 54, PAL.woodDark);
    for (let y = 14; y < 48; y++) {
      const t = (y - 14) / 34;
      const bulge = Math.sin(t * Math.PI) * 2 * (down ? 1 : -1);
      const xl = 6 - bulge;
      const xr = 58 + bulge;
      const sw = (xr - xl) / 7;
      for (let i = 0; i < 7; i++) {
        const a = Math.round(xl + i * sw);
        const b = Math.round(xl + (i + 1) * sw);
        let c = i % 2 ? PAL.red : PAL.cream;
        if (!down) c = shade(c, -0.18);
        rect(g, a, y, b - a, 1, c);
      }
    }
    rect(g, 4, 11, 56, 3, PAL.woodDark);
    rect(g, 4, 11, 56, 1, PAL.wood);
    if (down) {
      ellipse(g, 32, 31, 9, 9, PAL.cream);
      glyph(g, EMBLEM, 25, 26, PAL.red, 2);
    }
    line(g, 5, 14, 16, 50, '#3a2a1c');
    line(g, 59, 14, 48, 50, '#3a2a1c');

    if (down) {
      line(g, 32, 88, 32, 77, PAL.woodDark, 4);
      ellipse(g, 32, 74, 4, 3, PAL.trim);
      rect(g, 30, 77, 5, 2, PAL.trim);
      px(g, 30, 73, '#c62b2b');
      px(g, 34, 73, '#c62b2b');
    } else {
      line(g, 32, 87, 32, 79, PAL.woodDark, 4);
      ellipse(g, 32, 77, 3, 3, PAL.woodDark);
      px(g, 32, 77, PAL.trim);
    }
  });
}

// The ship's views drawn by buildShipView, by heading; the left-hand ones are mirrored from these.
export const SHIP_TURNS = {
  ene: -Math.PI / 8,
  ne: -Math.PI / 4,
  nne: (-3 * Math.PI) / 8,
  ese: Math.PI / 8,
  se: Math.PI / 4,
  sse: (3 * Math.PI) / 8,
};
export const SHIP_MIRRORS = [
  ['ese', 'wsw'],
  ['sse', 'ssw'],
  ['ene', 'wnw'],
  ['nne', 'nnw'],
];

// Three-quarter views of the longship heading off to the right at angle `a` (clockwise from east, between
// straight up and straight down), 104x100. Ship-local u runs stern->bow, v across toward the viewer, z up; (cx, cy)
// is mid-deck.
export function buildShipView(a) {
  return sprite(104, 100, (g) => {
    const cx = 52;
    const cy = 64;
    const K = 0.6;
    const f = [Math.cos(a), Math.sin(a)];
    const n = [-f[1], f[0]];
    const down = f[1] > 0;
    const P = (u, v, z = 0) => [cx + u * f[0] + v * n[0], cy + (u * f[1] + v * n[1]) * K - z];
    const L = 44;
    const N = 22;
    const us = Array.from({ length: N + 1 }, (_, i) => -L + (2 * L * i) / N);
    const w = (u) => 14 * Math.pow(Math.max(0, 1 - (u / L) ** 2), 0.6);
    const depth = (u) => 19 * Math.pow(Math.max(0, 1 - (u / L) ** 2), 0.7);
    const near = us.map((u) => P(u, w(u)));
    const keel = us.map((u) => P(u * 0.9, w(u) * 0.75, -depth(u)));
    const polyline = (pts, c, t = 1) => pts.slice(1).forEach((p, i) => line(g, ...pts[i], ...p, c, t));

    const stays = () => {
      line(g, ...P(0, 0, 58), ...P(L - 2, 0, 2), '#3a2a1c');
      line(g, ...P(0, 0, 58), ...P(-L + 2, 0, 2), '#3a2a1c');
    };
    const bow = () => {
      const [x0, y0] = P(L, 0, 0);
      const [x1, y1] = P(L + 4, 0, 14);
      const [x2, y2] = P(L + 2, 0, 24);
      line(g, x0, y0, x1, y1, PAL.woodDark, 4);
      line(g, x1, y1, x2, y2, PAL.woodDark, 4);
      ellipse(g, x2 + 1, y2 - 3, 4, 3, PAL.trim);
      rect(g, x2 + 3, y2 - (down ? 1 : 4), 5, 2, PAL.trim);
      px(g, x2 + 1, y2 - 4, '#c62b2b');
    };
    const stern = () => {
      const [x0, y0] = P(-L, 0, 0);
      const [x1, y1] = P(-L - 4, 0, 14);
      line(g, x0, y0, x1, y1, PAL.woodDark, 4);
      ellipse(g, x1 - 1, y1 - 3, 3, 3, PAL.woodDark);
      px(g, x1 - 1, y1 - 3, PAL.trim);
    };
    // whichever end is farther from the viewer goes behind the sail
    stays();
    if (down) stern();
    else bow();

    poly(
      g,
      [
        ...us.map((u) => P(u, w(u))),
        ...us
          .slice()
          .reverse()
          .map((u) => P(u, -w(u))),
      ],
      PAL.woodDark,
    );
    const deck = [
      ...us.map((u) => P(u * 0.9, w(u) * 0.8, -3)),
      ...us
        .slice()
        .reverse()
        .map((u) => P(u * 0.9, -w(u) * 0.8, -3)),
    ];
    poly(g, deck, PAL.wood);
    g.save();
    g.beginPath();
    deck.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.clip();
    for (let v = -10; v <= 10; v += 4) line(g, ...P(-L, v, -3), ...P(L, v, -3), PAL.woodDark);
    g.restore();

    poly(g, [...near, ...keel.slice().reverse()], PAL.wood);
    for (const t of [0.3, 0.55, 0.8])
      polyline(
        near.map(([x, y], i) => [x + (keel[i][0] - x) * t, y + (keel[i][1] - y) * t]).slice(2, -2),
        PAL.woodDark,
      );
    polyline(near, PAL.woodLight, 2);
    const cols = [
      [PAL.red, PAL.cream],
      [PAL.cream, PAL.blue],
      [PAL.blue, PAL.cream],
    ];
    for (let i = 0; i < 6; i++) {
      const u = -26 + i * 10.4;
      const [x, y] = P(u, w(u) + 1, -6);
      drawShield(g, Math.round(x), Math.round(y), 4, ...cols[i % 3]);
    }

    const [mx, my] = P(0, 0, -3);
    rect(g, mx - 2, my - 61, 4, 61, PAL.woodDark);
    // the sail's across the keel, so it narrows as she comes side-on and its yard tips with her
    const hw = Math.round(24 * Math.sqrt(Math.abs(n[0]) / Math.SQRT1_2));
    const sl = Math.max(-0.6, Math.min(0.6, (0.5 * n[1] * K) / n[0]));
    const top = my - 52;
    for (let x = -hw; x <= hw; x++) {
      const t = (x + hw) / (2 * hw);
      const y0 = Math.round(top + x * sl);
      const y1 = y0 + 38 + Math.round(Math.sin(t * Math.PI) * 3);
      let c = Math.min(6, Math.floor(t * 7)) % 2 ? PAL.red : PAL.cream;
      if (!down) c = shade(c, -0.18);
      rect(g, mx + x, y0, 1, y1 - y0 - 4, c);
      rect(g, mx + x, y1 - 4, 1, 4, shade(c, -0.15));
    }
    line(g, mx - hw - 3, top - 2 - (hw + 3) * sl, mx + hw + 3, top - 2 + (hw + 3) * sl, PAL.woodDark, 3);
    line(g, mx - hw - 3, top - 3 - (hw + 3) * sl, mx + hw + 3, top - 3 + (hw + 3) * sl, PAL.wood);
    if (down) {
      ellipse(g, mx, top + 18, 10, 10, PAL.cream);
      glyph(g, EMBLEM, mx - 7, top + 13, PAL.red, 2);
    }

    if (down) bow();
    else stern();
  });
}

export function buildShip() {
  return sprite(104, 94, (g) => {
    rect(g, 50, 4, 4, 60, PAL.woodDark);
    line(g, 52, 5, 95, 61, '#3a2a1c');
    line(g, 52, 5, 9, 61, '#3a2a1c');
    // Sail across the keel, seen nearly edge-on: s runs along the yard from its near (low, sternward) end.
    const yard = (s) => [45 + s * 14, 12 - s * 5];
    const H = 43;
    const belly = (s, t) => Math.sin(t * Math.PI) * (3 + Math.sin(s * Math.PI)) + t * 1.5;
    for (let s = 1; s >= 0; s -= 1 / 64) {
      let c = Math.min(4, Math.floor(s * 5)) % 2 ? PAL.red : PAL.cream;
      if (s > 0.72) c = shade(c, -0.25);
      const [x, y] = yard(s);
      for (let t = 0; t <= 1; t += 1 / 128) {
        px(g, Math.round(x + belly(s, t)), Math.round(y + 1 + t * H), t > 0.88 ? shade(c, -0.15) : c);
      }
    }
    line(g, 47, 56, 41, 61, '#3a2a1c');
    line(g, 60, 51, 70, 61, '#3a2a1c');
    line(g, 43, 13, 61, 6, PAL.woodDark, 3);
    line(g, 43, 12, 61, 5, PAL.wood);
    poly(
      g,
      [
        [6, 62],
        [98, 62],
        [92, 76],
        [80, 84],
        [24, 84],
        [12, 76],
      ],
      PAL.wood,
    );
    for (const [y, a, b] of [
      [67, 8, 96],
      [72, 10, 94],
      [77, 15, 89],
      [81, 21, 83],
    ])
      rect(g, a, y, b - a, 1, PAL.woodDark);
    rect(g, 6, 61, 92, 2, PAL.woodLight);
    const cols = [
      [PAL.red, PAL.cream],
      [PAL.cream, PAL.blue],
      [PAL.blue, PAL.cream],
    ];
    for (let i = 0; i < 8; i++) drawShield(g, 17 + i * 10, 66, 4, ...cols[i % 3]);
    line(g, 95, 64, 98, 50, PAL.woodDark, 4);
    line(g, 98, 50, 96, 40, PAL.woodDark, 4);
    ellipse(g, 97, 37, 4, 3, PAL.trim);
    rect(g, 98, 39, 4, 2, PAL.trim);
    px(g, 97, 36, '#c62b2b');
    line(g, 8, 64, 4, 50, PAL.woodDark, 4);
    ellipse(g, 6, 47, 3, 3, PAL.woodDark);
    px(g, 6, 47, PAL.trim);
  });
}
