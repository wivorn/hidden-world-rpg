// Painting the ground, tile by tile: each kind of ground, and the slanted borders where two kinds meet.

import {
  MAP_H,
  MAP_W,
  PAL,
  SHAPE,
  SHAPE_CORNER,
  SLOPE_VEC,
  T,
  TIERS,
  TILE,
  bedHeight,
  changedTo,
  elev,
  ellipse,
  faceTile,
  flowerColors,
  flowerOdds,
  hash,
  heightAt,
  inBounds,
  isLand,
  isMurk,
  isReef,
  isSolidTile,
  isWet,
  isle,
  ledgeTile,
  line,
  lipColors,
  makeCanvas,
  map,
  murk,
  nearlyDry,
  px,
  rect,
  reef,
  river,
  rockOf,
  seaDist,
  shade,
  sideStep,
  standsOn,
  tier,
  tierAt,
  tileAt,
  tileHeight,
  tileKind,
  tileLayers,
  tilePuddle,
  tileShape,
  tileSlope,
  tileSlopeDir,
  underPatch,
  usualGround,
  vnoise,
  woodNS,
} from '../game.js';

// Long wind ridges across the dune isle: a lit windward face, a shaded lee and a pale crest between them.
function onDunes(x, y) {
  const s = isle('speck');
  return ((x + 0.5 - s.x) / (s.rx + 4)) ** 2 + ((y + 0.5 - s.y) / (s.ry + 4)) ** 2 < 1;
}

function duneTile(g, x, y, X, Y) {
  for (let j = 0; j < 16; j++) {
    const wy = Y + j;
    let run = 0;
    let runC = null;
    for (let i = 0; i <= 16; i++) {
      let c = null;
      if (i < 16) {
        const wx = X + i;
        const p = wy * 0.09 + Math.sin(wx * 0.021) * 2.6 + Math.sin(wx * 0.006 + 1.3) * 5;
        const s = Math.sin(p);
        const lee = Math.cos(p) < 0;
        c = s > 0.93 ? '#f8ecc0' : lee && s > 0.1 ? PAL.sandDark : s < -0.6 ? '#d8bd78' : PAL.sand;
      }
      if (c !== runC) {
        if (runC) rect(g, X + i - run, wy, run, 1, runC);
        runC = c;
        run = 0;
      }
      run++;
    }
  }
  for (let i = 0; i < 6; i++)
    px(
      g,
      X + Math.floor(hash(x, y, 400 + i) * 16),
      Y + Math.floor(hash(x, y, 500 + i) * 16),
      hash(x, y, 600 + i) < 0.5 ? PAL.sandLight : PAL.sandDark,
    );
}

export const SCREE = ['#8f897f', '#aaa499', '#716b63'];

export function blendInto(g, x, y, X, Y, t, c) {
  for (const [dx, dy] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ]) {
    // a patch has ragged edges of its own (paintPatch)
    if (tileAt(x + dx, y + dy) !== t || underPatch((y + dy) * MAP_W + x + dx) !== undefined) continue;
    for (let i = 0; i < 16; i++) {
      const d = hash(x * 16 + i, y * 16 + dx * 3 + dy * 5, 14) < 0.5 ? 1 : 2;
      if (dy) rect(g, X + i, dy < 0 ? Y : Y + 16 - d, 1, d, c);
      else rect(g, dx < 0 ? X : X + 16 - d, Y + i, d, 1, c);
    }
  }
}
export const blendGrass = (g, x, y, X, Y) => blendInto(g, x, y, X, Y, T.GRASS, PAL.grass);

export function speckle(g, x, y, X, Y, base, light, dark, n = 14) {
  rect(g, X, Y, 16, 16, base);
  for (let i = 0; i < n; i++) {
    px(
      g,
      X + Math.floor(hash(x, y, 400 + i) * 16),
      Y + Math.floor(hash(x, y, 500 + i) * 16),
      hash(x, y, 600 + i) < 0.5 ? light : dark,
    );
  }
}

// Rocky edges where open ground meets water, and shade under cliffs and mountains.
export function rim(g, x, y, X, Y) {
  // mountain faces draw their own ends
  const edge = (dx) => {
    const t = tileAt(x + dx, y);
    return t === T.WATER || t === T.FALL || (t === T.CLIFF && !tierAt(x + dx, y));
  };
  const n = tileAt(x, y - 1);
  if (n === T.WATER || n === T.FALL) rect(g, X, Y, 16, 1, PAL.rockDark);
  if (edge(-1)) {
    rect(g, X, Y, 2, 16, PAL.rock);
    rect(g, X, Y, 1, 16, PAL.rockDark);
  }
  if (edge(1)) {
    rect(g, X + 14, Y, 2, 16, PAL.rock);
    rect(g, X + 15, Y, 1, 16, PAL.rockDark);
  }
  if ((n === T.CLIFF && !tierAt(x, y - 1)) || n === T.MOUNT) {
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(X, Y, 16, 4);
  }
}

function grassTile(g, x, y, X, Y) {
  speckle(g, x, y, X, Y, PAL.grass, PAL.grassLight, PAL.grassDark, 12);
  if (hash(x, y, 4) < 0.4) {
    const tx = X + 3 + Math.floor(hash(x, y, 5) * 10);
    const ty = Y + 4 + Math.floor(hash(x, y, 6) * 9);
    px(g, tx, ty, PAL.grassDark);
    px(g, tx - 1, ty - 1, PAL.grassTuft);
    px(g, tx + 1, ty - 1, PAL.grassTuft);
    px(g, tx, ty - 1, PAL.grassLight);
  }
  // mountain faces draw their own ends
  const edge = (dx) => {
    const t = tileAt(x + dx, y);
    return t === T.WATER || t === T.FALL || (t === T.CLIFF && !tierAt(x + dx, y));
  };
  const n = tileAt(x, y - 1);
  if (n === T.WATER || n === T.FALL) {
    rect(g, X, Y, 16, 1, PAL.rockDark);
    rect(g, X, Y + 1, 16, 1, PAL.grassDark);
  }
  if (edge(-1)) {
    rect(g, X, Y, 2, 16, PAL.rock);
    rect(g, X, Y, 1, 16, PAL.rockDark);
  }
  if (edge(1)) {
    rect(g, X + 14, Y, 2, 16, PAL.rock);
    rect(g, X + 15, Y, 1, 16, PAL.rockDark);
  }
  if ((n === T.CLIFF && !tierAt(x, y - 1)) || n === T.MOUNT) {
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(X, Y, 16, 4);
  }
}

function cobbleTile(g, x, y, X, Y) {
  rect(g, X, Y, 16, 16, PAL.path);
  for (let r = 0; r < 4; r++) {
    const yy = Y + r * 4;
    let xx = X - Math.floor(hash(x, y * 4 + r, 11) * 5);
    while (xx < X + 16) {
      const w = 4 + Math.floor(hash(xx, yy, 12) * 4);
      const a = Math.max(xx, X);
      const b = Math.min(xx + w - 1, X + 16);
      if (b > a) {
        const c = hash(xx, yy, 13);
        const col = c < 0.3 ? PAL.stoneLight : c < 0.75 ? PAL.stone : PAL.stoneDark;
        rect(g, a, yy, b - a, 3, col);
        rect(g, a, yy + 2, b - a, 1, shade(col, -0.12));
        px(g, a, yy, shade(col, 0.2));
      }
      xx += w;
    }
  }
  blendGrass(g, x, y, X, Y);
}

function waterTile(g, x, y, X, Y) {
  if (isMurk(x, y)) return murkTile(g, x, y, X, Y);
  const open = (t) => t === T.WATER || t === T.WOOD || t === T.STEP || t === T.FALL;
  const i = y * MAP_W + x;
  const d = waterShade(i);
  const near = d <= 1;
  const deep = d > 6;
  rect(g, X, Y, 16, 16, near ? PAL.water : deep ? PAL.ocean : PAL.waterDeep);
  if (d === 6 || d === 7) {
    g.fillStyle = d === 6 ? PAL.ocean : PAL.waterDeep;
    for (let yy = 0; yy < 16; yy++)
      for (let xx = (yy + d) % 2; xx < 16; xx += 2)
        if (hash(X + xx, Y + yy, 16) < 0.5) g.fillRect(X + xx, Y + yy, 1, 1);
  }
  for (let i = 0; i < 3; i++) {
    if (hash(x, y, 50 + i) < 0.5) {
      rect(
        g,
        X + Math.floor(hash(x, y, 60 + i) * 12),
        Y + Math.floor(hash(x, y, 70 + i) * 15),
        3 + (i === 0 ? 1 : 0),
        1,
        near ? '#55a2ea' : deep ? '#2a66bb' : '#3a84d8',
      );
    }
  }
  if (isReef(x, y)) {
    rect(g, X, Y, 16, 16, '#3f8fb0');
    g.fillStyle = '#5aa8b8';
    for (let yy = 0; yy < 16; yy++)
      for (let xx = yy % 2; xx < 16; xx += 2) if (hash(X + xx, Y + yy, 17) < 0.35) g.fillRect(X + xx, Y + yy, 1, 1);
  }
  const n = tileAt(x, y - 1);
  if (!open(n)) {
    rect(g, X, Y, 16, 1, PAL.foam);
    for (let i = 0; i < 16; i++) if (hash(X + i, Y, 15) < 0.5) px(g, X + i, Y + 1, '#a9d7f7');
  }
  if (!open(tileAt(x - 1, y))) rect(g, X, Y, 1, 16, '#a9d7f7');
  if (!open(tileAt(x + 1, y))) rect(g, X + 15, Y, 1, 16, '#a9d7f7');
  if (!open(tileAt(x, y + 1))) rect(g, X, Y + 15, 16, 1, '#a9d7f7');
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const a = TILE_LOOKS[tileAt(x + sx, y)]?.shore;
    if (!a || a !== TILE_LOOKS[tileAt(x, y + sy)]?.shore) continue;
    const c = a();
    [5, 3, 2, 1, 1].forEach((w, k) => {
      const yy = sy < 0 ? Y + k : Y + 15 - k;
      rect(g, sx < 0 ? X : X + 16 - w, yy, w, 1, c);
      px(g, sx < 0 ? X + w : X + 15 - w, yy, sy < 0 && k === 0 ? PAL.foam : '#a9d7f7');
    });
  }
  if (n === T.WOOD) {
    g.fillStyle = 'rgba(10,30,70,0.35)';
    g.fillRect(X, Y, 16, 4);
    rect(g, X + 2, Y, 3, 6, PAL.woodDeep);
    rect(g, X + 11, Y, 3, 6, PAL.woodDeep);
  }
}

// Still swamp water, dark with duckweed, and a line of shadow under the bank to the north.
function murkTile(g, x, y, X, Y) {
  rect(g, X, Y, 16, 16, PAL.murk);
  g.fillStyle = PAL.murkDark;
  for (let yy = 0; yy < 16; yy++)
    for (let xx = yy % 2; xx < 16; xx += 2) if (hash(X + xx, Y + yy, 2420) < 0.3) g.fillRect(X + xx, Y + yy, 1, 1);
  for (let i = 0; i < 6; i++) {
    if (hash(x, y, 2421 + i) < 0.55)
      px(
        g,
        X + Math.floor(hash(x, y, 2430 + i) * 16),
        Y + Math.floor(hash(x, y, 2440 + i) * 16),
        i % 2 ? '#7fa040' : '#9cbc52',
      );
  }
  if (hash(x, y, 2450) < 0.45)
    rect(g, X + 2 + Math.floor(hash(x, y, 2451) * 10), Y + 3 + Math.floor(hash(x, y, 2452) * 11), 3, 1, PAL.murkLight);
  if (tileAt(x, y - 1) !== T.WATER) rect(g, X, Y, 16, 1, '#2a2418');
}

// Swamp mud: dark and wet, with a puddle here and there catching the light and the odd tuft of sedge.
function mudTile(g, x, y, X, Y) {
  speckle(g, x, y, X, Y, PAL.mud, PAL.mudLight, PAL.mudDark, 18);
  if (hash(x, y, 2410) < 0.35) {
    const sx = X + 2 + Math.floor(hash(x, y, 2411) * 10);
    const sy = Y + 3 + Math.floor(hash(x, y, 2412) * 10);
    rect(g, sx, sy, 4, 2, PAL.mudDark);
    rect(g, sx + 1, sy, 2, 1, '#7d8a66');
  }
  // reeds grow in the swamp, not where dirt has been washed to mud
  const i = y * MAP_W + x;
  const washed = [i, i - 1, i + 1, i - MAP_W, i + MAP_W].some((j) => changedTo(j, T.MUD));
  if (!washed && hash(x, y, 2413) < 0.5) {
    const sx = X + 2 + Math.floor(hash(x, y, 2414) * 11);
    const sy = Y + 4 + Math.floor(hash(x, y, 2415) * 10);
    line(g, sx, sy, sx - 1, sy - 3, '#6f8a3a');
    line(g, sx + 1, sy, sx + 1, sy - 4, '#86a246');
    line(g, sx + 2, sy, sx + 3, sy - 2, '#6f8a3a');
  }
  blendInto(g, x, y, X, Y, T.JUNGLE, PAL.jungle);
}

function cliffTile(g, x, y, X, Y) {
  const up = tileAt(x, y - 1);
  const dark = up === T.ASH || tileAt(x, y - 2) === T.ASH;
  const [light, mid, low, deep] = dark
    ? ['#6a6163', PAL.ash, PAL.ashDark, PAL.basalt]
    : [PAL.rockLight, PAL.rock, PAL.rockDark, PAL.rockDeep];
  rect(g, X, Y, 16, 16, deep);
  for (let r = 0; r < 4; r++) {
    const yy = Y + r * 4;
    let xx = X - Math.floor(hash(x, y * 4 + r, 21) * 6);
    while (xx < X + 16) {
      const w = 5 + Math.floor(hash(xx, yy, 22) * 4);
      const a = Math.max(xx, X);
      const b = Math.min(xx + w - 1, X + 16);
      if (b > a) {
        const c = hash(xx, yy, 23);
        const col = c < 0.25 ? light : c < 0.7 ? mid : low;
        rect(g, a, yy, b - a, 3, col);
        rect(g, a, yy, b - a, 1, shade(col, 0.15));
      }
      xx += w;
    }
  }
  if (isLand(up)) {
    const [base, hi, lo] = (TILE_LOOKS[up]?.lip || grassLip)();
    rect(g, X, Y, 16, 3, base);
    rect(g, X, Y, 16, 1, hi);
    for (let i = 0; i < 16; i++) {
      if (hash(X + i, Y, 24) < 0.5) px(g, X + i, Y + 3, base);
      px(g, X + i, Y + (hash(X + i, Y, 24) < 0.5 ? 4 : 3), lo);
    }
  }
  if (tileAt(x, y + 1) !== T.CLIFF) {
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(X, Y + 13, 16, 3);
  }
  if (tileAt(x - 1, y) !== T.CLIFF) rect(g, X, Y, 1, 16, deep);
  if (tileAt(x + 1, y) !== T.CLIFF) rect(g, X + 15, Y, 1, 16, deep);
}

function stairsTile(g, x, y, X, Y) {
  rect(g, X, Y, 16, 16, PAL.rockDark);
  for (let k = 0; k < 4; k++) {
    rect(g, X, Y + k * 4, 16, 3, PAL.rockLight);
    rect(g, X, Y + k * 4, 16, 1, '#c6c5c9');
  }
  if (tileAt(x - 1, y) !== T.STAIRS) rect(g, X, Y, 2, 16, PAL.rockDeep);
  if (tileAt(x + 1, y) !== T.STAIRS) rect(g, X + 14, Y, 2, 16, PAL.rockDeep);
}

function woodTile(g, x, y, X, Y) {
  const ns = woodNS[y * MAP_W + x];
  rect(g, X, Y, 16, 16, PAL.woodDark);
  for (let k = 0; k < 4; k++) {
    const c = hash(x, y * 4 + k, 31) < 0.3 ? PAL.woodLight : PAL.wood;
    if (ns) {
      rect(g, X, Y + k * 4, 16, 3, c);
      px(g, X + 2, Y + k * 4 + 1, PAL.woodDeep);
      px(g, X + 13, Y + k * 4 + 1, PAL.woodDeep);
    } else {
      rect(g, X + k * 4, Y, 3, 16, c);
      px(g, X + k * 4 + 1, Y + 2, PAL.woodDeep);
      px(g, X + k * 4 + 1, Y + 13, PAL.woodDeep);
    }
  }
  const open = (t) => t === T.WATER || t === T.CLIFF;
  if (open(tileAt(x - 1, y))) rect(g, X, Y, 2, 16, PAL.woodDeep);
  if (open(tileAt(x + 1, y))) rect(g, X + 14, Y, 2, 16, PAL.woodDeep);
  if (open(tileAt(x, y - 1))) rect(g, X, Y, 16, 2, PAL.woodDeep);
  if (open(tileAt(x, y + 1))) rect(g, X, Y + 13, 16, 3, PAL.woodDeep);
}

export function screeTile(g, x, y, X, Y) {
  speckle(g, x, y, X, Y, SCREE[0], SCREE[1], SCREE[2], 18);
  for (let i = 0; i < 2; i++) {
    if (hash(x, y, 830 + i) >= 0.45) continue;
    const sx = X + 2 + Math.floor(hash(x, y, 832 + i) * 10);
    const sy = Y + 2 + Math.floor(hash(x, y, 834 + i) * 11);
    rect(g, sx, sy, 3, 2, PAL.rockLight);
    rect(g, sx, sy + 2, 3, 1, PAL.rockDeep);
  }
  blendGrass(g, x, y, X, Y);
  blendInto(g, x, y, X, Y, T.SNOW, PAL.snow);
  rim(g, x, y, X, Y);
}

function snowTile(g, x, y, X, Y) {
  speckle(g, x, y, X, Y, PAL.snow, PAL.snowLight, PAL.snowDark, 9);
  if (hash(x, y, 840) < 0.35) {
    const sx = X + 2 + Math.floor(hash(x, y, 841) * 9);
    const sy = Y + 3 + Math.floor(hash(x, y, 842) * 11);
    rect(g, sx, sy, 5, 1, PAL.snowDark);
    rect(g, sx + 1, sy - 1, 3, 1, PAL.snowLight);
  }
  rim(g, x, y, X, Y);
}

function iceTile(g, x, y, X, Y) {
  rect(g, X, Y, 16, 16, PAL.ice);
  for (let i = 0; i < 2; i++) {
    if (hash(x, y, 850 + i) >= 0.6) continue;
    const sx = X + 1 + Math.floor(hash(x, y, 852 + i) * 10);
    const sy = Y + 1 + Math.floor(hash(x, y, 854 + i) * 10);
    line(g, sx, sy + 4, sx + 4, sy, PAL.iceLight);
  }
  if (hash(x, y, 856) < 0.3) {
    const sy = Y + 4 + Math.floor(hash(x, y, 857) * 8);
    line(g, X + 2, sy, X + 7, sy + 2, PAL.iceDark);
    line(g, X + 7, sy + 2, X + 13, sy + 1, PAL.iceDark);
  }
  blendInto(g, x, y, X, Y, T.SNOW, PAL.snow);
}

// A round hole chopped through lake ice: a ragged white lip, dark water, and chips of ice heaped round it.
function holeTile(g, x, y, X, Y) {
  iceTile(g, x, y, X, Y);
  ellipse(g, X + 8, Y + 8.5, 6.5, 5.5, PAL.iceLight);
  ellipse(g, X + 8, Y + 8.5, 5, 4, '#2a5a7a');
  ellipse(g, X + 8, Y + 9.5, 4, 2.8, '#173a56');
  rect(g, X + 4, Y + 6, 8, 1, '#4a86a8');
  line(g, X + 6, Y + 11, X + 9, Y + 11, '#3a7296');
  for (let i = 0; i < 5; i++) {
    const a = hash(x, y, 1500 + i) * Math.PI * 2;
    px(g, X + 8 + Math.round(Math.cos(a) * 7), Y + 9 + Math.round(Math.sin(a) * 6), i % 2 ? '#ffffff' : PAL.iceDark);
  }
}

function mountTile(g, x, y, X, Y) {
  const e = elev[y * MAP_W + x];
  const dark = e === 255;
  const [lit, mid, shd, deep] = dark
    ? ['#6a6163', PAL.ash, PAL.ashDark, PAL.basalt]
    : [PAL.rockLight, PAL.rock, PAL.rockDark, PAL.rockDeep];
  rect(g, X, Y, 16, 16, mid);
  for (let k = 0; k < 7; k++) {
    const fx = X + Math.floor(hash(x, y, 900 + k) * 13);
    const fy = Y + Math.floor(hash(x, y, 910 + k) * 12);
    const h = 3 + Math.floor(hash(x, y, 920 + k) * 4);
    rect(g, fx, fy, 2, h, lit);
    rect(g, fx + 2, fy + 1, 1, h - 1, deep);
    px(g, fx, fy + h, shd);
  }
  if (!dark && e >= 3) {
    const n = Math.min(10, (e - 2) * 3);
    for (let k = 0; k < n; k++) {
      const sx = X + Math.floor(hash(x, y, 930 + k) * 12);
      const sy = Y + 1 + Math.floor(hash(x, y, 940 + k) * 13);
      const w = 3 + Math.floor(hash(x, y, 950 + k) * 4);
      rect(g, sx, sy, w, 2, PAL.snow);
      rect(g, sx, sy, w - 1, 1, PAL.snowLight);
    }
  }
  if (tileAt(x, y + 1) !== T.MOUNT) {
    for (let k = 0; k < 4; k++) {
      const fx = X + k * 4 + Math.floor(hash(x, y, 960 + k) * 2);
      rect(g, fx, Y + 9 + Math.floor(hash(x, y, 965 + k) * 3), 3, 5, shd);
    }
    rect(g, X, Y + 14, 16, 2, deep);
  }
  if (tileAt(x, y - 1) !== T.MOUNT) rect(g, X, Y, 16, 1, lit);
  if (tileAt(x - 1, y) !== T.MOUNT) rect(g, X, Y, 1, 16, deep);
  if (tileAt(x + 1, y) !== T.MOUNT) rect(g, X + 15, Y, 1, 16, deep);
}

// Warm pools get deeper away from their rims, shading off smoothly across tiles.
const springDeep = (x, y) => {
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) if (tileAt(x + dx, y + dy) !== T.SPRING) return false;
  return true;
};

function springTile(g, x, y, X, Y) {
  const deep = springDeep(x, y);
  rect(g, X, Y, 16, 16, deep ? shade(PAL.spring, -0.14) : PAL.spring);
  if (deep) {
    g.fillStyle = PAL.spring;
    for (const [dx, dy] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ]) {
      if (springDeep(x + dx, y + dy)) continue;
      for (let i = 0; i < 16; i++) {
        const d = 2 + Math.floor(hash(x * 16 + i, y * 16 + dx * 3 + dy * 5, 26) * 4);
        if (dy) g.fillRect(X + i, dy < 0 ? Y : Y + 16 - d, 1, d);
        else g.fillRect(dx < 0 ? X : X + 16 - d, Y + i, d, 1);
      }
    }
  }
  for (let i = 0; i < 3; i++) {
    if (hash(x, y, 860 + i) < 0.55)
      rect(
        g,
        X + 1 + Math.floor(hash(x, y, 863 + i) * 11),
        Y + 2 + Math.floor(hash(x, y, 866 + i) * 12),
        3,
        1,
        PAL.springLight,
      );
  }
  const lip = '#cfc6b6';
  if (tileAt(x, y - 1) !== T.SPRING) {
    g.fillStyle = 'rgba(20,60,60,0.35)';
    g.fillRect(X, Y, 16, 3);
    rect(g, X, Y, 16, 1, '#e2dacb');
  }
  if (tileAt(x - 1, y) !== T.SPRING) {
    rect(g, X, Y, 2, 16, lip);
    rect(g, X + 2, Y, 1, 16, PAL.springDeep);
  }
  if (tileAt(x + 1, y) !== T.SPRING) {
    rect(g, X + 14, Y, 2, 16, lip);
    rect(g, X + 13, Y, 1, 16, PAL.springDeep);
  }
  if (tileAt(x, y + 1) !== T.SPRING) {
    rect(g, X, Y + 14, 16, 2, '#b8ae9c');
    rect(g, X, Y + 13, 16, 1, PAL.springLight);
  }
}

function ashTile(g, x, y, X, Y) {
  speckle(g, x, y, X, Y, PAL.ash, PAL.ashLight, PAL.ashDark, 16);
  if (hash(x, y, 870) < 0.07)
    px(g, X + 3 + Math.floor(hash(x, y, 871) * 10), Y + 3 + Math.floor(hash(x, y, 872) * 10), PAL.lava);
  if (hash(x, y, 873) < 0.25) {
    const sx = X + 2 + Math.floor(hash(x, y, 874) * 8);
    const sy = Y + 3 + Math.floor(hash(x, y, 875) * 9);
    line(g, sx, sy, sx + 3, sy + 2, PAL.basalt);
    line(g, sx + 3, sy + 2, sx + 6, sy + 1, PAL.basalt);
  }
  rim(g, x, y, X, Y);
}

// Burnt grass: black earth, a few grey flecks of ash and charred stalks.
function scorchedTile(g, x, y, X, Y) {
  speckle(g, x, y, X, Y, '#3b312a', '#4c4037', '#271f1a', 18);
  for (let i = 0; i < 3; i++)
    px(g, X + Math.floor(hash(x, y, 880 + i) * 16), Y + Math.floor(hash(x, y, 884 + i) * 16), '#7c736b');
  for (let i = 0; i < 2; i++) {
    const sx = X + 2 + Math.floor(hash(x, y, 888 + i) * 12);
    const sy = Y + 5 + Math.floor(hash(x, y, 890 + i) * 10);
    line(g, sx, sy, sx + (hash(x, y, 892 + i) < 0.5 ? -1 : 1), sy - 3, '#17110e');
  }
  rim(g, x, y, X, Y);
}

// Lava skinned over with black rock, still glowing through the cracks.
function crustTile(g, x, y, X, Y) {
  speckle(g, x, y, X, Y, '#352b2c', '#4a3d3d', PAL.basalt, 18);
  let cx = X + Math.floor(hash(x, y, 895) * 8);
  let cy = Y + 2 + Math.floor(hash(x, y, 896) * 12);
  for (let i = 0; i < 3; i++) {
    const nx = Math.min(X + 15, cx + 2 + Math.floor(hash(x, y, 897 + i) * 4));
    const ny = Math.max(Y, Math.min(Y + 15, cy + Math.round((hash(x, y, 901 + i) - 0.5) * 7)));
    line(g, cx, cy, nx, ny, PAL.lavaDark);
    px(g, nx, ny, PAL.lava);
    [cx, cy] = [nx, ny];
  }
}

// A boulder lying in the water: a dry flat top, dark and wet round the foot.
function stepTile(g, x, y, X, Y) {
  speckle(g, x, y, X, Y, PAL.rock, PAL.rockLight, PAL.rockDark, 16);
  rect(g, X, Y + 11, 16, 5, PAL.rockDeep);
  rect(g, X, Y + 10, 16, 1, PAL.rockDark);
}

export function lavaTile(g, x, y, X, Y) {
  rect(g, X, Y, 16, 16, PAL.lavaDark);
  for (let i = 0; i < 4; i++) {
    ellipse(
      g,
      X + 3 + Math.floor(hash(x, y, 880 + i) * 10),
      Y + 3 + Math.floor(hash(x, y, 884 + i) * 10),
      3,
      2,
      PAL.lava,
    );
  }
  for (let i = 0; i < 2; i++)
    rect(
      g,
      X + 2 + Math.floor(hash(x, y, 888 + i) * 10),
      Y + 2 + Math.floor(hash(x, y, 890 + i) * 12),
      3,
      1,
      PAL.lavaLight,
    );
  // crusted-over lava beside it is still lava underneath, and gets no rim
  const crust = (dx, dy) => !inBounds(x + dx, y + dy) || usualGround((y + dy) * MAP_W + x + dx) !== T.LAVA;
  if (crust(0, -1)) {
    rect(g, X, Y, 16, 2, PAL.basalt);
    rect(g, X, Y + 2, 16, 1, PAL.lavaDark);
  }
  if (crust(0, 1)) rect(g, X, Y + 14, 16, 2, PAL.basalt);
  if (crust(-1, 0)) rect(g, X, Y, 2, 16, PAL.basalt);
  if (crust(1, 0)) rect(g, X + 14, Y, 2, 16, PAL.basalt);
}

function jungleTile(g, x, y, X, Y) {
  speckle(g, x, y, X, Y, PAL.jungle, PAL.jungleLight, PAL.jungleDark, 16);
  for (let i = 0; i < 2; i++) {
    if (hash(x, y, 890 + i) >= 0.5) continue;
    const sx = X + 2 + Math.floor(hash(x, y, 892 + i) * 11);
    const sy = Y + 3 + Math.floor(hash(x, y, 894 + i) * 10);
    line(g, sx, sy + 2, sx + 2, sy, PAL.jungleLight);
    line(g, sx + 2, sy, sx + 3, sy + 2, PAL.jungleDark);
  }
  if (hash(x, y, 896) < 0.06) {
    const fx = X + 4 + Math.floor(hash(x, y, 897) * 8);
    const fy = Y + 4 + Math.floor(hash(x, y, 898) * 8);
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ])
      px(g, fx + dx, fy + dy, '#ff6a8a');
    px(g, fx, fy, '#ffe680');
  }
  rim(g, x, y, X, Y);
}

function fieldTile(g, x, y, X, Y) {
  speckle(g, x, y, X, Y, PAL.dirtDark, PAL.dirt, '#84592f', 8);
  for (let r = 0; r < 4; r++) {
    const yy = Y + 1 + r * 4;
    rect(g, X, yy + 2, 16, 1, '#7a5230');
    for (let k = 0; k < 4; k++) {
      const sx = X + 1 + k * 4 + (r % 2) * 2;
      if (hash(x * 4 + k, y * 4 + r, 876) < 0.15) continue;
      px(g, sx, yy, PAL.grassLight);
      px(g, sx, yy + 1, PAL.grass);
      px(g, sx + 1, yy, PAL.grassDark);
    }
  }
  blendGrass(g, x, y, X, Y);
}

export function decorTile(g, x, y, X, Y) {
  if (tileAt(x, y) !== T.GRASS) return;
  for (const [dx, dy] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ])
    if (tileAt(x + dx, y + dy) !== T.GRASS) return;
  if (hash(x, y, 700) < flowerOdds()) {
    const colors = flowerColors();
    const col = colors[Math.floor(hash(x, y, 701) * colors.length)];
    const n = 3 + Math.floor(hash(x, y, 702) * 3);
    for (let i = 0; i < n; i++) {
      const fx = X + 3 + Math.floor(hash(x, y, 710 + i) * 10);
      const fy = Y + 3 + Math.floor(hash(x, y, 720 + i) * 10);
      px(g, fx, fy + 2, PAL.grassDark);
      px(g, fx - 1, fy, col);
      px(g, fx + 1, fy, col);
      px(g, fx, fy - 1, col);
      px(g, fx, fy + 1, col);
      px(g, fx, fy, col === '#f7d046' ? '#c0582a' : '#ffe680');
    }
  } else if (hash(x, y, 703) < 0.03) {
    const sx = X + 4 + Math.floor(hash(x, y, 704) * 8);
    const sy = Y + 4 + Math.floor(hash(x, y, 705) * 8);
    rect(g, sx, sy, 3, 2, PAL.rock);
    px(g, sx, sy, PAL.rockLight);
  }
}

// ---------- split tiles ----------

// Where two kinds of ground meet in a step, the tile on the step's corner is split along its diagonal and takes the
// other kind in the half towards it, so the border runs at a slant instead of in square steps. Ground on another
// ledge is another kind, and so is water of another depth. Along a run of steps the tiles on both sides could each
// take the other's corner; the higher kind wins there, so the run makes one straight slant. Planks, stairs,
// waterfalls and garden patches keep their square edges.
const LEDGE_SHADE = ['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.2)', 'rgba(0,0,0,0.1)'];

const waterShade = (i) => (river[i] ? 3 : seaDist[i]);

// How water looks by its depth: reef, shore, shallows, the two rows dithered into the deep, and the deep.
function waterBand(i) {
  if (reef[i]) return 5;
  const d = waterShade(i);
  return d <= 1 ? 4 : d < 6 ? 3 : d === 6 ? 2 : d === 7 ? 1 : 0;
}

// The kind of ground on tile (x, y), higher kinds winning; 0 for one that never splits. A burnt or muddy patch on it
// doesn't count: it has edges of its own (paintPatch), and the borders round it stay where they were.
function kindAt(x, y) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return 0;
  const i = y * MAP_W + x;
  const t = usualGround(i);
  const r = TILE_LOOKS[t]?.rank;
  if (!r) return 0;
  const lvl = isLand(t) ? tileHeight[i] : tier[i];
  return r * 64 + lvl * 8 + (t === T.WATER ? waterBand(i) : 0);
}

// The kind tile (x, y), of kind `a`, could take in its (sx, sy) corner: the kind along both sides of the corner, so
// long as neither far side is that kind too. Across the corner it mustn't be `a` again, or the split would cut it off
// from there. 0 for none.
function splitInto(x, y, a, sx, sy) {
  const b = kindAt(x + sx, y);
  if (!b || b === a || kindAt(x, y + sy) !== b || kindAt(x + sx, y + sy) === a) return 0;
  return kindAt(x - sx, y) === b || kindAt(x, y - sy) === b ? 0 : b;
}

// Explicit tile shape compilation: populates `tileShape` (1 byte/tile) from terrain & height boundaries and compiles
// downhill `tileSlopeDir` (Direction8) for sloped tiles. Manually authored tiles (SHAPE.MANUAL) are preserved.
let shapesReady = false;

function compileTileShape(x, y) {
  const idx = y * MAP_W + x;
  if (tileShape[idx] & SHAPE.MANUAL) return;
  const a = kindAt(x, y);
  let shape = SHAPE.FLAT;
  if (a) {
    for (let c = 1; c <= 4; c++) {
      const [sx, sy] = SHAPE_CORNER[c];
      const b = splitInto(x, y, a, sx, sy);
      if (b && (b > a || (!splitInto(x + sx, y, b, -sx, -sy) && !splitInto(x, y + sy, b, -sx, -sy)))) {
        shape = c;
        const oi = y * MAP_W + (x + sx);
        const h1 = tileHeight[idx];
        const h2 = tileHeight[oi];
        if (h1 !== h2) {
          const hiIdx = h1 > h2 ? idx : oi;
          const sloped = Math.abs(h1 - h2) === 1 && (tileSlope[hiIdx] === 1 || tileSlopeDir[hiIdx] > 0);
          shape |= sloped ? SHAPE.SLOPE : SHAPE.CLIFF;
        }
        break;
      }
    }
  }
  tileShape[idx] = shape;
}

function dir8FromVec(vx, vy) {
  if (!vx && !vy) return 0;
  let best = 0;
  let bestDot = -Infinity;
  for (let d = 1; d <= 8; d++) {
    const [dx, dy] = SLOPE_VEC[d];
    const dot = vx * dx + vy * dy;
    if (dot > bestDot) {
      bestDot = dot;
      best = d;
    }
  }
  return best;
}

function compileSlopeDirs() {
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const i = y * MAP_W + x;
      if (tileSlope[i] !== 1 || tileSlopeDir[i] > 0) continue;
      const h = tileHeight[i];
      let gx = 0;
      let gy = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (!inBounds(nx, ny)) continue;
          const j = ny * MAP_W + nx;
          if (standsOn(map[j]) && tileHeight[j] < h) {
            const w = dx && dy ? Math.SQRT1_2 : 1;
            gx += dx * w;
            gy += dy * w;
          }
        }
      }
      if (gx || gy) tileSlopeDir[i] = dir8FromVec(gx, gy);
    }
  }
  // Propagate downhill gradient one pass into interior slope tiles with no direct lower neighbor.
  const next = new Map();
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const i = y * MAP_W + x;
      if (tileSlope[i] !== 1 || tileSlopeDir[i] > 0) continue;
      let gx = 0;
      let gy = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (!inBounds(nx, ny)) continue;
          const d = tileSlopeDir[ny * MAP_W + nx];
          if (d) {
            gx += SLOPE_VEC[d][0];
            gy += SLOPE_VEC[d][1];
          }
        }
      }
      if (gx || gy) next.set(i, dir8FromVec(gx, gy));
    }
  }
  for (const [i, d] of next) tileSlopeDir[i] = d;
}

export function compileShapes(x0 = 0, y0 = 0, x1 = MAP_W - 1, y1 = MAP_H - 1) {
  const full = x0 === 0 && y0 === 0 && x1 === MAP_W - 1 && y1 === MAP_H - 1;
  if (full) compileSlopeDirs();
  const ax0 = Math.max(0, x0);
  const ay0 = Math.max(0, y0);
  const ax1 = Math.min(MAP_W - 1, x1);
  const ay1 = Math.min(MAP_H - 1, y1);
  for (let y = ay0; y <= ay1; y++) for (let x = ax0; x <= ax1; x++) compileTileShape(x, y);
  shapesReady = true;
}

export function invalidateShape(tx, ty) {
  if (!shapesReady) return;
  if (tx === undefined) {
    compileShapes();
    return;
  }
  compileShapes(tx - 2, ty - 2, tx + 2, ty + 2);
}

// The corner tile (x, y) is split off in, or null when it's whole: `t` is the tile there, (x, y) a tile whose
// ground it has alongside, and `shape` its compiled tileShape byte.
export function splitAt(x, y) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return null;
  const shape = tileShape[y * MAP_W + x];
  const c = shape & 7;
  if (!c) return null;
  const [sx, sy] = SHAPE_CORNER[c];
  return { t: tileAt(x + sx, y), x: x + sx, y, sx, sy, shape };
}

// Whether tile (x, y) is split between two different tiles, not just two depths of water or two ledges.
export function mixedAt(x, y) {
  const s = splitAt(x, y);
  return !!s && s.t !== tileAt(x, y);
}

// How far the pixel at (i, j) in a split tile lies from its split-off corner, in pixels across plus down; the
// corner's half is everything under 15.
const splitReach = (s, i, j) => (s.sx < 0 ? i : 15 - i) + (s.sy < 0 ? j : 15 - j);

// Continuous world-coordinate terrain query (always split-aware). `bed` uses BED_UNIT (8) sub-units per integer
// tileHeight so future digging/water layers plug in without changing callers.
export function terrainAt(x, y) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (!inBounds(tx, ty)) {
    return { tx, ty, tile: T.WATER, height: 0, bed: 0, slopeDir: 0, wet: true, solid: true, standsOn: false };
  }
  const s = splitAt(tx, ty);
  const useOff = !!(s && splitReach(s, Math.floor(x) - tx * TILE, Math.floor(y) - ty * TILE) < 15);
  const sx = useOff ? s.x : tx;
  const sy = useOff ? s.y : ty;
  const i = sy * MAP_W + sx;
  const tile = map[i];
  const height = tileHeight[i];
  return {
    tx: sx,
    ty: sy,
    tile,
    height,
    bed: bedHeight(i),
    slopeDir: tileSlopeDir[i],
    wet: isWet(tile),
    solid: isSolidTile(tile),
    standsOn: standsOn(tile),
  };
}

// Unified box sampler over all tiles (and split halves) reached by [x0, y0, x1, y1], in sub-tier `bed` units.
export function terrainSpan(x0, y0, x1, y1) {
  const [tx0, ty0, tx1, ty1] = [
    Math.floor(x0 / TILE),
    Math.floor(y0 / TILE),
    Math.floor((x1 - 0.001) / TILE),
    Math.floor((y1 - 0.001) / TILE),
  ];
  let lo = Infinity;
  let hi = -Infinity;
  let wetHi = -1;
  let maxRampBed = -1;
  let maxShoreBed = -1;
  let stairs = false;
  let deck = false;
  const reach = (x, y) => {
    if (!inBounds(x, y)) return;
    const i = y * MAP_W + x;
    const t = map[i];
    const b = bedHeight(i);
    if (isWet(t)) wetHi = Math.max(wetHi, b);
    if (!standsOn(t)) return;
    lo = Math.min(lo, b);
    hi = Math.max(hi, b);
    if (t === T.STAIRS) stairs = true;
    if (t === T.WOOD) deck = true;
    if (tileSlope[i] === 1 || tileSlopeDir[i] > 0) maxRampBed = Math.max(maxRampBed, b);
    if (tileKind(t).slopes) maxShoreBed = Math.max(maxShoreBed, b);
  };
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const s = splitAt(tx, ty);
      const [own, off] = s ? halvesReached(s, tx, ty, x0, y0, x1, y1) : [true, false];
      if (own) reach(tx, ty);
      if (off) reach(s.x, s.y);
    }
  }
  return { lo, hi, wetHi, maxRampBed, maxShoreBed, stairs, deck };
}

// The kind of tile at a point, minding which half of a split tile it's in.
export function groundAt(x, y) {
  return terrainAt(x, y).tile;
}

// The elevation level at a point, minding which half of a split tile it's in.
export function elevationAt(x, y) {
  return terrainAt(x, y).height;
}

// Which halves of split tile (tx, ty) the box from (x0, y0) to (x1, y1) reaches: [its own, the corner's].
export function halvesReached(s, tx, ty, x0, y0, x1, y1) {
  const X = tx * TILE;
  const Y = ty * TILE;
  const i0 = Math.max(0, Math.floor(x0) - X);
  const i1 = Math.min(15, Math.ceil(x1) - 1 - X);
  const j0 = Math.max(0, Math.floor(y0) - Y);
  const j1 = Math.min(15, Math.ceil(y1) - 1 - Y);
  if (i0 > i1 || j0 > j1) return [false, false];
  const near = splitReach(s, s.sx < 0 ? i0 : i1, s.sy < 0 ? j0 : j1);
  const far = splitReach(s, s.sx < 0 ? i1 : i0, s.sy < 0 ? j1 : j0);
  return [far >= 15, near < 15];
}

// Whether the box from (x0, y0) to (x1, y1) reaches ground on tile (tx, ty) that `stops(tile, x, y)` it, minding
// which halves of a split tile it reaches into.
export function tileStops(tx, ty, x0, y0, x1, y1, stops) {
  if (x1 <= tx * TILE || x0 >= (tx + 1) * TILE || y1 <= ty * TILE || y0 >= (ty + 1) * TILE) return false;
  const own = stops(tileAt(tx, ty), tx, ty);
  const s = splitAt(tx, ty);
  if (!s) return own;
  const off = stops(s.t, s.x, s.y);
  if (own === off) return own;
  const [a, b] = halvesReached(s, tx, ty, x0, y0, x1, y1);
  return (a && own) || (b && off);
}

// The line tile `t`, with the ground of tile (x, y), draws along its side of a split where it meets `o`, with the
// ground of (ox, oy), outermost first. `north` when its half lies above the other.
function seamOf(t, x, y, o, ox, oy, north) {
  const k = tierAt(x, y);
  const ok = tierAt(ox, oy);
  if (t === T.WATER && isMurk(x, y)) return o === T.WATER ? null : [north ? '#2a2418' : PAL.murkLight];
  if (t === T.WATER) return o === T.WATER ? null : [north ? '#a9d7f7' : PAL.foam];
  if (t === T.LAVA) return [PAL.basalt, PAL.basalt];
  if (t === T.SPRING) return north ? ['#b8ae9c', '#b8ae9c', PAL.springLight] : ['#e2dacb', '#cfc6b6', PAL.springDeep];
  if (t === T.MOUNT) {
    const dark = elev[y * MAP_W + x] === 255;
    return north
      ? [dark ? PAL.basalt : PAL.rockDeep, dark ? PAL.ashDark : PAL.rockDark]
      : [dark ? '#6a6163' : PAL.rockLight];
  }
  if (t === T.CLIFF) {
    if (north || !isLand(o)) return [k ? rockOf(k).deep : o === T.ASH ? PAL.basalt : PAL.rockDeep];
    const [base, hi, lo] = k ? lipColors(o, ok) : (TILE_LOOKS[o]?.lip || grassLip)();
    return [hi, base, base, lo];
  }
  if (!isLand(t) || !(isLand(o) || o === T.WATER)) return null;
  if (o === T.WATER) return TILE_LOOKS[t]?.rim ? (north ? [PAL.rockDark] : [PAL.rockDark, PAL.rock]) : null;
  if (t === T.STAIRS || o === T.STAIRS) return null;
  const h = heightAt(x, y);
  const oh = heightAt(ox, oy);
  if (Math.abs(h - oh) === 1 && tileSlope[(oh > h ? oy : y) * MAP_W + (oh > h ? ox : x)] === 1) return null;
  if (oh > h) return LEDGE_SHADE;
  if (oh < h) return [rockOf(k).deep, shade(rockOf(k).lit, 0.1)];
  return null;
}

// Gives tile i everything the painters know of tile j, until the function it returns is called.
function borrow(i, j) {
  const all = [...tileLayers, tier, seaDist, river, elev, reef, murk];
  const was = all.map((a) => a[i]);
  for (const a of all) a[i] = a[j];
  return () => {
    all.forEach((a, n) => {
      a[i] = was[n];
    });
  };
}

// A patch's edge: how far short of the side it stops at least, how much further it wanders, and how round its corners.
const PATCH_INSET = 0.5;
const PATCH_RAG = 4;
const PATCH_ROUND = 6;

let splitCanvas = null;

// Paints the corner's ground over its half of a split tile, then the seam between the halves. Without a seam to
// draw, the border is roughed up a pixel here and there.
function paintSplit(g, x, y, X, Y, s) {
  splitCanvas ||= makeCanvas(TILE, TILE);
  const sg = splitCanvas.getContext('2d');
  sg.setTransform(1, 0, 0, 1, -X, -Y);
  const giveBack = borrow(y * MAP_W + x, s.y * MAP_W + s.x);
  paintGround(sg, x, y, X, Y);
  giveBack();
  const a = tileAt(x, y);
  const sa = seamOf(a, x, y, s.t, s.x, s.y, s.sy > 0);
  const sb = seamOf(s.t, s.x, s.y, a, x, y, s.sy < 0);
  const rough = !sa && !sb;
  for (let j = 0; j < TILE; j++) {
    const w = Math.min(TILE, 15 - (s.sy < 0 ? j : 15 - j) + (rough && hash(X, Y + j, 27) < 0.5 ? 1 : 0));
    if (w <= 0) continue;
    const sx = s.sx < 0 ? 0 : TILE - w;
    g.drawImage(splitCanvas, sx, j, w, 1, X + sx, Y + j, w, 1);
  }
  const seam = (k, c) => {
    for (let j = 0; j < TILE; j++) {
      const u = k - (s.sy < 0 ? j : 15 - j);
      if (u >= 0 && u < TILE) px(g, s.sx < 0 ? X + u : X + 15 - u, Y + j, c);
    }
  };
  sb?.forEach((c, n) => seam(14 - n, c));
  sa?.forEach((c, n) => seam(15 + n, c));
}

export function groundTile(g, x, y) {
  const X = x * TILE;
  const Y = y * TILE;
  const i = y * MAP_W + x;
  const s = splitAt(x, y);
  // a neighbour split towards this tile has this tile's ground all along the side they share, so it's painted as that
  const lent = [];
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    const n = splitAt(x + dx, y + dy);
    if (n && (dx ? n.sx === -dx : n.sy === -dy)) lent.push(i + dy * MAP_W + dx);
  }
  const giveBack = lent.map((j) => borrow(j, i));
  const under = underPatch(i);
  if (under === undefined) paintGround(g, x, y, X, Y);
  else paintPatch(g, x, y, X, Y, under);
  if (s) paintSplit(g, x, y, X, Y, s);
  for (const f of giveBack.reverse()) f();
  if (tilePuddle[i]) paintPuddle(g, x, y, X, Y);
}

let patchCanvas = null;

// Which pixels of the tile at (X, Y) a patch covers, as a function of the pixel: all of them, but that it stops raggedly
// `inset` px or more short of each `bare` side (north, south, west, east), and rounds off the corners there.
function patchShape(X, Y, [n, s, w, e], inset) {
  // how far a pixel lies in from the ragged line along each bare side
  const ragged = (at, line, seed) => inset + vnoise(at, line, 3, seed) * PATCH_RAG;
  return (px, py) => {
    const fromN = n ? py + 0.5 - ragged(X + px, Y, 93) : PATCH_ROUND;
    const fromS = s ? 15.5 - py - ragged(X + px, Y + 16, 93) : PATCH_ROUND;
    const fromW = w ? px + 0.5 - ragged(Y + py, X, 94) : PATCH_ROUND;
    const fromE = e ? 15.5 - px - ragged(Y + py, X + 16, 94) : PATCH_ROUND;
    const across = Math.min(fromW, fromE, PATCH_ROUND);
    const down = Math.min(fromN, fromS, PATCH_ROUND);
    if (across < 0 || down < 0) return false;
    return (PATCH_ROUND - across) ** 2 + (PATCH_ROUND - down) ** 2 < PATCH_ROUND ** 2;
  };
}

// A puddle lying on tile (x, y): water the ground shows through, running on into any puddle beside it. Sand soaks it
// up, and is only dark.
const PUDDLE_INSET = -0.5;
export function paintPuddle(g, x, y, X, Y) {
  const dry = (dx, dy) => !inBounds(x + dx, y + dy) || !tilePuddle[(y + dy) * MAP_W + x + dx];
  const [n, s, w, e] = [dry(0, -1), dry(0, 1), dry(-1, 0), dry(1, 0)];
  const inside = patchShape(X, Y, [n, s, w, e], PUDDLE_INSET);
  const soaked = tileAt(x, y) === T.SAND && (nearlyDry(y * MAP_W + x) ? 'rgba(92,58,24,0.2)' : 'rgba(92,58,24,0.4)');
  for (let py = 0; py < TILE; py++) {
    for (let px = 0; px < TILE; px++) {
      if (!inside(px, py)) continue;
      if (soaked) {
        rect(g, X + px, Y + py, 1, 1, soaked);
        continue;
      }
      // the bank's shadow along the top, and the light catching the near edge
      const top = py ? !inside(px, py - 1) : n;
      const bottom = py < TILE - 1 ? !inside(px, py + 1) : s;
      g.fillStyle = top ? 'rgba(24,54,96,0.75)' : bottom ? 'rgba(176,218,246,0.85)' : 'rgba(72,140,206,0.78)';
      g.fillRect(X + px, Y + py, 1, 1);
    }
  }
  if (soaked) return;
  for (let k = 0; k < 2; k++) {
    const gx = 4 + Math.floor(hash(x, y, 905 + k) * 6);
    const gy = 4 + Math.floor(hash(x, y, 907 + k) * 8);
    if (hash(x, y, 909 + k) < 0.6 && inside(gx, gy) && inside(gx + 2, gy)) rect(g, X + gx, Y + gy, 3, 1, '#cfe8fb');
  }
}

// A patch of burnt, muddy or crusted ground on tile (x, y), which is `under` the rest of the time: where the same
// ground lies bare beside it, the patch stops raggedly short of that side, and rounds off its corners.
function paintPatch(g, x, y, X, Y, under) {
  const i = y * MAP_W + x;
  const bare = (dx, dy) => {
    const j = i + dy * MAP_W + dx;
    return tileAt(x + dx, y + dy) !== map[i] && usualGround(j) === under;
  };
  const [n, s, w, e] = [bare(0, -1), bare(0, 1), bare(-1, 0), bare(1, 0)];
  if (!n && !s && !w && !e) return paintGround(g, x, y, X, Y);
  const kind = map[i];
  map[i] = under;
  paintGround(g, x, y, X, Y);
  map[i] = kind;
  patchCanvas ||= makeCanvas(TILE, TILE);
  const pg = patchCanvas.getContext('2d');
  pg.setTransform(1, 0, 0, 1, -X, -Y);
  paintGround(pg, x, y, X, Y);
  const inside = patchShape(X, Y, [n, s, w, e], PATCH_INSET);
  for (let py = 0; py < TILE; py++) {
    for (let px = 0, run = 0; px <= TILE; px++) {
      if (px < TILE && inside(px, py)) run++;
      else if (run) {
        g.drawImage(patchCanvas, px - run, py, run, 1, X + px - run, Y + py, run, 1);
        run = 0;
      }
    }
  }
}

function paintGround(g, x, y, X, Y) {
  const t = tileAt(x, y);
  (TILE_LOOKS[t]?.paint || waterTile)(g, x, y, X, Y);
  if (isLand(t)) sideStep(g, x, y, X, Y);
}

function dirtTile(g, x, y, X, Y) {
  speckle(g, x, y, X, Y, PAL.dirt, PAL.dirtLight, PAL.dirtDark);
  blendGrass(g, x, y, X, Y);
}

function hayTile(g, x, y, X, Y) {
  speckle(g, x, y, X, Y, PAL.hay, PAL.hayLight, PAL.hayDark, 10);
  for (let i = 0; i < 6; i++) {
    const sx = X + Math.floor(hash(x, y, 800 + i) * 13);
    const sy = Y + Math.floor(hash(x, y, 810 + i) * 14);
    line(g, sx, sy, sx + 2, sy + 1, i % 2 ? PAL.hayLight : PAL.hayDark);
  }
}

function sandTile(g, x, y, X, Y) {
  if (onDunes(x, y)) duneTile(g, x, y, X, Y);
  else speckle(g, x, y, X, Y, PAL.sand, PAL.sandLight, PAL.sandDark, 12);
  if (hash(x, y, 820) < 0.12)
    px(g, X + 3 + Math.floor(hash(x, y, 821) * 10), Y + 3 + Math.floor(hash(x, y, 822) * 10), '#f7e3e0');
  blendGrass(g, x, y, X, Y);
  blendInto(g, x, y, X, Y, T.JUNGLE, PAL.jungle);
}

function fallTile(g, x, y, X, Y) {
  cliffTile(g, x, y, X, Y);
  g.fillStyle = 'rgba(18, 44, 78, 0.35)';
  g.fillRect(X, Y, 16, 16);
}
const onTier = (ledge, flat) => (g, x, y, X, Y) => (tierAt(x, y) ? ledge : flat)(g, x, y, X, Y);
const grassLip = () => [PAL.grass, PAL.grassLight, PAL.grassDark];
const snowLip = () => [PAL.snow, PAL.snowLight, PAL.snowDark];

// How each kind of ground looks, all in one place:
//   paint  draws a tile of it
//   map    its colour on the map, or a function of where it is giving it
//   rank   where two kinds meet in a step, the corner tile is split between them (splitAt), the higher rank winning;
//          kinds without one keep square edges
//   rim    draws a rocky lip where it meets water
//   shore  the colour it fills a corner of water with, between two tiles of it
//   lip    its [base, light, dark] along the top of a cliff face under it, if not grass's
// The rooms' floors, walls and doors are drawn whole with their room (js/world/rooms.js).
const TILE_LOOKS = {
  [T.WATER]: { paint: waterTile, rank: 1, map: (i) => waterColor(i) },
  [T.SPRING]: { paint: springTile, rank: 2, map: '#7cc6bc' },
  [T.LAVA]: { paint: lavaTile, rank: 3, map: '#e0622a' },
  [T.CLIFF]: { paint: onTier(faceTile, cliffTile), rank: 4, map: (i) => cliffColor(i) },
  [T.MOUNT]: {
    paint: mountTile,
    rank: 5,
    map: (i) => (elev[i] === 255 ? '#4c4446' : elev[i] >= 3 ? '#d8dbd8' : '#8a8278'),
  },
  [T.ICE]: { paint: iceTile, rank: 6, lip: snowLip, map: '#eef0ee' },
  [T.SNOW]: {
    paint: onTier(ledgeTile, snowTile),
    rank: 7,
    rim: true,
    shore: () => PAL.snow,
    lip: snowLip,
    map: '#eef0ee',
  },
  [T.ASH]: {
    paint: ashTile,
    rank: 8,
    rim: true,
    shore: () => PAL.ash,
    lip: () => [PAL.ash, PAL.ashLight, PAL.ashDark],
    map: '#7a7072',
  },
  [T.ROCK]: {
    paint: onTier(ledgeTile, screeTile),
    rank: 9,
    rim: true,
    shore: () => SCREE[0],
    lip: () => SCREE,
    map: (i) => (tier[i] >= 2 ? '#a3a5ab' : '#a49c8c'),
  },
  [T.SAND]: { paint: sandTile, rank: 10, shore: () => PAL.sand, map: '#e8d49a' },
  [T.HAY]: { paint: hayTile, rank: 11, map: '#d8b852' },
  [T.PATH]: { paint: cobbleTile, rank: 12, map: '#bba987' },
  [T.DIRT]: { paint: dirtTile, rank: 13, map: '#b89464' },
  [T.JUNGLE]: { paint: jungleTile, rank: 14, rim: true, shore: () => PAL.jungle, map: '#6f9a4a' },
  [T.GRASS]: { paint: grassTile, rank: 15, rim: true, shore: () => PAL.grass, map: '#93ad62' },
  [T.MUD]: { paint: mudTile, rank: 16, map: '#7a6a48' },
  [T.WOOD]: { paint: woodTile, map: '#9a6a3c' },
  [T.STAIRS]: { paint: stairsTile, map: '#bba987' },
  [T.FALL]: { paint: fallTile, map: '#a9d2e6' },
  [T.HOLE]: { paint: holeTile, map: '#5a8aa8' },
  [T.FIELD]: { paint: fieldTile, map: '#a88a52' },
  [T.SCORCHED]: { paint: scorchedTile, rim: true, map: '#4c4446' },
  [T.CRUST]: { paint: crustTile, map: '#4c4446' },
  [T.STEP]: { paint: stepTile, map: '#8f8f98' },
};

// Whether kind `t` has a look of its own here; the rooms' kinds are drawn with their rooms.
export const hasLook = (t) => !!TILE_LOOKS[t];

// The colour of tile i, of kind `t`, on the map.
export function mapColor(t, i) {
  const m = TILE_LOOKS[t]?.map ?? '#93ad62';
  return typeof m === 'function' ? m(i) : m;
}

function waterColor(i) {
  if (murk[i]) return '#5a6e44';
  const d = Math.min(waterShade(i), 12);
  return `rgb(${Math.round(118 - d * 5)}, ${Math.round(160 - d * 5)}, ${Math.round(178 - d * 3)})`;
}

const cliffColor = (i) =>
  tier[i] ? ['#8f7a5c', '#7d7468', '#6f6e74', '#68707e', '#6c7788', '#76839a'][Math.min(tier[i], TIERS)] : '#8f7a5c';
