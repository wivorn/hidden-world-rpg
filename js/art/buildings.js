// Buildings and their wares: the longhouse, forge, stalls and shop houses with their goods, the oven, loom and
// workbench, and the dragon roost and nursery.

import {
  EMBLEM,
  PAL,
  drawShield,
  ellipse,
  glyph,
  hash,
  line,
  makeCanvas,
  poly,
  px,
  rect,
  shade,
  sprite,
  stoneBlocks,
} from '../game.js';

export function drawLonghouse(g, w, h, o = {}) {
  const cx = Math.floor(w / 2);
  const roofTop = o.roofTop ?? Math.round(h * 0.22);
  const wallTop = o.wallTop ?? Math.round(h * 0.58);
  const wallBot = h - 2;
  const eave = wallTop + 4;
  const wl = 6;
  const wr = w - 6;

  // walls
  rect(g, wl, wallTop, wr - wl, wallBot - wallTop, PAL.wood);
  for (let x = wl + 4; x < wr - 1; x += 5) rect(g, x, wallTop, 1, wallBot - wallTop, PAL.woodDark);
  for (let x = wl + 1; x < wr - 1; x += 5) rect(g, x, wallTop, 1, wallBot - wallTop, PAL.woodLight);
  rect(g, wl, wallTop, 3, wallBot - wallTop, PAL.woodDeep);
  rect(g, wr - 3, wallTop, 3, wallBot - wallTop, PAL.woodDeep);
  rect(g, wl - 1, wallBot - 3, wr - wl + 2, 3, PAL.rockDark);
  for (let x = wl; x < wr - 2; x += 6) {
    rect(g, x, wallBot - 3, 5, 2, PAL.rock);
    rect(g, x, wallBot - 3, 5, 1, PAL.rockLight);
  }

  // roof
  poly(
    g,
    [
      [1, eave],
      [11, roofTop],
      [w - 11, roofTop],
      [w - 1, eave],
    ],
    PAL.roofDeep,
  );
  for (let y = roofTop + 1, row = 0; y < eave - 2; y += 4, row++) {
    const t = (y - roofTop) / (eave - roofTop);
    const xl = Math.ceil(11 - 10 * t) + 1;
    const xr = Math.floor(w - 11 + 10 * t) - 1;
    for (let x = xl - (row % 2 ? 3 : 0); x < xr; x += 6) {
      const a = Math.max(x, xl);
      const b = Math.min(x + 5, xr);
      if (b - a < 2) continue;
      rect(g, a, y, b - a, 3, PAL.roof);
      rect(g, a, y, b - a, 1, PAL.roofLight);
      px(g, a, y + 2, PAL.roofDark);
      px(g, b - 1, y + 2, PAL.roofDark);
    }
  }
  rect(g, 11, roofTop, w - 22, 1, PAL.roofLight);
  rect(g, wl, eave, wr - wl, 2, PAL.woodDeep);

  // front gable
  const gw = o.gableW ?? Math.round(w * 0.5);
  const gl = cx - gw / 2;
  const gr = cx + gw / 2;
  const gTop = o.gableTop ?? 12;
  const gBase = eave + 1;
  poly(
    g,
    [
      [cx, gTop],
      [gr, gBase],
      [gl, gBase],
    ],
    PAL.woodLight,
  );
  for (let x = Math.ceil(gl) + 2; x < gr - 1; x += 4) {
    const yTop = Math.ceil(gTop + (Math.abs(x - cx) * (gBase - gTop)) / (gw / 2));
    if (gBase - yTop > 2) rect(g, x, yTop + 1, 1, gBase - yTop - 1, PAL.wood);
  }
  rect(g, gl, gBase - 2, gw, 2, PAL.woodDeep);

  const gableMid = gTop + (gBase - gTop) * 0.62;
  if (o.banner) {
    const bw = 16;
    const by0 = gTop + 16;
    const by1 = gBase - 10;
    rect(g, cx - bw / 2 - 1, by0 - 2, bw + 2, 2, PAL.woodDeep);
    for (let y = by0; y < by1 + 5; y++) {
      if (y < by1) rect(g, cx - bw / 2, y, bw, 1, PAL.red);
      else {
        const k = y - by1;
        rect(g, cx - bw / 2, y, bw / 2 - k, 1, PAL.red);
        rect(g, cx + k, y, bw / 2 - k, 1, PAL.red);
      }
    }
    rect(g, cx + bw / 2 - 2, by0, 2, by1 - by0, '#8a1d21');
    glyph(g, EMBLEM, cx - 7, by0 + 6, PAL.gold, 2);
  } else if (o.axes) {
    line(g, cx - 7, gableMid + 6, cx + 5, gableMid - 6, PAL.woodDeep, 2);
    line(g, cx + 7, gableMid + 6, cx - 5, gableMid - 6, PAL.woodDeep, 2);
    rect(g, cx + 3, gableMid - 9, 4, 5, PAL.rockLight);
    rect(g, cx - 7, gableMid - 9, 4, 5, PAL.rockLight);
  } else {
    ellipse(g, cx, gableMid, 3, 3, PAL.woodDeep);
    ellipse(g, cx, gableMid, 1, 1, PAL.window);
  }

  // crossed horn boards
  const dx = gw / 2;
  const dy = gBase - gTop;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const ext = o.hornExt ?? 7;
  const L0 = [gl - 1, gBase];
  const L1 = [cx + ux * ext, gTop - uy * ext];
  const R0 = [gr + 1, gBase];
  const R1 = [cx - ux * ext, gTop - uy * ext];
  for (const [A, B] of [
    [L0, L1],
    [R0, R1],
  ]) {
    line(g, A[0], A[1], B[0], B[1], PAL.trimDark, 4);
    line(g, A[0], A[1] - 1, B[0], B[1] - 1, PAL.trim, 2);
    line(g, A[0], A[1] - 2, B[0], B[1] - 2, PAL.trimLight, 1);
  }
  ellipse(g, L1[0] + 2, L1[1], 2, 2, PAL.trim);
  px(g, L1[0] + 2, L1[1], PAL.trimDark);
  ellipse(g, R1[0] - 2, R1[1], 2, 2, PAL.trim);
  px(g, R1[0] - 2, R1[1], PAL.trimDark);

  // door
  const dw = o.doorW ?? 12;
  const dh = o.doorH ?? 17;
  const dx0 = cx - dw / 2;
  const dy0 = wallBot - 3 - dh;
  rect(g, dx0 - 2, dy0 - 2, dw + 4, dh + 2, PAL.woodDeep);
  if (o.openDoor) {
    rect(g, dx0, dy0, dw, dh, '#ffb648');
    rect(g, dx0, dy0, dw, 4, '#e2802a');
    rect(g, dx0 + 2, dy0 + dh - 5, dw - 4, 5, '#ffdc85');
  } else {
    rect(g, dx0, dy0, dw, dh, '#7a4524');
    for (let x = dx0 + 3; x < dx0 + dw; x += 3) rect(g, x, dy0, 1, dh, '#5a3018');
    rect(g, dx0, dy0 + 4, dw, 1, PAL.rockDark);
    rect(g, dx0, dy0 + dh - 5, dw, 1, PAL.rockDark);
    px(g, dx0 + dw - 3, dy0 + dh / 2, PAL.gold);
  }

  // windows
  const wy = o.windowY ?? wallTop + 9;
  for (const wx of o.windows ?? [16, w - 26]) {
    rect(g, wx - 1, wy - 1, 12, 10, PAL.woodDeep);
    rect(g, wx, wy, 10, 8, PAL.window);
    rect(g, wx, wy, 10, 2, PAL.windowGlow);
    rect(g, wx + 4, wy, 2, 8, PAL.woodDark);
    rect(g, wx, wy + 3, 10, 1, PAL.woodDark);
    rect(g, wx - 2, wy + 8, 14, 2, PAL.woodDark);
  }

  if (o.shield) drawShield(g, wr - 4, wallBot - 7, 5, PAL.red, PAL.cream);
  if (o.shieldL) drawShield(g, wl + 4, wallBot - 7, 5, PAL.blue, PAL.cream);
}

export function buildForge() {
  return sprite(100, 80, (g) => {
    const house = makeCanvas(62, 62);
    drawLonghouse(house.getContext('2d'), 62, 62, {
      gableTop: 11,
      gableW: 30,
      doorW: 10,
      doorH: 14,
      windows: [10],
      openDoor: true,
      shield: true,
    });
    g.drawImage(house, 37, 16);
    stoneBlocks(g, 14, 4, 16, 30, 31);
    rect(g, 12, 3, 20, 3, PAL.rockDeep);
    stoneBlocks(g, 2, 30, 42, 46, 32);
    ellipse(g, 23, 30, 21, 5, PAL.rock);
    ellipse(g, 23, 29, 18, 3, PAL.rockLight);
    ellipse(g, 23, 56, 10, 7, '#2a140a');
    rect(g, 13, 56, 21, 18, '#2a140a');
    rect(g, 15, 64, 17, 10, '#c4501a');
    rect(g, 17, 66, 13, 8, '#f08a28');
    rect(g, 19, 69, 9, 5, '#ffd25a');
    rect(g, 1, 74, 44, 4, PAL.rockDeep);
  });
}

// A market stall: `goods` draws what hangs under the awning and sits on the counter.
export function buildStall(stripe, goods, outlined = true) {
  return sprite(
    68,
    60,
    (g) => {
      rect(g, 6, 16, 3, 42, PAL.woodDark);
      rect(g, 59, 16, 3, 42, PAL.woodDark);
      goods(g);
      for (let y = 4; y < 20; y++) {
        const t = (y - 4) / 16;
        const xl = 8 - 6 * t;
        const xr = 60 + 6 * t;
        const sw = (xr - xl) / 8;
        for (let i = 0; i < 8; i++) {
          const a = Math.round(xl + i * sw);
          const b = Math.round(xl + (i + 1) * sw);
          rect(g, a, y, b - a, 1, i % 2 ? PAL.cream : stripe);
        }
      }
      for (let i = 0; i < 8; i++) ellipse(g, 6 + i * 8, 20, 3, 2, i % 2 ? PAL.cream : stripe);
      rect(g, 3, 40, 62, 18, PAL.wood);
      for (let y = 44; y < 58; y += 4) rect(g, 3, y, 62, 1, PAL.woodDark);
      rect(g, 2, 38, 64, 3, PAL.woodLight);
      rect(g, 2, 41, 64, 1, PAL.woodDeep);
    },
    outlined,
  );
}

// A trader's house with their stall built onto one side, like the forge: SHOP_W wide, the house's door
// SHOP_DOOR px off the middle on its own side and the stall's middle SHOP_STALL px off the other way.
// `left` puts the house on the left.
export const SHOP_W = 124;
export const SHOP_DOOR = 29;
export const SHOP_STALL = 28;
export function buildShopHouse(stripe, goods, left) {
  return sprite(SHOP_W, 80, (g) => {
    const house = makeCanvas(66, 64);
    drawLonghouse(house.getContext('2d'), 66, 64, {
      gableTop: 11,
      gableW: 32,
      doorW: 10,
      doorH: 15,
      windows: [left ? 10 : 46],
    });
    g.drawImage(house, left ? 0 : SHOP_W - 66, 14);
    g.drawImage(buildStall(stripe, goods, false), left ? SHOP_W - 68 : 0, 18);
  });
}

// The carpenter's: planks on the counter, a bow and a bowl or two hanging under the awning.
export function woodGoods(g) {
  for (let i = 0; i < 3; i++) {
    rect(g, 8 + i * 2, 34 - i * 2, 26, 2, i % 2 ? '#d9b07a' : '#c49a62');
    rect(g, 8 + i * 2, 35 - i * 2, 26, 1, PAL.woodDark);
  }
  for (const x of [42, 51]) {
    ellipse(g, x, 35, 4, 2, '#b8874f');
    rect(g, x - 3, 34, 6, 1, '#d9b07a');
  }
  line(g, 18, 20, 18, 22, PAL.woodDeep);
  line(g, 14, 22, 14, 31, PAL.woodDark);
  for (let y = 22; y <= 31; y++) px(g, Math.round(14 + 3.5 * Math.sin(((y - 22) / 9) * Math.PI)), y, '#8a5a30');
  line(g, 50, 20, 50, 22, PAL.woodDeep);
  rect(g, 47, 22, 6, 3, PAL.woodDark);
  poly(
    g,
    [
      [48, 25],
      [52, 25],
      [51, 31],
      [49, 31],
    ],
    '#a8b0b8',
  );
  for (let y = 26; y < 31; y += 2) px(g, 48 + (y - 25) / 6, y, '#66676e');
}

// The carpenter's workbench: a plank on trestles with a saw resting on it.
export function buildWorkbench() {
  return sprite(30, 18, (g) => {
    for (const x of [4, 22]) {
      line(g, x, 7, x - 2, 16, PAL.woodDark, 2);
      line(g, x + 2, 7, x + 4, 16, PAL.woodDark, 2);
    }
    rect(g, 1, 5, 28, 3, '#d9b07a');
    rect(g, 1, 8, 28, 1, PAL.woodDeep);
    poly(
      g,
      [
        [9, 4],
        [20, 3],
        [20, 5],
        [9, 5],
      ],
      '#a8b0b8',
    );
    for (let x = 10; x < 20; x += 2) px(g, x, 5, '#66676e');
    rect(g, 6, 3, 4, 3, PAL.woodDark);
  });
}

export function breadGoods(g) {
  for (let i = 0; i < 5; i++) {
    const bx = 12 + i * 11;
    ellipse(g, bx, 35, 4, 2, '#c98a3c');
    rect(g, bx - 2, 34, 3, 1, '#ecbd70');
  }
  for (const x of [14, 52]) {
    line(g, x, 21, x, 25, PAL.woodDeep);
    ellipse(g, x, 27, 3, 2, '#b87a34');
    rect(g, x - 1, 26, 2, 1, '#ecbd70');
  }
}

const CLOTH_COLORS = ['#b04a6e', '#3d6ca3', '#d8a83a', '#4f8a3c', '#7a4a8c', '#c8553a'];

export function garmentGoods(g) {
  for (let i = 0; i < 5; i++) {
    const x = 8 + i * 11;
    const c = CLOTH_COLORS[i];
    rect(g, x, 32, 8, 6, c);
    rect(g, x, 32, 8, 1, shade(c, 0.3));
    rect(g, x + 3, 32, 2, 2, shade(c, -0.25));
  }
  for (const [x, c] of [
    [15, CLOTH_COLORS[1]],
    [52, CLOTH_COLORS[0]],
  ]) {
    line(g, x, 20, x, 22, PAL.woodDeep);
    poly(
      g,
      [
        [x - 2, 22],
        [x + 3, 22],
        [x + 5, 31],
        [x - 4, 31],
      ],
      c,
    );
    rect(g, x - 2, 22, 5, 1, shade(c, 0.3));
    rect(g, x - 3, 26, 7, 1, shade(c, -0.25));
  }
}

export function clothGoods(g) {
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 5 - row; i++) {
      const x = 9 + i * 11 + row * 5;
      const y = 34 - row * 4;
      const c = CLOTH_COLORS[(i + row * 2) % CLOTH_COLORS.length];
      rect(g, x, y, 9, 4, c);
      rect(g, x, y, 9, 1, shade(c, 0.3));
      ellipse(g, x + 9, y + 1.5, 1, 1.5, shade(c, 0.45));
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = 13 + i * 8;
    line(g, x, 21, x, 22 + (i % 2) * 2, PAL.cream);
    ellipse(g, x, 24 + (i % 2) * 2, 2, 2, CLOTH_COLORS[(i + 3) % CLOTH_COLORS.length]);
  }
}

export function leatherGoods(g) {
  const L = '#8a5530';
  const LD = '#5e3618';
  for (const x of [9, 30, 47]) {
    rect(g, x, 30, 3, 7, LD);
    rect(g, x, 35, 6, 2, LD);
    rect(g, x + 4, 30, 3, 7, L);
    rect(g, x + 4, 35, 6, 2, L);
  }
  for (const x of [22, 41]) {
    ellipse(g, x, 34, 3, 2, L);
    ellipse(g, x, 34, 1, 1, LD);
  }
  rect(g, 56, 31, 6, 5, L);
  rect(g, 56, 31, 6, 1, LD);
  line(g, 33, 20, 33, 22, PAL.woodDeep);
  poly(
    g,
    [
      [26, 22],
      [40, 22],
      [42, 26],
      [38, 30],
      [28, 30],
      [24, 26],
    ],
    '#c9a070',
  );
  px(g, 30, 25, '#a8804f');
  px(g, 36, 27, '#a8804f');
}

export function buildOven() {
  return sprite(32, 30, (g) => {
    rect(g, 2, 22, 28, 6, PAL.rockDark);
    rect(g, 2, 22, 28, 1, PAL.rockLight);
    rect(g, 13, 2, 5, 6, PAL.rockDark);
    rect(g, 13, 2, 5, 1, PAL.rockLight);
    ellipse(g, 16, 15, 13, 10, '#8a4424');
    ellipse(g, 15, 14, 12, 9, '#b8643a');
    ellipse(g, 11, 10, 5, 3, '#d48450');
    ellipse(g, 16, 19, 5, 3, '#2a140a');
    rect(g, 11, 19, 11, 4, '#2a140a');
    rect(g, 12, 20, 9, 2, '#c4501a');
    rect(g, 14, 21, 5, 1, '#ffd25a');
  });
}

export function buildLoomFrames() {
  return [5, 9, 13, 17].map((sx) =>
    sprite(28, 34, (g) => {
      for (const x of [2, 23]) {
        rect(g, x, 2, 3, 31, PAL.woodDark);
        rect(g, x, 2, 1, 31, PAL.wood);
      }
      rect(g, 2, 2, 24, 3, PAL.woodDark);
      rect(g, 2, 2, 24, 1, PAL.woodLight);
      for (let x = 6; x < 23; x += 2) rect(g, x, 5, 1, 14, PAL.cream);
      for (let y = 19; y < 27; y++) rect(g, 5, y, 18, 1, CLOTH_COLORS[Math.floor((y - 19) / 2) % 4]);
      rect(g, 2, 27, 24, 3, PAL.woodDark);
      rect(g, 2, 27, 24, 1, PAL.woodLight);
      rect(g, sx, 17, 6, 2, PAL.woodLight);
      px(g, sx + 2, 17, PAL.cream);
    }),
  );
}

export function buildYarnBasket() {
  return sprite(18, 13, (g) => {
    ellipse(g, 6, 5, 3, 3, CLOTH_COLORS[0]);
    ellipse(g, 11, 4, 3, 3, CLOTH_COLORS[2]);
    ellipse(g, 9, 6, 3, 2, CLOTH_COLORS[1]);
    rect(g, 2, 6, 14, 6, '#b8874f');
    for (let x = 3; x < 16; x += 3) rect(g, x, 6, 1, 6, '#9a6c3b');
    rect(g, 2, 6, 14, 1, '#cd9e63');
  });
}

export function buildDressForm() {
  return sprite(16, 30, (g) => {
    rect(g, 7, 20, 2, 7, PAL.woodDark);
    ellipse(g, 8, 27, 5, 1.5, PAL.woodDark);
    ellipse(g, 8, 3, 2, 1.5, PAL.cream);
    poly(
      g,
      [
        [4, 5],
        [12, 5],
        [11, 12],
        [14, 21],
        [2, 21],
        [5, 12],
      ],
      CLOTH_COLORS[0],
    );
    rect(g, 4, 5, 8, 1, shade(CLOTH_COLORS[0], 0.3));
    rect(g, 5, 12, 6, 1, PAL.gold);
    for (const [x, y] of [
      [4, 15],
      [11, 17],
      [8, 19],
    ])
      px(g, x, y, '#f0d6a0');
    px(g, 10, 8, '#dfe3ea');
  });
}

export function buildHideFrame() {
  return sprite(28, 32, (g) => {
    for (const x of [2, 23]) rect(g, x, 3, 3, 28, PAL.woodDark);
    rect(g, 2, 3, 24, 3, PAL.woodDark);
    rect(g, 2, 3, 24, 1, PAL.wood);
    rect(g, 2, 23, 24, 2, PAL.woodDark);
    const hide = [
      [7, 8],
      [14, 7],
      [21, 9],
      [20, 15],
      [21, 21],
      [14, 20],
      [7, 21],
      [8, 15],
    ];
    for (const [x, y] of hide) line(g, x, y, x < 14 ? 5 : x > 14 ? 23 : x, y < 14 ? 6 : 23, '#d8c8a0');
    poly(g, hide, '#c9a070');
    ellipse(g, 14, 14, 4, 3, '#d8b484');
    for (const [x, y] of [
      [10, 11],
      [17, 17],
      [12, 18],
    ])
      px(g, x, y, '#a8804f');
  });
}

// The dragon roost on the hermit's isle: a long thatched lean-to on carved posts, with a plank windbreak
// behind and straw strewn in front for the dragons to settle on. 120x76, ground point at the foot of the wall.
export function buildRoost() {
  return sprite(120, 76, (g) => {
    ellipse(g, 60, 66, 58, 9, PAL.hayDark);
    ellipse(g, 60, 65, 55, 7, PAL.hay);
    for (let i = 0; i < 40; i++) {
      const x = 8 + hash(i, 1, 71) * 104;
      const y = 60 + hash(i, 2, 71) * 10;
      line(g, x, y, x + 3 - hash(i, 3, 71) * 6, y - 1, i % 3 ? PAL.hayLight : PAL.hayDark);
    }
    // the windbreak of upright planks
    for (let x = 12; x < 108; x += 4) {
      rect(g, x, 26, 4, 36, (x / 4) % 2 ? PAL.wood : PAL.woodDark);
      px(g, x + 1, 30 + ((x * 7) % 20), PAL.woodDeep);
    }
    rect(g, 12, 58, 96, 4, PAL.woodDeep);
    // posts and beams
    for (const x of [8, 38, 78, 108]) {
      rect(g, x, 20, 5, 45, PAL.woodDark);
      rect(g, x + 1, 20, 2, 45, PAL.wood);
      rect(g, x - 1, 63, 7, 2, PAL.woodDeep);
    }
    rect(g, 4, 20, 112, 6, PAL.woodDark);
    rect(g, 4, 21, 112, 2, PAL.woodLight);
    rect(g, 10, 42, 100, 4, PAL.woodDark);
    rect(g, 10, 42, 100, 1, PAL.woodLight);
    // thatch
    poly(
      g,
      [
        [0, 22],
        [120, 22],
        [106, 3],
        [14, 3],
      ],
      PAL.hayDark,
    );
    poly(
      g,
      [
        [3, 20],
        [117, 20],
        [104, 5],
        [16, 5],
      ],
      PAL.hay,
    );
    for (let x = 8; x < 114; x += 5) line(g, x, 20, x + (60 - x) * 0.12, 6, PAL.hayDark);
    line(g, 14, 4, 106, 4, PAL.hayLight);
    // carved dragon heads on the beam ends
    for (const s of [-1, 1]) {
      const x = s < 0 ? 4 : 116;
      poly(
        g,
        [
          [x, 22],
          [x + s * 4, 14],
          [x + s * 9, 12],
          [x + s * 7, 17],
          [x + s * 3, 24],
        ],
        PAL.woodDark,
      );
      px(g, x + s * 6, 14, PAL.red);
    }
  });
}

// The dragon nursery on the hermit's isle: a low thatched shelter over two straw nests, with a painted egg on the
// sign. 76x50, ground point at the foot of the wall.
export function buildNursery() {
  return sprite(76, 50, (g) => {
    ellipse(g, 38, 44, 36, 5, PAL.hayDark);
    ellipse(g, 38, 43, 33, 4, PAL.hay);
    for (let i = 0; i < 24; i++) {
      const x = 6 + hash(i, 1, 72) * 64;
      const y = 40 + hash(i, 2, 72) * 7;
      line(g, x, y, x + 3 - hash(i, 3, 72) * 6, y - 1, i % 3 ? PAL.hayLight : PAL.hayDark);
    }
    for (let x = 8; x < 68; x += 4) {
      rect(g, x, 16, 4, 25, (x / 4) % 2 ? PAL.wood : PAL.woodDark);
      px(g, x + 1, 20 + ((x * 7) % 16), PAL.woodDeep);
    }
    rect(g, 8, 38, 60, 3, PAL.woodDeep);
    for (const x of [4, 67]) {
      rect(g, x, 14, 5, 29, PAL.woodDark);
      rect(g, x + 1, 14, 2, 29, PAL.wood);
    }
    rect(g, 2, 13, 72, 4, PAL.woodDark);
    rect(g, 2, 14, 72, 1, PAL.woodLight);
    poly(
      g,
      [
        [0, 15],
        [76, 15],
        [66, 1],
        [10, 1],
      ],
      PAL.hayDark,
    );
    poly(
      g,
      [
        [2, 13],
        [74, 13],
        [64, 3],
        [12, 3],
      ],
      PAL.hay,
    );
    for (let x = 6; x < 72; x += 5) line(g, x, 13, x + (38 - x) * 0.12, 4, PAL.hayDark);
    line(g, 12, 2, 64, 2, PAL.hayLight);
    // the sign with an egg painted on it
    rect(g, 31, 19, 14, 10, PAL.woodDeep);
    rect(g, 32, 20, 12, 8, PAL.woodLight);
    ellipse(g, 38, 24, 3, 3, '#6fb0a0');
    px(g, 37, 23, '#d8f0e8');
    px(g, 39, 25, '#3d7d70');
    for (const x of [22, 54]) {
      ellipse(g, x, 42, 9, 3, PAL.woodDark);
      ellipse(g, x, 41, 7, 2, PAL.hayLight);
      line(g, x - 8, 42, x - 4, 40, PAL.woodDeep);
      line(g, x + 4, 40, x + 8, 42, PAL.woodDeep);
    }
  });
}

// A wooden platter for the fish set out at the roost and the nursery; `drawPlateFish` piles them on.
export function buildFishPlate() {
  return sprite(30, 12, (g) => {
    ellipse(g, 15, 7, 14, 4.5, PAL.woodDeep);
    ellipse(g, 15, 6, 13, 3.5, PAL.woodDark);
    ellipse(g, 15, 6, 11, 2.5, PAL.wood);
    line(g, 7, 4, 21, 4, PAL.woodLight);
  });
}

// A drinking pool ringed with stones, its water glinting in a different place each frame. 40x20.
export function buildDragonPool(f) {
  return sprite(40, 20, (g) => {
    ellipse(g, 20, 11, 19, 8.5, PAL.rockDeep);
    ellipse(g, 20, 10, 18, 7.5, PAL.rockDark);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ellipse(g, 20 + Math.cos(a) * 16.5, 10 + Math.sin(a) * 6.5, 2.5, 1.6, i % 3 ? PAL.rock : PAL.rockLight);
    }
    ellipse(g, 20, 11, 14, 4.8, '#2f6aa8');
    ellipse(g, 19, 10.5, 12, 3.6, '#4a92d8');
    for (const [x, y, w] of [
      [10, 9, 4],
      [22, 12, 5],
      [16, 11, 3],
      [26, 9, 3],
    ].slice(f, f + 2))
      line(g, x, y, x + w, y, '#cfeaff');
  });
}

// A marker stake with a red rag tied round the top.
export function buildStake() {
  return sprite(8, 18, (g) => {
    rect(g, 3, 2, 2, 16, PAL.woodDark);
    rect(g, 3, 2, 1, 16, PAL.wood);
    poly(
      g,
      [
        [3, 15],
        [5, 15],
        [4, 18],
      ],
      PAL.woodDark,
    );
    rect(g, 2, 3, 4, 3, PAL.red);
    poly(
      g,
      [
        [5, 4],
        [8, 6],
        [7, 8],
        [5, 6],
      ],
      PAL.red,
    );
  });
}

export function buildVat() {
  return sprite(22, 15, (g) => {
    rect(g, 2, 5, 18, 8, PAL.woodDark);
    for (let x = 4; x < 20; x += 4) rect(g, x, 5, 1, 8, PAL.wood);
    rect(g, 2, 8, 18, 1, PAL.rockDark);
    ellipse(g, 11, 5, 9, 3, PAL.woodDeep);
    ellipse(g, 11, 5, 7, 2, '#6a5a2a');
    px(g, 8, 5, '#8a7a3a');
  });
}
