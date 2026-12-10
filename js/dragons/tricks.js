// Tricks on the wing: breath and fireballs, loops and leaps, splash dives, and swooping low to scoop things out of
// the water.

import {
  DRAGON_FLAP_FRAMES,
  DRAGON_RING,
  DRAGON_SPECIES,
  FISH_IDS,
  Sfx,
  T,
  TILE,
  bagFull,
  catchFish,
  dragons,
  drops,
  faceToward,
  floaters,
  flySet,
  give,
  isHorizontal,
  itemName,
  muse,
  onSea,
  particles,
  pickUp,
  player,
  popIcon,
  rand,
  seaSplash,
  skipRipple,
  sky,
  splash,
  startHop,
  startRainbowTrail,
  state,
  strokeSplash,
  tileAt,
  trailRainbow,
  updateCharge,
} from '../game.js';

export const DIR_VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
// Mouth as [ground x offset, ground y offset, height above the dragon's altitude].
const MOUTH = {
  right: [30, 0, 18],
  left: [-30, 0, 18],
  down: [0, 8, 0],
  up: [0, -10, 22],
  se: [20, 6, 6],
  sw: [-20, 6, 6],
  ne: [18, -6, 19],
  nw: [-18, -6, 19],
};
// The mouth of grown dragon `d` as `o` (the dragon, or the flight carrying it) is drawn this frame, in MOUTH's
// form: read off its sprite in the view it has turned to and its wing beat, so breath starts just in front of
// its own snout whatever its kind, shape or facing. MOUTH's height is kept so beams meet the ground as before.
export function breathMouth(o, d, face) {
  const h = MOUTH[face][2];
  const at = flySet(d)?.breath;
  if (!at) return MOUTH[face];
  const view = o.turn == null ? face : DRAGON_RING[((Math.round(o.turn / (Math.PI / 8)) % 16) + 16) % 16];
  const [x, y] = at[view][Math.floor(o.flap * 2) % DRAGON_FLAP_FRAMES] || at[view][0];
  return [x, y + h, h];
}
export const FACE_VEC = { ...DIR_VEC, se: [0.71, 0.71], sw: [-0.71, 0.71], ne: [0.71, -0.71], nw: [-0.71, -0.71] };
// Breath colours of the dragon being ridden.
state.PLASMA = DRAGON_SPECIES.nightFury.breath;
state.BREATH = 'plasma';
export const fireballs = [];

export const flightBob = (f) => (f.mode === 'fly' ? Math.sin(state.time * 3) * 2 : 0);

// A rainbow breather doesn't loop: it swings across the screen in a great round arch, climbing steeply, levelling
// over the top and swooping down the far side, and leaves a rainbow standing where it went.
const ARC_SPAN = 300; // px across the arch, flown sideways whichever way the dragon was heading
const ARC_RISE = 130; // px up at the top of it
const ARC_TIME = 1.7; // seconds to fly it

// How fast the arching dragon goes across the ground: slow at the feet of the arch, where it's climbing or
// dropping steeply, and fastest over the top.
export const arcSpeed = (f) => (f.arc.s * (ARC_SPAN / 2) * Math.PI * Math.sin(Math.PI * f.loop)) / ARC_TIME;

// Offset and rotation of the dragon while looping; side views loop vertically, others spin.
export function loopPose(f) {
  if (f.loop < 0) return [0, 0, 0];
  if (f.arc) {
    const a = Math.PI * f.loop;
    const pitch = Math.atan2(-ARC_RISE * Math.cos(a), (ARC_SPAN / 2) * Math.sin(a)) * 0.7;
    return [0, -Math.sin(a) * ARC_RISE, pitch * f.arc.s];
  }
  const a = f.loop * Math.PI * 2;
  if (isHorizontal(f.dir)) {
    const s = f.dir === 'right' ? 1 : -1;
    return [Math.sin(a) * 18 * s, -(1 - Math.cos(a)) * 18, -a * s];
  }
  return [0, -Math.sin(f.loop * Math.PI) * 16, a * (f.dir === 'down' ? 1 : -1)];
}

// World point at the dragon's body centre, including altitude, bob and loop offset.
export function dragonBody(f) {
  const [ox, oy] = loopPose(f);
  return [f.x + ox, f.y - f.alt - flightBob(f) - 11 + oy];
}

export function overWater(f) {
  return tileAt(Math.floor(f.x / TILE), Math.floor((f.y - 1) / TILE)) === T.WATER;
}

export function loopTrick() {
  const f = state.flight;
  if (!f || f.mode !== 'fly' || f.loop >= 0 || sky.shift) return;
  f.loop = 0;
  Sfx.whoosh();
  if (state.BREATH !== 'rainbow') return;
  const s = Math.sign(FACE_VEC[f.face || f.dir][0] || f.vx) || 1;
  f.arc = { s };
  // it sets off too slowly at the foot of the arch to turn by its speed, so it's turned side on here
  f.dir = f.face = s > 0 ? 'right' : 'left';
  startRainbowTrail();
}

// The rider lets go and drops into the sea, and the dragon circles overhead till it's called back down.
export function leapOff() {
  const f = state.flight;
  const b = f.dragon;
  state.flight = null;
  b.stayBy = true;
  Object.assign(player, { x: f.x, y: f.y });
  startHop(f.x, f.y + 6, f.alt + 10, 0, () => {
    player.flying = false;
    player.swimming = true;
    splash(player.x, player.y);
    seaSplash(player.x, player.y - 2, 1.4);
    Sfx.splash(1.2);
  });
  state.hop.dur = 0.7;
  Sfx.whoosh();
  muse(`In I go! ${b.name} will circle up there till I call.`);
}

export function splashDive() {
  const f = state.flight;
  if (!f || f.mode !== 'fly' || f.loop >= 0 || !overWater(f)) return;
  f.mode = 'dive';
  f.diveT = 0;
  f.splashed = false;
  f.fullSaid = false;
  // a swoop for something floating homes in on the nearest of it, so it doesn't overshoot
  const near = swoopPickings(f);
  f.swoopAt = near.length ? nearestTo(near, f.x, f.y) : null;
  Sfx.whoosh();
}

// Stunned fish floating close enough under the dragon for a swoop to reach.
const SCOOP_REACH = 40;
const floatersNear = (f, r = SCOOP_REACH) => floaters.filter((o) => o.t >= 0 && Math.hypot(o.x - f.x, o.y - f.y) < r);
const nearestTo = (list, x, y) =>
  list.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a));

// Takes a floating fish into the pack, if there's room for it.
function takeFloater(o) {
  if (bagFull(o.id)) return false;
  floaters.splice(floaters.indexOf(o), 1);
  if (o.cooked) give(o.id, 1);
  else catchFish({ fish: o.id });
  popIcon(o.id, o.x, o.y - 10);
  seaSplash(o.x, o.y - 1, 0.5);
  Sfx.reward();
  return true;
}

// Any item lying on the water (wood, fruit, meat and the like), less what a dragon is making for.
const floatingDropsNear = (f, r = SCOOP_REACH) =>
  drops.filter(
    (d) =>
      onSea(d) && Math.hypot(d.x - f.x, d.y - f.y) < r && !dragons.some((b) => b.meal === d || b.fetch?.drop === d),
  );
// Everything a swoop over the water could scoop up.
const swoopPickings = (f) => [...floatersNear(f), ...floatingDropsNear(f)];
export const swoopable = (f) => overWater(f) && swoopPickings(f).length > 0;
export const swoopLabel = (f) =>
  swoopPickings(f).every((o) => floaters.includes(o) || FISH_IDS.includes(o.item))
    ? 'Swoop down for the fish'
    : 'Swoop down and scoop it up';

// Takes a floating drop into the pack, if there's room for it.
function takeFloatingDrop(d) {
  if (bagFull(d.item)) return false;
  pickUp(d, true, true);
  popIcon(d.item, d.x, d.y - 10);
  skipRipple(d.x, d.y);
  seaSplash(d.x, d.y - 1, 0.5);
  Sfx.reward();
  return true;
}

// Skimming low over the water, the rider grabs everything floating that the dragon passes over.
export function scoopFloating(f) {
  for (const o of floatersNear(f)) {
    if (takeFloater(o) || f.fullSaid) continue;
    muse("My pack's full! No room for more fish.");
    f.fullSaid = true;
  }
  for (const d of floatingDropsNear(f)) {
    if (takeFloatingDrop(d) || f.fullSaid) continue;
    muse("My pack's full! No room for that.");
    f.fullSaid = true;
  }
}

// A swimmer can reach out and grab anything floating right beside them: a stunned fish or any item.
const SWIM_GRAB = 22;
export const swimFloater = () => {
  const near = [...floatersNear(player, SWIM_GRAB), ...floatingDropsNear(player, SWIM_GRAB)];
  return near.length ? nearestTo(near, player.x, player.y) : null;
};
export const swimGrabLabel = (o) => (floaters.includes(o) ? 'Grab the fish' : `Grab the ${itemName(o.item)}`);

export function grabFloater() {
  const o = swimFloater();
  if (!o) return;
  faceToward(player, o.x - player.x, o.y - player.y);
  strokeSplash(1);
  const fish = floaters.includes(o);
  if (!(fish ? takeFloater(o) : takeFloatingDrop(o)))
    muse(`My pack's full! No room for ${fish ? 'more fish' : 'that'}.`);
}

export function updateTricks(f, dt) {
  f.fireCd -= dt;
  if (f.charge != null) updateCharge(f, dt);
  if (f.loop >= 0) {
    f.loop += dt / (f.arc ? ARC_TIME : 0.9);
    if (f.loop >= 1) {
      f.loop = -1;
      f.arc = null;
    } else {
      const [bx, by] = dragonBody(f);
      particles.push({
        type: 'sparkle',
        layer: 'sky',
        x: bx + (rand() - 0.5) * 20,
        y: by + (rand() - 0.5) * 10,
        vx: 0,
        vy: 0,
        life: 0,
        max: 0.5,
      });
      trailRainbow(f);
    }
  }
}
