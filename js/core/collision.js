// Collision, for every script: the grid of objects' colliders, whether a box is blocked by the ground, a collider,
// someone standing there or a ship's hull, and moving and facing anything that walks. Loaded right after js/world/,
// since the grid is sized from the map, and before main.js, which builds it.

import {
  MAP_H,
  MAP_W,
  PROFILES,
  ROWS,
  SPR,
  T,
  TILE,
  acrossLevels,
  canCross,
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
  splitAt,
  state,
  tileAt,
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

const DEFAULT_FOOT = { w: 10, h: 4 };
export const footOf = (e) => e?.foot || DEFAULT_FOOT;
export function footBox(e, x = e.x, y = e.y) {
  const { w, h } = footOf(e);
  return [x - w / 2, y - h, x + w / 2, y];
}

function overlaps(ax0, ay0, ax1, ay1, bx0, by0, bx1, by1) {
  return ax1 > bx0 && ax0 < bx1 && ay1 > by0 && ay0 < by1;
}

// True when `from` already overlaps box B and `a` reduces penetration on at least one axis without deepening the other.
// Lets an entity stuck inside a collider, tile, or hull step back out, never deeper in.
function steppingOut(ax0, ay0, ax1, ay1, bx0, by0, bx1, by1, from) {
  if (!from) return false;
  const [fx0, fy0, fx1, fy1] = from;
  if (!overlaps(fx0, fy0, fx1, fy1, bx0, by0, bx1, by1)) return false;
  const fpx = Math.min(fx1 - bx0, bx1 - fx0);
  const fpy = Math.min(fy1 - by0, by1 - fy0);
  const apx = Math.min(ax1 - bx0, bx1 - ax0);
  const apy = Math.min(ay1 - by0, by1 - ay0);
  return apx <= fpx && apy <= fpy && (apx < fpx || apy < fpy);
}

// Whether any switched-on collider overlaps the box. When `from` is given, colliders already overlapped at `from`
// don't block a move that steps out of them.
export function solidAt(x0, y0, x1, y1, from = null) {
  for (let j = Math.floor(y0 / COL_CELL); j <= Math.floor(y1 / COL_CELL); j++) {
    if (j < 0) continue;
    for (let i = Math.floor(x0 / COL_CELL); i <= Math.floor(x1 / COL_CELL); i++) {
      if (i < 0 || i >= COL_W) continue;
      const a = colGrid.get(j * COL_W + i);
      if (!a) continue;
      for (const c of a) {
        if (c.off || !overlaps(x0, y0, x1, y1, c.x0, c.y0, c.x1, c.y1)) continue;
        if (steppingOut(x0, y0, x1, y1, c.x0, c.y0, c.x1, c.y1, from)) continue;
        return true;
      }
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

// True when `from` already overlaps the stopping portion of tile (tx, ty) and [x0, y0, x1, y1] moves strictly away
// from it. On a diagonal split tile, checks distance to the split diagonal rather than the full tile AABB so an entity
// can never step deeper into the solid corner.
function steppingOutOfTile(tx, ty, x0, y0, x1, y1, from, stopTile) {
  const X = tx * TILE;
  const Y = ty * TILE;
  if (!from || !overlaps(from[0], from[1], from[2], from[3], X, Y, X + TILE, Y + TILE)) return false;
  if (!tileStops(tx, ty, from[0], from[1], from[2], from[3], stopTile)) return false;
  const s = splitAt(tx, ty);
  if (s) {
    const ownStop = stopTile(tileAt(tx, ty), tx, ty);
    const offStop = stopTile(s.t, s.x, s.y);
    if (ownStop !== offStop) {
      const reach = (px, py) => (s.sx < 0 ? px - X : X + TILE - px) + (s.sy < 0 ? py - Y : Y + TILE - py);
      if (offStop) {
        const fNear = reach(s.sx < 0 ? from[0] : from[2], s.sy < 0 ? from[1] : from[3]);
        const aNear = reach(s.sx < 0 ? x0 : x1, s.sy < 0 ? y0 : y1);
        return aNear > fNear;
      }
      const fFar = reach(s.sx < 0 ? from[2] : from[0], s.sy < 0 ? from[3] : from[1]);
      const aFar = reach(s.sx < 0 ? x1 : x0, s.sy < 0 ? y1 : y0);
      return aFar < fFar;
    }
  }
  return steppingOut(x0, y0, x1, y1, X, Y, X + TILE, Y + TILE, from);
}

export function blocked(x0, y0, x1, y1, self, swim = false, from = null) {
  const stopTile = (t, x, y) => (isWet(t) ? !swim || isReef(x, y) : isSolidTile(t));
  for (let ty = Math.floor(y0 / TILE); ty <= Math.floor((y1 - 0.001) / TILE); ty++) {
    for (let tx = Math.floor(x0 / TILE); tx <= Math.floor((x1 - 0.001) / TILE); tx++) {
      if (!inBounds(tx, ty)) return true;
      if (!tileStops(tx, ty, x0, y0, x1, y1, stopTile)) continue;
      if (steppingOutOfTile(tx, ty, x0, y0, x1, y1, from, stopTile)) continue;
      return true;
    }
  }
  if (solidAt(x0, y0, x1, y1, from)) return true;
  if (from ? !canCross(from, [x0, y0, x1, y1], swim ? PROFILES.swim : PROFILES.walk) : acrossLevels(x0, y0, x1, y1))
    return true;
  for (const e of entities) {
    if (e === self || e.flying || riding(e)) continue;
    const [ex0, ey0, ex1, ey1] = footBox(e);
    if (!overlaps(x0, y0, x1, y1, ex0, ey0, ex1, ey1)) continue;
    if (steppingOut(x0, y0, x1, y1, ex0, ey0, ex1, ey1, from)) continue;
    return true;
  }
  if (swim && !state.sail) {
    for (const [sx0, sy0, sx1, sy1] of shipBoxes(shipObj.facing, shipObj.x, shipObj.y)) {
      if (!overlaps(x0, y0, x1, y1, sx0, sy0, sx1, sy1)) continue;
      if (steppingOut(x0, y0, x1, y1, sx0, sy0, sx1, sy1, from)) continue;
      return true;
    }
  }
  const hull = swim && merchantHull();
  if (hull && hullsMeet(hull, [x0, y0, x1, y1])) {
    if (!steppingOut(x0, y0, x1, y1, hull[0], hull[1], hull[2], hull[3], from)) return true;
  }
  return false;
}

export function canStand(e, x, y) {
  const { w, h } = footOf(e);
  return !blocked(x - w / 2, y - h, x + w / 2, y, e, e.swimming);
}
export const onLand = (x, y) => {
  const { w, h } = footOf(player);
  return !blocked(x - w / 2, y - h, x + w / 2, y, player);
};
export const inWater = (x, y) => isWet(groundAt(x, y - 1));

function canStep(e, x, y) {
  const { w, h } = footOf(e);
  return !blocked(x - w / 2, y - h, x + w / 2, y, e, e.swimming, footBox(e));
}

// Moves `e` as far along (dx, dy) as it can go without hitting anything, binary-searching up to contact when blocked.
function advanceAxis(e, dx, dy) {
  if (canStep(e, e.x + dx, e.y + dy)) {
    e.x += dx;
    e.y += dy;
    return 1;
  }
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 4; i++) {
    const mid = (lo + hi) * 0.5;
    if (canStep(e, e.x + dx * mid, e.y + dy * mid)) lo = mid;
    else hi = mid;
  }
  if (lo > 0) {
    e.x += dx * lo;
    e.y += dy * lo;
  }
  return lo;
}

// Slides the entity sideways when it pushes mostly straight into a corner, preferring `prefer` on ties and checking
// the actual stepped position so a thin post can't be stepped into.
function nudge(e, dx, dy, prefer = 0) {
  const dist = Math.abs(dx || dy);
  if (dist < 1e-4) return false;
  const sides = prefer > 0 ? [1, -1] : [-1, 1];
  for (let k = 1; k <= 6; k++) {
    for (const s of sides) {
      const ox = dy ? s * k : 0;
      const oy = dx ? s * k : 0;
      if (!canStep(e, e.x + ox, e.y + oy) || !canStep(e, e.x + ox + dx, e.y + oy + dy)) continue;
      const step = Math.min(k, dist);
      const mx = dy ? s * step : 0;
      const my = dx ? s * step : 0;
      if (canStep(e, e.x + mx, e.y + my)) {
        e.x += mx;
        e.y += my;
        return true;
      }
    }
  }
  return false;
}

// Largest sub-step in a single move(), so fast movement or knockback can never tunnel through a thin collider or seam.
const MAX_SUB = 2;

// Moves `e` by (dx, dy), as far as it can go, at the pace the ground under it allows (footing in
// js/world/conditions.js). Set `noNudge` when leaning squarely against a pushable thing; set `raw` when the caller
// already scaled velocity by `footing().slows`.
export function move(e, dx, dy, noNudge = false, raw = false) {
  if (!raw && !e.swimming && !e.flying) {
    const { slows } = footing(e.x, e.y);
    dx *= slows;
    dy *= slows;
  }
  const dist = Math.hypot(dx, dy);
  if (!dist) return false;
  const steps = Math.max(1, Math.ceil(dist / MAX_SUB));
  const sx = dx / steps;
  const sy = dy / steps;
  const ax = Math.abs(sx);
  const ay = Math.abs(sy);
  let moved = false;
  for (let i = 0; i < steps; i++) {
    let stepMoved = false;
    let nudgedY = false;
    if (sx) {
      const lo = advanceAxis(e, sx, 0);
      if (lo > 0) stepMoved = true;
      if (lo < 1 && !noNudge && ay <= ax * 0.35 && nudge(e, sx * (1 - lo), 0, Math.sign(sy))) {
        stepMoved = true;
        nudgedY = true;
      }
    }
    if (sy && !nudgedY) {
      const lo = advanceAxis(e, 0, sy);
      if (lo > 0) stepMoved = true;
      if (lo < 1 && !noNudge && ax <= ay * 0.35 && nudge(e, 0, sy * (1 - lo), Math.sign(sx))) stepMoved = true;
    }
    if (stepMoved) moved = true;
    else break;
  }
  return moved;
}

const SEPARATE_SPEED = 45;

function canSeparate(e) {
  if (e.flying || riding(e) || e.seat) return false;
  if (e === player)
    return (
      !state.hop &&
      !state.sail &&
      !state.flight &&
      !state.fade &&
      !player.swimming &&
      !player.grapple &&
      !(player.downT > 0)
    );
  return true;
}

// Gently nudges overlapping people (player and villagers) apart along the axis of least overlap without ever pushing
// anyone into a wall or off a ledge.
export function separateEntities(dt) {
  if (dt <= 0) return;
  const maxStep = SEPARATE_SPEED * dt;
  for (let i = 0; i < entities.length; i++) {
    const a = entities[i];
    if (!canSeparate(a)) continue;
    const fa = footOf(a);
    for (let j = i + 1; j < entities.length; j++) {
      const b = entities[j];
      if (!canSeparate(b)) continue;
      const fb = footOf(b);
      const dx = a.x - b.x;
      const dy = a.y - fa.h / 2 - (b.y - fb.h / 2);
      const ox = (fa.w + fb.w) / 2 - Math.abs(dx);
      const oy = (fa.h + fb.h) / 2 - Math.abs(dy);
      if (ox <= 0 || oy <= 0) continue;
      const pushX = ox < oy;
      const pen = pushX ? ox : oy;
      const sign = pushX ? (dx >= 0 ? 1 : -1) : dy >= 0 ? 1 : -1;
      const total = Math.min(pen, maxStep * 2);
      // NPCs are never pushed by the player; two overlapping roaming villagers can still step apart.
      const lockA = a !== player && (b === player || a.talkT > 0 || !!a.fixed);
      const lockB = b !== player && (a === player || b.talkT > 0 || !!b.fixed);
      const wa = lockA && lockB ? 0 : lockA ? 0 : lockB ? 1 : 0.5;
      const wb = lockA && lockB ? 0 : 1 - wa;
      const sa = total * wa;
      const sb = total * wb;
      if (sa > 0) move(a, pushX ? sign * sa : 0, pushX ? 0 : sign * sa, true, true);
      if (sb > 0) move(b, pushX ? -sign * sb : 0, pushX ? 0 : -sign * sb, true, true);
    }
  }
}

// Faces `e` along (dx, dy), keeping its current facing on exact diagonals if it already matches either axis.
export function faceToward(e, dx, dy) {
  if (!dx && !dy) return;
  if (Math.abs(dx) > Math.abs(dy) + 0.01) e.dir = dx > 0 ? 'right' : 'left';
  else if (Math.abs(dy) > Math.abs(dx) + 0.01) e.dir = dy > 0 ? 'down' : 'up';
  else {
    const h = dx > 0 ? 'right' : 'left';
    const v = dy > 0 ? 'down' : 'up';
    if (e.dir !== h && e.dir !== v) e.dir = v;
  }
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

// ---------- walking pathfinding ----------

const WALK_DIRS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];
const WALK_PATH_WEIGHT = 0.85;
const walkStopTile = (t) => isWet(t) || isSolidTile(t);

// Static walkability for a foot box (ignores moving people so paths stay stable when someone walks by).
function walkStaticBlocked(box, from = null) {
  const [x0, y0, x1, y1] = box;
  for (let ty = Math.floor(y0 / TILE); ty <= Math.floor((y1 - 0.001) / TILE); ty++) {
    for (let tx = Math.floor(x0 / TILE); tx <= Math.floor((x1 - 0.001) / TILE); tx++) {
      if (!inBounds(tx, ty)) return true;
      if (!tileStops(tx, ty, x0, y0, x1, y1, walkStopTile)) continue;
      if (steppingOutOfTile(tx, ty, x0, y0, x1, y1, from, walkStopTile)) continue;
      return true;
    }
  }
  if (solidAt(x0, y0, x1, y1, from)) return true;
  if (from ? !canCross(from, box, PROFILES.walk) : acrossLevels(x0, y0, x1, y1)) return true;
  return false;
}

const tileFoot = (tx, ty) => {
  const cx = (tx + 0.5) * TILE;
  const cy = (ty + 0.5) * TILE;
  return [cx - 5, cy - 4, cx + 5, cy];
};

function walkLineClear(x0, y0, x1, y1) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist / 6));
  let px = x0;
  let py = y0;
  for (let i = 1; i <= steps; i++) {
    const u = i / steps;
    const nx = x0 + (x1 - x0) * u;
    const ny = y0 + (y1 - y0) * u;
    if (walkStaticBlocked([nx - 5, ny - 4, nx + 5, ny], [px - 5, py - 4, px + 5, py])) return false;
    px = nx;
    py = ny;
  }
  return true;
}

const walkHeuristic = (x0, y0, x1, y1) => {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  return (Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy)) * WALK_PATH_WEIGHT;
};

// Shortest static-obstacle-free walking route from (x0, y0) to (x1, y1), preferring village paths and respecting
// buildings, fences, water, and elevation/stairs. Returns a smoothed list of [x, y] waypoints, or null if unreachable.
export function walkRoute(x0, y0, x1, y1, maxNodes = 4000) {
  if (walkLineClear(x0, y0, x1, y1)) return [[x1, y1]];
  const indoors = y0 >= MAP_H * TILE;
  if (indoors !== y1 >= MAP_H * TILE) return null;
  const yMin = indoors ? MAP_H : 0;
  const yMax = indoors ? ROWS : MAP_H;
  const sx = Math.floor(x0 / TILE);
  const sy = Math.floor(y0 / TILE);
  const gx = Math.floor(x1 / TILE);
  const gy = Math.floor(y1 / TILE);
  if (sx < 0 || sx >= MAP_W || sy < yMin || sy >= yMax || gx < 0 || gx >= MAP_W || gy < yMin || gy >= yMax) return null;
  const start = sy * MAP_W + sx;
  const goal = gy * MAP_W + gx;
  const tileCache = new Map();
  const tileOk = (tx, ty) => {
    if (tx < 0 || tx >= MAP_W || ty < yMin || ty >= yMax) return false;
    const k = ty * MAP_W + tx;
    let ok = tileCache.get(k);
    if (ok === undefined) {
      ok = !walkStaticBlocked(tileFoot(tx, ty));
      tileCache.set(k, ok);
    }
    return ok;
  };
  // Check midpoint too so thin fences sitting on a tile seam are never stepped across.
  const edgeOk = (tx, ty, nx, ny) => {
    const f = tileFoot(tx, ty);
    const t = tileFoot(nx, ny);
    const mx = ((tx + nx + 1) * TILE) / 2;
    const my = ((ty + ny + 1) * TILE) / 2;
    const mid = [mx - 5, my - 4, mx + 5, my];
    return !walkStaticBlocked(mid, f) && !walkStaticBlocked(t, mid);
  };
  const gScore = new Map([[start, 0]]);
  const parent = new Map();
  const closed = new Set();
  const heapK = [start];
  const heapF = [walkHeuristic(sx, sy, gx, gy)];
  const push = (k, f) => {
    let idx = heapK.length;
    heapK.push(k);
    heapF.push(f);
    while (idx > 0) {
      const p = (idx - 1) >> 1;
      if (heapF[p] <= f) break;
      heapK[idx] = heapK[p];
      heapF[idx] = heapF[p];
      idx = p;
    }
    heapK[idx] = k;
    heapF[idx] = f;
  };
  const pop = () => {
    const top = heapK[0];
    const lastK = heapK.pop();
    const lastF = heapF.pop();
    const n = heapK.length;
    if (n) {
      let idx = 0;
      while (true) {
        const l = idx * 2 + 1;
        const r = l + 1;
        let best = -1;
        let bestF = lastF;
        if (l < n && heapF[l] < bestF) [best, bestF] = [l, heapF[l]];
        if (r < n && heapF[r] < bestF) best = r;
        if (best < 0) break;
        heapK[idx] = heapK[best];
        heapF[idx] = heapF[best];
        idx = best;
      }
      heapK[idx] = lastK;
      heapF[idx] = lastF;
    }
    return top;
  };
  let found = false;
  let expanded = 0;
  while (heapK.length && expanded < maxNodes) {
    const cur = pop();
    if (closed.has(cur)) continue;
    if (cur === goal) {
      found = true;
      break;
    }
    closed.add(cur);
    expanded++;
    const tx = cur % MAP_W;
    const ty = (cur - tx) / MAP_W;
    const cg = gScore.get(cur);
    for (const [dx, dy, step] of WALK_DIRS) {
      const nx = tx + dx;
      const ny = ty + dy;
      if (nx < 0 || nx >= MAP_W || ny < yMin || ny >= yMax) continue;
      const nk = ny * MAP_W + nx;
      if (closed.has(nk)) continue;
      if (nk !== goal && !tileOk(nx, ny)) continue;
      if (dx && dy) {
        if (!tileOk(tx + dx, ty) || !tileOk(tx, ty + dy)) continue;
        if (!edgeOk(tx, ty, tx + dx, ty) || !edgeOk(tx, ty, tx, ty + dy)) continue;
      }
      if (!edgeOk(tx, ty, nx, ny)) continue;
      const mult = tileAt(nx, ny) === T.PATH ? WALK_PATH_WEIGHT : 1;
      const ng = cg + step * mult;
      if (ng >= (gScore.get(nk) ?? Infinity)) continue;
      gScore.set(nk, ng);
      parent.set(nk, cur);
      push(nk, ng + walkHeuristic(nx, ny, gx, gy));
    }
  }
  if (!found) return null;
  const raw = [];
  for (let k = goal; k !== start; k = parent.get(k)) {
    const tx = k % MAP_W;
    const ty = (k - tx) / MAP_W;
    raw.push([(tx + 0.5) * TILE, (ty + 0.5) * TILE]);
  }
  raw.reverse();
  if (raw.length) raw[raw.length - 1] = [x1, y1];
  else raw.push([x1, y1]);
  const route = [];
  let [cx, cy] = [x0, y0];
  let idx = 0;
  while (idx < raw.length) {
    let far = idx;
    for (let j = idx + 1; j < raw.length; j++) {
      if (walkLineClear(cx, cy, raw[j][0], raw[j][1])) far = j;
      else break;
    }
    route.push(raw[far]);
    [cx, cy] = raw[far];
    idx = far + 1;
  }
  return route;
}
