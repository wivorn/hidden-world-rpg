// Pushing things along the ground: walking into one for a moment sets it moving, and the player walks along behind it.
// What can be pushed goes by the `weight` on its kind's row in js/world/things.js. It stops at whatever would stop someone
// walking, and before a doorway, so it can't shut anyone in; on ice it shoots off and slides till something stops it.
// Pushed into water, one that `floats` bobs away, and one that `fills` makes a stepping stone of a river or a lake, or
// is gone to the bottom of the sea.

import {
  DIR_VEC,
  MAP_H,
  MAP_W,
  PAL,
  REGROW_TIME,
  SPR,
  Sfx,
  T,
  TILE,
  alive,
  animals,
  blocked,
  buildings,
  canUseTool,
  changeGround,
  ctx,
  currentAt,
  defineFeature,
  dog,
  doorX,
  drawArm,
  dust,
  earshot,
  forceAt,
  groundAt,
  iceUnder,
  inBounds,
  inland,
  isWet,
  likeOf,
  makeCanvas,
  map,
  moment,
  move,
  muse,
  objectById,
  objects,
  placeCollider,
  player,
  rand,
  readInput,
  rect,
  seaSplash,
  sheep,
  skipRipple,
  solidAt,
  state,
  terrainAt,
  tileAt,
  waterfallLanding,
} from '../game.js';

// How long a thing's leant on before it moves, in seconds, and how fast it then goes, in px/s.
const PUSHES = { light: { lean: 0.15, speed: 40 }, heavy: { lean: 0.4, speed: 20 } };
const RUN_PUSH = 1.4;
// How close the player's feet come to a thing to be up against it.
const TOUCH = 4;
// On ice or slopes: how fast it shoots off, drag rates, max rolling speed, and when it stops.
const ICE_SPEED = 90;
const ICE_DRAG = 0.35;
const SLOPE_DRAG = 0.8;
const DRY_DRAG = 4.5;
const SLOPE_MAX = 110;
const ICE_STOP = 8;
const DOOR_ROOM = 14;

let leaning = null;
let leanT = 0;
let rumbleT = 0;
const sliding = new Set();
const plunging = new Set();
const afloat = new Set();

export const isPushing = (e) => e === player && state.time - (player.pushedAt ?? -9) < 0.1;

// Whether a box is in a doorway's way, indoors or out.
function atDoor(x0, y0, x1, y1) {
  for (const x of [x0 - DOOR_ROOM, x1 + DOOR_ROOM])
    for (const y of [y0 - DOOR_ROOM, y1 + DOOR_ROOM])
      if (tileAt(Math.floor(x / TILE), Math.floor(y / TILE)) === T.DOOR) return true;
  return buildings.some((b) => {
    const d = SPR[b.key].door;
    if (!d) return false;
    const mid = doorX(b);
    return x1 > mid - d.w / 2 - 6 && x0 < mid + d.w / 2 + 6 && y1 > b.y - 4 && y0 < b.y + DOOR_ROOM + 6;
  });
}

// Whether thing `o` has room at (x, y), the player aside.
function hasRoom(o, x, y) {
  const f = SPR[o.key].foot;
  const box = [x - f.w / 2, y - f.h, x + f.w / 2, y];
  const [x0, y0, x1, y1] = box;
  const on = (a) => x1 > a.x - 5 && x0 < a.x + 5 && y1 > a.y - 4 && y0 < a.y;
  if (atDoor(x0, y0, x1, y1) || sheep.some(on) || on(dog) || animals.some((a) => alive(a) && on(a))) return false;
  o.col.off = true;
  const free = !blocked(x0, y0, x1, y1, player);
  o.col.off = false;
  return free;
}

// Moves thing `o` if there's room; whether there was. Where it stood first is kept, to go back to.
function shift(o, dx, dy) {
  if (!hasRoom(o, o.x + dx, o.y + dy)) return false;
  o.home ||= { x: o.x, y: o.y };
  o.x += dx;
  o.y += dy;
  placeCollider(o);
  return true;
}

// Puts a thing that's been pushed back where it first stood.
export function sendHome(o) {
  if (!o.home) return;
  Object.assign(o, o.home);
  delete o.home;
  delete o.afloat;
  o.lift = 0;
  for (const set of [sliding, plunging, afloat]) set.delete(o);
}

// The thing the player's walking straight up against, and the way they're going, or null.
function leantOn() {
  if (state.hop || !canUseTool() || player.jumpT >= 0 || player.chop || player.pour) return null;
  const [ix, iy] = readInput();
  const len = Math.hypot(ix, iy);
  const [vx, vy] = DIR_VEC[player.dir];
  if (len < 0.25 || (ix * vx + iy * vy) / len < 0.7) return null;
  const [px, py] = [player.x + vx * TOUCH, player.y + vy * TOUCH];
  const o = state.hittables.find((t) => {
    const c = t.col;
    if (!c || c.off || px + 5 <= c.x0 || px - 5 >= c.x1 || py <= c.y0 || py - 4 >= c.y1) return false;
    // squarely: at a corner of it, they slip past instead
    if (vx ? player.y - 2 < c.y0 || player.y - 2 > c.y1 : player.x < c.x0 || player.x > c.x1) return false;
    return likeOf(t).weight && t.key !== 'looseRock' && t.burnT === undefined;
  });
  return o ? { o, vx, vy } : null;
}

// Walks the player up against the thing they're leaning on, without slipping off round it. Whether there is one.
export function walkAgainst(dx, dy, raw = false) {
  const at = leantOn();
  if (!at) return false;
  move(player, dx, dy, true, raw);
  return true;
}

function updatePushing(dt) {
  slideOn(dt);
  plunge(dt);
  drift(dt);
  const at = leantOn();
  if (!at || at.o !== leaning) {
    leaning = at?.o || null;
    leanT = 0;
    return;
  }
  const { o, vx, vy } = at;
  const { lean, speed } = PUSHES[likeOf(o).weight];
  const was = leanT;
  if ((leanT += dt) < lean) return;
  if (was < lean) moment('push', o.x, o.y, { thing: o });
  player.pushedAt = state.time;
  const step = speed * (player.running ? RUN_PUSH : 1) * dt;
  if (!shift(o, vx * step, vy * step)) return tipIn(o, vx, vy) || tipOff(o, vx, vy);
  move(player, vx * step, vy * step);
  if (iceUnder(o)) shootOff(o, vx, vy);
  else if (terrainAt(o.x, o.y - 1).slopeDir) startRoll(o, vx * speed, vy * speed);
  if ((rumbleT -= dt) <= 0) {
    rumbleT = 0.22;
    Sfx.step(likeOf(o).weight === 'heavy' ? 'stone' : 'wood', 2);
    if (rand() < 0.5) dust(o.x - vx * 6, o.y - vy * 2);
  }
}

// ---------- on ice & slopes ----------

function shootOff(o, vx, vy) {
  o.slideX = vx * ICE_SPEED;
  o.slideY = vy * ICE_SPEED;
  sliding.add(o);
  Sfx.swish(0.6);
}

function startRoll(o, vx, vy) {
  o.slideX = vx;
  o.slideY = vy;
  sliding.add(o);
}

function slideOn(dt) {
  for (const o of sliding) {
    const onIce = iceUnder(o);
    const [fx, fy] = onIce ? [0, 0] : forceAt(o.x, o.y - 1);
    const onSlope = !!(fx || fy) && !terrainAt(o.x, o.y - 1).wet;
    if (onSlope) {
      o.slideX += fx * dt;
      o.slideY += fy * dt;
      const sp = Math.hypot(o.slideX, o.slideY);
      if (sp > SLOPE_MAX) {
        o.slideX *= SLOPE_MAX / sp;
        o.slideY *= SLOPE_MAX / sp;
      }
    }
    const drag = onIce ? ICE_DRAG : onSlope ? SLOPE_DRAG : DRY_DRAG;
    const k = Math.exp(-dt * drag);
    o.slideX *= k;
    o.slideY *= k;
    const room = shift(o, o.slideX * dt, o.slideY * dt);
    if (!room) {
      const across = Math.abs(o.slideX) > Math.abs(o.slideY);
      const dvx = across ? Math.sign(o.slideX) : 0;
      const dvy = across ? 0 : Math.sign(o.slideY);
      Sfx.thunk(0.6 * earshot(o.x, o.y));
      if (!tipIn(o, dvx, dvy)) tipOff(o, dvx, dvy);
    }
    if (!room || o.hidden || (!onIce && !onSlope && Math.hypot(o.slideX, o.slideY) < ICE_STOP)) sliding.delete(o);
  }
}

// ---------- in the water ----------

const PLUNGE_TIME = 0.3;
// as good as for ever: a stepping stone stays
const FOR_GOOD = 1e9;
// How fast a thing first floats off, how it slows, and the pace it bobs on at.
const FLOAT_OFF = 45;
const FLOAT_DRAG = 0.6;
const FLOAT_ON = 9;
// How much quicker than the swimmer what they push goes, so it keeps just ahead.
const SWIM_PUSH = 1.1;

const wetUnder = (x, y) => y < MAP_H * TILE && isWet(groundAt(x, y - 1));

// Tips thing `o` into the water right ahead of it, if there's any and it goes in water.
function tipIn(o, vx, vy) {
  const { floats, fills } = likeOf(o);
  if (!floats && !fills) return;
  const f = SPR[o.key].foot;
  let [tx, ty] = [
    Math.floor((o.x + vx * (f.w / 2 + 4)) / TILE),
    Math.floor((o.y - f.h / 2 + vy * (f.h / 2 + 4)) / TILE),
  ];
  // on a slanting bank the tile at the edge is half land, and it goes in the next one
  if (!isWet(tileAt(tx, ty))) [tx, ty] = [tx + vx, ty + vy];
  const [x, y] = [(tx + 0.5) * TILE, ty * TILE + 12];
  if (ty >= MAP_H || !isWet(tileAt(tx, ty)) || Math.hypot(x - o.x, y - o.y) > f.w + TILE) return;
  o.col.off = true;
  if (solidAt(x - 5, y - 6, x + 5, y)) {
    o.col.off = false;
    return;
  }
  o.home ||= { x: o.x, y: o.y };
  o.plunge = { fx: o.x, fy: o.y, x, y, vx, vy, t: 0 };
  sliding.delete(o);
  plunging.add(o);
  Sfx.swish(0.6);
  return true;
}

// Tips thing `o` off a ledge or cliff edge onto lower standable ground right beyond it.
function tipOff(o, vx, vy) {
  if (!vx && !vy) return false;
  const fromH = terrainAt(o.x, o.y - 1).height;
  if (fromH < 2) return false;
  const f = SPR[o.key].foot;
  const tx = Math.floor(o.x / TILE);
  const ty = Math.floor((o.y - 1) / TILE);
  let nx = tx + vx;
  let ny = ty + vy;
  // step across a south cliff face (up to 4 rows) to reach the lower ground at its foot
  let steps = 0;
  while (steps < 4 && inBounds(nx, ny) && tileAt(nx, ny) === T.CLIFF) {
    nx += vx;
    ny += vy;
    steps++;
  }
  if (!inBounds(nx, ny)) return false;
  const x = vx ? (nx + 0.5) * TILE : o.x;
  const y = vy ? (ny + 0.7) * TILE : o.y;
  const dest = terrainAt(x, y - 1);
  if (!dest.standsOn || dest.height >= fromH || !hasRoom(o, x, y)) return false;
  if (Math.hypot(x - o.x, y - o.y) > f.w + (steps + 1) * TILE + 8) return false;
  o.col.off = true;
  o.home ||= { x: o.x, y: o.y };
  o.plunge = { fx: o.x, fy: o.y, x, y, vx, vy, t: 0, land: true };
  sliding.delete(o);
  plunging.add(o);
  Sfx.swish(0.6);
  return true;
}

function plunge(dt) {
  for (const o of plunging) {
    const p = o.plunge;
    p.t = Math.min(1, p.t + dt / PLUNGE_TIME);
    const arc = p.land ? 14 : 7;
    Object.assign(o, {
      x: p.fx + (p.x - p.fx) * p.t,
      y: p.fy + (p.y - p.fy) * p.t,
      lift: Math.sin(p.t * Math.PI) * arc,
    });
    if (p.t < 1) continue;
    plunging.delete(o);
    delete o.plunge;
    o.lift = 0;
    if (p.land) {
      o.col.off = false;
      placeCollider(o);
      dust(o.x, o.y);
      Sfx.thunk(0.8 * earshot(o.x, o.y));
      if (iceUnder(o)) shootOff(o, p.vx, p.vy);
      else if (terrainAt(o.x, o.y - 1).slopeDir) startRoll(o, p.vx * 35, p.vy * 35);
    } else {
      goIn(o, p.vx, p.vy);
    }
  }
}

// Thing `o` has gone into the water where it is, heading (vx, vy).
function goIn(o, vx = 0, vy = 0) {
  const heavy = likeOf(o).weight === 'heavy';
  seaSplash(o.x, o.y - 2, heavy ? 1.8 : 1);
  Sfx.splash((heavy ? 0.8 : 0.5) * earshot(o.x, o.y));
  o.regrowT = REGROW_TIME;
  o.col.off = true;
  if (likeOf(o).floats) {
    moment('floatOff', o.x, o.y, { thing: o });
    return floatOff(o, vx, vy);
  }
  const i = Math.floor((o.y - 1) / TILE) * MAP_W + Math.floor(o.x / TILE);
  o.hidden = true;
  if (inland[i] || map[i] === T.SPRING) {
    changeGround(i, T.STEP, FOR_GOOD);
    Sfx.thunk(0.8 * earshot(o.x, o.y));
    moment('steppingStone', o.x, o.y, { thing: o });
  } else {
    muse('Glug, glug... all the way to the bottom.');
    moment('sank', o.x, o.y, { thing: o });
  }
}

function floatOff(o, vx, vy) {
  o.afloat = { vx: vx * FLOAT_OFF, vy: vy * FLOAT_OFF, dx: vx, dy: vy };
  afloat.add(o);
}

// Half as wide as a thing lies in the water.
const FLOAT_HALF = 8;
const canFloat = (x, y) =>
  wetUnder(x - FLOAT_HALF, y) && wetUnder(x + FLOAT_HALF, y) && !solidAt(x - FLOAT_HALF, y - 5, x + FLOAT_HALF, y);

// A swimmer going (ix, iy), `step` px this frame, pushes along anything afloat that's ahead of them. Whether it holds
// them up, with nowhere to go itself.
export function pushAfloat(ix, iy, step, dt) {
  for (const o of afloat) {
    const a = o.afloat;
    const [dx, dy] = [o.x - player.x, o.y - player.y];
    if (!a || Math.abs(dx) > FLOAT_HALF + 5 + step || Math.abs(dy) > 6 + step || dx * ix + dy * iy <= 0) continue;
    const [goX, goY] = [ix * step * SWIM_PUSH, iy * step * SWIM_PUSH];
    const free = { x: !!ix && canFloat(o.x + goX, o.y), y: !!iy && canFloat(o.x, o.y + goY) };
    Object.assign(a, { vx: free.x ? goX / dt : 0, vy: free.y ? goY / dt : 0, dx: ix, dy: iy });
    if (!free.x && !free.y) return true;
  }
  return false;
}

// What's afloat drifts on the way it was pushed, turning back off whatever it meets, till it's time it was home again.
function drift(dt) {
  for (const o of afloat) {
    const a = o.afloat;
    if (!a || o.hidden) {
      delete o.afloat;
      afloat.delete(o);
      continue;
    }
    // the water's frozen round it: it's only standing there now
    if (!wetUnder(o.x, o.y)) {
      delete o.afloat;
      afloat.delete(o);
      Object.assign(o, { regrowT: 0 });
      o.col.off = false;
      continue;
    }
    const k = Math.exp(-dt * FLOAT_DRAG);
    const [cx, cy] = currentAt(o.x, o.y - 1);
    if (cx || cy) {
      const to = waterfallLanding(o.x, o.y - 1);
      if (to && canFloat(to.x, to.y)) {
        afloat.delete(o);
        delete o.afloat;
        o.plunge = { fx: o.x, fy: o.y, ...to, vx: Math.sign(cx), vy: Math.sign(cy), t: 0 };
        plunging.add(o);
        continue;
      }
    }
    const [wx, wy] = cx || cy ? [cx * 0.75, cy * 0.75] : [a.dx * FLOAT_ON, a.dy * FLOAT_ON];
    a.vx = a.vx * k + wx * (1 - k) + Math.sin(state.time * 0.7 + o.phase) * 4 * dt;
    a.vy = a.vy * k + wy * (1 - k) + Math.cos(state.time * 0.5 + o.phase) * 4 * dt;
    if (canFloat(o.x + a.vx * dt, o.y)) o.x += a.vx * dt;
    else Object.assign(a, { vx: -a.vx * 0.5, dx: -a.dx });
    if (canFloat(o.x, o.y + a.vy * dt)) o.y += a.vy * dt;
    else Object.assign(a, { vy: -a.vy * 0.5, dy: -a.dy });
    placeCollider(o);
    if (rand() < dt * 0.7) skipRipple(o.x, o.y);
  }
}

// Ice that melts under a thing drops it in the water.
function thawUnder() {
  for (const o of objects) if (o.home && !o.hidden && !o.afloat && !o.plunge && o.col && wetUnder(o.x, o.y)) goIn(o);
}

// ---------- drawing ----------

// A picture turned over onto its side, its lit left side uppermost.
const lying = new WeakMap();
function onItsSide(img) {
  let c = lying.get(img);
  if (c) return c;
  c = makeCanvas(img.height, img.width);
  const g = c.getContext('2d');
  g.translate(img.height, 0);
  g.rotate(Math.PI / 2);
  g.drawImage(img, 0, 0);
  lying.set(img, c);
  return c;
}

// Something that floats, upright at (sx, sy): tipping over as it goes in, then bobbing on its side, the bottom of it
// under the water and foam along the waterline.
export function drawAfloat(o, img, sx, sy) {
  const mid = sx + Math.floor(img.width / 2);
  if (o.plunge) {
    ctx.save();
    ctx.translate(mid, sy + img.height / 2);
    ctx.rotate((o.plunge.t * Math.PI) / 2);
    ctx.drawImage(img, -Math.floor(img.width / 2), -img.height / 2);
    ctx.restore();
    return;
  }
  const side = onItsSide(img);
  const h = side.height - 4;
  const x = mid - Math.floor(side.width / 2);
  const y = sy + img.height - h + Math.round(Math.sin(state.time * 2.5 + o.phase));
  ctx.drawImage(side, 0, 0, side.width, h, x, y, side.width, h);
  rect(ctx, x, y + h, side.width, 1, PAL.foam);
}

// Both hands out against it: ahead side on, down toward the viewer from in front, and up and away from behind.
export function drawPushArms(e, x, top) {
  if (e.dir === 'left' || e.dir === 'right') {
    const s = e.dir === 'right' ? 1 : -1;
    drawArm(e, x, top + 11, x + s * 7, top + 12);
    return;
  }
  const reach = e.dir === 'down' ? 5 : -3;
  for (const s of [-1, 1]) drawArm(e, x + s * 5, top + 11, x + s * 5, top + 11 + reach);
}

defineFeature({
  id: 'pushing',
  update: updatePushing,
  on: { groundChanged: thawUnder },
  // each thing that's been pushed, by its id, and where it is now
  save: () => objects.filter((o) => o.home && !o.hidden).map((o) => [o.id, Math.round(o.x), Math.round(o.y)]),
  load(saved = []) {
    for (const o of objects) {
      if (!o.home) continue;
      sendHome(o);
      placeCollider(o);
    }
    for (const [id, x, y] of saved) {
      const o = objectById.get(id);
      if (!o?.col) continue;
      o.home = { x: o.x, y: o.y };
      Object.assign(o, { x, y });
      placeCollider(o);
      if (likeOf(o).floats && wetUnder(x, y)) {
        Object.assign(o, { regrowT: REGROW_TIME });
        o.col.off = true;
        floatOff(o, 0, 0);
      }
    }
  },
});
