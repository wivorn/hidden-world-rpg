// Seed highlights in world space. Retracing a short path from its birth time makes a streak
// independent of the camera and frame rate, with no particles to save or advance off screen.

import {
  MAP_H,
  MAP_W,
  PAL,
  T,
  TILE,
  ctx,
  currentAt,
  ellipse,
  fallInfo,
  groundAt,
  hash,
  inland,
  map,
  px,
  rapids,
  rect,
  river,
  state,
  tileAt,
  tileShape,
  viewer,
} from '../game.js';

const REACH = 3 * TILE;

function surfacePixel(x, y, cx, cy, color, alpha) {
  const i = Math.floor(y / TILE) * MAP_W + Math.floor(x / TILE);
  if ((tileShape[i] & 7 ? groundAt(x, y) : map[i]) !== T.WATER) return;
  ctx.globalAlpha = alpha;
  px(ctx, x - cx, y - cy, color);
}

// A pair of low, spreading arcs on still water.
function ripple(x, y, age, cx, cy) {
  const width = Math.round(2 + age * 5);
  const alpha = 0.45 * Math.sin(Math.PI * age);
  for (let j = -width; j <= width; j++) {
    const rim = Math.abs(j) >= width - 1;
    const dy = Math.round(age * 2) + (rim ? 0 : 1);
    surfacePixel(x + j, y - dy, cx, cy, '#bef5ff', alpha);
    if (Math.abs(j) < width - 1) surfacePixel(x + j, y + dy, cx, cy, '#245fa7', alpha * 0.5);
  }
}

function streak(i, seed, cx, cy) {
  const fast = rapids[i];
  const period = fast ? 0.35 : 1.7 + hash(i, seed, 12) * 0.3;
  const cycle = state.time / period + hash(i, seed, 13);
  const age = cycle % 1;
  const birth = Math.floor(cycle);
  let x = (i % MAP_W) * TILE + Math.floor(hash(i, birth, seed + 20) * TILE);
  let y = Math.floor(i / MAP_W) * TILE + Math.floor(hash(i, birth, seed + 30) * TILE);
  if (groundAt(x, y) !== T.WATER) return;
  let [vx, vy] = currentAt(x, y);
  if (Math.hypot(vx, vy) < 1) {
    if (!seed && hash(i, birth, 43) < 0.35) ripple(x, y, age, cx, cy);
    return;
  }

  // Advance in roughly two-pixel steps. Blend turns so the tail follows the bend.
  const dt = fast ? 1 / 60 : 1 / 12;
  const head = (age * period) / dt;
  const length = 3 + hash(i, birth, seed + 40) * 4;
  const alpha = Math.min(1, age * 5, (1 - age) * 5);
  const bright = fast || !seed;
  const color = bright ? PAL.foam : '#94e5ea';
  let distance = 0;
  for (let n = 0; n < head && distance < REACH; n++) {
    const [u, v] = n ? currentAt(x, y) : [vx, vy];
    if (!u && !v) break;
    vx += (u - vx) * 0.55;
    vy += (v - vy) * 0.55;
    const j = Math.floor(y / TILE) * MAP_W + Math.floor(x / TILE);
    const lip = (vy > 0 && map[j + MAP_W] === T.FALL) || (vx > 0 && map[j + 1] === T.FALL);
    const step = dt * (lip ? 1.65 : 1);
    const dx = vx * step,
      dy = vy * step;
    const pixels = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)));
    if (n + 1 > head - length) {
      for (let k = 0; k < pixels; k++) {
        const behind = head - (n + k / pixels);
        if (behind < 0 || behind >= length) continue;
        const sx = Math.floor(x + (dx * k) / pixels);
        const sy = Math.floor(y + (dy * k) / pixels);
        const light = alpha * (1 - behind / length) * Math.min(1, Math.hypot(dx, dy));
        surfacePixel(sx, sy, cx, cy, lip ? '#ffffff' : color, light * (fast || lip ? 0.98 : bright ? 0.8 : 0.45));
        surfacePixel(sx + (Math.abs(vy) > Math.abs(vx) ? 1 : 0), sy + 1, cx, cy, '#2267ae', light * 0.24);
      }
    }
    x += dx;
    y += dy;
    distance += Math.hypot(dx, dy);
  }
}

export function drawWaterSurface(cx, cy) {
  if (state.indoors) return;
  const x0 = Math.max(0, Math.floor((cx - REACH) / TILE));
  const y0 = Math.max(0, Math.floor((cy - REACH) / TILE));
  const x1 = Math.min(MAP_W - 1, Math.floor((cx + viewer.w + REACH) / TILE));
  const y1 = Math.min(MAP_H - 1, Math.floor((cy + viewer.h + REACH) / TILE));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * MAP_W + x;
      if (!inland[i] || map[i] !== T.WATER) continue;
      const count = rapids[i] ? 3 : river[i] ? 2 : 1;
      for (let seed = 0; seed < count; seed++) streak(i, seed, cx, cy);
    }
  }
  ctx.globalAlpha = 1;
}

// Clipped vertical streak along a south-facing waterfall column (world-continuous across multi-tile falls).
function fallStreakV(X, Y, col, wy0, sy, len, w, color) {
  const s0 = Math.max(sy, wy0);
  const s1 = Math.min(sy + len, wy0 + TILE);
  if (s1 > s0) rect(ctx, X + col, Y + (s0 - wy0), w, s1 - s0, color);
}

// Clipped horizontal streak along an east-facing rapids waterfall row.
function fallStreakH(X, Y, row, wx0, sx, len, h, color) {
  const s0 = Math.max(sx, wx0);
  const s1 = Math.min(sx + len, wx0 + TILE);
  if (s1 > s0) rect(ctx, X + (s0 - wx0), Y + row, s1 - s0, h, color);
}

// Layered pixel-art waterfall curtain over the wet cliff tile: tapered wet-rock flanks, a curved whitewater crest at
// the lip, three parallax speeds of world-continuous falling ribbons, and boiling foam where it meets the pool.
export function drawWaterfall(x, y, X, Y) {
  const { east, flow } = fallInfo(y * MAP_W + x);
  const f = Math.min(1, flow);
  if (f <= 0.02) return;
  if (east) return drawEastWaterfall(x, y, X, Y, f);

  const hasLip = tileAt(x, y - 1) === T.WATER;
  const isTop = tileAt(x, y - 1) !== T.FALL;
  const isBot = tileAt(x, y + 1) !== T.FALL;
  const leftEdge = tileAt(x - 1, y) !== T.FALL;
  const rightEdge = tileAt(x + 1, y) !== T.FALL;
  const wx0 = x * TILE;
  const wy0 = y * TILE;
  const t = state.time;
  const shrink = Math.round((1 - f) * 5);

  // Per-row water sheet with organic rock margins, deep blue core, and subtle rolling shimmer bands.
  for (let py = 0; py < TILE; py++) {
    const wy = wy0 + py;
    const waveL = leftEdge ? Math.round(0.5 + 0.5 * Math.sin(wy * 0.26 - t * 6.5)) : 0;
    const waveR = rightEdge ? Math.round(0.5 + 0.5 * Math.sin(wy * 0.29 - t * 6.1 + 1.7)) : 0;
    const lipFlare = (isTop && py < 2) || (isBot && py > 12) ? 1 : 0;
    const xL = Math.min(7, (leftEdge ? Math.max(0, 1 + waveL - lipFlare) : 0) + shrink);
    const xR = Math.max(xL + 2, TILE - (rightEdge ? Math.max(0, 1 + waveR - lipFlare) : 0) - shrink);
    const w = xR - xL;
    ctx.globalAlpha = 0.6 + 0.4 * f;
    rect(ctx, X + xL, Y + py, w, 1, '#327ac7');
    if (w > 2) {
      const iL = leftEdge ? xL + 1 : xL;
      const iR = rightEdge ? xR - 1 : xR;
      if (iR > iL) rect(ctx, X + iL, Y + py, iR - iL, 1, '#4798e3');
      if (leftEdge) px(ctx, X + xL, Y + py, '#22599c');
      if (rightEdge) px(ctx, X + xR - 1, Y + py, '#22599c');
    }
    // Subtle rolling horizontal bands break up vertical regularity.
    const band = Math.sin(wy * 0.42 - t * 19 + Math.sin(wx0 * 0.15) * 2);
    if (band > 0.65 && w > 3) {
      ctx.globalAlpha = 0.22 * f;
      rect(ctx, X + xL + 1, Y + py, w - 2, 1, '#9be0ff');
    }
  }

  // Clamp inner ribbon range cleanly inside the flanks.
  const minCol = Math.min(7, (leftEdge ? 2 : 0) + shrink);
  const maxCol = Math.max(minCol + 1, TILE - (rightEdge ? 2 : 0) - shrink);

  // Layer 1: deep darker/mid veins scrolling slowly for curtain volume.
  ctx.globalAlpha = 0.55 * f;
  for (let col = minCol; col < maxCol; col += 2) {
    const wx = wx0 + col;
    const h = hash(wx, 11, 71);
    const period = 14 + Math.floor(h * 7);
    const off = (t * (30 + h * 16) + h * 90) % period;
    const base = wy0 - (wy0 % period) + off;
    const color = h < 0.45 ? '#296ab4' : '#5bb2f2';
    for (let k = -1; k <= Math.ceil(TILE / period) + 1; k++) {
      fallStreakV(X, Y, col, wy0, base + k * period, period * 0.58, Math.min(2, maxCol - col), color);
    }
  }

  // Layer 2: bright cyan curtains rushing downward.
  ctx.globalAlpha = 0.85 * f;
  for (let col = minCol; col < maxCol; col += 2) {
    const wx = wx0 + col;
    const h = hash(wx, 5, 23);
    const period = 10 + Math.floor(h * 6);
    const off = (t * (54 + h * 26) + h * 100) % period;
    const base = wy0 - (wy0 % period) + off;
    const wobble = Math.round(Math.sin(t * 5 + h * 12) * 0.5);
    const c = Math.max(minCol, Math.min(maxCol - 1, col + wobble));
    const color = h < 0.55 ? '#8fd8fb' : '#c6eeff';
    for (let k = -1; k <= Math.ceil(TILE / period) + 1; k++) {
      fallStreakV(X, Y, c, wy0, base + k * period, period * 0.55, Math.min(2, maxCol - c), color);
    }
  }

  // Layer 3: fast crisp whitewater threads and sparkling droplets.
  ctx.globalAlpha = 0.92 * f;
  for (let col = minCol; col < maxCol; col++) {
    const wx = wx0 + col;
    const h = hash(wx, 17, 97);
    if (h > 0.48 * f) continue;
    const period = 13 + Math.floor(h * 14);
    const off = (t * (82 + h * 34) + h * 140) % period;
    const base = wy0 - (wy0 % period) + off;
    const color = h < 0.2 ? '#ffffff' : '#e6f8ff';
    for (let k = -1; k <= Math.ceil(TILE / period) + 1; k++) {
      fallStreakV(X, Y, col, wy0, base + k * period, 3 + h * 5, 1, color);
    }
  }

  // Curved whitewater crest where the upper river spills over the ledge.
  if (hasLip) {
    ctx.globalAlpha = 0.9 * f;
    for (let col = minCol; col < maxCol; col++) {
      const wx = wx0 + col;
      const bob = Math.sin(wx * 0.45 + t * 5.5);
      px(ctx, X + col, Y, '#6bc7f4');
      px(ctx, X + col, Y + 1, bob > -0.2 ? '#e2f7ff' : '#9ee0fc');
      if (bob > 0.15) px(ctx, X + col, Y + 2, '#ffffff');
      if (bob > 0.65) px(ctx, X + col, Y + 3, '#c8f0ff');
    }
  }

  // Boiling foam cushion along the bottom edge where the fall crashes into the pool.
  if (isBot) {
    for (let col = minCol; col < maxCol; col++) {
      const wx = wx0 + col;
      const puff = Math.sin(wx * 0.55 - t * 9.5) + 0.5 * Math.sin(wx * 1.1 + t * 13);
      ctx.globalAlpha = 0.8 * f;
      if (puff > -0.3) px(ctx, X + col, Y + 13, '#c6f0ff');
      ctx.globalAlpha = 0.95 * f;
      px(ctx, X + col, Y + 14, puff > 0.2 ? '#ffffff' : '#d6f5ff');
      px(ctx, X + col, Y + 15, '#ffffff');
    }
  }
  ctx.globalAlpha = 1;
}

// East-facing rapids waterfall pouring off a cliff into the sea.
function drawEastWaterfall(x, y, X, Y, f) {
  const hasLip = tileAt(x - 1, y) === T.WATER;
  const isTop = tileAt(x - 1, y) !== T.FALL;
  const isBot = tileAt(x + 1, y) !== T.FALL;
  const topEdge = tileAt(x, y - 1) !== T.FALL;
  const botEdge = tileAt(x, y + 1) !== T.FALL;
  const wx0 = x * TILE;
  const wy0 = y * TILE;
  const t = state.time;
  const shrink = Math.round((1 - f) * 5);

  for (let col = 0; col < TILE; col++) {
    const wx = wx0 + col;
    const waveT = topEdge ? Math.round(0.5 + 0.5 * Math.sin(wx * 0.28 - t * 7)) : 0;
    const waveB = botEdge ? Math.round(0.5 + 0.5 * Math.sin(wx * 0.31 - t * 6.5 + 1.5)) : 0;
    const lipFlare = (isTop && col < 2) || (isBot && col > 12) ? 1 : 0;
    const yT = Math.min(7, (topEdge ? Math.max(0, 1 + waveT - lipFlare) : 0) + shrink);
    const yB = Math.max(yT + 2, TILE - (botEdge ? Math.max(0, 1 + waveB - lipFlare) : 0) - shrink);
    const h = yB - yT;
    ctx.globalAlpha = 0.65 + 0.35 * f;
    rect(ctx, X + col, Y + yT, 1, h, '#327ac7');
    if (h > 2) rect(ctx, X + col, Y + yT + (topEdge ? 1 : 0), 1, h - (topEdge ? 1 : 0) - (botEdge ? 1 : 0), '#4798e3');
    if (topEdge) px(ctx, X + col, Y + yT, '#22599c');
    if (botEdge) px(ctx, X + col, Y + yB - 1, '#22599c');
  }

  const minRow = Math.min(7, (topEdge ? 2 : 0) + shrink);
  const maxRow = Math.max(minRow + 1, TILE - (botEdge ? 2 : 0) - shrink);

  ctx.globalAlpha = 0.85 * f;
  for (let row = minRow; row < maxRow; row += 2) {
    const wy = wy0 + row;
    const h = hash(wy, 7, 29);
    const period = 10 + Math.floor(h * 6);
    const off = (t * (68 + h * 30) + h * 100) % period;
    const base = wx0 - (wx0 % period) + off;
    const color = h < 0.5 ? '#8fd8fb' : '#d2f2ff';
    for (let k = -1; k <= Math.ceil(TILE / period) + 1; k++) {
      fallStreakH(X, Y, row, wx0, base + k * period, period * 0.58, Math.min(2, maxRow - row), color);
    }
  }

  ctx.globalAlpha = 0.94 * f;
  for (let row = minRow; row < maxRow; row++) {
    const wy = wy0 + row;
    const h = hash(wy, 19, 83);
    if (h > 0.5 * f) continue;
    const period = 12 + Math.floor(h * 12);
    const off = (t * (96 + h * 36) + h * 120) % period;
    const base = wx0 - (wx0 % period) + off;
    for (let k = -1; k <= Math.ceil(TILE / period) + 1; k++) {
      fallStreakH(X, Y, row, wx0, base + k * period, 3 + h * 4, 1, h < 0.25 ? '#ffffff' : '#e6f8ff');
    }
  }

  if (hasLip) {
    ctx.globalAlpha = 0.9 * f;
    for (let row = minRow; row < maxRow; row++) {
      const bob = Math.sin((wy0 + row) * 0.45 + t * 6);
      px(ctx, X, Y + row, '#6bc7f4');
      px(ctx, X + 1, Y + row, bob > -0.2 ? '#e2f7ff' : '#9ee0fc');
      if (bob > 0.2) px(ctx, X + 2, Y + row, '#ffffff');
    }
  }

  if (isBot) {
    for (let row = minRow; row < maxRow; row++) {
      const puff = Math.sin((wy0 + row) * 0.55 - t * 10);
      ctx.globalAlpha = 0.8 * f;
      if (puff > -0.2) px(ctx, X + 13, Y + row, '#c6f0ff');
      ctx.globalAlpha = 0.95 * f;
      px(ctx, X + 14, Y + row, puff > 0.2 ? '#ffffff' : '#d6f5ff');
      px(ctx, X + 15, Y + row, '#ffffff');
    }
  }
  ctx.globalAlpha = 1;
}

// Plunge-pool churn on the water tile directly below (or east of) a live waterfall: aerated turquoise glow, bobbing
// foam bed, expanding ripple rings, and tiny spray droplets.
export function drawFallSplash(x, y, X, Y, east) {
  const src = east ? y * MAP_W + (x - 1) : (y - 1) * MAP_W + x;
  const f = Math.min(1, fallInfo(src).flow);
  if (f <= 0.02) return;
  const t = state.time;

  // Aerated turquoise glow diffusing into the plunge pool.
  ctx.globalAlpha = 0.26 * f;
  if (east) ellipse(ctx, X + 4, Y + 8, 6, 8, '#7cebe6');
  else ellipse(ctx, X + 8, Y + 4, 8, 6, '#7cebe6');

  // Bobbing whitewater foam cushion hugging the impact line.
  for (let k = 0; k < 4; k++) {
    const bob = Math.sin(t * 7.5 + k * 1.9 + hash(x, y, k + 1) * 6);
    const r = (2.1 + 0.7 * bob) * (0.5 + 0.5 * f);
    ctx.globalAlpha = 0.75 * f;
    if (east) {
      ellipse(ctx, X + 1.5 + bob * 0.6, Y + 2.5 + k * 3.7, r * 0.7, r, '#d6f6ff');
      ctx.globalAlpha = 0.95 * f;
      ellipse(ctx, X + 1, Y + 2.5 + k * 3.7, r * 0.45, r * 0.65, '#ffffff');
    } else {
      ellipse(ctx, X + 2.5 + k * 3.7, Y + 1.5 + bob * 0.6, r, r * 0.7, '#d6f6ff');
      ctx.globalAlpha = 0.95 * f;
      ellipse(ctx, X + 2.5 + k * 3.7, Y + 1, r * 0.65, r * 0.45, '#ffffff');
    }
  }

  // Spreading concentric foam arcs radiating outward from the crash.
  for (let k = 0; k < 4; k++) {
    const ph = (t * 1.35 + k * 0.25 + hash(x, k, 3)) % 1;
    ctx.globalAlpha = 0.85 * f * (1 - ph);
    const col = ph < 0.45 ? '#ffffff' : '#b2f0ff';
    if (east) ellipse(ctx, X + 2 + ph * 8, Y + 3 + k * 3.4, 1 + ph * 1.8, 1.4 + ph * 3, col);
    else ellipse(ctx, X + 3 + k * 3.4, Y + 2 + ph * 8, 1.4 + ph * 3, 1 + ph * 1.8, col);
  }

  // Tiny dancing spray droplets hopping out from the impact zone.
  for (let k = 0; k < 3; k++) {
    const ph = (t * 2.1 + hash(x + y * 31, k, 61)) % 1;
    const hop = 4 * ph * (1 - ph);
    ctx.globalAlpha = 0.9 * f * Math.sin(ph * Math.PI);
    const off = 2 + hash(x, k, 62) * 12;
    const sx = east ? Math.round(X + 1 + ph * 9) : Math.round(X + off + (hash(y, k, 63) - 0.5) * 4 * ph);
    const sy = east ? Math.round(Y + off - hop * 3.5) : Math.round(Y + 2 + ph * 5 - hop * 4.5);
    px(ctx, sx, sy, '#ffffff');
  }
  ctx.globalAlpha = 1;
}
