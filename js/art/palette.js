// The palette, and the helpers every drawing uses: making a sprite canvas, mirroring one, shields and stone blocks.

import { SHIP_TURNS, ellipse, glyph, hash, makeCanvas, outline, rect, shade } from '../game.js';

export const PAL = {
  grass: '#5da83b',
  grassLight: '#78c246',
  grassDark: '#47892d',
  grassTuft: '#94d653',
  path: '#8d7c64',
  stone: '#c4b393',
  stoneLight: '#dccfb0',
  stoneDark: '#a89676',
  wood: '#9b6334',
  woodLight: '#bd8148',
  woodDark: '#6a3d1d',
  woodDeep: '#4a2914',
  water: '#3889de',
  waterDeep: '#2a70cb',
  ocean: '#225db3',
  foam: '#e2f4ff',
  sand: '#e4cd8a',
  sandLight: '#f1dfa6',
  sandDark: '#cdb06c',
  rock: '#7d7c80',
  rockLight: '#a3a2a6',
  rockDark: '#5b5a60',
  rockDeep: '#3e3d45',
  dirt: '#b8874f',
  dirtLight: '#cd9e63',
  dirtDark: '#9a6c3b',
  hay: '#d8b04a',
  hayLight: '#efcf6a',
  hayDark: '#b38c33',
  roof: '#3d64b0',
  roofLight: '#5d88d2',
  roofDark: '#2a4785',
  roofDeep: '#1d3263',
  trim: '#e1a03c',
  trimDark: '#a8661e',
  trimLight: '#f7cd73',
  window: '#ffd36b',
  windowGlow: '#fff3b8',
  red: '#b3292d',
  blue: '#2f56a3',
  cream: '#efe4cc',
  gold: '#e8b54a',
  leaf: '#3d8a37',
  leafLight: '#5cae45',
  leafDark: '#2b6529',
  leafDeep: '#1e4a20',
  skin: '#f0c08a',
  snow: '#e6edf6',
  snowLight: '#ffffff',
  snowDark: '#c3d0e3',
  snowDeep: '#93a6c4',
  ash: '#4c4547',
  ashLight: '#625a5c',
  ashDark: '#363032',
  basalt: '#2a2527',
  lava: '#ff7a1a',
  lavaLight: '#ffd24a',
  lavaDark: '#c2340f',
  spring: '#4dbab2',
  springLight: '#8fe2d6',
  springDeep: '#2d8d8c',
  ice: '#bfe2f2',
  iceLight: '#e9f8ff',
  iceDark: '#8cc0da',
  jungle: '#2f7d3a',
  jungleLight: '#4fa648',
  jungleDark: '#1f5a2b',
  mud: '#5e5034',
  mudLight: '#74663f',
  mudDark: '#473b27',
  murk: '#2f4436',
  murkLight: '#4d6a4e',
  murkDark: '#263a2e',
};

export const EMBLEM = ['#.....#', '##...##', '.##.##.', '..###..', '...#...', '..#.#..'];

const JOLLY_ROGER = [
  '...#####...',
  '..#######..',
  '..#..#..#..',
  '..#######..',
  '...##.##...',
  '....###....',
  '##.......##',
  '..##...##..',
  '....###....',
  '..##...##..',
  '##.......##',
];

// The skull and crossbones on a pirate sail: full size on the broad views, and from behind (heading up) in shadow.
// Side on, the sail's nearly edge-on, so it's drawn small.
export function drawJollyRoger(g, view) {
  const bone = view === 'up' || SHIP_TURNS[view] < 0 ? '#a8a296' : '#ece6d6';
  const at = { side: [49, 25, 1], down: [21, 20, 2], up: [21, 20, 2], ne: [41, 22, 2], se: [41, 22, 2] }[view] || [
    41, 24, 2,
  ];
  glyph(g, JOLLY_ROGER, at[0], at[1], bone, at[2]);
}

export const SPR = {};

export function sprite(w, h, draw, outlined = true) {
  const c = makeCanvas(w, h);
  draw(c.getContext('2d'), w, h);
  return outlined ? outline(c) : c;
}

export function mirror(src) {
  const c = makeCanvas(src.width, src.height);
  const g = c.getContext('2d');
  g.translate(src.width, 0);
  g.scale(-1, 1);
  g.drawImage(src, 0, 0);
  return c;
}

export function drawShield(g, cx, cy, r, a, b) {
  ellipse(g, cx, cy, r, r, PAL.woodDeep);
  const ri = r - 1;
  for (let dy = -ri; dy <= ri; dy++) {
    const dx = Math.round(Math.sqrt(ri * ri - dy * dy));
    rect(g, cx - dx, cy + dy, dx, 1, dy < 0 ? a : b);
    rect(g, cx, cy + dy, dx + 1, 1, dy < 0 ? b : a);
  }
  rect(g, cx - 1, cy - 1, 2, 2, PAL.rockLight);
}

export function stoneBlocks(g, x, y, w, h, seed) {
  rect(g, x, y, w, h, PAL.rockDark);
  for (let yy = y, row = 0; yy < y + h; yy += 5, row++) {
    for (let xx = x - (row % 2 ? 4 : 0); xx < x + w; xx += 8) {
      const a = Math.max(xx, x);
      const b = Math.min(xx + 7, x + w);
      if (b <= a) continue;
      const r = hash(xx, yy, seed);
      const c = r < 0.35 ? PAL.rockLight : r < 0.7 ? PAL.rock : '#8d8c90';
      rect(g, a, yy, b - a, Math.min(4, y + h - yy), c);
      rect(g, a, yy, b - a, 1, shade(c, 0.18));
    }
  }
}
