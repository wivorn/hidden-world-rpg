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
  dust,
  earshot,
  faceToward,
  fedBoost,
  groundAt,
  has,
  heightAt,
  inPuddle,
  inWater,
  isWet,
  move,
  muse,
  npcs,
  objects,
  onLand,
  pal,
  particles,
  player,
  pushAfloat,
  rand,
  readInput,
  slippery,
  solidAt,
  splashStep,
  startHop,
  state,
  stats,
  surfaceUnder,
  sweptAlong,
  tileAt,
  tileX,
  tileY,
  updateDoors,
  updateDown,
  updateStamina,
  updateSurf,
  wadeIn,
  walkAgainst,
} from '../game.js';

export function jump() {
  if (player.swimming || player.jumpT >= 0) return;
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
export function hopIntoWater(spot) {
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
  const log = hitBy(player.x + vx * d, player.y + vy * d).key === 'fallenLog';
  for (d += 2; d <= 30; d += 2) {
    const x = player.x + vx * d;
    const y = player.y + vy * d;
    if (!hitBy(x, y) && canStand(player, x, y)) return { x, y, log };
  }
  return null;
}

// It's a dive from a level above the water at most; from any higher it's a fall onto the rocks.
export const DIVE_DROP = 1;

export function diveSpot() {
  const from = heightAt(tileX(player.x), tileY(player.y));
  let [vx, vy] = readInput();
  if (!vx && !vy) [vx, vy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[player.dir];
  for (let d = 2; d <= 56; d += 2) {
    const x = player.x + vx * d;
    const y = player.y + vy * d;
    const [tx, ty] = [Math.floor(x / TILE), Math.floor((y - 1) / TILE)];
    const t = tileAt(tx, ty);
    if (t === T.FALL || (isWet(t) && from - heightAt(tx, ty) > DIVE_DROP)) return null;
    if (t !== T.CLIFF && !isWet(t)) {
      if (d > 12 || solidAt(x - 5, y - 4, x + 5, y)) return null;
      continue;
    }
    const wet = [
      [-5, -4],
      [5, -4],
      [-5, 0],
      [5, 0],
    ].every(([ox, oy]) => inWater(x + ox, y + oy));
    if (wet && !blocked(x - 5, y - 4, x + 5, y, player, true)) return { x, y };
  }
  return null;
}

// Lava just ahead of the player on the volcano's shore, close enough to jump into.
function lavaSpot() {
  if (state.indoors || state.hop) return null;
  let [vx, vy] = readInput();
  if (!vx && !vy) [vx, vy] = DIR_VEC[player.dir];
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

function updateSwim(dt) {
  if (pal.surf) return updateSurf(dt);
  if (sweptAlong(dt)) return;
  const [ix, iy] = readInput();
  player.sprinting = !!(ix || iy) && canSprint() && !carrying();
  updateStamina(dt, player.sprinting, !!(ix || iy));
  if (!ix && !iy) {
    player.frame = 0;
    return;
  }
  const speed = (player.sprinting ? 62 : 42) * fedBoost() * (has('swimFins') ? 1.35 : 1) * dt;
  if (!pushAfloat(ix, iy, speed, dt)) move(player, ix * speed, iy * speed);
  faceToward(player, ix, iy);
  const prev = Math.floor(player.anim);
  player.anim += dt * 5;
  player.frame = Math.floor(player.anim) % 4;
  if (player.sprinting) {
    const half = Math.floor(player.stroke * 2);
    player.stroke += dt * 1.1;
    const next = Math.floor(player.stroke * 2);
    if (next !== half) strokeSplash(next % 2 ? -1 : 1);
  } else if (Math.floor(player.anim) !== prev && player.frame % 2 === 0) {
    Sfx.swim();
  }
  if (rand() < dt * 14) {
    particles.push({
      type: 'wake',
      layer: 'water',
      x: player.x - ix * 5,
      y: player.y - 2 - iy * 3,
      vx: -ix * 8,
      vy: -iy * 8,
      life: 0,
      max: 0.8,
    });
  }
  if (onLand(player.x, player.y)) player.swimming = false;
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

export function updatePlayer(dt) {
  if (player.swimming) return updateSwim(dt);
  if (player.downT > 0 || player.grapple) updateStamina(dt, false, false);
  if (player.downT > 0) return updateDown(dt);
  if (player.grapple) {
    player.frame = 0;
    return;
  }
  updateJump(player, dt);
  const [ix, iy] = readInput();
  player.running = !!(ix || iy) && canSprint();
  updateStamina(dt, player.running, !!(ix || iy));
  const running = player.running;
  player.runT = running ? Math.min(RUN_SLIDE, (player.runT || 0) + dt) : 0;
  const speed = (running ? 115 : 68) * fedBoost() * (has('boots') ? 1.2 : 1);
  const ice = onIce();
  if (ice) slideOnIce(dt, ix * speed, iy * speed);
  else {
    if (player.glide?.skid) dust(player.x, player.y);
    player.glide = { vx: ix * speed, vy: iy * speed, t: state.time };
  }
  if (ice && player.glide.skid) {
    player.anim = 0;
    player.frame = 0;
    return;
  }
  if (!ix && !iy) {
    player.anim = 0;
    player.frame = 0;
    return;
  }
  const [dx, dy] = [ix * speed * dt, iy * speed * dt];
  if (!canStand(player, player.x + dx, player.y + dy) && wadeIn(ix, iy)) return;
  if (!ice && !walkAgainst()) move(player, dx, dy);
  updateDoors(iy);

  if (Math.abs(ix) > Math.abs(iy) + 0.01) player.dir = ix > 0 ? 'right' : 'left';
  else if (Math.abs(iy) > Math.abs(ix) + 0.01) player.dir = iy > 0 ? 'down' : 'up';
  else {
    const h = ix > 0 ? 'right' : 'left';
    const v = iy > 0 ? 'down' : 'up';
    if (player.dir !== h && player.dir !== v) player.dir = v;
  }
  if (player.anim === 0) player.anim = 1;
  const prev = Math.floor(player.anim);
  player.anim += dt * (running ? 12 : 7);
  player.frame = Math.floor(player.anim) % 4;
  if (Math.floor(player.anim) !== prev && player.frame % 2 === 1 && player.jumpT < 0) {
    Sfx.step(surfaceUnder(player.x, player.y));
    if (inPuddle(player.x, player.y)) splashStep(player.x, player.y);
    else if (running) {
      for (let i = 0; i < 3; i++) {
        particles.push({
          type: 'dust',
          x: player.x - ix * 4,
          y: player.y - 1,
          vx: -ix * 20 + (rand() - 0.5) * 14,
          vy: -iy * 10 - rand() * 6,
          life: 0,
          max: 0.3 + rand() * 0.15,
        });
      }
    }
  }
}

// On ice the player only slowly picks up speed or turns, and slides on a while after letting go. Walking onto it
// carries the speed the player came with, if they were walking just now; a wall stops the slide that way. The
// longer the run before letting go (a run-up on land counts), the further the slide, up to RUN_SLIDE seconds' worth.
const ICE_GRIP = 4;
const ICE_GLIDE = 2.2;
const RUN_SLIDE = 3;
const onIce = () => !state.indoors && slippery(tileAt(Math.floor(player.x / TILE), Math.floor((player.y - 1) / TILE)));

// A jump on the ice lands in a long skid, the way the player was sliding or else facing, that no steering checks:
// it carries on to the far edge of the ice or the first thing in the way.
const SKID_SPEED = 150;
const SKID_DRAG = 0.12;
const SKID_END = 25;

function iceSkid() {
  const g = player.glide && state.time - player.glide.t < 0.1 ? player.glide : null;
  const gs = g ? Math.hypot(g.vx, g.vy) : 0;
  const [fx, fy] =
    gs > 20 ? [g.vx / gs, g.vy / gs] : { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[player.dir];
  const sp = Math.max(SKID_SPEED, gs * 1.2);
  player.glide = { vx: fx * sp, vy: fy * sp, t: state.time, run: 0, skid: true };
}

function slideOnIce(dt, tx, ty) {
  if (!player.glide || state.time - player.glide.t > 0.1) player.glide = { vx: 0, vy: 0 };
  const g = player.glide;
  g.t = state.time;
  if (g.skid) {
    const drag = Math.exp(-dt * SKID_DRAG);
    g.vx *= drag;
    g.vy *= drag;
    if (Math.hypot(g.vx, g.vy) < SKID_END) g.skid = false;
  } else {
    if (tx || ty) g.run = player.runT;
    const k = 1 - Math.exp(-dt * (tx || ty ? ICE_GRIP : ICE_GLIDE / (1 + (g.run || 0) * 0.8)));
    g.vx += (tx - g.vx) * k;
    g.vy += (ty - g.vy) * k;
  }
  const x = player.x;
  const y = player.y;
  move(player, g.vx * dt, g.vy * dt);
  if (player.x === x) g.vx = 0;
  if (player.y === y) g.vy = 0;
  const sp = Math.hypot(g.vx, g.vy);
  if (sp < 2) {
    g.vx = g.vy = 0;
    g.run = 0;
  }
  if (sp > 40 && rand() < dt * 14) {
    particles.push({
      type: 'steam',
      x: player.x + (rand() - 0.5) * 6,
      y: player.y - 1,
      vx: -g.vx * 0.15,
      vy: -6 - rand() * 6,
      life: 0,
      max: 0.35,
    });
  }
}
