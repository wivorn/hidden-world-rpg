// The player on foot and in the water: walking and running, jumping (and over fences and logs), swimming strokes,
// sliding on ice, and stepping into lava.

import {
  DIR_VEC,
  GROWN,
  JUMP_HEIGHT,
  JUMP_TIME,
  Sfx,
  T,
  TILE,
  blocked,
  canSprint,
  canStand,
  carrying,
  currentAt,
  dust,
  earshot,
  elevationAt,
  faceToward,
  fedBoost,
  footBox,
  footElevation,
  footing,
  groundAt,
  has,
  inGrotto,
  inPuddle,
  move,
  muse,
  npcs,
  objects,
  onLand,
  overTheFalls,
  pal,
  particles,
  player,
  pushAfloat,
  rand,
  readInput,
  solidAt,
  splashStep,
  startHop,
  state,
  stats,
  surfaceUnder,
  sweptAlong,
  terrainAt,
  updateDoors,
  updateDown,
  updateStamina,
  updateSurf,
  wadeIn,
  walkAgainst,
  waterDepthAt,
  waterfallLanding,
} from '../game.js';

const JUMP_BUFFER = 0.1;
let jumpBuf = 0;

export function jump() {
  if (player.swimming) return;
  if (player.jumpT >= 0 || state.hop) {
    jumpBuf = JUMP_BUFFER;
    return;
  }
  jumpBuf = 0;
  Sfx.jump();
  const over = fenceHopSpot();
  if (over && over.log && !player.running) {
    player.jumpT = 0;
    muse('Too big to hop from standing still. With a run-up, maybe?');
    return;
  }
  if (over) {
    startHop(over.x, over.y, 0, 0, () => {
      player.flying = false;
      dust(player.x, player.y);
      Sfx.land();
    });
    return;
  }
  const lava = lavaSpot();
  if (lava) return jumpInLava(lava);
  const spot = diveSpot();
  if (!spot) {
    player.jumpT = 0;
    if (onIce()) iceSkid();
    for (const n of npcs) if (n.followT > 0 && n.jumpT < 0) n.jumpDelay = 0.12 + rand() * 0.1;
    const f = state.follower;
    if (f && f.stage < GROWN && !f.flying && f.jumpT < 0) f.jumpDelay = 0.15;
    return;
  }
  hopIntoWater(spot);
}

// A hop into the water at `spot`, to swim there.
function hopIntoWater(spot) {
  startHop(spot.x, spot.y, 0, 0, () => {
    player.flying = false;
    player.swimming = true;
    splash(player.x, player.y);
    Sfx.splash();
  });
}

// Where a jump from the shore edge would land in the sea, or null when not at an edge.
// A fence right in front of the player, and clear ground just beyond it to land on.
const FENCES = new Set(['fenceH', 'fenceV', 'post', 'fallenLog']);
export function fenceHopSpot() {
  if (state.indoors || player.swimming || player.flying || state.hop || state.sail) return null;
  const [vx, vy] = DIR_VEC[player.dir];
  const near = objects.filter(
    (o) => FENCES.has(o.key) && !o.col.off && Math.abs(o.x - player.x) < 32 && Math.abs(o.y - player.y) < 32,
  );
  const hitBy = (x, y) => near.find(({ col: c }) => x + 5 > c.x0 && x - 5 < c.x1 && y > c.y0 && y - 4 < c.y1);
  let d = 1;
  while (d <= 6 && !hitBy(player.x + vx * d, player.y + vy * d)) d++;
  if (d > 6) return null;
  const fromH = footElevation(footBox(player));
  const log = hitBy(player.x + vx * d, player.y + vy * d).key === 'fallenLog';
  for (d += 2; d <= 30; d += 2) {
    const x = player.x + vx * d;
    const y = player.y + vy * d;
    const dh = elevationAt(x, y - 1) - fromH;
    if (dh > 0 || dh < -1) continue;
    if (!hitBy(x, y) && canStand(player, x, y)) return { x, y, log };
  }
  return null;
}

// It's a dive from a level above the water at most; from any higher it's a fall onto the rocks.
const DIVE_DROP = 1;

function diveSpot() {
  const from = footElevation(footBox(player));
  let [vx, vy] = readInput();
  const len = Math.hypot(vx, vy);
  if (len) [vx, vy] = [vx / len, vy / len];
  else [vx, vy] = DIR_VEC[player.dir];
  const corners = [
    [-5, -4],
    [5, -4],
    [-5, 0],
    [5, 0],
  ];
  for (let d = 2; d <= 56; d += 2) {
    const x = player.x + vx * d;
    const y = player.y + vy * d;
    const g = terrainAt(x, y - 1);
    if (g.tile === T.FALL || (g.wet && from - g.height > DIVE_DROP)) return null;
    if (g.tile !== T.CLIFF && !g.wet) {
      if (d > 12 || solidAt(x - 5, y - 4, x + 5, y)) return null;
      continue;
    }
    const ok = corners.every(([ox, oy]) => {
      const c = terrainAt(x + ox, y + oy - 1);
      return c.wet && from - c.height <= DIVE_DROP;
    });
    if (ok && !blocked(x - 5, y - 4, x + 5, y, player, true)) return { x, y };
  }
  return null;
}

// Lava just ahead of the player on the volcano's shore, close enough to jump into.
function lavaSpot() {
  if (state.indoors || state.hop) return null;
  let [vx, vy] = readInput();
  const len = Math.hypot(vx, vy);
  if (len) [vx, vy] = [vx / len, vy / len];
  else [vx, vy] = DIR_VEC[player.dir];
  for (let d = 4; d <= 28; d += 2) {
    const x = player.x + vx * d;
    const y = player.y + vy * d;
    const t = groundAt(x, y - 1);
    if (t === T.LAVA) return { x: player.x + vx * (d + 6), y: player.y + vy * (d + 6) };
    if (t !== T.ASH && t !== T.ROCK) return null;
  }
  return null;
}

// In with a jump, then straight back out again in a cloud of smoke, singed and none the wiser.
function jumpInLava(spot) {
  const from = { x: player.x, y: player.y };
  startHop(spot.x, spot.y, 0, 0, () => {
    lavaSplash(player.x, player.y);
    player.smokeT = 2.8;
    state.hop = {
      fx: player.x,
      fy: player.y,
      tx: from.x,
      ty: from.y,
      lift0: 0,
      lift1: 0,
      t: 0,
      dur: 0.7,
      arc: 34,
      done: () => {
        player.flying = false;
        dust(player.x, player.y);
        Sfx.land();
      },
    };
    faceToward(player, from.x - player.x, from.y - player.y);
    stats.lava++;
    muse(['YOW! Hot hot HOT!', 'Ow ow ow! My feet!', 'Lava. Very hot. Must remember that.'][(stats.lava - 1) % 3]);
  });
  state.hop.dur = 0.35;
}

function lavaSplash(x, y) {
  Sfx.sizzle();
  Sfx.hiss(0.8);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    particles.push({
      type: 'ember',
      x: x + Math.cos(a) * 4,
      y: y - 2,
      vx: Math.cos(a) * 40,
      vy: -30 - rand() * 50,
      life: 0,
      max: 0.5 + rand() * 0.5,
    });
  }
  for (let i = 0; i < 8; i++) {
    particles.push({
      type: 'plume',
      x: x + (rand() - 0.5) * 12,
      y: y - 6 - rand() * 8,
      vx: (rand() - 0.5) * 14,
      vy: -18 - rand() * 14,
      life: 0,
      max: 1.2 + rand() * 0.8,
    });
  }
}

// A singed player trails smoke for a little while after a dip in the lava.
export function updateSinged(dt) {
  if (!(player.smokeT > 0)) return;
  player.smokeT -= dt;
  if (rand() < dt * 20) {
    const type = rand() < 0.4 ? 'plume' : 'smoke';
    particles.push({
      type,
      x: player.x + (rand() - 0.5) * 8,
      y: player.y - 8 - rand() * 14,
      vx: (rand() - 0.5) * 6,
      vy: -16 - rand() * 8,
      life: 0,
      max: 0.9 + rand() * 0.5,
    });
  }
}

export function splash(x, y) {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    particles.push({
      type: 'wake',
      layer: 'water',
      x,
      y: y - 2,
      vx: Math.cos(a) * 26,
      vy: Math.sin(a) * 9,
      life: 0,
      max: 0.7,
    });
  }
  for (let i = 0; i < 12; i++) {
    particles.push({
      type: 'drop',
      x: x + (rand() - 0.5) * 8,
      y: y - 3,
      vx: (rand() - 0.5) * 50,
      vy: -40 - rand() * 50,
      life: 0,
      max: 0.55,
    });
  }
}

// Freestyle arm as [shoulder dx, dy, hand dx, dy] from the swimmer's waterline anchor;
// u runs 0..1 as the hand comes out of the water, arcs overhead and goes back in.
export function strokeArm(dir, side, u) {
  const [fx, fy] = DIR_VEC[dir];
  const arc = Math.sin(Math.PI * u);
  const reach = -Math.cos(Math.PI * u);
  if (fx) {
    const sy = side > 0 ? -5 : -4;
    return [-fx, sy, -fx + fx * reach * 7, sy - arc * 9];
  }
  const sx = side < 0 ? -5 : 4;
  return [sx, -3, sx + side * arc * 2, -3 + fy * reach * 3 - arc * 9];
}

export function strokeSplash(side) {
  const [, , hx, hy] = strokeArm(player.dir, side, 1);
  const x = player.x + hx;
  const y = player.y - 3 + hy;
  for (let i = 0; i < 5; i++) {
    particles.push({
      type: 'drop',
      x,
      y,
      vx: (rand() - 0.5) * 30,
      vy: -25 - rand() * 25,
      life: 0,
      max: 0.4,
    });
  }
  particles.push({ type: 'wake', layer: 'water', x, y: y + 1, vx: 0, vy: 0, life: 0, max: 0.6 });
  Sfx.swim(1.2);
}

// ---------- velocity model & locomotion ----------

// Every surface shares one velocity model on `player.vel`: velocity approaches the target speed at the surface's grip
// rate (`footing().grip`), and decays when keys are released. On dry ground grip is high and stopping is crisp; on
// ice grip is low and a run-up lengthens the glide.
const STOP_GRIP = 48;
const SWIM_GRIP = 14;
const SWIM_COAST = 6;
const ICE_GLIDE = 2.2;
const RUN_SLIDE = 3;
const SKID_SPEED = 150;
const SKID_DRAG = 0.12;
const SKID_END = 25;

const onIce = () => !state.indoors && footing(player.x, player.y).slippery;

function activeVel() {
  if (!player.vel || state.time - player.vel.t > 0.1) player.vel = { vx: 0, vy: 0, t: state.time, run: 0, skid: false };
  player.vel.t = state.time;
  return player.vel;
}

// A jump on the ice lands in a long skid, the way the player was sliding or else facing, that no steering checks:
// it carries on to the far edge of the ice or the first thing in the way.
function iceSkid() {
  const v = player.vel && state.time - player.vel.t < 0.1 ? player.vel : null;
  const gs = v ? Math.hypot(v.vx, v.vy) : 0;
  const [fx, fy] = gs > 20 ? [v.vx / gs, v.vy / gs] : DIR_VEC[player.dir];
  const sp = Math.max(SKID_SPEED, gs * 1.2);
  player.vel = { vx: fx * sp, vy: fy * sp, t: state.time, run: 0, skid: true };
}

function readSwimIntent(dt) {
  const [ix, iy] = readInput();
  const moving = !!(ix || iy);
  player.sprinting = moving && canSprint() && !carrying();
  updateStamina(dt, player.sprinting, moving);
  const depth = waterDepthAt(player.x, player.y - 1);
  if (depth >= 2 && depth <= 5)
    return { ix, iy, moving, speed: (depth <= 3 ? 54 : 36) * (player.sprinting ? 1.25 : 1) };
  const speed = (player.sprinting ? 62 : 42) * fedBoost() * (has('swimFins') ? 1.35 : 1);
  return { ix, iy, moving, speed };
}

function stepSwimLocomotion(dt, { ix, iy, moving, speed }) {
  const v = activeVel();
  v.skid = false;
  const rate = moving ? SWIM_GRIP : SWIM_COAST;
  const k = 1 - Math.exp(-dt * rate);
  v.vx += (ix * speed - v.vx) * k;
  v.vy += (iy * speed - v.vy) * k;
  const sp = Math.hypot(v.vx, v.vy);
  if (sp < 1 && !moving) {
    v.vx = v.vy = 0;
  } else {
    const prevX = player.x;
    const prevY = player.y;
    const len = Math.hypot(ix, iy);
    if (!moving || !pushAfloat(ix / len, iy / len, sp * dt, dt)) move(player, v.vx * dt, v.vy * dt, false, true);
    if (Math.abs(player.x - prevX) < 1e-4) v.vx = 0;
    if (Math.abs(player.y - prevY) < 1e-4) v.vy = 0;
  }
  const [cx, cy] = currentAt(player.x, player.y - 1);
  // A wader can brace against the current. Keep the whirlpool escapable on foot.
  const strength = Math.min(
    waterDepthAt(player.x, player.y - 1) <= 3 ? 0.25 : 0.6,
    (inGrotto() ? 80 : 30) / (Math.hypot(cx, cy) || 1),
  );
  if (cx || cy) move(player, cx * strength * dt, cy * strength * dt, false, true);
  if (onLand(player.x, player.y)) player.swimming = false;
  else if (cy > 0 && player.y % TILE > TILE - 2) {
    const to = waterfallLanding(player.x, player.y - 1);
    if (to && !blocked(to.x - 5, to.y - 4, to.x + 5, to.y, player, true)) overTheFalls(to);
  }
}

function updateSwimPresentation(dt, { ix, iy, moving }) {
  if (!moving) {
    player.frame = 0;
    return;
  }
  faceToward(player, ix, iy);
  const prev = Math.floor(player.anim);
  player.anim += dt * 5;
  player.frame = Math.floor(player.anim) % 4;
  if (waterDepthAt(player.x, player.y - 1) <= 5) {
    if (Math.floor(player.anim) !== prev && player.frame % 2 === 0) splashStep(player.x, player.y);
    return;
  }
  if (player.sprinting) {
    const half = Math.floor(player.stroke * 2);
    player.stroke += dt * 1.1;
    const next = Math.floor(player.stroke * 2);
    if (next !== half) strokeSplash(next % 2 ? -1 : 1);
  } else if (Math.floor(player.anim) !== prev && player.frame % 2 === 0) {
    Sfx.swim();
  }
  if (rand() < dt * 14) {
    const len = Math.hypot(ix, iy) || 1;
    const [ux, uy] = [ix / len, iy / len];
    particles.push({
      type: 'wake',
      layer: 'water',
      x: player.x - ux * 5,
      y: player.y - 2 - uy * 3,
      vx: -ux * 8,
      vy: -uy * 8,
      life: 0,
      max: 0.8,
    });
  }
}

function updateSwim(dt) {
  if (pal.surf) return updateSurf(dt);
  if (sweptAlong(dt)) return;
  const intent = readSwimIntent(dt);
  stepSwimLocomotion(dt, intent);
  updateSwimPresentation(dt, intent);
}

export function jumpLift(e) {
  return e.jumpT < 0 ? 0 : Math.sin((e.jumpT / JUMP_TIME) * Math.PI) * JUMP_HEIGHT;
}

export function updateJump(e, dt) {
  if (e.jumpDelay > 0) {
    e.jumpDelay -= dt;
    if (e.jumpDelay <= 0) e.jumpT = 0;
  }
  if (e.jumpT < 0) return;
  e.jumpT += dt;
  if (e.jumpT < JUMP_TIME) return;
  e.jumpT = -1;
  Sfx.land(e === player ? 1 : 0.5 * earshot(e.x, e.y));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    particles.push({ type: 'dust', x: e.x, y: e.y - 1, vx: Math.cos(a) * 18, vy: Math.sin(a) * 6, life: 0, max: 0.35 });
  }
}

function readLandIntent(dt) {
  if (jumpBuf > 0) {
    jumpBuf = Math.max(0, jumpBuf - dt);
    if (player.jumpT < 0 && !player.swimming && !state.hop) {
      jumpBuf = 0;
      jump();
      if (state.hop) return null;
    }
  }
  const [ix, iy] = readInput();
  const moving = !!(ix || iy);
  player.running = moving && canSprint();
  updateStamina(dt, player.running, moving);
  player.runT = player.running ? Math.min(RUN_SLIDE, (player.runT || 0) + dt) : 0;
  const speed = (player.running ? 115 : 68) * fedBoost() * (has('boots') ? 1.2 : 1);
  return { ix, iy, moving, running: player.running, speed };
}

function stepLandLocomotion(dt, { ix, iy, moving, speed }) {
  const foot = footing(player.x, player.y);
  const ice = !state.indoors && foot.slippery;
  const v = activeVel();
  if (!ice && v.skid) {
    dust(player.x, player.y);
    v.skid = false;
  }
  const tx = ix * speed * foot.slows;
  const ty = iy * speed * foot.slows;
  if (ice && v.skid) {
    const drag = Math.exp(-dt * SKID_DRAG);
    v.vx *= drag;
    v.vy *= drag;
    if (Math.hypot(v.vx, v.vy) < SKID_END) v.skid = false;
  } else {
    if (ice && moving) v.run = player.runT;
    const rate = ice
      ? moving
        ? foot.grip
        : ICE_GLIDE / (1 + (v.run || 0) * 0.8)
      : moving
        ? foot.grip
        : Math.max(foot.grip, STOP_GRIP);
    const k = 1 - Math.exp(-dt * rate);
    v.vx += (tx - v.vx) * k;
    v.vy += (ty - v.vy) * k;
  }
  const dx = v.vx * dt;
  const dy = v.vy * dt;
  if (moving && !ice && !v.skid && !canStand(player, player.x + dx, player.y + dy) && wadeIn(ix, iy)) {
    v.vx = v.vy = 0;
    return { ice, skid: false, waded: true };
  }
  const prevX = player.x;
  const prevY = player.y;
  if (dx || dy) {
    if (ice || !walkAgainst(dx, dy, true)) move(player, dx, dy, false, true);
    // When pushing diagonally into a wall on grippy ground and one axis is blocked, keep full speed along the free axis.
    if (!ice && !v.skid && ix && iy) {
      const mx = player.x - prevX;
      const my = player.y - prevY;
      const want = Math.hypot(dx, dy);
      if (Math.abs(mx) < 1e-4 && Math.abs(my) > 1e-4 && Math.abs(my) < want - 0.01) {
        move(player, 0, Math.sign(dy) * (want - Math.abs(my)), true, true);
      } else if (Math.abs(my) < 1e-4 && Math.abs(mx) > 1e-4 && Math.abs(mx) < want - 0.01) {
        move(player, Math.sign(dx) * (want - Math.abs(mx)), 0, true, true);
      }
    }
  }
  // Update velocity from actual displacement so hitting a wall genuinely zeroes that axis's velocity.
  if (dt > 0) {
    const ax = (player.x - prevX) / dt;
    const ay = (player.y - prevY) / dt;
    if (Math.abs(player.x - prevX) < 1e-4) v.vx = 0;
    else if (!ice) v.vx = ax;
    if (Math.abs(player.y - prevY) < 1e-4) v.vy = 0;
    else if (!ice) v.vy = ay;
  }
  const sp = Math.hypot(v.vx, v.vy);
  if (sp < 2 && !moving) {
    v.vx = v.vy = 0;
    v.run = 0;
  }
  if (ice && sp > 40 && rand() < dt * 14) {
    particles.push({
      type: 'steam',
      x: player.x + (rand() - 0.5) * 6,
      y: player.y - 1,
      vx: -v.vx * 0.15,
      vy: -6 - rand() * 6,
      life: 0,
      max: 0.35,
    });
  }
  return { ice, skid: ice && v.skid, waded: false };
}

function updateLandPresentation(dt, { ix, iy, moving, running }, { skid }) {
  if (skid || !moving) {
    player.anim = 0;
    player.frame = 0;
    return;
  }
  updateDoors(iy);
  faceToward(player, ix, iy);
  if (player.anim === 0) player.anim = 1;
  const prev = Math.floor(player.anim);
  player.anim += dt * (running ? 12 : 7);
  player.frame = Math.floor(player.anim) % 4;
  if (Math.floor(player.anim) !== prev && player.frame % 2 === 1 && player.jumpT < 0) {
    Sfx.step(surfaceUnder(player.x, player.y));
    if (inPuddle(player.x, player.y)) splashStep(player.x, player.y);
    else if (running) {
      const len = Math.hypot(ix, iy) || 1;
      const [ux, uy] = [ix / len, iy / len];
      for (let i = 0; i < 3; i++) {
        particles.push({
          type: 'dust',
          x: player.x - ux * 4,
          y: player.y - 1,
          vx: -ux * 20 + (rand() - 0.5) * 14,
          vy: -uy * 10 - rand() * 6,
          life: 0,
          max: 0.3 + rand() * 0.15,
        });
      }
    }
  }
}

export function updatePlayer(dt) {
  if (player.swimming) return updateSwim(dt);
  if (player.downT > 0 || player.grapple) updateStamina(dt, false, false);
  if (player.downT > 0) return updateDown(dt);
  if (player.grapple) {
    player.frame = 0;
    return;
  }
  updateJump(player, dt);
  const intent = readLandIntent(dt);
  if (!intent) return;
  const res = stepLandLocomotion(dt, intent);
  if (res.waded) return;
  updateLandPresentation(dt, intent, res);
}
