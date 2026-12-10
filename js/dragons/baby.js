// A young dragon: following the player (one at a time) or pottering about at home, facing where it goes, drawn at
// its size, eating what it's fed, and growing up.

import {
  BABY_REACH,
  DIR_VEC,
  DRAGON_FLAP_FRAMES,
  DRAGON_RING,
  DRAGON_SCALES,
  DRAGON_SPECIES,
  FLY_PAD,
  FOOD_KIND,
  SNACK_CHANCE,
  SPR,
  Sfx,
  addObject,
  blocked,
  burst,
  canStand,
  colliders,
  ctx,
  dragonEats,
  dragonObjectId,
  drawHeldLog,
  drops,
  earshot,
  ellipse,
  faceToward,
  feedDragon,
  growInNursery,
  growsOn,
  hungerHint,
  idleNow,
  jumpLift,
  moodEmote,
  move,
  muse,
  nursery,
  nurseryKeeps,
  nurserySpot,
  particles,
  placeCollider,
  player,
  px,
  rand,
  rect,
  roostSlotFor,
  sameSpace,
  seaSplash,
  setStage,
  snackSpot,
  standSpotNear,
  startSnack,
  state,
  sternPos,
  takeOff,
  tickSnack,
  updateFetch,
  updateGrown,
  updateJump,
  villageFire,
} from '../game.js';

// Only one dragon comes along at a time; the one it replaces settles where it is.
export function setFollower(d) {
  const prev = state.follower;
  state.follower = d;
  if (d) Object.assign(d, { roost: null, nursery: false });
  if (prev && prev !== d) settle(prev);
}

// A young dragon left behind stays where it can stand, or flies back to the village from the sea.
// A grown one lands on the nearest open ground (see `settleLeader`).
function settle(d) {
  d.spot = null;
  d.swoop = null;
  d.settleOnLand = false;
  if (d.stage === GROWN) {
    // told to stay by the roost, it flies over and takes a free perch there
    d.roost = roostSlotFor(d);
    if (d.roost !== null && d.perched) takeOff(d);
    return;
  }
  if (nursery.built && nurseryKeeps(d)) return;
  const [x, y] = canStand(d, d.x, d.y) ? [d.x, d.y] : [villageFire.x, villageFire.y + 34];
  d.home = standSpotNear(d, x, y);
  d.target = d.home;
}

// Where a dragon that isn't following goes: pottering around its home spot, or anywhere inside the nursery's fence.
function homeLeader(b, dt) {
  b.wanderT -= dt;
  if (b.nursery && b.snack?.t !== undefined && tickSnack(b.snack, b.x, dt)) {
    faceToward(b, b.snack.at.x - b.x, 0);
    return { x: b.x, y: b.y, alt: 0, air: false };
  }
  if (
    b.nursery &&
    b.snack &&
    b.snack.t === undefined &&
    !b.flying &&
    Math.hypot(b.x - b.snack.to.x, b.y - b.snack.to.y) < 3
  ) {
    startSnack(b.snack, b);
    return { x: b.x, y: b.y, alt: 0, air: false };
  }
  if (b.snack?.t !== undefined) b.snack = null;
  if (b.wanderT <= 0 && b.nursery) {
    b.wanderT = 4 + rand() * 5;
    b.snack = rand() < SNACK_CHANCE ? snackSpot('nursery', BABY_REACH, (x, y) => canStand(b, x, y), b) : null;
    b.target = b.snack ? b.snack.to : nurserySpot(b) || b.target;
  } else if (b.wanderT <= 0) {
    b.wanderT = 4 + rand() * 5;
    const a = rand() * Math.PI * 2;
    const r = rand();
    const x = b.home.x + Math.cos(a) * 28 * r;
    const y = b.home.y + Math.sin(a) * 18 * r;
    if (canStand(b, x, y)) b.target = { x, y };
  }
  return { x: b.target.x, y: b.target.y, alt: 0, air: false };
}

// Where the follower heads: the player on foot, or a spot trailing them in the air.
export function babyLeader() {
  if (state.flight) {
    const [vx, vy] = DIR_VEC[state.flight.dir];
    return { x: state.flight.x - vx * 40 - vy * 16, y: state.flight.y - vy * 30, alt: state.flight.alt + 6, air: true };
  }
  if (state.sail) {
    const [sx, sy] = sternPos();
    return { x: sx, y: sy, alt: 30, air: true };
  }
  if (player.flying || player.swimming) {
    const [vx, vy] = DIR_VEC[player.dir];
    return { x: player.x - vx * 16, y: player.y - vy * 12, alt: 16, air: true };
  }
  return { x: player.x, y: player.y, alt: 0, air: false };
}

// The follower walks after the player, and flutters along when they leave the ground or it gets stuck
// or left behind. Out at sea it dives for the fish you reel in; every fish makes it grow.
export function updateBaby(b, dt) {
  if (b.emoteT > 0) b.emoteT -= dt;
  if (b.stage === GROWN) {
    updateGrown(b, dt);
    return;
  }
  if (b.catchT > 0 && (b.catchT -= dt) <= 0) swallow(b);
  if (b.swoop) {
    updateSwoop(b, dt);
    return;
  }
  if (b.fetch) {
    updateFetch(b, dt);
    return;
  }
  if (b.meal) {
    updateMeal(b, dt);
    return;
  }
  const lead = b === state.follower;
  updateJump(b, dt);
  const L = lead ? babyLeader() : homeLeader(b, dt);
  const dx = L.x - b.x;
  const dy = L.y - b.y;
  const d = Math.hypot(dx, dy);
  if (!b.flying && (L.air || d > 140 || b.stuck > 0.6)) {
    b.flying = true;
    b.jumpT = -1;
    b.jumpDelay = 0;
    Sfx.flap(0.3 * earshot(b.x, b.y));
  }

  if (b.flying) {
    const k = 1 - Math.exp(-dt * (L.air ? 3 : 4));
    const reach = L.air ? d : Math.max(0, d - 16);
    if (d > 0.5) {
      b.x += (dx / d) * reach * k;
      b.y += (dy / d) * reach * k;
    }
    const landing = !L.air && d < 30 && canStand(b, b.x, b.y);
    const alt = L.air ? L.alt : landing ? 0 : 18;
    b.alt += (alt - b.alt) * (1 - Math.exp(-dt * 4));
    if (d > 2) faceToward(b, dx, dy);
    b.anim += dt * 12;
    b.frame = Math.floor(b.anim) % 2;
    if (landing && b.alt < 1) {
      Object.assign(b, { flying: false, alt: 0, stuck: 0, anim: 0, frame: 0 });
    }
    return;
  }

  if (lead) faceToward(b, dx, dy);
  if (d < (lead ? 20 : 3)) {
    b.anim = 0;
    b.chirpT -= dt;
    if (b.chirpT <= 0) {
      b.chirpT = 7 + rand() * 7;
      b.emote = moodEmote(b) || (rand() < 0.5 ? 'heart' : 'note');
      b.emoteT = 1.8;
      if (b.emote === 'sad') Sfx.whimper(earshot(b.x, b.y));
      else Sfx.chirp(earshot(b.x, b.y));
      if (lead) hungerHint(b);
    }
    return;
  }
  if (!lead) faceToward(b, dx, dy);
  const sp = (d > 50 ? 125 : lead ? 72 : 40) * dt;
  const ox = b.x;
  const oy = b.y;
  move(b, (dx / d) * sp, (dy / d) * sp);
  b.stuck = Math.hypot(b.x - ox, b.y - oy) < sp * 0.3 ? b.stuck + dt : 0;
  b.anim += dt * 8;
}

const DRAGON_OCTANTS = ['right', 'se', 'down', 'sw', 'left', 'nw', 'up', 'ne'];
const DRAGON_FACE_SIDES = { se: ['down', 'right'], sw: ['down', 'left'], ne: ['up', 'right'], nw: ['up', 'left'] };

// A dragon is drawn in one of eight facings (`face`), separate from its four-way `dir`: the heading
// of its smoothed movement, changed only once it is well past an octant edge so it doesn't flicker.
// Standing still it keeps a diagonal that agrees with `dir`, or else falls back to `dir`.
export function updateDragonFace(b, dt) {
  const mx = b.x - (b.lastX ?? b.x);
  const my = b.y - (b.lastY ?? b.y);
  b.lastX = b.x;
  b.lastY = b.y;
  if (dt <= 0 || Math.hypot(mx, my) > 40) return;
  const k = 1 - Math.exp(-dt * 8);
  b.vx = (b.vx || 0) + (mx / dt - (b.vx || 0)) * k;
  b.vy = (b.vy || 0) + (my / dt - (b.vy || 0)) * k;
  if (Math.hypot(b.vx, b.vy) > 14) {
    b.face = octantFace(b.vx, b.vy, b.face);
  } else if (b.face !== b.dir && !(DRAGON_FACE_SIDES[b.face] || []).includes(b.dir)) {
    b.face = b.dir;
  }
}

// The octant a heading of (vx, vy) falls in, keeping `face` until the heading is well past its edge.
export function octantFace(vx, vy, face) {
  const a = Math.atan2(vy, vx);
  const i = DRAGON_OCTANTS.indexOf(face);
  const off = i < 0 ? Infinity : Math.abs(Math.atan2(Math.sin(a - (i * Math.PI) / 4), Math.cos(a - (i * Math.PI) / 4)));
  return off > Math.PI / 8 + 0.2 ? DRAGON_OCTANTS[(Math.round(a / (Math.PI / 4)) + 8) % 8] : face;
}

// The grown dragon's flying frames, with its saddle on once it has one.
export const flySet = (d) => (d.saddled ? SPR.flyDragonSaddled : SPR.flyDragon)[d.species];

// Which of the sixteen views `o` is drawn in: its heading swung round toward `face` a little each frame, so it
// turns through the views in between rather than snapping to the new one. Turning right round, it comes round
// through the views facing the viewer.
const DRAGON_TURN = 9;
export function dragonView(o, face) {
  const to = (DRAGON_OCTANTS.indexOf(face) * Math.PI) / 4;
  const dt = Math.max(0, Math.min(0.1, state.time - (o.turnAt ?? state.time)));
  o.turnAt = state.time;
  if (o.turn == null) o.turn = to;
  const d = Math.atan2(Math.sin(to - o.turn), Math.cos(to - o.turn));
  o.turn += Math.sign(d) * Math.min(Math.abs(d), DRAGON_TURN * dt);
  return DRAGON_RING[((Math.round(o.turn / (Math.PI / 8)) % 16) + 16) % 16];
}

export function babyLift(b) {
  if (b.stage === GROWN) return b.alt + Math.sin(state.time * 3) * 1.5;
  if (b.flying) return b.alt + 2 + Math.sin(state.time * 6) * 1.5;
  return jumpLift(b) + Math.abs(Math.sin(b.anim * Math.PI)) * 2;
}

// Hidden while it sits in the world as its `obj` or carries the player as `flight`.
export const babyShown = (b) => !(b.stage === GROWN && (b.perched || (state.flight && state.flight.dragon === b)));

export function drawBaby(b, cx, cy) {
  const x = Math.round(b.x) - cx;
  const y = Math.round(b.y - babyLift(b)) - cy;
  const face = dragonView(b, b.face || b.dir);
  if (b.stage === GROWN) {
    const set = flySet(b);
    const fr = set[face][Math.floor(b.flap * 2) % DRAGON_FLAP_FRAMES];
    ctx.drawImage(fr.under, x - 36 - FLY_PAD, y - 40 - FLY_PAD);
    if (fr.over) ctx.drawImage(fr.over, x - 36 - FLY_PAD, y - 40 - FLY_PAD);
    if (b.holding && set.mouth[face]) drawHeldLog(x + set.mouth[face][0], y + set.mouth[face][1]);
    if (b.catch && set.mouth[face]) {
      const img = SPR.icon[b.catch];
      ctx.drawImage(img, x + set.mouth[face][0] - (img.width >> 1), y + set.mouth[face][1] - (img.height >> 1) + 2);
    }
    return;
  }
  const set = SPR.babyDragon[b.species][b.stage];
  const fr = b.swoop ? 2 : b.flying ? 2 + b.frame : b.jumpT >= 0 ? 1 : 0;
  ctx.drawImage(set[face][fr], x - set.ox, y - set.oy);
  const mouth = set.mouth[face];
  if (b.holding && mouth) drawHeldLog(x + mouth[0], y + mouth[1]);
  if (b.catchT > 0 && mouth && b.catchBig) {
    const mx = x + mouth[0];
    const my = y + mouth[1];
    const s = face === 'left' || face.endsWith('w') ? -1 : 1;
    ellipse(ctx, mx, my + 1, 7, 3, '#22160f');
    ellipse(ctx, mx, my + 1, 6, 2, '#5f7fa6');
    rect(ctx, mx - 4, my, 8, 1, '#46658c');
    rect(ctx, mx - 3, my + 2, 6, 1, '#cfdceb');
    rect(ctx, mx - 1, my - 2, 2, 1, '#46658c');
    px(ctx, mx + 4 * s, my + 1, '#10141c');
    const tail = s > 0 ? mx - 8 : mx + 7;
    rect(ctx, tail, my - 1, 2, 1, '#46658c');
    rect(ctx, tail, my + 3, 2, 1, '#46658c');
  } else if (b.catchT > 0 && mouth && b.chew && FOOD_KIND[b.chew] !== 'fish') {
    const img = SPR.icon[b.chew];
    ctx.drawImage(img, x + mouth[0] - (img.width >> 1), y + mouth[1] - (img.height >> 1));
  } else if (b.catchT > 0 && mouth) {
    const mx = x + mouth[0];
    const my = y + mouth[1];
    rect(ctx, mx - 3, my - 1, 7, 4, '#22160f');
    rect(ctx, mx - 2, my, 4, 2, '#dbe7f2');
    px(ctx, mx + 2, my, '#9fb3c8');
    px(ctx, mx + 2, my + 1, '#9fb3c8');
  }
}

export const GROWN = DRAGON_SCALES.length;
const BIG_FISH = new Set([
  'cod',
  'salmon',
  'eel',
  'anglerfish',
  'emberKoi',
  'frostPike',
  'glacierSturgeon',
  'goldenFish',
]);

// The young follower out at sea, free to take a fish reeled in from the longship.
export const hungryDragon = () =>
  state.sail && state.follower && state.follower.stage < GROWN && !state.follower.swoop && state.follower.catchT <= 0
    ? state.follower
    : null;

// The fish flips off the hook and the dragon dives to snatch it before it hits the water.
export function feedFromLine(b, id, x, y) {
  b.swoop = { x, y, id, big: BIG_FISH.has(id), t: 0 };
  b.flying = true;
  Sfx.flap(0.5 * earshot(b.x, b.y));
}

// Told to eat, a dragon makes for the nearest food lying on the ground and gobbles it up; fish and meat make a young
// one grow. A grown one walks over to it if it has landed.
export const EAT_WORDS = /\b(eat|eats|eating|feed|food|dinner|hungry)\b/i;
export function askToEat(b) {
  b.emoteT = 1.8;
  Sfx.chirp(earshot(b.x, b.y));
  if (b.swoop || b.meal || b.catchT > 0 || b.fetch) {
    b.emote = 'heart';
    return;
  }
  let food = null;
  let fd = 120;
  for (const d of drops) {
    const dist = Math.hypot(d.x - b.x, d.y - b.y);
    if (dragonEats(d.item) && d.z <= 0 && !d.floating && sameSpace(d) && dist < fd) {
      fd = dist;
      food = d;
    }
  }
  if (!food) {
    b.emote = 'question';
    muse(`${b.name} looks about hungrily. I'd better put some food down first.`);
    return;
  }
  b.meal = food;
  b.emote = 'exclaim';
  if (b.stage === GROWN) idleNow(b, 'stand', 8);
}

// Something a young dragon has in its mouth for a moment before it's swallowed (see updateBaby).
export function chew(b, id) {
  Object.assign(b, { chew: id, catchT: BIG_FISH.has(id) ? 1.4 : 0.9, catchBig: BIG_FISH.has(id) });
}

// Done chewing: fish and meat make it grow, in the nursery's care as well.
function swallow(b) {
  const id = b.chew || 'fish';
  b.chew = null;
  if (!growsOn(id)) return;
  if (b.nursery) growInNursery(b);
  else feedBaby(b);
}

// Flutters over to the food, lands on it and swallows it whole; gone without a meal if someone picks it up first.
// What it won't eat it sniffs at and leaves lying there.
function updateMeal(b, dt) {
  const fish = b.meal;
  if (!drops.includes(fish)) {
    b.meal = null;
    return;
  }
  const dx = fish.x - b.x;
  const dy = fish.y - b.y;
  const d = Math.hypot(dx, dy);
  b.flying = true;
  if (d > 0.5) {
    const s = Math.min(d, 90 * dt);
    b.x += (dx / d) * s;
    b.y += (dy / d) * s;
    faceToward(b, dx, dy);
  }
  b.alt += ((d > 12 ? 10 : 0) - b.alt) * (1 - Math.exp(-dt * 6));
  b.anim += dt * 12;
  b.frame = Math.floor(b.anim) % 2;
  if (d > 2 || b.alt > 1.5) return;
  Object.assign(b, { meal: null, flying: false, alt: 0, anim: 0, frame: 0, stuck: 0 });
  if (!feedDragon(b, fish.item)) return;
  drops.splice(drops.indexOf(fish), 1);
  chew(b, fish.item);
  Sfx.splash(0.2 * earshot(b.x, b.y));
}

// Dives at the fish, snatches it off the surface and climbs back to the ship.
function updateSwoop(b, dt) {
  const w = b.swoop;
  w.t += dt;
  const dx = w.x - b.x;
  const dy = w.y - b.y;
  const k = 1 - Math.exp(-dt * 6);
  b.x += dx * k;
  b.y += dy * k;
  b.alt += (-1 - b.alt) * (1 - Math.exp(-dt * 5));
  faceToward(b, dx, dy);
  if ((Math.hypot(dx, dy) < 6 && b.alt < 3) || w.t > 2.5) {
    seaSplash(b.x, b.y, w.big ? 1.6 : 0.9);
    Sfx.splash((w.big ? 0.9 : 0.6) * earshot(b.x, b.y));
    b.alt = 0;
    b.swoop = null;
    // one it hates goes straight back in the sea
    if (feedDragon(b, w.id)) chew(b, w.id);
  }
}

export function feedBaby(b) {
  b.stage++;
  const lift = babyLift(b);
  burst(b.x, b.y - lift - 10, ['#ffffff', '#fff27a', DRAGON_SPECIES[b.species].eye], 12, 40);
  for (let i = 0; i < 10; i++) {
    particles.push({
      type: 'sparkle',
      layer: 'sky',
      x: b.x + (rand() - 0.5) * 34,
      y: b.y - lift - rand() * 30,
      vx: 0,
      vy: -12,
      life: 0,
      max: 0.5 + rand() * 0.6,
    });
  }
  Sfx.gulp(earshot(b.x, b.y));
  Sfx.grow(b.stage);
  b.emote = 'heart';
  b.emoteT = 1.8;
  if (b.stage === GROWN) growUp(b);
}

// The third fish: it becomes the full-size dragon, which can be ridden whenever it has landed.
// It sees the player back to land, then stays there until ridden or asked to follow again.
function growUp(b) {
  const o = {
    id: dragonObjectId(b),
    key: `dragon_${b.species}`,
    x: Math.round(b.x),
    y: Math.round(b.y),
    phase: 0,
    hidden: true,
    col: { off: true },
  };
  placeCollider(o);
  addObject(o);
  colliders.push(o.col);
  Object.assign(b, { obj: o, flying: true, perched: false, flap: 0, spot: null, emote: 'exclaim', settleOnLand: true });
  particles.push({
    type: 'flash',
    layer: 'sky',
    x: b.x,
    y: b.y - b.alt - 10,
    vx: 0,
    vy: 0,
    c: DRAGON_SPECIES[b.species].eye,
    life: 0,
    max: 0.5,
  });
  Sfx.roar();
  setStage('grown');
}

export const dragonFits = (x, y) => !blocked(x - 23, y - 12, x + 23, y, null);
