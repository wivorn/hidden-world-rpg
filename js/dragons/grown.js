// A grown dragon: flying along with the player or perched nearby, idling on the ground, fishing for itself at sea,
// and hunting when asked.

import {
  DIR_VEC,
  DRAGON_SPECIES,
  EDIBLE,
  GROWN,
  MAP_W,
  PEN_PACE,
  ROOST_SLOTS,
  Sfx,
  T,
  TILE,
  WILD,
  alive,
  aloft,
  breathMouth,
  breathOf,
  burst,
  cam,
  cheer,
  dragonFits,
  dragonHungry,
  drops,
  dust,
  earshot,
  endFetch,
  faceToward,
  feedDragon,
  fetchGoing,
  fireballs,
  grabLog,
  hungerHint,
  huntable,
  hurtAnimal,
  inBounds,
  inGrotto,
  inRoostPen,
  inland,
  isNight,
  leadSpot,
  maelstromWait,
  map,
  moodBand,
  moodEmote,
  muse,
  onScreen,
  pickFish,
  placeCollider,
  player,
  prey,
  rand,
  roam,
  roostLanding,
  seaDist,
  seaLife,
  seaSplash,
  skyWait,
  splash,
  state,
  sternPos,
  strikeBolt,
  tileX,
  tileY,
  underFrost,
  updateRescue,
  villageFire,
} from '../game.js';

const BESIDE = [
  [-46, -2],
  [46, -2],
  [0, 34],
  [-40, 28],
  [40, 28],
  [0, -30],
  [-72, 0],
  [72, 0],
];
// the player's spot, then rings of eight round it, for a perch that's free
export const AROUND = [[0, 0]];
for (const r of [40, 80, 120, 160]) {
  for (let i = 0; i < 8; i++)
    AROUND.push([Math.round(Math.cos((i * Math.PI) / 4) * r), Math.round(Math.sin((i * Math.PI) / 4) * r * 0.7)]);
}

export function perchSpot(cx, cy, offsets) {
  for (const [dx, dy] of offsets) {
    const x = Math.round(cx + dx);
    const y = Math.round(cy + dy);
    if (dragonFits(x, y)) return { x, y };
  }
  return null;
}

// A grown dragon that isn't following lands on the nearest open ground, or back in the village from the sea.
function settleLeader(b) {
  if (b.roost !== null && b.roost !== undefined) {
    if (!b.spot || !dragonFits(b.spot.x, b.spot.y)) b.spot = roostLanding(b);
  } else if (!b.spot || !dragonFits(b.spot.x, b.spot.y)) {
    b.spot = perchSpot(b.x, b.y, AROUND) || perchSpot(villageFire.x, villageFire.y + 40, AROUND);
  }
  const near = Math.hypot(b.x - b.spot.x, b.y - b.spot.y) < 40;
  return { x: b.spot.x, y: b.spot.y, alt: near ? 0 : 40, land: true };
}

// Flies over the ship or a swimming player; on land it touches down beside the player and waits.
function grownLeader(b) {
  if (inGrotto()) return maelstromWait();
  if (aloft()) return skyWait();
  if (state.sail) {
    const [sx, sy] = sternPos();
    return { x: sx, y: sy, alt: 52 };
  }
  if (player.swimming || player.flying) {
    const [vx, vy] = DIR_VEC[player.dir];
    return { x: player.x - vx * 36, y: player.y - vy * 24, alt: 44 };
  }
  const p = leadSpot();
  const s = b.spot;
  if (!s || Math.hypot(s.x - p.x, s.y - p.y) > 80 || !dragonFits(s.x, s.y)) b.spot = perchSpot(p.x, p.y, BESIDE);
  if (!b.spot) return { x: p.x, y: p.y - 30, alt: 44 };
  const near = Math.hypot(b.x - b.spot.x, b.y - b.spot.y) < 40;
  return { x: b.spot.x, y: b.spot.y, alt: near ? 0 : 36, land: true };
}

// Off melting sea ice, a dragon circles over the player while they're still out on the ice, watching for it to
// give way under them too; back on solid ground it lands beside them.
const onSeaIce = () => underFrost(tileY(player.y) * MAP_W + tileX(player.x)) === T.WATER;
function escortLeader(b) {
  if (!onSeaIce() && !player.swimming) return grownLeader(b);
  const a = state.time * 0.9;
  return { x: player.x + Math.cos(a) * 56, y: player.y - 10 + Math.sin(a) * 26, alt: 40 };
}

export function takeOff(b) {
  const d = b.obj;
  d.hidden = true;
  d.col.off = true;
  Object.assign(d, { pose: null, lift: 0, walking: false, wag: false, patT: 0 });
  Object.assign(b, { perched: false, alt: 0, flap: 0, spot: null, idle: null, meal: null });
  dust(d.x, d.y);
  Sfx.flap(earshot(d.x, d.y));
}

// Top speed of a grown dragon flying on its own, so a long way home is a flight, not a blink.
const GROWN_FLY = 320;
export function updateGrown(b, dt) {
  const d = b.obj;
  if (state.flight && state.flight.dragon === b) {
    Object.assign(b, {
      x: state.flight.x,
      y: state.flight.y,
      alt: state.flight.alt,
      dir: state.flight.dir,
      ridden: true,
    });
    return;
  }
  if (b.ridden) {
    Object.assign(b, { ridden: false, perched: !d.hidden, idle: null, meal: null });
  }
  if (b.rescue) return updateRescue(b, dt);
  if (b.hunt) {
    if (b.perched) takeOff(b);
    updateHunt(b, dt);
    return;
  }
  if (b.fishing || (wantsToFish(b) && startFishTrip(b))) return updateFishTrip(b, dt);
  const fetching = !!b.fetch && fetchGoing(b, dt);
  if (b.perched) {
    if (d.patT > 0) d.patT -= dt;
    if (fetching) {
      // it watches the log fly, tail going, and takes off after it once it's down
      Object.assign(d, { walking: false, pose: null, lift: 0, wag: true, faceRight: b.fetch.drop.x > d.x });
      if (b.fetch.phase === 'go') takeOff(b);
      return;
    }
    if (state.hop) Object.assign(d, { walking: false, pose: null, lift: 0 });
    else idleGrown(b, dt);
    b.x = d.x;
    b.y = d.y;
    if (state.hop || b !== state.follower) return;
    const p = leadSpot();
    if (state.sail || player.swimming || state.flight || Math.hypot(p.x - d.x, p.y - d.y) > 150) takeOff(b);
    return;
  }
  if (state.hop) return;
  const log = fetching && b.fetch.phase === 'go' ? b.fetch.drop : null;
  const L = log
    ? { x: log.x, y: log.y, alt: 3 }
    : b.stayBy
      ? escortLeader(b)
      : b === state.follower
        ? grownLeader(b)
        : settleLeader(b);
  const dx = L.x - b.x;
  const dy = L.y - b.y;
  const k = Math.min(1 - Math.exp(-dt * 2.5), (GROWN_FLY * dt) / (Math.hypot(dx, dy) || 1));
  b.x += dx * k;
  b.y += dy * k;
  b.alt += (L.alt - b.alt) * (1 - Math.exp(-dt * 3));
  if (Math.hypot(dx, dy) > 3) faceToward(b, dx, dy);
  const beat = Math.floor(b.flap / 4);
  b.flap += dt * (b.alt < 12 ? 11 : 7);
  if (Math.floor(b.flap / 4) !== beat) Sfx.flap(0.4 * earshot(b.x, b.y));
  if (log && Math.hypot(log.x - b.x, log.y - b.y) < 8 && b.alt < 8) grabLog(b);
  if (L.land && Math.hypot(dx, dy) < 3 && b.alt < 1) {
    // it lands facing the player, or at the roost facing in towards the others
    Object.assign(d, {
      x: L.x,
      y: L.y,
      hidden: false,
      faceRight: b.roost != null ? ROOST_SLOTS[b.roost][0] < 0 : player.x > L.x,
      pose: null,
      lift: 0,
      walking: false,
      wag: false,
    });
    d.col.off = false;
    placeCollider(d);
    Object.assign(b, { x: L.x, y: L.y, alt: 0, perched: true, spot: null, stayBy: false, idle: null });
    dust(d.x, d.y);
    Sfx.land(1.5);
    if (b.fetch?.phase === 'back') endFetch(b, true);
    if (b.settleOnLand) {
      b.settleOnLand = false;
      if (state.follower === b) state.follower = null;
    }
  }
}

// Landed and with nothing to do, a grown dragon stands about, paces near where it landed (or wanders the roost's
// pen), hops, sits, lies down, or turns to watch the player. A happy one hops and wags its tail more; a glum one
// mostly sits or lies about with heavy eyes; at night they curl up and sleep. How long each lasts, in seconds:
const IDLE_TIMES = {
  stand: [2, 5],
  pace: [5, 10],
  hop: [1.4, 2.6],
  sit: [5, 10],
  lie: [6, 12],
  look: [2, 4],
  nap: [12, 24],
};
const IDLE_WEIGHTS = {
  happy: { stand: 2, pace: 3, hop: 3, sit: 1, lie: 0, look: 2 },
  okay: { stand: 3, pace: 3, hop: 1, sit: 2, lie: 1, look: 2 },
  sad: { stand: 1, pace: 0.5, hop: 0, sit: 3, lie: 3, look: 0.5 },
};
const PACE_REACH = 30;
const MEAL_PACE = 26;
// One hop: a crouch, up in the air, and down again.
const HOP_CROUCH = 0.12;
const HOP_AIR = 0.5;
const HOP_REST = 0.3;
const HOP_HEIGHT = 7;

// Puts it straight into idle `kind` for `t` seconds.
export function idleNow(b, kind, t) {
  b.idle = { ...(b.idle || {}), kind, t, hopT: 0, to: null };
}

function pickIdle(b, w, near) {
  /** @type {Record<string, number>} */
  const weights = { ...IDLE_WEIGHTS[moodBand(b)] };
  if (inRoostPen(b.obj.x, b.obj.y) && b !== state.follower) weights.pace *= 2;
  if (b === state.follower) weights.pace = 0;
  if (!near) weights.look = 0;
  if (isNight() && !(b === state.follower && near)) weights.nap = 10;
  const kinds = Object.keys(weights);
  let r = rand() * kinds.reduce((s, k) => s + weights[k], 0);
  const kind = kinds.find((k) => (r -= weights[k]) < 0) || 'stand';
  const [lo, hi] = IDLE_TIMES[kind];
  Object.assign(w, { kind, t: lo + rand() * (hi - lo), hopT: 0, to: null });
}

function idleGrown(b, dt) {
  const o = b.obj;
  const w = (b.idle ||= { kind: 'stand', t: 1 + rand() * 2 });
  w.home ||= { x: o.x, y: o.y };
  const band = moodBand(b);
  const near = !state.flight && !state.sail && Math.hypot(player.x - o.x, player.y - o.y) < 70;
  Object.assign(o, {
    walking: false,
    pose: null,
    lift: 0,
    eyes: w.kind === 'nap' ? 'shut' : band === 'sad' ? 'sad' : 'open',
  });
  o.wag = band === 'happy' && (near || w.kind === 'hop');
  if (w.eatT > 0) {
    // head down to the food
    w.eatT -= dt;
    o.pose = 'lie';
    return;
  }
  if (b.meal) return grownMeal(b, w, dt);
  if ((w.t -= dt) <= 0) pickIdle(b, w, near);
  if (w.kind === 'pace') pace(b, w, dt);
  else if (w.kind === 'sit') o.pose = 'sit';
  else if (w.kind === 'lie' || w.kind === 'nap') o.pose = 'lie';
  else if (w.kind === 'hop') hopAbout(b, w, dt);
  else if (w.kind === 'look' && near) o.faceRight = player.x > o.x;
  idleEmote(b, w, near, dt);
}

// Room for `b` to stand at (x, y), not counting its own body.
function standsFree(b, x, y) {
  const c = b.obj.col;
  const off = c.off;
  c.off = true;
  const ok = dragonFits(x, y);
  c.off = off;
  return ok;
}

// A step at a time towards `to`: 'walking', 'there' once it's arrived, or 'blocked'. `w` keeps its position between
// whole pixels.
function strollTo(b, to, dt, w, speed = PEN_PACE) {
  const o = b.obj;
  if (w.fx === undefined || Math.abs(w.fx - o.x) > 1 || Math.abs(w.fy - o.y) > 1)
    Object.assign(w, { fx: o.x, fy: o.y });
  const dx = to.x - w.fx;
  const dy = to.y - w.fy;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.5) return 'there';
  const s = Math.min(dist, speed * dt);
  const nx = w.fx + (dx / dist) * s;
  const ny = w.fy + (dy / dist) * s;
  if (!standsFree(b, Math.round(nx), Math.round(ny))) return 'blocked';
  Object.assign(w, { fx: nx, fy: ny });
  if (Math.abs(dx) > 2) o.faceRight = dx > 0;
  if (o.x !== Math.round(nx) || o.y !== Math.round(ny)) {
    Object.assign(o, { x: Math.round(nx), y: Math.round(ny) });
    placeCollider(o);
  }
  o.walking = true;
  return 'walking';
}

// In the roost's pen it wanders the pen and goes for snacks; anywhere else it paces about near where it landed.
function pace(b, w, dt) {
  const o = b.obj;
  if (inRoostPen(o.x, o.y) && b !== state.follower) return roam(b, dt);
  if (!w.to) {
    if ((w.wait = (w.wait ?? 0) - dt) > 0) return;
    const a = rand() * Math.PI * 2;
    const r = 10 + rand() * (PACE_REACH - 10);
    w.to = { x: Math.round(w.home.x + Math.cos(a) * r), y: Math.round(w.home.y + Math.sin(a) * r * 0.5) };
  }
  if (strollTo(b, w.to, dt, w) === 'walking') return;
  w.to = null;
  w.wait = 0.8 + rand() * 2;
}

// Hop after hop on the spot, turning round now and then at the top.
function hopAbout(b, w, dt) {
  const o = b.obj;
  const was = w.hopT || 0;
  w.hopT = was + dt;
  const len = HOP_CROUCH + HOP_AIR + HOP_REST;
  const ph = w.hopT % len;
  const prev = was % len;
  if (ph < HOP_CROUCH || ph > HOP_CROUCH + HOP_AIR) {
    o.pose = 'crouch';
    if (prev >= HOP_CROUCH && prev <= HOP_CROUCH + HOP_AIR && was > 0) {
      Sfx.land(0.4 * earshot(o.x, o.y));
      dust(o.x, o.y);
    }
    return;
  }
  const u = (ph - HOP_CROUCH) / HOP_AIR;
  o.lift = Math.round(Math.sin(u * Math.PI) * HOP_HEIGHT);
  if (u >= 0.5 && (prev - HOP_CROUCH) / HOP_AIR < 0.5 && rand() < 0.3) o.faceRight = !o.faceRight;
}

// Now and then its mood shows over its head: more often with the player by. Asleep, it snores.
function idleEmote(b, w, near, dt) {
  if (b.emoteT > 0) return;
  if (w.kind === 'nap') {
    if (rand() < dt * 0.5) Object.assign(b, { emote: 'zzz', emoteT: 1.8 });
    return;
  }
  if (rand() > dt / (near ? 9 : 20)) return;
  const e = moodEmote(b) || (near ? (rand() < 0.5 ? 'heart' : 'note') : null);
  if (!e) return;
  Object.assign(b, { emote: e, emoteT: 1.8 });
  if (e === 'sad') Sfx.whimper(0.6 * earshot(b.x, b.y));
  if (near) hungerHint(b);
}

// Told to eat, it walks over to the food, puts its head down and eats it, or turns its nose up at it. With someone in
// the way it waits a moment for them to move.
const MEAL_WAIT = 3;
function grownMeal(b, w, dt) {
  const o = b.obj;
  const food = b.meal;
  if (!drops.includes(food)) {
    b.meal = null;
    return;
  }
  const to = { x: Math.round(food.x + (food.x < o.x ? 24 : -24)), y: Math.round(food.y) };
  const went = strollTo(b, to, dt, w, MEAL_PACE);
  const close = Math.abs(food.x - o.x) <= 44 && Math.abs(food.y - o.y) <= 14;
  if (went === 'walking') {
    w.stuckT = 0;
    return;
  }
  if (went === 'blocked' && !close && (w.stuckT = (w.stuckT || 0) + dt) < MEAL_WAIT) return;
  b.meal = null;
  w.stuckT = 0;
  o.faceRight = food.x > o.x;
  if (!close) {
    Object.assign(b, { emote: 'question', emoteT: 1.8 });
    return;
  }
  w.eatT = 1.2;
  if (!feedDragon(b, food.item)) return;
  drops.splice(drops.indexOf(food), 1);
  Sfx.gulp(earshot(o.x, o.y));
  burst(food.x, food.y - 4, ['#ffffff', EDIBLE[food.item] || '#cfdceb'], 6, 24);
}

// A grown dragon left hungry doesn't wait to be fed: it flies out to the nearest school of fish in the sea, circles
// over it, dives in, comes up with one and eats it on the wing, then flies back to where it was. A fish it won't eat
// it lets fall and dives again, up to FISH_TRIES times; with no fish within FISH_REACH it looks again after FISH_WAIT.
const FISH_REACH = 2400;
const FISH_TRIES = 3;
const FISH_WAIT = 60;
const FISH_CIRCLE = 1.6;
const FISH_LIFT = 0.9;
const FISH_GIVE_UP = 45;

function wantsToFish(b) {
  if (!dragonHungry(b) || state.time < (b.fishAgain ?? 0) || state.hop || b.hunt || b.fetch || b.meal || b.stayBy)
    return false;
  return b !== state.follower || (!inGrotto() && !state.indoors);
}

// The nearest school out at sea: rivers and lakes are the player's to fish. A school is at sea if it keeps within
// OPEN_SEA_NEAR tiles of water OPEN_SEA_DEPTH tiles from any land, which no river is wide enough for.
const OPEN_SEA_NEAR = 6;
const OPEN_SEA_DEPTH = 7;

function openSea(s) {
  if (s.atSea !== undefined) return s.atSea;
  const [tx, ty] = [Math.floor(s.hx / TILE), Math.floor(s.hy / TILE)];
  s.atSea = false;
  for (let j = -OPEN_SEA_NEAR; j <= OPEN_SEA_NEAR && !s.atSea; j++) {
    for (let i = -OPEN_SEA_NEAR; i <= OPEN_SEA_NEAR; i++) {
      if (!inBounds(tx + i, ty + j) || Math.hypot(i, j) > OPEN_SEA_NEAR) continue;
      const k = (ty + j) * MAP_W + tx + i;
      if (map[k] === T.WATER && !inland[k] && seaDist[k] >= OPEN_SEA_DEPTH) {
        s.atSea = true;
        break;
      }
    }
  }
  return s.atSea;
}

function nearestSchool(x, y) {
  let best = null;
  let bd = FISH_REACH;
  for (const s of seaLife.schools) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (s.fish.length && d < bd && openSea(s)) [best, bd] = [s, d];
  }
  return best;
}

function startFishTrip(b) {
  b.fishAgain = state.time + FISH_WAIT;
  const s = nearestSchool(b.x, b.y);
  if (!s) return false;
  const home = b.perched ? { x: b.obj.x, y: b.obj.y } : null;
  if (b.perched) takeOff(b);
  b.fishing = { s, phase: 'out', t: 0, tries: 0, wait: 0, spin: rand() * Math.PI * 2, home };
  Object.assign(b, { emote: 'exclaim', emoteT: 1.8 });
  if (b === state.follower) muse(`${b.name}'s off to catch itself a fish.`);
  return true;
}

function updateFishTrip(b, dt) {
  const f = b.fishing;
  const s = f.s;
  if ((f.t += dt) > FISH_GIVE_UP) return endFishTrip(b);
  let [tx, ty, alt, speed] = [s.x, s.y, 44, 260];
  if (f.phase === 'circle') {
    f.spin += dt * 2.4;
    [tx, ty, alt, speed] = [s.x + Math.cos(f.spin) * 34, s.y + Math.sin(f.spin) * 18, 32, 200];
    if ((f.wait -= dt) <= 0) f.phase = 'dive';
  } else if (f.phase === 'dive') {
    [alt, speed] = [0, 240];
  } else if (f.phase === 'lift') {
    [tx, ty, alt, speed] = [b.x, b.y - 10, 40, 60];
    if ((f.wait -= dt) <= 0) eatCatch(b);
    if (!b.fishing) return;
  }
  const mx = tx - b.x;
  const my = ty - b.y;
  const md = Math.hypot(mx, my);
  if (md > 0.5) {
    const step = Math.min(md, speed * dt);
    b.x += (mx / md) * step;
    b.y += (my / md) * step;
  }
  b.alt += (alt - b.alt) * (1 - Math.exp(-dt * (f.phase === 'dive' ? 6 : 3)));
  if (md > 3) faceToward(b, mx, my);
  const beat = Math.floor(b.flap / 4);
  b.flap += dt * (b.alt < 12 ? 11 : 7);
  if (Math.floor(b.flap / 4) !== beat) Sfx.flap(0.4 * earshot(b.x, b.y));
  if (f.phase === 'out' && md < 40) {
    if (s.fish.length) Object.assign(f, { phase: 'circle', wait: FISH_CIRCLE });
    else if (!(f.s = nearestSchool(b.x, b.y))) endFishTrip(b);
  } else if (f.phase === 'dive' && md < 8 && b.alt < 4) {
    diveIn(b);
  }
}

// Splash: the school scatters, and if it hasn't fled the lot, the dragon comes up with a fish of those waters.
function diveIn(b) {
  const f = b.fishing;
  const s = f.s;
  splash(b.x, b.y);
  seaSplash(b.x, b.y - 2, 1.4);
  Sfx.splash(earshot(b.x, b.y));
  const a = rand() * Math.PI * 2;
  Object.assign(s, { vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, fleeT: 0.8 });
  if (!s.fish.length) {
    f.phase = 'out';
    return;
  }
  b.catch = pickFish({ x: s.x, y: s.y });
  Object.assign(f, { phase: 'lift', wait: FISH_LIFT });
}

function eatCatch(b) {
  const f = b.fishing;
  const id = b.catch;
  b.catch = null;
  const saw = onScreen(b.x, b.y, cam.x, cam.y, 0);
  if (feedDragon(b, id, saw)) {
    Sfx.gulp(earshot(b.x, b.y));
    return endFishTrip(b);
  }
  seaSplash(b.x, b.y - 2, 0.5);
  if (++f.tries >= FISH_TRIES) return endFishTrip(b);
  Object.assign(f, { phase: 'circle', wait: FISH_CIRCLE });
}

// It goes back to where it took off from, unless it has the player or a roost to go back to.
function endFishTrip(b) {
  const { home } = b.fishing;
  b.fishing = null;
  b.catch = null;
  if (home && b !== state.follower && b.roost == null && dragonFits(home.x, home.y)) b.spot = home;
}

// Told to hunt, the grown dragon following the player goes for the nearest game within HUNT_RANGE of them: it
// either hangs back in the air and breathes fire at it, or swoops down and strikes. Then it comes back to the
// player's side; it gives up after HUNT_TIME. Snakes aren't worth the trouble.
export const HUNT_WORDS = /\b(hunt|attack)\b/i;
const HUNT_RANGE = 200;
const HUNT_TIME = 7;
const HUNT_SHOTS = 3;

function nearestGame(x, y, r) {
  let best = null;
  let bd = r;
  for (const a of prey()) {
    if (!huntable(a) || !alive(a) || !WILD[a.kind].meat) continue;
    const d = Math.hypot(a.x - x, a.y - y);
    if (d < bd) {
      bd = d;
      best = a;
    }
  }
  return best;
}

export function askToHunt(b) {
  b.emoteT = 1.8;
  if (b.stage < GROWN) {
    b.emote = 'heart';
    Sfx.chirp(earshot(b.x, b.y));
    muse(`${b.name} is too little to hunt yet. Better feed it some fish.`);
    return;
  }
  if (b.hunt) return;
  if (moodBand(b) === 'sad') {
    b.emote = 'dots';
    muse(
      `${b.name} doesn't feel like hunting. ${dragonHungry(b) ? 'It looks hungry.' : 'Maybe it needs a bit of fuss first.'}`,
    );
    return;
  }
  const a = nearestGame(player.x, player.y, HUNT_RANGE);
  if (!a) {
    b.emote = 'question';
    muse(`Nothing for ${b.name} to hunt around here.`);
    return;
  }
  b.hunt = { a, t: 0, how: rand() < 0.5 ? 'fire' : 'swoop', shots: 0, fireCd: 0.8 };
  b.emote = 'exclaim';
  Sfx.roar();
}

function updateHunt(b, dt) {
  const h = b.hunt;
  const a = h.a;
  h.t += dt;
  if (!alive(a) || h.t > HUNT_TIME || (h.how === 'fire' && h.shots >= HUNT_SHOTS && h.fireCd <= 0)) {
    const caught = a.state === 'down';
    b.hunt = null;
    b.emote = caught ? 'heart' : 'dots';
    b.emoteT = 1.8;
    if (caught) {
      cheer(b, 8);
      muse(`Good hunting, ${b.name}!`);
    }
    return;
  }
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const d = Math.hypot(dx, dy) || 1;
  // fire: hold off HOLD px away in the air; swoop: dive straight at it, dropping low for the last stretch
  const HOLD = 70;
  const [tx, ty, alt, speed] =
    h.how === 'fire' ? [a.x - (dx / d) * HOLD, a.y - (dy / d) * HOLD, 40, 170] : [a.x, a.y, d < 50 ? 2 : 28, 210];
  const mx = tx - b.x;
  const my = ty - b.y;
  const md = Math.hypot(mx, my);
  if (md > 0.5) {
    const s = Math.min(md, speed * dt);
    b.x += (mx / md) * s;
    b.y += (my / md) * s;
  }
  b.alt += (alt - b.alt) * (1 - Math.exp(-dt * 4));
  faceToward(b, dx, dy);
  const beat = Math.floor(b.flap / 4);
  b.flap += dt * 12;
  if (Math.floor(b.flap / 4) !== beat) Sfx.flap(0.5 * earshot(b.x, b.y));
  h.fireCd -= dt;
  if (h.how === 'fire' && h.shots < HUNT_SHOTS && h.fireCd <= 0 && d < HOLD + 40) {
    h.shots++;
    h.fireCd = 0.9;
    huntFire(b, a);
  } else if (h.how === 'swoop' && d < 10 && b.alt < 8) {
    dust(a.x, a.y);
    Sfx.thunk(earshot(a.x, a.y));
    hurtAnimal(a, 99);
  }
}

function huntFire(b, a) {
  const [mx, my, mh] = breathMouth(b, b, b.face || b.dir);
  const x0 = b.x + mx;
  const y0 = b.y + my;
  if (breathOf(b.species) === 'lightning') {
    strikeBolt({ x0, y0, h0: b.alt + mh }, a.x, a.y, DRAGON_SPECIES[b.species].breath, true, 1, true);
    return Sfx.zap(earshot(a.x, a.y));
  }
  fireballs.push({
    x0,
    y0,
    h0: b.alt + mh,
    x1: a.x,
    y1: a.y,
    x: x0,
    y: y0,
    h: 0,
    t: 0,
    dur: 0.45,
    pal: DRAGON_SPECIES[b.species].breath,
    el: breathOf(b.species),
    hunt: true,
  });
  Sfx.breath(breathOf(b.species));
}

// A hunting blast brings down any game it lands among.
export function huntBlast(x, y) {
  for (const a of [...prey()]) if (huntable(a) && alive(a) && Math.hypot(a.x - x, a.y - y) < 18) hurtAnimal(a, 99);
}
