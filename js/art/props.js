// Props and items: shop signs, the fish shack, barrels, fences and posts, the anvil, the axe, logs, ice, pebbles,
// the wall map, wool, the bow and shield, the rod, fish, cave mouths and sandstone.

import { PAL, SHOPS, SPR, ellipse, hash, line, makeCanvas, pixmap, poly, px, rect, sprite } from '../game.js';

// A shop's board on two posts; the shop's emblem is painted on afterwards (`drawSignEmblem`).
export function buildShopSign() {
  return sprite(24, 32, (g) => {
    for (const x of [4, 18]) {
      rect(g, x, 18, 2, 14, PAL.woodDark);
      px(g, x, 18, PAL.wood);
    }
    rect(g, 0, 0, 24, 21, '#4a3018');
    rect(g, 1, 1, 22, 19, '#c49a62');
    rect(g, 1, 1, 22, 1, '#e0b880');
    rect(g, 1, 19, 22, 1, '#9a7240');
    for (const y of [7, 13]) rect(g, 2, y, 20, 1, '#b48a54');
    for (const [x, y] of [
      [2, 2],
      [21, 2],
      [2, 18],
      [21, 18],
    ])
      px(g, x, y, '#4a3018');
  });
}

export function drawSignEmblem(g, x, y, o) {
  const img = SPR.icon[SHOPS[o.shop]?.emblem];
  if (img) g.drawImage(img, Math.round(x - img.width / 2), Math.round(y - 21 - img.height / 2));
}

// The fisher's shack on the harbour beach: driftwood planks under a turf roof, the day's catch hung by the hatch
// and a net drying on the wall.
export function buildFishShack() {
  return sprite(52, 46, (g) => {
    rect(g, 6, 20, 40, 24, '#7a5530');
    for (let x = 6; x < 46; x += 5) rect(g, x, 20, 1, 24, '#5e3f22');
    rect(g, 5, 43, 42, 3, '#4a3018');
    poly(
      g,
      [
        [0, 23],
        [26, 2],
        [52, 23],
      ],
      '#4a3018',
    );
    poly(
      g,
      [
        [3, 22],
        [26, 4],
        [49, 22],
      ],
      '#5f7f36',
    );
    poly(
      g,
      [
        [3, 22],
        [26, 4],
        [26, 9],
        [9, 22],
      ],
      '#7a9a44',
    );
    for (const [x, y] of [
      [14, 16],
      [22, 10],
      [34, 14],
      [40, 19],
      [28, 18],
    ])
      px(g, x, y, '#94b45a');
    rect(g, 0, 22, 52, 2, '#4a3018');
    line(g, 21, 0, 26, 5, '#a07040');
    line(g, 31, 0, 26, 5, '#a07040');
    rect(g, 31, 29, 10, 15, '#2a1a10');
    rect(g, 30, 28, 12, 1, '#5e3f22');
    rect(g, 39, 36, 1, 2, '#c8a060');
    rect(g, 9, 28, 16, 8, '#2a1a10');
    rect(g, 8, 36, 18, 2, '#a07040');
    rect(g, 8, 26, 18, 1, '#5e3f22');
    for (const [x, c] of [
      [12, '#8fa8b8'],
      [17, '#c8a060'],
      [22, '#8fa8b8'],
    ]) {
      px(g, x, 27, '#e8e0c8');
      rect(g, x - 1, 28, 3, 5, c);
      px(g, x, 33, c);
      px(g, x - 1, 34, c);
      px(g, x + 1, 34, c);
      px(g, x, 29, '#22160f');
    }
    for (let y = 30; y < 43; y += 3) line(g, 43, y, 47, y + 2, '#d8c89a');
    for (let x = 43; x < 47; x += 2) line(g, x, 29, x, 43, '#d8c89a');
  });
}

export function buildBarrel() {
  return sprite(14, 18, (g) => {
    for (let y = 3; y < 16; y++) {
      const t = Math.abs(y - 9) / 7;
      const hw = Math.round(5.5 - t * 1.5);
      rect(g, 7 - hw, y, hw * 2, 1, PAL.wood);
      px(g, 7 - hw + 1, y, PAL.woodLight);
      px(g, 7 + hw - 1, y, PAL.woodDark);
    }
    rect(g, 2, 5, 10, 1, PAL.rockDark);
    rect(g, 2, 13, 10, 1, PAL.rockDark);
    ellipse(g, 7, 3, 4, 1, PAL.woodLight);
    rect(g, 5, 3, 4, 1, PAL.woodDark);
  });
}

export function buildFence(vertical) {
  return sprite(16, 16, (g) => {
    if (vertical) {
      rect(g, 7, 0, 2, 16, PAL.wood);
      rect(g, 6, 4, 4, 11, PAL.woodDark);
      rect(g, 6, 4, 4, 1, PAL.woodLight);
    } else {
      rect(g, 0, 5, 16, 2, PAL.wood);
      rect(g, 0, 10, 16, 2, PAL.wood);
      rect(g, 0, 6, 16, 1, PAL.woodDark);
      rect(g, 0, 11, 16, 1, PAL.woodDark);
      rect(g, 2, 2, 3, 13, PAL.woodDark);
      rect(g, 2, 2, 3, 1, PAL.woodLight);
    }
  });
}

export function buildPost() {
  return sprite(8, 16, (g) => {
    rect(g, 2, 2, 3, 13, PAL.woodDark);
    rect(g, 2, 2, 3, 1, PAL.woodLight);
  });
}

export function buildAnvil() {
  return sprite(18, 12, (g) => {
    poly(
      g,
      [
        [2, 2],
        [15, 2],
        [15, 5],
        [6, 5],
      ],
      '#56565e',
    );
    rect(g, 3, 2, 12, 1, '#8b8b94');
    rect(g, 7, 5, 6, 4, '#45454c');
    rect(g, 5, 9, 10, 2, '#56565e');
  });
}

// Held upright: the grip is at (4, 13) and the blade faces right.
export function buildAxe() {
  return sprite(10, 15, (g) => {
    rect(g, 3, 2, 2, 12, PAL.woodLight);
    rect(g, 4, 2, 1, 12, PAL.wood);
    rect(g, 5, 1, 2, 5, '#8b8b94');
    rect(g, 7, 1, 2, 6, '#c9ccd4');
    px(g, 8, 0, '#c9ccd4');
    px(g, 8, 7, '#c9ccd4');
    rect(g, 2, 2, 1, 3, '#56565e');
  });
}

export function buildLog() {
  return sprite(13, 9, (g) => {
    rect(g, 1, 2, 9, 5, PAL.wood);
    rect(g, 1, 2, 9, 1, PAL.woodLight);
    rect(g, 1, 6, 9, 1, PAL.woodDark);
    px(g, 4, 4, PAL.woodDark);
    px(g, 7, 3, PAL.woodDark);
    ellipse(g, 10, 4.5, 2, 2.5, '#d9b07a');
    px(g, 10, 4, PAL.woodDark);
  });
}

// A cube of clear ice: the lit top, two shaded sides and a glint.
export function buildIceCube() {
  return sprite(8, 8, (g) => {
    poly(
      g,
      [
        [0, 2],
        [4, 0],
        [8, 2],
        [4, 4],
      ],
      PAL.iceLight,
    );
    poly(
      g,
      [
        [0, 2],
        [4, 4],
        [4, 8],
        [0, 6],
      ],
      PAL.ice,
    );
    poly(
      g,
      [
        [4, 4],
        [8, 2],
        [8, 6],
        [4, 8],
      ],
      PAL.iceDark,
    );
    px(g, 1, 3, '#ffffff');
    px(g, 4, 1, '#ffffff');
  });
}

export function buildPebble() {
  return sprite(9, 7, (g) => {
    ellipse(g, 4, 3.5, 3.5, 2.5, PAL.rock);
    ellipse(g, 3, 2.5, 2, 1.2, PAL.rockLight);
    rect(g, 2, 5, 5, 1, PAL.rockDark);
    px(g, 2, 2, '#c8c7cb');
  });
}

// A parchment chart hung from a rod; drawn on the hall's back wall.
// The looking glass on the wall at home, in a carved wooden frame (js/ui/customise.js), hung from a gold hook. Drawn
// pixel by pixel, so the oval is the same both sides.
export function buildMirror() {
  return pixmap(
    [
      '......K......',
      '....FFFFF....',
      '..FFWWWWWFF..',
      '.FWWGGGGGWWF.',
      '.FWHHGGGGGWF.',
      'FWGHGGGGGGGWF',
      'FWGHGGGGGGGWF',
      'FWGGGGGGGgGWF',
      'FWGGGGGGggGWF',
      'FWGGGGGgggGWF',
      'FWGGGGgggGGWF',
      'FWGGGgggGGGWF',
      'FWGGGGGGGGGWF',
      '.FWGGGGGGGWF.',
      '.FWWGGGGGWWF.',
      '..FFWWWWWFF..',
      '....FFFFF....',
    ],
    { K: '#e1a03c', F: PAL.woodDark, W: '#a8743c', G: '#9fc2d4', g: '#86abc0', H: '#eef6fa' },
  );
}

export function buildWallMap() {
  return sprite(28, 22, (g) => {
    rect(g, 3, 3, 22, 16, '#e6d3a3');
    rect(g, 3, 3, 22, 1, '#f4e6c0');
    rect(g, 3, 18, 22, 1, '#c4ab78');
    ellipse(g, 10, 10, 5, 3.5, '#9cbf6a');
    ellipse(g, 19, 13, 3, 2, '#9cbf6a');
    px(g, 21, 7, '#9cbf6a');
    for (const [x, y] of [
      [6, 14],
      [13, 15],
      [16, 8],
      [22, 10],
    ])
      px(g, x, y, '#7fa6c8');
    line(g, 12, 9, 17, 12, '#8a5a3a');
    rect(g, 17, 12, 1, 1, '#c8322a');
    px(g, 16, 11, '#c8322a');
    px(g, 18, 13, '#c8322a');
    rect(g, 1, 1, 26, 2, PAL.woodDark);
    rect(g, 1, 19, 26, 2, PAL.woodDark);
    rect(g, 13, 0, 2, 1, PAL.woodDark);
  });
}

export function buildWool() {
  return sprite(13, 11, (g) => {
    for (const [x, y, r] of [
      [4, 6, 3],
      [8, 6, 3],
      [6, 4, 3],
      [6, 7, 3],
    ])
      ellipse(g, x, y, r, r - 0.5, '#e8e2d4');
    for (const [x, y] of [
      [4, 4],
      [7, 3],
      [9, 5],
      [5, 7],
    ])
      px(g, x, y, '#ffffff');
    for (const [x, y] of [
      [3, 8],
      [8, 8],
      [10, 7],
    ])
      px(g, x, y, '#bfb6a2');
  });
}

export function buildBow() {
  return sprite(10, 17, (g) => {
    line(g, 3, 1, 6, 4, PAL.wood, 2);
    line(g, 6, 4, 6, 12, PAL.wood, 2);
    line(g, 6, 12, 3, 15, PAL.wood, 2);
    rect(g, 6, 7, 2, 3, PAL.woodDark);
    line(g, 3, 1, 3, 15, '#e8e0c8');
  });
}

// A round shield, face-on: a dark rim all round, the wood quartered with red, and an iron boss in the middle. Drawn
// pixel by pixel from a true circle, so its sides are as round as its top and bottom.
export function buildShield() {
  return sprite(14, 14, (g) => {
    for (let y = 0; y < 14; y++)
      for (let x = 0; x < 14; x++) {
        const d = Math.hypot(x + 0.5 - 7, y + 0.5 - 7);
        if (d > 6.9) continue;
        const red = x >= 7 !== y >= 7;
        px(g, x, y, d > 5.7 ? PAL.woodDark : red ? '#b8342a' : PAL.wood);
      }
    rect(g, 5, 6, 4, 2, '#8b8b94');
    rect(g, 6, 5, 2, 4, '#8b8b94');
    px(g, 6, 6, '#c9ccd4');
  });
}

// The shield as the hero holds it up facing north or south: smaller than the bag's picture, and held low (`heldY` px
// down from the top of the hero), so it guards the body and leaves the face clear.
export function buildShieldFront() {
  const c = sprite(11, 11, (g) => {
    for (let y = 0; y < 11; y++)
      for (let x = 0; x < 11; x++) {
        const d = Math.hypot(x + 0.5 - 5.5, y + 0.5 - 5.5);
        if (d > 5.5) continue;
        const red = x >= 5.5 !== y >= 5.5;
        px(g, x, y, d > 4.4 ? PAL.woodDark : red ? '#b8342a' : PAL.wood);
      }
    rect(g, 4, 5, 3, 1, '#8b8b94');
    rect(g, 5, 4, 1, 3, '#8b8b94');
    px(g, 5, 5, '#c9ccd4');
  });
  c.heldY = 8;
  return c;
}

// The shield held out ahead facing east (flipped for west): edge-on it's a thin upright bar of rim, with the iron
// boss standing out from its middle in a half circle. `held` is where it's held, from the top middle of the hero.
export function buildShieldSide() {
  const c = sprite(4, 11, (g) => {
    rect(g, 0, 0, 2, 11, PAL.woodDark);
    rect(g, 1, 1, 1, 9, PAL.wood);
    rect(g, 2, 4, 1, 3, '#8b8b94');
    px(g, 3, 5, '#8b8b94');
    px(g, 2, 4, '#c9ccd4');
  });
  c.held = [5, 7];
  return c;
}

// An upright Viking spear for the gate guards: wooden shaft with a brass collar and leaf-shaped iron spearhead.
export function buildSpear() {
  return sprite(7, 21, (g) => {
    px(g, 3, 1, '#ffffff');
    px(g, 3, 2, '#e6edf6');
    px(g, 2, 3, '#c9ccd4');
    px(g, 3, 3, '#e6edf6');
    px(g, 4, 3, '#8b8b94');
    px(g, 2, 4, '#c9ccd4');
    px(g, 3, 4, '#e6edf6');
    px(g, 4, 4, '#8b8b94');
    px(g, 2, 5, '#8b8b94');
    px(g, 3, 5, '#c9ccd4');
    px(g, 4, 5, '#56565e');
    px(g, 3, 6, '#8b8b94');
    rect(g, 2, 7, 3, 1, PAL.gold);
    rect(g, 3, 8, 1, 11, PAL.wood);
    for (const y of [10, 14, 17]) px(g, 3, y, PAL.woodLight);
    px(g, 3, 19, '#8b8b94');
  });
}

export function buildRod() {
  return sprite(14, 16, (g) => {
    line(g, 2, 14, 11, 2, PAL.woodLight, 2);
    line(g, 3, 14, 11, 3, PAL.wood);
    rect(g, 3, 10, 3, 3, '#56565e');
    px(g, 4, 11, '#c9ccd4');
    line(g, 12, 2, 12, 9, '#e8e0c8');
    px(g, 12, 10, '#c9ccd4');
    rect(g, 11, 7, 3, 2, '#c8322a');
    px(g, 11, 7, '#f6e7c1');
  });
}

// A browned copy of a raw food icon, with char lines from the grill if `grill`.
export function buildCooked(src, tint, grill) {
  const c = makeCanvas(src.width, src.height);
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = tint;
  g.fillRect(0, 0, c.width, c.height);
  if (grill) {
    g.fillStyle = 'rgba(60,28,10,0.7)';
    for (let x = 5; x < c.width - 4; x += 4) g.fillRect(x, 3, 1, c.height - 6);
  } else {
    g.fillStyle = 'rgba(255,214,140,0.8)';
    g.fillRect(Math.floor(c.width / 2) - 2, Math.floor(c.height / 2) - 1, 2, 1);
  }
  return c;
}

export function buildFish() {
  return sprite(14, 9, (g) => {
    poly(
      g,
      [
        [10, 4],
        [13, 1],
        [13, 7],
      ],
      '#5f7fa6',
    );
    ellipse(g, 6, 4, 5, 3, '#7fa6c8');
    ellipse(g, 6, 5.5, 3.5, 1.2, '#cfdceb');
    rect(g, 3, 2, 6, 1, '#5f7fa6');
    px(g, 6, 1, '#5f7fa6');
    px(g, 3, 3, '#10141c');
  });
}

// The other catches, all facing left like the herring: `len` stretches the body, `spots` speckle the back.
export function buildFishKind({
  body,
  belly,
  fin,
  len = 5,
  tall = 3,
  spots,
  spotColor = fin,
  stripe,
  eye = true,
  shine,
}) {
  const w = len * 2 + 6;
  const h = tall * 2 + 3;
  const cy = tall + 1;
  return sprite(w, h, (g) => {
    poly(
      g,
      [
        [len * 2 - 1, cy],
        [w - 1, cy - tall + 0.5],
        [w - 1, cy + tall - 0.5],
      ],
      fin,
    );
    ellipse(g, len + 1, cy, len, tall, body);
    ellipse(g, len + 1, cy + tall * 0.5, len * 0.7, Math.max(1, tall * 0.4), belly);
    rect(g, 3, cy - tall + 1, len + 1, 1, fin);
    if (stripe) rect(g, 3, cy, len * 2 - 3, 1, stripe);
    for (const [x, y] of spots || []) px(g, x, y, spotColor);
    if (shine)
      for (const [x, y] of [
        [4, cy - 1],
        [len, cy - tall + 2],
        [len + 3, cy - 1],
      ])
        px(g, x, y, shine);
    if (eye) px(g, 3, cy - 1, '#10141c');
  });
}

// Puffed up round, facing left with the rest: spines all over, a little tail, and big worried eyes.
export function buildPufferfish() {
  return sprite(15, 13, (g) => {
    poly(
      g,
      [
        [10, 6],
        [14, 3],
        [14, 9],
      ],
      '#a8782a',
    );
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.2;
      px(g, Math.round(6 + Math.cos(a) * 5.6), Math.round(6 + Math.sin(a) * 5.6), '#7a5420');
    }
    ellipse(g, 6, 6, 5, 5, '#e2bc52');
    ellipse(g, 6, 8, 3.6, 2.6, '#f8ecc4');
    for (const [x, y] of [
      [5, 2],
      [8, 3],
      [9, 5],
      [7, 4],
    ])
      px(g, x, y, '#8a5c22');
    px(g, 3, 4, '#ffffff');
    rect(g, 3, 5, 2, 1, '#10141c');
    px(g, 1, 7, '#a8482a');
  });
}

// A heap of icy rock with a dark mouth at the bottom, 64x46, snow on top and icicles over the opening.
export function buildCaveMouth() {
  return sprite(64, 46, (g) => {
    ellipse(g, 32, 30, 30, 15, PAL.rockDeep);
    ellipse(g, 30, 27, 27, 14, PAL.rockDark);
    ellipse(g, 26, 22, 18, 10, PAL.rock);
    ellipse(g, 44, 28, 10, 7, PAL.rock);
    ellipse(g, 22, 17, 9, 5, PAL.rockLight);
    ellipse(g, 30, 16, 22, 8, PAL.snow);
    ellipse(g, 26, 13, 14, 5, PAL.snowLight);
    ellipse(g, 50, 22, 7, 3, PAL.snow);
    poly(
      g,
      [
        [22, 45],
        [22, 32],
        [26, 26],
        [32, 24],
        [38, 26],
        [42, 32],
        [42, 45],
      ],
      '#05070c',
    );
    poly(
      g,
      [
        [25, 45],
        [25, 33],
        [28, 28],
        [32, 27],
        [36, 28],
        [39, 33],
        [39, 45],
      ],
      '#000000',
    );
    for (const [x, len] of [
      [24, 4],
      [27, 6],
      [30, 3],
      [33, 7],
      [36, 4],
      [39, 5],
    ]) {
      poly(
        g,
        [
          [x - 1, 27],
          [x + 1, 27],
          [x, 27 + len],
        ],
        PAL.iceLight,
      );
      px(g, x - 1, 27, PAL.ice);
    }
    rect(g, 14, 43, 36, 2, PAL.snowDark);
  });
}

const SANDSTONE = ['#f2d49a', '#e0b56e', '#c99752', '#a8763c', '#82552a', '#5a3818'];

// A layered sandstone bluff with a doorway carved into it: pillars either side, old signs over the lintel.
export function buildSandCave() {
  const S = SANDSTONE;
  return sprite(128, 84, (g) => {
    for (let y = 6; y < 84; y++) {
      const t = Math.min(1, (y - 6) / 26);
      const hw = Math.round(30 + 32 * Math.sqrt(t) + Math.sin(y * 0.7) * (t < 1 ? 1 : 0.6));
      const band = y < 20 ? 0 : [1, 2, 1, 3, 2, 1, 2][Math.floor((y - 20) / 9) % 7];
      rect(g, 64 - hw, y, hw * 2, 1, S[band]);
      rect(g, 64 - hw, y, 3, 1, S[Math.max(0, band - 1)]);
      rect(g, 64 + hw - Math.round(hw * 0.28), y, Math.round(hw * 0.28), 1, S[band + 1]);
    }
    for (const [x, y0, len] of [
      [22, 30, 14],
      [100, 26, 18],
      [40, 56, 10],
      [92, 60, 12],
      [14, 64, 9],
    ])
      line(g, x, y0, x + 2, y0 + len, S[4]);
    ellipse(g, 52, 9, 16, 3, S[0]);
    ellipse(g, 80, 8, 12, 2, '#f8e4b4');
    // doorway: pillars, lintel, carved signs, and the dark beyond
    rect(g, 44, 34, 40, 8, S[1]);
    rect(g, 44, 34, 40, 1, S[0]);
    rect(g, 44, 41, 40, 1, S[4]);
    for (const x of [44, 77]) {
      rect(g, x, 42, 7, 42, S[1]);
      rect(g, x, 42, 2, 42, S[0]);
      rect(g, x + 5, 42, 2, 42, S[3]);
      for (const y of [48, 60, 72]) rect(g, x + 2, y, 3, 1, S[4]);
    }
    poly(
      g,
      [
        [52, 84],
        [54, 43],
        [74, 43],
        [76, 84],
      ],
      '#1a0e04',
    );
    poly(
      g,
      [
        [55, 84],
        [57, 47],
        [71, 47],
        [73, 84],
      ],
      '#000000',
    );
    for (let i = 0; i < 6; i++) {
      const gx = 48 + i * 6;
      const c = S[5];
      if (i % 3 === 0) {
        rect(g, gx, 36, 3, 1, c);
        px(g, gx + 1, 37, c);
        rect(g, gx + 1, 38, 1, 2, c);
      } else if (i % 3 === 1) {
        rect(g, gx, 37, 4, 2, c);
        px(g, gx + 2, 37, '#f2c94a');
      } else {
        line(g, gx, 39, gx + 2, 36, c);
        line(g, gx + 2, 36, gx + 4, 39, c);
      }
    }
    ellipse(g, 14, 82, 16, 4, PAL.sand);
    ellipse(g, 112, 82, 18, 4, PAL.sand);
    ellipse(g, 16, 80, 9, 2, PAL.sandLight);
  });
}

// A sandstone sphinx lying with its paws out, in a striped headdress faded by the sun.
export function buildSphinx() {
  const S = SANDSTONE;
  return sprite(56, 46, (g) => {
    ellipse(g, 28, 14, 21, 9, S[3]);
    ellipse(g, 26, 12, 17, 7, S[2]);
    ellipse(g, 28, 27, 22, 11, S[3]);
    ellipse(g, 26, 25, 20, 9, S[2]);
    for (const x of [6, 38]) {
      rect(g, x, 30, 12, 12, S[2]);
      ellipse(g, x + 6, 41, 6, 3, S[2]);
      rect(g, x, 30, 2, 11, S[1]);
      rect(g, x + 10, 30, 2, 11, S[3]);
      for (const k of [2, 5, 8]) px(g, x + 1 + k, 43, S[4]);
    }
    rect(g, 19, 30, 18, 9, S[3]);
    rect(g, 18, 32, 1, 10, S[4]);
    rect(g, 37, 32, 1, 10, S[4]);
    // headdress, striped down to the chest
    const hw = (y) => (y < 12 ? 4 + ((y - 3) / 9) * 6 : 10 + ((y - 12) / 18) * 2);
    for (let y = 3; y < 31; y++) {
      const w = Math.round(hw(y));
      rect(g, 28 - w, y, w * 2, 1, (y - 4) % 4 < 2 ? '#d8a84a' : '#5a7aa0');
      px(g, 28 - w, y, S[4]);
      px(g, 27 + w, y, S[4]);
    }
    for (let i = 0; i < 18; i++) px(g, 18 + Math.floor(hash(i, 3, 71) * 20), 5 + Math.floor(hash(i, 4, 71) * 24), S[2]);
    ellipse(g, 28, 17, 6, 7, S[1]);
    ellipse(g, 27, 15, 4, 4, S[0]);
    rect(g, 22, 10, 12, 2, '#e8c060');
    rect(g, 27, 7, 2, 3, '#e8c060');
    px(g, 27, 7, '#3a5a8a');
    rect(g, 23, 13, 10, 1, S[4]);
    rect(g, 24, 15, 3, 1, '#2a1a0c');
    rect(g, 29, 15, 3, 1, '#2a1a0c');
    rect(g, 27, 16, 2, 4, S[2]);
    rect(g, 26, 21, 4, 1, S[4]);
    rect(g, 26, 24, 4, 6, S[3]);
    for (const y of [25, 27, 29]) rect(g, 26, y, 4, 1, S[4]);
    for (const [x, y, l] of [
      [13, 22, 4],
      [40, 18, 5],
      [33, 33, 3],
    ])
      line(g, x, y, x + 1, y + l, S[4]);
  });
}

// A bronze bowl of fire on a stand; frames flicker the flame.
export function buildBrazier(f, lit = true) {
  return sprite(14, 24, (g) => {
    rect(g, 6, 12, 2, 9, '#5a3a18');
    rect(g, 3, 21, 8, 2, '#8a6a32');
    rect(g, 4, 20, 6, 1, '#6a4a22');
    ellipse(g, 7, 11, 6, 2.5, '#a8803a');
    ellipse(g, 7, 10, 5, 1.5, '#3a2410');
    if (!lit) {
      ellipse(g, 7, 10, 4, 1, '#262220');
      px(g, 6, 10, '#4a433f');
      px(g, 8, 9, '#3e3835');
      return;
    }
    poly(
      g,
      [
        [2, 10],
        [4 + (f % 2), 5],
        [7, 1 + f],
        [10 - (f % 2), 5],
        [12, 10],
      ],
      '#ff7a1a',
    );
    poly(
      g,
      [
        [4, 10],
        [6, 6],
        [7, 4 + f],
        [8, 6],
        [10, 10],
      ],
      '#ffc34a',
    );
    rect(g, 6, 8, 2, 2, '#fff0a0');
  });
}

export function buildSandPillar() {
  const S = SANDSTONE;
  return sprite(16, 42, (g) => {
    rect(g, 3, 6, 10, 32, S[2]);
    rect(g, 3, 6, 3, 32, S[1]);
    rect(g, 11, 6, 2, 32, S[3]);
    poly(
      g,
      [
        [0, 7],
        [2, 1],
        [14, 1],
        [16, 7],
      ],
      S[1],
    );
    rect(g, 0, 1, 16, 1, S[0]);
    rect(g, 2, 6, 12, 1, S[4]);
    rect(g, 1, 38, 14, 4, S[3]);
    rect(g, 1, 38, 14, 1, S[1]);
    for (const y of [14, 30]) rect(g, 3, y, 10, 1, S[4]);
    for (const y of [17, 20, 23, 26]) rect(g, 7, y, 2 - (y % 2), 2, S[4]);
  });
}

export function buildUrn(v) {
  const [body, light, dark] = v ? ['#2f6f8a', '#5aa0b8', '#1a3a4a'] : ['#b0582a', '#d07a40', '#6a2a10'];
  return sprite(12, 16, (g) => {
    ellipse(g, 6, 10, 5, 5, body);
    ellipse(g, 5, 9, 3, 3, light);
    rect(g, 4, 2, 4, 4, body);
    rect(g, 3, 1, 6, 1, light);
    rect(g, 1, 9, 10, 1, dark);
    for (const x of [2, 5, 8]) px(g, x, 11, '#e8c060');
    rect(g, 3, 15, 6, 1, dark);
  });
}

// A spill of silver coins on the floor; a heap of gold, with a goblet poking out.
export function buildCoinPile() {
  return sprite(20, 10, (g) => {
    ellipse(g, 10, 7, 9, 2.5, '#7a7e8a');
    ellipse(g, 10, 6, 7, 2.5, '#b8bcc8');
    for (const [x, y] of [
      [4, 6],
      [8, 4],
      [12, 5],
      [15, 7],
      [9, 7],
      [6, 8],
      [13, 8],
    ]) {
      ellipse(g, x, y, 2, 1, '#e4e8f0');
      px(g, x + 1, y, '#8a8e9a');
    }
    px(g, 8, 3, '#ffffff');
    px(g, 13, 4, '#ffffff');
  });
}

export function buildGoldHeap() {
  return sprite(24, 16, (g) => {
    ellipse(g, 12, 12, 11, 3.5, '#a87a1a');
    ellipse(g, 12, 10, 9, 4, '#e8b54a');
    ellipse(g, 11, 8, 6, 3, '#f2c94a');
    rect(g, 15, 2, 4, 3, '#f2c94a');
    rect(g, 16, 5, 2, 3, '#c8922a');
    rect(g, 15, 2, 4, 1, '#fff0a0');
    for (const [x, y] of [
      [5, 11],
      [9, 9],
      [13, 11],
      [18, 12],
      [8, 13],
      [11, 6],
    ])
      px(g, x, y, '#fff4b0');
    px(g, 6, 12, '#d8322a');
    px(g, 17, 10, '#3ac86a');
  });
}

// A banded treasure chest with a jewelled lock; open, it shows only a few coins left at the bottom.
export function buildHoardChest(open) {
  return sprite(22, 20, (g) => {
    const wood = '#6a3d1d';
    if (open) {
      rect(g, 2, 1, 18, 7, '#4a2914');
      rect(g, 2, 1, 18, 1, '#e8b54a');
      rect(g, 3, 8, 16, 3, '#1a0e04');
      for (const x of [6, 10, 14]) px(g, x, 10, '#e8b54a');
    } else {
      rect(g, 2, 5, 18, 6, wood);
      rect(g, 2, 5, 18, 1, '#8a5a2a');
    }
    rect(g, 2, 11, 18, 8, wood);
    rect(g, 2, 11, 18, 1, '#8a5a2a');
    for (const x of [4, 16]) rect(g, x, open ? 11 : 5, 2, open ? 8 : 14, '#e8b54a');
    rect(g, 2, 18, 18, 1, '#3a2010');
    rect(g, 10, open ? 12 : 9, 2, 3, '#f2c94a');
    px(g, 10, open ? 13 : 10, '#d8322a');
  });
}

// A golden dragon sitting up on a sandstone plinth.
export function buildGoldStatue() {
  const G = ['#fff0a0', '#f2c94a', '#d8a030', '#a87a1a'];
  return sprite(22, 34, (g) => {
    rect(g, 3, 26, 16, 7, SANDSTONE[3]);
    rect(g, 3, 26, 16, 1, SANDSTONE[1]);
    rect(g, 2, 32, 18, 2, SANDSTONE[4]);
    ellipse(g, 11, 21, 6, 5, G[2]);
    poly(
      g,
      [
        [4, 22],
        [1, 10],
        [6, 14],
        [8, 20],
      ],
      G[3],
    );
    poly(
      g,
      [
        [18, 22],
        [21, 10],
        [16, 14],
        [14, 20],
      ],
      G[3],
    );
    rect(g, 9, 9, 4, 10, G[2]);
    ellipse(g, 11, 7, 4, 3, G[1]);
    poly(
      g,
      [
        [8, 5],
        [7, 1],
        [9, 4],
      ],
      G[3],
    );
    poly(
      g,
      [
        [14, 5],
        [15, 1],
        [13, 4],
      ],
      G[3],
    );
    px(g, 10, 7, '#d8322a');
    px(g, 12, 7, '#d8322a');
    rect(g, 9, 9, 1, 10, G[0]);
    ellipse(g, 10, 20, 3, 3, G[1]);
    rect(g, 7, 24, 3, 2, G[1]);
    rect(g, 12, 24, 3, 2, G[1]);
  });
}

export function buildDais() {
  const S = SANDSTONE;
  return sprite(34, 12, (g) => {
    ellipse(g, 17, 7, 16, 4, S[4]);
    ellipse(g, 17, 6, 16, 4, S[2]);
    ellipse(g, 17, 5, 12, 3, S[1]);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      px(g, Math.round(17 + Math.cos(a) * 13), Math.round(6 + Math.sin(a) * 3.2), '#f2c94a');
    }
  });
}

export function buildGem(c, light, dark) {
  return sprite(9, 8, (g) => {
    poly(
      g,
      [
        [0, 3],
        [2, 1],
        [6, 1],
        [8, 3],
        [4, 7],
      ],
      c,
    );
    rect(g, 2, 2, 5, 1, light);
    poly(
      g,
      [
        [5, 3],
        [8, 3],
        [4, 7],
      ],
      dark,
    );
    px(g, 3, 2, '#ffffff');
  });
}

export function buildGoblet() {
  return sprite(9, 12, (g) => {
    poly(
      g,
      [
        [0, 1],
        [8, 1],
        [7, 5],
        [5, 6],
        [3, 6],
        [1, 5],
      ],
      '#e8b54a',
    );
    rect(g, 1, 1, 7, 1, '#fff0a0');
    rect(g, 6, 2, 1, 3, '#a87a1a');
    rect(g, 4, 6, 1, 3, '#c8922a');
    rect(g, 2, 9, 5, 2, '#e8b54a');
    rect(g, 2, 10, 5, 1, '#a87a1a');
    px(g, 4, 3, '#d8322a');
  });
}

export function buildCrown() {
  return sprite(13, 10, (g) => {
    poly(
      g,
      [
        [1, 9],
        [0, 2],
        [3, 5],
        [6, 0],
        [9, 5],
        [12, 2],
        [11, 9],
      ],
      '#e8b54a',
    );
    rect(g, 1, 6, 11, 3, '#f2c94a');
    rect(g, 1, 8, 11, 1, '#a87a1a');
    px(g, 6, 7, '#d8322a');
    px(g, 3, 7, '#3a7ad8');
    px(g, 9, 7, '#3ac86a');
    for (const x of [0, 6, 12]) px(g, x, x === 6 ? 0 : 2, '#fff0a0');
  });
}
