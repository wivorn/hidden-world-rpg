// Trees, stumps, bushes, broken fences, palms and cacti.

import { PAL, ellipse, hash, line, poly, px, rect, shade, sprite } from '../game.js';

// `snowy` lays snow along the top of each tier's skirt, just below where the tier above ends.
export function buildPine(dark, snowy = false) {
  const L = dark ? '#357d34' : PAL.leaf;
  const LL = dark ? '#4c9c3e' : PAL.leafLight;
  const LD = dark ? PAL.leafDeep : PAL.leafDark;
  return sprite(32, 50, (g) => {
    const cx = 16;
    rect(g, cx - 2, 38, 4, 10, PAL.woodDark);
    rect(g, cx - 2, 38, 1, 10, PAL.wood);
    const tiers = [
      { top: 24, bot: 42, hw: 14, snow: 34 },
      { top: 16, bot: 34, hw: 12, snow: 25 },
      { top: 8, bot: 25, hw: 9, snow: 15 },
      { top: 2, bot: 15, hw: 6, snow: 1 },
    ];
    for (const { top, bot, hw } of tiers) {
      for (let y = top; y <= bot; y++) {
        const t = (y - top) / (bot - top);
        const half = Math.round(1 + (hw - 1) * t);
        if (y >= bot - 1) {
          for (let x = cx - half; x < cx + half; x++) if ((x + y) % 3 !== 0 || y === bot - 1) px(g, x, y, LD);
          continue;
        }
        rect(g, cx - half, y, half * 2, 1, L);
        rect(g, cx - half, y, Math.ceil(half * 0.55), 1, LL);
        rect(g, cx + half - 2, y, 2, 1, LD);
      }
    }
    for (let i = 0; i < 10; i++) px(g, 8 + hash(i, 1, dark ? 9 : 8) * 16, 6 + hash(i, 2, 8) * 34, LL);
    if (!snowy) return;
    for (const { top, bot, hw, snow } of tiers) {
      for (let y = snow; y < snow + 4; y++) {
        const half = Math.round(1 + (hw - 1) * ((y - top) / (bot - top)));
        for (let x = cx - half; x < cx + half; x++) {
          if (y - snow > 1 + hash(x, top, 41) * 3) continue;
          px(g, x, y, x < cx + half * 0.3 ? PAL.snowLight : PAL.snowDark);
        }
      }
    }
  });
}

export function buildOak() {
  return sprite(38, 42, (g) => {
    g.translate(1, 0);
    rect(g, 15, 28, 6, 12, PAL.woodDark);
    rect(g, 15, 28, 2, 12, PAL.wood);
    const blobs = [
      [18, 15, 13],
      [9, 21, 8],
      [27, 21, 8],
      [18, 23, 10],
    ];
    for (const [x, y, r] of blobs) ellipse(g, x, y + 1, r, r, PAL.leafDeep);
    for (const [x, y, r] of blobs) ellipse(g, x, y, r, r - 1, PAL.leaf);
    ellipse(g, 14, 11, 7, 5, PAL.leafLight);
    ellipse(g, 7, 19, 3, 3, PAL.leafLight);
    for (let i = 0; i < 14; i++)
      px(g, 6 + hash(i, 3, 5) * 24, 6 + hash(i, 4, 5) * 22, i % 2 ? PAL.leafDark : '#7cc456');
  });
}

// How each orchard tree looks: its fruit's colour and highlight, the crown's half-width and half-height, and the
// fruit's shape (round, a pear drop, or cherries hanging in pairs). Citrus keeps darker, glossier leaves.
export const FRUIT_LOOK = {
  apple: { c: ['#c8322a', '#f08070'], crown: [12, 10], shape: 'round' },
  pear: { c: ['#b6c23e', '#e4ea8a'], crown: [10, 12], shape: 'drop' },
  cherry: { c: ['#a01830', '#e05068'], crown: [12, 9], shape: 'pair' },
  plum: { c: ['#5a2466', '#9a62a8'], crown: [11, 10], shape: 'round' },
  peach: { c: ['#f09a5a', '#fcd0a0'], crown: [12, 10], shape: 'round', blush: '#d8583e' },
  orange: { c: ['#ee8a1a', '#fcc060'], crown: [11, 11], shape: 'round', glossy: true },
  lemon: { c: ['#e8d02a', '#fbf090'], crown: [10, 11], shape: 'drop', glossy: true },
};

// A small orchard tree, 32x38, hung with fruit while `bearing`.
export function buildFruitTree(kind, bearing = true) {
  const L = FRUIT_LOOK[kind];
  const [rx, ry] = L.crown;
  const [leaf, light, deep] = L.glossy
    ? [PAL.leafDark, PAL.leaf, PAL.leafDeep]
    : [PAL.leaf, PAL.leafLight, PAL.leafDeep];
  const seed = Object.keys(FRUIT_LOOK).indexOf(kind) + 40;
  return sprite(32, 38, (g) => {
    const cx = 16;
    const cy = ry + 2;
    rect(g, 14, cy + 4, 4, 36 - cy - 4, PAL.woodDark);
    rect(g, 14, cy + 4, 1, 36 - cy - 4, PAL.wood);
    const blobs = [
      [cx, cy, rx, ry],
      [cx - rx * 0.6, cy + ry * 0.45, rx * 0.5, ry * 0.5],
      [cx + rx * 0.6, cy + ry * 0.45, rx * 0.5, ry * 0.5],
    ];
    for (const [x, y, a, b] of blobs) ellipse(g, x, y + 1, a, b, deep);
    for (const [x, y, a, b] of blobs) ellipse(g, x, y, a, b - 1, leaf);
    ellipse(g, cx - rx * 0.3, cy - ry * 0.4, rx * 0.5, ry * 0.35, light);
    for (let i = 0; i < 10; i++)
      px(
        g,
        cx - rx + 3 + hash(i, 3, seed) * (rx * 2 - 6),
        cy - ry + 3 + hash(i, 4, seed) * (ry * 2 - 4),
        i % 2 ? deep : light,
      );
    if (!bearing) return;
    const spots = [];
    for (let i = 0; spots.length < 8 && i < 60; i++) {
      const a = hash(i, 1, seed) * Math.PI * 2;
      const r = 0.25 + Math.sqrt(hash(i, 2, seed)) * 0.6;
      const x = Math.round(cx + Math.cos(a) * r * rx);
      const y = Math.round(cy + 1 + Math.sin(a) * r * ry);
      if (!spots.some(([sx, sy]) => Math.hypot(sx - x, sy - y) < 5)) spots.push([x, y]);
    }
    for (const [x, y] of spots) {
      const [c, hi] = L.c;
      if (L.shape === 'pair') {
        px(g, x, y - 2, PAL.woodDark);
        rect(g, x - 2, y, 2, 2, c);
        rect(g, x + 1, y, 2, 2, c);
        px(g, x - 2, y, hi);
        px(g, x + 1, y, hi);
      } else if (L.shape === 'drop') {
        px(g, x, y - 1, c);
        rect(g, x - 1, y, 3, 2, c);
        px(g, x - 1, y, hi);
      } else {
        rect(g, x - 1, y - 1, 3, 3, c);
        px(g, x - 1, y - 1, hi);
        if (L.blush) px(g, x + 1, y + 1, L.blush);
      }
    }
  });
}

// A banana plant, 34x40: a soft green stem under a fan of broad drooping leaves, with a bunch hanging below them.
export function buildBananaPlant(bearing = true) {
  return sprite(34, 40, (g) => {
    rect(g, 15, 14, 4, 24, '#6f8a36');
    rect(g, 15, 14, 1, 24, '#9ab84e');
    rect(g, 18, 14, 1, 24, '#4f6a26');
    const [tx, ty] = [17, 14];
    // each blade arcs out `hx` across and `rise` up from the top of the stem, its tip drooping by `droop`
    const blade = (hx, rise, droop, w) => {
      const mid = (t) => [tx + hx * t, ty - rise * Math.sin(t * Math.PI * 0.7) + droop * t * t];
      const side = [];
      const other = [];
      for (let t = 0; t <= 1.001; t += 0.1) {
        const [x, y] = mid(t);
        const [x1, y1] = mid(Math.min(1, t + 0.05));
        const [x0, y0] = mid(Math.max(0, t - 0.05));
        const len = Math.hypot(x1 - x0, y1 - y0) || 1;
        const k = w * Math.sin(Math.PI * Math.min(0.95, t * 0.9 + 0.08));
        side.push([x - ((y1 - y0) / len) * k, y + ((x1 - x0) / len) * k]);
        other.unshift([x + ((y1 - y0) / len) * k, y - ((x1 - x0) / len) * k]);
      }
      const outline = [...side, ...other];
      poly(
        g,
        outline.map(([x, y]) => [x, y + 1]),
        PAL.leafDark,
      );
      poly(g, outline, PAL.leaf);
      for (let t = 0.1; t < 0.95; t += 0.1) line(g, ...mid(t), ...mid(t + 0.1), PAL.leafLight);
    };
    for (const [hx, rise, droop, w] of [
      [-15, 3, 6, 2.6],
      [14, 3, 7, 2.6],
      [-14, 11, 4, 3],
      [15, 10, 4, 3],
      [-4, 13, -1, 2.6],
      [6, 12, 2, 2.6],
    ])
      blade(hx, rise, droop, w);
    if (!bearing) return;
    rect(g, 19, 15, 1, 3, '#4f6a26');
    for (let r = 0; r < 3; r++) {
      for (let k = 0; k < 3 - (r > 1 ? 1 : 0); k++) {
        rect(g, 17 + k * 2 + r, 17 + r * 2, 2, 2, (k + r) % 2 ? '#d4a828' : '#f2cf3a');
      }
    }
    ellipse(g, 20, 24, 1.5, 2, '#7a2a4a');
  });
}

export function buildStump(w) {
  return sprite(w + 6, 9, (g) => {
    const x = 3;
    rect(g, x - 1, 6, w + 2, 2, PAL.woodDeep);
    rect(g, x, 3, w, 4, PAL.woodDark);
    rect(g, x, 3, 2, 4, PAL.wood);
    ellipse(g, x + w / 2, 3, w / 2, 1.5, '#d9b07a');
    rect(g, x + w / 2 - 1, 3, 2, 1, PAL.woodLight);
  });
}

export function buildBush(flower) {
  return sprite(18, 14, (g) => {
    ellipse(g, 9, 8, 7, 4, PAL.leafDark);
    ellipse(g, 9, 7, 7, 4, PAL.leaf);
    ellipse(g, 7, 6, 4, 2, PAL.leafLight);
    for (let i = 0; i < 6; i++) {
      const x = 4 + hash(i, 1, flower.length) * 10;
      const y = 4 + hash(i, 2, flower.length) * 6;
      px(g, x, y, flower);
      px(g, x + 1, y, shade(flower, 0.4));
    }
  });
}

export function buildBushCut() {
  return sprite(18, 14, (g) => {
    ellipse(g, 9, 11, 6, 2, PAL.leafDark);
    for (const [x, h] of [
      [6, 4],
      [9, 6],
      [12, 3],
    ])
      rect(g, x, 11 - h, 1, h, PAL.woodDark);
    px(g, 8, 9, PAL.leaf);
    px(g, 11, 10, PAL.leafLight);
  });
}

export function buildBrokenFence(vertical) {
  return sprite(16, 16, (g) => {
    if (vertical) {
      rect(g, 6, 10, 4, 5, PAL.woodDark);
      px(g, 7, 9, PAL.woodDark);
      rect(g, 7, 0, 2, 3, PAL.wood);
    } else {
      rect(g, 2, 8, 3, 7, PAL.woodDark);
      px(g, 3, 7, PAL.woodDark);
      rect(g, 5, 10, 3, 2, PAL.wood);
      rect(g, 12, 13, 4, 1, PAL.wood);
      px(g, 9, 14, PAL.woodLight);
    }
  });
}

export function buildPalm(nuts = true) {
  return sprite(36, 46, (g) => {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      rect(g, 16 + Math.sin(t * 1.6) * 5 - 2, 44 - t * 30 - 3, 4, 4, i % 2 ? '#a7794a' : '#8d6236');
    }
    const [tx, ty] = [21, 13];
    for (const a of [Math.PI + 0.25, Math.PI - 0.5, -Math.PI / 2 - 0.4, -Math.PI / 2 + 0.5, 0.2, Math.PI / 2 + 0.9]) {
      const pts = [];
      for (let t = 0; t <= 1.001; t += 0.125)
        pts.push([tx + Math.cos(a) * 13 * t, ty + Math.sin(a) * 7 * t + 9 * t * t]);
      for (let i = 0; i < pts.length - 1; i++) line(g, ...pts[i], ...pts[i + 1], PAL.leaf, i < 6 ? 3 : 2);
      for (let i = 0; i < pts.length - 2; i++)
        line(g, pts[i][0], pts[i][1] - 1, pts[i + 1][0], pts[i + 1][1] - 1, PAL.leafLight);
    }
    if (!nuts) return;
    ellipse(g, 20, 15, 2, 2, '#6b4a2a');
    ellipse(g, 23, 16, 2, 2, '#5a3d22');
  });
}

// Desert cacti: a saguaro with two arms, a taller one with a single arm and a flower on top, and a squat barrel cactus.
const CACTUS = { green: '#4f8a3c', dark: '#2f5e2a', light: '#7ab45a', spine: '#f0ead0' };

function cactusLimb(g, x, y, w, h) {
  rect(g, x, y + 1, w, h - 1, CACTUS.green);
  rect(g, x + 1, y, w - 2, 1, CACTUS.green);
  rect(g, x, y + 1, 1, h - 1, CACTUS.light);
  rect(g, x + w - 1, y + 1, 1, h - 1, CACTUS.dark);
  for (let i = x + 2; i < x + w - 1; i += 2) rect(g, i, y + 2, 1, h - 3, CACTUS.dark);
  for (let yy = y + 2; yy < y + h - 1; yy += 3) {
    px(g, x - 1, yy, CACTUS.spine);
    px(g, x + w, yy + 1, CACTUS.spine);
  }
}

export function buildSaguaro(tall) {
  const H = tall ? 36 : 30;
  return sprite(22, H, (g) => {
    const top = tall ? 2 : 4;
    if (tall) {
      cactusLimb(g, 14, 9, 4, 8);
      rect(g, 12, 15, 4, 3, CACTUS.green);
      rect(g, 12, 17, 4, 1, CACTUS.dark);
    } else {
      cactusLimb(g, 2, 8, 4, 10);
      rect(g, 4, 16, 5, 3, CACTUS.green);
      rect(g, 4, 18, 5, 1, CACTUS.dark);
      cactusLimb(g, 16, 5, 4, 9);
      rect(g, 13, 12, 5, 3, CACTUS.green);
      rect(g, 13, 14, 5, 1, CACTUS.dark);
    }
    cactusLimb(g, 8, top, 6, H - top - 1);
    rect(g, 8, H - 2, 6, 1, CACTUS.dark);
    if (tall) {
      px(g, 10, top - 1, '#f27aa8');
      px(g, 11, top - 2, '#ffb0cc');
      px(g, 12, top - 1, '#f27aa8');
      px(g, 11, top - 1, '#ffe27a');
    }
  });
}

export function buildBarrelCactus() {
  return sprite(12, 11, (g) => {
    ellipse(g, 6, 6, 5, 4.5, CACTUS.green);
    ellipse(g, 4.5, 5.5, 2, 3.5, CACTUS.light);
    for (const x of [4, 6, 8]) rect(g, x, 3, 1, 6, CACTUS.dark);
    rect(g, 2, 10, 8, 1, CACTUS.dark);
    for (const [x, y] of [
      [1, 4],
      [11, 5],
      [3, 1],
      [9, 2],
      [0, 7],
      [11, 8],
    ])
      px(g, x, y, CACTUS.spine);
    px(g, 5, 1, '#f2c94a');
    px(g, 6, 0, '#f27a4a');
    px(g, 7, 1, '#f2c94a');
  });
}
