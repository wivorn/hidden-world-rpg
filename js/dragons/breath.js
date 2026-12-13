// ---------- dragon breath ----------

import {
  DIR_VEC,
  FACE_VEC,
  FIRE_STYLES,
  GROWN,
  ITEMS,
  MAP_H,
  MAP_W,
  PAL,
  SPR,
  Sfx,
  T,
  TILE,
  WILD,
  affectGround,
  alive,
  aloft,
  animals,
  applyEffects,
  awayFrom,
  breathMouth,
  burnable,
  burning,
  burningAt,
  burst,
  cam,
  catchesFire,
  chars,
  ctx,
  dog,
  dragonBody,
  dragons,
  drawCellularFlame,
  drops,
  earshot,
  ellipse,
  entities,
  faceToward,
  farmBreath,
  fell,
  fireballs,
  flightBob,
  genesOf,
  glowSprite,
  groundAt,
  grounded,
  hash,
  headPos,
  huntBlast,
  huntable,
  hurtAnimal,
  ignite,
  inBounds,
  isHorizontal,
  isWet,
  itemFireStyle,
  jag,
  keys,
  kindOf,
  lastRidden,
  likeOf,
  line,
  loopPose,
  makeCanvas,
  moment,
  move,
  muse,
  npcs,
  onScreen,
  particles,
  pirateBreath,
  player,
  poly,
  prey,
  px,
  rand,
  reactItems,
  rect,
  rescuer,
  seaLife,
  seaSplash,
  shedLeaves,
  sheep,
  sky,
  skyHit,
  splash,
  startle,
  state,
  stormPirates,
  strokeJag,
  stunSchool,
  takeOff,
  terrainFireStyle,
  tileAt,
  tileKind,
  tilesNear,
  traitsOf,
  underFrost,
  viewer,
  weather,
  wetness,
} from '../game.js';

// Every kind of dragon breathes its own element. Plasma blasts things apart and its beam cuts clean through
// everything in its line, toppling trees whole and leaving nothing burning. Fire sets things alight, roasts what it
// catches and boils fish up out of the sea, and its beam fans out wide, starting grass fires that creep on from
// where it lands. Frost turns the ground to ice for a while, snows over trees, freezes animals and puts fires
// out, the Thunderdrum's roar is a wall of sound that knocks things flat and shakes the fruit off trees, and the
// Skrill's lightning strikes the moment it's breathed, setting trees alight and blasting the rest. The Tide Glider's
// water puts fires out, cools lava to a crust, washes the snow off trees and bowls animals over, and its beam is a
// long jet like a fire-hose's. The Cloud Dragon's rainbow harms nothing: it leaves a shimmer of colour that glows in
// the dark and charms animals into standing still. Bred dragons inherit theirs as a gene (see genes.js), and some
// pairs of genes fuse into breaths no wild dragon has: Steam leaves a scalding cloud hanging where it lands, Thunder
// cracks lightning and a wall of sound at once, and Moonbeam leaves pools of silver light that glow in the dark and
// lull animals to sleep.
export const ELEMENT_OF = {
  nightFury: 'plasma',
  lightFury: 'frost',
  thunderdrum: 'sonic',
  terribleTerror: 'fire',
  skrill: 'lightning',
  tideGlider: 'water',
  cloudDragon: 'rainbow',
};
export const RAINBOW = ['#ff5a5a', '#ffa03a', '#ffe24a', '#5ad86a', '#4aa8ff', '#5a5aff', '#b65aff'];

// `reach`, `speed` and `size` scale the fireball, and `radius` is how far its blast reaches. A beam runs out to
// `len`, strikes the ground every `step` along its sweep from `tilt[0]` to `tilt[1]` radians below level over
// `time`, and is drawn `width` times as thick as a plasma beam. A beam with a `fan` spreads that far either side
// by the time it's `len` out.
const BREATHS = {
  plasma: {
    reach: 1,
    speed: 1,
    size: 1,
    radius: 28,
    beam: { len: 300, step: 20, time: 1.1, tilt: [0.7, -0.2], width: 1 },
  },
  fire: {
    reach: 0.75,
    speed: 0.85,
    size: 1.2,
    radius: 24,
    beam: { len: 210, step: 14, time: 1, tilt: [0.85, -0.1], width: 1.6, fan: 30 },
  },
  frost: {
    reach: 1.25,
    speed: 1.3,
    size: 0.85,
    radius: 22,
    beam: { len: 380, step: 14, time: 1.3, tilt: [0.6, -0.15], width: 0.7 },
  },
  sonic: {
    reach: 1,
    speed: 1.15,
    size: 1.1,
    radius: 34,
    beam: { len: 260, step: 24, time: 0.9, tilt: [0.75, -0.2], width: 2.2 },
  },
  water: {
    reach: 1.1,
    speed: 1.05,
    size: 1.1,
    radius: 28,
    beam: { len: 320, step: 16, time: 1.2, tilt: [0.7, -0.15], width: 1.2 },
  },
  rainbow: {
    reach: 1.15,
    speed: 1.1,
    size: 1,
    radius: 30,
    beam: { len: 340, step: 16, time: 1.3, tilt: [0.65, -0.15], width: 1.4 },
  },
  // no beam: a tap strikes `bolt.tap` ahead, nearer to farther with the charge; let go at the full, the storm's
  // ring spans from halfway to the farthest tap, `bolt.lift` up the screen, striking up to `bolt.targets` things
  // in it and `bolt.strikes` more round it.
  lightning: { reach: 1, speed: 1, size: 1, radius: 26, bolt: { tap: [90, 290], lift: 20, targets: 10, strikes: 8 } },
  steam: {
    reach: 0.7,
    speed: 0.7,
    size: 1.4,
    radius: 30,
    beam: { len: 190, step: 20, time: 1.1, tilt: [0.85, -0.1], width: 1.8, fan: 26 },
  },
  thunder: {
    reach: 0.9,
    speed: 1.2,
    size: 1.2,
    radius: 42,
    beam: { len: 250, step: 26, time: 0.9, tilt: [0.75, -0.2], width: 2.4 },
  },
  moonbeam: {
    reach: 1.3,
    speed: 1.2,
    size: 0.9,
    radius: 26,
    beam: { len: 400, step: 20, time: 1.4, tilt: [0.6, -0.15], width: 0.8 },
  },
};

// What each breath does to the things and animals it reaches (see js/world/reactions.js): a plasma beam cuts where
// its fireball blasts, and a sonic roar bowls animals over from a little further off than it reaches anything else.
// The rainbow and the fused breaths land their own ways (rainbowHit, FUSED_HITS), through the same reactions.
const DOES = {
  plasma: ['thaw', 'heat', 'blast', 'strike'],
  plasmaBeam: ['cut', 'strike'],
  fire: ['thaw', 'heat', 'flame', 'strike'],
  frost: ['cold'],
  sonic: ['knock', 'shatter', 'push'],
  lightning: ['thaw', 'heat', 'flame', 'blast', 'strike'],
  water: ['wet', 'push'],
};

export const breathOf = (species) => ELEMENT_OF[species] || traitsOf(genesOf(species)).breath;

// Holding F gathers the breath: the longer the hold, the bigger, faster and farther the fireball. Held to the
// full, it comes out as a straight beam instead, aimed down at the ground ahead and tilting up as it goes, so it
// rakes forward across the ground until it lifts clear into the sky.
const CHARGE_TIME = 1.2;
const BEAM_REACH = 0.1;
const BEAM_FADE = 0.15;
const FROZEN_TIME = 4;
const SNOWY_TIME = 30;
export const beams = [];

export const canBreathe = (f) => f && f.mode === 'fly' && f.loop < 0 && !sky.shift;

export function chargeBreath() {
  const f = state.flight;
  if (!canBreathe(f) || f.fireCd > 0) return;
  f.charge = 0;
  f.chargeStep = 0;
}

export function releaseBreath() {
  const f = state.flight;
  if (!f || f.charge == null) return;
  const c = f.charge;
  f.charge = null;
  if (state.BREATH === 'lightning') boltBreath(f, c);
  else if (c >= 1) beamBreath(f);
  else breatheFire(f, c);
}

// The mouth as a ground point and a height above it.
function mouthAt(f, face) {
  const [mx, my, mh] = breathMouth(f, f.dragon, face);
  return [f.x + mx, f.y + my, f.alt + flightBob(f) + mh];
}

function breatheFire(f, c) {
  const e = BREATHS[state.BREATH];
  f.fireCd = 0.35;
  const face = f.face || f.dir;
  const [dx, dy] = FACE_VEC[face];
  const [x0, y0, h0] = mouthAt(f, face);
  const reach = (120 + 170 * c) * e.reach;
  const dur = ((0.5 - 0.12 * c) * e.reach) / e.speed;
  fireballs.push({
    x0,
    y0,
    h0,
    x1: x0 + dx * reach + f.vx * dur,
    y1: y0 + dy * reach + f.vy * dur,
    x: x0,
    y: y0,
    h: 0,
    t: 0,
    dur,
    size: (1 + 0.7 * c) * e.size,
    el: state.BREATH,
    pal: state.PLASMA,
  });
  Sfx.breath(state.BREATH);
}

function beamDir(f) {
  const speed = Math.hypot(f.vx, f.vy);
  if (speed > 20) return [f.vx / speed, f.vy / speed];
  return FACE_VEC[f.face || f.dir];
}

function beamBreath(f) {
  f.fireCd = BREATHS[state.BREATH].beam.time + 0.4;
  const face = f.face || f.dir;
  beams.push({ face, dir: beamDir(f), t: 0, hitAt: null, last: null, pal: state.PLASMA, el: state.BREATH });
  Sfx.beam(state.BREATH);
}

// ---------- lightning ----------

// Lightning has no ball to fly: a bolt cracks from the mouth to where a fireball would have landed, and strikes
// there at once. Let go at the full charge, it calls down a storm instead (see stormBolt).
const BOLT_TIME = 0.35;
const STORM_TIME = 0.7;
export const bolts = [];

function boltBreath(f, c) {
  if (c >= 1) return stormBolt(f);
  f.fireCd = 0.35;
  const face = f.face || f.dir;
  const [dx, dy] = FACE_VEC[face];
  const [x0, y0, h0] = mouthAt(f, face);
  const [near, far] = BREATHS.lightning.bolt.tap;
  const reach = near + (far - near) * c;
  strikeBolt({ x0, y0, h0, face }, x0 + dx * reach, y0 + dy * reach, state.PLASMA, true);
  Sfx.zap(1.4);
}

// The storm: a great bolt three quarters of the way to the full reach, and a ring of lightning round it from
// halfway out to the farthest point. Everything inside is struck: bolts fork out from the middle to whatever stands in the ring, and to
// `bolt.strikes` points spread evenly round it.
function stormBolt(f) {
  const B = BREATHS.lightning.bolt;
  f.fireCd = 0.9;
  const face = f.face || f.dir;
  const [dx, dy] = FACE_VEC[face];
  const [x0, y0, h0] = mouthAt(f, face);
  const far = B.tap[1];
  const r = far / 4;
  const x = x0 + dx * (far - r);
  const y = y0 + dy * (far - r) - B.lift;
  // above the clouds, nothing below is in reach
  const below = !aloft();
  if (below) shockWater(x, y, SHOCK_REACH, r);
  if (below) stormPirates(x, y, r);
  const main = strikeBolt({ x0, y0, h0, face }, x, y, state.PLASMA, true, 1.6);
  main.ring = r;
  main.life = STORM_TIME;
  const turn = rand() * Math.PI * 2;
  const spread = Array.from({ length: B.strikes }, (_, i) => {
    const a = turn + (i / B.strikes) * Math.PI * 2;
    return { x: x + Math.cos(a) * r * 0.7, y: y + Math.sin(a) * r * 0.7 };
  });
  const inside = !below
    ? []
    : [...prey().filter((a) => alive(a)), ...state.hittables.filter((o) => kindOf(o))]
        .filter((o) => Math.hypot(o.x - x, o.y - y) < r)
        .slice(0, B.targets);
  for (const to of [...inside, ...spread]) {
    main.forks.push([to.x, to.y]);
    breathHit(to.x, to.y, 'lightning', state.PLASMA, false);
  }
  if (below) for (const a of prey()) if (alive(a) && huntable(a) && Math.hypot(a.x - x, a.y - y) < r) hurtAnimal(a, 99);
  if (below)
    for (let i = 0; i < 2; i++)
      particles.push({
        type: 'ring',
        layer: 'water',
        x,
        y,
        vx: 0,
        vy: 0,
        r: r * 0.4,
        grow: r * 1.4,
        flat: 1,
        pal: [state.PLASMA[0]],
        life: -i * 0.12,
        max: 0.5,
      });
  weather.flash = Math.max(weather.flash, 0.7);
  Sfx.strike(0.7);
}

// `from` is the mouth: on the ridden dragon it follows the dragon for as long as the bolt shows.
export function strikeBolt(from, x, y, pal, big, width = 1, hunt = false) {
  const b = { from, x, y, pal, t: 0, width, pts: null, forks: [] };
  bolts.push(b);
  if (hunt) huntBlast(x, y);
  breathHit(x, y, 'lightning', pal, big);
  return b;
}

function boltStart(b) {
  if (b.from.face && state.flight) return mouthAt(state.flight, b.from.face);
  return [b.from.x0, b.from.y0, b.from.h0];
}

function sparksAt(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const v = 40 + rand() * 70;
    particles.push({
      type: 'spark',
      layer: 'sky',
      x,
      y: y - 3,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v * 0.6 - 30,
      c: '#ffffff',
      c2: state.PLASMA[0],
      life: 0,
      max: 0.3 + rand() * 0.25,
    });
  }
}

function updateBolts(dt) {
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i];
    b.t += dt;
    if (b.t >= (b.life || BOLT_TIME)) bolts.splice(i, 1);
  }
  updateShocks(dt);
}

// Lightning in the water doesn't stop where it lands: it jumps tile to tile out across the water round it, up to
// `reach` tiles away, reaching each SHOCK_STEP after the one before and crackling there for SHOCK_SHOW. Any school
// of fish it reaches is stunned and floats up. A storm lights all the water within `area` px of where it lands the
// moment it hits, and the shock runs on `reach` tiles past that. A strike landing in water a shock has only just
// lit is part of that shock.
const SHOCK_REACH = 4;
const SHOCK_STEP = 0.06;
const SHOCK_SHOW = 0.3;
export const shocks = [];

// Lightning runs through water, and through anything wet or that `conducts` (mud): a puddle, damp sand.
function conductsAt(tx, ty) {
  if (!inBounds(tx, ty)) return false;
  const t = tileAt(tx, ty);
  return isWet(t) || !!tileKind(t).conducts || (ty < MAP_H && wetness(ty * MAP_W + tx) > 0);
}

// Who's standing (or swimming) on the tiles of a shock, and how far along it each is.
function standersOn(seen) {
  const on = (e) => seen.get(Math.floor((e.y - 1) / TILE) * MAP_W + Math.floor(e.x / TILE));
  const zaps = [];
  for (const who of [player, ...animals.filter((a) => alive(a) && !a.tree), ...sheep, dog]) {
    const at = !who.flying && who.state !== 'carried' && on(who);
    if (at) zaps.push({ who, at });
  }
  return zaps;
}

// A shock through whoever it reaches: an animal stands stunned a moment and then bolts; the player gets a tingle and
// a jump.
const STUN_TIME = 1.4;
let tingledAt = -9;
function zap(who) {
  moment(who === player ? 'playerZapped' : 'zapped', who.x, who.y, { animal: who === player ? null : who });
  sparksAt(who.x, who.y - 6, 6);
  Sfx.zap(0.5 * earshot(who.x, who.y));
  if (who === player) {
    if (!player.swimming && player.jumpT < 0) player.jumpT = 0;
    if (Math.abs(state.time - tingledAt) > 3)
      muse(['Bzzzt! That tingles!', 'Yow! My hair is standing on end!'][rand() < 0.5 ? 0 : 1]);
    tingledAt = state.time;
    return;
  }
  Object.assign(who, { emote: 'exclaim', emoteT: 1.2 });
  if (animals.includes(who)) who.stunT = STUN_TIME;
}

// Lightning finds metal (whatever `conducts`, js/world/materials.js): from a piece within METAL_REACH of where it lands
// it jumps on to every other within METAL_JUMP of one already lit, METAL_MOST at most, zapping whoever's standing by
// each, and running on into the water or mud under any lying in it.
const METAL_REACH = 40;
const METAL_JUMP = 44;
const METAL_MOST = 10;
const METAL_ZAP = 14;
export function arcThroughMetal(x, y) {
  const left = [
    ...state.hittables.filter((o) => kindOf(o) && likeOf(o).conducts).map((o) => ({ x: o.x, y: o.y - 2 })),
    ...drops.filter((d) => d.z <= 0 && !d.floating && ITEMS[d.item].conducts).map((d) => ({ x: d.x, y: d.y })),
  ];
  const lit = [{ x, y }];
  while (lit.length <= METAL_MOST) {
    let best = null;
    for (const m of left)
      for (const [n, l] of lit.entries()) {
        const far = Math.hypot(m.x - l.x, m.y - l.y);
        if (far < (n ? METAL_JUMP : METAL_REACH) && !(best && far >= best.far)) best = { m, l, far };
      }
    if (!best) break;
    left.splice(left.indexOf(best.m), 1);
    lit.push(best.m);
    arcAlong(best.l, best.m);
  }
  if (lit.length === 1) return;
  moment('metalArc', x, y);
  Sfx.zap(0.8 * earshot(x, y));
  for (const m of lit.slice(1)) {
    const near = (e) => Math.hypot(e.x - m.x, e.y - m.y) < METAL_ZAP;
    for (const who of [player, ...animals.filter((a) => alive(a) && !a.tree)]) if (!who.flying && near(who)) zap(who);
    if (conductsAt(Math.floor(m.x / TILE), Math.floor((m.y - 1) / TILE))) shockWater(m.x, m.y, SHOCK_REACH / 2);
  }
}

// Sparks crackling along the line from one piece of metal to the next.
function arcAlong(a, b) {
  const n = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 4));
  for (let k = 0; k <= n; k++)
    particles.push({
      type: 'spark',
      layer: 'sky',
      x: a.x + ((b.x - a.x) * k) / n + (rand() - 0.5) * 3,
      y: a.y + ((b.y - a.y) * k) / n - 4 + (rand() - 0.5) * 3,
      vx: (rand() - 0.5) * 10,
      vy: -6 - rand() * 10,
      c: '#ffffff',
      c2: '#7fd8ff',
      life: 0,
      max: 0.3,
    });
}

function shockWater(x, y, reach, area = 0) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor((y - 1) / TILE);
  const key = (a, b) => b * MAP_W + a;
  if (shocks.some((s) => s.t === 0 && s.seen.has(key(tx, ty)))) return;
  const seen = new Map();
  const a = Math.ceil(area / TILE);
  for (let j = -a; j <= a; j++) {
    for (let i = -a; i <= a; i++) {
      if (Math.hypot(i, j) * TILE > area || !conductsAt(tx + i, ty + j)) continue;
      seen.set(key(tx + i, ty + j), { tx: tx + i, ty: ty + j, d: 0, from: null });
    }
  }
  if (!seen.size) return;
  const queue = [...seen.values()];
  const max = area / TILE + reach;
  while (queue.length) {
    const t = queue.shift();
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = t.tx + dx;
      const ny = t.ty + dy;
      if (seen.has(key(nx, ny)) || Math.hypot(nx - tx, ny - ty) > max || !conductsAt(nx, ny)) continue;
      const n = { tx: nx, ty: ny, d: t.d + 1, from: t };
      seen.set(key(nx, ny), n);
      queue.push(n);
    }
  }
  const tiles = [...seen.values()];
  const schools = seaLife.schools
    .map((s) => ({ s, at: seen.get(key(Math.floor(s.x / TILE), Math.floor(s.y / TILE))) }))
    .filter((o) => o.at && o.s.fish.length);
  const zaps = standersOn(seen);
  shocks.push({ tiles, seen, schools, zaps, t: 0, end: Math.max(...tiles.map((t) => t.d)) * SHOCK_STEP + SHOCK_SHOW });
  Sfx.sizzle((area ? 2.5 : 1.5) * earshot(x, y));
}

// Whether lightning is crackling across tile i just now.
export function shockedAt(i) {
  return shocks.some((s) => {
    const n = s.seen.get(i);
    return !!n && s.t >= n.d * SHOCK_STEP && s.t < n.d * SHOCK_STEP + SHOCK_SHOW;
  });
}

function updateShocks(dt) {
  for (let i = shocks.length - 1; i >= 0; i--) {
    const s = shocks[i];
    s.t += dt;
    for (const o of s.schools) {
      if (o.done || s.t < o.at.d * SHOCK_STEP) continue;
      o.done = true;
      stunSchool(o.s);
    }
    for (const z of s.zaps) {
      if (z.done || s.t < z.at.d * SHOCK_STEP) continue;
      z.done = true;
      zap(z.who);
    }
    const live = s.tiles.filter((t) => s.t >= t.d * SHOCK_STEP && s.t < t.d * SHOCK_STEP + SHOCK_SHOW);
    if (live.length && rand() < dt * 30) {
      const t = live[Math.floor(rand() * live.length)];
      particles.push({
        type: 'spark',
        layer: 'sky',
        x: (t.tx + rand()) * TILE,
        y: (t.ty + rand()) * TILE,
        vx: (rand() - 0.5) * 40,
        vy: -20 - rand() * 30,
        c: '#ffffff',
        c2: '#7fd8ff',
        life: 0,
        max: 0.25,
      });
    }
    if (s.t >= s.end) shocks.splice(i, 1);
  }
}

// Each tile glows as the shock reaches it, with an arc jumping across from the tile it came from.
function drawShocks(cx, cy) {
  const mid = (t) => [(t.tx + 0.5) * TILE, (t.ty + 0.5) * TILE];
  for (const s of shocks) {
    for (const t of s.tiles) {
      const u = (s.t - t.d * SHOCK_STEP) / SHOCK_SHOW;
      if (u < 0 || u >= 1) continue;
      const bright = 1 - u;
      const [x, y] = mid(t);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.35 * bright;
      ellipse(ctx, Math.round(x - cx), Math.round(y - cy), 8, 5, '#3f7fff');
      ctx.globalCompositeOperation = 'source-over';
      if (t.from && rand() < 0.8) {
        const [fx, fy] = mid(t.from);
        strokeJag(jag(fx, fy, x, y, 3, 4), cx, cy, bright * 0.8);
      }
    }
  }
  ctx.globalAlpha = 1;
}

// The beam stays fixed to the mouth and turns with the dragon while it lasts, shooting out to full length in BEAM_REACH.
// Where it's long enough to reach the ground it stops there, `reach` along the ground from the mouth.
function beamPath(b) {
  const B = BREATHS[b.el].beam;
  const [x0, y0, h0] = mouthAt(state.flight, b.face);
  const [dx, dy] = b.dir;
  const tilt = B.tilt[0] + (B.tilt[1] - B.tilt[0]) * Math.min(1, b.t / B.time);
  const drop = Math.sin(tilt);
  let len = B.len * Math.min(1, b.t / BEAM_REACH);
  const ground = drop > 0 && len * drop >= h0;
  if (ground) len = h0 / drop;
  const reach = len * Math.cos(tilt);
  return { x0, y0, h0, x1: x0 + dx * reach, y1: y0 + dy * reach, h1: ground ? 0 : h0 - len * drop, ground, reach };
}

// A full blast where the beam first strikes and where it lifts off, and a lesser one every step along the ground it
// sweeps across, with more either side as a fanning beam widens.
function beamStepAt(b, B, x, y, reach) {
  breathHit(x, y, b.el, b.pal, false, true);
  const w = (B.fan || 0) * Math.min(1, reach / B.len);
  if (w < 8) return;
  const [dx, dy] = b.dir;
  const u = Math.hypot(dx, dy) || 1;
  for (const s of [-1, 1]) breathHit(x - (dy / u) * w * s, y + (dx / u) * w * s, b.el, b.pal, false, true);
}

function updateBeams(dt) {
  for (let i = beams.length - 1; i >= 0; i--) {
    const b = beams[i];
    const B = BREATHS[b.el].beam;
    b.t += dt;
    const done = !state.flight || b.t >= B.time;
    const prevDir = b.dir;
    if (!done) {
      b.face = state.flight.face || state.flight.dir;
      b.dir = beamDir(state.flight);
    }
    const p = !done && beamPath(b);
    if (p && p.ground) {
      const flipped = prevDir[0] * b.dir[0] + prevDir[1] * b.dir[1] < 0.2;
      if (!b.hitAt || flipped) {
        breathHit(p.x1, p.y1, b.el, b.pal, !b.hitAt, true);
        b.hitAt = [p.x1, p.y1];
      } else {
        let [hx, hy] = b.hitAt;
        const dx = p.x1 - hx;
        const dy = p.y1 - hy;
        const dist = Math.hypot(dx, dy);
        if (dist >= B.step) {
          const ux = dx / dist;
          const uy = dy / dist;
          for (let s = B.step; s <= dist; s += B.step) {
            hx = b.hitAt[0] + ux * s;
            hy = b.hitAt[1] + uy * s;
            beamStepAt(b, B, hx, hy, p.reach);
          }
          b.hitAt = [hx, hy];
        }
      }
      b.last = [p.x1, p.y1];
    } else if (b.last) {
      breathHit(b.last[0], b.last[1], b.el, b.pal, true, true);
      b.last = null;
      b.hitAt = null;
    }
    if (done) {
      beams.splice(i, 1);
      continue;
    }
    for (let k = 0; k < 4; k++) {
      const u = rand();
      trail(
        b.el,
        b.pal,
        p.x0 + (p.x1 - p.x0) * u,
        p.y0 + (p.y1 - p.y0) * u - (p.h0 + (p.h1 - p.h0) * u),
        6 * B.width + (B.fan || 0) * u,
      );
    }
  }
}

function trail(el, pal, x, y, spread) {
  x += (rand() - 0.5) * spread;
  y += (rand() - 0.5) * spread;
  if (el === 'fire') {
    if (rand() < 0.7)
      particles.push({
        type: 'ember',
        layer: 'sky',
        x,
        y,
        vx: (rand() - 0.5) * 20,
        vy: -20 - rand() * 30,
        life: 0,
        max: 0.4 + rand() * 0.3,
      });
    else particles.push({ type: 'smoke', layer: 'sky', x, y, vx: (rand() - 0.5) * 6, vy: -16, life: 0, max: 0.9 });
  } else if (el === 'frost') {
    particles.push({
      type: 'flake',
      layer: 'sky',
      x,
      y,
      vx: (rand() - 0.5) * 10,
      vy: 6 + rand() * 10,
      pal,
      life: 0,
      max: 0.6 + rand() * 0.4,
    });
  } else if (el === 'sonic') {
    if (rand() < 0.35)
      particles.push({
        type: 'ring',
        layer: 'sky',
        x,
        y,
        vx: 0,
        vy: 0,
        r: 2,
        grow: 12,
        flat: 1,
        pal,
        life: 0,
        max: 0.35,
      });
  } else if (el === 'water') {
    if (rand() < 0.6)
      particles.push({
        type: 'drop',
        layer: 'sky',
        big: true,
        x,
        y,
        vx: (rand() - 0.5) * 24,
        vy: -10 - rand() * 20,
        life: 0,
        max: 0.35 + rand() * 0.2,
      });
    else
      particles.push({
        type: 'plasma',
        layer: 'sky',
        x,
        y,
        vx: (rand() - 0.5) * 16,
        vy: 4 + rand() * 10,
        pal,
        life: 0,
        max: 0.3,
      });
  } else if (el === 'steam') {
    if (rand() < 0.6)
      particles.push({
        type: 'steam',
        layer: 'sky',
        x,
        y,
        vx: (rand() - 0.5) * 10,
        vy: -12 - rand() * 10,
        life: 0,
        max: 0.6 + rand() * 0.4,
      });
  } else if (el === 'thunder') {
    if (rand() < 0.3)
      particles.push({
        type: 'ring',
        layer: 'sky',
        x,
        y,
        vx: 0,
        vy: 0,
        r: 2,
        grow: 12,
        flat: 1,
        pal,
        life: 0,
        max: 0.35,
      });
    else if (rand() < 0.5)
      particles.push({
        type: 'spark',
        layer: 'sky',
        x,
        y,
        vx: (rand() - 0.5) * 50,
        vy: (rand() - 0.5) * 30,
        c: '#ffffff',
        c2: pal[0],
        life: 0,
        max: 0.2,
      });
  } else if (el === 'moonbeam') {
    if (rand() < 0.5)
      particles.push({
        type: 'spark',
        layer: 'sky',
        x,
        y,
        vx: (rand() - 0.5) * 14,
        vy: 4 + rand() * 8,
        c: '#ffffff',
        c2: pal[1],
        life: 0,
        max: 0.5 + rand() * 0.3,
      });
    else
      particles.push({
        type: 'plasma',
        layer: 'sky',
        x,
        y,
        vx: (rand() - 0.5) * 10,
        vy: 2 + rand() * 6,
        pal,
        life: 0,
        max: 0.4,
      });
  } else if (el === 'rainbow') {
    const c = RAINBOW[Math.floor(rand() * RAINBOW.length)];
    particles.push({
      type: 'spark',
      layer: 'sky',
      x,
      y,
      vx: (rand() - 0.5) * 20,
      vy: -6 + rand() * 14,
      c,
      c2: '#ffffff',
      life: 0,
      max: 0.4 + rand() * 0.3,
    });
  } else {
    particles.push({
      type: 'plasma',
      layer: 'sky',
      x,
      y,
      vx: (rand() - 0.5) * 30,
      vy: -10 - rand() * 20,
      pal,
      life: 0,
      max: 0.3 + rand() * 0.2,
    });
  }
}

// Breath gathers at the mouth in three steps, each with a rising note.
export function updateCharge(f, dt) {
  if (!canBreathe(f) || !keys.has('KeyF')) {
    f.charge = null;
    return;
  }
  f.charge = Math.min(1, f.charge + dt / CHARGE_TIME);
  const step = Math.floor(f.charge * 3);
  const [x, y, h] = mouthAt(f, f.face || f.dir);
  if (step > f.chargeStep) {
    f.chargeStep = step;
    Sfx.charge(step);
    if (step === 3) burst(x, y - h, state.PLASMA, 14, 50);
  }
  if (rand() < dt * (20 + 40 * f.charge)) {
    const a = rand() * Math.PI * 2;
    const r = 12 + rand() * 10;
    const life = 0.25;
    const p = {
      x: x + Math.cos(a) * r,
      y: y - h + Math.sin(a) * r,
      vx: f.vx - (Math.cos(a) * r) / life,
      vy: f.vy - (Math.sin(a) * r) / life,
      life: 0,
      max: life,
    };
    if (state.BREATH === 'lightning')
      particles.push({ ...p, type: 'spark', layer: 'sky', c: '#ffffff', c2: state.PLASMA[0] });
    else particles.push({ ...p, type: 'plasma', layer: 'sky', pal: state.PLASMA });
  }
}

export function updateFireballs(dt) {
  updateBeams(dt);
  updateBolts(dt);
  updateMarks(dt);
  updateSteam(dt);
  for (let i = fireballs.length - 1; i >= 0; i--) {
    const b = fireballs[i];
    b.t += dt;
    const u = Math.min(1, b.t / b.dur);
    b.x = b.x0 + (b.x1 - b.x0) * u;
    b.y = b.y0 + (b.y1 - b.y0) * u;
    b.h = b.h0 * (1 - u * u);
    for (let k = 0; k < 3; k++) trail(b.el || 'plasma', b.pal || state.PLASMA, b.x, b.y - b.h, 7);
    if (u < 1) continue;
    fireballs.splice(i, 1);
    if (b.hunt) huntBlast(b.x, b.y);
    breathHit(b.x, b.y, b.el || 'plasma', b.pal || state.PLASMA, true);
  }
}

// ---------- what the breath does where it lands ----------

const tileUnder = (x, y) => groundAt(x, y - 1);

// `big` for a fireball, or where a beam strikes and lifts off; the beam's steps in between are lesser hits.
// Above the clouds it lands on cloud, not on the world below (see skyHit).
export function breathHit(x, y, el, pal, big, beam = false) {
  moment('breath', x, y, { breath: el });
  if (aloft()) return skyHit(x, y, el, pal, big);
  const ship = pirateBreath(x, y, el, beam);
  const tile = tileUnder(x, y);
  const near = earshot(x, y);
  particles.push({ type: 'flash', layer: 'sky', x, y: y - 4, vx: 0, vy: 0, c: pal[0], life: 0, max: big ? 0.3 : 0.2 });
  // water and steam water the crops they land on, and a rainbow ripens them
  if (el === 'water' || el === 'steam' || el === 'rainbow') farmBreath(x, y, el, BREATHS[el].radius * (big ? 1 : 0.7));
  if (el === 'rainbow') {
    rainbowHit(x, y, big, isWet(tile));
  } else if (FUSED_HITS[el]) {
    FUSED_HITS[el](x, y, pal, big, isWet(tile), tile);
  } else if (isWet(tile)) {
    // a frozen ship has her own floe; ice tiles laid under her would jam her once she thaws
    if (el !== 'frost' || !ship) hitWater(x, y, el, big, near, beam);
  } else {
    hitGround(x, y, el, pal, big, tile, beam);
    const does = DOES[beam && el === 'plasma' ? 'plasmaBeam' : el];
    applyEffects(does, x, y, BREATHS[el].radius * (big ? 1 : 0.7), { push: el === 'sonic' ? 10 : 0 });
  }
  if (!big) return;
  for (const n of npcs) {
    if (Math.hypot(n.x - x, n.y - y) > 60) continue;
    n.emote = 'exclaim';
    n.emoteT = 1.8;
    faceToward(n, x - n.x, y - n.y);
  }
  Sfx.impact(el, near);
}

// A frost beam lays a broad road of ice across the sea, wide enough to land a dragon on, and keeps widening it
// as it sweeps on over the ice it has made.
function frostRadius(x, y, big, beam) {
  const sea =
    isWet(tileUnder(x, y)) || underFrost(Math.floor((y - 1) / TILE) * MAP_W + Math.floor(x / TILE)) === T.WATER;
  if (beam && sea) return big ? 44 : 34;
  return big ? 24 : 15;
}

function hitWater(x, y, el, big, near, beam) {
  if (el === 'frost') {
    affectGround(['cold'], x, y, frostRadius(x, y, big, beam));
    for (let i = 0; i < (big ? 8 : 2); i++)
      particles.push({
        type: 'chip',
        x,
        y: y - 2,
        vx: (rand() - 0.5) * 60,
        vy: -30 - rand() * 30,
        c: [PAL.iceLight, '#ffffff'][i % 2],
        life: 0,
        max: 0.4,
      });
    return;
  }
  if (el === 'lightning') {
    seaSplash(x, y - 2, big ? 1 : 0.5);
    sparksAt(x, y, big ? 16 : 6);
    for (let i = 0; i < (big ? 2 : 1); i++)
      particles.push({
        type: 'ring',
        layer: 'water',
        x,
        y,
        vx: 0,
        vy: 0,
        r: 3,
        grow: big ? 40 : 22,
        flat: 0.45,
        pal: [state.PLASMA[0]],
        life: -i * 0.08,
        max: 0.4,
      });
    shockWater(x, y, big ? SHOCK_REACH : SHOCK_REACH / 2);
    return;
  }
  if (el === 'water') {
    seaSplash(x, y - 2, big ? 1.8 : 0.8);
    if (big) splash(x, y);
    particles.push({
      type: 'ring',
      layer: 'water',
      x,
      y,
      vx: 0,
      vy: 0,
      r: 3,
      grow: big ? 26 : 14,
      flat: 0.45,
      pal: [PAL.foam],
      life: 0,
      max: 0.5,
    });
    if (big) Sfx.splash(near);
    return;
  }
  if (el === 'sonic') {
    seaSplash(x, y - 2, big ? 2.2 : 1);
    if (big) splash(x, y);
    for (let i = 0; i < (big ? 3 : 1); i++)
      particles.push({
        type: 'ring',
        layer: 'water',
        x,
        y,
        vx: 0,
        vy: 0,
        r: 4,
        grow: 30,
        flat: 0.45,
        pal: [PAL.foam],
        life: -i * 0.12,
        max: 0.6,
      });
    if (big) Sfx.splash(near);
    return;
  }
  // plasma and fire boil it off in a gout of steam, and fire cooks any fish swimming there
  if (el === 'fire')
    for (const s of seaLife.schools) if (Math.hypot(s.x - x, s.y - y) < (big ? 36 : 26)) stunSchool(s, true);
  seaSplash(x, y - 2, big ? 1.4 : 0.6);
  if (big) splash(x, y);
  const n = el === 'fire' ? (big ? 10 : 3) : big ? 6 : 1;
  for (let i = 0; i < n; i++)
    particles.push({
      type: 'steam',
      x: x + (rand() - 0.5) * 12,
      y: y - 4,
      vx: (rand() - 0.5) * 8,
      vy: -18 - rand() * 12,
      life: 0,
      max: 1 + rand() * 0.6,
    });
  if (big) {
    Sfx.splash(0.8 * near);
    Sfx.hiss(near);
  }
}

function hitGround(x, y, el, pal, big, tile, beam) {
  const steam = (n) => {
    for (let i = 0; i < n; i++)
      particles.push({
        type: 'steam',
        x: x + (rand() - 0.5) * 12,
        y: y - 4,
        vx: (rand() - 0.5) * 8,
        vy: -14 - rand() * 10,
        life: 0,
        max: 1.2,
      });
  };
  if (tile === T.LAVA) {
    if (el === 'frost' || el === 'water') {
      affectGround([el === 'frost' ? 'cold' : 'wet'], x, y, big ? 20 : 12);
      steam(big ? 8 : 2);
      if (big) Sfx.hiss(earshot(x, y));
    } else {
      for (let i = 0; i < (big ? 14 : 4); i++)
        particles.push({
          type: 'ember',
          layer: 'sky',
          x,
          y: y - 2,
          vx: (rand() - 0.5) * 60,
          vy: -40 - rand() * 50,
          life: 0,
          max: 0.6 + rand() * 0.4,
        });
    }
    return;
  }
  const cold = ['chilly', 'freezing'].includes(tileKind(tile).temperature);
  if (el === 'water') {
    for (let i = 0; i < (big ? 14 : 4); i++) {
      const a = rand() * Math.PI * 2;
      particles.push({
        type: 'drop',
        big: true,
        x,
        y: y - 2,
        vx: Math.cos(a) * (30 + rand() * 40),
        vy: -40 - rand() * 50,
        life: 0,
        max: 0.5 + rand() * 0.2,
      });
    }
    particles.push({
      type: 'ring',
      layer: 'water',
      x,
      y: y - 1,
      vx: 0,
      vy: 0,
      r: 3,
      grow: big ? 22 : 12,
      flat: 0.45,
      pal: [PAL.foam],
      life: 0,
      max: 0.45,
    });
    affectGround(['wet'], x, y, big ? 18 : 10);
    if (!cold) addMark('melt', x, y, big ? 13 : 8);
    return;
  }
  if (el !== 'frost' && el !== 'sonic') affectGround(['thaw'], x, y, BREATHS[el].radius * (big ? 1 : 0.7));
  if (el === 'lightning') {
    sparksAt(x, y, big ? 22 : 8);
    if (conductsAt(Math.floor(x / TILE), Math.floor((y - 1) / TILE)))
      shockWater(x, y, big ? SHOCK_REACH : SHOCK_REACH / 2);
    arcThroughMetal(x, y);
    if (big) {
      particles.push({ type: 'shock', layer: 'water', x, y: y - 1, vx: 0, vy: 0, pal, life: 0, max: 0.35 });
      for (let i = 0; i < 3; i++)
        particles.push({
          type: 'smoke',
          x: x + (rand() - 0.5) * 8,
          y: y - 4,
          vx: (rand() - 0.5) * 10,
          vy: -14 - rand() * 8,
          life: 0,
          max: 1.2,
        });
    }
  } else if (el === 'plasma') {
    burst(x, y - 3, pal, big ? 36 : 8, big ? 90 : 50);
    if (big) {
      particles.push({ type: 'shock', layer: 'water', x, y: y - 1, vx: 0, vy: 0, pal, life: 0, max: 0.45 });
      for (let i = 0; i < 5; i++)
        particles.push({
          type: 'smoke',
          x: x + (rand() - 0.5) * 8,
          y: y - 4,
          vx: (rand() - 0.5) * 10,
          vy: -14 - rand() * 8,
          life: 0,
          max: 1.4,
        });
    }
  } else if (el === 'fire') {
    for (let i = 0; i < (big ? 22 : 5); i++)
      particles.push({
        type: 'ember',
        layer: 'sky',
        x: x + (rand() - 0.5) * 10,
        y: y - 3,
        vx: (rand() - 0.5) * (big ? 80 : 40),
        vy: -30 - rand() * 40,
        life: 0,
        max: 0.5 + rand() * 0.4,
      });
    for (let i = 0; i < (big ? 6 : 1); i++)
      particles.push({
        type: 'smoke',
        x: x + (rand() - 0.5) * 10,
        y: y - 6,
        vx: (rand() - 0.5) * 8,
        vy: -16 - rand() * 8,
        life: 0,
        max: 1.6,
      });
    if (!cold) setFire(x, y, big ? 14 : 8);
  } else if (el === 'frost') {
    for (let i = 0; i < (big ? 12 : 3); i++)
      particles.push({
        type: 'chip',
        x,
        y: y - 3,
        vx: (rand() - 0.5) * 70,
        vy: -30 - rand() * 40,
        c: [PAL.ice, PAL.iceLight, '#ffffff'][i % 3],
        life: 0,
        max: 0.45,
      });
    for (let i = 0; i < (big ? 10 : 2); i++)
      particles.push({
        type: 'flake',
        layer: 'sky',
        x: x + (rand() - 0.5) * 20,
        y: y - 6 - rand() * 10,
        vx: (rand() - 0.5) * 12,
        vy: 8,
        pal,
        life: 0,
        max: 1,
      });
    affectGround(['cold'], x, y, frostRadius(x, y, big, beam));
    return;
  } else {
    for (let i = 0; i < (big ? 12 : 4); i++) {
      const a = (i / (big ? 12 : 4)) * Math.PI * 2;
      particles.push({
        type: 'dust',
        x,
        y: y - 2,
        vx: Math.cos(a) * (big ? 60 : 35),
        vy: Math.sin(a) * (big ? 30 : 18),
        life: 0,
        max: 0.6,
      });
    }
    for (let i = 0; i < (big ? 3 : 1); i++)
      particles.push({
        type: 'ring',
        layer: 'water',
        x,
        y: y - 1,
        vx: 0,
        vy: 0,
        r: 4,
        grow: big ? 34 : 18,
        flat: 0.45,
        pal,
        life: -i * 0.1,
        max: 0.5,
      });
    return;
  }
  if (cold) {
    addMark('melt', x, y, big ? 15 : 9);
    steam(big ? 6 : 1);
  } else {
    // burning grass isn't burnt black till the flames have had a while at it (creepFire)
    if (el !== 'fire') scorch(x, y, big ? 14 : 8);
    else if (!burnable(tileUnder(x, y))) scorch(x, y, big ? 14 : 8, 1);
  }
}

// A plasma beam slices through what it crosses: a tree topples whole, away from where the beam came in, and the rest
// breaks as if the Thunderdrum had roared at it. Something already alight is left to burn.
export function cutThrough(o, x) {
  if (o.burnT !== undefined) return;
  if (kindOf(o) === 'tree') {
    shedLeaves(o, 4);
    fell(o);
    o.fall.dir = x <= o.x ? 1 : -1;
    return;
  }
  o.shakeT = 0.3;
  likeOf(o).knocked?.(o);
}

export function blastApart(o) {
  o.shakeT = 0.3;
  likeOf(o).blasted?.(o);
}

export function knockOver(o) {
  const tree = kindOf(o) === 'tree';
  o.shakeT = tree ? 0.7 : 0.35;
  if (tree) shedLeaves(o, 6);
  likeOf(o).knocked?.(o);
}

export function douse(o) {
  moment('putOut', o.x, o.y, { thing: o });
  const i = burning.indexOf(o);
  if (i >= 0) burning.splice(i, 1);
  delete o.burnT;
  for (let k = 0; k < 6; k++)
    particles.push({
      type: 'steam',
      x: o.x + (rand() - 0.5) * 14,
      y: o.y - 8,
      vx: (rand() - 0.5) * 6,
      vy: -16 - rand() * 8,
      life: 0,
      max: 1.2,
    });
  Sfx.hiss(0.6 * earshot(o.x, o.y));
}

export function freeze(a) {
  if (!(a.frozenT > 0)) moment('animalFrozen', a.x, a.y, { animal: a });
  if (!(a.frozenT > 0)) Sfx.freeze(earshot(a.x, a.y));
  a.frozenT = FROZEN_TIME;
  a.lift = 0;
}

// The ice cracks and falls away, and the animal bolts.
export function thaw(a) {
  a.frozenT = 0;
  for (let i = 0; i < 10; i++)
    particles.push({
      type: 'chip',
      x: a.x + (rand() - 0.5) * 10,
      y: a.y - 6,
      vx: (rand() - 0.5) * 60,
      vy: -30 - rand() * 30,
      c: [PAL.ice, PAL.iceLight, '#ffffff'][i % 3],
      life: 0,
      max: 0.45,
    });
  Sfx.smash(0.4 * earshot(a.x, a.y));
  startle(a);
}

export function blowBack(a, x, y) {
  const [ux, uy] = awayFrom(a, x, y);
  for (let i = 0; i < 4; i++) move(a, ux * 5, uy * 5);
  a.hurtT = 0.3;
  if (WILD[a.kind].charge || WILD[a.kind].lunge) Object.assign(a, { state: 'stun', timer: 1.2 });
}

// ---------- the fused breaths ----------

const within = (o, x, y, r) => Math.hypot(o.x - x, o.y - y) < r;

const FUSED_HITS = {
  // Steam scalds: it cooks what it lands on, then hangs about as a cloud (see steamClouds).
  steam(x, y, pal, big, wet, tile) {
    const r = BREATHS.steam.radius * (big ? 1 : 0.7);
    puffSteam(x, y, r);
    if (wet) {
      for (const s of seaLife.schools) if (within(s, x, y, r + 6)) stunSchool(s, true);
      seaSplash(x, y - 2, big ? 1 : 0.5);
    } else {
      if (tile === T.LAVA) affectGround(['wet'], x, y, big ? 18 : 12);
      else if (tile === T.SNOW || tile === T.ICE) addMark('melt', x, y, big ? 15 : 9);
      applyEffects(['strike'], x, y, r, { scare: null });
    }
    scald(x, y, r);
    if (big) Sfx.hiss(earshot(x, y));
  },
  // Thunder is lightning and a roar in one: it strikes, and a wall of sound rolls out from the strike.
  thunder(x, y, pal, big, wet) {
    const r = BREATHS.thunder.radius * (big ? 1 : 0.6);
    sparksAt(x, y, big ? 18 : 6);
    for (let i = 0; i < (big ? 3 : 1); i++)
      particles.push({
        type: 'ring',
        layer: 'water',
        x,
        y: y - 1,
        vx: 0,
        vy: 0,
        r: 4,
        grow: r * 1.2,
        flat: 0.45,
        pal,
        life: -i * 0.1,
        max: 0.5,
      });
    if (big) {
      particles.push({ type: 'shock', layer: 'water', x, y: y - 1, vx: 0, vy: 0, pal, life: 0, max: 0.4 });
      weather.flash = Math.max(weather.flash, 0.25);
    }
    if (wet) {
      shockWater(x, y, big ? SHOCK_REACH : SHOCK_REACH / 2);
      seaSplash(x, y - 2, big ? 2.4 : 1);
      return;
    }
    // the strike, then the wall of sound rolling out from it, bowling animals over, then sending the rest running
    arcThroughMetal(x, y);
    applyEffects(['knock', 'shatter', 'strike'], x, y, r, { scare: null });
    applyEffects(['push'], x, y, r, { push: 16, scare: null });
    applyEffects([], x, y, r, { scare: 70 });
  },
  // Moonbeam is cold light: it leaves a pool of moonlight, snuffs fires, draws fish up to it and lulls animals to sleep.
  moonbeam(x, y, pal, big, wet) {
    const r = BREATHS.moonbeam.radius * (big ? 1 : 0.7);
    addMark('moon', x, y, big ? 16 : 10).c = pal[1];
    for (let i = 0; i < (big ? 10 : 3); i++) {
      const a = rand() * Math.PI * 2;
      particles.push({
        type: 'spark',
        layer: 'sky',
        x,
        y: y - 3,
        vx: Math.cos(a) * 30,
        vy: Math.sin(a) * 18 - 20,
        c: '#ffffff',
        c2: pal[1],
        life: 0,
        max: 0.5 + rand() * 0.3,
      });
    }
    if (wet) for (const s of seaLife.schools) if (within(s, x, y, r + 10)) stunSchool(s);
    applyEffects(['douse', 'sleep'], x, y, r, { scare: null });
  },
};

// A cloud of steam hangs where Steam lands, scalding all in it: it puts fires out, thaws ice and snow, and sends
// animals running. A puff landing in a cloud swells it instead of starting another.
const STEAM_TIME = 4;
const STEAM_TICK = 0.4;
const steamClouds = [];

function puffSteam(x, y, r) {
  const c = steamClouds.find((c) => within(c, x, y, c.r * 0.6));
  if (c) {
    c.r = Math.min(52, Math.max(c.r, r) + 3);
    c.t = 0;
    return;
  }
  if (steamClouds.length > 24) steamClouds.shift();
  steamClouds.push({ x, y, r, t: 0, tick: 0, seed: rand() * 100 });
}

function scald(x, y, r) {
  affectGround(['thaw'], x, y, r);
  applyEffects(['thaw', 'douse'], x, y, r, { scare: 30 });
}

function updateSteam(dt) {
  for (let i = steamClouds.length - 1; i >= 0; i--) {
    const c = steamClouds[i];
    if ((c.t += dt) >= STEAM_TIME) {
      steamClouds.splice(i, 1);
      continue;
    }
    if ((c.tick += dt) >= STEAM_TICK) {
      c.tick = 0;
      scald(c.x, c.y, c.r);
    }
    if (rand() < dt * 10 && onScreen(c.x, c.y, cam.x, cam.y, 40)) {
      const a = rand() * Math.PI * 2;
      const d = rand() * c.r;
      particles.push({
        type: 'steam',
        x: c.x + Math.cos(a) * d,
        y: c.y + Math.sin(a) * d * 0.5 - 2,
        vx: (rand() - 0.5) * 8,
        vy: -10 - rand() * 8,
        life: 0,
        max: 1.2 + rand() * 0.6,
      });
    }
  }
}

function drawSteam(cx, cy) {
  for (const c of steamClouds) {
    const fade = Math.min(1, c.t / 0.2, (STEAM_TIME - c.t) / 1.2);
    for (let i = 0; i < 4; i++) {
      const a = c.seed + i * 1.7 + c.t * 0.4;
      const x = Math.round(c.x - cx + Math.cos(a) * c.r * 0.35);
      const y = Math.round(c.y - cy - 4 + Math.sin(a) * c.r * 0.15);
      ctx.globalAlpha = 0.16 * fade;
      ellipse(ctx, x, y, c.r * 0.7, c.r * 0.38, '#f4f8fb');
    }
  }
  ctx.globalAlpha = 1;
}

// ---------- the rainbow ----------

// A rainbow leaves a shimmer of colour where it lands, and any animal it catches stands spellbound for CHARM_TIME
// with a heart over its head (see updateAnimal).
const CHARM_TIME = 5;

function rainbowHit(x, y, big, wet) {
  moment('rainbow', x, y);
  addMark('rainbow', x, y, big ? 16 : 10);
  for (let i = 0; i < (big ? 14 : 4); i++) {
    const a = rand() * Math.PI * 2;
    particles.push({
      type: 'spark',
      layer: 'sky',
      x,
      y: y - 3,
      vx: Math.cos(a) * 34,
      vy: Math.sin(a) * 20 - 18,
      c: RAINBOW[i % RAINBOW.length],
      c2: '#ffffff',
      life: 0,
      max: 0.5 + rand() * 0.3,
    });
  }
  if (wet) seaSplash(x, y - 2, big ? 0.8 : 0.3);
  applyEffects(['charm'], x, y, BREATHS.rainbow.radius * (big ? 1 : 0.7), { scare: null });
}

export function charm(a) {
  if (a.frozenT > 0) return;
  Object.assign(a, { charmT: CHARM_TIME, sleepT: 0, lift: 0, emote: 'heart', emoteT: 1.8 });
}

// A dragon that breathes rainbow leaves one hanging in the air when it arcs: a ribbon of the seven colours,
// red on the outside, streaming off behind it as it bounds over, that lingers a while and then fades. Each one
// only shows on the side of the cloud deck it was drawn on.
const TRAIL_LINGER = 2.6; // seconds a rainbow hangs in the air once the arc is done
const TRAIL_FADE = 1.4; // seconds it takes to fade after that
const TRAIL_BEHIND = 14; // px behind the dragon's middle the ribbon streams off
const TRAIL_BAND = 2.6; // px across each colour
const rainbowTrails = [];

export function startRainbowTrail() {
  rainbowTrails.push({ pts: [], t: 0, open: true, sky: aloft() });
  Sfx.rainbow();
}

// Adds the point behind the looping dragon, swung round with it, to the rainbow it's drawing.
export function trailRainbow(f) {
  const trail = rainbowTrails[rainbowTrails.length - 1];
  if (!trail || !trail.open) return;
  const [bx, by] = dragonBody(f);
  const rot = loopPose(f)[2];
  const [vx, vy] = f.arc ? [f.arc.s, 0] : FACE_VEC[f.face || f.dir];
  // a head- or tail-on roll spins in place, so the ribbon needs to swing clear of the body
  const reach = f.arc || isHorizontal(f.dir) ? TRAIL_BEHIND : TRAIL_BEHIND * 1.7;
  const tx = -vx * reach;
  const ty = -vy * reach;
  trail.pts.push([bx + tx * Math.cos(rot) - ty * Math.sin(rot), by + tx * Math.sin(rot) + ty * Math.cos(rot)]);
}

export function updateRainbowTrails(dt) {
  for (let i = rainbowTrails.length - 1; i >= 0; i--) {
    const r = rainbowTrails[i];
    if (r.open && (!state.flight || state.flight.loop < 0)) r.open = false;
    if (r.open) continue;
    r.t += dt;
    if (r.t > TRAIL_LINGER + TRAIL_FADE) {
      rainbowTrails.splice(i, 1);
      continue;
    }
    if (r.pts.length && r.t < TRAIL_LINGER && rand() < dt * 10) {
      const [x, y] = r.pts[Math.floor(rand() * r.pts.length)];
      particles.push({
        type: 'sparkle',
        layer: 'sky',
        x: x + (rand() - 0.5) * 8,
        y: y + (rand() - 0.5) * 8,
        vx: 0,
        vy: -5,
        life: 0,
        max: 0.5,
      });
    }
  }
}

const trailFade = (r) => 1 - Math.max(0, Math.min(1, (r.t - TRAIL_LINGER) / TRAIL_FADE));

export function drawRainbowTrails(cx, cy) {
  for (const r of rainbowTrails) {
    const n = r.pts.length;
    if (n < 2 || r.sky !== aloft()) continue;
    // which way round it was drawn, so red goes on the outside of the curve
    let area = 0;
    for (let i = 0; i < n; i++) {
      const [x0, y0] = r.pts[i];
      const [x1, y1] = r.pts[(i + 1) % n];
      area += x0 * y1 - x1 * y0;
    }
    const out = area > 0 ? -1 : 1;
    const side = r.pts.map(([x, y], i) => {
      const [x0, y0] = r.pts[Math.max(0, i - 1)];
      const [x1, y1] = r.pts[Math.min(n - 1, i + 1)];
      const d = Math.hypot(x1 - x0, y1 - y0) || 1;
      // narrowing to a point at the tail end, and at the head once the loop's done
      const taper = Math.min(1, i / 8, r.open ? 1 : (n - 1 - i) / 8);
      return [x - cx, y - cy, (-(y1 - y0) / d) * out * taper, ((x1 - x0) / d) * out * taper];
    });
    const fade = trailFade(r) * (0.85 + 0.15 * Math.sin(state.time * 4));
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.18 * fade;
    strokePath(
      side.map(([x, y]) => [x, y]),
      TRAIL_BAND * 9,
      '#ffffff',
    );
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.8 * fade;
    RAINBOW.forEach((c, b) => {
      const off = ((RAINBOW.length - 1) / 2 - b) * TRAIL_BAND;
      strokePath(
        side.map(([x, y, nx, ny]) => [x + nx * off, y + ny * off]),
        TRAIL_BAND + 0.6,
        c,
      );
    });
    ctx.globalAlpha = 1;
  }
}

// Lights along a rainbow left in the air, for the dark (see nightLights).
export function trailLights() {
  const out = [];
  for (const r of rainbowTrails) {
    if (r.sky !== aloft()) continue;
    for (let i = 0; i < r.pts.length; i += 10) {
      const [x, y] = r.pts[i];
      out.push({ x, y, r: 18, k: 0.7 * trailFade(r), glow: 7, color: RAINBOW[(i / 10) % RAINBOW.length] });
    }
  }
  return out;
}

// Moonlight lulls an animal to sleep where it stands, for SLEEP_TIME (see updateAnimal).
const SLEEP_TIME = 6;

export function lull(a) {
  if (a.frozenT > 0 || WILD[a.kind].night) return;
  a.sleepT = SLEEP_TIME + rand() * 2;
  a.lift = 0;
}

// ---------- marks left on the ground ----------

const MARK_LIFE = { scorch: 30, melt: 20, flames: 1.6, moon: 40, rainbow: 25 };
export const marks = [];

// Flames on grass burn a tile at a time: partway through, the tile is burnt black and each tile beside it may catch, up
// to GRASS_FIRE_GENS tiles out, setting light to anything that burns close by as it goes. It can't go back over what's
// burnt already, so a burnt strip stops it.
const GRASS_FIRE_GENS = 3;
const GRASS_FIRE_ODDS = 0.22;

export function addMark(kind, x, y, r, gen = 0) {
  if (marks.length > 160) marks.shift();
  const m = {
    kind,
    x,
    y,
    r: r * (0.85 + rand() * 0.3),
    t: 0,
    max: MARK_LIFE[kind],
    seed: rand() * 100,
    gen,
  };
  marks.push(m);
  return m;
}

// Something hot chars the ground where it lands, out to `reach`: grass is burnt black, till it grows back
// (js/world/ground.js), and anything else is left with a scorch mark that fades.
function scorch(x, y, r, reach = r) {
  const charred = chars(tileUnder(x, y));
  affectGround(['flame'], x, y, reach);
  if (!charred) addMark('scorch', x, y, r);
}

// Sets fire to the grass on the tile at (x, y), unless it's alight already. A fire lit on foot is `small`: too small to
// set trees alight.
function lightGrass(x, y, gen = 0, small = false) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor((y - 1) / TILE);
  const tile = ty * MAP_W + tx;
  if (burningAt(tile)) return false;
  const m = addMark('flames', (tx + 0.5) * TILE + (rand() - 0.5) * 4, (ty + 0.7) * TILE, 8, gen);
  Object.assign(m, { tile, small });
  return true;
}

// Whether the ground at (x, y) would catch fire.
function catchesFireAt(x, y) {
  const [tx, ty] = [Math.floor(x / TILE), Math.floor((y - 1) / TILE)];
  return inBounds(tx, ty) && catchesFire(ty * MAP_W + tx);
}

// A dragon's fire lands at (x, y): the grass within `r` px burns, or if there isn't any the flames just lick up.
function setFire(x, y, r) {
  let grass = false;
  tilesNear(x, y, r, (i, tx, ty) => {
    if (!catchesFire(i)) return;
    grass = true;
    lightGrass((tx + 0.5) * TILE, (ty + 0.5) * TILE);
  });
  if (!grass) addMark('flames', x, y, r * 0.85);
}

// Fire set on foot, by a torch or a fire arrow: it burns grass, melts frozen ground and dries out mud.
export function kindle(x, y) {
  if (catchesFireAt(x, y)) lightGrass(x, y, 0, true);
  else affectGround(['thaw', 'flame'], x, y, 1);
}

// Pools of moonlight, rainbow shimmers and burning items light up the dark round them (see nightLights).
export function breathLights() {
  return marks
    .filter((m) => m.kind === 'moon' || m.kind === 'rainbow' || m.drop)
    .map((m) => {
      if (m.drop) return { x: m.x, y: m.y - 4, r: Math.round(44 * fireHeight(m)), k: 0.95, glow: 16 };
      const k = Math.min(1, (m.max - m.t) / 6);
      const color = m.kind === 'rainbow' ? RAINBOW[Math.floor(state.time * 2 + m.seed) % RAINBOW.length] : m.c;
      return { x: m.x, y: m.y - 2, r: Math.round(m.r * 3), k: 0.8 * k, glow: Math.round(m.r * 0.8), color };
    });
}

// Burning grass within `r` of (x, y) goes out (see js/world/reactions.js).
export function putOutGrass(x, y, r) {
  for (let i = marks.length - 1; i >= 0; i--)
    if (marks[i].kind === 'flames' && Math.hypot(marks[i].x - x, marks[i].y - y) < r + marks[i].r) marks.splice(i, 1);
}

function creepFire(m, lit) {
  m.crept = true;
  for (const o of state.hittables) {
    if (!likeOf(o).burns || o.snowy > 0 || Math.hypot(o.x - m.x, o.y - m.y) > m.r + 10) continue;
    ignite(o, rand() * 0.3, !m.small);
  }
  reactItems(['thaw', 'heat', 'flame'], m.x, m.y, m.r + 4);
  if (m.tile === undefined) return;
  // a garden patch burns, but isn't left black
  if (chars(tileUnder(m.x, m.y))) affectGround(['flame'], m.x, m.y, 1);
  if (m.gen >= GRASS_FIRE_GENS) return;
  for (const [dx, dy] of Object.values(DIR_VEC)) {
    const [x, y] = [m.x + dx * TILE, m.y + dy * TILE];
    if (catchesFireAt(x, y) && rand() < GRASS_FIRE_ODDS) lit.push({ x, y, gen: m.gen + 1, small: m.small });
  }
}

function ember(m) {
  particles.push({
    type: rand() < 0.3 ? 'smoke' : 'ember',
    x: m.x + (rand() - 0.5) * 8,
    y: m.y - 6,
    vx: (rand() - 0.5) * 12,
    vy: -18 - rand() * 16,
    life: 0,
    max: 0.6 + rand() * 0.5,
  });
}

function updateMarks(dt) {
  const lit = [];
  for (let i = marks.length - 1; i >= 0; i--) {
    const m = marks[i];
    if ((m.t += dt) >= m.max) {
      marks.splice(i, 1);
      m.burntOut?.();
    } else if (m.kind === 'flames' && !m.crept && m.t > Math.min(1, m.max * 0.4)) creepFire(m, lit);
    if (m.drop && rand() < dt * 5) ember(m);
  }
  for (const { x, y, gen, small } of lit) {
    if (!lightGrass(x, y, gen, small)) continue;
    for (let i = 0; i < 2; i++)
      particles.push({
        type: 'ember',
        layer: 'sky',
        x,
        y: y - 2,
        vx: (rand() - 0.5) * 30,
        vy: -25 - rand() * 25,
        life: 0,
        max: 0.5 + rand() * 0.3,
      });
  }
  meltSnowyTrees(dt);
}

// ---------- frozen ground and snowy trees ----------

export const snowyTrees = new Set();

// Someone on foot is on or right next to the tile.
export function standingOn(tx, ty) {
  const cx = (tx + 0.5) * TILE;
  const cy = (ty + 0.5) * TILE;
  const on = (e) =>
    !e.flying && !e.hidden && e.state !== 'gone' && Math.abs(e.x - cx) < TILE && Math.abs(e.y - cy) < TILE;
  return entities.some((e) => e !== player && on(e)) || animals.some(on) || sheep.some(on) || on(dog);
}

// Sea ice melting away under the player drops them in, for the dragon they last rode to swoop down and
// scoop up; a dragon perched out on it takes to the air, and stays by the player if it brought them out here.
export function sinkThrough() {
  for (const b of dragons) {
    if (b.stage !== GROWN || !b.perched || !isWet(tileUnder(b.obj.x, b.obj.y))) continue;
    takeOff(b);
    if (b === lastRidden && Math.hypot(b.x - player.x, b.y - player.y) < 400) b.stayBy = true;
  }
  if (!grounded() || state.hop || state.sail || state.flight || !isWet(tileUnder(player.x, player.y))) return;
  Object.assign(player, { swimming: true, jumpT: -1, chop: null, nock: null, fishing: null, running: false });
  splash(player.x, player.y);
  seaSplash(player.x, player.y - 2, 1);
  Sfx.splash();
  const b = rescuer();
  if (!b) return muse('Brr! The ice melted right out from under me!');
  b.rescue = true;
  muse(`Whoa! The ice gave way! ${b.name}!`);
}

function meltSnowyTrees(dt) {
  for (const o of snowyTrees) if ((o.snowy -= dt) <= 0 || !likeOf(o).snows) unsnow(o);
}

export function snowOver(o) {
  if (!(o.snowy > 0)) shedSnow(o, 6);
  o.snowy = SNOWY_TIME + rand() * 8;
  snowyTrees.add(o);
}

export function unsnow(o) {
  o.snowy = 0;
  snowyTrees.delete(o);
  if (likeOf(o).snows) shedSnow(o, 10);
}

function shedSnow(o, n) {
  const img = SPR[o.key].img;
  for (let i = 0; i < n; i++) {
    particles.push({
      type: 'flake',
      x: o.x + (rand() - 0.5) * img.width * 0.7,
      y: o.y - img.height * (0.4 + rand() * 0.5),
      vx: (rand() - 0.5) * 8,
      vy: 14 + rand() * 10,
      pal: ['#dceefa'],
      life: 0,
      max: 1 + rand() * 0.6,
    });
  }
}

// The sprite with snow lying on every upward-facing edge, and a few flecks caught in the leaves.
const snowyImgs = new WeakMap();

export function snowyImg(img) {
  let c = snowyImgs.get(img);
  if (c) return c;
  c = makeCanvas(img.width, img.height);
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, img.width, img.height);
  const a = (x, y) => (y < 0 ? 0 : d.data[(y * img.width + x) * 4 + 3]);
  const set = (x, y, [r, gr, b]) => {
    const k = (y * img.width + x) * 4;
    d.data[k] = r;
    d.data[k + 1] = gr;
    d.data[k + 2] = b;
  };
  const top = [];
  for (let y = 0; y < img.height; y++)
    for (let x = 0; x < img.width; x++) if (a(x, y) && !a(x, y - 1)) top.push([x, y]);
  for (const [x, y] of top) {
    set(x, y, [250, 252, 255]);
    if (y + 1 < img.height && a(x, y + 1) && hash(x, y, 913) < 0.6) set(x, y + 1, [214, 230, 242]);
  }
  for (let y = 0; y < img.height * 0.8; y++) {
    for (let x = 0; x < img.width; x++) if (a(x, y) && hash(x, y, 917) < 0.07) set(x, y, [236, 244, 250]);
  }
  g.putImageData(d, 0, 0);
  snowyImgs.set(img, c);
  return c;
}

// A blotch of three overlapping ellipses, flattened to lie on the ground.
function blotch(m, x, y, r, color) {
  ellipse(ctx, x, y, r, r * 0.5, color);
  for (let i = 0; i < 3; i++) {
    const a = m.seed + i * 2.1;
    ellipse(ctx, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.25, r * 0.55, r * 0.3, color);
  }
}

export function drawMarks(cx, cy) {
  for (const m of marks) {
    const x = Math.round(m.x - cx);
    const y = Math.round(m.y - cy);
    if (x < -40 || y < -40 || x > viewer.w + 40 || y > viewer.h + 40) continue;
    const fade = Math.min(1, (m.max - m.t) / Math.min(3, m.max * 0.3));
    const r = m.r * Math.min(1, m.t / 0.15 + 0.3);
    if (m.kind === 'scorch') {
      ctx.globalAlpha = 0.45 * fade;
      blotch(m, x, y, r, '#2a1a10');
      ctx.globalAlpha = 0.4 * fade;
      ellipse(ctx, x, y, r * 0.5, r * 0.25, '#120a06');
      if (m.t < 2.5) {
        ctx.globalAlpha = 1 - m.t / 2.5;
        for (let i = 0; i < 3; i++)
          px(
            ctx,
            x + Math.round(Math.cos(m.seed + i * 2.3) * r * 0.4),
            y + Math.round(Math.sin(m.seed + i * 2.3) * r * 0.2),
            '#ff8a2a',
          );
      }
    } else if (m.kind === 'melt') {
      ctx.globalAlpha = 0.4 * fade;
      blotch(m, x, y, r, '#6f8496');
      ctx.globalAlpha = 0.35 * fade;
      ellipse(ctx, x - 1, y - 1, r * 0.4, r * 0.18, '#d8ecf8');
    } else if (m.kind === 'moon') {
      const shimmer = 0.85 + 0.15 * Math.sin(state.time * 3 + m.seed);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.2 * fade * shimmer;
      blotch(m, x, y, r, m.c || '#cfd8ff');
      ctx.globalAlpha = 0.3 * fade * shimmer;
      ellipse(ctx, x, y, r * 0.45, r * 0.2, '#ffffff');
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = fade;
      for (let i = 0; i < 3; i++) {
        if (Math.sin(state.time * 4 + m.seed + i * 2.1) < 0.6) continue;
        px(
          ctx,
          x + Math.round(Math.cos(m.seed + i * 2.3) * r * 0.6),
          y + Math.round(Math.sin(m.seed + i * 2.3) * r * 0.3),
          '#ffffff',
        );
      }
    } else if (m.kind === 'rainbow') {
      // rings of colour, red outermost, turning slowly through the spectrum
      const shimmer = 0.85 + 0.15 * Math.sin(state.time * 3 + m.seed);
      const turn = Math.floor(state.time * 3 + m.seed);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < RAINBOW.length; i++) {
        const k = 1 - i / RAINBOW.length;
        ctx.globalAlpha = 0.16 * fade * shimmer;
        ellipse(ctx, x, y, r * k, r * k * 0.5, RAINBOW[(i + turn) % RAINBOW.length]);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = fade;
      for (let i = 0; i < 3; i++) {
        if (Math.sin(state.time * 5 + m.seed + i * 2.1) < 0.5) continue;
        px(
          ctx,
          x + Math.round(Math.cos(m.seed + i * 2.3) * r * 0.6),
          y + Math.round(Math.sin(m.seed + i * 2.3) * r * 0.3),
          RAINBOW[(i * 2 + turn) % RAINBOW.length],
        );
      }
    } else {
      // an item's are drawn over it (see drawDrop)
      if (!m.drop) drawFlames(x, y, r, Math.sin(Math.PI * Math.min(1, m.t / m.max)), m.seed, m.tile);
    }
  }
  ctx.globalAlpha = 1;
}

// Cellular pixel flames licking up round (x, y) on the screen, styled for the burning ground (grass, hay, jungle,
// field, wood) and boosted along the advancing edge of a spreading fire.
function drawFlames(x, y, r, k, seed, tileIdx) {
  const styleKey = terrainFireStyle(tileIdx);
  const st = FIRE_STYLES[styleKey] || FIRE_STYLES.grass;
  let boost = 1;
  if (tileIdx !== undefined && tileIdx >= 0) {
    const tx = tileIdx % MAP_W;
    const ty = Math.floor(tileIdx / MAP_W);
    for (const [dx, dy] of Object.values(DIR_VEC)) {
      const ni = (ty + dy) * MAP_W + tx + dx;
      if (inBounds(tx + dx, ty + dy) && catchesFire(ni) && !marks.some((m) => m.kind === 'flames' && m.tile === ni)) {
        boost = 1.18;
        break;
      }
    }
  }
  ctx.globalAlpha = 0.42;
  ellipse(ctx, x, y, r * 0.8, r * 0.35, '#2a1a10');
  ctx.globalAlpha = 1;
  const scale = Math.max(0.65, (r / 8) * 0.88);
  const spread = r * 0.42;
  drawCellularFlame(ctx, x - spread, y, k * boost * 0.9, seed, styleKey, scale);
  drawCellularFlame(ctx, x + spread, y + 1, k * boost * 0.85, seed + 4.3, styleKey, scale * 0.94);
  if (styleKey === 'hay' || styleKey === 'field')
    drawCellularFlame(ctx, x, y - 2, k * boost * 1.08, seed + 8.1, styleKey, scale * 1.05);
  // tiny pulsing coal pixels right on the scorched turf
  if (Math.sin(state.time * 9 + seed) > 0.25) px(ctx, x + Math.round(Math.sin(seed) * 3), y, st.sparkCol);
}

// The cellular pixel flames on an item lying burning, styled for wood, planks, wool, or rope while keeping the sprite
// readable beneath.
export function drawDropFire(d, x, y) {
  const m = d.fire;
  const styleKey = itemFireStyle(d.item);
  const k = fireHeight(m) * (0.88 + 0.12 * Math.sin(state.time * 9 + m.seed));
  drawCellularFlame(ctx, x - 2, y + 1, k * 0.85, m.seed, styleKey, 0.72);
  drawCellularFlame(ctx, x + 2, y, k * 0.9, m.seed + 3.7, styleKey, 0.76);
}

// How high a burning item's flames are: up quickly, and dying down at the end.
const fireHeight = (m) => Math.max(0, Math.min(1, m.t / 0.6, (m.max - m.t) / 2.5));

// A block of ice round a frozen animal, `w` by `h` with its feet at `x`, `y` in screen pixels.
export function drawIceBlock(x, y, w, h, t) {
  ctx.globalAlpha = 0.5 * Math.min(1, t * 2);
  rect(ctx, x - Math.floor(w / 2) - 2, y - h - 1, w + 4, h + 3, '#bfe8ff');
  ctx.globalAlpha = 0.9 * Math.min(1, t * 2);
  rect(ctx, x - Math.floor(w / 2) - 2, y - h - 1, w + 4, 1, '#ffffff');
  rect(ctx, x - Math.floor(w / 2) - 2, y - h - 1, 1, h + 3, '#ffffff');
  rect(ctx, x + Math.ceil(w / 2) + 1, y - h - 1, 1, h + 3, '#7cc4ec');
  rect(ctx, x - Math.floor(w / 2) - 2, y + 1, w + 4, 1, '#7cc4ec');
  ctx.globalAlpha = 1;
}

// ---------- drawing the breath ----------

export function strokePath(pts, width, color) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.stroke();
}

export function strokeRing(x, y, rx, ry, color, width = 1, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, Math.PI * 2);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

export function drawFireballs(cx, cy) {
  for (const b of fireballs) {
    ctx.globalAlpha = 0.25;
    ellipse(ctx, Math.round(b.x - cx), Math.round(b.y - cy) - 1, 4 * (b.size || 1), 1.5, '#000000');
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'lighter';
  for (const b of fireballs) {
    const r = Math.round(22 * (b.size || 1));
    ctx.drawImage(glowSprite(r, (b.pal || state.PLASMA)[0]), Math.round(b.x - r - cx), Math.round(b.y - b.h - r - cy));
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const b of fireballs) drawBall(b, Math.round(b.x - cx), Math.round(b.y - b.h - cy));
  drawSteam(cx, cy);
  drawBeams(cx, cy);
  drawShocks(cx, cy);
  drawBolts(cx, cy);
  drawCharge(cx, cy);
}

function drawBall(b, x, y) {
  const pal = b.pal || state.PLASMA;
  const s = b.size || 1;
  const pulse = Math.sin(state.time * 40) > 0 ? 1 : 0;
  const d = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) || 1;
  const ux = (b.x1 - b.x0) / d;
  const uy = (b.y1 - b.y0) / d;
  if (b.el === 'fire') {
    for (let i = 3; i >= 1; i--)
      ellipse(ctx, x - ux * i * 3 * s, y - uy * i * 3 * s - i, (5 - i) * s, (5 - i) * s, pal[2]);
    const wob = Math.sin(state.time * 30) * 0.6;
    ellipse(ctx, x, y, 5 * s + wob + pulse, 5 * s - wob + pulse, pal[2]);
    ellipse(ctx, x, y, 4 * s + wob, 4 * s - wob, pal[0]);
    ellipse(ctx, x + ux, y + uy, 2.5 * s, 2.5 * s, pal[1]);
    rect(ctx, x, y - 1, 1, 2, '#ffffff');
  } else if (b.el === 'frost') {
    const shard = (k, c) =>
      poly(
        ctx,
        [
          [x + ux * 9 * s * k, y + uy * 9 * s * k],
          [x - uy * 4 * s * k, y + ux * 4 * s * k],
          [x - ux * 6 * s * k, y - uy * 6 * s * k],
          [x + uy * 4 * s * k, y - ux * 4 * s * k],
        ],
        c,
      );
    shard(1.3, pal[2]);
    shard(1, pal[0]);
    shard(0.55, pal[1]);
    px(ctx, x, y, '#ffffff');
  } else if (b.el === 'sonic') {
    for (let k = 0; k < 3; k++) {
      const u = (state.time * 4 + k / 3) % 1;
      ctx.globalAlpha = 1 - u;
      strokeRing(x, y, (2 + 7 * u) * s, (2 + 7 * u) * s, pal[k ? 0 : 1], 1.5);
    }
    ctx.globalAlpha = 1;
    ellipse(ctx, x, y, 2.5 * s, 2.5 * s, pal[1]);
  } else if (b.el === 'water') {
    // a wobbling ball of water, a tail of spray behind it
    for (let i = 3; i >= 1; i--)
      ellipse(ctx, x - ux * i * 3.5 * s, y - uy * i * 3.5 * s, (4.5 - i) * s * 0.8, (4.5 - i) * s * 0.8, pal[2]);
    const wob = Math.sin(state.time * 26) * 0.8;
    ellipse(ctx, x, y, 5 * s + wob, 5 * s - wob, pal[2]);
    ellipse(ctx, x, y, 4 * s + wob, 4 * s - wob, pal[0]);
    ellipse(ctx, x - 1.5 * s, y - 1.5 * s, 1.6 * s, 1.2 * s, pal[1]);
    px(ctx, x - 2 * s, y - 2 * s, '#ffffff');
  } else if (b.el === 'steam') {
    // a churning puff, trailing wisps
    for (let i = 3; i >= 1; i--) {
      ctx.globalAlpha = 0.5 - i * 0.1;
      ellipse(ctx, x - ux * i * 4 * s, y - uy * i * 4 * s - i, (5 - i) * s, (4 - i * 0.8) * s, '#eef3f6');
    }
    ctx.globalAlpha = 1;
    for (let k = 0; k < 3; k++) {
      const a = state.time * 6 + k * 2.1;
      ellipse(ctx, x + Math.cos(a) * 2 * s, y + Math.sin(a) * 1.5 * s, 3.5 * s, 3 * s, k ? '#f4f8fb' : pal[0]);
    }
    px(ctx, x - 1, y - 2, '#ffffff');
  } else if (b.el === 'thunder') {
    // a roar's rings round a crackling core
    for (let k = 0; k < 3; k++) {
      const u = (state.time * 5 + k / 3) % 1;
      ctx.globalAlpha = 1 - u;
      strokeRing(x, y, (2 + 8 * u) * s, (2 + 8 * u) * s, pal[k ? 0 : 1], 1.5);
    }
    ctx.globalAlpha = 1;
    strokeJag(jag(x - 4 * s, y - 3 * s, x + 4 * s, y + 3 * s, 3, 3), 0, 0, 1);
    ellipse(ctx, x, y, 2.5 * s + pulse, 2.5 * s + pulse, pal[1]);
  } else if (b.el === 'moonbeam') {
    // a pale crescent with a halo
    ctx.globalAlpha = 0.5;
    strokeRing(x, y, 6 * s, 6 * s, pal[1], 1);
    ctx.globalAlpha = 1;
    ellipse(ctx, x, y, 4.5 * s, 4.5 * s, pal[1]);
    ellipse(ctx, x + ux * 1.6 * s - uy * 1.6 * s, y + uy * 1.6 * s + ux * 1.6 * s, 3.6 * s, 3.6 * s, pal[2]);
    px(ctx, x - 2, y - 2, '#ffffff');
  } else if (b.el === 'rainbow') {
    // a pearl banded with every colour in turn, a streak of the spectrum trailing behind it
    for (let i = RAINBOW.length - 1; i >= 0; i--)
      ellipse(
        ctx,
        x - ux * (i + 1) * 2 * s,
        y - uy * (i + 1) * 2 * s,
        (3.4 - i * 0.3) * s,
        (3.4 - i * 0.3) * s,
        RAINBOW[i],
      );
    const turn = Math.floor(state.time * 12);
    for (let i = 0; i < 3; i++)
      ellipse(ctx, x, y, (5 - i * 1.4) * s, (5 - i * 1.4) * s, RAINBOW[(turn + i * 2) % RAINBOW.length]);
    ellipse(ctx, x, y, 1.6 * s, 1.6 * s, '#ffffff');
  } else {
    ellipse(ctx, x, y, 5 * s + pulse, 5 * s + pulse, pal[2]);
    ellipse(ctx, x, y, 4 * s, 4 * s, pal[0]);
    ellipse(ctx, x, y, 2.5 * s, 2.5 * s, pal[1]);
    rect(ctx, x - 1, y - 1, 2, 2, '#ffffff');
  }
}

function drawBeams(cx, cy) {
  for (const b of beams) {
    const B = BREATHS[b.el].beam;
    const p = beamPath(b);
    const fade = Math.min(1, (B.time - b.t) / BEAM_FADE);
    const pts = [
      [Math.round(p.x0 - cx), Math.round(p.y0 - p.h0 - cy)],
      [Math.round(p.x1 - cx), Math.round(p.y1 - p.h1 - cy)],
    ];
    const w = Math.sin(state.time * 50) > 0 ? 1 : 0;
    const er = p.ground ? 26 : 14;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.3 * fade;
    strokePath(pts, (13 + 2 * w) * B.width, b.pal[0]);
    ctx.globalAlpha = fade;
    ctx.drawImage(glowSprite(26, b.pal[0]), pts[0][0] - 26, pts[0][1] - 26);
    ctx.drawImage(glowSprite(er, b.pal[0]), pts[1][0] - er, pts[1][1] - er);
    ctx.globalCompositeOperation = 'source-over';
    if (b.el === 'fire' || b.el === 'steam') drawFlameBeam(b, pts, fade);
    else if (b.el === 'sonic') drawSoundBeam(b, pts, fade);
    else if (b.el === 'thunder') drawThunderBeam(b, pts, fade);
    else if (b.el === 'rainbow') drawRainbowBeam(pts, fade, p.ground, B.width);
    else drawRayBeam(b, pts, fade, w, p.ground, B.width);
  }
  ctx.globalAlpha = 1;
}

// Plasma, frost and water: a solid ray with a white-hot core; frost's is thinner, glinting with ice, and water's
// ripples, beaded with spray rushing along it.
function drawRayBeam(b, pts, fade, w, ground, k) {
  if (b.el === 'water') return drawWaterBeam(b, pts, fade, ground, k);
  const [ex, ey] = pts[1];
  strokePath(pts, (6 + w) * fade * k, b.pal[2]);
  strokePath(pts, (4 + w) * fade * k, b.pal[0]);
  strokePath(pts, 2 * fade, b.pal[1]);
  line(ctx, pts[0][0], pts[0][1], ex, ey, '#ffffff');
  if (b.el === 'frost') {
    const n = Math.floor(Math.hypot(ex - pts[0][0], ey - pts[0][1]) / 14);
    for (let i = 1; i <= n; i++) {
      const u = (i + ((state.time * 6) % 1)) / (n + 1);
      const x = Math.round(pts[0][0] + (ex - pts[0][0]) * u);
      const y = Math.round(pts[0][1] + (ey - pts[0][1]) * u) + (i % 2 ? -3 : 3);
      px(ctx, x, y, '#ffffff');
      px(ctx, x - 1, y, b.pal[1]);
      px(ctx, x + 1, y, b.pal[1]);
    }
  }
  if (ground) ellipse(ctx, ex, ey, 5 + w, 3 + w, b.pal[1]);
}

function drawWaterBeam(b, pts, fade, ground, k) {
  const [x0, y0] = pts[0];
  const [x1, y1] = pts[1];
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const n = Math.max(2, Math.floor(len / 4));
  ctx.globalAlpha = fade;
  for (const [c, s] of [
    [b.pal[2], 1],
    [b.pal[0], 0.7],
    [b.pal[1], 0.3],
  ]) {
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const r = (2.5 + 2 * u + Math.sin(state.time * 30 - u * 22) * 1.1) * s * k;
      ellipse(ctx, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, r, r, c);
    }
  }
  const beads = Math.floor(len / 10);
  for (let i = 0; i < beads; i++) {
    const u = (i / beads + state.time * 3) % 1;
    const side = (hash(i, 7, 131) - 0.5) * 8 * k;
    const x = Math.round(x0 + (x1 - x0) * u - ((y1 - y0) / len) * side);
    const y = Math.round(y0 + (y1 - y0) * u + ((x1 - x0) / len) * side);
    px(ctx, x, y, '#ffffff');
  }
  ctx.globalAlpha = 1;
  if (ground) {
    ellipse(ctx, x1, y1, 7, 4, b.pal[0]);
    ellipse(ctx, x1, y1, 4, 2, '#ffffff');
  }
}

// Rainbow: seven bands side by side, red on the outside, widening a little as they go, with a white core.
function drawRainbowBeam(pts, fade, ground, k) {
  const [[x0, y0], [x1, y1]] = pts;
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / len;
  const ny = (x1 - x0) / len;
  const band = 1.4 * k;
  ctx.globalAlpha = fade;
  RAINBOW.forEach((c, i) => {
    const off = (i - (RAINBOW.length - 1) / 2) * band;
    const wob = Math.sin(state.time * 20 + i) * 0.4;
    strokePath(
      [
        [x0 + nx * off * 0.5, y0 + ny * off * 0.5],
        [x1 + nx * (off * 1.6 + wob), y1 + ny * (off * 1.6 + wob)],
      ],
      band + 0.6,
      c,
    );
  });
  strokePath(pts, 1, '#ffffff');
  ctx.globalAlpha = 1;
  if (ground) {
    for (let i = 0; i < RAINBOW.length; i += 2) ellipse(ctx, x1, y1, 8 - i, 4 - i * 0.5, RAINBOW[i]);
    ellipse(ctx, x1, y1, 2, 1, '#ffffff');
  }
}

// Fire: a roaring stream of flame that billows wider and wobbles the further it goes.
function drawFlameBeam(b, pts, fade) {
  const [x0, y0] = pts[0];
  const [x1, y1] = pts[1];
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / len;
  const ny = (x1 - x0) / len;
  const n = Math.max(2, Math.floor(len / 6));
  ctx.globalAlpha = fade;
  for (const [c, s] of [
    [b.pal[2], 1],
    [b.pal[0], 0.7],
    [b.pal[1], 0.38],
  ]) {
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const wob = Math.sin(state.time * 25 + u * 14) * 2.5 * u;
      const r = (2 + 14 * u) * s * (0.85 + 0.15 * Math.sin(state.time * 40 + i));
      ellipse(ctx, x0 + (x1 - x0) * u + nx * wob, y0 + (y1 - y0) * u + ny * wob - u * 3, r, r * 0.85, c);
    }
  }
}

// Sound: a shimmering band with rings of noise rippling out along it.
function drawSoundBeam(b, pts, fade) {
  const [x0, y0] = pts[0];
  const [x1, y1] = pts[1];
  const rot = Math.atan2(y1 - y0, x1 - x0);
  ctx.globalAlpha = 0.5 * fade;
  strokePath(pts, 2, b.pal[1]);
  const n = 7;
  for (let k = 0; k < n; k++) {
    const u = (state.time * 2.5 + k / n) % 1;
    const x = x0 + (x1 - x0) * u;
    const y = y0 + (y1 - y0) * u;
    ctx.globalAlpha = fade * (1 - u * 0.6);
    strokeRing(x, y, 2 + 2 * u, 5 + 10 * u, b.pal[1], 2, rot);
    strokeRing(x, y, 1 + 2 * u, 3 + 8 * u, b.pal[0], 1, rot);
  }
}

// Thunder: the roar's rippling band, with lightning crackling down the middle of it.
function drawThunderBeam(b, pts, fade) {
  drawSoundBeam(b, pts, fade);
  const [[x0, y0], [x1, y1]] = pts;
  strokeJag(jag(x0, y0, x1, y1, Math.max(4, Math.round(Math.hypot(x1 - x0, y1 - y0) / 14)), 5), 0, 0, fade);
}

// A jagged bolt from the mouth to the strike, re-forked every few frames; it flashes, dims, then flashes back
// down the same channel before it fades.
function drawBolts(cx, cy) {
  for (const b of bolts) {
    const [x0, y0, h0] = boltStart(b);
    const sx = x0;
    const sy = y0 - h0;
    const len = Math.hypot(b.x - sx, b.y - sy);
    if (!b.pts || rand() < 0.3) {
      b.pts = jag(sx, sy, b.x, b.y, Math.max(4, Math.round(len / 14)), 6 * b.width);
      b.forkPts = b.forks.map(([fx, fy]) => {
        const from = b.ring ? [b.x, b.y] : b.pts[Math.max(1, b.pts.length - 2 - Math.floor(rand() * 3))];
        return jag(from[0], from[1], fx, fy, 5, 6);
      });
      if (b.ring) b.ringPts = ringJag(b.x, b.y, b.ring);
    }
    const u = b.t / (b.life || BOLT_TIME);
    const on = u < 0.3 || (u > 0.45 && u < 0.6);
    const bright = on ? 1 : 0.35 * (1 - u);
    const r = Math.round(16 * b.width);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = bright;
    ctx.drawImage(glowSprite(r, b.pal[0]), Math.round(b.x - cx) - r, Math.round(b.y - cy) - r);
    ctx.drawImage(glowSprite(10, b.pal[0]), Math.round(sx - cx) - 10, Math.round(sy - cy) - 10);
    if (b.width > 1) {
      ctx.globalAlpha = 0.35 * bright;
      strokePath(
        b.pts.map(([x, y]) => [Math.round(x - cx), Math.round(y - cy)]),
        7,
        b.pal[0],
      );
    }
    if (b.ring) {
      ctx.globalAlpha = 0.25 * bright;
      ellipse(ctx, Math.round(b.x - cx), Math.round(b.y - cy), b.ring, b.ring, b.pal[2]);
    }
    ctx.globalCompositeOperation = 'source-over';
    if (b.ring) strokeJag(b.ringPts, cx, cy, bright * 0.9);
    strokeJag(b.pts, cx, cy, bright);
    if (b.width > 1)
      strokeJag(
        b.pts.map(([x, y]) => [x + 1, y]),
        cx,
        cy,
        bright * 0.7,
      );
    for (const f of b.forkPts) strokeJag(f, cx, cy, bright * 0.75);
  }
  ctx.globalAlpha = 1;
}

// A closed, jagged ring of lightning of radius `r` round (x, y).
function ringJag(x, y, r) {
  const n = Math.max(12, Math.round(r / 4));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = i === n ? 1 : 1 + (rand() - 0.5) * 0.12;
    pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]);
  }
  pts[n] = pts[0];
  return pts;
}

// A ball of breath swelling at the mouth, and a meter over the rider that flashes once the beam is ready.
function drawCharge(cx, cy) {
  const f = state.flight;
  if (!f || f.charge == null) return;
  const c = f.charge;
  const full = c >= 1;
  const pulse = full && Math.sin(state.time * 30) > 0 ? 1 : 0;
  const [x, y, h] = mouthAt(f, f.face || f.dir);
  const sx = Math.round(x - cx);
  const sy = Math.round(y - h - cy);
  const r = Math.round(8 + 14 * c) + pulse * 3;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.5 + 0.5 * c;
  ctx.drawImage(glowSprite(r, state.PLASMA[0]), sx - r, sy - r);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  const o = 1.5 + 3 * c + pulse;
  ellipse(ctx, sx, sy, o + 1, o + 1, state.PLASMA[2]);
  ellipse(ctx, sx, sy, o, o, state.PLASMA[0]);
  ellipse(ctx, sx, sy, o * 0.5, o * 0.5, state.PLASMA[1]);
  const [hx, hy] = headPos();
  const mx = Math.round(hx) - cx - 8;
  const my = Math.round(hy) - cy - 12;
  ctx.fillStyle = '#3a2414';
  ctx.fillRect(mx - 1, my - 1, 18, 4);
  ctx.fillStyle = full ? (Math.sin(state.time * 20) > 0 ? '#ffffff' : state.PLASMA[1]) : state.PLASMA[0];
  ctx.fillRect(mx, my, Math.round(16 * c), 2);
}
