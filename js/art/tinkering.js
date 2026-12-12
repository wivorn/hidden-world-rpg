// Tinkering: planks, rope, ladders, bridge and campfire kits, tents, the grapple; the obstacles of Hawk Rock
// (brambles, fallen logs, loose rock); the stone cache, glowcaps, gold, stalagmites, arrows, feathers and torches.

import {
  METAL_D,
  PAL,
  ellipse,
  hash,
  line,
  mirror,
  mulberry32,
  pixmap,
  poly,
  px,
  rect,
  shade,
  sprite,
} from '../game.js';

export function buildPlank() {
  return sprite(15, 7, (g) => {
    rect(g, 0, 2, 14, 4, PAL.woodLight);
    rect(g, 0, 2, 14, 1, '#d9a468');
    rect(g, 0, 5, 14, 1, PAL.wood);
    px(g, 4, 3, PAL.wood);
    px(g, 10, 4, PAL.wood);
  });
}

export function buildRope() {
  return sprite(14, 12, (g) => {
    ellipse(g, 7, 6, 6, 4.5, '#8a6a3a');
    ellipse(g, 7, 6, 4, 2.5, '#c8a468');
    ellipse(g, 7, 6, 2, 1, '#8a6a3a');
    for (let i = 0; i < 6; i++) px(g, 3 + i * 1.6, 3 + (i % 2), '#e2c48a');
    line(g, 12, 8, 13, 11, '#c8a468');
  });
}

export function buildLadderIcon() {
  return sprite(10, 16, (g) => {
    rect(g, 1, 0, 2, 16, PAL.woodLight);
    rect(g, 7, 0, 2, 16, PAL.woodLight);
    for (let y = 2; y < 16; y += 4) rect(g, 3, y, 4, 1, PAL.wood);
    rect(g, 1, 6, 8, 1, '#c8a468');
  });
}

export function buildBridgeKit() {
  return sprite(16, 12, (g) => {
    for (const y of [1, 4, 7]) {
      rect(g, 0, y, 15, 3, PAL.woodLight);
      rect(g, 0, y + 2, 15, 1, PAL.wood);
    }
    rect(g, 4, 0, 2, 11, '#c8a468');
    rect(g, 10, 0, 2, 11, '#c8a468');
  });
}

export function buildCampfireKit() {
  return sprite(15, 11, (g) => {
    line(g, 2, 8, 12, 3, PAL.woodDark, 3);
    line(g, 2, 3, 12, 8, PAL.wood, 3);
    for (const [x, y] of [
      [1, 9],
      [5, 10],
      [10, 10],
      [13, 8],
    ]) {
      ellipse(g, x, y, 2, 1.2, PAL.rock);
      px(g, x - 1, y - 1, PAL.rockLight);
    }
  });
}

export function buildTentIcon() {
  return sprite(15, 12, (g) => {
    poly(
      g,
      [
        [0, 11],
        [7, 1],
        [7, 11],
      ],
      '#c8925a',
    );
    poly(
      g,
      [
        [7, 1],
        [14, 11],
        [7, 11],
      ],
      '#a06a3a',
    );
    poly(
      g,
      [
        [7, 4],
        [4, 11],
        [10, 11],
      ],
      '#3a2414',
    );
    line(g, 6, 0, 8, 2, PAL.woodDark);
    line(g, 8, 0, 6, 2, PAL.woodDark);
    rect(g, 0, 11, 15, 1, '#7a4e2a');
  });
}

// A hide tent seen from the front: its roof running back from the gable, the flap pinned open on the dark inside,
// the poles crossed over the ridge and pegged out at the corners.
export function buildTent() {
  return sprite(38, 31, (g) => {
    const [lit, mid, shd, seam] = ['#c8925a', '#a8723f', '#8a5a32', '#6e4424'];
    poly(
      g,
      [
        [3, 28],
        [19, 11],
        [19, 3],
        [3, 20],
      ],
      lit,
    );
    poly(
      g,
      [
        [19, 11],
        [35, 28],
        [35, 20],
        [19, 3],
      ],
      shd,
    );
    // where two hides are stitched together, halfway up each side of the roof
    for (let i = 0; i <= 16; i += 2) {
      px(g, 3 + i, 24 - i, seam);
      px(g, 35 - i, 24 - i, seam);
    }
    line(g, 3, 20, 19, 3, shade(lit, 0.15));
    line(g, 19, 3, 35, 20, shade(shd, 0.1));
    poly(
      g,
      [
        [3, 28],
        [19, 11],
        [35, 28],
      ],
      mid,
    );
    line(g, 3, 28, 19, 11, shade(lit, 0.15));
    poly(
      g,
      [
        [19, 15],
        [13, 28],
        [25, 28],
      ],
      '#2a1a10',
    );
    poly(
      g,
      [
        [19, 15],
        [13, 28],
        [9, 28],
      ],
      '#d8a46a',
    );
    poly(
      g,
      [
        [19, 15],
        [25, 28],
        [29, 28],
      ],
      shd,
    );
    line(g, 19, 15, 9, 28, seam);
    line(g, 19, 15, 29, 28, seam);
    for (let i = 0; i < 4; i++) px(g, 6 + i * 2, 25 - i * 2, seam);
    line(g, 17, 8, 19, 11, PAL.woodDark);
    line(g, 21, 8, 19, 11, PAL.woodDark);
    line(g, 17, 0, 19, 3, PAL.woodDark);
    line(g, 21, 0, 19, 3, PAL.woodDark);
    line(g, 3, 20, 0, 24, '#d8c8a0');
    line(g, 35, 20, 37, 24, '#d8c8a0');
    rect(g, 0, 24, 1, 2, PAL.woodDark);
    rect(g, 37, 24, 1, 2, PAL.woodDark);
    rect(g, 3, 29, 33, 1, '#5a3a1e');
  });
}

export function buildGrapple() {
  return sprite(14, 15, (g) => {
    ellipse(g, 5, 11, 4.5, 3, '#8a6a3a');
    ellipse(g, 5, 11, 2.5, 1.5, '#c8a468');
    line(g, 9, 9, 10, 4, '#c8a468');
    rect(g, 10, 1, 1, 5, METAL_D);
    line(g, 10, 4, 7, 1, '#c9ccd4');
    line(g, 10, 4, 13, 1, '#c9ccd4');
    line(g, 10, 3, 10, 0, '#c9ccd4');
  });
}

// A leaning ladder up a cliff `rise` pixels high, its feet on the ground below.
export function buildLadder(rise) {
  const h = rise + 10;
  return sprite(14, h, (g) => {
    rect(g, 1, 0, 2, h, PAL.wood);
    rect(g, 11, 0, 2, h, PAL.wood);
    rect(g, 1, 0, 1, h, PAL.woodLight);
    rect(g, 11, 0, 1, h, PAL.woodLight);
    for (let y = 3; y < h - 1; y += 5) {
      rect(g, 3, y, 8, 2, PAL.woodLight);
      rect(g, 3, y + 1, 8, 1, PAL.woodDark);
    }
  });
}

// A thorny tangle; `state` is 'cut' or 'burnt' once it's been dealt with.
export function buildBramble(state) {
  return sprite(22, 18, (g) => {
    if (state) {
      const stub = state === 'burnt' ? '#2a2220' : PAL.woodDark;
      ellipse(g, 11, 15, 8, 2.5, state === 'burnt' ? '#3a3230' : PAL.leafDark);
      for (const [x, h] of [
        [5, 4],
        [8, 6],
        [12, 5],
        [16, 3],
      ])
        rect(g, x, 15 - h, 1, h, stub);
      if (state === 'burnt') for (const x of [7, 13]) px(g, x, 14, '#e5481c');
      return;
    }
    ellipse(g, 11, 11, 10, 6, PAL.leafDeep);
    ellipse(g, 11, 10, 9, 5.5, PAL.leafDark);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      line(g, 11, 10, 11 + Math.cos(a) * 9, 10 + Math.sin(a) * 5.5, '#5a3a22');
    }
    for (let i = 0; i < 14; i++) {
      const x = 3 + hash(i, 7, 41) * 16;
      const y = 5 + hash(i, 8, 41) * 10;
      px(g, x, y, i % 3 ? '#d8c8a0' : PAL.leaf);
    }
    for (const [x, y] of [
      [6, 8],
      [14, 6],
      [16, 12],
      [9, 13],
    ])
      px(g, x, y, '#a8203a');
  });
}

// A great trunk lying north to south across a gap.
export function buildFallenLog() {
  return sprite(16, 44, (g) => {
    rect(g, 2, 6, 12, 34, PAL.woodDark);
    rect(g, 3, 6, 10, 34, PAL.wood);
    rect(g, 3, 6, 2, 34, PAL.woodLight);
    for (let y = 10; y < 38; y += 6) px(g, 6 + (y % 4), y, PAL.woodDark);
    ellipse(g, 8, 39, 6, 3, '#d9b07a');
    ellipse(g, 8, 39, 3, 1.5, '#b58a56');
    ellipse(g, 8, 6, 6, 3, PAL.woodDark);
    rect(g, 4, 20, 3, 2, PAL.leaf);
    px(g, 11, 28, PAL.leafLight);
  });
}

export function buildLooseRock() {
  return sprite(26, 22, (g) => {
    ellipse(g, 13, 13, 12, 8, PAL.rockDeep);
    ellipse(g, 12, 12, 11, 7.5, PAL.rock);
    ellipse(g, 10, 9, 6, 3.5, PAL.rockLight);
    ellipse(g, 15, 6, 6, 2, PAL.leaf);
    ellipse(g, 13, 5, 3, 1, PAL.leafLight);
    line(g, 18, 12, 21, 16, PAL.rockDark);
  });
}

// Old Bjorn's cache: a mound of stacked stones with a low dark opening at the front.
export function buildStoneCache(empty) {
  return sprite(48, 34, (g) => {
    ellipse(g, 24, 24, 23, 10, PAL.rockDeep);
    ellipse(g, 24, 22, 22, 10, PAL.rockDark);
    for (let i = 0; i < 26; i++) {
      const x = 5 + hash(i, 1, 51) * 38;
      const y = 10 + hash(i, 2, 51) * 18;
      ellipse(g, x, y, 3 + hash(i, 3, 51) * 2, 2, i % 3 ? PAL.rock : PAL.rockLight);
      px(g, x - 1, y - 1, '#c6c5c9');
    }
    ellipse(g, 24, 9, 10, 4, PAL.rock);
    rect(g, 14, 4, 20, 4, PAL.rockLight);
    rect(g, 14, 4, 20, 1, '#c6c5c9');
    rect(g, 17, 21, 14, 12, PAL.rockDeep);
    rect(g, 18, 22, 12, 11, '#120c0a');
    rect(g, 16, 19, 16, 3, PAL.rockLight);
    if (!empty) {
      rect(g, 20, 27, 8, 5, PAL.woodDark);
      rect(g, 20, 27, 8, 1, PAL.woodLight);
      px(g, 24, 29, '#f2c94a');
    }
  });
}

export function buildTinkerIcon() {
  return pixmap(
    [
      '..........W.',
      '.........W..',
      '..HG....W...',
      '..HHG..W....',
      '...HHGW.....',
      '....HHG...S.',
      '.....HG..S..',
      '..LLLLLLLLL.',
      'AAAAAAAAAAA.',
      '....DAAAA...',
      '....DAAAA...',
      '..DDAAAAAAA.',
    ],
    { H: '#e8eef6', G: '#a4aab6', W: '#bd8148', S: '#ffd36b', L: '#c9ccd4', A: '#8a909e', D: '#5c6270' },
  );
}

// Pale cave mushrooms with glowing caps; `picked` leaves only the stubs.
export function buildGlowcaps(picked) {
  return sprite(16, 13, (g) => {
    for (const [x, h, r] of [
      [4, 6, 3],
      [9, 8, 4],
      [13, 4, 2],
    ]) {
      rect(g, x - 1, 12 - (picked ? 2 : h), 2, picked ? 2 : h, '#d8e4e8');
      if (picked) continue;
      ellipse(g, x, 12 - h, r, r * 0.6, '#2fbfb0');
      ellipse(g, x, 11 - h, r - 0.5, r * 0.45, '#5affd8');
      px(g, x - 1, 11 - h, '#d8fff4');
    }
    rect(g, 1, 11, 14, 2, '#3a4456');
  });
}

export function buildGlowcapIcon() {
  return sprite(11, 11, (g) => {
    rect(g, 4, 5, 3, 5, '#d8e4e8');
    ellipse(g, 5, 4, 4.5, 3, '#2fbfb0');
    ellipse(g, 5, 3, 3.5, 2, '#5affd8');
    px(g, 3, 3, '#d8fff4');
    px(g, 7, 2, '#d8fff4');
  });
}

export function buildGoldNugget() {
  return sprite(11, 9, (g) => {
    poly(
      g,
      [
        [2, 7],
        [1, 4],
        [4, 1],
        [8, 2],
        [10, 6],
        [7, 8],
      ],
      '#c8922a',
    );
    poly(
      g,
      [
        [2, 6],
        [2, 4],
        [4, 2],
        [7, 3],
        [8, 5],
        [5, 6],
      ],
      '#f2c94a',
    );
    px(g, 4, 3, '#fff4b0');
    px(g, 7, 4, '#fff4b0');
  });
}

// An icy spike of rock rising from the cave floor.
export function buildStalagmite(seed) {
  const r = mulberry32(seed);
  const h = 16 + Math.floor(r() * 8);
  return sprite(14, 26, (g) => {
    poly(
      g,
      [
        [1, 25],
        [5, 25 - h * 0.5],
        [7, 25 - h],
        [9, 25 - h * 0.55],
        [13, 25],
      ],
      '#3e4a5e',
    );
    poly(
      g,
      [
        [1, 25],
        [5, 25 - h * 0.5],
        [7, 25 - h],
        [7, 25],
      ],
      '#5a6a82',
    );
    line(g, 5, 23, 6, 26 - h * 0.8, '#9fc4dc');
    px(g, 7, 25 - h, PAL.iceLight);
    rect(g, 0, 24, 14, 2, '#2a3242');
  });
}

export function buildArrowIcon() {
  return sprite(14, 14, (g) => {
    line(g, 2, 11, 10, 3, PAL.woodLight);
    poly(
      g,
      [
        [9, 2],
        [12, 1],
        [11, 4],
      ],
      '#c9ccd4',
    );
    px(g, 11, 2, '#e8eaf0');
    for (const [x, y] of [
      [1, 10],
      [2, 12],
      [3, 11],
      [1, 12],
    ])
      px(g, x, y, PAL.red);
  });
}

export function buildFeather() {
  return sprite(11, 14, (g) => {
    poly(
      g,
      [
        [2, 12],
        [3, 6],
        [6, 2],
        [9, 1],
        [8, 5],
        [5, 10],
      ],
      '#f4f1ea',
    );
    poly(
      g,
      [
        [3, 6],
        [6, 2],
        [9, 1],
        [6, 5],
      ],
      '#d6cfc2',
    );
    line(g, 1, 13, 8, 2, '#9a8f80');
  });
}

export function buildTorchIcon() {
  return sprite(9, 16, (g) => {
    rect(g, 3, 6, 3, 9, PAL.woodDark);
    rect(g, 3, 6, 1, 9, PAL.wood);
    rect(g, 2, 5, 5, 2, '#d8d0bc');
    ellipse(g, 4.5, 3, 2.5, 3, '#e5481c');
    ellipse(g, 4.5, 3.5, 1.5, 2, '#ff9a26');
    px(g, 4, 3, '#ffe066');
  });
}

// The lit torch's stick and oil-soaked wrap held in hand (slim, full-length shaft with glowing embers at the crown;
// the live upright flame is drawn over the tip in craft.js so it always rises even when the torch points downward).
export function buildHeldTorch(f) {
  return sprite(5, 11, (g) => {
    // slim wooden shaft (7px long) with highlight, shadow, and tapered butt
    rect(g, 1, 3, 1, 7, PAL.wood);
    rect(g, 2, 3, 1, 7, PAL.woodDark);
    px(g, 2, 10, '#3a2212');
    // iron band + oil-soaked cloth wrap (3px wide, 3px tall)
    rect(g, 1, 3, 3, 1, '#443c36');
    rect(g, 0, 1, 4, 2, '#cfc2aa');
    rect(g, 2, 1, 2, 2, '#9e8f76');
    // charred crown + pulsing ember coals right under the flame
    rect(g, 0, 0, 4, 1, '#3b1f12');
    px(g, f ? 1 : 2, 0, '#ff7820');
    px(g, f ? 2 : 1, 0, '#ffd048');
  });
}

export function buildLure() {
  return sprite(10, 14, (g) => {
    line(g, 5, 0, 5, 3, '#e8e0c8');
    ellipse(g, 5, 6, 3, 3.5, '#d8a83a');
    ellipse(g, 4.5, 5.5, 1.5, 2, '#fff0a0');
    line(g, 5, 10, 5, 12, '#c9ccd4');
    line(g, 5, 12, 7, 11, '#c9ccd4');
    px(g, 8, 10, '#c9ccd4');
    px(g, 3, 8, '#c8322a');
  });
}

// The fisher's lures, all on the same line and hook as the golden one: a tuft of feathers, a silver blade, a glow bulb.
export function buildLureKind(kind) {
  return sprite(10, 14, (g) => {
    line(g, 5, 0, 5, 3, '#e8e0c8');
    if (kind === 'feather') {
      poly(
        g,
        [
          [5, 3],
          [2, 10],
          [5, 8],
        ],
        '#c8322a',
      );
      poly(
        g,
        [
          [5, 3],
          [8, 10],
          [5, 8],
        ],
        '#f4efe2',
      );
      rect(g, 4, 3, 2, 3, '#5a3a22');
    } else if (kind === 'spinner') {
      ellipse(g, 5, 6, 2.5, 3.5, '#9aa4b4');
      ellipse(g, 4.5, 5.5, 1.2, 2.2, '#e8eef8');
      px(g, 6, 8, '#5a6474');
    } else {
      ellipse(g, 5, 6, 3, 3, '#1a6a6a');
      ellipse(g, 5, 6, 2, 2, '#5affd8');
      px(g, 4, 5, '#d8fff4');
    }
    line(g, 5, 10, 5, 12, '#c9ccd4');
    line(g, 5, 12, 7, 11, '#c9ccd4');
    px(g, 8, 10, '#c9ccd4');
  });
}

// A fish from the very bottom of the deep: big jaw, a row of teeth and a little lantern on a stalk.
export function buildAnglerfish() {
  return sprite(17, 12, (g) => {
    poly(
      g,
      [
        [12, 7],
        [16, 4],
        [16, 10],
      ],
      '#2a2230',
    );
    ellipse(g, 7, 7, 6, 4, '#4a3a4e');
    ellipse(g, 7, 9, 4, 1.5, '#6a5a6a');
    for (const x of [2, 4, 6]) px(g, x, 8, '#f4efe2');
    rect(g, 1, 7, 6, 1, '#1a141e');
    line(g, 6, 3, 4, 0, '#6a5a6a');
    px(g, 3, 0, '#a8ffe8');
    px(g, 2, 1, '#5affd8');
    px(g, 4, 5, '#ffe080');
  });
}

export function buildBread() {
  return sprite(14, 9, (g) => {
    ellipse(g, 7, 5, 6, 3.5, '#8a5a2a');
    ellipse(g, 7, 4, 5.5, 2.8, '#c08a4a');
    for (const x of [4, 7, 10]) line(g, x - 1, 3, x + 1, 5, '#8a5a2a');
    px(g, 5, 2, '#e8c08a');
  });
}

export function buildStew() {
  return sprite(12, 9, (g) => {
    rect(g, 1, 4, 10, 3, '#7a5230');
    rect(g, 2, 7, 8, 1, '#5a3a1e');
    rect(g, 4, 8, 4, 1, '#4a2e16');
    ellipse(g, 6, 3, 5, 1.5, '#5a3a1e');
    ellipse(g, 6, 3, 4, 1, '#8a4a24');
    px(g, 4, 3, '#ee8a2a');
    px(g, 7, 2, '#ee8a2a');
    px(g, 8, 3, '#e8dcec');
    rect(g, 2, 5, 8, 1, '#946a40');
  });
}

export function buildHoneyCake() {
  return sprite(12, 10, (g) => {
    rect(g, 1, 4, 10, 5, '#c88a3a');
    rect(g, 1, 6, 10, 1, '#f4e0b0');
    ellipse(g, 6, 4, 5, 1.5, '#f2b01a');
    for (const [x, h] of [
      [3, 2],
      [6, 3],
      [9, 2],
    ])
      rect(g, x, 4, 1, h, '#f2b01a');
    px(g, 5, 3, '#fff0a0');
  });
}

// A round pie in its tin: a full golden lid with steam slits, or a lattice over the filling.
export function buildPie(fill, lattice) {
  return sprite(14, 9, (g) => {
    ellipse(g, 7, 5.5, 6.5, 3, '#8a5a2a');
    ellipse(g, 7, 4.8, 6, 2.8, '#d8a050');
    if (lattice) {
      ellipse(g, 7, 4.6, 4.6, 1.9, fill);
      for (const x of [4, 7, 10]) rect(g, x, 3, 1, 4, '#e8c07a');
      rect(g, 3, 4, 9, 1, '#e8c07a');
    } else {
      ellipse(g, 7, 4.4, 5, 2.2, '#e8b866');
      for (const x of [5, 8]) line(g, x, 3, x + 1, 5, '#a0682a');
    }
    px(g, 4, 3, '#f8e0a8');
  });
}

// A little tart: a fluted pastry case and a glossy top.
export function buildTart(fill, shine, top) {
  return sprite(11, 8, (g) => {
    rect(g, 1, 4, 9, 3, '#c88a3a');
    for (const x of [2, 4, 6, 8]) px(g, x, 6, '#8a5a2a');
    ellipse(g, 5.5, 4, 4.5, 1.6, '#d8a050');
    ellipse(g, 5.5, 3.8, 3.4, 1.1, fill);
    if (top) top(g);
    px(g, 4, 3, shine);
  });
}

export function buildPlumCake() {
  return sprite(12, 10, (g) => {
    rect(g, 1, 4, 10, 5, '#d8a050');
    rect(g, 1, 7, 10, 1, '#c88a3a');
    ellipse(g, 6, 4, 5, 1.5, '#e8b866');
    for (const x of [3, 6, 9]) {
      ellipse(g, x, 4, 1.2, 0.9, '#6a2a6a');
      px(g, x, 4, '#e8a03a');
    }
    for (const [x, y] of [
      [2, 6],
      [5, 5],
      [8, 6],
      [10, 5],
    ])
      px(g, x, y, '#6a2a6a');
  });
}

export function buildCinnamonBun() {
  return sprite(11, 9, (g) => {
    ellipse(g, 5.5, 4.8, 4.8, 3.3, '#8a5a2a');
    ellipse(g, 5.5, 4.4, 4.4, 3, '#d8944a');
    for (const [x0, y0, x1, y1] of [
      [2, 4, 4, 2],
      [4, 2, 8, 3],
      [8, 3, 8, 6],
      [8, 6, 4, 6],
      [4, 6, 4, 4],
      [4, 4, 6, 4],
    ])
      line(g, x0, y0, x1, y1, '#8a4a1e');
    for (const [x, y] of [
      [3, 3],
      [7, 2],
      [9, 5],
      [5, 7],
      [6, 4],
    ])
      px(g, x, y, '#fff4e0');
  });
}

export function buildCreamPuff() {
  return sprite(11, 9, (g) => {
    ellipse(g, 5.5, 6, 4.5, 2.4, '#c8823a');
    ellipse(g, 5.5, 5.4, 4.2, 2, '#e8b060');
    rect(g, 1, 4, 9, 2, '#fff8ec');
    ellipse(g, 5.5, 3, 3.8, 1.8, '#e8b060');
    for (const [x, y] of [
      [3, 2],
      [5, 1],
      [7, 2],
      [6, 3],
    ])
      px(g, x, y, '#ffffff');
  });
}

export function buildSailIcon() {
  return sprite(15, 13, (g) => {
    rect(g, 1, 1, 13, 2, PAL.woodDark);
    for (let i = 0; i < 5; i++) rect(g, 2 + i * 2.2, 3, 2.2, 8, i % 2 ? '#f4efe2' : '#3d6ca3');
    rect(g, 2, 10, 11, 1, '#2a4a7a');
    px(g, 7, 6, '#ffffff');
  });
}

export function buildCoin([rim, face, shine] = ['#8f9098', '#c9ccd4', '#ffffff']) {
  return sprite(10, 10, (g) => {
    ellipse(g, 5, 5, 4, 4, rim);
    ellipse(g, 5, 5, 3, 3, face);
    rect(g, 4, 3, 2, 4, rim);
    px(g, 3, 3, shine);
  });
}

// A brown-and-white hen facing right, 14x13 with her feet at the bottom: two walking frames, pecking, flapping.
export function buildHen() {
  const BODY = '#f4f0e6';
  const SHADE = '#d8cfbe';
  const frame = (step, peck, flap) =>
    sprite(16, 14, (g) => {
      g.translate(1, 0);
      const legs = step
        ? [
            [5, 10],
            [8, 11],
          ]
        : [
            [6, 11],
            [7, 11],
          ];
      for (const [x, y] of legs) rect(g, x, y, 1, 13 - y, '#e8a23a');
      ellipse(g, 6, 8, 5, 3.5, SHADE);
      ellipse(g, 6, 7, 4.5, 3, BODY);
      poly(
        g,
        [
          [1, 5],
          [0, 2],
          [3, 5],
        ],
        SHADE,
      );
      if (flap) {
        poly(
          g,
          [
            [4, 6],
            [2, 1],
            [9, 5],
          ],
          BODY,
        );
        poly(
          g,
          [
            [5, 7],
            [12, 2],
            [9, 7],
          ],
          SHADE,
        );
      } else {
        ellipse(g, 6, 8, 2.5, 1.5, SHADE);
      }
      const hx = peck ? 11 : 10;
      const hy = peck ? 9 : 4;
      ellipse(g, hx, hy, 2, 2, BODY);
      rect(g, hx - 1, hy - 3, 2, 1, '#d8322a');
      px(g, hx, hy - 3, '#d8322a');
      px(g, hx + 2, hy, '#f0b030');
      px(g, hx + 1, hy + 1, '#d8322a');
      px(g, hx + 1, hy - 1, '#22160f');
    });
  const right = [
    frame(false, false, false),
    frame(true, false, false),
    frame(false, true, false),
    frame(true, false, true),
  ];
  return { right, left: right.map(mirror) };
}
