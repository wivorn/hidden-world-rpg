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
// Wing beat of the flying dragon: wingtip height, span and tail sway per frame.
export const DRAGON_FLAP = { tip: [-13, -4, 8, -4], span: [0.85, 1, 0.8, 1], sway: [0, 1, 0, -1] };

// Draws a dragon in proportions `a` (see DRAGON_AGES), laid out like the grown flying dragon scaled
// by a.size, with its ground point at (gx, gy). `view` is 'down', 'up', 'right', 'se' or 'ne'; `f` is
// the wing beat frame (0-3) or -1 for folded wings; `stand` puts the feet on the ground point.
// `pal.look` gives the kind its own horns, spines, tail tip, markings and wingtips (see DRAGON_LOOKS).
// `opts.saddle` straps a saddle on its back; with `opts.over` (a second canvas) the neck and head of the
// front-facing views go there instead, to be drawn over a rider. `opts.blink` half-shuts the eyes, and `opts.eyes` can
// make them 'happy' (shut in smiling arcs), 'shut' or 'sad' (heavy-lidded and drooping). Side on, `opts.pose` is one of
// DRAGON_POSES and `opts.wag` (1 or -1) swings the tail.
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
  const fold = f < 0;
  const tip = fold ? 0 : DRAGON_FLAP.tip[f] * a.wing;
  const span = fold ? 0 : DRAGON_FLAP.span[f] * a.wing;
  const sw = fold ? (opts.wag || 0) * 1.5 : DRAGON_FLAP.sway[f];
  const ly = 5 * a.chub + 1;
  const cx = gx;
  const cy = gy - (ly + (stand ? 2 : 5) - sink) * S;
  // Leaning back to sit, its rear drops and its front rises.
  const P = (x, y) => [cx + x * S, cy + (y - x * tilt) * S];
  const T = (t) => Math.max(1, Math.round(t * S * a.chub));
  const ell = (x, y, rx, ry, c) => ellipse(g, cx + x * S, cy + (y - x * tilt) * S, rx * S, ry * S, c);
  // `opts.step` (1 or -1) puts one foot forward and lifts it, the other back, for a walking stride. The feet stay on
  // the ground whatever the pose: sitting, the hind legs fold into haunches; crouched, they bend; lying, the forepaws
  // stretch out in front.
  const step = opts.step || 0;
  const foot = (x, y, rx, ry) => ellipse(g, cx + x * S, cy + y * S, rx * S, ry * S, B);
  const legs = (...xs) =>
    xs.forEach((x, i) => {
      const s = i % 2 ? -step : step;
      const y = ly - sink;
      if (pose === 'sit' && i % 2 === 0) foot(x * a.chub - 1, y - 0.6, 3.4 * a.chub, 2.6);
      else if (pose === 'crouch') foot(x * a.chub, y + 0.4, 2.4 * a.chub, 1.6);
      else if (pose === 'lie') foot(x * a.chub + (i % 2 ? 4 : 0), y + 0.8, 2.6 * a.chub, 1.2);
      else foot(x * a.chub + s * 3, y - (s > 0 ? 0.5 : 0), 2 * a.chub, 2);
    });

  // Head parts are laid out around the head's centre and scaled by a.head on top of a.size.
  let hx = 0;
  let hy = 0;
  const head = ([x, y], dx, dy) => {
    hx = x + dx * HS;
    hy = y + dy * HS;
  };
  const H = (x, y) => [hx + x * HS, hy + y * HS];
  const round = 1 + (a.head - 1) * 0.25;
  const young = a.head - 1;
  const lift = young * 1.5;
  const hell = (x, y, rx, ry, c) => ellipse(g, hx + x * HS, hy + y * HS, rx * HS, ry * HS * round, c);
  const hpoly = (pts, c) =>
    poly(
      g,
      pts.map(([x, y]) => H(x, y)),
      c,
    );
  // Pixel-exact so the eyes stay crisp at every size; big eyes get a pupil and a glint. Shut, they're a dim line
  // along the bottom of the eye, or a smiling arc; sad, the top is lidded over and the back corner droops.
  const eye = (x, y, narrow) => {
    const [ex, ey] = H(x, y).map(Math.round);
    const w = narrow ? Math.max(1, a.ew - 1) : a.ew;
    const low = ey + a.eye - 1;
    if (opts.eyes === 'shut') return rect(g, ex, low, w, 1, shade(E, -0.35));
    if (opts.eyes === 'happy') {
      for (let i = 0; i < w; i++) px(g, ex + i, w > 2 && (i === 0 || i === w - 1) ? low : low - 1, E);
      return;
    }
    rect(g, ex, ey, w, a.eye, E);
    if (opts.eyes === 'sad' && a.eye > 1) {
      rect(g, ex, ey, w, 1, D);
      px(g, ex, ey + 1, D);
      if (a.eye > 2) px(g, ex + (w >> 1), low, PUPIL);
      px(g, ex, low + 1, '#9fd8ff');
      return;
    }
    if (a.eye > 2) {
      rect(g, ex + (w >> 1), ey + 1, 1, Math.max(1, a.eye - 2), PUPIL);
      px(g, ex, ey, GLINT);
    } else if (view === 'right') {
      px(g, ex, ey, PUPIL);
    }
  };
  const nostril = (x, y) => px(g, ...H(x, y), PUPIL);
  // An ear or horn rooted between head points b1 and b2, reaching for `tip`, in the kind's style. The furies'
  // ear-flaps and frills lie over the head, so they wait for `ears()` once it's drawn.
  const later = [];
  const ear = (pts) => (look.horns === 'fury' || look.horns === 'frill' ? later.push(pts) : drawEar(pts));
  const ears = () => later.splice(0).forEach(drawEar);
  // A leaf from base point p to a point at t, `hw` wide either side at the base and a bit more at its middle.
  const leaf = (p, t, hw, c) => {
    const n = Math.hypot(t[0] - p[0], t[1] - p[1]) || 1;
    const [wx, wy] = [(-(t[1] - p[1]) / n) * hw, ((t[0] - p[0]) / n) * hw];
    const q = [p[0] + (t[0] - p[0]) * 0.4, p[1] + (t[1] - p[1]) * 0.4];
    hpoly(
      [
        [p[0] - wx, p[1] - wy],
        [q[0] - wx * 1.3, q[1] - wy * 1.3],
        t,
        [q[0] + wx * 1.3, q[1] + wy * 1.3],
        [p[0] + wx, p[1] + wy],
      ],
      c,
    );
  };
  const drawEar = ([b1, tip, b2]) => {
    const bx = (b1[0] + b2[0]) / 2;
    const by = (b1[1] + b2[1]) / 2;
    const at = (k, bend = 0) => [
      bx + (tip[0] - bx) * k - (tip[1] - by) * bend,
      by + (tip[1] - by) * k + (tip[0] - bx) * bend,
    ];
    if (look.horns === 'horns') {
      line(g, ...H(bx, by), ...H(...at(0.6, 0.14)), HORN, Math.max(1, Math.round(2 * HS)));
      line(g, ...H(...at(0.55, 0.14)), ...H(...at(1.2, 0.04)), HORN, 1);
      px(g, ...H(...at(1.2, 0.04)), shade(HORN, -0.35));
    } else if (look.horns === 'crest') {
      for (const k of [0.1, 0.5, 0.9]) {
        const p = [b1[0] + (b2[0] - b1[0]) * k, b1[1] + (b2[1] - b1[1]) * k];
        const w = [(b2[0] - b1[0]) * 0.16, (b2[1] - b1[1]) * 0.16];
        hpoly(
          [
            [p[0] - w[0], p[1] - w[1]],
            [p[0] + (tip[0] - bx) * 0.7, p[1] + (tip[1] - by) * 0.7],
            [p[0] + w[0], p[1] + w[1]],
          ],
          FIN,
        );
      }
    } else if (look.horns === 'none') {
      hpoly([b1, at(0.4), b2], B);
    } else if (look.horns === 'fury') {
      // a broad ear-flap edged in light, with a smaller one tucked in behind it
      const e1 = [b1[0] + (b1[0] - bx) * 0.8, b1[1] + (b1[1] - by) * 0.8];
      const e2 = [b2[0] + (b2[0] - bx) * 0.8, b2[1] + (b2[1] - by) * 0.8];
      const m = [(e1[0] + e2[0]) / 2, (e1[1] + e2[1]) / 2];
      const back = at(0.62, -0.45);
      leaf([(m[0] + e2[0]) / 2, (m[1] + e2[1]) / 2], back, 1.5, D);
      line(g, ...H(...m), ...H(...back), shade(B, 0.1));
      const t = at(0.88, 0.05);
      leaf([(e1[0] + m[0]) / 2, (e1[1] + m[1]) / 2], t, 2.1, B);
      line(g, ...H(...e1), ...H(...t), L);
    } else if (look.horns === 'frill') {
      // swept-back leaf frills, longest at the front, each with a vein down it
      [
        [0.1, 1.15],
        [0.5, 0.95],
        [0.9, 0.72],
      ].forEach(([k, len], i) => {
        const p = [b1[0] + (b2[0] - b1[0]) * k, b1[1] + (b2[1] - b1[1]) * k];
        const t = [p[0] + (tip[0] - bx) * len, p[1] + (tip[1] - by) * len];
        leaf(p, t, 1.4, i % 2 ? FIN : B);
        line(g, ...H(...p), ...H(...t), D);
      });
    } else if (look.horns === 'antlers') {
      // a branching antler, a tine forking off to either side partway up
      line(g, ...H(bx, by), ...H(...at(1.1, 0.06)), HORN, Math.max(1, Math.round(1.6 * HS)));
      line(g, ...H(...at(0.45, 0.04)), ...H(...at(0.78, -0.34)), HORN);
      line(g, ...H(...at(0.72, 0.06)), ...H(...at(0.98, 0.32)), HORN);
      px(g, ...H(...at(1.1, 0.06)), shade(HORN, 0.5));
    } else {
      hpoly([b1, tip, b2], B);
    }
  };
  // With antlers come long whiskers, rippling in the wind: one from head point (x, y), trailing off along (dx, dy).
  const wave = Math.max(0, f) * 1.6;
  const whisker = (x, y, dx, dy) => {
    if (look.horns !== 'antlers') return;
    const n = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / n, dy / n];
    const pts = [0, 1, 2, 3, 4, 5].map((i) => {
      const w = Math.sin(i * 1.25 + wave) * 1.2 * (i / 5);
      return H(x + ux * i * 2.2 - uy * w, y + uy * i * 2.2 + ux * w);
    });
    for (let i = 0; i < pts.length - 1; i++) line(g, ...pts[i], ...pts[i + 1], HORN);
  };
  // Spikes or plates along the back at body points `pts`, standing out towards `[ux, uy]`.
  const spines = (pts, [ux, uy]) => {
    if (!look.spines) return;
    if (look.spines === 'mane') {
      // a mane of little cloud puffs, each shadowed underneath
      pts.forEach(([x, y], i) => {
        const r = (i % 2 ? 2.3 : 2.9) * Math.max(1, a.head * 0.8);
        const [mx, my] = P(x + ux * 2, y + uy * 2);
        ellipse(g, mx, my + 0.8 * S, r * S, r * 0.8 * S, D);
        ellipse(g, mx, my, r * S, r * 0.75 * S, pal.ridge || L);
      });
      return;
    }
    if (look.spines === 'nubs') {
      for (const [x, y] of pts)
        poly(
          g,
          [
            P(x - uy * 1.2, y + ux * 1.2),
            P(x + ux * 2 + uy * 0.6, y + uy * 2 - ux * 0.6),
            P(x + uy * 1.2, y - ux * 1.2),
          ],
          pal.ridge || D,
        );
      return;
    }
    const big = look.spines === 'plates';
    const h = big ? 4.5 : 3.2;
    const w = big ? 2.2 : 1.3;
    for (const [x, y] of pts) {
      poly(g, [P(x - uy * w, y + ux * w), P(x + ux * h, y + uy * h), P(x + uy * w, y - ux * w)], FIN);
      if (big) line(g, ...P(x, y), ...P(x + ux * h * 0.7, y + uy * h * 0.7), shade(FIN, 0.3));
    }
  };
  // Stripes as [x0, y0, x1, y1] across the back, or spots at [x, y], in body points.
  const marks = (stripes, spots) => {
    if (look.marks === 'stripes')
      for (const [x0, y0, x1, y1] of stripes) line(g, ...P(x0, y0), ...P(x1, y1), D, T(1.4));
    if (look.marks === 'spots') {
      const s = Math.max(1, Math.round(1.8 * S));
      for (const [x, y] of spots) rect(g, ...P(x, y).map(Math.round), s, s, pal.spot || L);
    }
    // curls like the edge of a cloud
    if (look.marks === 'swirls') {
      const C = pal.spot || D;
      for (const [x, y] of spots) {
        const [sx, sy] = P(x, y).map(Math.round);
        if (S < 0.7) {
          px(g, sx, sy, C);
          continue;
        }
        for (const [dx, dy] of [
          [0, 2],
          [0, 1],
          [1, 0],
          [2, 0],
          [3, 1],
          [2, 2],
        ])
          px(g, sx + dx, sy + dy, C);
      }
    }
    // the light fury's clusters of little rings, a smaller one beside each
    if (look.marks === 'bubbles') {
      const C = pal.spot || D;
      for (const [x, y] of spots) {
        const [sx, sy] = P(x, y).map(Math.round);
        if (S < 0.7) {
          px(g, sx, sy, C);
          continue;
        }
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
          [2, 1],
          [1, 2],
        ])
          px(g, sx + dx, sy + dy, C);
        px(g, sx + 3, sy + 3, C);
      }
    }
  };
  const belly = (x, y, rx, ry) => {
    if (pal.belly) ell(x, y, rx, ry, pal.belly);
  };
  // A saddle on a red blanket, its girth strap from (x0, y0) to (x1, y1) and its pommel at `pom` from the seat.
  const saddle = (x, y, rx, ry, pom, strap) => {
    if (!opts.saddle) return;
    if (strap) line(g, ...P(strap[0], strap[1]), ...P(strap[2], strap[3]), SADDLE.strap, T(1.3));
    ell(x, y + 0.8, rx + 1.8, ry + 1.4, SADDLE.blanketDark);
    ell(x, y + 0.4, rx + 1.3, ry + 1, SADDLE.blanket);
    ell(x, y, rx, ry, SADDLE.seat);
    ell(x - rx * 0.2, y - ry * 0.25, rx * 0.55, ry * 0.45, SADDLE.seatLight);
    ell(x + pom[0], y + pom[1], 1.4, 1.4, SADDLE.strap);
    px(g, ...P(x + pom[0], y + pom[1] - 0.6), SADDLE.metal);
  };
  // Everything after this goes on the over layer, in front of a rider.
  const front = () => {
    if (opts.over) g = opts.over;
  };

  const tail = (x, y, segs) => {
    const pts = [P(x, y)];
    for (const [dx, dy] of segs) {
      const [x0, y0] = pts[pts.length - 1];
      pts.push([x0 + dx * S * a.tail, y0 + dy * S * a.tail]);
    }
    for (let i = 0; i < pts.length - 1; i++) line(g, ...pts[i], ...pts[i + 1], B, T(4 - i));
    if (look.spines === 'spikes') {
      for (let i = 1; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const n = Math.hypot(x1 - x0, y1 - y0) || 1;
        const s = x1 - x0 > 0 ? -1 : 1;
        const [nx, ny] = [(-(y1 - y0) / n) * s, ((x1 - x0) / n) * s];
        poly(
          g,
          [
            [x0, y0],
            [(x0 + x1) / 2 + nx * 2.5 * S, (y0 + y1) / 2 + ny * 2.5 * S],
            [(x0 + x1) / 2, (y0 + y1) / 2],
          ],
          FIN,
        );
      }
    }
    return pts[pts.length - 1];
  };
  // The tail's tip: a pair of fins, or the kind's club, spade, fan or plume.
  const fins = ([x, y], A, Bf) => {
    if (look.tail === 'plume') {
      // a tuft of cloud streaming off the tip, thinning as it trails away, with wisps of colour in it
      const k = S * a.chub;
      const bx = (A[1][0] + Bf[1][0]) / 2;
      const by = (A[1][1] + Bf[1][1]) / 2;
      const n = Math.hypot(bx, by) || 1;
      const [ux, uy] = [bx / n, by / n];
      const puffs = [
        [0, 3.2, 0],
        [2.4, 2.8, 1],
        [4.6, 2.3, -1],
        [6.6, 1.7, 0.8],
        [8.2, 1.1, -0.4],
      ].map(([d, r, s]) => [x + (ux * d - uy * s) * k, y + (uy * d + ux * s) * k, r * k]);
      for (const [px0, py0, r] of puffs) ellipse(g, px0, py0 + 0.8 * k, r, r * 0.8, D);
      for (const [px0, py0, r] of puffs) ellipse(g, px0, py0, r, r * 0.75, pal.ridge || L);
      if (pal.iris && S > 0.7) {
        pal.iris.forEach((c, i) => {
          const d = 1.5 + i * 1.4;
          const s = i % 2 ? 1.4 : -1.4;
          px(g, Math.round(x + (ux * d - uy * s) * k), Math.round(y + (uy * d + ux * s) * k), c);
        });
      }
      return;
    }
    const k = (look.tail === 'spade' ? 1.3 : look.tail === 'club' ? 0.55 : 1) * S * a.chub;
    const pts = (shape) => shape.map(([dx, dy]) => [x + dx * k, y + dy * k]);
    const pa = pts(A);
    const pb = pts(Bf);
    poly(g, pa, FIN);
    poly(g, pb, FIN);
    if (look.tail === 'spade') poly(g, [pa[1], pa[0], pb[1]], FIN);
    if (look.tail === 'fan')
      poly(
        g,
        pts([
          A[0],
          [(A[1][0] + Bf[1][0]) * 0.75, (A[1][1] + Bf[1][1]) * 0.75],
          [(A[2][0] + Bf[2][0]) / 2, (A[2][1] + Bf[2][1]) / 2],
        ]),
        shade(FIN, 0.25),
      );
    if (look.tail === 'club') {
      ellipse(g, x, y, 3.2 * S * a.chub, 2.6 * S * a.chub, D);
      ellipse(g, x - 0.8 * S, y - 0.8 * S, 1.6 * S * a.chub, 1.2 * S * a.chub, B);
    }
  };
  // A kind's shimmering wingtips: the shape `pts` in bands of its `iris` colours, nested in towards the tip `at`.
  const irisBands = (pts, at) =>
    pal.iris.forEach((c, i) => {
      const k = 1 - i / pal.iris.length;
      poly(
        g,
        pts.map(([x, y]) => [at[0] + (x - at[0]) * k, at[1] + (y - at[1]) * k]),
        c,
      );
    });
  // A wing rooted at body point (x, y) spreading along the screen direction `[ax, ay]`, with its
  // membrane running along `[vx, vy]`; folded, it lies along the flank with its tip towards `[bx, by]`.
  const wing = (x, y, [ax, ay], [vx, vy], [bx, by], lift = 1) => {
    const [rx, ry] = P(x, y);
    if (fold) {
      const F = (u, back) => [rx + (ax * u + bx * back * a.wing) * S, ry + (ay * u + by * back * a.wing) * S];
      poly(g, [F(3, -4), F(8, -1), F(9, 10), F(5, 7), F(3, 4)], M);
      line(g, ...F(8, -1), ...F(9, 10), L);
      return;
    }
    // u along the span, v across the membrane, z (wingtip lift) straight up the screen.
    const Q = (u, v, z) => [rx + (ax * u + vx * v) * S, ry + (ay * u + vy * v + z * lift) * S];
    const sp = span;
    const wrist = Q(15 * sp, -6.6, tip * 0.42);
    poly(
      g,
      [
        Q(4, -5, 0),
        Q(33 * sp, -9, tip),
        Q(26 * sp, 2, tip * 0.6),
        Q(17 * sp, 0, tip * 0.35),
        Q(10 * sp, 5, tip * 0.15),
        Q(4, 4, 0),
      ],
      M,
    );
    // the membrane in the shadow of the body, and the kind's coloured tips
    poly(g, [Q(4, -4, 0), wrist, Q(17 * sp, 0, tip * 0.35), Q(10 * sp, 5, tip * 0.15), Q(4, 4, 0)], shade(M, -0.16));
    if (look.tips && pal.iris)
      irisBands(
        [
          Q(33 * sp, -9, tip),
          Q(29.5 * sp, -3.5, tip * 0.8),
          Q(26 * sp, 2, tip * 0.6),
          Q(21 * sp, 1, tip * 0.5),
          Q(22 * sp, -7.8, tip * 0.65),
        ],
        Q(33 * sp, -9, tip),
      );
    else if (look.tips)
      poly(
        g,
        [Q(33 * sp, -9, tip), Q(29.5 * sp, -3.5, tip * 0.8), Q(26 * sp, 2, tip * 0.6), Q(27 * sp, -7.4, tip * 0.85)],
        FIN,
      );
    line(g, ...Q(4, -5, 0), ...Q(33 * sp, -9, tip), L, T(2));
    // finger bones fanning from the wrist to the scallops of the trailing edge
    line(g, ...wrist, ...Q(26 * sp, 2, tip * 0.6), D);
    line(g, ...wrist, ...Q(17 * sp, 0, tip * 0.35), D);
    line(g, ...Q(9 * sp, -5.4, tip * 0.25), ...Q(10 * sp, 5, tip * 0.15), D);
    if (S > 0.7) px(g, ...wrist.map((v, i) => v - (i ? 1 : 0)), GLINT);
  };
  // Side view: the far wing rises above the back, the near one hangs over the flank.
  const sideWing = (near) => {
    const y0 = near ? 3 : -3;
    const W = (x, y) => P(2 + (x - 2) * a.wing, y0 + (y - y0) * a.wing);
    let pts;
    if (fold) {
      pts = near ? [W(-4, 1), W(8, 0), W(-14, -3), W(-11, 2)] : [W(-4, -3), W(8, -3), W(-14, -9), W(-10, -4)];
    } else {
      const k = near ? [0.35, 0.75, 1, 0.75][f] : -[1, 0.75, 0.45, 0.75][f];
      pts = [W(-4, y0), W(8, y0), W(-6, y0 + (near ? 20 : 22) * k), W(-14, y0 + (near ? 11 : 13) * k)];
    }
    const mid = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
    poly(g, pts, near ? M : D);
    if (!fold) {
      poly(g, [pts[0], pts[1], mid(pts[1], pts[2], 0.45), mid(pts[0], pts[3], 0.6)], shade(near ? M : D, -0.14));
      if (look.tips && pal.iris) irisBands([pts[2], mid(pts[1], pts[2], 0.6), mid(pts[3], pts[2], 0.45)], pts[2]);
      else if (look.tips) poly(g, [pts[2], mid(pts[1], pts[2], 0.78), mid(pts[3], pts[2], 0.7)], FIN);
      line(g, ...mid(pts[1], pts[2], 0.45), ...pts[3], D);
      line(g, ...mid(pts[1], pts[2], 0.45), ...mid(pts[3], pts[2], 0.5), D);
    }
    line(g, ...pts[1], ...pts[2], L, T(2));
  };

  if (view === 'right') {
    sideWing(false);
    // sitting, the tail runs back along the ground with its tip curled up; lying, it lies out flat
    const segs =
      pose === 'sit'
        ? [
            [-8, 2.5 + sw * 0.5],
            [-8, 0],
            [-4, -3 + sw],
          ]
        : pose === 'lie'
          ? [
              [-10, 1.5],
              [-8, 0.5 - sw * 0.5],
              [-5, -1 - sw],
            ]
          : [
              [-10, sw],
              [-8, -3 - 2 * sw],
              [-4, -5 + sw],
            ];
    fins(
      tail(-10, 1, segs),
      [
        [0, 1],
        [-3, -5],
        [3, -1],
      ],
      [
        [0, 1],
        [-3, 5],
        [3, 3],
      ],
    );
    legs(-5, 5);
    const c = a.chub;
    if (tilt) {
      ell(-3.5, 0.3, 8, 5.8 * c, B);
      ell(3.5, -0.3, 8, 5.8 * c, B);
    } else {
      ell(0, 0, 11, 6 * c, B);
    }
    belly(1, 3 * c, 8, 2.2 * c);
    ell(0, -3 * c, 8, 2, M);
    marks(
      [
        [-6, -5 * c, -5, -1],
        [-1, -5.8 * c, 0, -1.5],
        [4, -5.2 * c, 5, -1],
      ],
      [
        [-7, -3],
        [-3, -4.5],
        [2, -3.5],
        [6, -2.5],
        [-1, -1.5],
      ],
    );
    spines(
      [
        [-8, -4.4 * c],
        [-4, -5.6 * c],
        [0, -6 * c],
        [4, -5.6 * c],
      ],
      [0, -1],
    );
    saddle(0, -5 * c, 4.5, 2, [3.6, -1.6], [0, -3, 0, 5.4 * c]);
    // standing with its wings folded it holds its head up; in the air it stretches out; lying, it rests its chin low
    const up = stand && fold && pose !== 'lie';
    const neck =
      pose === 'lie'
        ? P(10 + 6 * a.neck, 1 - 2 * a.neck)
        : up
          ? P(9 + 5 * a.neck, -6 - 7 * a.neck)
          : P(9 + 7 * a.neck, -2 - 5 * a.neck);
    line(g, ...P(8, -2), ...neck, B, T(5));
    if (look.spines)
      spines([up ? [9 + 2.5 * a.neck, -5 - 4 * a.neck] : [9 + 3.5 * a.neck, -3 - 3 * a.neck]], [-0.5, -1]);
    head(neck, 4, (up ? -2 : pose === 'lie' ? 1 : -1) - lift);
    ear([
      [-4, -3],
      [-11 + 2 * young, -8 - 1.5 * young],
      [-1, -1],
    ]);
    hell(0, 0, 6, 4, B);
    hpoly(
      [
        [2, -2],
        [2 + 8 * sn, 0],
        [1 + 8 * sn, 3],
        [2, 4],
      ],
      B,
    );
    hell(-1, -2, 3, 1, M);
    ears();
    eye(2 - (1 - sn) * 2, -1 - (a.eye - 2));
    nostril(2 + 6 * sn, 1);
    whisker(1 + 6 * sn, 2.5, -1, 0.9);
    whisker(1 + 7 * sn, 2, -1, 0.3);
    sideWing(true);
    return H(2 + 8 * sn, 2);
  }
  if (view === 'down') {
    fins(
      tail(0, -6, [
        [sw, -8],
        [-2 * sw, -6],
        [sw, -4],
      ]),
      [
        [0, 2],
        [-5, -2],
        [-1, 5],
      ],
      [
        [0, 2],
        [5, -2],
        [1, 5],
      ],
    );
    if (!fold) for (const s of [-1, 1]) wing(0, -2, [s, 0], [0, 1], [0, -1]);
    legs(-5, 5);
    const c = a.chub;
    ell(0, 0, 7 * c, 10, B);
    if (fold) belly(0, 4, 4.5 * c, 5);
    ell(0, -3, 4, 6, M);
    marks(
      [
        [-3 * c, -6, 3 * c, -6],
        [-4.5 * c, -2, 4.5 * c, -2],
        [-4 * c, 2, 4 * c, 2],
      ],
      [
        [-3, -6],
        [2, -4],
        [-2, -1],
        [3, 1],
      ],
    );
    spines(
      [
        [0, -8],
        [0, -4.5],
        [0, -1],
      ],
      [0, -1],
    );
    saddle(0, -2, 4, 4.5, [0, 4], [-7 * c, -2, 7 * c, -2]);
    // Folded, the wings hang at its sides like little arms.
    for (const s of fold ? [-1, 1] : []) {
      const x0 = 6 * a.chub * s;
      const k = a.wing;
      const pts = [P(x0 - s, -6), P(x0 + 6 * k * s, 2 * k), P(x0 + 3 * k * s, 6 * k), P(x0 - s, 3)];
      poly(g, pts, M);
      line(g, ...pts[0], ...pts[1], L);
    }
    front();
    const nk = 6 + 4 * a.neck;
    if (stand) {
      head(P(0, -2), 0, -5 * round);
    } else {
      ell(0, nk, 4 * a.chub, 4, B);
      head(P(0, nk), 0, 5);
    }
    for (const s of [-1, 1])
      ear([
        [4 * s, -2],
        [(9 + young) * s, -7 + young],
        [2 * s, -4],
      ]);
    hell(0, 0, 6, 5, B);
    hell(0, -2, 4, 2, M);
    ears();
    const ey = -(a.eye - 2) / HS;
    eye(-4 - (a.ew - 2) / HS, ey);
    eye(2, ey);
    nostril(-2, 3 + sn);
    nostril(1, 3 + sn);
    for (const s of [-1, 1]) whisker(3 * s, 3 + sn, s, 0.9);
    return H(0, 4);
  }
  if (view === 'up') {
    const nk = 6 + 4 * a.neck;
    if (stand) legs(-5, 5);
    ell(0, -nk, 4 * a.chub, 4, B);
    head(P(0, -nk), 0, -6);
    for (const s of [-1, 1])
      ear([
        [4 * s, 0],
        [9 * s, 6],
        [2 * s, 3],
      ]);
    hell(0, 0, 6, 5, B);
    hell(0, -1, 4, 2, M);
    ears();
    for (const s of [-1, 1]) whisker(4 * s, -2, s * 0.6, 1);
    if (!fold) for (const s of [-1, 1]) wing(0, -2, [s, 0], [0, 1], [0, 1]);
    const c = a.chub;
    ell(0, 0, 7 * c, 10, B);
    ell(0, 2, 4, 6, M);
    marks(
      [
        [-4 * c, -3, 4 * c, -3],
        [-4.5 * c, 1, 4.5 * c, 1],
        [-3 * c, 5, 3 * c, 5],
      ],
      [
        [-3, -4],
        [2, -2],
        [-2, 2],
        [3, 5],
      ],
    );
    spines(
      [
        [0, 0],
        [0, 3.5],
        [0, 7],
      ],
      [0, 1],
    );
    saddle(0, -2, 4, 4.5, [0, -4], [-7 * c, -2, 7 * c, -2]);
    if (fold) for (const s of [-1, 1]) wing(0, -4, [s, 0], [0, 1], [0.4 * s, 1]);
    fins(
      tail(0, 8, [
        [sw, 8],
        [-2 * sw, 6],
        [sw, 4],
      ]),
      [
        [0, -1],
        [-5, 3],
        [-1, -4],
      ],
      [
        [0, -1],
        [5, 3],
        [1, -4],
      ],
    );
    return null;
  }
  if (view === 'se') {
    fins(
      tail(-6, -4, [
        [-6, -5 + sw],
        [-5, -5 - sw],
        [-4, -4],
      ]),
      [
        [0, 0],
        [-5, -2],
        [-1, 3],
      ],
      [
        [0, 0],
        [-1, -5],
        [3, -1],
      ],
    );
    wing(2, -4, [0.75, -0.45], [-0.6, -0.5], [-0.8, -0.6]);
    legs(-4, 5);
    const c = a.chub;
    ell(0, 0, 9, 7 * c, B);
    belly(2, 3 * c, 6, 3 * c);
    ell(-2, -2, 5, 3, M);
    marks(
      [
        [-6, -4 * c, -4, -0.5],
        [-2, -5.6 * c, 0, -1.5],
        [2.5, -5.4 * c, 4.5, -1],
      ],
      [
        [-6, -3],
        [-2, -5],
        [2, -3],
        [-1, -1],
        [4, -1],
      ],
    );
    spines(
      [
        [-6.5, -4.4 * c],
        [-3, -6 * c],
        [1, -6.4 * c],
        [4.5, -5.4 * c],
      ],
      [0, -1],
    );
    saddle(-1, -4.5 * c, 5, 2.8, [3.6, 0.6], [-1, -2, -1, 6 * c]);
    wing(-2, 2, [-0.75, 0.45], [0.2, 0.9], [-0.8, -0.6], 0.5);
    front();
    const neck = P(6 + 5 * a.neck, 1 + 4 * a.neck);
    line(g, ...P(6, 1), ...neck, B, T(5));
    head(neck, 3, 2 - lift);
    ear([
      [-3, -2],
      [-10, -7],
      [-2, -4],
    ]);
    ear([
      [1, -4],
      [-2, -10],
      [3, -3],
    ]);
    hell(0, 0, 6, 5, B);
    hpoly(
      [
        [1, -1],
        [1 + 7 * sn, 2],
        [6 * sn, 5],
        [-1, 4],
      ],
      B,
    );
    hell(-1, -2, 3, 2, M);
    ears();
    eye(-3, -(a.eye - 2));
    eye(2, -2 - (a.eye - 2), 1);
    nostril(1 + 6 * sn, 2);
    whisker(1 + 5 * sn, 4, -1, 0.8);
    whisker(4 * sn, 4.5, -0.3, 1);
    return H(1 + 5 * sn, 4);
  }
  // The views in between, each halfway between the two either side of it: turned a little toward the viewer from
  // side on (ese) or from head on (sse), and a little away from side on (ene) or from tail on (nne).
  if (view === 'ese') {
    const c = a.chub;
    fins(
      tail(-8, -1.5, [
        [-8, -2.5 + sw],
        [-6.5, -4 - 1.5 * sw],
        [-4, -4.5 + 0.5 * sw],
      ]),
      [
        [0, 0.5],
        [-4, -4],
        [1, 1],
      ],
      [
        [0, 0.5],
        [-3, 3],
        [3, 1.5],
      ],
    );
    wing(2, -3.5, [0.3, -0.62], [-0.8, -0.25], [-0.9, -0.3]);
    legs(-4.5, 5);
    ell(0, 0, 10, 6.5 * c, B);
    belly(1.5, 3 * c, 7, 2.6 * c);
    ell(-1, -2.5 * c, 6.5, 2.5, M);
    marks(
      [
        [-6, -4.5 * c, -4.5, -0.75],
        [-1.5, -5.7 * c, 0, -1.5],
        [3.25, -5.3 * c, 4.75, -1],
      ],
      [
        [-6.5, -3],
        [-2.5, -4.75],
        [2, -3.25],
        [5, -1.75],
        [-1, -1.25],
      ],
    );
    spines(
      [
        [-7.25, -4.4 * c],
        [-3.5, -5.8 * c],
        [0.5, -6.2 * c],
        [4.25, -5.5 * c],
      ],
      [0, -1],
    );
    saddle(-0.5, -4.75 * c, 4.75, 2.4, [3.6, -0.5], [-0.5, -2.5, -0.5, 5.7 * c]);
    wing(0, 2.5, [-0.4, 0.58], [0.45, 0.85], [-0.9, -0.3], 0.4);
    front();
    const up = stand && fold;
    const neck = up ? P(7.5 + 5 * a.neck, -2.5 - 1.5 * a.neck) : P(7.5 + 6 * a.neck, -0.5 - 0.5 * a.neck);
    line(g, ...P(7, -0.5), ...neck, B, T(5));
    head(neck, 3.5, (up ? 0 : 0.5) - lift);
    ear([
      [-3.5, -2.5],
      [-10.5 + young, -7.5 - 0.75 * young],
      [-1.5, -2.5],
    ]);
    ear([
      [0.5, -3.5],
      [-3.5, -9],
      [2.5, -3],
    ]);
    hell(0, 0, 6, 4.5, B);
    hpoly(
      [
        [1.5, -1.5],
        [1.5 + 7.5 * sn, 1],
        [0.5 + 7 * sn, 4],
        [0.5, 4],
      ],
      B,
    );
    hell(-1, -2, 3, 1.5, M);
    ears();
    eye(-0.5 - (1 - sn), -0.5 - (a.eye - 2));
    nostril(1.5 + 6 * sn, 1.5);
    whisker(1 + 5.5 * sn, 3.25, -1, 0.85);
    whisker(0.5 + 5.5 * sn, 3.25, -0.65, 0.65);
    return H(1.5 + 6.5 * sn, 3);
  }
  if (view === 'sse') {
    const c = a.chub;
    fins(
      tail(-3, -5, [
        [-3 + 0.5 * sw, -6.5 + 0.5 * sw],
        [-2.5 - sw, -5.5 - 0.5 * sw],
        [-2 + 0.5 * sw, -4],
      ]),
      [
        [0, 1],
        [-5, -2],
        [-1, 4],
      ],
      [
        [0, 1],
        [2, -3.5],
        [2, 2],
      ],
    );
    wing(1, -3, [0.9, -0.22], [-0.35, -0.85], [-0.4, -0.8]);
    legs(-4.5, 5);
    ell(0, 0, 4.5 + 3.5 * c, 5 + 3.5 * c, B);
    belly(1, 2 + 1.5 * c, 3 + 2.25 * c, 2.5 + 1.5 * c);
    ell(-1, -2.5, 4.5, 4.5, M);
    marks(
      [
        [-3 - 1.5 * c, -3 - 2 * c, -2 + 1.5 * c, -3.25],
        [-1 - 2.25 * c, -1 - 2.8 * c, 2.25 * c, -1.75],
        [1.25 - 2 * c, 1 - 2.7 * c, 2.25 + 2 * c, 0.5],
      ],
      [
        [-4.5, -4.5],
        [0, -4.5],
        [0, -2],
        [1, 0],
        [4, -1],
      ],
    );
    spines(
      [
        [-3.25, -6.2],
        [-1.5, -5.25],
        [0.5, -3.7],
      ],
      [0, -1],
    );
    saddle(-0.5, -3.25, 4.5, 3.6, [1.8, 2.3], [-4, -2, 3, 2]);
    wing(-1, 0, [-0.9, 0.22], [0.1, 0.95], [-0.4, -0.8], 0.75);
    front();
    const up = stand && fold;
    const neck = up ? P(3 + 2.5 * a.neck, -0.5 + 2 * a.neck) : P(3 + 2.5 * a.neck, 3.5 + 4 * a.neck);
    line(g, ...P(3, 0.5), ...neck, B, T(5));
    head(neck, 1.5, (up ? -1.5 : 3.5) - lift);
    ear([
      [-3.5, -2],
      [-9.5 - 0.5 * young, -7 + 0.5 * young],
      [-2, -4],
    ]);
    ear([
      [3.5, -2.5],
      [3.5 + 0.5 * young, -8.5 + 0.5 * young],
      [1.5, -4],
    ]);
    hell(0, 0, 6, 5, B);
    hpoly(
      [
        [0.5, 0],
        [0.5 + 3.5 * sn, 2.5],
        [3 * sn, 4.5],
        [-0.5, 4],
      ],
      B,
    );
    hell(-0.5, -2, 3.5, 2, M);
    ears();
    const ey = -(a.eye - 2) * (0.5 + 0.5 / HS);
    eye(-3.5 - (a.ew - 2) / (2 * HS), ey);
    eye(2, ey - 1);
    nostril(-1 + 1.5 * sn, 2 + sn);
    nostril(0.5 + 3 * sn, 2.5);
    whisker(-1 + 2 * sn, 3.5 + 0.5 * sn, -1, 0.85);
    whisker(2 + 2 * sn, 3.5, 0.35, 1);
    return H(0.5 + 2.5 * sn, 4);
  }
  if (view === 'ene') {
    const c = a.chub;
    fins(
      tail(-7.5, 2, [
        [-8.5, 2 + sw],
        [-7, 0.5 - 1.5 * sw],
        [-4, -0.5 + 0.5 * sw],
      ]),
      [
        [0, 0.5],
        [-4, -2],
        [0.5, -2],
      ],
      [
        [0, 0.5],
        [-1, 5],
        [3, 2.5],
      ],
    );
    wing(0, -3, [-0.35, -0.62], [-0.85, 0.25], [-0.9, 0.3]);
    legs(-4.5, 4.5);
    ell(0, 0, 10, 6.5 * c, B);
    belly(1, 3.2 * c, 6, 1.6 * c);
    ell(-0.5, -2 * c, 6.5, 3, M);
    marks(
      [
        [-6, -4 * c, -4.5, 0],
        [-1.5, -5.4 * c, 0, -0.75],
        [3.25, -5.1 * c, 4.75, -0.5],
      ],
      [
        [-6, -2.5],
        [-2, -4.25],
        [2.5, -3.25],
        [3, -0.75],
        [-2.5, 0.25],
      ],
    );
    spines(
      [
        [-6.75, -4.7 * c],
        [-3, -5.9 * c],
        [1, -6.1 * c],
        [4.75, -5.1 * c],
      ],
      [0, -1],
    );
    saddle(-0.5, -4.75 * c, 4.75, 2.4, [3.6, -1.7], [-0.5, -2.5, -0.5, 5.7 * c]);
    const up = stand && fold;
    const neck = up ? P(7.5 + 5 * a.neck, -4.5 - 6.5 * a.neck) : P(7.5 + 6 * a.neck, -2.5 - 5.5 * a.neck);
    line(g, ...P(7, -2.5), ...neck, B, T(5));
    if (look.spines)
      spines([up ? [8 + 2.5 * a.neck, -4.5 - 4 * a.neck] : [8 + 3 * a.neck, -3.5 - 3 * a.neck]], [-0.5, -1]);
    head(neck, 3.5, (up ? -2.5 : -2) - lift);
    ear([
      [-3.5, -1],
      [-10 + young, -1 - 0.75 * young],
      [-1, 1],
    ]);
    hell(0, 0, 6, 4.5, B);
    hpoly(
      [
        [1.5, -2],
        [2 + 7 * sn, -1 - 2.5 * sn],
        [2.5 + 7 * sn, 1.5 - 2.5 * sn],
        [3, 2.5],
      ],
      B,
    );
    hell(-1.5, -2, 3, 1.25, M);
    ears();
    eye(2.5 - (1 - sn), -1 - (a.eye - 2));
    nostril(1.5 + 6 * sn, 0.5 - 1.5 * sn);
    whisker(2 + 6 * sn, 1 - 1.5 * sn, -0.9, 0.9);
    wing(2, 2, [0.4, 0.58], [-0.78, 0.63], [-0.9, 0.3], 0.4);
    return H(2.5 + 7 * sn, 1 - 2 * sn);
  }
  if (view === 'nne') {
    const c = a.chub;
    wing(-1, -2.5, [-0.9, -0.22], [-0.37, 0.93], [-0.6, 0.8]);
    const neck = P(3 + 2.5 * a.neck, -4.5 - 5 * a.neck);
    line(g, ...P(3, -3.5), ...neck, B, T(5));
    head(neck, 1.5, -4.5 - lift);
    hpoly(
      [
        [1, -2],
        [1.5 + 3 * sn, -2 - 3 * sn],
        [3 + 3 * sn, -3 * sn],
        [3, 0],
      ],
      B,
    );
    hell(0, 0, 6, 5, B);
    ear([
      [-3.5, 0.5],
      [-9, 6],
      [-1.5, 3],
    ]);
    ear([
      [2.5, 0.5],
      [4, 6.5],
      [2.5, 2.5],
    ]);
    hell(-1, -1.5, 3.5, 1.75, M);
    ears();
    whisker(-4, -2, -0.6, 1);
    whisker(4 + 2.5 * sn, -1 - 2 * sn, 0.2, 1);
    legs(-4.5, 4.5);
    ell(0, 0, 4.5 + 3.5 * c, 5 + 3.5 * c, B);
    ell(-0.5, 0.5, 4.5, 5, M);
    marks(
      [
        [-3 - 1.5 * c, 2.5 - 1.5 * c, -2 + 1.5 * c, 3],
        [-1 - 2.25 * c, 0.5 - 2.5 * c, 2.25 * c, 0.5],
        [1.25 - 2 * c, -1.5 - 2.5 * c, 2.25 + 2 * c, -1.5],
      ],
      [
        [-4, -3],
        [0.5, -3],
        [0.5, -0.5],
        [1.5, 3],
        [-4, 2],
      ],
    );
    spines(
      [
        [-2.75, 1],
        [-1, -1.35],
        [1, -3.1],
      ],
      [-0.6, -0.4],
    );
    saddle(-0.5, -3.25, 4.5, 3.6, [1.8, -2.9], [-4, -2, 3, 2]);
    wing(1, -0.5, [0.9, 0.22], [-0.1, 0.95], [-0.2, 0.8], 0.75);
    fins(
      tail(-2.5, 5.5, [
        [-3.5 + 0.5 * sw, 6 + 0.5 * sw],
        [-3 - sw, 5 - 0.5 * sw],
        [-2 + 0.5 * sw, 4],
      ]),
      [
        [0, -0.5],
        [-5, 2],
        [-1.5, -3.5],
      ],
      [
        [0, -0.5],
        [3, 4],
        [-1, -1],
      ],
    );
    return null;
  }
  wing(-2, -3, [-0.75, -0.45], [-0.6, 0.5], [-0.8, 0.6]);
  const neck = P(6 + 5 * a.neck, -3 - 6 * a.neck);
  line(g, ...P(6, -3), ...neck, B, T(5));
  head(neck, 3, -3 - lift);
  hpoly(
    [
      [1, -2],
      [2 + 6 * sn, -2 - 5 * sn],
      [4 + 6 * sn, -5 * sn],
      [4, 1],
    ],
    B,
  );
  hell(0, 0, 6, 5, B);
  ear([
    [-3, 1],
    [-9, 6],
    [-1, 3],
  ]);
  ear([
    [1, 1],
    [-1, 7],
    [3, 2],
  ]);
  hell(-2, -2, 3, 1.5, M);
  ears();
  eye(4, -1, 1);
  whisker(4 + 5 * sn, -4 * sn, -0.7, 1);
  legs(-4, 4);
  const c = a.chub;
  ell(0, 0, 9, 7 * c, B);
  ell(-1, -1, 5, 4, M);
  marks(
    [
      [-6, -3 * c, -4, 1],
      [-2, -5 * c, 0, 0],
      [2.5, -5 * c, 4.5, 0],
    ],
    [
      [-5, -2],
      [-1, -4],
      [3, -3],
      [0, 1],
      [-4, 2],
    ],
  );
  spines(
    [
      [-5.5, -5 * c],
      [-2, -6.2 * c],
      [2, -6.2 * c],
      [5.5, -4.6 * c],
    ],
    [0, -1],
  );
  saddle(-1, -4.5 * c, 5, 2.8, [3.6, -1.8], [-1, -2, -1, 6 * c]);
  wing(2, 1, [0.75, 0.45], [-0.2, 0.9], [-0.8, 0.6], 0.5);
  fins(
    tail(-5, 3, [
      [-7, 4 + sw],
      [-6, 4 - sw],
      [-4, 4],
    ]),
    [
      [0, 0],
      [-5, 1],
      [-2, -3],
    ],
    [
      [0, 0],
      [1, 5],
      [-3, 2],
    ],
  );
  return null;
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
    set[view] = [frame(view, -1, true), frame(view, 0, true), frame(view, 0, false), frame(view, 2, false)];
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
