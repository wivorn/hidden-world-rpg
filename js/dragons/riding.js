// Riding a grown, saddled dragon: getting on (and a villager riding behind), taking off, flying, landing, and the
// dragon swooping down to rescue a player in trouble.

import {
  DRAGON_SPECIES,
  FACE_VEC,
  FLY_ALT,
  GROWN,
  MAP_H,
  MAP_W,
  RAINBOW,
  Sfx,
  TILE,
  aloft,
  arcSpeed,
  bag,
  blocked,
  boosting,
  boxDist,
  breathOf,
  cam,
  canStand,
  climbPhase,
  deep,
  dragonBody,
  dragons,
  drops,
  dust,
  earshot,
  faceToward,
  floaters,
  grabPirate,
  has,
  muse,
  npcReply,
  npcSay,
  npcs,
  octantFace,
  particles,
  placeCollider,
  player,
  rand,
  readInput,
  renderInventory,
  riding,
  sameSpace,
  scoopFloating,
  seaSplash,
  shade,
  sky,
  skyBlocked,
  skyFlap,
  splash,
  standSpotNear,
  state,
  stats,
  stowPack,
  takeOff,
  updateTricks,
  updateWarp,
  viewer,
} from '../game.js';

// The grown dragon sitting close enough to climb on, if any.
export function nearDragon() {
  if (state.flight || state.sail || state.hop) return null;
  let best = null;
  let bd = 34;
  for (const d of dragons) {
    if (d.stage !== GROWN || !d.perched) continue;
    const dist = boxDist(d.obj.col);
    if (dist < bd) {
      bd = dist;
      best = d;
    }
  }
  return best;
}

// A dragon is only ridden with one of the tanner's saddles on; SPACE straps one on from the bag first.
export function rideDragon(d) {
  if (d.saddled) return mount(d);
  if (has('saddle')) return saddleUp(d);
  faceToward(player, d.x - player.x, d.y - player.y);
  muse(`Bareback? I'd slide right off ${d.name}. The tanner could make me a saddle from 3 hides.`);
}

export function saddleUp(d = nearDragon()) {
  if (!d) return muse('A saddle. Now I need a grown dragon to put it on.');
  faceToward(player, d.x - player.x, d.y - player.y);
  if (d.saddled) return muse(`${d.name} already has a saddle on.`);
  bag.saddle--;
  renderInventory();
  d.saddled = true;
  d.obj.saddled = true;
  stats.saddled++;
  Object.assign(d, { emote: 'heart', emoteT: 1.8 });
  d.obj.shakeT = 0.25;
  Sfx.thunk();
  Sfx.flap(0.5);
  dust(d.x, d.y);
  muse(`Buckled on tight! Up you get, ${d.name}... and me with you.`);
}

// What SPACE says beside a perched dragon: ride it, or how to get a saddle on it first.
export function mountPrompt(d) {
  if (d.saddled) return `SPACE  Ride ${d.name}`;
  if (!has('saddle')) return `${d.name} needs a saddle before you can ride. The tanner makes one from 3 hides`;
  return `SPACE  Put the saddle on ${d.name}`;
}

// A short jump between the ground and the dragon's back; `lift` is visual height.
export function startHop(tx, ty, lift0, lift1, done) {
  state.hop = { fx: player.x, fy: player.y, tx, ty, lift0, lift1, t: 0, done };
  player.jumpT = -1;
  player.flying = true;
  faceToward(player, tx - player.x, ty - player.y);
}

export function updateHop(dt) {
  state.hop.t = Math.min(1, state.hop.t + dt / (state.hop.dur || 0.45));
  const u = state.hop.climb ? climbPhase(state.hop.t, state.hop.moves).rise : state.hop.t;
  player.x = state.hop.fx + (state.hop.tx - state.hop.fx) * u;
  player.y = state.hop.fy + (state.hop.ty - state.hop.fy) * u;
  if (state.hop.t >= 1) {
    const done = state.hop.done;
    state.hop = null;
    done();
  }
}

export function mount(dragon) {
  const d = dragon.obj;
  dragon.roost = null;
  stats.flown++;
  stowPack();
  startHop(d.x + 2, d.y, 0, 14, () => {
    d.hidden = true;
    d.col.off = true;
    takeWing(dragon, d.x, d.y, 0, 'down');
    boardPassenger();
    dust(d.x, d.y);
    Sfx.roar();
  });
}

// A villager who was asked along for a ride climbs up behind the rider, and gets down again wherever the dragon lands.
const PASSENGER_REACH = 80;

function boardPassenger() {
  const n = npcs.find(
    (n) =>
      n.wantsRide &&
      n.followT > 0 &&
      sameSpace(n) &&
      Math.hypot(n.x - state.flight.x, n.y - state.flight.y) < PASSENGER_REACH,
  );
  if (!n) return;
  state.passenger = n;
  dust(n.x, n.y);
  Object.assign(n, {
    chatT: 6 + rand() * 3,
    looped: false,
    jumpT: -1,
    danceT: 0,
    fleeT: 0,
    emote: 'exclaim',
    emoteT: 1.8,
  });
  npcSay(n, npcReply(n.look.id, 'takeoff'));
}

export function updatePassenger(n, dt) {
  const f = state.flight;
  Object.assign(n, { x: f.x, y: f.y, frame: 0 });
  if (f.loop >= 0 && !n.looped) npcSay(n, npcReply(n.look.id, 'loop'));
  n.looped = f.loop >= 0;
  n.chatT -= dt;
  if (n.chatT > 0 || n.talkT > 0 || state.playerSayT > 0 || f.mode !== 'fly') return;
  n.chatT = 14 + rand() * 10;
  npcSay(n, npcReply(n.look.id, 'aboard'));
}

// Down beside the rider; one told to stay while aloft stays wherever they're set down.
function alight(n, s) {
  state.passenger = null;
  const out = s.px > s.x ? 1 : -1;
  Object.assign(n, standSpotNear(n, s.px + out * 14, s.py), { stuck: 0, jumpT: 0, emote: 'heart', emoteT: 1.8 });
  if (n.followT > 0) n.followT = 45;
  else n.home = { x: n.x, y: n.y };
  dust(n.x, n.y);
  npcSay(n, npcReply(n.look.id, 'landed'));
}

// Where a passenger's head is in the air, a little behind the rider's.
export function passengerHead() {
  const back = -Math.sign(FACE_VEC[state.flight.face || state.flight.dir][0]) * 14;
  return [state.flight.x + back, state.flight.y - state.flight.alt - 46];
}

// Up and away on the dragon's back, from where it stood or caught up out of the sea.
export let lastRidden = null;
export function takeWing(dragon, x, y, alt, dir) {
  stowPack();
  state.flight = {
    x,
    y,
    alt,
    vx: 0,
    vy: 0,
    dir,
    face: dir,
    flap: 0,
    mode: 'takeoff',
    land: null,
    loop: -1,
    fireCd: 0,
    charge: null,
    diveT: 0,
    splashed: false,
    dragon,
  };
  state.PLASMA = DRAGON_SPECIES[dragon.species].breath;
  state.BREATH = breathOf(dragon.species);
  player.flying = true;
  lastRidden = dragon;
  dragon.stayBy = false;
}

// Who comes for the player when they fall through the ice: the saddled dragon they last rode, or the one following.
export function rescuer() {
  const ok = (b) =>
    b &&
    dragons.includes(b) &&
    b.stage === GROWN &&
    b.saddled &&
    !b.hunt &&
    Math.hypot(b.x - player.x, b.y - player.y) < 900;
  return [lastRidden, state.follower].find(ok) || null;
}

// The dragon on the wing over a swimmer, near enough to call down to scoop them up.
export function dragonOverhead() {
  const b = rescuer();
  return b && !b.rescue && !b.perched && !b.ridden && Math.hypot(b.x - player.x, b.y - player.y) < 200 ? b : null;
}

export function callDown(b) {
  b.rescue = true;
  muse(`${b.name}! Down here!`);
}

// A low swoop over the water to the player, who's caught up onto its back as it passes.
const RESCUE_SPEED = 240;
export function updateRescue(b, dt) {
  if (b.perched) takeOff(b);
  if (!player.swimming || state.flight || state.sail || state.hop || deep.on) {
    b.rescue = false;
    return;
  }
  const dx = player.x - b.x;
  const dy = player.y - b.y;
  const d = Math.hypot(dx, dy);
  const step = Math.min(d, RESCUE_SPEED * dt);
  if (d > 1) {
    b.x += (dx / d) * step;
    b.y += (dy / d) * step;
    faceToward(b, dx, dy);
  }
  b.alt += ((d > 70 ? 40 : 3) - b.alt) * (1 - Math.exp(-dt * 5));
  const beat = Math.floor(b.flap / 4);
  b.flap += dt * 13;
  if (Math.floor(b.flap / 4) !== beat) Sfx.flap(0.5 * earshot(b.x, b.y));
  if (d > 6 || b.alt > 10) return;
  b.rescue = false;
  player.swimming = false;
  splash(player.x, player.y);
  seaSplash(player.x, player.y - 2, 1.2);
  Sfx.splash();
  Sfx.roar();
  takeWing(b, player.x, player.y, b.alt, b.dir);
  Object.assign(b, { emote: 'heart', emoteT: 1.8 });
  muse(`Caught me! Good ${b.name}!`);
}

export function landingSpot() {
  if (aloft() || sky.shift) return null;
  const x = Math.round(state.flight.x);
  const y = Math.round(state.flight.y);
  if (blocked(x - 23, y - 12, x + 23, y, player)) return null;
  for (const [dx, dy] of [
    [0, 14],
    [-34, 2],
    [34, 2],
    [0, -16],
  ]) {
    if (canStand(player, x + dx, y + dy)) return { x, y, px: x + dx, py: y + dy };
  }
  return null;
}

export function land() {
  const spot = landingSpot();
  if (!spot) return;
  state.flight.mode = 'landing';
  state.flight.land = spot;
}

function finishLanding() {
  const s = state.flight.land;
  const d = state.flight.dragon.obj;
  d.x = s.x;
  d.y = s.y;
  d.hidden = false;
  d.faceRight = FACE_VEC[state.flight.face || state.flight.dir][0] > 0;
  d.col.off = false;
  placeCollider(d);
  if (riding(state.passenger)) alight(state.passenger, s);
  state.flight = null;
  player.x = s.x;
  player.y = s.y;
  dust(s.x, s.y);
  Sfx.land(2);
  startHop(s.px, s.py, 14, 0, () => {
    player.flying = false;
    faceToward(player, d.x - player.x, d.y - player.y);
  });
}

export function updateFlight(dt) {
  const f = state.flight;
  if (f.warp) return updateWarp(f, dt);
  const [ix, iy] = readInput();
  const boost = boosting() && (ix || iy);

  if (f.mode === 'takeoff') {
    f.alt = Math.min(FLY_ALT, f.alt + dt * 45);
    if (f.alt >= FLY_ALT) f.mode = 'fly';
  }
  if (f.mode === 'dive') {
    f.diveT = Math.min(1, f.diveT + dt / 1.2);
    f.alt = FLY_ALT * (1 - Math.sin(f.diveT * Math.PI) * 0.92);
    const at = f.swoopAt;
    if (at && f.diveT < 0.5 && (floaters.includes(at) || drops.includes(at))) {
      const k = 1 - Math.exp(-dt * 8);
      f.x += (at.x - f.x) * k;
      f.y += (at.y - f.y) * k;
    }
    if (f.diveT > 0.35 && f.diveT < 0.65) {
      scoopFloating(f);
      grabPirate(f);
    }
    if (!f.splashed && f.diveT >= 0.5) {
      f.splashed = true;
      splash(f.x, f.y);
      seaSplash(f.x, f.y - 2, 2.4);
      Sfx.splash(1.4);
    }
    if (f.diveT >= 1) f.mode = 'fly';
  }
  updateTricks(f, dt);

  if (f.mode === 'landing') {
    const k = 1 - Math.exp(-dt * 6);
    f.x += (f.land.x - f.x) * k;
    f.y += (f.land.y - f.y) * k;
    f.vx = 0;
    f.vy = 0;
    f.alt -= dt * 42;
    if (f.alt <= 0) {
      finishLanding();
      return;
    }
  } else {
    const steer = f.mode === 'fly' || f.mode === 'dive' || f.alt > 16;
    const max = boost ? 250 : 140;
    const k = 1 - Math.exp(-dt * (steer && (ix || iy) ? 2.5 : 1.8));
    f.vx += ((steer ? ix * max : 0) - f.vx) * k;
    f.vy += ((steer ? iy * max : 0) - f.vy) * k;
    if (f.arc) {
      f.vx = arcSpeed(f);
      f.vy = 0;
    }
    if (skyBlocked(f.x + f.vx * dt, f.y)) f.vx = 0;
    f.x += f.vx * dt;
    if (skyBlocked(f.x, f.y + f.vy * dt)) f.vy = 0;
    f.y += f.vy * dt;
    const minX = 20;
    const maxX = MAP_W * TILE - 20;
    const minY = 80;
    const maxY = MAP_H * TILE - 6;
    if (f.x < minX || f.x > maxX) {
      f.x = Math.max(minX, Math.min(maxX, f.x));
      f.vx = 0;
    }
    if (f.y < minY || f.y > maxY) {
      f.y = Math.max(minY, Math.min(maxY, f.y));
      f.vy = 0;
    }
  }

  const speed = Math.hypot(f.vx, f.vy);
  if (speed > 20) {
    faceToward(f, f.vx, f.vy);
    f.face = octantFace(f.vx, f.vy, f.face);
  }
  const beat = Math.floor(f.flap / 4);
  f.flap += dt * (f.mode === 'takeoff' ? 13 : sky.shift ? skyFlap() : boost ? 12 : speed > 20 ? 8 : 6);
  if (Math.floor(f.flap / 4) !== beat) Sfx.flap(f.mode === 'takeoff' ? 1 : 0.6);
  player.x = f.x;
  player.y = f.y;
  player.dir = f.dir;

  if (speed > 170 && rand() < dt * 40) {
    particles.push({
      type: 'wind',
      layer: 'sky',
      x: cam.x + rand() * viewer.w,
      y: cam.y + rand() * viewer.h,
      dx: f.vx / speed,
      dy: f.vy / speed,
      vx: 0,
      vy: 0,
      life: 0,
      max: 0.35,
    });
  }
  if (boost && f.mode === 'fly' && f.loop < 0 && speed > 150) wingWind(f, speed, dt);
  if (state.BREATH === 'rainbow' && f.mode === 'fly' && rand() < dt * (speed > 60 ? 16 : 6)) glitter(f, speed);
}

// A dragon that breathes rainbow leaves a faint glitter of colour drifting in the air behind it.
const GLITTER = RAINBOW.map((c) => shade(c, 0.45));
function glitter(f, speed) {
  const [bx, by] = dragonBody(f);
  const [ux, uy] = speed > 20 ? [f.vx / speed, f.vy / speed] : FACE_VEC[f.face || f.dir];
  const off = (rand() - 0.5) * 26;
  particles.push({
    type: 'mote',
    layer: 'sky',
    x: bx - ux * 18 - uy * off,
    y: by - uy * 14 + ux * off * 0.6,
    vx: (rand() - 0.5) * 6,
    vy: -4 - rand() * 6,
    c: GLITTER[Math.floor(rand() * GLITTER.length)],
    life: 0,
    max: 0.8 + rand() * 0.6,
  });
}

// At full speed the air streams off both wingtips, peeling outwards as it falls behind, with longer wisps
// trailing off the tail. Side on the wings are seen above and below the body; head or tail on, either side.
function wingWind(f, speed, dt) {
  const [bx, by] = dragonBody(f);
  const ux = f.vx / speed;
  const uy = f.vy / speed;
  const span = 14 + 16 * Math.abs(uy);
  for (const s of [-1, 1]) {
    particles.push({
      type: 'gust',
      layer: 'sky',
      x: bx - uy * s * span - ux * 10,
      y: by + ux * s * span - uy * 10 - 4,
      dx: ux,
      dy: uy,
      vx: -uy * s * 14,
      vy: ux * s * 14,
      life: 0,
      max: 0.32 + rand() * 0.08,
    });
  }
  if (rand() < dt * 12) {
    const off = (rand() - 0.5) * 20;
    particles.push({
      type: 'wind',
      layer: 'sky',
      x: bx - ux * 34 - uy * off,
      y: by - uy * 30 + ux * off,
      dx: ux * 1.6,
      dy: uy * 1.6,
      vx: 0,
      vy: 0,
      life: 0,
      max: 0.4,
    });
  }
}
