// Beneath the waves. The seabed under the whole ocean has the shape of the sea above it, and how deep the water is
// over a spot (in tiles out from land, as depthAt) sets what's down there: sunlit sand in the shallows, coral, kelp and
// giant clams on the reef, rocks and an old wreck in the deep, and past that the black abyss. The ways down are a dive
// from a swim or off the stopped ship, the ship's diving bell, and the fin of a friendly orca. How long a dive lasts
// and how deep it goes is down to the gear bought from Ottar.

import {
  BREACH_TIME,
  CHAR_LIFT,
  DIR_VEC,
  EYE,
  FISH_IDS,
  ITEMS,
  MAP_H,
  MAP_W,
  ORCA_DEEP_LEN,
  ORCA_FRAMES,
  ORCA_LEFT,
  ORCA_RIGHT,
  ORCA_SEA_K,
  ORCA_SEA_LEN,
  PACK,
  PACK_D,
  PAL,
  POIS,
  SEA_ART,
  SHARK_RUSH,
  SPY_TIME,
  Sfx,
  T,
  TILE,
  boardPirate,
  boosting,
  buffer,
  burst,
  busy,
  callDown,
  cam,
  canStand,
  carrying,
  charSprite,
  climbOutOfWater,
  clockEl,
  coinWords,
  ctx,
  deckPos,
  disembark,
  dragonOverhead,
  drawBreach,
  drawHeldEgg,
  drawJellies,
  drawOrcaBack,
  earshot,
  ellipse,
  faceToward,
  gameDays,
  give,
  grabFloater,
  has,
  hash,
  inBounds,
  inland,
  isReef,
  learnPlace,
  line,
  makeCanvas,
  map,
  mirror,
  mulberry32,
  muse,
  nightness,
  onLand,
  onScreen,
  orcaAhead,
  orcaAngle,
  orcaDir,
  orcaFacing,
  orcaFin,
  orcaGirth,
  orcaGrip,
  orcaLook,
  orcaMirror,
  orcaTurn,
  orcaUp,
  orcaUpright,
  orcaView,
  particles,
  pay,
  pirateToBoard,
  pirateWrecks,
  player,
  poly,
  popIcon,
  px,
  ramShark,
  rand,
  readInput,
  rect,
  renderStamina,
  seaDist,
  seaLife,
  seaSplash,
  shade,
  shipBox,
  shipObj,
  shipStill,
  shoreSpot,
  splash,
  sprite,
  startHop,
  started,
  state,
  stats,
  swimClimb,
  swimFloater,
  swimGrabLabel,
  toast,
  updateStamina,
  upgrades,
  useUp,
  viewer,
  weatherNow,
} from '../game.js';

// How far out from land each zone reaches, in tiles, and what it takes to dive there.
const DEEP_ZONES = [
  { id: 'shallows', to: 3 },
  { id: 'reef', to: 9, needs: 'a diving mask' },
  { id: 'deep', to: 24, needs: 'a diving helmet' },
  { id: 'abyss', to: 255, needs: 'the diving bell' },
];
// The places worth finding down there, in tiles as on the map.
export const DEEP_SITES = {
  kelp: { x: 256, y: 236, r: 6, found: 'A whole forest of kelp, swaying like trees in a wind!' },
  wreck: { x: 253, y: 249, r: 4, found: 'A longship, lying on the bottom! She must have gone down years ago.' },
  trench: {
    x: 174,
    y: 316,
    r: 9,
    found: 'The seabed just drops away into black... the abyss trench. Something glows down there.',
  },
};
POIS.push(
  {
    id: 'kelp',
    name: 'Kelp Forest',
    icon: 'kelp',
    x: DEEP_SITES.kelp.x,
    y: DEEP_SITES.kelp.y,
    r: 6,
    words: /\bkelp forest\b/i,
  },
  {
    id: 'wreck',
    name: 'Sunken Longship',
    icon: 'wreck',
    x: DEEP_SITES.wreck.x,
    y: DEEP_SITES.wreck.y,
    words: /\b(sunken longship|wreck|longship went down)\b/i,
  },
  {
    id: 'trench',
    name: 'Abyss Trench',
    icon: 'trench',
    x: DEEP_SITES.trench.x,
    y: DEEP_SITES.trench.y,
    r: 9,
    words: /\babyss trench\b/i,
  },
);
// Clams, shells and chests near home, so the first dives off the harbour find something.
export const HARBOUR_BOX = [226, 226, 290, 262];
// The orca never comes in shallower than this, so it waits just beyond the shallows for a swimmer.
const PAL_DEPTH = 3;
// How far from the bell a diver can swim, however deep the water.
const BELL_REACH = 15 * TILE;
const DIVE_FADE = 0.4;
// On the orca's fin, and SHIFT has it put on a burst of speed.
const RIDE_SPEED = 150;
const RIDE_DASH = 2.3;
// Standing on its back at the surface: how fast it goes, the burst SHIFT gives, how long it's drawn, and how far
// above its spine the water comes, in lengths.
const SURF_SPEED = 105;
const SURF_DASH = 1.6;
const SURF_LEN = ORCA_SEA_LEN;
const SURF_WATERLINE = 0.025;

export const deep = {
  on: false,
  air: 10,
  ship: false,
  bell: null,
  ride: false,
  dark: 0,
  vx: 0,
  vy: 0,
  bubbles: [],
  bubbleT: 0,
  warnT: 0,
  warned: '',
  lowWarned: false,
  found: {},
};
// The befriended orca: hidden until wanted, then swimming in from out of view. `turn` is its heading, swinging round
// after the way it's going, and `dir` which of the ORCA_DIRS ways it's drawn; `m.look` is the one it was in its pod,
// and `surf` whether the player's standing on its back.
const PAL_LOOK = [1, 'cow'];
export const pal = {
  friend: false,
  fed: 0,
  shown: false,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  face: 1,
  side: 1,
  turn: 0,
  dir: ORCA_RIGHT,
  surf: false,
  m: { ox: 0, oy: 0, phase: 0, up: false, look: orcaLook(...PAL_LOOK) },
  breach: null,
  breachT: 8,
  leaveT: 0,
};

// The open sea's depth at a spot, in tiles from land; 0 on land, on a reef or in a lake.
export function seaDepth(x, y) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (!inBounds(tx, ty) || ty >= MAP_H) return 0;
  const i = ty * MAP_W + tx;
  return map[i] === T.WATER && !inland[i] && !isReef(tx, ty) ? seaDist[i] : 0;
}
const zoneAt = (d) => DEEP_ZONES.findIndex((z) => d <= z.to);
const gearZone = () => (has('divingHelmet') ? 2 : has('divingMask') ? 1 : 0);
const airMax = () => (has('divingHelmet') ? 60 : has('divingMask') ? 20 : 10);
// On the orca's back a diver goes wherever it does.
const diveLimit = () => (deep.ride ? 255 : DEEP_ZONES[gearZone()].to);
const nearBell = (x, y, r = BELL_REACH) => !!deep.bell && Math.hypot(x - deep.bell.x, y - deep.bell.y) < r;
const inBell = () => nearBell(player.x, player.y, 14);

function deepFree(x, y) {
  for (const [px0, py0] of [
    [x - 5, y - 4],
    [x + 5, y - 4],
    [x - 5, y],
    [x + 5, y],
  ])
    if (!seaDepth(px0, py0)) return false;
  const d = seaDepth(x, y);
  if (deep.ride && d < PAL_DEPTH) return false;
  return d <= diveLimit() || nearBell(x, y);
}

function freeNear(x, y, ok) {
  for (let r = 0; r <= 64; r += 4) {
    for (let a = 0; a < (r ? 16 : 1); a++) {
      const nx = x + Math.cos((a / 16) * Math.PI * 2) * r;
      const ny = y + Math.sin((a / 16) * Math.PI * 2) * r;
      if (ok(nx, ny)) return { x: nx, y: ny };
    }
  }
  return null;
}

function shipMid() {
  const [x0, y0, x1, y1] = shipBox(shipObj.facing, shipObj.x, shipObj.y);
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}
const shipStopped = () => !!state.sail && shipStill();

// ---------- going down and coming up ----------

// `how`: ship (diving off it, so coming back up aboard), bell (in the diving bell) and ride (on the orca's back).
function startDive(how = {}) {
  if (state.fade || deep.on) return;
  state.fade = {
    t: 0,
    len: DIVE_FADE,
    act: () => {
      const from = how.ship ? shipMid() : { x: player.x, y: player.y };
      if (how.ship) {
        shipObj.rider = null;
        state.sail = null;
        player.flying = false;
      }
      Object.assign(deep, {
        on: true,
        ship: !!how.ship,
        bell: how.bell ? { ...from } : null,
        ride: !!how.ride,
        air: airMax(),
        vx: 0,
        vy: 0,
        bubbles: [],
        bubbleT: 0.3,
        warnT: 0,
        lowWarned: false,
      });
      const at = how.ride ? { x: pal.x, y: pal.y } : from;
      Object.assign(player, at, freeNear(at.x, at.y, deepFree) || {}, {
        swimming: true,
        sprinting: false,
        dir: 'down',
        frame: 0,
      });
      deep.dark = darkFor(seaDepth(player.x, player.y));
      if (how.ride) Object.assign(pal, { shown: true, x: player.x, y: player.y + 2 });
      stats.dives++;
      if (how.ride) stats.orcaRides++;
      if (how.bell) stats.bellDives++;
      if (stats.dives === 1) muse('I can see the bottom! Not long before I need air, though.');
      else if (how.bell && stats.bellDives === 1)
        muse('Fresh air in the bell! I can swim out and come back to breathe.');
    },
  };
  Sfx.splash(1);
}

// `why`: 'gasp' out of air, 'orca' carried up by it.
export function swimUp(why = '') {
  if (!deep.on || state.fade) return;
  state.fade = {
    t: 0,
    len: DIVE_FADE,
    act: () => {
      const m = shipMid();
      const aboard = deep.ship && (deep.bell || deep.ride || Math.hypot(player.x - m.x, player.y - m.y) < 140);
      const rode = deep.ride;
      Object.assign(deep, { on: false, ride: false, bell: null, ship: false });
      deep.bubbles.length = 0;
      if (aboard) {
        const deck = deckPos();
        state.sail = { vx: 0, vy: 0, wakeT: 0, shoreT: 0, shore: null };
        shipObj.rider = player.look;
        Object.assign(player, { x: deck.x, y: shipObj.y, flying: true, swimming: false });
      } else {
        player.swimming = true;
        const spot = freeNear(player.x, player.y, (x, y) => canStand(player, x, y));
        if (spot) Object.assign(player, spot);
        if (rode) Object.assign(pal, { x: player.x + 26, y: player.y + 8, vx: 0, vy: 0 });
      }
      splash(player.x, player.y);
      seaSplash(player.x, player.y - 2, 1);
      if (why === 'gasp') {
        player.stamina = 0;
        player.winded = true;
        renderStamina();
        muse('*Gasp!* Air! I stayed down far too long.');
      } else if (why === 'orca') {
        muse(aboard ? 'The orca brought me back up to the ship.' : 'The orca carried me up for air.');
      }
    },
  };
  Sfx.splash(0.7);
}

function darkFor(d) {
  if (d <= 3) return 0.03;
  if (d <= 9) return 0.08 + (d - 4) * 0.03;
  if (d <= 24) return 0.3 + (d - 10) * 0.023;
  return Math.min(0.94, 0.72 + (d - 25) * 0.004);
}
// How dark it is down here, with the night on top of the depth.
export const deepShade = () => Math.min(0.97, deep.dark + nightness() * 0.65 * (1 - deep.dark));

// ---------- underwater ----------

export function updateDeep(dt) {
  const max = airMax();
  if (inBell()) deep.air = Math.min(max, deep.air + dt * 6);
  else deep.air -= dt * (deep.ride ? 0.6 : player.sprinting ? 1.5 : 1);
  if (deep.air <= 0) return swimUp('gasp');
  if (deep.ride && deep.air < 2.5) return swimUp('orca');
  if (!deep.lowWarned && deep.air < max * 0.3 && !inBell()) {
    deep.lowWarned = true;
    muse(
      deep.bell
        ? 'Running low on air! Back to the bell...'
        : deep.ride
          ? 'Nearly out of air! The orca will take me up.'
          : 'Running out of air! Time to swim up (U).',
    );
  }
  if (deep.air > max * 0.5) deep.lowWarned = false;

  const [ix, iy] = readInput();
  const moving = !!(ix || iy);
  const dashing = deep.ride && moving && boosting();
  if (dashing && !player.sprinting) Sfx.orca(0.5);
  player.sprinting = moving && boosting();
  updateStamina(dt, false, moving);
  const top = deep.ride
    ? RIDE_SPEED * (dashing ? RIDE_DASH : 1)
    : 40 * (has('swimFins') ? 1.5 : 1) * (player.sprinting ? 1.45 : 1);
  const len = Math.hypot(ix, iy) || 1;
  const k = 1 - Math.exp(-dt * (deep.ride && moving ? 4 : moving ? 3 : 2));
  deep.vx += ((ix / len) * top - deep.vx) * k;
  deep.vy += ((iy / len) * top - deep.vy) * k;
  const nx = player.x + deep.vx * dt;
  if (deepFree(nx, player.y)) player.x = nx;
  else {
    warnTooDeep(nx, player.y);
    deep.vx = 0;
  }
  const ny = player.y + deep.vy * dt;
  if (deepFree(player.x, ny)) player.y = ny;
  else {
    warnTooDeep(player.x, ny);
    deep.vy = 0;
  }
  if (moving) {
    faceToward(player, ix, iy);
    player.anim += dt * (deep.ride ? 2 : 4) * (player.sprinting ? 1.5 : 1);
    player.frame = Math.floor(player.anim) % 4;
  } else player.frame = 0;
  if (deep.ride) {
    Object.assign(pal, { x: player.x, y: player.y + 2, vx: deep.vx, vy: deep.vy });
    if (Math.abs(deep.vx) > 5) pal.face = deep.vx > 0 ? 1 : -1;
    palTurn(deep.vx, deep.vy, dt);
  }

  // a stream of bubbles off the orca's tail at full speed
  const v = Math.hypot(deep.vx, deep.vy);
  if (deep.ride && v > RIDE_SPEED * 1.3 && (deep.trailT = (deep.trailT || 0) - dt) <= 0) {
    deep.trailT = 0.035;
    const ux = deep.vx / v;
    const uy = deep.vy / v;
    const back = Math.abs(ux) > Math.abs(uy) ? 40 : 30;
    deep.bubbles.push({
      x: player.x - ux * back + (rand() - 0.5) * 6,
      y: player.y - 12 - uy * back + (rand() - 0.5) * 6,
      t: 0,
      r: rand() < 0.3 ? 2 : 1,
      ph: rand() * 6,
    });
  }
  if ((deep.bubbleT -= dt) <= 0) {
    deep.bubbleT = 0.7 + rand() * 1.1;
    const n = 1 + Math.floor(rand() * 3);
    const [hx, hy] = diverHead();
    for (let i = 0; i < n; i++) {
      deep.bubbles.push({
        x: hx + (rand() - 0.5) * 4,
        y: hy - 3 + i * 3,
        t: -i * 0.12,
        r: rand() < 0.4 ? 2 : 1,
        ph: rand() * 6,
      });
    }
    if (rand() < 0.3) Sfx.plip(0.12);
  }
  for (const b of deep.bubbles) {
    b.t += dt;
    if (b.t < 0) continue;
    b.y -= (16 + b.r * 6) * dt;
    b.x += Math.sin(state.time * 4 + b.ph) * dt * 6;
  }
  deep.bubbles = deep.bubbles.filter((b) => b.t < 2.2);
  deep.dark += (darkFor(seaDepth(player.x, player.y)) - deep.dark) * (1 - Math.exp(-dt * 1.5));
  deep.warnT -= dt;
  findSites();
}

// Pushing on past where the gear allows: why not, said once a dive and shown a moment in the prompt.
function warnTooDeep(x, y) {
  const d = seaDepth(x, y);
  if (!d) return;
  const text =
    deep.ride && d < PAL_DEPTH
      ? "The orca won't swim into the shallows"
      : d > diveLimit()
        ? `Too deep to go on without ${DEEP_ZONES[zoneAt(d)].needs}`
        : '';
  if (!text) return;
  if (deep.warned !== text) muse(`${text}.`);
  deep.warned = text;
  deep.warnT = 2;
}

function findSites() {
  for (const [id, s] of Object.entries(DEEP_SITES)) {
    if (deep.found[id] || Math.hypot(player.x / TILE - s.x, player.y / TILE - s.y) > s.r) continue;
    deep.found[id] = true;
    const poi = POIS.find((p) => p.id === id);
    if (poi) learnPlace(poi);
    muse(s.found);
  }
}

// ---------- things on the seabed ----------

const DEEP_LOOT = ['gold', 'ruby', 'emerald', 'pearl', 'goblet'];
const ABYSS_LOOT = ['goblet', 'crown', 'ruby', 'emerald', 'gold'];
const PEARL_REGROW = 2;
let bedThings = null;

// Shells in the shallows, giant clams on the reef and sunken chests in the deep, the same every game. A taken shell
// washes back up the next day; a clam grows a new pearl in PEARL_REGROW days.
export function seabed() {
  if (bedThings) return bedThings;
  const rng = mulberry32(41);
  const spots = (n, lo, hi, box = [0, 0, MAP_W, MAP_H]) => {
    const out = [];
    const [x0, y0, x1, y1] = box;
    for (let tries = 0; out.length < n && tries < n * 2000; tries++) {
      const tx = x0 + Math.floor(rng() * (x1 - x0));
      const ty = y0 + Math.floor(rng() * (y1 - y0));
      const d = seaDepth((tx + 0.5) * TILE, (ty + 0.5) * TILE);
      if (d >= lo && d <= hi) out.push({ x: (tx + 0.25 + rng() * 0.5) * TILE, y: (ty + 0.45 + rng() * 0.4) * TILE });
    }
    return out;
  };
  const loot = (abyss) => ({
    coins: abyss ? 150 + Math.floor(rng() * 150) : 40 + Math.floor(rng() * 80),
    items: [(abyss ? ABYSS_LOOT : DEEP_LOOT)[Math.floor(rng() * 5)]],
  });
  const shells = [...spots(150, 1, 3), ...spots(20, 1, 3, HARBOUR_BOX)].map((p) => ({ ...p, day: -1 }));
  const clams = [...spots(90, 4, 9), ...spots(10, 4, 9, HARBOUR_BOX)].map((p) => ({ ...p, day: -99 }));
  const chests = [...spots(9, 11, 24), ...spots(2, 11, 24, HARBOUR_BOX)].map((p) => ({ ...p, loot: loot(false) }));
  chests.push(...spots(5, 26, 70).map((p) => ({ ...p, loot: loot(true) })));
  const w = wreckAt();
  chests.push({ x: w.x + 6, y: w.y + 5, wreck: true, loot: { coins: 300, items: ['crown', 'goblet'] } });
  const trench = { x: (DEEP_SITES.trench.x + 0.5) * TILE, y: (DEEP_SITES.trench.y + 0.5) * TILE, taken: false };
  bedThings = { shells, clams, chests, trench };
  return bedThings;
}
const wreckAt = () => ({ x: (DEEP_SITES.wreck.x + 0.5) * TILE, y: (DEEP_SITES.wreck.y + 0.5) * TILE });
const clamReady = (c) => gameDays() - c.day >= PEARL_REGROW;

const DEEP_ACTS = {
  chest: 'Open the sunken chest',
  trench: 'Reach into the giant clam',
  clam: 'Prise open the giant clam',
  shell: 'Pick up the seashell',
};

function deepNear() {
  const b = seabed();
  const reach = (o, r) =>
    Math.abs(o.x - player.x) < r && Math.abs(o.y - player.y) < r && Math.hypot(o.x - player.x, o.y - player.y) < r;
  const chest = [...b.chests, ...pirateWrecks.map((w) => w.chest)].find((c) => !c.opened && reach(c, 18));
  if (chest) return { kind: 'chest', o: chest };
  if (!b.trench.taken && reach(b.trench, 22)) return { kind: 'trench', o: b.trench };
  const clam = b.clams.find((c) => clamReady(c) && reach(c, 16));
  if (clam) return { kind: 'clam', o: clam };
  const shell = b.shells.find((s) => s.day !== state.dayCount && reach(s, 12));
  return shell ? { kind: 'shell', o: shell } : null;
}

function openClam(c) {
  c.day = gameDays();
  give('pearl');
  stats.pearls++;
  popIcon('pearl', c.x, c.y - 14);
  Sfx.crack(0.5);
  Sfx.pickup();
  if (stats.pearls === 1) muse('A pearl! Ottar will pay well for this.');
}

function takeShell(s) {
  s.day = state.dayCount;
  give('seashell');
  stats.shells++;
  popIcon('seashell', s.x, s.y - 10);
  Sfx.pickup();
}

function openSunkChest(c) {
  c.opened = true;
  pay(c.loot.coins);
  for (const id of c.loot.items) give(id);
  if (c.pirate) stats.pirateWrecks++;
  else stats.sunkChests++;
  stats.treasure++;
  popIcon('goldCoin', c.x, c.y - 18);
  c.loot.items.forEach((id, i) => popIcon(id, c.x + (i + 1) * 9, c.y - 18, 0.15 * (i + 1)));
  Sfx.coin();
  Sfx.reward();
  const things = c.loot.items.map((id) => ITEMS[id].name.toLowerCase()).join(' and a ');
  toast(
    c.pirate ? 'THE PIRATE WRECK' : c.wreck ? 'THE SUNKEN LONGSHIP' : 'SUNKEN CHEST',
    `${coinWords(c.loot.coins)} and a ${things}`,
  );
  muse(
    c.pirate
      ? "The pirates' hoard! They won't be coming back down for it."
      : c.wreck
        ? "The longship's treasure! A golden crown, still shining after all these years."
        : 'Treasure, from the bottom of the sea!',
  );
}

function takeDeepPearl(t) {
  t.taken = true;
  give('deepPearl');
  stats.trench++;
  popIcon('deepPearl', t.x, t.y - 18);
  Sfx.reward();
  toast('THE PEARL OF THE DEEP', 'A pearl as big as a fist, glowing blue');
  muse("It's a pearl as big as my fist, and it glows! Nobody will believe this.");
}

// ---------- SPACE and U underwater ----------

export function deepAct() {
  if (state.fade) return;
  const n = deepNear();
  if (n) ({ chest: openSunkChest, trench: takeDeepPearl, clam: openClam, shell: takeShell })[n.kind](n.o);
  else if (deep.ride) letGoOfFin();
  else if (palNear()) {
    deep.ride = true;
    Sfx.orca(0.7);
  }
}

// (Not called letGo: that's pirates.js's, for what the dragon has in its claws.)
function letGoOfFin() {
  if (seaDepth(player.x, player.y) > DEEP_ZONES[gearZone()].to && !nearBell(player.x, player.y)) {
    muse("Too deep to let go here! I'd never make it on my own.");
    return;
  }
  deep.ride = false;
}

export function deepPrompt() {
  if (state.fade) return '';
  const n = deepNear();
  const space = n
    ? `SPACE  ${DEEP_ACTS[n.kind]}`
    : deep.ride
      ? 'SPACE  Let go of the fin'
      : palNear()
        ? "SPACE  Grab the orca's fin"
        : '';
  const up = deep.ride ? 'U  Surface with the orca' : inBell() ? 'U  Back up in the bell' : 'U  Swim up for air';
  const note = deep.warnT > 0 ? deep.warned : inBell() ? 'Fresh air in the bell' : '';
  return [note, space, up].filter(Boolean).join('   ·   ');
}

// ---------- from the surface ----------

const fishInBag = () => FISH_IDS.find((id) => has(id));

// A spy-hopping orca close enough to toss a fish to, not yet fed this time up.
function spyNear() {
  if (pal.friend || deep.on) return null;
  const at = state.sail ? shipMid() : player;
  const reach = state.sail ? 90 : 60;
  return (
    seaLife.orcas.find(
      (p) => p.spy && !p.spy.fed && Math.hypot(p.x + p.spy.m.ox - at.x, p.y + p.spy.m.oy - at.y) < reach,
    ) || null
  );
}
const orcaFeedable = () => (!!state.sail || player.swimming) && !deep.on && !!fishInBag() && !!spyNear();

// Orcas come up for a look far more often at someone out on the water with a fish to spare.
export function orcaCurious(p) {
  if (pal.friend || deep.on || !(state.sail || player.swimming) || !fishInBag()) return false;
  const at = state.sail ? shipMid() : player;
  return Math.hypot(p.x - at.x, p.y - at.y) < 240;
}

function feedOrca() {
  const p = spyNear();
  const id = fishInBag();
  if (!p || !id) return;
  const m = p.spy.m;
  const x = p.x + m.ox;
  const y = p.y + m.oy;
  useUp(id);
  p.spy.fed = true;
  p.spy.t = Math.max(p.spy.t, SPY_TIME * 0.8);
  popIcon(id, x, y - 24 * ORCA_SEA_K);
  seaSplash(x, y, 0.8);
  Sfx.gulp(1);
  Sfx.orca(1);
  stats.orcaFed++;
  pal.fed++;
  if (pal.fed >= 3) befriendOrca(p, m);
  else
    muse(
      pal.fed === 1
        ? "It snapped the fish right out of the air! It's watching me..."
        : 'It came back for more! I think it likes me.',
    );
}

function befriendOrca(p, m) {
  pal.friend = true;
  const dir = p.face > 0 ? ORCA_RIGHT : ORCA_LEFT;
  Object.assign(pal, {
    x: p.x + m.ox,
    y: p.y + m.oy,
    vx: 0,
    vy: 0,
    shown: true,
    face: p.face,
    dir,
    turn: orcaAngle(dir),
    side: 1,
    breach: null,
    breachT: 5,
    leaveT: 0,
  });
  pal.m.look = m.look;
  p.members.splice(p.members.indexOf(m), 1);
  p.spy = null;
  toast('A NEW FRIEND', 'An orca swims with you now');
  Sfx.reward();
  muse("The orca's staying by me! It'll swim along with me now. U near it and we can dive together.");
}

// Close enough to the orca to grab its fin: from the ship, swimming or underwater.
function palNear() {
  if (!pal.shown || deep.ride || pal.breach || state.fade) return false;
  const at = state.sail ? shipMid() : player;
  return Math.hypot(pal.x - at.x, pal.y - at.y) < (deep.on ? 56 : (state.sail ? 80 : 40) * ORCA_SEA_K);
}

function shipDiveOk() {
  if (!shipStopped() || player.fishing) return false;
  const m = shipMid();
  const d = seaDepth(m.x, m.y);
  return d > 0 && d <= DEEP_ZONES[gearZone()].to;
}
export const canLowerBell = () =>
  upgrades.bell && shipStopped() && !player.fishing && !state.fade && seaDepth(shipMid().x, shipMid().y) >= 4;

export function lowerBell() {
  Sfx.clang(0.5);
  startDive({ ship: true, bell: true });
}

// SPACE on the ship: the orca first, then going ashore, then over the side into the sea.
export function shipAct() {
  if (pirateToBoard()) boardPirate(pirateToBoard());
  else if (orcaFeedable()) feedOrca();
  else if (player.fishing) return;
  else if (shoreSpot()) disembark();
  else if (overboardSpot()) jumpOverboard();
}

export function shipSpaceHint() {
  if (pirateToBoard()) return 'SPACE  Board the pirate ship';
  if (orcaFeedable()) return 'SPACE  Toss a fish to the orca';
  if (player.fishing) return '';
  if (state.sail.shore) return 'SPACE  Go ashore';
  if (overboardSpot()) return 'SPACE  Jump overboard';
  return '';
}

// Open water just off the hull, on the side the player's facing if there's room there.
function overboardSpot() {
  const [x0, y0, x1, y1] = shipBox(shipObj.facing, shipObj.x, shipObj.y);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const [vx, vy] = DIR_VEC[player.dir] || [0, 1];
  const a0 = Math.atan2(vy, vx);
  for (let i = 0; i < 12; i++) {
    const a = a0 + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * (Math.PI / 6);
    for (const r of [10, 18]) {
      const x = cx + Math.cos(a) * ((x1 - x0) / 2 + r);
      const y = cy + Math.sin(a) * ((y1 - y0) / 2 + r);
      if (seaDepth(x, y) >= 1 && !onLand(x, y)) return { x, y };
    }
  }
  return null;
}

function jumpOverboard() {
  const spot = overboardSpot();
  if (!spot) return;
  const deck = deckPos();
  shipObj.rider = null;
  state.sail = null;
  Object.assign(player, { x: deck.x, y: shipObj.y });
  startHop(spot.x, spot.y, deck.lift, 0, () => {
    player.flying = false;
    player.swimming = true;
    splash(player.x, player.y);
    seaSplash(player.x, player.y, 0.8);
    Sfx.splash();
  });
}

// What U does on the water, as [label, do it]: down with the orca, or a dive of your own (off the ship once it's stopped).
export function diveAct() {
  if (deep.on || state.indoors || state.fade || state.hop || state.flight) return null;
  if (state.sail) {
    if (player.fishing) return null;
    if (palNear()) return ['Dive with the orca', () => startDive({ ship: true, ride: true })];
    return shipDiveOk() ? ['Dive', () => startDive({ ship: true })] : null;
  }
  if (!player.swimming) return null;
  if (palNear()) return ['Dive with the orca', () => startDive({ ride: true })];
  const d = seaDepth(player.x, player.y);
  return d >= 1 && d <= DEEP_ZONES[gearZone()].to ? ['Dive', () => startDive()] : null;
}
export const diveHint = () => (diveAct() ? `   ·   U  ${diveAct()[0]}` : tooDeep() ? `   ·   ${tooDeep()}` : '');

function tooDeep() {
  const d = seaDepth(player.x, player.y);
  const z = d ? zoneAt(d) : 0;
  return z > gearZone() ? `Too deep to dive here without ${DEEP_ZONES[z].needs}` : '';
}
export const bellHint = () => (canLowerBell() ? '   ·   B  Lower the diving bell' : '');

// What SPACE does for a swimmer out at sea, as [label, do it]: the orca first, then a rock to climb, then the
// dragon overhead to call down.
export function swimAct() {
  if (!player.swimming || deep.on || state.indoors || state.fade) return null;
  if (pal.surf) return ['Jump off the orca', hopOffOrca];
  if (swimFloater()) return [swimGrabLabel(swimFloater()), grabFloater];
  if (orcaFeedable()) return ['Toss a fish to the orca', feedOrca];
  if (palNear()) return ['Hop on the orca', hopOnOrca];
  if (swimClimb()) return ['Climb up the rock', () => climbOutOfWater(swimClimb())];
  const b = dragonOverhead();
  return b ? [`Call ${b.name} down`, () => callDown(b)] : null;
}

export function swimHint() {
  const dive = diveAct() ? `U  ${diveAct()[0]}` : '';
  return [tooDeep(), dive, 'Swim to a beach or a low rock face to climb out'].filter(Boolean).join('   ·   ');
}

// ---------- surfing on the orca ----------

const surfView = (dir) => orcaView(pal.m.look, dir, SURF_LEN, true, SURF_WATERLINE);
// How far back along the orca the rider stands, just behind the fin.
const SURF_STAND = 0.62;
// How high up the fin, in px above its back, the rider holds on: about chest high, or near the top of a short fin.
const SURF_GRIP = 8;

// Where the rider's feet are on its back, behind the fin: across from the orca's spot in the world and up from it.
function surfSeat() {
  const v = surfView(pal.dir);
  const [mx, my] = v.at(0, 0.45, 0, 0);
  const [fx, fy] = v.at(0, SURF_STAND, 0, orcaGirth(SURF_STAND)[0]);
  return { x: pal.x + fx - mx, y: pal.y, lift: my - fy };
}

// Where the rider's hands are on the view's frame `f`: on the trailing edge of the fin, one either side of it and
// the one a little below the other.
function surfGrips(v, f) {
  const look = pal.m.look;
  const fin = orcaFin(look);
  const q = Math.min(fin.H * 0.8, SURF_GRIP / (SURF_LEN * look.size));
  // the trailing edge runs down from the tip to the root
  const edgeX = (h) => {
    for (let i = 1; i < fin.trail.length; i++) {
      const [xa, qa] = fin.trail[i - 1];
      const [xb, qb] = fin.trail[i];
      if (h <= qa && h >= qb) return xa + ((xb - xa) * (h - qa)) / (qb - qa || 1);
    }
    return fin.trail[fin.trail.length - 1][0];
  };
  return [
    [q, 0.04],
    [q * 0.6, -0.04],
  ].map(([h, side]) => {
    const gx = edgeX(h);
    return v.at(f, gx, side, orcaGirth(gx)[0] - 0.006 + h);
  });
}

// An arm from the shoulder to the hand; `hand` false when the hand's out of sight in front of them.
function drawGripArm(sx, sy, hx, hy, far, hand = true) {
  const look = player.look;
  const sleeve = shade(look.coat ? look.coat.dark : shade(look.tunic, -0.25), far ? -0.2 : 0);
  line(ctx, sx, sy, hx, hy, '#22160f', 3);
  line(ctx, sx, sy, hx, hy, sleeve);
  if (!hand) return;
  rect(ctx, hx - 2, hy - 2, 4, 4, '#22160f');
  rect(ctx, hx - 1, hy - 1, 2, 2, look.skin || PAL.skin);
}

// It won't go into the shallows, any more than when it's swimming along with the player.
const surfFree = (x, y) => seaDepth(x, y) >= PAL_DEPTH;

function hopOnOrca() {
  Object.assign(pal, { surf: true, breach: null, warned: false });
  Object.assign(player, { swimming: false, sprinting: false });
  const seat = surfSeat();
  startHop(seat.x, seat.y, 0, seat.lift, () => {
    Object.assign(player, { x: pal.x, y: pal.y, flying: false, swimming: true, frame: 0 });
    seaSplash(pal.x, pal.y, 0.8);
    Sfx.splash(0.5);
    Sfx.orca(0.7);
    if (!stats.orcaSurfs++) muse("Whoa, I'm up on its back! Hold on... and SHIFT should really get it going.");
  });
}

// Off to one side of the way it's going, into the water.
function hopOffOrca() {
  const v = Math.hypot(pal.vx, pal.vy);
  const [ux, uy] = v > 10 ? [pal.vx / v, pal.vy / v] : [pal.face, 0];
  const spot = [
    [-uy * 20, ux * 16],
    [uy * 20, -ux * 16],
    [-ux * 24, -uy * 18],
  ]
    .map(([dx, dy]) => ({ x: player.x + dx, y: player.y + dy }))
    .find((p) => seaDepth(p.x, p.y) >= 1 && !onLand(p.x, p.y)) || { x: player.x, y: player.y };
  const seat = surfSeat();
  pal.surf = false;
  pal.side = pal.x > spot.x ? 1 : -1;
  Object.assign(player, { x: seat.x, y: seat.y, swimming: false, sprinting: false });
  startHop(spot.x, spot.y, seat.lift, 0, () => {
    Object.assign(player, { flying: false, swimming: true });
    splash(player.x, player.y);
    seaSplash(player.x, player.y, 0.8);
    Sfx.splash();
  });
}

// In place of swimming while on its back: it goes where the player steers, with a burst at SHIFT that doesn't tire.
export function updateSurf(dt) {
  const [ix, iy] = readInput();
  const moving = !!(ix || iy);
  const dashing = moving && boosting();
  if (dashing && !player.sprinting) Sfx.orca(0.5);
  player.sprinting = dashing;
  updateStamina(dt, false, moving);
  const top = SURF_SPEED * (dashing ? SURF_DASH : 1);
  const len = Math.hypot(ix, iy) || 1;
  const k = 1 - Math.exp(-dt * (moving ? 2.5 : 1.5));
  pal.vx += ((ix / len) * top - pal.vx) * k;
  pal.vy += ((iy / len) * top - pal.vy) * k;
  const nx = player.x + pal.vx * dt;
  if (surfFree(nx, player.y)) player.x = nx;
  else surfBlocked('vx');
  const ny = player.y + pal.vy * dt;
  if (surfFree(player.x, ny)) player.y = ny;
  else surfBlocked('vy');
  Object.assign(pal, { x: player.x, y: player.y });
  if (!state.hop) surfRam();
  if (moving) faceToward(player, ix, iy);
  player.frame = 0;
  const v = Math.hypot(pal.vx, pal.vy);
  if (Math.abs(pal.vx) > 5) pal.face = pal.vx > 0 ? 1 : -1;
  palTurn(pal.vx, pal.vy, dt);
  if (v < 20) return;
  // a wake spreading out behind, and spray thrown up off its head at full speed
  const ux = pal.vx / v;
  const uy = pal.vy / v;
  const back = SURF_LEN * pal.m.look.size * 0.5;
  if (rand() < dt * v * 0.2) {
    particles.push({
      type: 'wake',
      layer: 'water',
      x: player.x - ux * back + (rand() - 0.5) * 8,
      y: player.y - uy * back * 0.6 + (rand() - 0.5) * 4,
      vx: -ux * 12,
      vy: -uy * 12,
      life: 0,
      max: 1,
    });
  }
  if (v > SURF_SPEED * 1.15 && rand() < dt * 30) {
    const s = rand() < 0.5 ? 1 : -1;
    particles.push({
      type: 'drop',
      x: player.x + ux * back * 0.8,
      y: player.y - 2 + uy * back * 0.5,
      vx: -uy * s * 30 + ux * 20,
      vy: ux * s * 10 - 30 - rand() * 20,
      life: 0,
      max: 0.4,
    });
  }
  if (rand() < dt * 1.5) Sfx.swim(0.7);
}

function surfBlocked(axis) {
  pal[axis] = 0;
  if (pal.warned) return;
  pal.warned = true;
  muse("The orca won't swim into the shallows. I'll have to jump off and swim in from here.");
}

// The orca's back, fin and beating tail out of the water, the rest of it dim beneath, and the rider standing on it.
function drawSurf(cx, cy) {
  const v = surfView(pal.dir);
  const speed = Math.hypot(pal.vx, pal.vy);
  const f = Math.floor(state.time * (speed > SURF_SPEED * 1.15 ? 14 : speed > 20 ? 9 : 4)) % ORCA_FRAMES;
  const fr = v.frame(f);
  const [mx, my] = v.at(0, 0.45, 0, 0);
  const x = Math.round(pal.x - mx) - cx;
  const y = Math.round(pal.y - my) - cy;
  ctx.globalAlpha = 0.35;
  ctx.drawImage(fr.under, x, y);
  // foam round it where it breaks the surface, and a bow wave pushed up ahead of it
  const L = SURF_LEN * pal.m.look.size;
  ctx.globalAlpha = 0.45;
  for (let t = 0.1; t < 0.95; t += 0.12) {
    const [wx, wy] = v.at(f, t, 0, SURF_WATERLINE);
    const r = orcaGirth(t)[1] * L + 2;
    ellipse(ctx, x + wx, y + wy, r, r * 0.5, PAL.foam);
  }
  if (speed > 20) {
    const [sx, sy] = v.at(f, 0.04, 0, SURF_WATERLINE);
    ellipse(ctx, x + sx, y + sy, 3 + speed / 40, 1.5 + speed / 80, PAL.foam);
  }
  ctx.globalAlpha = 1;
  ctx.drawImage(fr.img, x, y);
  if (state.hop) {
    if (orcaAhead(pal.dir)) ctx.drawImage(fr.over, x, y);
    return;
  }
  const [fx, fy] = v.at(f, SURF_STAND, 0, orcaGirth(SURF_STAND)[0]);
  const rx = x + Math.round(fx);
  const top = y + Math.round(fy) - 21;
  const facing = orcaFacing(pal.dir);
  // with an egg in their arms they've no hand free for the fin
  if (carrying()) {
    drawHeldEgg(rx, top);
    ctx.drawImage(charSprite(player.look, facing, 0, true), rx - 8, top - CHAR_LIFT);
    if (orcaAhead(pal.dir)) ctx.drawImage(fr.over, x, y);
    return;
  }
  // drawn without its own arms (as if climbing or patting), and given them reaching to the fin; seen from behind,
  // the arms go forward past the body to it
  const side = facing === 'left' || facing === 'right';
  const grips = surfGrips(v, f).map(([gx, gy]) => [Math.round(x + gx), Math.round(y + gy)]);
  const arms = () => {
    if (side) {
      // the far arm, to the lower grip on the far side of the fin, goes first and darker
      drawGripArm(rx, top + 12, ...grips[1], true);
      drawGripArm(rx, top + 11, ...grips[0], false);
      return;
    }
    if (facing === 'up') {
      // from behind only the upper arms show, reaching forward past the head
      drawGripArm(rx - 5, top + 13, rx - 4, top + 9, false, false);
      drawGripArm(rx + 4, top + 13, rx + 3, top + 9, false, false);
      return;
    }
    grips.sort((a, b) => a[0] - b[0]);
    drawGripArm(rx - 4, top + 11, ...grips[0], false);
    drawGripArm(rx + 4, top + 11, ...grips[1], false);
  };
  ctx.drawImage(charSprite(player.look, facing, 0, false, false, !side, side), rx - 8, top - CHAR_LIFT);
  if (orcaAhead(pal.dir)) ctx.drawImage(fr.over, x, y);
  arms();
}

// ---------- the orca ----------

export function updateUnderwater(dt) {
  if (started) updatePal(dt);
}

// Wanted out sailing, diving, or swimming once out past the shallows; it stays while the swimmer heads back in.
function palWanted() {
  if (!pal.friend || state.indoors || state.flight) return false;
  if (state.sail || deep.on) return true;
  return player.swimming && (pal.shown || seaDepth(player.x, player.y) >= PAL_DEPTH);
}
const palAnchor = () => (state.sail ? shipMid() : player);

function updatePal(dt) {
  // off its back however the swim ended: boarding the ship, a dive, a dragon swooping down
  if (
    pal.surf &&
    (deep.on || state.flight || state.sail || state.indoors || !pal.shown || (!state.hop && !player.swimming))
  )
    pal.surf = false;
  if (!pal.friend) return;
  const want = palWanted();
  if (!pal.shown) {
    if (want && !state.fade) spawnPal();
    return;
  }
  if (deep.ride || pal.surf) return;
  const at = palAnchor();
  if (!want) {
    // swims off out to sea, gone once out of sight
    pal.leaveT += dt;
    const dx = pal.x - player.x;
    const dy = pal.y - player.y;
    const d = Math.hypot(dx, dy) || 1;
    steerPal(pal.x + (dx / d) * 200, pal.y + (dy / d) * 200, 80, dt);
    if (pal.leaveT > 8 || !onScreen(pal.x, pal.y, cam.x, cam.y, 60)) pal.shown = false;
    return;
  }
  pal.leaveT = 0;
  if (Math.hypot(pal.x - at.x, pal.y - at.y) > 700) {
    pal.shown = false;
    return;
  }
  if (palGuard(dt)) return;
  const [tx, ty] = palTarget(at);
  const speed = state.sail ? Math.hypot(state.sail.vx, state.sail.vy) : 0;
  steerPal(tx, ty, state.sail ? speed * 1.1 + 70 : 85, dt);
  if (deep.on) return;
  const up = orcaUp(pal.m);
  if (up && !pal.m.up && !pal.breach) {
    seaSplash(pal.x, pal.y, 0.5);
    if (rand() < 0.3) Sfx.orca(0.6 * earshot(pal.x, pal.y));
  }
  pal.m.up = up;
  if (pal.breach) {
    if ((pal.breach.t += dt) >= BREACH_TIME) {
      pal.breach = null;
      seaSplash(pal.x + pal.face * 26 * ORCA_SEA_K, pal.y, 1.8 * ORCA_SEA_K);
      Sfx.splash(0.6 * earshot(pal.x, pal.y));
    }
  } else if ((pal.breachT -= dt) <= 0) {
    pal.breachT = 12 + rand() * 16;
    if (speed > 50 || rand() < 0.4) {
      pal.breach = { m: pal.m, t: 0 };
      seaSplash(pal.x, pal.y, 1.2);
      Sfx.orca(earshot(pal.x, pal.y));
    }
  }
}

// A shark rushing the player while they swim: the orca makes straight for it at the surface, rams it away and leaps
// clear of the water. Returns true while it's on its way.
const PAL_GUARD = 170;
const PAL_RAM = 230;
const PAL_RAM_HIT = 16 * ORCA_SEA_K;
const PAL_RAM_GIVEUP = 3;

function palGuard(dt) {
  if (!player.swimming || state.sail || deep.on || state.hop || pal.breach) {
    pal.ram = null;
    return false;
  }
  if (!pal.ram) {
    const s = seaLife.sharks
      .filter((q) => q.rush && Math.hypot(q.x - player.x, q.y - player.y) < PAL_GUARD)
      .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
    if (!s) return false;
    pal.ram = { s, t: 0 };
    seaSplash(pal.x, pal.y, 0.8);
    Sfx.orca(earshot(pal.x, pal.y));
  }
  const r = pal.ram;
  const s = r.s;
  if (!s.rush || (r.t += dt) > PAL_RAM_GIVEUP) {
    pal.ram = null;
    return false;
  }
  // aims a little ahead of the shark, where it'll be by the time they meet
  const lead = Math.min(0.3, Math.hypot(s.x - pal.x, s.y - pal.y) / PAL_RAM);
  steerPal(
    s.x + Math.cos(s.heading) * SHARK_RUSH * lead,
    s.y + Math.sin(s.heading) * SHARK_RUSH * lead,
    PAL_RAM,
    dt,
    7,
    10,
  );
  if (rand() < dt * 25)
    particles.push({
      type: 'wake',
      layer: 'water',
      x: pal.x - pal.face * 14 * ORCA_SEA_K,
      y: pal.y,
      vx: -pal.vx * 0.1,
      vy: -pal.vy * 0.1,
      life: 0,
      max: 1,
    });
  const dx = s.x - pal.x;
  const dy = s.y - pal.y;
  const d = Math.hypot(dx, dy);
  if (d < PAL_RAM_HIT) ramFromPal(s, dx / (d || 1), dy / (d || 1));
  return true;
}

function ramFromPal(s, ux, uy) {
  pal.ram = null;
  ramShark(s, ux, uy);
  Object.assign(pal, {
    vx: pal.vx * 0.3,
    vy: pal.vy * 0.3,
    breach: { m: pal.m, t: 0 },
    breachT: 12 + rand() * 16,
  });
  if (Math.abs(ux) > 0.2) pal.face = ux > 0 ? 1 : -1;
  ramSplash(s);
  stats.sharkRammed = (stats.sharkRammed || 0) + 1;
  muse(
    [
      'Whoa! The orca rammed that shark clean away!',
      'Ha! Off you go, shark. Nobody bothers me with this orca about.',
      'Another shark sent packing. Good orca!',
    ][Math.min(2, stats.sharkRammed - 1)],
  );
}

function ramSplash(s) {
  const k = earshot(s.x, s.y);
  seaSplash(s.x, s.y, 1.8);
  burst(s.x, s.y - 6, ['#ffffff', '#9fd2fa', PAL.foam], 14, 60);
  Sfx.thunk(k);
  Sfx.splash(k);
  Sfx.orca(k);
}

// Riding the orca into a shark bowls it out of the way, sent off along the way they were going and away from the
// orca's side; the orca only checks a little, and keeps its rider.
const SURF_HIT = 16; // px from the orca's spine a shark has to come to be struck
function surfRam() {
  const L = SURF_LEN * pal.m.look.size;
  const [cx, cy] = [Math.cos(orcaAngle(pal.dir)), Math.sin(orcaAngle(pal.dir))];
  for (const s of seaLife.sharks) {
    if (s.shove) continue;
    // nearest point on the spine, from the nose 0.45 of its length ahead of the rider to the tail behind
    const t = Math.max(-0.55 * L, Math.min(0.45 * L, (s.x - pal.x) * cx + (s.y - pal.y) * cy));
    const dx = s.x - (pal.x + cx * t);
    const dy = s.y - (pal.y + cy * t);
    const d = Math.hypot(dx, dy) || 1;
    if (d >= SURF_HIT) continue;
    const v = Math.hypot(pal.vx, pal.vy);
    const [hx, hy] = v > 20 ? [pal.vx / v, pal.vy / v] : [0, 0];
    const ux = dx / d + hx;
    const uy = dy / d + hy;
    const u = Math.hypot(ux, uy) || 1;
    ramShark(s, ux / u, uy / u);
    Object.assign(pal, { vx: pal.vx * 0.7, vy: pal.vy * 0.7 });
    ramSplash(s);
    stats.sharkSurfRammed = (stats.sharkSurfRammed || 0) + 1;
    muse(
      [
        'Ha! Rammed that shark clean out of our way!',
        'Out of the way, shark! Coming through!',
        'Bowled another one over. Nothing stops this orca!',
      ][Math.min(2, stats.sharkSurfRammed - 1)],
    );
  }
}

// `rate` is how quickly it gets up to speed, and `ease` how soon it slows coming up on the spot.
function steerPal(tx, ty, top, dt, rate = 2.5, ease = 1.8) {
  const dx = tx - pal.x;
  const dy = ty - pal.y;
  const d = Math.hypot(dx, dy);
  const want = Math.min(top, d * ease);
  const k = 1 - Math.exp(-dt * rate);
  pal.vx += ((d > 1 ? (dx / d) * want : 0) - pal.vx) * k;
  pal.vy += ((d > 1 ? (dy / d) * want : 0) - pal.vy) * k;
  const nx = pal.x + pal.vx * dt;
  if (seaDepth(nx, pal.y) >= 2) pal.x = nx;
  else pal.vx *= -0.3;
  const ny = pal.y + pal.vy * dt;
  if (seaDepth(pal.x, ny) >= 2) pal.y = ny;
  else pal.vy *= -0.3;
  if (Math.abs(pal.vx) > 6) pal.face = pal.vx > 0 ? 1 : -1;
  palTurn(pal.vx, pal.vy, dt);
}

// Swinging round after the way it's going, unless it's all but still.
function palTurn(vx, vy, dt) {
  if (Math.hypot(vx, vy) < 8) return;
  pal.turn = orcaTurn(pal.turn, Math.atan2(vy, vx), dt);
  pal.dir = orcaDir(pal.turn, pal.dir);
}

// Beside the ship, off to one side of a swimmer, or circling a diver; never in the shallows, where it waits instead
// at the nearest deep enough water on the way.
function palTarget(at) {
  let tx;
  let ty;
  if (state.sail) {
    const v = Math.hypot(state.sail.vx, state.sail.vy);
    if (v > 20) {
      const ux = state.sail.vx / v;
      const uy = state.sail.vy / v;
      tx = at.x + (-uy * 44 * pal.side + ux * 10) * ORCA_SEA_K;
      ty = at.y + (ux * 30 * pal.side + uy * 10) * ORCA_SEA_K;
    } else {
      tx = at.x + pal.side * 50 * ORCA_SEA_K;
      ty = at.y + 20 * ORCA_SEA_K;
    }
  } else if (deep.on) {
    const a = state.time * 0.5;
    tx = at.x + Math.cos(a) * 84;
    ty = at.y + Math.sin(a) * 50;
  } else {
    tx = at.x + pal.side * 28 * ORCA_SEA_K;
    ty = at.y + 10 * ORCA_SEA_K;
  }
  if (seaDepth(tx, ty) >= PAL_DEPTH) return [tx, ty];
  for (let k = 1; k <= 10; k++) {
    const x = tx + ((pal.x - tx) * k) / 10;
    const y = ty + ((pal.y - ty) * k) / 10;
    if (seaDepth(x, y) >= PAL_DEPTH) return [x, y];
  }
  return [pal.x, pal.y];
}

// In from just out of sight, in water deep enough for it.
function spawnPal() {
  const at = palAnchor();
  const R = Math.max(viewer.w, viewer.h) * 0.5 + 30;
  const a0 = rand() * Math.PI * 2;
  for (const r of [R, R * 0.7, R * 1.3, R * 0.45]) {
    for (let i = 0; i < 16; i++) {
      const a = a0 + (i / 16) * Math.PI * 2;
      const x = at.x + Math.cos(a) * r;
      const y = at.y + Math.sin(a) * r * 0.8;
      if (seaDepth(x, y) < PAL_DEPTH + 1) continue;
      Object.assign(pal, { x, y, vx: 0, vy: 0, shown: true, leaveT: 0, side: x > at.x ? 1 : -1, breach: null });
      return true;
    }
  }
  return false;
}

// At the surface: its back and fin rolling up now and then, a breach, and its shape under the water between.
export function palSprites(cx, cy) {
  if (!pal.shown || deep.on || !onScreen(pal.x, pal.y, cx, cy, 80 * ORCA_SEA_K)) return [];
  if (pal.surf) return [{ y: pal.y, draw: () => drawSurf(cx, cy) }];
  const p = { x: pal.x, y: pal.y, face: pal.face, breach: pal.breach };
  if (pal.breach) return [{ y: pal.y, draw: () => drawBreach(p, pal.m, cx, cy) }];
  // charging a shark, its back and fin stay up out of the water
  if (pal.ram) return [{ y: pal.y, draw: () => drawOrcaBack(p, pal.m, cx, cy, 0.5) }];
  if (orcaUp(pal.m)) return [{ y: pal.y, draw: () => drawOrcaBack(p, pal.m, cx, cy) }];
  return [];
}

export function drawPalUnder(cx, cy) {
  if (
    !pal.shown ||
    deep.on ||
    pal.surf ||
    pal.breach ||
    orcaUp(pal.m) ||
    pal.ram ||
    !onScreen(pal.x, pal.y, cx, cy, 80 * ORCA_SEA_K)
  )
    return;
  ctx.globalAlpha = 0.3;
  ellipse(
    ctx,
    Math.round(pal.x - cx),
    Math.round(pal.y - cy),
    12 * ORCA_SEA_K * pal.m.look.size,
    3 * ORCA_SEA_K,
    '#16304f',
  );
  ctx.globalAlpha = 1;
}

// ---------- art ----------

let deepArtCache = null;
const CORALS = [
  ['#e86a8a', '#ffb0c4'],
  ['#f09a4a', '#ffd0a0'],
  ['#9a6ad8', '#d0b0ff'],
  ['#e8d04a', '#fff0a0'],
  ['#4ac8b0', '#a8f4e4'],
  ['#d8484a', '#ff9a8a'],
];
const REEF_FISH = [
  ['#ffb02a', '#ffffff'],
  ['#3ab0ff', '#ffe04a'],
  ['#ff6a8a', '#ffd0e0'],
  ['#e8e84a', '#3a3a3a'],
];

function twice(img) {
  const c = makeCanvas(img.width * 2, img.height * 2);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}

function deepArt() {
  if (deepArtCache) return deepArtCache;
  const whale = sprite(56, 18, (g) => {
    const c = '#34475f';
    poly(
      g,
      [
        [7, 9],
        [0, 3],
        [3, 9],
        [0, 15],
      ],
      c,
    );
    ellipse(g, 28, 9, 22, 6, c);
    ellipse(g, 38, 9, 14, 6, c);
    ellipse(g, 32, 13, 17, 2.5, '#c9d3dc');
    for (let x = 22; x < 48; x += 3) line(g, x, 12, x + 1, 15, '#9aa8b8');
    poly(
      g,
      [
        [30, 13],
        [25, 18],
        [34, 15],
      ],
      c,
    );
    poly(
      g,
      [
        [14, 4],
        [17, 1],
        [19, 5],
      ],
      c,
    );
    ellipse(g, 26, 5, 8, 1, '#4a5f7d');
    px(g, 45, 9, '#10141c');
    line(g, 41, 11, 51, 10, '#1d2838');
  });
  const shark = sprite(26, 11, (g) => {
    const c = '#5a6676';
    poly(
      g,
      [
        [5, 6],
        [0, 1],
        [2, 6],
        [0, 10],
      ],
      c,
    );
    ellipse(g, 14, 6, 10, 3, c);
    poly(
      g,
      [
        [11, 4],
        [13, 0],
        [16, 4],
      ],
      c,
    );
    ellipse(g, 15, 7.5, 8, 1.2, '#d8dee6');
    poly(
      g,
      [
        [15, 7],
        [12, 10],
        [18, 8],
      ],
      c,
    );
    px(g, 21, 5, '#10141c');
    for (const x of [18, 19]) px(g, x, 6, '#3e4856');
  });
  const chest = (open) =>
    sprite(14, 12, (g) => {
      const wood = '#6a4a2a';
      if (open) {
        rect(g, 1, 0, 12, 4, '#4a3018');
        rect(g, 2, 1, 10, 2, '#2a1c10');
      }
      rect(g, 1, open ? 4 : 1, 12, open ? 7 : 10, wood);
      rect(g, 1, open ? 4 : 4, 12, 1, '#8a6a3a');
      if (open) rect(g, 2, 4, 10, 2, '#1a120a');
      else rect(g, 1, 1, 12, 3, '#7a5832');
      for (const x of [3, 10]) rect(g, x, open ? 4 : 1, 1, open ? 7 : 10, '#4e5660');
      if (!open) rect(g, 6, 4, 2, 2, '#c8a040');
      for (const [x, y] of [
        [2, 10],
        [9, 9],
        [12, 6],
        [4, 7],
      ])
        px(g, x, y, '#4a7a3a');
    });
  const clam = (open, pearl, big = 1) =>
    sprite(14 * big, 9 * big, (g) => {
      const S = (v) => Math.round(v * big);
      const lip = '#6a7ab8';
      const dark = '#3a4a8a';
      if (open) {
        ellipse(g, S(7), S(3), S(6), S(2.5), lip);
        ellipse(g, S(7), S(3.5), S(5), S(1.5), '#f4d8e0');
      }
      ellipse(g, S(7), S(6), S(6.5), S(2.5), lip);
      if (open) ellipse(g, S(7), S(5.5), S(5), S(1.5), '#f8e4ea');
      for (let x = 1; x < 14; x += 2) px(g, S(x), S(open ? 7 : 5), dark);
      if (!open) for (let x = 2; x < 13; x += 2) px(g, S(x), S(4), '#9aa8e0');
      if (pearl) {
        ellipse(g, S(7), S(5), S(1.5), S(1.5), big > 1 ? '#9fc0ff' : '#f4eee4');
        px(g, S(6.5), S(4.5), '#ffffff');
      }
    });
  const bell = sprite(20, 22, (g) => {
    const B = '#b87a2a';
    rect(g, 9, 0, 2, 3, '#c4a46a');
    ellipse(g, 10, 7, 5, 4, B);
    rect(g, 5, 7, 10, 9, B);
    poly(
      g,
      [
        [5, 15],
        [2, 19],
        [18, 19],
        [15, 15],
      ],
      B,
    );
    rect(g, 1, 19, 18, 2, '#6a4418');
    rect(g, 6, 5, 1, 12, '#f0c060');
    ellipse(g, 11, 11, 2.5, 2.5, '#ffe68a');
    px(g, 10, 10, '#ffffff');
    for (const x of [4, 8, 12, 16]) px(g, x, 20, '#f0c060');
  });
  const wreck = sprite(80, 34, (g) => {
    const wood = '#5a4632';
    poly(
      g,
      [
        [2, 18],
        [10, 10],
        [70, 10],
        [78, 18],
        [70, 28],
        [10, 28],
      ],
      '#3a2c20',
    );
    poly(
      g,
      [
        [5, 18],
        [12, 12],
        [68, 12],
        [75, 18],
        [68, 26],
        [12, 26],
      ],
      wood,
    );
    poly(
      g,
      [
        [10, 18],
        [16, 14],
        [64, 14],
        [70, 18],
        [64, 23],
        [16, 23],
      ],
      '#2a2018',
    );
    for (let x = 18; x < 64; x += 5) rect(g, x, 14, 2, 9, '#7a6448');
    poly(
      g,
      [
        [46, 26],
        [50, 21],
        [56, 22],
        [58, 27],
      ],
      '#1a140e',
    );
    line(g, 75, 18, 78, 9, wood, 2);
    ellipse(g, 78, 8, 2, 2, wood);
    px(g, 79, 7, '#e8d06a');
    line(g, 4, 18, 2, 11, wood, 2);
    for (let x = 16; x < 46; x += 9) {
      ellipse(g, x, 27, 2.5, 2, '#7a3a2a');
      px(g, x, 27, '#b89040');
    }
    line(g, 28, 3, 54, 33, '#6a5038', 2);
    poly(
      g,
      [
        [31, 5],
        [42, 1],
        [45, 9],
        [36, 12],
      ],
      '#8a8068',
    );
    for (const [x, y] of [
      [12, 13],
      [20, 26],
      [33, 11],
      [60, 26],
      [62, 12],
      [67, 25],
      [25, 12],
      [40, 27],
      [52, 12],
    ])
      rect(g, x, y, 3, 1, '#4a6a3a');
  });
  const dolphin = twice(SEA_ART.dolphin);
  const big = twice(whale);
  const shark2 = twice(shark);
  deepArtCache = {
    dolphin,
    dolphinL: mirror(dolphin),
    whale: big,
    whaleL: mirror(big),
    shark: shark2,
    sharkL: mirror(shark2),
    chest: chest(false),
    chestOpen: chest(true),
    clam: clam(false, false),
    clamOpen: clam(true, false),
    bigClam: clam(true, true, 2),
    bigClamEmpty: clam(true, false, 2),
    bell,
    wreck,
  };
  return deepArtCache;
}

// ---------- the seabed ----------

// Chunks of the seabed are painted once and kept, the least recently drawn thrown away first.
const BED = 16;
const BED_PX = BED * TILE;
const BED_STEP = 4;
const bedChunks = new Map();
// The colour of the seabed by depth: rock where the land rises out of the sea, pale sand in the shallows, greener
// over the reef, then blue going to black.
const BED_TONES = [
  [0, [92, 88, 78]],
  [0.7, [168, 152, 108]],
  [1.2, [212, 194, 138]],
  [3, [196, 182, 128]],
  [5, [150, 160, 112]],
  [9, [100, 128, 108]],
  [14, [60, 98, 110]],
  [24, [34, 66, 94]],
  [40, [20, 40, 66]],
  [80, [10, 22, 40]],
  [255, [5, 11, 24]],
];

function bedTone(f) {
  let i = 1;
  while (i < BED_TONES.length - 1 && f > BED_TONES[i][0]) i++;
  const [f0, c0] = BED_TONES[i - 1];
  const [f1, c1] = BED_TONES[i];
  const k = Math.max(0, Math.min(1, (f - f0) / (f1 - f0)));
  return [c0[0] + (c1[0] - c0[0]) * k, c0[1] + (c1[1] - c0[1]) * k, c0[2] + (c1[2] - c0[2]) * k];
}

function bedDepth(tx, ty) {
  if (!inBounds(tx, ty) || ty >= MAP_H) return 40;
  const i = ty * MAP_W + tx;
  return (map[i] === T.WATER || map[i] === T.WOOD) && !inland[i] ? Math.min(seaDist[i], 255) : 0;
}

// The trench: a jagged black crack across the abyss floor round its site, in tiles.
function inTrench(x, y) {
  const s = DEEP_SITES.trench;
  const ax = s.x - 7;
  const ay = s.y - 2;
  const bx = s.x + 7;
  const by = s.y + 3;
  const vx = bx - ax;
  const vy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
  const d = Math.hypot(x - ax - vx * t, y - ay - vy * t);
  const w =
    (1.3 + Math.sin(t * 19) * 0.4 + Math.sin(t * 7 + 1) * 0.3) * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05));
  return d < w ? 2 : d < w + 0.5 ? 1 : 0;
}

function bedChunk(ci, cj) {
  const key = cj * 4096 + ci;
  let c = bedChunks.get(key);
  if (c) {
    bedChunks.delete(key);
  } else {
    c = makeCanvas(BED_PX, BED_PX);
    paintBed(c.getContext('2d'), ci * BED, cj * BED);
    if (bedChunks.size >= 48) bedChunks.delete(bedChunks.keys().next().value);
  }
  bedChunks.set(key, c);
  return c;
}

function paintBed(g, tx0, ty0) {
  const W = BED + 2;
  const D = new Float32Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) D[j * W + i] = bedDepth(tx0 + i - 1, ty0 + j - 1);
  const kelp = DEEP_SITES.kelp;
  const trench = DEEP_SITES.trench;
  const nearTrench = Math.abs(tx0 + BED / 2 - trench.x) < BED && Math.abs(ty0 + BED / 2 - trench.y) < BED;
  const n = BED_PX / BED_STEP;
  for (let by = 0; by < n; by++) {
    for (let bx = 0; bx < n; bx++) {
      const fx = ((bx + 0.5) * BED_STEP) / TILE + 0.5;
      const fy = ((by + 0.5) * BED_STEP) / TILE + 0.5;
      const i = Math.floor(fx);
      const j = Math.floor(fy);
      const u = fx - i;
      const v = fy - j;
      const a = D[j * W + i];
      const b = D[j * W + i + 1];
      const c = D[(j + 1) * W + i];
      const d = D[(j + 1) * W + i + 1];
      let [r, gg, bb] = bedTone((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v);
      const wx = tx0 * 4 + bx;
      const wy = ty0 * 4 + by;
      const nz = 1 + (hash(wx, wy, 9) - 0.5) * 0.07 + (hash(wx >> 2, wy >> 2, 10) - 0.5) * 0.06;
      r *= nz;
      gg *= nz;
      bb *= nz;
      const tx = tx0 + fx - 1;
      const ty = ty0 + fy - 1;
      const kd = Math.hypot(tx - kelp.x, ty - kelp.y) / (kelp.r + 3);
      if (kd < 1) {
        const m = 0.3 * (1 - kd);
        r += (70 - r) * m;
        gg += (92 - gg) * m;
        bb += (52 - bb) * m;
      }
      const crack = nearTrench ? inTrench(tx, ty) : 0;
      if (crack) [r, gg, bb] = crack === 2 ? [2, 4, 9] : [r * 0.55, gg * 0.55, bb * 0.6];
      g.fillStyle = `rgb(${r | 0},${gg | 0},${bb | 0})`;
      g.fillRect(bx * BED_STEP, by * BED_STEP, BED_STEP, BED_STEP);
    }
  }
  for (let j = 0; j < BED; j++) {
    for (let i = 0; i < BED; i++) {
      const tx = tx0 + i;
      const ty = ty0 + j;
      const d = D[(j + 1) * W + i + 1];
      const X = i * TILE;
      const Y = j * TILE;
      const h = hash(tx, ty, 77);
      const h2 = hash(tx, ty, 78);
      if (!d) {
        if (h < 0.35) ellipse(g, X + 4 + h2 * 8, Y + 4 + h * 20, 2 + h2 * 2, 1.5, 'rgba(58,56,50,0.5)');
      } else if (isReef(tx, ty)) {
        for (let k = 0; k < 3; k++) drawCoral(g, X + 4 + k * 4, Y + 6 + ((k * 5) % 7), hash(tx, ty, 80 + k), true);
      } else if (d <= 3) {
        g.fillStyle = 'rgba(255,246,214,0.35)';
        g.fillRect(X + 2 + Math.floor(h * 6), Y + 3 + Math.floor(h2 * 8), 5, 1);
        g.fillRect(X + 6 + Math.floor(h2 * 4), Y + 9 + Math.floor(h * 4), 4, 1);
        if (h < 0.04) drawStarfish(g, X + 8, Y + 8, h2 < 0.5 ? '#e8783a' : '#d8485a');
        else if (h > 0.86)
          for (let k = 0; k < 3; k++) px(g, X + 3 + k * 4, Y + 5 + ((k * 7 + Math.floor(h2 * 9)) % 8), '#8a8478');
        else if (d >= 2 && h > 0.6 && h < 0.7) drawSeagrass(g, X + 8, Y + 12, h2);
      } else if (d <= 9) {
        if (h < 0.3) drawCoral(g, X + 4 + Math.floor(h2 * 8), Y + 8 + Math.floor(h * 16), h2, false);
        else if (h < 0.42) drawSeagrass(g, X + 8, Y + 13, h2);
        else if (h > 0.96) drawStarfish(g, X + 8, Y + 8, '#f0a040');
      } else if (d <= 24) {
        if (h < 0.07) {
          ellipse(g, X + 8, Y + 9, 4 + h2 * 3, 3, '#2e4254');
          ellipse(g, X + 7, Y + 8, 3 + h2 * 2, 1.5, '#48627a');
        } else if (h > 0.9)
          for (let k = 0; k < 4; k++)
            px(g, X + 2 + k * 3, Y + 4 + ((k * 5 + Math.floor(h2 * 7)) % 9), 'rgba(16,30,44,0.6)');
        else if (h > 0.8 && h < 0.815) {
          ellipse(g, X + 8, Y + 8, 2, 1.5, '#3a2448');
          for (const [dx, dy] of [
            [-3, 0],
            [3, 0],
            [0, -3],
            [-2, -2],
            [2, -2],
          ])
            px(g, X + 8 + dx, Y + 8 + dy, '#3a2448');
        }
      } else if (h < 0.02) {
        ellipse(g, X + 8, Y + 9, 4, 2.5, '#141e2c');
        ellipse(g, X + 7, Y + 8, 3, 1, '#1e2c3e');
      } else if (h > 0.994) {
        for (let k = 0; k < 3; k++) {
          rect(g, X + 5 + k * 3, Y + 6 + k, 1, 5 - k, '#c8c4b8');
          px(g, X + 5 + k * 3, Y + 5 + k, '#c83a3a');
        }
      }
    }
  }
}

function drawCoral(g, x, y, h, big) {
  const [c, tip] = CORALS[Math.floor(h * CORALS.length) % CORALS.length];
  const dark = shade(c, -0.3);
  if ((h * 7) % 1 < 0.5) {
    ellipse(g, x, y, big ? 4 : 3.5, big ? 3 : 2.5, dark);
    ellipse(g, x, y - 1, big ? 3 : 2.5, big ? 2 : 1.6, c);
    px(g, x - 1, y - 2, tip);
    px(g, x + 1, y - 1, tip);
    return;
  }
  const n = big ? 4 : 3;
  for (let k = 0; k < n; k++) {
    const bx = x - n + k * 2 + 1;
    const hgt = 3 + ((k * 3 + Math.floor(h * 10)) % 4);
    rect(g, bx, y - hgt, 1, hgt, c);
    px(g, bx, y - hgt - 1, tip);
  }
  rect(g, x - n, y, n * 2, 1, dark);
}

function drawStarfish(g, x, y, c) {
  for (const [dx, dy] of [
    [0, 0],
    [0, -1],
    [0, -2],
    [-1, 0],
    [-2, 0],
    [1, 0],
    [2, 0],
    [-1, 1],
    [-2, 2],
    [1, 1],
    [2, 2],
  ])
    px(g, x + dx, y + dy, c);
}

function drawSeagrass(g, x, y, h) {
  for (let k = 0; k < 4; k++) {
    const hgt = 4 + ((k * 3 + Math.floor(h * 10)) % 4);
    rect(g, x - 3 + k * 2, y - hgt, 1, hgt, k % 2 ? '#4a8a3a' : '#5ea24a');
  }
}

function drawSeabed(cx, cy) {
  ctx.fillStyle = '#0b1a2c';
  ctx.fillRect(0, 0, viewer.w, viewer.h);
  const i0 = Math.max(0, Math.floor(cx / BED_PX));
  const j0 = Math.max(0, Math.floor(cy / BED_PX));
  const i1 = Math.min(Math.ceil(MAP_W / BED) - 1, Math.floor((cx + viewer.w - 1) / BED_PX));
  const j1 = Math.min(Math.ceil(MAP_H / BED) - 1, Math.floor((cy + viewer.h - 1) / BED_PX));
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) ctx.drawImage(bedChunk(i, j), i * BED_PX - cx, j * BED_PX - cy);
}

// A wavy net of light, tiling seamlessly, that drifts over the sunlit seabed.
let causticImg = null;
function caustics() {
  if (causticImg) return causticImg;
  const S = 96;
  causticImg = makeCanvas(S, S);
  const g = causticImg.getContext('2d');
  const w = (Math.PI * 2) / S;
  g.fillStyle = '#ffffff';
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const v = Math.sin(w * 2 * x + 1.4 * Math.sin(w * 3 * y)) + Math.sin(w * 2 * y + 1.4 * Math.sin(w * 3 * x + 1));
      if (Math.abs(v) < 0.14) g.fillRect(x, y, 1, 1);
    }
  }
  return causticImg;
}

// Sunlight down here: how much reaches this depth, through the cloud, by day.
const deepSun = (k) => Math.max(0, 1 - deep.dark * k) * (1 - nightness()) * (1 - weatherNow('grey') * 0.7);

function drawCaustics(cx, cy) {
  const k = deepSun(2.2);
  if (k <= 0.02) return;
  const img = caustics();
  const S = img.width;
  ctx.globalAlpha = 0.13 * k;
  for (const [sx, sy] of [
    [state.time * 5, state.time * 3],
    [-state.time * 4, state.time * 4.5],
  ]) {
    const ox = ((((-cx - sx) % S) + S) % S) - S;
    const oy = ((((-cy - sy) % S) + S) % S) - S;
    for (let y = oy; y < viewer.h; y += S)
      for (let x = ox; x < viewer.w; x += S) ctx.drawImage(img, Math.round(x), Math.round(y));
  }
  ctx.globalAlpha = 1;
}

function drawLightRays(cx) {
  const k = deepSun(1.4);
  if (k <= 0.02) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const span = viewer.w + 260;
  const slant = viewer.h * 0.45;
  for (let i = 0; i < 6; i++) {
    const w = 14 + (i % 3) * 12;
    const x =
      ((((i * 173 - cx * 0.35 + Math.sin(state.time * 0.25 + i * 1.7) * 24) % span) + span) % span) - 130 + slant / 2;
    const a = 0.07 * k * (0.6 + 0.4 * Math.sin(state.time * 0.6 + i * 2.3));
    const grad = ctx.createLinearGradient(0, 0, 0, viewer.h);
    grad.addColorStop(0, `rgba(200,235,255,${a})`);
    grad.addColorStop(1, 'rgba(200,235,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + w, 0);
    ctx.lineTo(x + w - slant, viewer.h);
    ctx.lineTo(x - slant - w * 0.6, viewer.h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Specks drifting in the water, nearer ones sliding past faster.
function drawMotes(cx, cy) {
  const W = viewer.w + 40;
  const H = viewer.h + 40;
  ctx.fillStyle = '#d8ecf4';
  for (let i = 0; i < 46; i++) {
    const p = 0.8 + hash(i, 2, 3) * 0.4;
    const x = ((((hash(i, 1, 3) * W * 3 - cx * p + Math.sin(state.time * 0.4 + i) * 6) % W) + W) % W) - 20;
    const y = ((((hash(i, 4, 3) * H * 3 - cy * p - state.time * (2 + hash(i, 5, 3) * 3)) % H) + H) % H) - 20;
    ctx.globalAlpha = 0.2 + hash(i, 6, 3) * 0.3;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  ctx.globalAlpha = 1;
}

function drawHullShadow(cx, cy) {
  const [x0, y0, x1, y1] = shipBox(shipObj.facing, shipObj.x, shipObj.y);
  if (!onScreen((x0 + x1) / 2, (y0 + y1) / 2, cx, cy, 80)) return;
  ctx.globalAlpha = 0.24;
  ellipse(ctx, Math.round((x0 + x1) / 2 - cx), Math.round((y0 + y1) / 2 - cy), (x1 - x0) / 2, (y1 - y0) / 2, '#04101e');
  ctx.globalAlpha = 1;
}

// ---------- drawing the world below ----------

function kelpAt(tx, ty) {
  const d = seaDepth((tx + 0.5) * TILE, (ty + 0.5) * TILE);
  if (d < 4 || d > 14) return false;
  const k = DEEP_SITES.kelp;
  const forest = Math.hypot(tx - k.x, ty - k.y) < k.r + 3;
  return hash(tx, ty, 91) < (forest ? 0.75 : d <= 9 ? 0.035 : 0.012);
}

function drawKelp(x, y, h) {
  const n = 5 + Math.floor(h * 6);
  const ph = h * 40;
  let sx = x;
  for (let k = 0; k < n; k++) {
    sx = x + Math.sin(state.time * 1.2 + ph + k * 0.45) * k * 0.7;
    const sy = y - k * 6;
    ctx.fillStyle = k % 2 ? '#4e7e24' : '#5a8a2a';
    ctx.fillRect(Math.round(sx), Math.round(sy - 6), 2, 6);
    if (k % 2) {
      ctx.fillStyle = '#7aa83a';
      ctx.fillRect(Math.round(sx + ((k >> 1) % 2 ? 2 : -3)), Math.round(sy - 4), 3, 2);
    }
  }
  ctx.fillStyle = '#8a9a3a';
  ctx.fillRect(Math.round(sx), Math.round(y - n * 6 - 2), 2, 2);
}

function drawReefFish(x, y, h) {
  const [body, fin] = REEF_FISH[Math.floor(h * REEF_FISH.length) % REEF_FISH.length];
  for (let k = 0; k < 3; k++) {
    const a = state.time * (0.8 + k * 0.25) + h * 10 + k * 2.1;
    const fx = Math.round(x + Math.cos(a) * (6 + k * 3));
    const fy = Math.round(y + Math.sin(a) * (3 + k));
    const dir = Math.sin(a) > 0 ? -1 : 1;
    rect(ctx, fx - 1, fy, 3, 2, body);
    px(ctx, fx - dir * 2, fy, fin);
    px(ctx, fx + dir, fy, '#10141c');
  }
}

// Scenery that sways or swims, from the tiles in view; kelp grows up from below the view's bottom edge too.
function sceneryItems(cx, cy, out) {
  const x0 = Math.floor(cx / TILE) - 1;
  const x1 = Math.floor((cx + viewer.w) / TILE) + 1;
  const y0 = Math.floor(cy / TILE) - 1;
  const y1 = Math.floor((cy + viewer.h) / TILE) + 5;
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (kelpAt(tx, ty)) {
        const h = hash(tx, ty, 92);
        const x = (tx + 0.2 + h * 0.6) * TILE;
        const y = (ty + 0.5 + hash(tx, ty, 93) * 0.4) * TILE;
        out.push({ y, draw: () => drawKelp(x - cx, y - cy, h) });
      } else if (hash(tx, ty, 95) < 0.05) {
        const d = seaDepth((tx + 0.5) * TILE, (ty + 0.5) * TILE);
        if (d < 4 || d > 9) continue;
        const h = hash(tx, ty, 96);
        out.push({ y: (ty + 0.5) * TILE, draw: () => drawReefFish((tx + 0.5) * TILE - cx, (ty + 0.3) * TILE - cy, h) });
      }
    }
  }
}

function drawBig(img, x, y, cx, cy) {
  ctx.drawImage(img, Math.round(x - img.width / 2 - cx), Math.round(y - img.height / 2 - cy));
}

function drawSchoolDeep(s, cx, cy) {
  const spread = s.fleeT > 0 ? 1.8 : 1;
  for (const f of s.fish) {
    const a = state.time * f.s + f.a;
    const x = Math.round(s.x + Math.cos(a) * f.r * spread - cx);
    const y = Math.round(s.y + Math.sin(a) * f.r * 0.5 * spread - cy);
    const dir = Math.sin(a) > 0 ? -1 : 1;
    rect(ctx, x - 1, y, 3, 1, '#d8e8f4');
    px(ctx, x - dir * 2, y, '#8fa8c0');
  }
}

function drawMantaDeep(m, cx, cy) {
  const c = Math.cos(m.heading);
  const s = Math.sin(m.heading);
  const flap = Math.sin(state.time * 1.8 + m.phase) * 4;
  const at = ([fx, fy]) => [
    Math.round(m.x - cx + (fx * c - fy * s) * 1.6),
    Math.round(m.y - cy + (fx * s + fy * c) * 1.1),
  ];
  poly(
    ctx,
    [
      [9, 0],
      [flap - 1, -13],
      [-5, -2],
      [-7, 0],
      [-5, 2],
      [flap - 1, 13],
    ].map(at),
    '#2a3850',
  );
  poly(
    ctx,
    [
      [6, 0],
      [flap - 1, -9],
      [-3, -1],
      [-3, 1],
      [flap - 1, 9],
    ].map(at),
    '#3a4c68',
  );
  const [ax, ay] = at([-6, 0]);
  const [bx, by] = at([-18, Math.sin(state.time * 2 + m.phase) * 2]);
  line(ctx, ax, ay, bx, by, '#2a3850');
}

function lifeItems(cx, cy, out) {
  const A = deepArt();
  for (const s of seaLife.schools)
    if (onScreen(s.x, s.y, cx, cy)) out.push({ y: s.y, draw: () => drawSchoolDeep(s, cx, cy) });
  for (const p of seaLife.pods) {
    if (!onScreen(p.x, p.y, cx, cy, 80)) continue;
    for (const m of p.members) {
      const y = p.y + m.oy + Math.sin(state.time * 2 + m.phase) * 2;
      out.push({ y, draw: () => drawBig(p.face > 0 ? A.dolphin : A.dolphinL, p.x + m.ox, y, cx, cy) });
    }
  }
  for (const w of seaLife.whales)
    if (onScreen(w.x, w.y, cx, cy, 140))
      out.push({ y: w.y, draw: () => drawBig(w.face > 0 ? A.whale : A.whaleL, w.x, w.y, cx, cy) });
  for (const t of seaLife.turtles) {
    if (!onScreen(t.x, t.y, cx, cy)) continue;
    const f = Math.floor((state.time + t.phase) * 2.4) % 2;
    out.push({
      y: t.y,
      draw: () =>
        ctx.drawImage(
          (t.face > 0 ? SEA_ART.turtle : SEA_ART.turtleL)[f],
          Math.round(t.x - 9 - cx),
          Math.round(t.y - 7 - cy),
        ),
    });
  }
  for (const j of seaLife.jellies) {
    if (onScreen(j.x, j.y, cx, cy))
      out.push({
        y: j.y,
        draw: () => {
          drawJellies(j, cx, cy);
          ctx.globalAlpha = 1;
        },
      });
  }
  for (const s of seaLife.seals) {
    if (onScreen(s.x, s.y, cx, cy))
      out.push({
        y: s.y,
        draw: () =>
          ctx.drawImage(
            Math.sin(state.time * 0.8 + s.phase) > 0 ? SEA_ART.seal : SEA_ART.sealL,
            Math.round(s.x - 4 - cx),
            Math.round(s.y - 4 - cy),
          ),
      });
  }
  for (const m of seaLife.mantas)
    if (onScreen(m.x, m.y, cx, cy, 60)) out.push({ y: m.y, draw: () => drawMantaDeep(m, cx, cy) });
  for (const p of seaLife.orcas) {
    if (!onScreen(p.x, p.y, cx, cy, 160)) continue;
    for (const m of p.members) {
      if (busy(p, m)) continue;
      // spread wider than at the surface, as they're drawn bigger down here
      const k = ORCA_DEEP_LEN / ORCA_SEA_LEN;
      const y = p.y + m.oy * k * 0.75 + Math.sin(state.time * 1.4 + m.phase) * 2;
      // the big ones beat their tails slower
      const f = Math.floor((state.time * 6) / m.look.size + m.phase * 2) % ORCA_FRAMES;
      out.push({
        y,
        draw: () => drawOrcaDeep(m.look, p.dir ?? (p.face > 0 ? ORCA_RIGHT : ORCA_LEFT), f, p.x + m.ox * k, y, cx, cy),
      });
    }
  }
  for (const s of seaLife.sharks)
    if (onScreen(s.x, s.y, cx, cy, 60))
      out.push({ y: s.y, draw: () => drawBig(s.face > 0 ? A.shark : A.sharkL, s.x, s.y, cx, cy) });
}

function drawShellDeep(s, cx, cy) {
  const x = Math.round(s.x - cx);
  const y = Math.round(s.y - cy);
  rect(ctx, x - 2, y - 1, 5, 2, '#f4b8a0');
  rect(ctx, x - 1, y - 2, 3, 1, '#f4b8a0');
  px(ctx, x, y - 1, '#d8846a');
  px(ctx, x - 1, y + 1, '#c06a50');
  px(ctx, x + 1, y + 1, '#c06a50');
  if (Math.sin(state.time * 2 + s.x * 0.37) > 0.94) px(ctx, x + 1, y - 2, '#ffffff');
}

function bedItems(cx, cy, out) {
  const b = seabed();
  const A = deepArt();
  for (const s of b.shells)
    if (s.day !== state.dayCount && onScreen(s.x, s.y, cx, cy, 10))
      out.push({ y: s.y - 4, draw: () => drawShellDeep(s, cx, cy) });
  for (const c of b.clams) {
    if (!onScreen(c.x, c.y, cx, cy, 16)) continue;
    out.push({
      y: c.y,
      draw: () => {
        const x = Math.round(c.x - 7 - cx);
        const y = Math.round(c.y - 8 - cy);
        const ready = clamReady(c);
        ctx.drawImage(ready ? A.clam : A.clamOpen, x, y);
        if (ready && Math.sin(state.time * 1.6 + c.x * 0.21) > 0.9) px(ctx, x + 9, y + 4, '#ffffff');
      },
    });
  }
  const w = wreckAt();
  if (onScreen(w.x, w.y, cx, cy, 90))
    out.push({ y: w.y - 6, draw: () => ctx.drawImage(A.wreck, Math.round(w.x - 40 - cx), Math.round(w.y - 20 - cy)) });
  for (const pw of pirateWrecks) {
    if (onScreen(pw.x, pw.y, cx, cy, 90))
      out.push({
        y: pw.y - 6,
        draw: () => ctx.drawImage(A.wreck, Math.round(pw.x - 40 - cx), Math.round(pw.y - 20 - cy)),
      });
  }
  for (const c of [...b.chests, ...pirateWrecks.map((pw) => pw.chest)]) {
    if (onScreen(c.x, c.y, cx, cy, 20))
      out.push({
        y: c.y,
        draw: () =>
          ctx.drawImage(c.opened ? A.chestOpen : A.chest, Math.round(c.x - 7 - cx), Math.round(c.y - 11 - cy)),
      });
  }
  const t = b.trench;
  if (onScreen(t.x, t.y, cx, cy, 30))
    out.push({
      y: t.y,
      draw: () =>
        ctx.drawImage(t.taken ? A.bigClamEmpty : A.bigClam, Math.round(t.x - 14 - cx), Math.round(t.y - 16 - cy)),
    });
  if (deep.bell) {
    const bl = deep.bell;
    out.push({
      y: bl.y + 4,
      draw: () => {
        const x = Math.round(bl.x - cx);
        const y = Math.round(bl.y - cy);
        rect(ctx, x, 0, 1, Math.max(0, y - 20), '#c4a46a');
        ctx.drawImage(A.bell, x - 10, y - 18 + Math.round(Math.sin(state.time * 0.9) * 1.5));
      },
    });
  }
}

// ---------- the diver and the orca, drawn ----------

const GEAR_INK = {
  fin: '#2f8a6a',
  finL: '#56b890',
  strap: '#3a3f48',
  glass: '#7ad0f0',
  glassL: '#e8faff',
  snorkel: '#e8a43a',
  brass: '#c98a2e',
  brassL: '#f2c46a',
  brassD: '#8a5a1e',
  port: '#3a6a8a',
  portL: '#bfe8ff',
  lantern: '#4a5560',
  glow: '#5ff0d8',
};
const KICK = [0, 1, 0, -1];

// The player's colours and the diving gear they have on, which every swimming and riding pose is drawn from.
function diverLook() {
  const look = player.look;
  const coat = look.coat;
  const tun = coat ? coat.body : look.tunic;
  const pants = look.pants || '#4b3a2a';
  return {
    look,
    sk: look.skin || PAL.skin,
    hair: look.hair,
    // the nearest of the four shapes these poses draw (js/art/hero.js)
    style: look.diveHair || look.hairStyle,
    tun,
    tunD: coat ? coat.dark : shade(tun, -0.25),
    collar: coat ? coat.trim : look.collar,
    pants,
    farPants: shade(pants, -0.2),
    boots: '#33241a',
    belt: '#5a3a1e',
    fins: has('swimFins'),
    helmet: has('divingHelmet'),
    mask: has('divingMask') && !has('divingHelmet'),
    lantern: has('glowLantern'),
  };
}
const diverKey = (c) =>
  `${c.look.key || c.look.id}|${c.look.coat?.id || ''}|${!!c.look.pack}|${+c.fins}${+c.helmet}${+c.mask}${+c.lantern}`;

function limb(g, pts, color) {
  for (let i = 1; i < pts.length; i++) line(g, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], color, 2);
}
function handAt(g, c, pts) {
  const [x, y] = pts[pts.length - 1];
  rect(g, x - 1, y - 1, 2, 2, c.sk);
}
// A boot at the end of a leg, or a swim fin carrying on the way the leg points.
function footAt(g, c, pts, far = false) {
  const [x, y] = pts[pts.length - 1];
  const [x0, y0] = pts[pts.length - 2];
  const len = Math.hypot(x - x0, y - y0) || 1;
  const dx = (x - x0) / len;
  const dy = (y - y0) / len;
  if (!c.fins) return rect(g, x - 1, y - 1, 2, 2, far ? shade(c.boots, -0.2) : c.boots);
  line(g, x, y, x + dx * 4, y + dy * 4, far ? shade(GEAR_INK.fin, -0.25) : GEAR_INK.fin, 2);
  px(g, Math.round(x + dx * 2) - (dx < 0 ? 1 : 0), Math.round(y + dy * 2) - (dy < 0 ? 1 : 0), GEAR_INK.finL);
}
function lanternAt(g, x, y) {
  rect(g, x, y, 2, 3, GEAR_INK.lantern);
  rect(g, x, y + 1, 2, 1, GEAR_INK.glow);
}

// Heads: in profile facing right, seen from behind (heading up the screen), and from the front (heading down it).
// Each sits in a box 7 (profile) or 6 wide and 6 high from (x, y).
function headSide(g, c, x, y) {
  rect(g, x + 1, y + 1, 5, 5, c.sk);
  rect(g, x, y + 2, 7, 3, c.sk);
  px(g, x + 7, y + 3, c.sk);
  if (c.helmet) {
    rect(g, x - 2, y + 1, 1, 5, GEAR_INK.brassD);
    ellipse(g, x + 3, y + 3, 4.5, 4, GEAR_INK.brass);
    ellipse(g, x + 1, y + 1, 1.5, 1, GEAR_INK.brassL);
    ellipse(g, x + 5, y + 3.5, 1.6, 1.8, GEAR_INK.port);
    px(g, x + 4, y + 3, GEAR_INK.portL);
    return;
  }
  if (c.style === 'bald' || c.style === 'helmet') rect(g, x, y + 2, 2, 2, c.hair);
  else {
    rect(g, x, y, 5, 2, c.hair);
    rect(g, x, y, 2, 4, c.hair);
  }
  if (c.style === 'long') rect(g, x - 5, y + 1, 6, 2, c.hair);
  if (c.style === 'braids') {
    rect(g, x - 6, y + 1, 7, 1, c.hair);
    px(g, x - 7, y + 1, PAL.gold);
  }
  px(g, x + 5, y + 3, EYE);
  if (c.mask) {
    rect(g, x, y + 2, 4, 1, GEAR_INK.strap);
    rect(g, x + 4, y + 2, 3, 2, GEAR_INK.glass);
    px(g, x + 5, y + 2, GEAR_INK.glassL);
    rect(g, x + 2, y - 2, 1, 4, GEAR_INK.snorkel);
  }
}

function headBack(g, c, x, y) {
  rect(g, x, y + 1, 6, 5, c.sk);
  rect(g, x + 1, y, 4, 6, c.sk);
  if (c.helmet) {
    ellipse(g, x + 2.5, y + 3, 4, 4, GEAR_INK.brass);
    rect(g, x + 1, y, 2, 1, GEAR_INK.brassL);
    rect(g, x - 1, y + 6, 8, 1, GEAR_INK.brassD);
    return;
  }
  if (c.style === 'bald' || c.style === 'helmet') rect(g, x, y + 3, 6, 2, c.hair);
  else {
    rect(g, x, y + 1, 6, 5, c.hair);
    rect(g, x + 1, y, 4, 6, c.hair);
    px(g, x - 1, y + 3, c.sk);
    px(g, x + 6, y + 3, c.sk);
  }
  if (c.style === 'long') rect(g, x, y + 5, 6, 4, c.hair);
  if (c.style === 'braids') {
    for (const bx of [x + 1, x + 4]) {
      rect(g, bx, y + 6, 1, 4, c.hair);
      px(g, bx, y + 10, PAL.gold);
    }
  }
  if (c.mask) {
    rect(g, x, y + 3, 6, 1, GEAR_INK.strap);
    rect(g, x + 5, y - 2, 1, 4, GEAR_INK.snorkel);
  }
}

function headFront(g, c, x, y) {
  if (c.style === 'long' && !c.helmet) rect(g, x, y - 3, 6, 4, c.hair);
  if (c.style === 'braids' && !c.helmet) {
    for (const bx of [x + 1, x + 4]) {
      rect(g, bx, y - 4, 1, 4, c.hair);
      px(g, bx, y - 5, PAL.gold);
    }
  }
  rect(g, x, y + 1, 6, 5, c.sk);
  rect(g, x + 1, y, 4, 6, c.sk);
  if (c.helmet) {
    rect(g, x - 1, y - 1, 8, 1, GEAR_INK.brassD);
    ellipse(g, x + 2.5, y + 2.5, 4, 4, GEAR_INK.brass);
    rect(g, x + 1, y, 2, 1, GEAR_INK.brassL);
    ellipse(g, x + 2.5, y + 4, 2, 1.3, GEAR_INK.port);
    px(g, x + 1, y + 3, GEAR_INK.portL);
    return;
  }
  if (c.style === 'bald' || c.style === 'helmet') {
    rect(g, x, y + 1, 1, 2, c.hair);
    rect(g, x + 5, y + 1, 1, 2, c.hair);
  } else {
    rect(g, x, y + 1, 6, 2, c.hair);
    rect(g, x + 1, y, 4, 1, c.hair);
    px(g, x, y + 3, c.hair);
    px(g, x + 5, y + 3, c.hair);
  }
  px(g, x + 1, y + 3, EYE);
  px(g, x + 4, y + 3, EYE);
  if (c.mask) {
    rect(g, x, y + 3, 6, 2, GEAR_INK.glass);
    px(g, x + 1, y + 3, GEAR_INK.glassL);
    rect(g, x + 6, y - 1, 1, 4, GEAR_INK.snorkel);
  }
}

// Breaststroke, four frames: a glide with the arms out front, the pull, arms tucked in and knees drawn up, then the kick.
// In profile (facing right) the diver lies flat, head to the right.
const SIDE_ARMS = [
  [
    [22, 9],
    [33, 10],
  ],
  [
    [22, 9],
    [25, 14],
  ],
  [
    [22, 9],
    [24, 12],
    [27, 11],
  ],
  [
    [22, 9],
    [30, 11],
  ],
];
const SIDE_LEGS = [
  [
    [14, 9],
    [5, 10],
  ],
  [
    [14, 9],
    [5, 10],
  ],
  [
    [14, 9],
    [10, 12],
    [6, 9],
  ],
  [
    [14, 9],
    [5, 13],
  ],
];
const SIDE_FAR_LEGS = [
  [
    [14, 7],
    [5, 7],
  ],
  [
    [14, 7],
    [5, 7],
  ],
  [
    [14, 7],
    [10, 10],
    [6, 6],
  ],
  [
    [14, 7],
    [5, 4],
  ],
];
function swimSide(c, f) {
  return sprite(36, 16, (g) => {
    const farArm = SIDE_ARMS[f].map(([x, y]) => [x, y - 2]);
    limb(g, farArm, shade(c.tunD, -0.25));
    handAt(g, c, farArm);
    limb(g, SIDE_FAR_LEGS[f], c.farPants);
    footAt(g, c, SIDE_FAR_LEGS[f], true);
    limb(g, SIDE_LEGS[f], c.pants);
    footAt(g, c, SIDE_LEGS[f]);
    rect(g, 14, 6, 9, 5, c.tun);
    rect(g, 14, 10, 9, 1, c.tunD);
    rect(g, 15, 6, 1, 5, c.belt);
    if (c.collar) rect(g, 22, 6, 1, 5, c.collar);
    if (c.look.pack) {
      rect(g, 16, 4, 5, 2, PACK);
      rect(g, 16, 4, 5, 1, PACK_D);
    }
    if (c.lantern) lanternAt(g, 16, 11);
    headSide(g, c, 23, 4);
    limb(g, SIDE_ARMS[f], c.tunD);
    handAt(g, c, SIDE_ARMS[f]);
  });
}

// Seen from above with the head up the screen; heading down, the body is flipped and the face drawn on the right way up.
const VERT_ARMS = [
  [
    [
      [6, 10],
      [8, 1],
    ],
    [
      [14, 10],
      [12, 1],
    ],
  ],
  [
    [
      [6, 10],
      [1, 6],
    ],
    [
      [14, 10],
      [19, 6],
    ],
  ],
  [
    [
      [6, 10],
      [2, 11],
      [6, 7],
    ],
    [
      [14, 10],
      [18, 11],
      [14, 7],
    ],
  ],
  [
    [
      [6, 10],
      [4, 3],
    ],
    [
      [14, 10],
      [16, 3],
    ],
  ],
];
const VERT_LEGS = [
  [
    [
      [8, 17],
      [8, 25],
    ],
    [
      [12, 17],
      [12, 25],
    ],
  ],
  [
    [
      [8, 17],
      [8, 25],
    ],
    [
      [12, 17],
      [12, 25],
    ],
  ],
  [
    [
      [8, 17],
      [4, 21],
      [7, 25],
    ],
    [
      [12, 17],
      [16, 21],
      [13, 25],
    ],
  ],
  [
    [
      [8, 17],
      [4, 25],
    ],
    [
      [12, 17],
      [16, 25],
    ],
  ],
];
function swimVert(c, f, down) {
  const H = 30;
  return sprite(20, H, (g) => {
    if (down) g.setTransform(1, 0, 0, -1, 0, H);
    for (const l of VERT_LEGS[f]) {
      limb(g, l, c.pants);
      footAt(g, c, l);
    }
    rect(g, 6, 9, 8, 8, c.tun);
    rect(g, 13, 9, 1, 8, c.tunD);
    if (c.collar) rect(g, 6, 9, 8, 1, c.collar);
    rect(g, 6, 15, 8, 1, c.belt);
    if (c.look.pack) {
      rect(g, 7, 10, 6, 4, PACK);
      rect(g, 7, 10, 6, 1, PACK_D);
    }
    if (c.lantern) lanternAt(g, 14, 13);
    if (!down) headBack(g, c, 7, 2);
    for (const a of VERT_ARMS[f]) {
      limb(g, a, c.tunD);
      handAt(g, c, a);
    }
    if (down) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      headFront(g, c, 7, 21);
    }
  });
}

// The diver along the orca's back behind the dorsal fin, both hands on it: side on, lying along the slope of its
// back from their seat `S` forward to `B` below the fin (so on a diagonal tilted with it), the head kept upright,
// and gripping the fin at `G`. Laid out as if gripping at (40, 7) on a back sloping 3.5px up over 17px; drawn on a
// W x H canvas in the orca sprite's coordinates, facing right. Gives the sprite and where the head is on it.
function riderSide(c, f, W, H, G, S, B) {
  const k = KICK[f >> 1];
  const turn = Math.atan2(B[1] - S[1], B[0] - S[0]) - Math.atan2(-3.5, 17);
  const cs = Math.cos(turn);
  const sn = Math.sin(turn);
  const M = ([x, y]) => [G[0] + (x - 40) * cs - (y - 7) * sn, G[1] + (x - 40) * sn + (y - 7) * cs];
  const head = M([34.5, 8]);
  const img = sprite(W, H, (g) => {
    const farLeg = [
      [23, 12],
      [14, 16 - k],
    ].map(M);
    const nearLeg = [
      [23, 14],
      [14, 18 + k],
    ].map(M);
    const farArm = [
      [30, 9],
      [40, 6],
    ].map(M);
    const nearArm = [
      [30, 11],
      [36, 10],
      [40, 8],
    ].map(M);
    const seg = (a, b, color, t) => line(g, ...M(a), ...M(b), color, t);
    limb(g, farLeg, c.farPants);
    footAt(g, c, farLeg, true);
    limb(g, nearLeg, c.pants);
    footAt(g, c, nearLeg);
    limb(g, farArm, shade(c.tunD, -0.25));
    handAt(g, c, farArm);
    seg([23, 13], [30, 10], c.tun, 4);
    seg([22, 14], [29, 11], c.tunD);
    seg([24, 11], [24, 14], c.belt);
    if (c.collar) seg([30, 8], [30, 11], c.collar);
    if (c.look.pack) seg([25, 10], [28, 8], PACK, 2);
    if (c.lantern) lanternAt(g, ...M([25, 15]).map(Math.round));
    headSide(g, c, Math.round(head[0] - 3.5), Math.round(head[1] - 3));
    limb(g, nearArm, c.tunD);
    handAt(g, c, nearArm);
  });
  return { img, head };
}

// From above, heading down the screen (face first) or up it; laid out as if gripping the fin at (20, 29) going down
// and (20, 32) going up.
function riderTop(c, f, down, W, H, G) {
  const k = KICK[f >> 1];
  const [dx, dy] = [Math.round(G[0]) - 20, Math.round(G[1]) - (down ? 29 : 32)];
  const img = sprite(W, H, (g) => {
    g.translate(dx, dy);
    if (down) {
      for (const [x, s] of [
        [18, 1],
        [22, -1],
      ]) {
        const leg = [
          [x, 16],
          [x, 11 + k * s],
        ];
        limb(g, leg, c.pants);
        footAt(g, c, leg);
      }
      rect(g, 16, 16, 8, 7, c.tun);
      rect(g, 23, 16, 1, 7, c.tunD);
      rect(g, 16, 17, 8, 1, c.belt);
      if (c.collar) rect(g, 16, 22, 8, 1, c.collar);
      if (c.look.pack) rect(g, 17, 18, 6, 3, PACK);
      if (c.lantern) lanternAt(g, 24, 17);
      for (const arm of [
        [
          [17, 22],
          [17, 26],
          [19, 29],
        ],
        [
          [23, 22],
          [23, 26],
          [21, 29],
        ],
      ]) {
        limb(g, arm, c.tunD);
        handAt(g, c, arm);
      }
      headFront(g, c, 17, 23);
      return;
    }
    for (const [x, s] of [
      [18, 1],
      [22, -1],
    ]) {
      const leg = [
        [x, 45],
        [x, 51 + k * s],
      ];
      limb(g, leg, c.pants);
      footAt(g, c, leg);
    }
    rect(g, 16, 39, 8, 7, c.tun);
    rect(g, 23, 39, 1, 7, c.tunD);
    if (c.collar) rect(g, 16, 39, 8, 1, c.collar);
    rect(g, 16, 44, 8, 1, c.belt);
    if (c.look.pack) {
      rect(g, 17, 40, 6, 4, PACK);
      rect(g, 17, 40, 6, 1, PACK_D);
    }
    if (c.lantern) lanternAt(g, 24, 42);
    for (const arm of [
      [
        [17, 40],
        [17, 36],
        [19, 32],
      ],
      [
        [23, 40],
        [23, 36],
        [21, 32],
      ],
    ]) {
      limb(g, arm, c.tunD);
      handAt(g, c, arm);
    }
    headBack(g, c, 17, 33);
  });
  return { img, head: [dx + 20, dy + (down ? 26 : 36)] };
}

const swimCache = new Map();
function swimSprite(dir, f) {
  const c = diverLook();
  const key = `${diverKey(c)}|${dir}|${f}`;
  let s = swimCache.get(key);
  if (!s) {
    s = dir === 'left' || dir === 'right' ? swimSide(c, f) : swimVert(c, f, dir === 'down');
    if (dir === 'left') s = mirror(s);
    swimCache.set(key, s);
  }
  return s;
}

// The orca heading `dir` with the diver on its back: the sprite, the spot on it over the orca's position, and
// where the diver's head is. Heading down the screen the fin is nearer than the diver, so it's drawn over them.
const rideCache = new Map();
function rideSprite(dir, f) {
  const c = diverLook();
  const look = pal.m.look;
  const key = `${diverKey(c)}|${look.seed}|${look.role}|${dir}|${f}`;
  let s = rideCache.get(key);
  if (!s) {
    const right = orcaMirror(dir) ?? dir;
    const ahead = orcaAhead(right);
    const v = orcaView(look, right, ORCA_DEEP_LEN, ahead);
    const fr = v.frame(f);
    const [gx, gz] = orcaGrip(look);
    const top = (x, z = 0) => v.at(f, x, 0, orcaGirth(x)[0] + z);
    const G = top(gx, gz);
    const r = orcaUpright(right)
      ? riderTop(c, f, ahead, v.W, v.H, G)
      : riderSide(c, f, v.W, v.H, G, top(0.62), top(gx));
    let img = makeCanvas(v.W, v.H);
    const g = img.getContext('2d');
    g.drawImage(fr.img, 0, 0);
    g.drawImage(r.img, 0, 0);
    if (ahead) g.drawImage(fr.over, 0, 0);
    let { ax } = v;
    let [hx] = r.head;
    if (right !== dir) {
      img = mirror(img);
      ax = v.W - ax;
      hx = v.W - hx;
    }
    s = { img, ax, ay: v.ay, head: [hx, r.head[1]] };
    rideCache.set(key, s);
  }
  return s;
}

// The diver's sprite this frame, where it sits against their feet, and where their head and the top of it are.
function diverPose() {
  const dir = player.dir;
  const side = dir === 'left' || dir === 'right';
  const r = dir === 'right';
  const bob = Math.round(Math.sin(state.time * 2.2) * 1.2);
  const moving = Math.hypot(deep.vx, deep.vy) > 6;
  if (deep.ride) {
    const v = Math.hypot(deep.vx, deep.vy);
    const f = Math.floor(state.time * (v > RIDE_SPEED * 1.3 ? 28 : moving ? 16 : 6)) % ORCA_FRAMES;
    const s = rideSprite(pal.dir, f);
    const dx = -Math.round(s.ax);
    const dy = -Math.round(s.ay) + bob;
    return { img: s.img, dx, dy, head: [s.head[0] + dx, s.head[1] + dy], top: s.head[1] + dy - 9 };
  }
  const f = moving ? player.frame : Math.floor(state.time * 1.5) % 4;
  if (side) return { img: swimSprite(dir, f), dx: -18, dy: -16 + bob, head: [r ? 8 : -9, -9 + bob], top: -16 + bob };
  return {
    img: swimSprite(dir, f),
    dx: -10,
    dy: -25 + bob,
    head: [0, (dir === 'down' ? -1 : -20) + bob],
    top: -25 + bob,
  };
}

export const diverTop = () => [player.x, player.y + diverPose().top];
const diverHead = () => {
  const {
    head: [hx, hy],
  } = diverPose();
  return [player.x + hx, player.y + hy];
};

function drawDiver(cx, cy) {
  const p = diverPose();
  ctx.drawImage(p.img, Math.round(player.x + p.dx - cx), Math.round(player.y + p.dy - cy));
}

// An orca swimming free down here, heading `dir`, its position at (x, y).
function drawOrcaDeep(look, dir, f, x, y, cx, cy) {
  const v = orcaView(look, dir);
  ctx.drawImage(v.frame(f).img, Math.round(x - v.ax - cx), Math.round(y - v.ay - cy));
}

function drawPalDeep(cx, cy) {
  const f = Math.floor(state.time * 8) % ORCA_FRAMES;
  drawOrcaDeep(pal.m.look, pal.dir, f, pal.x, pal.y + Math.round(Math.sin(state.time * 1.5) * 2), cx, cy);
}

function drawBubbles(cx, cy) {
  for (const b of deep.bubbles) {
    if (b.t < 0) continue;
    const x = Math.round(b.x - cx);
    const y = Math.round(b.y - cy);
    ctx.globalAlpha = 0.75 * (1 - b.t / 2.2);
    if (b.r > 1) {
      ellipse(ctx, x, y, 1.5, 1.5, '#bfe8ff');
      px(ctx, x - 1, y - 1, '#ffffff');
    } else rect(ctx, x, y, 1, 1, '#e8faff');
  }
  ctx.globalAlpha = 1;
}

// The whole world pass while underwater; drawNight darkens it after, cutting holes for the lights below.
export function drawDeep(cx, cy) {
  drawSeabed(cx, cy);
  drawCaustics(cx, cy);
  drawHullShadow(cx, cy);
  const items = [];
  lifeItems(cx, cy, items);
  bedItems(cx, cy, items);
  sceneryItems(cx, cy, items);
  if (pal.shown && !deep.ride) items.push({ y: pal.y, draw: () => drawPalDeep(cx, cy) });
  items.push({ y: player.y, draw: () => drawDiver(cx, cy) });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
  drawBubbles(cx, cy);
  ctx.fillStyle = 'rgba(18,84,150,0.16)';
  ctx.fillRect(0, 0, viewer.w, viewer.h);
  drawLightRays(cx);
  drawMotes(cx, cy);
  // without a mask everything's a blur
  if (!gearZone()) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 0.35;
    ctx.drawImage(buffer, 0, 0, viewer.w, viewer.h, 1, 0, viewer.w, viewer.h);
    ctx.drawImage(buffer, 0, 0, viewer.w, viewer.h, -1, 1, viewer.w, viewer.h);
    ctx.restore();
  }
  return { visible: [], skyBaby: null };
}

// The lights that cut through the dark down here: the glow lantern (or what little the diver can make out without
// one), the bell's lamp, glowing jellies and the pearl in the trench.
export function deepLights() {
  const [hx, hy] = diverHead();
  const out = [
    has('glowLantern')
      ? { x: hx, y: hy + 2, r: 84, k: 1, glow: 22, color: '#6ff0e0' }
      : { x: hx, y: hy, r: 30, k: 0.55 },
  ];
  if (deep.bell) out.push({ x: deep.bell.x, y: deep.bell.y - 10, r: 64, k: 0.95, glow: 20, color: '#ffd27a' });
  for (const j of seaLife.jellies) {
    if (!onScreen(j.x, j.y, cam.x, cam.y)) continue;
    for (const m of j.members) out.push({ x: j.x + m.ox, y: j.y + m.oy, r: 12, k: 0.7, glow: 6, color: j.tint });
  }
  const t = seabed().trench;
  if (!t.taken && onScreen(t.x, t.y, cam.x, cam.y, 60))
    out.push({ x: t.x, y: t.y - 6, r: 46, k: 0.9, glow: 16, color: '#9fc0ff' });
  return out;
}

// Air left, as a row of bubbles just under the clock: one for every five seconds, drawn over the dark.
export function drawDeepHud() {
  if (!deep.on || state.fade) return;
  const max = airMax();
  const n = Math.ceil(max / 5);
  const left = Math.ceil(deep.air / 5);
  const r = clockEl.getBoundingClientRect();
  const x0 = Math.round((r.left + r.right) / 2 / viewer.zoom - (n * 6 - 2) / 2);
  const y = Math.ceil(r.bottom / viewer.zoom) + 4;
  const low = deep.air < max * 0.3 && !inBell();
  const blink = low && Math.floor(state.time * 4) % 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 6 + 2;
    if (i >= left) {
      ctx.globalAlpha = 0.3;
      ellipse(ctx, x, y, 2, 2, '#5a7a90');
      ctx.globalAlpha = 1;
      continue;
    }
    ellipse(ctx, x, y, 2, 2, blink ? '#ffb0a0' : '#e8faff');
    ellipse(ctx, x, y, 1, 1, blink ? '#ff5a4a' : '#7ac8f0');
    px(ctx, x - 1, y - 1, '#ffffff');
  }
}

// ---------- saving ----------

export function saveDeep() {
  const b = seabed();
  return {
    pal: { friend: pal.friend, fed: pal.fed, look: [pal.m.look.seed, pal.m.look.role] },
    found: { ...deep.found },
    clams: b.clams.flatMap((c, i) => (c.day > -99 ? [[i, +c.day.toFixed(2)]] : [])),
    shells: b.shells.flatMap((s, i) => (s.day === state.dayCount ? [i] : [])),
    chests: b.chests.flatMap((c, i) => (c.opened ? [i] : [])),
    trench: b.trench.taken,
  };
}

export function restoreDeep(s) {
  if (!s) return;
  const { look, ...rest } = s.pal || {};
  Object.assign(pal, rest);
  pal.m.look = orcaLook(...(look || PAL_LOOK));
  Object.assign(deep.found, s.found);
  const b = seabed();
  for (const [i, day] of s.clams || []) if (b.clams[i]) b.clams[i].day = day;
  for (const i of s.shells || []) if (b.shells[i]) b.shells[i].day = state.dayCount;
  for (const i of s.chests || []) if (b.chests[i]) b.chests[i].opened = true;
  b.trench.taken = !!s.trench;
}
