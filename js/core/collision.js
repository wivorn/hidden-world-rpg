// Collision, for every script: the grid of objects' colliders, whether a box is blocked by the ground, a collider,
// someone standing there or a ship's hull, and moving and facing anything that walks. Loaded right after js/world/,
// since the grid is sized from the map, and before main.js, which builds it.

import {
  MAP_W,
  SPR,
  TILE,
  acrossLevels,
  entities,
  footing,
  groundAt,
  hullsMeet,
  inBounds,
  isReef,
  isSolidTile,
  isWet,
  merchantHull,
  objects,
  player,
  riding,
  shipBoxes,
  shipObj,
  state,
  tileStops,
} from '../game.js';

export const colliders = [];
// Colliders bucketed by 64px cells, so lookups only check what's nearby.
export const COL_CELL = 64;
export const COL_W = Math.ceil((MAP_W * TILE) / COL_CELL);
export const colGrid = new Map();

export function placeCollider(o) {
  const f = SPR[o.key].foot;
  const c = o.col;
  Object.assign(c, { x0: o.x - f.w / 2, y0: o.y - f.h, x1: o.x + f.w / 2, y1: o.y });
  if (c.cells)
    for (const k of c.cells) {
      const a = colGrid.get(k);
      const idx = a ? a.indexOf(c) : -1;
      if (idx >= 0) a.splice(idx, 1);
    }
  c.cells = [];
  for (let j = Math.floor(c.y0 / COL_CELL); j <= Math.floor(c.y1 / COL_CELL); j++) {
    if (j < 0) continue;
    for (let i = Math.floor(c.x0 / COL_CELL); i <= Math.floor(c.x1 / COL_CELL); i++) {
      if (i < 0 || i >= COL_W) continue;
      const k = j * COL_W + i;
      let a = colGrid.get(k);
      if (!a) colGrid.set(k, (a = []));
      a.push(c);
      c.cells.push(k);
    }
  }
}

// Whether any switched-on collider overlaps the box.
export function solidAt(x0, y0, x1, y1) {
  for (let j = Math.floor(y0 / COL_CELL); j <= Math.floor(y1 / COL_CELL); j++) {
    if (j < 0) continue;
    for (let i = Math.floor(x0 / COL_CELL); i <= Math.floor(x1 / COL_CELL); i++) {
      if (i < 0 || i >= COL_W) continue;
      const a = colGrid.get(j * COL_W + i);
      if (a) for (const c of a) if (!c.off && x1 > c.x0 && x0 < c.x1 && y1 > c.y0 && y0 < c.y1) return true;
    }
  }
  return false;
}

export function buildColliders() {
  for (const o of objects) {
    if (!SPR[o.key].foot) continue;
    o.col = { off: false };
    placeCollider(o);
    colliders.push(o.col);
  }
}

export function blocked(x0, y0, x1, y1, self, swim = false) {
  for (let ty = Math.floor(y0 / TILE); ty <= Math.floor((y1 - 0.001) / TILE); ty++) {
    for (let tx = Math.floor(x0 / TILE); tx <= Math.floor((x1 - 0.001) / TILE); tx++) {
      if (!inBounds(tx, ty)) return true;
      if (tileStops(tx, ty, x0, y0, x1, y1, (t, x, y) => (isWet(t) ? !swim || isReef(x, y) : isSolidTile(t))))
        return true;
    }
  }
  if (solidAt(x0, y0, x1, y1)) return true;
  // anyone already caught across a ledge's end can still step off it
  if (acrossLevels(x0, y0, x1, y1) && !(self && acrossLevels(self.x - 5, self.y - 4, self.x + 5, self.y))) return true;
  for (const e of entities) {
    if (e !== self && !e.flying && !riding(e) && x1 > e.x - 5 && x0 < e.x + 5 && y1 > e.y - 4 && y0 < e.y) return true;
  }
  if (swim && !state.sail) {
    for (const [sx0, sy0, sx1, sy1] of shipBoxes(shipObj.facing, shipObj.x, shipObj.y)) {
      if (x1 > sx0 && x0 < sx1 && y1 > sy0 && y0 < sy1) return true;
    }
  }
  const hull = swim && merchantHull();
  return !!hull && hullsMeet(hull, [x0, y0, x1, y1]);
}

export const canStand = (e, x, y) => !blocked(x - 5, y - 4, x + 5, y, e, e.swimming);
export const onLand = (x, y) => !blocked(x - 5, y - 4, x + 5, y, player);
export const inWater = (x, y) => isWet(groundAt(x, y - 1));

// Slides the entity sideways when it pushes straight into a corner.
function nudge(e, dx, dy) {
  for (let k = 1; k <= 6; k++) {
    for (const s of [-1, 1]) {
      const ox = dy ? s * k : 0;
      const oy = dx ? s * k : 0;
      if (canStand(e, e.x + ox, e.y + oy) && canStand(e, e.x + ox + dx, e.y + oy + dy)) {
        const step = Math.min(k, Math.abs(dx || dy));
        e.x += Math.sign(ox) * step;
        e.y += Math.sign(oy) * step;
        return true;
      }
    }
  }
  return false;
}

// Moves `e` by (dx, dy), as far as it can go, at the pace the ground under it allows (footing in
// js/world/conditions.js).
export function move(e, dx, dy) {
  if (!e.swimming && !e.flying) {
    const { slows } = footing(e.x, e.y);
    dx *= slows;
    dy *= slows;
  }
  let moved = false;
  if (dx) {
    if (canStand(e, e.x + dx, e.y)) {
      e.x += dx;
      moved = true;
    } else if (!dy) moved = nudge(e, dx, 0);
  }
  if (dy) {
    if (canStand(e, e.x, e.y + dy)) {
      e.y += dy;
      moved = true;
    } else if (!dx) moved = nudge(e, 0, dy) || moved;
  }
  return moved;
}

export function faceToward(e, dx, dy) {
  e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
}

// Distance from the player to the nearest edge of a collider box.
export function boxDist(c) {
  const dx = Math.max(c.x0 - player.x, 0, player.x - c.x1);
  const dy = Math.max(c.y0 - player.y, 0, player.y - c.y1);
  return Math.hypot(dx, dy);
}

export function standSpotNear(e, x, y) {
  for (let r = 0; r <= 72; r += 12) {
    for (let i = 0; i < (r ? 12 : 1); i++) {
      const a = (i / 12) * Math.PI * 2;
      const sx = Math.round(x + Math.cos(a) * r);
      const sy = Math.round(y + Math.sin(a) * r * 0.7);
      if (canStand(e, sx, sy)) return { x: sx, y: sy };
    }
  }
  return { x, y };
}
