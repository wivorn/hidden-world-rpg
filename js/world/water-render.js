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
  groundAt,
  hash,
  inland,
  map,
  px,
  rapids,
  river,
  state,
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
