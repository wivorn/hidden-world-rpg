// Sailing the longship: boarding and going ashore, steering through the sixteen points of the compass, the ship's
// hull against the land and anything in the water, and the sail itself.

import {
  MAP_W,
  SPR,
  Sfx,
  T,
  TILE,
  boosting,
  boxDist,
  canStand,
  hullsMeet,
  inBounds,
  isReef,
  merchantHull,
  nearDragon,
  nearTreasure,
  particles,
  pirateHulls,
  player,
  rand,
  readInput,
  sailBoost,
  seaCurrent,
  shipObj,
  startHop,
  state,
  stowPack,
  tileStops,
  waterDepth,
  whirl,
  whirlSail,
} from '../game.js';

export const isHorizontal = (dir) => dir === 'left' || dir === 'right';
// shipObj.facing is 16-way (clockwise from east in 22.5° steps); shipObj.dir stays 4-way for the rider.
export const SHIP_FACINGS = [
  'right',
  'ese',
  'se',
  'sse',
  'down',
  'ssw',
  'sw',
  'wsw',
  'left',
  'wnw',
  'nw',
  'nnw',
  'up',
  'nne',
  'ne',
  'ene',
];
export const FACING_STEP = Math.PI / 8;
export const FACING_DIR = {
  ene: 'right',
  ne: 'right',
  ese: 'right',
  se: 'right',
  wnw: 'left',
  nw: 'left',
  wsw: 'left',
  sw: 'left',
  sse: 'down',
  ssw: 'down',
  nne: 'up',
  nnw: 'up',
};
export const shipAngle = (f) => SHIP_FACINGS.indexOf(f) * FACING_STEP;
export const onAxis = (f) => isHorizontal(f) || f === 'up' || f === 'down';

export function faceShip(o, f) {
  o.facing = f;
  o.dir = FACING_DIR[f] || f;
}

// How far along the keel, on screen, each of a slanted hull's three boxes sits from the next.
function keelStep(facing) {
  const a = shipAngle(facing);
  return [27 * Math.cos(a), 16.3 * Math.sin(a)];
}

export function shipBox(facing, x, y) {
  if (isHorizontal(facing)) return [x - 44, y - 12, x + 44, y + 2];
  if (onAxis(facing)) return [x - 16, y - 50, x + 16, y + 2];
  const [dx, dy] = keelStep(facing).map(Math.abs);
  return [x - dx - 16, y - 24 - dy, x + dx + 16, y - 10 + dy];
}

// A slanted hull is covered by three boxes stepped along the keel instead of its loose bounding box.
export function shipBoxes(facing, x, y) {
  if (onAxis(facing)) return [shipBox(facing, x, y)];
  const [dx, dy] = keelStep(facing);
  return [-1, 0, 1].map((k) => [x + k * dx - 16, y - 24 + k * dy, x + k * dx + 16, y - 10 + k * dy]);
}

// Ships come round a point at a time toward heading `a` rather than snapping to it, so going about takes a
// moment; `free(f)` says whether the hull has room to swing to facing f.
const SHIP_TURN = 0.075; // seconds per point of the compass
export function steerShip(o, a, dt, free) {
  const i = SHIP_FACINGS.indexOf(o.facing);
  // points still to turn, -8..8, held a little past each sector's edge so near-boundary courses don't flicker
  const off = ((((a / FACING_STEP - i) % 16) + 24) % 16) - 8;
  if (Math.abs(off) < 0.8) {
    o.helm = null;
    return;
  }
  // dead astern either way round will do, so keep going whichever way she's already swinging
  const way = Math.abs(off) > 7 && o.helm ? o.helm.way : Math.sign(off);
  if (!o.helm || o.helm.way !== way) o.helm = { way, t: SHIP_TURN };
  if ((o.helm.t += dt) < SHIP_TURN) return;
  o.helm.t = 0;
  const nf = SHIP_FACINGS[(i + way + 16) % 16];
  if (free(nf)) faceShip(o, nf);
}

// `self` is a pirate ship testing its own way, which mustn't run into itself.
export function shipBlocked(facing, x, y, self = null) {
  const hulls = [merchantHull(), ...pirateHulls(self)].filter(Boolean);
  for (const [x0, y0, x1, y1] of shipBoxes(facing, x, y)) {
    if (hulls.some((h) => hullsMeet(h, [x0, y0, x1, y1]))) return true;
    for (let ty = Math.floor(y0 / TILE); ty <= Math.floor(y1 / TILE); ty++) {
      for (let tx = Math.floor(x0 / TILE); tx <= Math.floor(x1 / TILE); tx++) {
        if (
          !inBounds(tx, ty) ||
          tileStops(
            tx,
            ty,
            x0,
            y0,
            x1 + 1,
            y1 + 1,
            (t, rx, ry) => t !== T.WATER || isReef(rx, ry) || waterDepth(ry * MAP_W + rx) < 6,
          )
        )
          return true;
      }
    }
  }
  return false;
}

export function deckPos() {
  const d = SPR.ship.dirs[shipObj.facing];
  return { x: shipObj.x + d.seat[0] - d.ox, lift: d.oy - d.seat[1] - 5 };
}

function shipDist() {
  const [x0, y0, x1, y1] = shipBox(shipObj.facing, shipObj.x, shipObj.y);
  const dx = Math.max(x0 - player.x, 0, player.x - x1);
  const dy = Math.max(y0 - player.y, 0, player.y - y1);
  return Math.hypot(dx, dy);
}

const nearShip = () => !state.sail && !state.flight && !state.hop && shipDist() < 56;

// What SPACE climbs aboard: the ship or a perched dragon, whichever is closer when both are in reach.
export function nearMount() {
  const d = nearDragon();
  if (!nearShip()) return d;
  return d && boxDist(d.obj.col) < shipDist() ? d : 'ship';
}

// A treasure chest in reach as well: SPACE goes to whichever is closer, the chest on a tie.
export function treasureFirst() {
  const t = nearTreasure();
  const m = t && nearMount();
  if (!m) return !!t;
  const td = t.col ? boxDist(t.col) : Math.hypot(t.x - player.x, t.y - player.y);
  return td <= (m === 'ship' ? shipDist() : boxDist(m.obj.col));
}

export function board() {
  const deck = deckPos();
  player.swimming = false;
  stowPack();
  startHop(deck.x, shipObj.y, 0, deck.lift, () => {
    state.sail = { vx: 0, vy: 0, wakeT: 0, shoreT: 0, shore: null };
    shipObj.rider = player.look;
    player.flying = true;
    Sfx.thunk();
  });
}

// Nearest walkable spot just off the hull, or null when out at sea.
export function shoreSpot() {
  const [x0, y0, x1, y1] = shipBox(shipObj.facing, shipObj.x, shipObj.y);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  let best = null;
  let bestD = Infinity;
  for (let r = 8; r <= 50; r += 6) {
    for (let a = 0; a < 24; a++) {
      const ang = (a / 24) * Math.PI * 2;
      const x = cx + Math.cos(ang) * ((x1 - x0) / 2 + r);
      const y = cy + Math.sin(ang) * ((y1 - y0) / 2 + r);
      if (!canStand(player, x, y)) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d < bestD) {
        bestD = d;
        best = { x, y };
      }
    }
  }
  return best;
}

export function disembark() {
  const spot = shoreSpot();
  if (!spot) return;
  const deck = deckPos();
  shipObj.rider = null;
  state.sail = null;
  player.x = deck.x;
  player.y = shipObj.y;
  startHop(spot.x, spot.y, deck.lift, 0, () => {
    player.flying = false;
    Sfx.land();
  });
}

export function sternPos() {
  const { x, y, facing } = shipObj;
  if (facing === 'right') return [x - 44, y - 2];
  if (facing === 'left') return [x + 44, y - 2];
  if (facing === 'down') return [x, y - 50];
  if (facing === 'up') return [x, y + 2];
  const a = shipAngle(facing);
  return [x - 42 * Math.cos(a), y - 21 - 19 * Math.sin(a)];
}

// The ship goes where it's sailed plus wherever the water under it is running (see seaCurrent), and turns to face
// the way it's going.
export function updateSail(dt) {
  if (whirlSail(dt)) return;
  const s = state.sail;
  const o = shipObj;
  const [ix, iy] = readInput();
  const full = boosting() && (ix || iy);
  const max = (full ? 170 : 95) * sailBoost();
  const k = 1 - Math.exp(-dt * (ix || iy ? 1.1 : 0.6));
  s.vx += (ix * max - s.vx) * k;
  s.vy += (iy * max - s.vy) * k;
  const grip = seaCurrent(s, o, dt);
  if (whirl.sink) return;
  const gx = s.vx * grip + s.cx;
  const gy = s.vy * grip + s.cy;

  const nx = o.x + gx * dt;
  if (!shipBlocked(o.facing, nx, o.y)) o.x = nx;
  else [s.vx, s.cx] = [s.vx * -0.2, s.cx * -0.2];
  const ny = o.y + gy * dt;
  if (!shipBlocked(o.facing, o.x, ny)) o.y = ny;
  else [s.vy, s.cy] = [s.vy * -0.2, s.cy * -0.2];

  // she comes round to the helm straight away, even while the way she's carrying still has her going the old way
  if (ix || iy || Math.hypot(gx, gy) > 15) {
    steerShip(o, ix || iy ? Math.atan2(iy, ix) : Math.atan2(gy, gx), dt, (f) => !shipBlocked(f, o.x, o.y));
  }
  player.x = o.x;
  player.y = o.y;

  const speed = Math.hypot(gx, gy);
  s.wakeT -= dt;
  if (speed > 20 && s.wakeT <= 0) {
    s.wakeT = full ? 0.025 : 0.045;
    const [wx, wy] = sternPos();
    const r = (rand() - 0.5) * 6;
    const a = shipAngle(o.facing);
    const spread = [-Math.sin(a) * r, Math.cos(a) * r];
    particles.push({
      type: 'wake',
      layer: 'water',
      x: wx + spread[0],
      y: wy + spread[1],
      vx: -s.vx * 0.15,
      vy: -s.vy * 0.15,
      life: 0,
      max: 1.4,
    });
    const side = rand() < 0.5 ? -1 : 1;
    const t = rand() * 2 - 1;
    const [hx, hy] = !onAxis(o.facing)
      ? [o.x + t * 37 * Math.cos(a), o.y - 14 + t * 21 * Math.sin(a) + side * 6]
      : isHorizontal(o.facing)
        ? [o.x + (rand() - 0.5) * 70, o.y + 2]
        : [o.x + side * 15, o.y - rand() * 48];
    particles.push({ type: 'wake', layer: 'water', x: hx, y: hy, vx: 0, vy: 0, life: 0, max: 0.8 });
  }

  s.shoreT -= dt;
  if (s.shoreT <= 0) {
    s.shoreT = 0.2;
    s.shore = shoreSpot();
  }
}
