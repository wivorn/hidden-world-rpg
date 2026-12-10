// Stormcrown Tor and the old places: the barrow, lightning rods, glass, split trees, the lookout, ruins, nests,
// cairns, log piles, the ice wall, the scarecrow; and the dragon species with their eggs.

import {
  PAL,
  ellipse,
  line,
  makeCanvas,
  mirror,
  mulberry32,
  pixelsOf,
  poly,
  px,
  rect,
  shade,
  sprite,
  stoneBlocks,
} from '../game.js';

const GLASS = ['#d8f4ff', '#8fd0e8', '#5a8aa0'];

// Branching lines of fused glass from (x, y) out along `a` radians, `len` long, forking `forks` times.
function glassVein(g, x, y, a, len, forks, r) {
  let px0 = x;
  let py0 = y;
  for (let s = 0; s < len; s += 3) {
    a += (r() - 0.5) * 0.9;
    const x1 = px0 + Math.cos(a) * 3;
    const y1 = py0 + Math.sin(a) * 1.6;
    line(g, px0, py0, x1, y1, s < len / 2 ? GLASS[0] : GLASS[1]);
    if (forks > 0 && r() < 0.18) glassVein(g, x1, y1, a + (r() < 0.5 ? -0.9 : 0.9), (len - s) * 0.6, forks - 1, r);
    px0 = x1;
    py0 = y1;
  }
}

// The barrow: a low dome of turf ringed with old kerb stones, its crown burnt bare and veined with glass.
export function buildTorMound() {
  return sprite(
    80,
    34,
    (g) => {
      ellipse(g, 40, 19, 38, 14, PAL.grassDark);
      ellipse(g, 40, 17, 36, 13, PAL.grass);
      ellipse(g, 38, 13, 26, 8, PAL.grassLight);
      ellipse(g, 40, 16, 13, 5, '#3a3428');
      ellipse(g, 40, 16, 9, 3, '#24201a');
      const r = mulberry32(71);
      for (let i = 0; i < 6; i++) glassVein(g, 40, 16, (i / 6) * Math.PI * 2 + r() * 0.5, 9 + r() * 5, 1, r);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + 0.2;
        const x = 40 + Math.cos(a) * 35;
        const y = 19 + Math.sin(a) * 12.5;
        ellipse(g, x, y, 2.2, 1.6, PAL.rockDark);
        ellipse(g, x - 0.5, y - 0.6, 1.4, 0.9, PAL.rockLight);
      }
      for (const [x, y] of [
        [18, 12],
        [60, 14],
        [28, 24],
        [54, 25],
        [12, 19],
        [68, 20],
      ])
        px(g, x, y, PAL.grassTuft);
    },
    false,
  );
}

// A six-sided stone socket set in the turf round the barrow, a rusty hole in the middle for a lightning rod.
export function buildRodSocket() {
  const hex = (cx, cy, rx, ry) =>
    [0, 1, 2, 3, 4, 5].map((i) => [cx + Math.cos((i * Math.PI) / 3) * rx, cy + Math.sin((i * Math.PI) / 3) * ry]);
  return sprite(
    22,
    13,
    (g) => {
      poly(g, hex(11, 7, 10, 5.5), '#3a3d44');
      poly(g, hex(11, 6, 10, 5.5), '#6a6f78');
      poly(g, hex(11, 6, 7, 3.8), '#7a808a');
      const face = hex(11, 6, 7, 3.8);
      poly(g, [...face.slice(3), face[0]], '#949aa4');
      poly(g, hex(11, 6, 3, 1.8), '#8a4a2e');
      poly(g, hex(11, 6.3, 2, 1.1), '#14161c');
      for (const [x, y] of [
        [3, 5],
        [18, 7],
        [9, 2],
      ])
        px(g, x, y, '#a8aeb8');
    },
    false,
  );
}

// A lightning rod standing in its socket: a pointed iron spike with a copper collar.
export function buildRodSet() {
  return sprite(9, 33, (g) => {
    poly(
      g,
      [
        [4.5, 0],
        [6, 5],
        [3, 5],
      ],
      '#c9ccd4',
    );
    rect(g, 3, 5, 3, 26, '#6e7480');
    rect(g, 3, 5, 1, 26, '#b8c0cc');
    rect(g, 5, 5, 1, 26, '#4a4e58');
    ellipse(g, 4.5, 9, 2, 1, '#9aa2ae');
    rect(g, 2, 24, 5, 2, '#b06a3a');
    rect(g, 2, 24, 5, 1, '#e09a5a');
    rect(g, 2, 30, 5, 2, '#3a3d44');
  });
}

export function buildRodIcon() {
  return sprite(8, 16, (g) => {
    poly(
      g,
      [
        [3.5, 0],
        [5, 4],
        [2, 4],
      ],
      '#e8eaf0',
    );
    rect(g, 3, 4, 2, 11, '#7a7f8c');
    rect(g, 3, 4, 1, 11, '#c9ccd4');
    rect(g, 2, 11, 4, 2, '#c87a42');
    rect(g, 2, 15, 4, 1, '#4a4d58');
  });
}

// Sand and soil fused to glass along a strike's path, forking as it ran.
export function buildGlassStreak() {
  return sprite(
    36,
    14,
    (g) => {
      const r = mulberry32(79);
      ellipse(g, 6, 7, 4, 2, '#3c3a2c');
      glassVein(g, 6, 7, 0.1, 30, 2, r);
      glassVein(g, 6, 7, -0.5, 14, 1, r);
      px(g, 6, 7, '#ffffff');
    },
    false,
  );
}

// A pine that lightning split down the middle, both halves charred and leaning apart.
export function buildSplitTree() {
  return sprite(26, 40, (g) => {
    const bark = '#3a2e28';
    const char = '#1e1814';
    poly(
      g,
      [
        [10, 39],
        [13, 39],
        [12, 18],
        [6, 6],
        [5, 8],
        [10, 20],
      ],
      bark,
    );
    poly(
      g,
      [
        [13, 39],
        [16, 39],
        [16, 20],
        [21, 9],
        [20, 7],
        [13, 18],
      ],
      bark,
    );
    line(g, 10, 38, 7, 9, char);
    line(g, 15, 38, 19, 10, char);
    line(g, 12, 30, 14, 20, '#d8c8a0');
    for (const [x0, y0, x1, y1] of [
      [8, 14, 3, 10],
      [7, 10, 2, 4],
      [18, 14, 24, 11],
      [19, 11, 23, 4],
    ])
      line(g, x0, y0, x1, y1, bark);
    px(g, 13, 19, '#ff8a2a');
  });
}

// What's left of the weather-watcher's lookout: two posts, one snapped, a fallen platform and a rusted vane.
export function buildLookout() {
  return sprite(34, 42, (g) => {
    rect(g, 6, 6, 3, 35, PAL.woodDark);
    rect(g, 6, 6, 1, 35, PAL.wood);
    rect(g, 25, 22, 3, 19, PAL.woodDark);
    rect(g, 25, 22, 1, 19, PAL.wood);
    poly(
      g,
      [
        [25, 22],
        [28, 22],
        [27, 19],
        [26, 21],
      ],
      '#1e1814',
    );
    line(g, 8, 14, 26, 30, PAL.woodDark, 2);
    poly(
      g,
      [
        [2, 36],
        [20, 30],
        [32, 34],
        [14, 41],
      ],
      PAL.wood,
    );
    for (let i = 0; i < 4; i++) line(g, 5 + i * 6, 35 - i * 1.5, 11 + i * 6, 39 - i * 1.5, PAL.woodDark);
    rect(g, 7, 1, 1, 6, '#6a3a24');
    poly(
      g,
      [
        [8, 2],
        [14, 3],
        [8, 5],
      ],
      '#8a4a2e',
    );
    px(g, 11, 3, '#b0603a');
    for (const [x, y] of [
      [8, 20],
      [7, 27],
      [8, 32],
    ])
      px(g, x, y, '#2a1a10');
  });
}

export function buildColumn() {
  return sprite(16, 34, (g) => {
    rect(g, 2, 28, 12, 5, PAL.rockDark);
    rect(g, 2, 28, 12, 1, PAL.rockLight);
    rect(g, 4, 8, 8, 20, PAL.rock);
    for (const x of [5, 8, 11]) rect(g, x, 8, 1, 20, PAL.rockDark);
    rect(g, 4, 8, 2, 20, PAL.rockLight);
    poly(
      g,
      [
        [4, 8],
        [6, 4],
        [8, 7],
        [10, 3],
        [12, 8],
      ],
      PAL.rock,
    );
    px(g, 6, 5, PAL.rockLight);
    rect(g, 3, 20, 3, 2, PAL.grassDark);
    px(g, 11, 14, PAL.grassDark);
  });
}

export function buildRuinWall() {
  return sprite(34, 20, (g) => {
    stoneBlocks(g, 1, 6, 32, 13, 70);
    poly(
      g,
      [
        [1, 6],
        [7, 3],
        [14, 6],
        [20, 1],
        [26, 4],
        [33, 6],
      ],
      PAL.rock,
    );
    rect(g, 1, 17, 32, 2, PAL.rockDeep);
    for (const [x, y] of [
      [4, 6],
      [5, 7],
      [21, 2],
      [22, 3],
      [28, 9],
    ])
      px(g, x, y, PAL.grass);
  });
}

export function buildNest() {
  return sprite(26, 12, (g) => {
    ellipse(g, 13, 7, 11, 4, '#6a4a2a');
    ellipse(g, 13, 6, 8, 2, '#3a2414');
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const x = 13 + Math.cos(a) * 10;
      const y = 7 + Math.sin(a) * 3.5;
      line(g, x - 2, y, x + 2, y + (i % 2 ? 1 : -1), i % 3 ? '#9a7448' : '#c9a36a');
    }
  });
}

export function buildCairn() {
  return sprite(16, 22, (g) => {
    for (const [y, rx, ry] of [
      [18, 6, 2.5],
      [13, 5, 2.5],
      [9, 4, 2],
      [5, 3, 2],
      [2, 2, 1.5],
    ]) {
      ellipse(g, 8, y, rx, ry, PAL.rockDark);
      ellipse(g, 7, y - 1, rx - 1, ry - 1, PAL.rockLight);
    }
  });
}

export function buildLogPile() {
  return sprite(32, 18, (g) => {
    for (const [x, y] of [
      [6, 13],
      [16, 13],
      [26, 13],
      [11, 7],
      [21, 7],
      [16, 2],
    ]) {
      rect(g, x - 5, y - 1, 9, 8, PAL.woodDark);
      ellipse(g, x + 3, y + 3, 3, 4, '#d9b07a');
      px(g, x + 3, y + 3, PAL.woodDark);
    }
  });
}

export function buildIceCrystal() {
  return sprite(20, 26, (g) => {
    for (const [x, top, w] of [
      [5, 10, 4],
      [10, 2, 5],
      [15, 9, 4],
      [8, 14, 3],
    ]) {
      poly(
        g,
        [
          [x - w / 2, 24],
          [x, top],
          [x + w / 2, 24],
        ],
        PAL.iceDark,
      );
      poly(
        g,
        [
          [x - w / 2, 24],
          [x, top],
          [x, 24],
        ],
        PAL.ice,
      );
      line(g, x - 1, top + 4, x - 1, 22, PAL.iceLight);
    }
    rect(g, 2, 23, 16, 2, PAL.snowDark);
  });
}

// A jagged block of glacier ice; `melting`, it has slumped into a puddle.
export function buildIceWall(melting) {
  return sprite(20, 24, (g) => {
    ellipse(g, 10, 21, 9, 2.5, PAL.iceLight);
    const t = melting ? 12 : 1;
    poly(
      g,
      [
        [1, 21],
        [1, t + 7],
        [5, t + 2],
        [9, t + 4],
        [12, t],
        [17, t + 3],
        [19, t + 9],
        [19, 21],
      ],
      PAL.iceDark,
    );
    poly(
      g,
      [
        [3, 20],
        [3, t + 8],
        [6, t + 4],
        [10, t + 6],
        [12, t + 3],
        [16, t + 6],
        [17, 20],
      ],
      PAL.ice,
    );
    line(g, 5, t + 7, 5, 18, PAL.iceLight);
    line(g, 12, t + 4, 11, t + 9, PAL.iceLight);
    if (!melting) line(g, 14, t + 9, 15, 17, '#ffffff');
    rect(g, 2, 21, 16, 1, PAL.iceDark);
  });
}

export function buildScarecrow() {
  return sprite(20, 30, (g) => {
    rect(g, 9, 8, 2, 21, PAL.woodDark);
    rect(g, 2, 11, 16, 2, PAL.woodDark);
    rect(g, 6, 10, 8, 9, '#7a4a8c');
    rect(g, 6, 10, 8, 1, '#9a6aac');
    for (const x of [2, 17]) rect(g, x - 1, 12, 2, 3, PAL.hay);
    ellipse(g, 10, 6, 4, 4, '#e8cfa0');
    poly(
      g,
      [
        [3, 4],
        [10, -1],
        [17, 4],
      ],
      PAL.hayDark,
    );
    px(g, 8, 6, PAL.woodDeep);
    px(g, 11, 6, PAL.woodDeep);
  });
}

const EGG_CRACKS = [
  [
    [6, 3],
    [5, 5],
    [7, 7],
    [6, 9],
  ],
  [
    [6, 9],
    [4, 10],
    [5, 12],
  ],
  [
    [7, 7],
    [9, 8],
    [10, 7],
  ],
  [
    [5, 12],
    [7, 13],
    [9, 12],
    [10, 10],
  ],
  [
    [1, 8],
    [3, 9],
    [4, 10],
  ],
];

// Dragon kinds: scale colours (body, dark, light, wing, eye, fin, glint), egg shell
// (base, light, speck, speckDark, shine, gloss, glow) and breath (core, bright, edge).
export const DRAGON_SPECIES = {
  nightFury: {
    name: 'Shadow Fang',
    defaultName: 'Soot',
    body: '#1b1f2b',
    dark: '#0d0f16',
    light: '#3a4460',
    wing: '#242a3b',
    eye: '#9be35a',
    fin: '#2a3044',
    glint: '#e6ffb0',
    ridge: '#323a52',
    shape: { neck: 0.4, snout: 0.72 },
    look: { horns: 'fury', spines: 'nubs', tail: 'fins' },
    egg: {
      base: '#4b2a73',
      light: '#5f3a8f',
      speck: '#8a5cc7',
      speckDark: '#3a1f5c',
      shine: '#d9b8ff',
      gloss: '#a77be0',
      glow: '#b98cff',
    },
    breath: ['#b05cff', '#e7c8ff', '#7a2fd6'],
  },
  lightFury: {
    name: 'Moon Frost',
    defaultName: 'Flurry',
    body: '#eae8f2',
    dark: '#b4b6cc',
    light: '#ffffff',
    wing: '#d6d6e6',
    eye: '#4aa8ff',
    fin: '#c4c8de',
    glint: '#ffffff',
    spot: '#a4a9c6',
    shape: { neck: 0.45, snout: 0.75 },
    look: { horns: 'frill', tail: 'fan', marks: 'bubbles' },
    egg: {
      base: '#aebcd6',
      light: '#d6e0f2',
      speck: '#ffffff',
      speckDark: '#8796b4',
      shine: '#ffffff',
      gloss: '#f2f6ff',
      glow: '#bfe0ff',
    },
    breath: ['#5fc8ff', '#e6f8ff', '#2f7fd6'],
  },
  thunderdrum: {
    name: 'Jungle Bellow',
    defaultName: 'Bongo',
    body: '#8c6a3a',
    dark: '#5a4224',
    light: '#c8a66a',
    wing: '#3f7f88',
    eye: '#ffd23a',
    fin: '#2f9aa6',
    glint: '#fff6c0',
    belly: '#c8a66a',
    look: { horns: 'crest', spines: 'plates', tail: 'club', marks: 'stripes' },
    egg: {
      base: '#2f6f78',
      light: '#3f8c93',
      speck: '#c9a86a',
      speckDark: '#1f4c52',
      shine: '#bff0f0',
      gloss: '#6fc0c4',
      glow: '#6fe0e0',
    },
    breath: ['#4fe0d0', '#e0fff8', '#1f9a9a'],
  },
  terribleTerror: {
    name: 'Dune Spark',
    defaultName: 'Pepper',
    body: '#5c9a34',
    dark: '#3a6a1e',
    light: '#a6d65a',
    wing: '#e0862a',
    eye: '#ffe44a',
    fin: '#e0542a',
    glint: '#ffffe0',
    belly: '#c8e07a',
    horn: '#f0e4b0',
    look: { horns: 'horns', spines: 'spikes', tail: 'spade', tips: true },
    egg: {
      base: '#4f8a2e',
      light: '#6aa83a',
      speck: '#f0a23a',
      speckDark: '#2f5a1a',
      shine: '#fff0a0',
      gloss: '#a8d45a',
      glow: '#ffc25a',
    },
    breath: ['#ff8a2a', '#fff0a0', '#d6421a'],
  },
  skrill: {
    name: 'Storm Striker',
    defaultName: 'Zigzag',
    body: '#4b4a78',
    dark: '#2b2a4c',
    light: '#7f84c0',
    wing: '#3a3966',
    eye: '#eaf6ff',
    fin: '#7fd8ff',
    glint: '#ffffff',
    belly: '#6a70a8',
    horn: '#cfe8ff',
    look: { horns: 'horns', spines: 'spikes', tail: 'spade', marks: 'stripes', tips: true },
    egg: {
      base: '#3a3f66',
      light: '#555c8c',
      speck: '#bfe8ff',
      speckDark: '#22264a',
      shine: '#ffffff',
      gloss: '#8fa6e0',
      glow: '#9fdcff',
    },
    breath: ['#8fdcff', '#ffffff', '#3f7fff'],
  },
  tideGlider: {
    name: 'Tide Glider',
    defaultName: 'Ripple',
    body: '#2a7fa0',
    dark: '#16506a',
    light: '#6fc8d8',
    wing: '#2f9ab0',
    eye: '#ffe27a',
    fin: '#58e0c8',
    glint: '#e8fffa',
    belly: '#9fe0d8',
    spot: '#bff4ec',
    shape: { neck: 1.35, snout: 1.15, tail: 1.25, chub: 0.88 },
    look: { horns: 'fins', spines: 'none', tail: 'fins', marks: 'spots', tips: true },
    egg: {
      base: '#2a6f94',
      light: '#3f8fb4',
      speck: '#bff4ec',
      speckDark: '#174a66',
      shine: '#ffffff',
      gloss: '#7fd0e8',
      glow: '#7ff0ff',
    },
    breath: ['#4fb8ff', '#e8f8ff', '#1f6fd0'],
  },
  // Warm pearl like a cloud at sunrise, with golden antlers, eyes and whiskers, a mane and tail tuft of cloud, and
  // wingtips that shimmer through the colours of the rainbow (`iris`).
  cloudDragon: {
    name: 'Cloud Dragon',
    defaultName: 'Nimbus',
    body: '#fbf1ea',
    dark: '#cf9fbe',
    light: '#ffffff',
    wing: '#f6dcea',
    eye: '#ffc23a',
    fin: '#ff9ccf',
    glint: '#ffffff',
    belly: '#fff2d8',
    spot: '#eab95e',
    horn: '#f2c458',
    ridge: '#ffffff',
    iris: ['#ff9ab4', '#ffcf6e', '#a2ecb4', '#8ccaff', '#c2a2ff'],
    shape: { neck: 1.3, tail: 1.35, chub: 0.88, snout: 1.1 },
    look: { horns: 'antlers', spines: 'mane', tail: 'plume', marks: 'swirls', tips: true },
    // `specks` paints the shell's flecks in turn, one colour after another
    egg: {
      base: '#f0e2ec',
      light: '#fff8f4',
      speck: '#ff8ab0',
      specks: ['#ff6a6a', '#ffb04a', '#ffe85a', '#6adc7a', '#5ab8ff', '#8a7aff', '#d07aff'],
      speckDark: '#c4a8c4',
      shine: '#ffffff',
      gloss: '#ffffff',
      glow: '#ffd0f0',
    },
    breath: ['#ff9ad0', '#ffffff', '#8a7aff'],
  },
};
const speckOf = (ep, i) => (ep.specks ? ep.specks[i % ep.specks.length] : ep.speck);

// The tanner's dragon saddle: leather on a red blanket, buckled on with a girth strap.
const SADDLE = {
  blanket: '#b83a2a',
  blanketDark: '#7e2218',
  seat: '#7a4a24',
  seatLight: '#a8703a',
  strap: '#4a2c14',
  metal: '#e8d890',
};

// Speckled dragon egg in a twig nest; `cracks` (0-3) adds glowing hatching cracks.
export function buildDragonEgg(ep, cracks = 0) {
  const egg = sprite(
    13,
    16,
    (g) => {
      ellipse(g, 6, 9, 5.5, 7, ep.base);
      ellipse(g, 5, 8, 3.5, 5.5, ep.light);
      [
        [3, 6],
        [7, 5],
        [2, 10],
        [6, 9],
        [9, 11],
        [4, 13],
        [8, 14],
      ].forEach(([x, y], i) => {
        px(g, x, y, speckOf(ep, i));
        px(g, x + 1, y, speckOf(ep, i));
        px(g, x + 1, y + 1, ep.speckDark);
      });
      for (const [x, y] of [
        [5, 4],
        [9, 8],
        [3, 12],
        [7, 12],
      ])
        px(g, x, y, ep.shine);
      rect(g, 3, 4, 1, 3, ep.gloss);
      px(g, 4, 3, ep.gloss);
      const lines = EGG_CRACKS.slice(0, [0, 1, 3, 5][cracks]);
      for (const pts of lines) {
        for (let i = 0; i < pts.length - 1; i++) line(g, ...pts[i], ...pts[i + 1], '#ffe9a8');
      }
    },
    false,
  );
  return sprite(24, 24, (g) => {
    ellipse(g, 12, 18, 10, 3, PAL.woodDeep);
    ellipse(g, 12, 17, 8, 2, PAL.woodDark);
    g.drawImage(egg, 6, 3);
    ellipse(g, 12, 19.5, 10, 2, PAL.hayDark);
    ellipse(g, 12, 19, 9, 1.5, PAL.hay);
    line(g, 3, 19, 8, 18, PAL.woodDark);
    line(g, 15, 18, 21, 20, PAL.woodDark);
    line(g, 9, 21, 14, 20, PAL.woodDark);
    for (const [x, y] of [
      [5, 20],
      [11, 19],
      [18, 19],
      [14, 21],
    ])
      px(g, x, y, PAL.hayLight);
  });
}

// Smaller egg held overhead.
export function buildHeldEgg(ep) {
  return sprite(12, 14, (g) => {
    ellipse(g, 6, 7, 4, 5, ep.base);
    ellipse(g, 5, 6, 2.5, 3.5, ep.light);
    [
      [4, 4],
      [7, 6],
      [3, 8],
      [6, 10],
    ].forEach(([x, y], i) => {
      px(g, x, y, speckOf(ep, i * 2));
      px(g, x + 1, y + 1, ep.speckDark);
    });
    px(g, 4, 3, ep.shine);
    px(g, 8, 9, ep.shine);
    rect(g, 3, 4, 1, 2, ep.gloss);
  });
}

// Proportions of the young dragon after eating 0, 1 and 2 fish, then of the grown dragon (the third
// fish): overall size, then head, wing, tail, neck and snout length and body depth relative to it.
// `eye` and `ew` are the eye's height and width in pixels.
export const DRAGON_AGES = [
  { size: 0.35, head: 2.4, wing: 0.7, tail: 0.6, neck: 0.2, snout: 0.35, chub: 1.4, eye: 4, ew: 3 },
  { size: 0.55, head: 1.6, wing: 0.8, tail: 0.8, neck: 0.5, snout: 0.6, chub: 1.2, eye: 3, ew: 2 },
  { size: 0.78, head: 1.22, wing: 0.9, tail: 0.92, neck: 0.8, snout: 0.85, chub: 1.08, eye: 2, ew: 2 },
  { size: 1, head: 1, wing: 1, tail: 1, neck: 1, snout: 1, chub: 1, eye: 3, ew: 3 },
];
// How far each pose of the landed grown dragon lowers its body, in body points, and how much a sitting one leans back.
export const DRAGON_POSES = {
  stand: { sink: 0, tilt: 0 },
  crouch: { sink: 1.5, tilt: 0 },
  sit: { sink: 2, tilt: 0.22 },
  lie: { sink: 3, tilt: 0 },
};
// Size of the young dragon after eating 0-2 fish, as a fraction of the grown dragon's.
export const DRAGON_SCALES = DRAGON_AGES.slice(0, -1).map((a) => a.size);
// Wing beat of the flying dragon: eight smooth frames per beat (0 = upstroke peak, 2 = level glide, 4 = downstroke peak).
export const DRAGON_FLAP_FRAMES = 8;
export const DRAGON_FLAP = { frames: DRAGON_FLAP_FRAMES, glide: 2 };

// Yaw angle (radians clockwise from facing right) for each of the nine drawn dragon views.
const DRAGON_YAW = {
  right: 0,
  ese: Math.PI / 8,
  se: Math.PI / 4,
  sse: (3 * Math.PI) / 8,
  down: Math.PI / 2,
  ene: -Math.PI / 8,
  ne: -Math.PI / 4,
  nne: (-3 * Math.PI) / 8,
  up: -Math.PI / 2,
};
const MOUTH_VIEWS = new Set(['right', 'ese', 'se', 'sse', 'down', 'ene']);

// Draws a dragon in proportions `a` (see DRAGON_AGES) using 3/4 top-down 3D projection for consistent wings, smooth
// tapered wave tails, and unified diagonal heads across all sixteen facings. Ground point is (gx, gy); `view` is one
// of DRAGON_VIEWS; `f` is the wing beat frame (0..DRAGON_FLAP_FRAMES-1) or -1 for folded wings; `stand` puts the feet
// on the ground point.
// `pal.look` gives the kind its own horns, spines, tail tip, markings and wingtips (see DRAGON_LOOKS).
// `opts.saddle` straps a saddle on its back; with `opts.over` (a second canvas) the neck and head go there instead, to
// be drawn over a rider. `opts.blink` half-shuts the eyes, and `opts.eyes` can make them 'happy' (smiling arcs),
// 'shut' or 'sad' (heavy-lidded and drooping). Side on, `opts.pose` is one of DRAGON_POSES, `opts.step` strides, and
// `opts.wag` (1 or -1) swings the tail.
// Returns where its mouth is, or null when it faces away.
export function drawDragon(g, pal, a, view, f, stand, gx, gy, opts = {}) {
  const { body: B, wing: M, light: L, dark: D, eye: E, fin: FIN, glint: GLINT } = pal;
  const pose = opts.pose || 'stand';
  const { sink, tilt } = view === 'right' ? DRAGON_POSES[pose] : DRAGON_POSES.stand;
  const look = pal.look || {};
  // a kind's own build on top of its age: the furies' short necks and blunt snouts, a bred kind's long neck, big
  // wings or stocky body (see SHAPE_GENES)
  if (pal.shape) a = { ...a, ...Object.fromEntries(Object.entries(pal.shape).map(([k, v]) => [k, a[k] * v])) };
  const HORN = pal.horn || '#ece0c4';
  const PUPIL = '#05070a';
  if (opts.blink) a = { ...a, eye: 1 };

  const S = a.size;
  const HS = S * a.head;
  const sn = a.snout;
  const c = a.chub;
  const fold = f < 0;
  // Frame 0 starts at upstroke peak (22%), frame 2 at wide level glide (47%), frame 4 at downstroke peak (72%).
  const phase = fold ? 0 : (f / DRAGON_FLAP_FRAMES + 0.22) * Math.PI * 2;
  const yaw = DRAGON_YAW[view] ?? 0;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);

  // Subtle vertical body counter-bob during flight; ground point anchors feet when standing.
  const bob = fold || stand ? 0 : -Math.sin(phase - 0.5) * 1.8;
  const ly = 5 * c + 1;
  const cx = gx;
  const cy = gy - (ly + (stand ? 2 : 5) - sink) * S + bob * S;

  // 3/4 top-down projection from dragon local 3D (x = forward, y = right/starboard, z = up).
  const proj = (x, y, z) => {
    const zt = z + x * tilt;
    return [cx + (x * cosY - y * sinY) * S, cy + ((x * sinY + y * cosY) * 0.58 - zt * 0.86) * S];
  };
  const depth = (x, y) => x * sinY + y * cosY;
  const T = (t) => Math.max(1, Math.round(t * S));

  const bodyLen = 11;
  const bodyWid = 6.2 * c;
  const wingSpan = 31 * a.wing;
  const wingChord = 15 * a.wing;
  const tailLen = 26 * a.tail;

  // ---------- 1. articulated 3D wings ----------
  const buildWing = (side) => {
    const s = side;
    if (fold) {
      const sh = proj(3, s * (bodyWid * 0.72), 1.8);
      const wr = proj(6, s * (bodyWid * 1.02), 5.2 * a.wing);
      const t1 = proj(-11.5 * a.wing, s * (bodyWid * 1.15), 4.8 * a.wing);
      const t2 = proj(-12.5 * a.wing, s * (bodyWid * 0.92), 1.0);
      const fl = proj(-7.5, s * (bodyWid * 0.7), -1.0);
      const isFar = depth(0, s * 10) < -0.5;
      return {
        d: depth(-2, s * bodyWid * 1.1),
        draw() {
          const baseCol = isFar ? shade(M, -0.22) : M;
          poly(g, [sh, wr, t1, t2, fl], baseCol);
          poly(g, [sh, wr, t2, fl], shade(baseCol, -0.14));
          if (look.tips && !pal.iris)
            poly(
              g,
              [t1, [t1[0] * 0.65 + wr[0] * 0.35, t1[1] * 0.65 + wr[1] * 0.35], t2],
              isFar ? shade(FIN, -0.18) : FIN,
            );
          line(g, sh[0], sh[1], wr[0], wr[1], isFar ? shade(L, -0.2) : L, T(2));
          line(g, wr[0], wr[1], t1[0], t1[1], isFar ? shade(L, -0.2) : L, 1);
          line(g, wr[0], wr[1], t2[0], t2[1], D, 1);
        },
      };
    }

    // Wrist leads the wingbeat while wingtips trail for organic camber; span spreads widest on the power downstroke.
    const wWave = Math.sin(phase + 0.45);
    const tWave = Math.sin(phase - 0.28);
    const spread = 0.78 + 0.22 * (0.5 - 0.5 * Math.sin(phase - 0.15));
    const span = wingSpan * spread;
    const flapAmp = 12.5 * a.wing;
    const forwardDrive = -Math.sin(phase) * 2.6 * a.wing;
    const wristZ = 2.6 + wWave * (flapAmp * 0.56);
    const tip1Z = 2.0 + tWave * (flapAmp * 0.92);
    const tip2Z = 1.6 + tWave * (flapAmp * 0.72) - 1.0;
    const tip3Z = 1.0 + tWave * (flapAmp * 0.42) - 0.8;

    const sh = proj(3.2, s * (bodyWid * 0.65), 1.4);
    const el = proj(-2.0, s * (15 * a.wing * 0.52 * spread), 1.4 + wWave * (flapAmp * 0.25));
    const wr = proj(6.0 * a.wing + forwardDrive * 0.45, s * (15 * a.wing * spread), wristZ);
    const t1 = proj(1.5 * a.wing + forwardDrive, s * span, tip1Z);
    const t2 = proj(-wingChord * 0.55 + forwardDrive * 0.35, s * (span * 0.74), tip2Z);
    const t3 = proj(-wingChord * 0.72, s * (span * 0.45), tip3Z);
    const fl = proj(-bodyLen * 0.72, s * (bodyWid * 0.62), -0.4);

    const lerp = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    const sc1 = lerp(lerp(t1, t2, 0.5), wr, 0.24);
    const sc2 = lerp(lerp(t2, t3, 0.5), wr, 0.22);
    const sc3 = lerp(lerp(t3, fl, 0.5), el, 0.19);
    const isFar = depth(0, s * 14) < -0.5;

    return {
      d: depth(0, s * 12),
      draw() {
        const baseCol = isFar ? shade(M, -0.2) : M;
        poly(g, [sh, wr, t1, sc1, t2, sc2, t3, sc3, fl], baseCol);
        poly(g, [sh, wr, sc2, t3, sc3, fl], shade(baseCol, -0.18));
        if (look.tips && pal.iris) {
          const tipPoly = [t1, lerp(t1, wr, 0.35), lerp(wr, t2, 0.6), t2, sc1];
          pal.iris.forEach((ic, idx) => {
            const k = 1 - idx / pal.iris.length;
            poly(
              g,
              tipPoly.map(([px0, py0]) => [t1[0] + (px0 - t1[0]) * k, t1[1] + (py0 - t1[1]) * k]),
              ic,
            );
          });
        } else if (look.tips) {
          poly(
            g,
            [t1, lerp(t1, wr, 0.32), lerp(t1, sc1, 0.75), sc1, lerp(t2, t1, 0.45)],
            isFar ? shade(FIN, -0.18) : FIN,
          );
        }
        const boneD = isFar ? shade(D, -0.1) : D;
        line(g, wr[0], wr[1], t2[0], t2[1], boneD, 1);
        line(g, wr[0], wr[1], t3[0], t3[1], boneD, 1);
        line(g, el[0], el[1], t3[0], t3[1], boneD, 1);
        const armCol = isFar ? shade(L, -0.22) : L;
        line(g, sh[0], sh[1], wr[0], wr[1], armCol, T(2));
        line(g, wr[0], wr[1], t1[0], t1[1], armCol, Math.max(1, T(1.5)));
        if (S > 0.7) px(g, Math.round(wr[0]), Math.round(wr[1] - 1), GLINT);
      },
    };
  };

  // ---------- 2. smooth tapered wave tail ----------
  const buildTail = () => {
    const N = 10;
    const wag = opts.wag || 0;
    const pts2 = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const lat = fold
        ? wag * 3.2 * Math.sin(t * Math.PI * 0.9) * (0.2 + 0.8 * t)
        : Math.sin(t * 3.6 - phase) * 3.4 * (0.18 + 0.82 * t);
      const vert =
        pose === 'sit'
          ? -3.4 * t + 3.2 * t * t * t + wag * t
          : pose === 'lie'
            ? -2.8 * t + 1.2 * t * t - wag * 0.8 * t
            : -0.4 + 2.6 * Math.sin(t * Math.PI * 0.85) + (fold ? wag * 1.4 * t : Math.cos(t * 3.2 - phase) * 2.0 * t);
      const x3 = -bodyLen * 0.78 - tailLen * t;
      pts2.push(proj(x3, lat, vert));
    }
    return {
      d: depth(-bodyLen - tailLen * 0.35, 0),
      draw() {
        const left = [];
        const right = [];
        for (let i = 0; i <= N; i++) {
          const t = i / N;
          const r = Math.max(0.65 * S, 3.6 * c * S * Math.pow(1 - 0.8 * t, 0.85));
          const prev = pts2[Math.max(0, i - 1)];
          const next = pts2[Math.min(N, i + 1)];
          let dx = next[0] - prev[0];
          let dy = next[1] - prev[1];
          const m = Math.hypot(dx, dy) || 1;
          dx /= m;
          dy /= m;
          const nx = -dy;
          const ny = dx;
          left.push([pts2[i][0] + nx * r, pts2[i][1] + ny * r]);
          right.push([pts2[i][0] - nx * r, pts2[i][1] - ny * r]);
        }
        poly(g, [...left, ...right.reverse()], B);

        // Subtle underside shade and dorsal ridge highlight for cylindrical volume
        if (S >= 0.5) {
          for (let i = 0; i < N; i++) {
            const p0 = pts2[i];
            const p1 = pts2[i + 1];
            const r = Math.max(0.6 * S, 3.6 * c * S * Math.pow(1 - 0.8 * (i / N), 0.85));
            line(g, p0[0], p0[1] + r * 0.45, p1[0], p1[1] + r * 0.45, D, 1);
            if (i < N - 1) line(g, p0[0], p0[1] - r * 0.35, p1[0], p1[1] - r * 0.35, pal.ridge || L, 1);
          }
        }
        // Dorsal tail spikes/plates/nubs along the curve
        if (look.spines === 'spikes' || look.spines === 'plates' || look.spines === 'nubs') {
          const col = look.spines === 'nubs' ? pal.ridge || D : FIN;
          const sh = (look.spines === 'plates' ? 3.2 : look.spines === 'spikes' ? 2.6 : 1.7) * S;
          for (let i = 1; i < N - 1; i += 2) {
            const p = pts2[i];
            const pNext = pts2[i + 1];
            const mx = (p[0] + pNext[0]) / 2;
            const my = (p[1] + pNext[1]) / 2;
            poly(
              g,
              [
                [p[0], p[1] - S],
                [mx, my - sh - S],
                [pNext[0], pNext[1] - S],
              ],
              col,
            );
          }
        }

        // Tangent-aligned tail tip
        const tip = pts2[N];
        const prev = pts2[N - 2];
        let ux = tip[0] - prev[0];
        let uy = tip[1] - prev[1];
        const m = Math.hypot(ux, uy) || 1;
        ux /= m;
        uy /= m;
        const nx = -uy;
        const ny = ux;
        const k = S * c;
        const TP = (u, v) => [tip[0] + (ux * u + nx * v) * k, tip[1] + (uy * u + ny * v) * k];

        if (look.tail === 'plume') {
          for (const [d0, r0, s0] of [
            [0, 3.0, 0],
            [2.2, 2.5, 0.8],
            [4.4, 2.0, -0.7],
            [6.4, 1.3, 0.4],
          ]) {
            const [px0, py0] = TP(d0, s0);
            ellipse(g, px0, py0 + 0.7 * k, r0 * k, r0 * 0.8 * k, D);
            ellipse(g, px0, py0, r0 * k, r0 * 0.75 * k, pal.ridge || L);
          }
          if (pal.iris && S > 0.7) {
            pal.iris.forEach((ic, idx) => {
              const [px0, py0] = TP(1.4 + idx * 1.2, idx % 2 ? 1.2 : -1.2);
              px(g, Math.round(px0), Math.round(py0), ic);
            });
          }
        } else if (look.tail === 'club') {
          const [cx0, cy0] = TP(2.2, 0);
          ellipse(g, cx0, cy0, 3.3 * k, 2.6 * k, D);
          ellipse(g, cx0 - 0.6 * k, cy0 - 0.6 * k, 1.9 * k, 1.4 * k, B);
          px(g, Math.round(cx0 + ux * 2.4 * k), Math.round(cy0 + uy * 2.4 * k), FIN);
        } else if (look.tail === 'spade') {
          poly(g, [TP(-0.5, 0), TP(2.2, -3.2), TP(6.4, 0), TP(2.2, 3.2)], FIN);
          line(g, ...TP(0, 0), ...TP(5.4, 0), shade(FIN, 0.28), 1);
        } else if (look.tail === 'fan') {
          poly(g, [TP(-1, 0), TP(4.5, -4.2), TP(6.2, 0), TP(4.5, 4.2)], FIN);
          line(g, ...TP(0, 0), ...TP(5.5, 0), shade(FIN, 0.25), 1);
        } else {
          // Swept twin rudder fins
          poly(g, [TP(-2.5, -0.5), TP(1.5, -4.6), TP(5.4, -2.2), TP(2.2, -0.4)], FIN);
          poly(g, [TP(-2.5, 0.5), TP(1.5, 4.6), TP(5.4, 2.2), TP(2.2, 0.4)], FIN);
          line(g, ...TP(-1, -0.8), ...TP(4.2, -2.4), L, 1);
          line(g, ...TP(-1, 0.8), ...TP(4.2, 2.4), L, 1);
        }
      },
    };
  };

  // ---------- 3. torso, legs, markings, spines & saddle ----------
  const buildBody = () => ({
    d: 0,
    draw() {
      const step = opts.step || 0;
      const footY = gy - 1.5 * S;
      const legList = [
        [-5, -bodyWid * 0.62, 0],
        [-5, bodyWid * 0.62, 0],
        [4.5, -bodyWid * 0.62, 1],
        [4.5, bodyWid * 0.62, 1],
      ].sort((p, q) => depth(p[0], p[1]) - depth(q[0], q[1]));
      for (const [lx, ly0, frontLeg] of legList) {
        const s = frontLeg ? -step : step;
        const [px0, py0] = proj(lx + (stand ? s * 2.5 : 0) + (pose === 'lie' && frontLeg ? 3.5 : 0), ly0, -4.4);
        const fy = stand ? footY - (s > 0 ? 0.5 * S : 0) : py0;
        const rx = (pose === 'sit' && !frontLeg ? 3.2 : pose === 'lie' ? 2.6 : 2.1) * c * S;
        const ry = (pose === 'sit' && !frontLeg ? 2.4 : pose === 'crouch' ? 1.5 : pose === 'lie' ? 1.2 : 1.9) * S;
        ellipse(g, px0, fy, rx, ry, depth(lx, ly0) < 0 ? D : B);
      }

      // Three overlapping 3D body volumes (haunch, chest, shoulder) so every diagonal reads naturally
      const segs = [
        [-bodyLen * 0.48, 0, -0.2, bodyWid * 0.82],
        [0, 0, 0.2, bodyWid * 0.96],
        [bodyLen * 0.44, 0, 0.6, bodyWid * 0.84],
      ].sort((p, q) => depth(p[0], p[1]) - depth(q[0], q[1]));
      for (const [sx, sy, sz, sr] of segs) {
        const [px0, py0] = proj(sx, sy, sz);
        ellipse(g, px0, py0, sr * 1.06 * S, sr * 0.92 * S, B);
      }
      if (pal.belly && sinY >= -0.35) {
        const [bx, by] = proj(1, 0, -bodyWid * 0.48);
        ellipse(g, bx, by, bodyWid * 0.72 * S, bodyWid * 0.36 * S, pal.belly);
      }
      const [dx0, dy0] = proj(-1, 0, bodyWid * 0.42);
      ellipse(g, dx0, dy0, bodyWid * 0.55 * S, bodyWid * 0.34 * S, M);

      // Species markings
      if (look.marks === 'stripes') {
        for (const bx of [-5, -1, 3]) {
          const p0 = proj(bx, -bodyWid * 0.65, bodyWid * 0.35);
          const p1 = proj(bx, bodyWid * 0.65, bodyWid * 0.35);
          line(g, p0[0], p0[1], p1[0], p1[1], D, T(1.3));
        }
      } else if (look.marks === 'spots' || look.marks === 'bubbles' || look.marks === 'swirls') {
        const sc = pal.spot || (look.marks === 'spots' ? L : D);
        const sz = Math.max(1, Math.round(1.8 * S));
        for (const [bx, by] of [
          [-5, -2],
          [-1, 2],
          [3, -2],
          [1, -3],
        ]) {
          const [sx, sy] = proj(bx, by, bodyWid * 0.48).map(Math.round);
          if (look.marks === 'bubbles' && S >= 0.7) {
            for (const [ox, oy] of [
              [1, 0],
              [0, 1],
              [2, 1],
              [1, 2],
            ])
              px(g, sx + ox, sy + oy, sc);
          } else if (look.marks === 'swirls' && S >= 0.7) {
            for (const [ox, oy] of [
              [0, 2],
              [0, 1],
              [1, 0],
              [2, 0],
              [3, 1],
              [2, 2],
            ])
              px(g, sx + ox, sy + oy, sc);
          } else {
            rect(g, sx, sy, sz, sz, sc);
          }
        }
      }

      // Dorsal spines / plates / nubs / cloud mane along the back
      if (look.spines && look.spines !== 'none') {
        for (const [idx, bx] of [-6.5, -3.2, 0.2, 3.6].entries()) {
          const base = proj(bx, 0, bodyWid * 0.65);
          const sh = look.spines === 'plates' ? 4.0 : look.spines === 'spikes' ? 3.2 : 2.2;
          const top = proj(bx - 0.8, 0, bodyWid * 0.65 + sh);
          if (look.spines === 'mane') {
            const r = (idx % 2 ? 2.2 : 2.7) * S;
            ellipse(g, top[0], top[1] + 0.7 * S, r, r * 0.8, D);
            ellipse(g, top[0], top[1], r, r * 0.75, pal.ridge || L);
          } else {
            const col = look.spines === 'nubs' ? pal.ridge || D : FIN;
            const hw = (look.spines === 'plates' ? 1.8 : 1.3) * S;
            poly(g, [[base[0] - hw, base[1]], top, [base[0] + hw, base[1]]], col);
            if (look.spines === 'plates') line(g, base[0], base[1], top[0], top[1], shade(FIN, 0.3), 1);
          }
        }
      }

      // Optional leather saddle on red blanket
      if (opts.saddle) {
        const [sx, sy] = proj(-0.5, 0, bodyWid * 0.62);
        const g0 = proj(-0.5, -bodyWid * 0.85, 0);
        const g1 = proj(-0.5, bodyWid * 0.85, 0);
        line(g, g0[0], g0[1], g1[0], g1[1], SADDLE.strap, T(1.3));
        ellipse(g, sx, sy + 0.7 * S, 5.2 * S, 3.2 * S, SADDLE.blanketDark);
        ellipse(g, sx, sy + 0.2 * S, 4.7 * S, 2.7 * S, SADDLE.blanket);
        ellipse(g, sx, sy - 0.3 * S, 3.5 * S, 2.0 * S, SADDLE.seat);
        ellipse(g, sx - 0.7 * S, sy - 0.8 * S, 1.9 * S, 0.9 * S, SADDLE.seatLight);
        const [pmx, pmy] = proj(2.5, 0, bodyWid * 0.72);
        ellipse(g, pmx, pmy, 1.3 * S, 1.3 * S, SADDLE.strap);
        px(g, Math.round(pmx), Math.round(pmy - 0.5 * S), SADDLE.metal);
      }
    },
  });

  // ---------- 4. 3D-consistent dragon head & neck ----------
  const nk = 7.8 * a.neck;
  const youngLift = Math.max(0, a.head - 1) * 1.4;
  const headBob = fold || stand ? 0 : Math.sin(phase - 0.2) * 0.7;
  const upHead = stand && fold && pose !== 'lie';
  const neckBase = [bodyLen * 0.56, 0, 1.6];
  const neckMid = [
    bodyLen * 0.56 + nk * 0.52,
    0,
    (pose === 'lie' ? 0.6 : upHead ? 5.6 : 3.2) + headBob * 0.5 + youngLift * 0.4,
  ];
  const headC = [bodyLen * 0.56 + nk, 0, (pose === 'lie' ? 0.4 : upHead ? 9.2 : 4.6) + headBob + youngLift];
  const hc2 = proj(...headC);
  // Head parts project around the head centre scaled by HS = S * a.head so babies keep adorable big heads.
  const HP = (u, v, w) => [
    hc2[0] + (u * cosY - v * sinY) * HS,
    hc2[1] + ((u * sinY + v * cosY) * 0.58 - w * 0.86) * HS,
  ];
  const HD = (u, v) => depth(headC[0] + u * a.head, headC[1] + v * a.head);
  const snoutLenPx = 6.8 * sn;
  const mouthPos = MOUTH_VIEWS.has(view) ? HP(snoutLenPx * 0.96, 0, -0.6) : null;
  // With `opts.breath` (an object), fills in `at`, a point inside the snout tip in every view, and `dir`, the way
  // the snout points on screen, for breathPoint (farming.js) to march out from to the edge of the drawn head.
  if (opts.breath) {
    const fdx = cosY;
    const fdy = sinY * 0.58;
    const fl = Math.hypot(fdx, fdy) || 1;
    opts.breath.at = HP(snoutLenPx * 0.92, 0, -0.65);
    opts.breath.dir = [fdx / fl, fdy / fl];
  }

  const buildHead = () => ({
    d: depth(headC[0], 0) + 1.5,
    draw() {
      // On front-facing flying views, draw neck and head onto the over canvas so they sit in front of a rider.
      if (opts.over) g = opts.over;

      const p0 = proj(...neckBase);
      const p1 = proj(...neckMid);
      line(g, p0[0], p0[1], p1[0], p1[1], B, Math.max(1, Math.round(5 * c * S)));
      line(g, p1[0], p1[1], hc2[0], hc2[1], B, Math.max(1, Math.round(4.4 * c * S)));
      if (pal.belly && sinY >= -0.3) {
        const pb = proj(neckMid[0], 0, neckMid[2] - 2.0);
        ellipse(g, pb[0], pb[1], 2.2 * S, 1.5 * S, pal.belly);
      }
      if (look.spines && look.spines !== 'none') {
        const ns = proj(neckMid[0] - 0.5, 0, neckMid[2] + 2.4);
        const nt = proj(neckMid[0] - 1.5, 0, neckMid[2] + 4.6);
        if (look.spines === 'mane') ellipse(g, nt[0], nt[1], 2.2 * S, 1.7 * S, pal.ridge || L);
        else
          poly(
            g,
            [[ns[0] - 1.2 * S, ns[1]], nt, [ns[0] + 1.2 * S, ns[1]]],
            look.spines === 'nubs' ? pal.ridge || D : FIN,
          );
      }

      // Young dragons have shorter stubby horns/ears that grow as they mature.
      const hornLen = 8.5 / (1 + Math.max(0, a.head - 1) * 0.45);
      const drawHorn = (side) => {
        const b = HP(-1.8, side * 3.1, 2.2);
        const mid = HP(-1.8 - hornLen * 0.52, side * (3.1 + hornLen * 0.28), 2.2 + hornLen * 0.35);
        const tip = HP(-1.8 - hornLen * 0.95, side * (3.1 + hornLen * 0.45), 2.2 + hornLen * 0.48);
        if (look.horns === 'horns' || look.horns === 'antlers') {
          line(g, b[0], b[1], mid[0], mid[1], HORN, Math.max(1, Math.round(1.7 * HS)));
          line(g, mid[0], mid[1], tip[0], tip[1], HORN, 1);
          px(g, Math.round(tip[0]), Math.round(tip[1]), shade(HORN, -0.3));
          if (look.horns === 'antlers') {
            const tine = HP(-1.8 - hornLen * 0.65, side * (3.1 + hornLen * 0.55), 2.2 + hornLen * 0.62);
            line(g, mid[0], mid[1], tine[0], tine[1], HORN, 1);
          }
        } else if (look.horns === 'fury') {
          const bLow = HP(-2.2, side * 3.4, 0.2);
          const tip2 = HP(-1.8 - hornLen * 0.62, side * (3.6 + hornLen * 0.22), 0.2 + hornLen * 0.12);
          poly(g, [bLow, tip2, HP(-1.2, side * 2.8, -0.5)], D);
          poly(g, [b, tip, HP(-1.2, side * 2.8, 0.6)], B);
          line(g, b[0], b[1], tip[0], tip[1], L, 1);
        } else if (look.horns === 'frill' || look.horns === 'crest' || look.horns === 'fins') {
          poly(g, [b, tip, HP(-2.4, side * 3.0, 0.2)], FIN);
          line(g, b[0], b[1], tip[0], tip[1], look.horns === 'frill' ? D : L, 1);
        } else if (look.horns === 'none') {
          poly(g, [b, HP(-4.2, side * 3.8, 3.2), HP(-1.5, side * 2.6, 1.0)], B);
        } else {
          poly(g, [b, tip, HP(-1.5, side * 2.5, 0.8)], B);
        }
      };

      const hornOrder = [
        [-1, HD(-3, -4)],
        [1, HD(-3, 4)],
      ].sort((p, q) => p[1] - q[1]);
      if (hornOrder[0][1] < HD(0, 0)) drawHorn(hornOrder[0][0]);

      // Unified 3D skull + snout bridge + tapered muzzle tip + subtle lower jaw
      const muzzleR = 3.2 * 0.58 * HS;
      const skullParts = [
        { u: -0.4, w: 0.4, rx: 4.9 * HS, ry: 4.2 * HS, col: B },
        { u: snoutLenPx * 0.44, w: -0.35, rx: 3.9 * HS, ry: 3.1 * HS, col: B },
        { u: snoutLenPx * 0.92, w: -0.65, rx: muzzleR * 1.05, ry: muzzleR * 0.85, col: B },
        { u: snoutLenPx * 0.52, w: -0.9, rx: 2.8 * HS, ry: 1.7 * HS, col: B },
      ].sort((p, q) => HD(p.u, 0) - HD(q.u, 0));
      for (const part of skullParts) {
        const [px0, py0] = HP(part.u, 0, part.w);
        ellipse(g, px0, py0, part.rx, part.ry, part.col);
      }

      // Crown & snout bridge highlights
      const [crX, crY] = HP(0.4, 0, 2.4);
      ellipse(g, crX, crY, 2.8 * HS, 1.4 * HS, M);
      const [sbX, sbY] = HP(snoutLenPx * 0.58, 0, 1.0);
      ellipse(g, sbX, sbY, 1.8 * HS, 0.9 * HS, shade(B, 0.14));

      // Pixel-exact 3D-placed eyes with all mood expressions (open, blink, happy, shut, sad)
      for (const side of [-1, 1]) {
        const vis = 0.52 * sinY + side * 0.85 * cosY;
        if (vis < 0.08) continue;
        const [ex0, ey0] = HP(2.1, side * 3.1, 0.85).map(Math.round);
        const w = vis < 0.42 ? Math.max(1, a.ew - 1) : a.ew;
        const h = a.eye;
        const ex = ex0 - Math.floor(w / 2);
        const ey = ey0 - Math.floor(h / 2);
        const low = ey + h - 1;
        if (opts.eyes === 'shut') {
          rect(g, ex, low, w, 1, shade(E, -0.35));
          continue;
        }
        if (opts.eyes === 'happy') {
          for (let i = 0; i < w; i++) px(g, ex + i, w > 2 && (i === 0 || i === w - 1) ? low : low - 1, E);
          continue;
        }
        if (h > 1) rect(g, ex, ey - 1, w, 1, D);
        rect(g, ex, ey, w, h, E);
        if (opts.eyes === 'sad' && h > 1) {
          rect(g, ex, ey, w, 1, D);
          px(g, ex, ey + 1, D);
          if (h > 2) px(g, ex + (w >> 1), low, PUPIL);
          px(g, ex, low + 1, '#9fd8ff');
        } else if (h > 2) {
          rect(g, ex + (w >> 1), ey + 1, 1, Math.max(1, h - 2), PUPIL);
          px(g, ex, ey, GLINT);
        } else if (view === 'right') {
          px(g, ex, ey, PUPIL);
        }
      }

      // Nostrils near snout tip
      if (sinY > -0.35) {
        for (const side of [-1, 1]) {
          if (0.7 * sinY + side * 0.7 * cosY < 0.1) continue;
          const [nx0, ny0] = HP(snoutLenPx * 0.88, side * 1.25, 0.15).map(Math.round);
          px(g, nx0, ny0, PUPIL);
        }
      }

      // Rippling whiskers for antlered dragons (Cloud Dragon)
      if (look.horns === 'antlers') {
        const wave = Math.max(0, f) * 0.85;
        const wk = Math.min(1, S * 1.35);
        for (const side of [-1, 1]) {
          const pts = [0, 1, 2, 3, 4].map((i) => {
            const wv = Math.sin(i * 1.15 + wave) * 1.2 * (i / 4) * wk;
            return HP(snoutLenPx * 0.75 - i * 2.4 * wk, side * (2.2 + i * 1.8 * wk) + wv, -0.5 + wv * 0.5);
          });
          for (let i = 0; i < pts.length - 1; i++) line(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], HORN, 1);
        }
      }

      if (hornOrder[0][1] >= HD(0, 0)) drawHorn(hornOrder[0][0]);
      drawHorn(hornOrder[1][0]);
    },
  });

  // Depth-sort wings, tail, body, and head cleanly for every angle.
  const items = [buildWing(-1), buildWing(1), buildTail(), buildBody(), buildHead()];
  items.sort((p, q) => p.d - q.d);
  for (const it of items) it.draw();
  return mouthPos;
}

export const DRAGON_VIEWS = ['down', 'up', 'right', 'se', 'ne', 'ese', 'sse', 'ene', 'nne'];
export const DRAGON_MIRRORS = [
  ['right', 'left'],
  ['se', 'sw'],
  ['ne', 'nw'],
  ['ese', 'wsw'],
  ['sse', 'ssw'],
  ['ene', 'wnw'],
  ['nne', 'nnw'],
];
// All sixteen views round from facing right, a sixteenth of a turn apart clockwise on screen.
export const DRAGON_RING = [
  'right',
  'ese',
  'se',
  'sse',
  'down',
  'ssw',
  'sw',
  'wsw',
  'left',
  'wnw',
  'nw',
  'nnw',
  'up',
  'nne',
  'ne',
  'ene',
];

// Mouth positions relative to the ground point for each of the sixteen views (null: facing away).
export function dragonMouths(pal, a, stand) {
  const g = makeCanvas(1, 1).getContext('2d');
  const m = {};
  for (const view of DRAGON_VIEWS) {
    const p = drawDragon(g, pal, a, view, 0, stand, 0, 0);
    m[view] = p && p.map(Math.round);
  }
  for (const [from, to] of DRAGON_MIRRORS) m[to] = m[from] && [-m[from][0], m[from][1]];
  return m;
}

// Bounding box [x, y, w, h] of the opaque pixels of same-sized canvases.
function opaqueBox(...cs) {
  const { width: w, height: h } = cs[0];
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (const c of cs) {
    const d = pixelsOf(c);
    for (let i = 3; i < d.length; i += 4) {
      if (!d[i]) continue;
      const x = ((i - 3) / 4) % w;
      const y = Math.floor((i - 3) / 4 / w);
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x + 1), Math.max(y1, y + 1)];
    }
  }
  return [x0, y0, x1 - x0, y1 - y0];
}

// The young dragon after eating `stage` fish, drawn in DRAGON_AGES[stage] in all eight facings, with
// frames: standing, standing with raised wings, and two wing beats in the air. `ox`/`oy` give the
// ground point, `top` how far its front views reach above it, `mouth` where it holds a catch and
// `box` the bounds of the standing front view.
export function buildBabyDragon(pal, stage) {
  const a = DRAGON_AGES[stage];
  // room to spare for bred kinds' big wings, heads and long tails
  const pad = Math.ceil(10 * a.size);
  const ox = Math.ceil(38 * a.size) + 2 + pad;
  const oy = Math.ceil(42 * a.size) + 2 + pad;
  const frame = (view, f, stand) =>
    sprite(ox * 2, oy + Math.ceil(16 * a.size) + 2 + pad, (g) => drawDragon(g, pal, a, view, f, stand, ox, oy));
  const set = { ox, oy, mouth: dragonMouths(pal, a, false) };
  for (const view of DRAGON_VIEWS)
    set[view] = [frame(view, -1, true), frame(view, 0, true), frame(view, 0, false), frame(view, 4, false)];
  for (const [from, to] of DRAGON_MIRRORS) set[to] = set[from].map(mirror);
  set.box = opaqueBox(set.down[0], set.down[1]);
  set.top = oy - opaqueBox(...set.down)[1];
  return set;
}

// Sheep, 24x17 with the ground point at (12, 16). Frames: standing, mid-step, grazing.
export function buildSheep() {
  const WOOL = '#f4f1ea';
  const SHADE = '#d6cfc2';
  const FACE = '#3a3030';
  const frame = (step, graze) =>
    sprite(26, 17, (g) => {
      g.translate(1, 0);
      const legs = step
        ? [
            [5, 12],
            [8, 13],
            [12, 13],
            [15, 12],
          ]
        : [
            [5, 13],
            [7, 13],
            [13, 13],
            [15, 13],
          ];
      for (const [x, y] of legs) rect(g, x, y, 2, 3, FACE);
      ellipse(g, 10, 10, 7, 4, SHADE);
      for (const [x, y, r] of [
        [5, 8, 3],
        [9, 6, 3],
        [13, 7, 3],
        [14, 10, 3],
        [10, 9, 5],
      ])
        ellipse(g, x, y, r, r * 0.9, WOOL);
      ellipse(g, 2, 8, 1.5, 1.5, WOOL);
      const hx = graze ? 20 : 19;
      const hy = graze ? 12 : 7;
      if (!graze) rect(g, 16, 8, 2, 3, FACE);
      ellipse(g, hx, hy, 2, 2.5, FACE);
      rect(g, hx - 4, hy - 2, 2, 1, FACE);
      ellipse(g, hx - 1, hy - 3, 1.5, 1, WOOL);
      px(g, hx + 1, hy - 1, '#ffffff');
    });
  const right = [frame(false, false), frame(true, false), frame(false, true)];
  return { right, left: right.map(mirror) };
}

export function buildMenhir() {
  return sprite(14, 28, (g) => {
    poly(
      g,
      [
        [3, 26],
        [2, 8],
        [5, 2],
        [9, 2],
        [12, 8],
        [11, 26],
      ],
      PAL.rock,
    );
    rect(g, 3, 6, 2, 19, PAL.rockLight);
    rect(g, 9, 7, 2, 18, PAL.rockDark);
    ellipse(g, 7, 25, 5, 1, PAL.grassDark);
  });
}

// The flat stone in the middle of the ring; open, it shows the hollow the egg rises from.
export function buildAltar(open) {
  return sprite(26, 12, (g) => {
    ellipse(g, 13, 7, 12, 4, PAL.rockDeep);
    ellipse(g, 13, 6, 12, 4, PAL.rock);
    ellipse(g, 12, 5, 9, 2, PAL.rockLight);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      px(g, Math.round(13 + Math.cos(a) * 9), Math.round(6 + Math.sin(a) * 3), PAL.rockDark);
    }
    if (open) {
      ellipse(g, 13, 6, 5, 2, '#141822');
      ellipse(g, 13, 7, 4, 1, '#22304a');
    } else line(g, 8, 6, 18, 6, PAL.rockDark);
  });
}

// A wet rock breaking the surface, foam slapping round its foot; two frames for the swell.
export function buildReefRock(v, swell) {
  const w = [12, 16, 10][v];
  const h = [8, 10, 7][v];
  return sprite(w + 6, h + 3, (g) => {
    const cx = (w + 6) / 2;
    ellipse(g, cx, h, w / 2 + 2, 2, swell ? '#cfe8f4' : '#a9d7f7');
    ellipse(g, cx, h - h / 2 + 1, w / 2, h / 2, PAL.rockDeep);
    ellipse(g, cx - 1, h - h / 2, w / 2 - 1, h / 2 - 1, PAL.rockDark);
    ellipse(g, cx - 2, h - h / 2 - 1, w / 4, h / 5, PAL.rock);
    for (let i = 0; i < 5; i++)
      px(g, Math.round(cx - w / 2 - 1 + i * (w / 4) + (swell ? 1 : 0)), h + (i % 2), PAL.foam);
  });
}

export function buildRock(big) {
  const w = big ? 26 : 14;
  const h = big ? 18 : 10;
  return sprite(w + 2, h + 1, (g) => {
    g.translate(1, 0);
    const cx = w / 2;
    ellipse(g, cx, h / 2 + 1, w / 2 - 2, h / 2 - 2, PAL.rockDark);
    ellipse(g, cx - 1, h / 2, w / 2 - 3, h / 2 - 3, PAL.rock);
    ellipse(g, cx - 3, h / 2 - 2, w / 4, h / 5, PAL.rockLight);
    if (big) ellipse(g, cx - 1, 4, 6, 1, PAL.grass);
  });
}
