// The ground drawn in chunks as they come into view, and the world's running effects: waterfalls, hot springs and
// lava steaming, mist and wading.

import {
  DIVE_DROP,
  MAP_H,
  MAP_W,
  OX,
  OY,
  PAL,
  ROOMS,
  ROWS,
  Sfx,
  T,
  TILE,
  VOLCANO,
  blocked,
  cam,
  caveTile,
  ctx,
  decorTile,
  diveSpot,
  drawRoom,
  ellipse,
  fireCaveTile,
  grottoTile,
  groundAt,
  groundTile,
  hash,
  heightAt,
  hopIntoWater,
  isRapids,
  isSolidTile,
  isWet,
  makeCanvas,
  map,
  objects,
  paintPuddle,
  particles,
  player,
  rand,
  rect,
  sandCaveTile,
  seaDist,
  solidAt,
  state,
  tileAt,
  tilePuddle,
  tileX,
  tileY,
  viewer,
} from '../game.js';

// The ground is drawn in chunks as they come into view, since one canvas the size of the world
// is too big for some browsers. Open sea far from land looks alike everywhere, so those chunks
// share a few canvases.
export const CHUNK = 16;
export const CHUNK_PX = CHUNK * TILE;
export const CW = Math.ceil(MAP_W / CHUNK);
export const CH = Math.ceil(ROWS / CHUNK);
const MAX_CHUNKS = 140;
export const chunks = new Map();
export const chunkSea = new Int8Array(CW * CH);
const seaChunks = [];

export function paintChunk(c, ci, cj) {
  const g = c.getContext('2d');
  const x0 = ci * CHUNK;
  const y0 = cj * CHUNK;
  g.setTransform(1, 0, 0, 1, -x0 * TILE, -y0 * TILE);
  g.clearRect(x0 * TILE, y0 * TILE, CHUNK_PX, CHUNK_PX);
  const x1 = Math.min(MAP_W, x0 + CHUNK);
  const y1 = Math.min(MAP_H, y0 + CHUNK);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) groundTile(g, x, y);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) decorTile(g, x, y, x * TILE, y * TILE);
  if (y0 + CHUNK > MAP_H) {
    const top = Math.max(y0, MAP_H);
    g.fillStyle = '#000';
    g.fillRect(x0 * TILE, top * TILE, CHUNK_PX, (y0 + CHUNK - top) * TILE);
    for (const r of Object.values(ROOMS)) {
      if (!(
        r.px.x1 > x0 * TILE &&
        r.px.x0 < (x0 + CHUNK) * TILE &&
        r.px.y1 > top * TILE &&
        r.px.y0 < (y0 + CHUNK) * TILE
      ))
        continue;
      if (r.cave) {
        for (let y = Math.max(top, r.ry); y < Math.min(y0 + CHUNK, r.ry + r.h); y++) {
          for (let x = Math.max(x0, r.rx); x < Math.min(x0 + CHUNK, r.rx + r.w); x++)
            (r.sand ? sandCaveTile : r.fire ? fireCaveTile : r.sea ? grottoTile : caveTile)(g, x, y);
        }
      } else {
        drawRoom(g, r);
      }
    }
    for (let y = top; y < Math.min(ROWS, y0 + CHUNK); y++)
      for (let x = x0; x < x1; x++) if (tilePuddle[y * MAP_W + x]) paintPuddle(g, x, y, x * TILE, y * TILE);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}

function chunkCanvas(ci, cj) {
  const k = cj * CW + ci;
  if (chunkSea[k] >= 0) return seaChunks[chunkSea[k]];
  let c = chunks.get(k);
  if (c) {
    chunks.delete(k);
    chunks.set(k, c);
    return c;
  }
  if (chunks.size >= MAX_CHUNKS) {
    const [old] = chunks.keys();
    c = chunks.get(old);
    chunks.delete(old);
  } else {
    c = makeCanvas(CHUNK_PX, CHUNK_PX);
  }
  chunks.set(k, paintChunk(c, ci, cj));
  return c;
}

// Repaints the ground round tiles that have changed, in place on the chunks already painted: out to REPAINT_REACH
// tiles, since a tile's border goes by its neighbours' kinds, and theirs by theirs.
const REPAINT_REACH = 2;

export function retile(tiles) {
  /** @type {Map<number, Set<number>>} */
  const byChunk = new Map();
  for (const [x, y] of tiles) {
    for (let ty = y - REPAINT_REACH; ty <= y + REPAINT_REACH; ty++) {
      for (let tx = x - REPAINT_REACH; tx <= x + REPAINT_REACH; tx++) {
        if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= ROWS) continue;
        const k = Math.floor(ty / CHUNK) * CW + Math.floor(tx / CHUNK);
        if (!byChunk.has(k)) byChunk.set(k, new Set());
        byChunk.get(k).add(ty * MAP_W + tx);
      }
    }
  }
  for (const [k, spots] of byChunk) {
    // one of the shared pictures of open sea: this chunk needs one of its own now, painted when it's next in view
    if (chunkSea[k] >= 0) chunkSea[k] = -1;
    else if (chunks.has(k)) repaintTiles(k, [...spots]);
  }
}

function repaintTiles(k, spots) {
  // rooms are painted whole
  if (spots.some((i) => i >= MAP_W * MAP_H)) {
    chunks.delete(k);
    return;
  }
  const g = chunks.get(k).getContext('2d');
  g.setTransform(1, 0, 0, 1, -(k % CW) * CHUNK_PX, -Math.floor(k / CW) * CHUNK_PX);
  const at = spots.map((i) => [i % MAP_W, Math.floor(i / MAP_W)]);
  for (const [x, y] of at) {
    g.clearRect(x * TILE, y * TILE, TILE, TILE);
    groundTile(g, x, y);
  }
  for (const [x, y] of at) decorTile(g, x, y, x * TILE, y * TILE);
  g.setTransform(1, 0, 0, 1, 0, 0);
}

export function initGround() {
  markSeaChunks();
  const home = objects.find((o) => o.room === 'home');
  const hi = Math.floor(home.x / CHUNK_PX);
  const hj = Math.floor(home.y / CHUNK_PX);
  for (let j = hj - 2; j <= hj + 2; j++)
    for (let i = hi - 3; i <= hi + 3; i++) if (i >= 0 && j >= 0 && i < CW && j < CH) chunkCanvas(i, j);
}

// Forgets every painted chunk and works out afresh which are open sea, as after the map has been redrawn.
export function markSeaChunks() {
  chunks.clear();
  for (let cj = 0; cj < CH; cj++) {
    for (let ci = 0; ci < CW; ci++) {
      let open = (cj + 1) * CHUNK <= MAP_H;
      for (let y = cj * CHUNK; open && y < (cj + 1) * CHUNK; y++) {
        for (let x = ci * CHUNK; x < (ci + 1) * CHUNK; x++) {
          const i = y * MAP_W + x;
          // the deep next to the dithered rows splits towards them
          if (map[i] !== T.WATER || seaDist[i] < 9) {
            open = false;
            break;
          }
        }
      }
      const v = (ci * 7 + cj * 13) % 4;
      chunkSea[cj * CW + ci] = open ? v : -1;
      if (open && !seaChunks[v]) seaChunks[v] = paintChunk(makeCanvas(CHUNK_PX, CHUNK_PX), ci, cj);
    }
  }
}

// Draws the ground under the view, then readies a couple of the chunks just outside it.
export function drawGround(g, cx, cy, w, h) {
  const i0 = Math.max(0, Math.floor(cx / CHUNK_PX));
  const j0 = Math.max(0, Math.floor(cy / CHUNK_PX));
  const i1 = Math.min(CW - 1, Math.floor((cx + w - 1) / CHUNK_PX));
  const j1 = Math.min(CH - 1, Math.floor((cy + h - 1) / CHUNK_PX));
  // shrunk (the world far below the clouds), chunks overlap a pixel so no seam shows between them
  const pad = g.getTransform().a < 1 ? 1 : 0;
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++)
      g.drawImage(chunkCanvas(i, j), i * CHUNK_PX - cx, j * CHUNK_PX - cy, CHUNK_PX + pad, CHUNK_PX + pad);
  }
  let budget = 2;
  for (let j = j0 - 1; j <= j1 + 1 && budget; j++) {
    for (let i = i0 - 1; i <= i1 + 1 && budget; i++) {
      const k = j * CW + i;
      if (i < 0 || j < 0 || i >= CW || j >= CH || chunkSea[k] >= 0 || chunks.has(k)) continue;
      chunkCanvas(i, j);
      budget--;
    }
  }
}

// Bubbling springs and glowing lava, drawn over the ground every frame.
export function animTile(t, x, y, X, Y) {
  const h = hash(x, y, 24);
  if (t === T.SPRING) {
    if (h > 0.4) return;
    const ph = (state.time * 0.7 + h * 7) % 1;
    ctx.globalAlpha = 0.7 * (1 - ph);
    ellipse(
      ctx,
      X + 4 + (Math.floor(h * 90) % 8),
      Y + 5 + (Math.floor(h * 310) % 6),
      1 + ph * 3,
      0.5 + ph * 1.5,
      PAL.springLight,
    );
    ctx.globalAlpha = 1;
  } else {
    const s = Math.sin(state.time * 2 + h * 30);
    if (s <= 0.2) return;
    ctx.globalAlpha = (s - 0.2) * 0.9;
    rect(ctx, X + 3 + Math.floor(h * 9), Y + 4 + Math.floor(hash(x, y, 25) * 8), 4, 2, PAL.lavaLight);
    ctx.globalAlpha = 1;
  }
}

// ---------- world effects ----------

// The waterfall drops off the shelf in these columns, into the pool below.
const FALLS = { x: 53 + OX, y: 45 + OY, w: 3 };
export const springTiles = [];
export const lavaShore = [];
let mistT = 0;
let plumeT = 0;

export function emitWorld(dt) {
  if (state.level) return state.level.steam(dt); // the level editor (js/dev/level.js)
  mistT -= dt;
  if (mistT <= 0) {
    mistT = 0.12;
    particles.push({
      type: 'mist',
      x: (FALLS.x + rand() * FALLS.w) * TILE,
      y: FALLS.y * TILE + 2,
      vx: (rand() - 0.5) * 8,
      vy: -6 - rand() * 6,
      life: 0,
      max: 1 + rand(),
    });
  }
  const near = (i, m) => {
    const x = (i % MAP_W) * TILE;
    const y = Math.floor(i / MAP_W) * TILE;
    return x > cam.x - m && x < cam.x + viewer.w + m && y > cam.y - m && y < cam.y + viewer.h + m;
  };
  for (const i of springTiles) {
    if (rand() > dt * 0.8 || !near(i, 32)) continue;
    particles.push({
      type: 'steam',
      x: ((i % MAP_W) + rand()) * TILE,
      y: (Math.floor(i / MAP_W) + rand()) * TILE,
      vx: 2 + rand() * 4,
      vy: -9 - rand() * 6,
      life: 0,
      max: 1.8 + rand() * 1.2,
    });
  }
  for (const i of lavaShore) {
    if (rand() > dt * 2 || !near(i, 32)) continue;
    particles.push({
      type: 'steam',
      x: ((i % MAP_W) + rand()) * TILE,
      y: (Math.floor(i / MAP_W) + 1) * TILE,
      vx: 3,
      vy: -14 - rand() * 8,
      life: 0,
      max: 2 + rand(),
    });
  }
  const vx = VOLCANO.x * TILE;
  const vy = VOLCANO.y * TILE - 96;
  plumeT -= dt;
  if (
    plumeT <= 0 &&
    Math.abs(vx - cam.x - viewer.w / 2) < viewer.w + 200 &&
    Math.abs(vy - cam.y - viewer.h / 2) < viewer.h + 300
  ) {
    plumeT = 0.16;
    particles.push({
      type: 'plume',
      x: vx + (rand() - 0.5) * 14,
      y: vy,
      vx: 4 + rand() * 5,
      vy: -16 - rand() * 8,
      life: 0,
      max: 4 + rand() * 2,
    });
    if (rand() < 0.4)
      particles.push({
        type: 'ember',
        x: vx + (rand() - 0.5) * 16,
        y: vy + 2,
        vx: (rand() - 0.5) * 30,
        vy: -30 - rand() * 30,
        life: 0,
        max: 0.8 + rand() * 0.6,
      });
  }
}

// Walking into water, the player hops in and swims: off a beach or a bank, off the edge of the ice, into a warm pool.
// It takes a jump to go in off planks or a cliff, or into rapids.
const WADE_FROM = 6;
const WADE_TO = 12;
export function wadeIn(ix, iy) {
  const [px, py] = [tileX(player.x), tileY(player.y)];
  if (player.jumpT >= 0 || tileAt(px, py) === T.WOOD) return false;
  for (let d = 2; d <= WADE_TO; d += 2) {
    const x = player.x + ix * d;
    const y = player.y + iy * d;
    const t = groundAt(x, y - 1);
    if (solidAt(x - 5, y - 4, x + 5, y) || (isSolidTile(t) && !isWet(t))) return false;
    if (d < WADE_FROM || !isWet(t)) continue;
    const [wx, wy] = [tileX(x), tileY(y)];
    if (isRapids(wx, wy) || heightAt(px, py) - heightAt(wx, wy) > DIVE_DROP) return false;
    if (blocked(x - 5, y - 4, x + 5, y, player, true)) continue;
    Sfx.jump();
    // well in, clear of the shore, if there's room
    hopIntoWater(diveSpot() || { x, y });
    return true;
  }
  return false;
}
