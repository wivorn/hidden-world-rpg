// The islands' own plants and landmarks: the volcano, jungle trees and ferns, boulders, dead trees, mangroves,
// reeds and lily pads.

import { PAL, ellipse, hash, line, poly, px, rect, sprite } from '../game.js';

// A smoking cone of black rock with a glowing crater and lava running down the south face.

export function buildVolcano() {
  const w = 168;
  const h = 118;
  return sprite(w, h, (g) => {
    const base = h - 1;
    const cx = 84;
    const rimY = 22;
    const tops = [];
    for (let x = 0; x < w; x++) {
      const t = 1 - Math.min(1, Math.max(0, Math.abs(x - cx) - 16) / (cx - 16));
      tops.push(Math.round(base - (base - rimY) * t ** 1.6 + (hash(x >> 2, 3, 60) - 0.5) * 4 * t));
    }
    for (let x = 1; x < w - 1; x++) {
      for (let y = Math.max(rimY, tops[x]); y < base; y++) {
        const lit = x < cx - 6 + (y - rimY) * 0.3;
        const n = hash(x >> 1, y >> 1, 61);
        px(g, x, y, lit ? (n < 0.2 ? PAL.ash : '#6a6163') : n < 0.25 ? PAL.basalt : PAL.ashDark);
      }
    }
    ellipse(g, cx, rimY + 1, 18, 5, PAL.ashDark);
    ellipse(g, cx, rimY + 1, 15, 3.5, PAL.lavaDark);
    ellipse(g, cx, rimY + 1, 12, 2.5, PAL.lava);
    ellipse(g, cx - 2, rimY, 6, 1, PAL.lavaLight);
    rect(g, cx - 18, rimY - 1, 36, 1, '#7a7072');
    for (const [x0, drift, len] of [
      [cx + 3, 0.1, 80],
      [cx + 8, 0.3, 84],
      [cx + 14, 0.55, 50],
    ]) {
      let x = x0;
      for (let y = rimY + 3; y < rimY + len; y++) {
        x += drift + Math.sin(y * 0.21 + x0) * 0.6;
        rect(g, Math.round(x) - 1, y, 3, 1, PAL.lavaDark);
        px(g, Math.round(x), y, y < rimY + len * 0.6 ? PAL.lavaLight : PAL.lava);
      }
    }
    // the fire cave's mouth at the foot of the west face, red light breathing out of the arch
    const ax = cx - 44;
    const arch = (hw, top) => [
      [ax - hw, base + 1],
      [ax - hw, base - top + 7],
      [ax - hw + 3, base - top + 2],
      [ax, base - top],
      [ax + hw - 3, base - top + 2],
      [ax + hw, base - top + 7],
      [ax + hw, base + 1],
    ];
    poly(g, arch(11, 20), PAL.basalt);
    for (const [x, y] of [
      [ax - 8, base - 17],
      [ax - 4, base - 19],
      [ax, base - 20],
      [ax + 4, base - 19],
      [ax - 11, base - 12],
    ])
      rect(g, x, y, 3, 1, '#8a7f80');
    poly(g, arch(8, 16), '#140402');
    poly(g, arch(6, 13), '#3a0e04');
    rect(g, ax - 5, base - 5, 10, 6, '#6a1a06');
    rect(g, ax - 3, base - 3, 6, 4, PAL.lavaDark);
    rect(g, ax - 1, base - 1, 2, 2, PAL.lava);
    for (const [x0, y0, x1, y1] of [
      [ax - 15, base - 3, ax - 12, base - 9],
      [ax + 12, base - 14, ax + 16, base - 7],
      [ax - 9, base - 21, ax - 12, base - 26],
    ])
      line(g, x0, y0, x1, y1, PAL.lavaDark);
  });
}

export function buildJungleTree() {
  return sprite(44, 58, (g) => {
    for (let y = 26; y < 56; y++) {
      const x = 20 + Math.sin(y * 0.12) * 2;
      rect(g, x, y, 5, 1, '#7a5a34');
      px(g, x, y, '#9a7448');
    }
    const leaves = [
      [22, 14, 13, 8],
      [10, 22, 9, 6],
      [34, 21, 9, 6],
      [22, 26, 12, 6],
      [14, 11, 7, 5],
      [31, 11, 7, 5],
    ];
    for (const [x, y, rx, ry] of leaves) ellipse(g, x, y + 1, rx, ry, PAL.jungleDark);
    for (const [x, y, rx, ry] of leaves) ellipse(g, x, y, rx, ry - 1, PAL.jungle);
    for (const [x, y, rx] of leaves) ellipse(g, x - rx * 0.3, y - 2, rx * 0.5, 2, PAL.jungleLight);
    for (const x of [9, 17, 30, 36])
      for (let y = 26; y < 26 + 4 + (x % 5) * 2; y++) px(g, x + (y % 3 === 0 ? 1 : 0), y, '#3f8f3a');
    for (const [x, y] of [
      [12, 19],
      [29, 9],
      [36, 24],
      [19, 27],
    ]) {
      px(g, x, y, '#ff5a6a');
      px(g, x + 1, y, '#ffd0d6');
    }
  });
}

export function buildFern() {
  return sprite(26, 16, (g) => {
    for (const [a, len] of [
      [-2.8, 11],
      [-2.2, 12],
      [-1.6, 9],
      [-1, 12],
      [-0.35, 11],
      [-1.9, 7],
      [-1.3, 7],
    ]) {
      const x1 = 13 + Math.cos(a) * len;
      const y1 = 14 + Math.sin(a) * len * 0.75;
      line(g, 13, 14, x1, y1, PAL.jungleDark, 3);
      line(g, 13, 13, x1, y1 - 1, a < -1.55 ? PAL.jungleLight : PAL.jungle);
    }
  });
}

// `kind`: grey, snow (capped) or dark (volcanic).
export function buildBoulder(kind) {
  const [base, light, dark] =
    kind === 'dark' ? [PAL.ash, '#6a6163', PAL.basalt] : [PAL.rock, PAL.rockLight, PAL.rockDark];
  return sprite(30, 22, (g) => {
    ellipse(g, 15, 13, 13, 8, dark);
    ellipse(g, 14, 12, 12, 7, base);
    ellipse(g, 11, 9, 6, 3, light);
    ellipse(g, 22, 14, 4, 3, dark);
    px(g, 8, 8, kind === 'dark' ? '#8a7f80' : '#c6c5c9');
    if (kind === 'snow') {
      ellipse(g, 13, 7, 9, 3, PAL.snow);
      ellipse(g, 11, 6, 6, 2, PAL.snowLight);
    } else if (kind === 'grey') {
      ellipse(g, 18, 6, 4, 1, PAL.grass);
    } else {
      px(g, 19, 15, PAL.lava);
      px(g, 6, 14, PAL.lavaDark);
    }
  });
}

// Charred black on the volcano's ash; bleached grey in the swamp, with moss on the bark.
export function buildDeadTree(wood = PAL.basalt, light = '#5a5052', mark = PAL.lavaDark) {
  return sprite(30, 44, (g) => {
    rect(g, 13, 14, 4, 29, wood);
    rect(g, 13, 14, 1, 29, light);
    for (const [x0, y0, x1, y1] of [
      [15, 22, 5, 12],
      [15, 18, 25, 9],
      [8, 15, 6, 8],
      [21, 12, 24, 5],
      [15, 14, 14, 3],
    ])
      line(g, x0, y0, x1, y1, wood, 2);
    px(g, 14, 30, mark);
    if (mark !== PAL.lavaDark) {
      rect(g, 15, 34, 2, 3, mark);
      px(g, 13, 40, mark);
    }
  });
}

// A mangrove: a round dark crown on a short trunk that splits into arching stilt roots, standing up out of the mud.
export function buildMangrove() {
  const BARK = '#7a6446';
  const DARK = '#4e3e2a';
  return sprite(34, 44, (g) => {
    for (const [x1, y1] of [
      [4, 42],
      [9, 42],
      [16, 42],
      [24, 42],
      [30, 42],
      [12, 40],
      [21, 40],
    ]) {
      const mx = (16 + x1) / 2;
      line(g, 16, 30, mx, 31 + Math.abs(x1 - 16) * 0.2, DARK, 2);
      line(g, mx, 31 + Math.abs(x1 - 16) * 0.2, x1, y1, BARK);
    }
    rect(g, 15, 20, 3, 11, BARK);
    rect(g, 15, 20, 1, 11, DARK);
    const crown = [
      [17, 13, 14, 9],
      [8, 16, 7, 5],
      [26, 16, 7, 5],
      [17, 7, 9, 6],
    ];
    for (const [x, y, rx, ry] of crown) ellipse(g, x, y + 1, rx, ry, PAL.leafDeep);
    for (const [x, y, rx, ry] of crown) ellipse(g, x, y, rx, ry - 1, PAL.leafDark);
    ellipse(g, 14, 7, 6, 3, PAL.leaf);
    ellipse(g, 23, 12, 4, 2, PAL.leaf);
    for (const [x, y] of [
      [9, 12],
      [20, 5],
      [27, 14],
      [12, 16],
      [18, 11],
    ])
      px(g, x, y, PAL.leafLight);
  });
}

// Reeds and bulrushes at the water's edge, in three clumps.
export function buildReeds(v) {
  const n = [5, 7, 4][v];
  return sprite(16, 22, (g) => {
    for (let i = 0; i < n; i++) {
      const x = 2 + Math.round((i * 11) / (n - 1)) + (i % 2);
      const top = 3 + ((i * 7 + v * 3) % 7);
      const lean = ((i + v) % 3) - 1;
      line(g, x, 21, x + lean, top, i % 2 ? '#6f8a3a' : '#86a246');
      if ((i + v) % 3 === 0) {
        rect(g, x + lean, top - 1, 2, 4, '#6a4426');
        px(g, x + lean, top - 1, '#8a5c34');
      }
    }
    line(g, 1, 21, 4, 15, '#5f7a32');
    line(g, 14, 21, 11, 16, '#5f7a32');
  });
}

// A lily pad floating flat on swamp water, notched to the middle; some carry a flower.
export function buildLilyPad(flower) {
  return sprite(12, 7, (g) => {
    ellipse(g, 6, 3, 5, 2.5, '#3e7a32');
    ellipse(g, 6, 3, 4, 1.5, '#5a9a3e');
    g.clearRect(7, 1, 4, 2);
    px(g, 4, 2, '#7ab44e');
    if (flower) {
      ellipse(g, 5, 2, 1.5, 1, '#f4d0e0');
      px(g, 5, 2, '#f2d04a');
    }
  });
}
