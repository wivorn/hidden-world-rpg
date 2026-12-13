// ---------- pirates ----------

import {
  ARROW_MIN,
  CHAR_LIFT,
  FACING_DIR,
  HARBOUR_BOX,
  MAP_H,
  MAP_W,
  PAL,
  SPR,
  Sfx,
  TILE,
  aloft,
  bag,
  blocked,
  bowTier,
  bubbleLayer,
  burst,
  carrying,
  charImg,
  charSprite,
  coinWords,
  ctx,
  deckPos,
  deep,
  drawCellularFlame,
  drawEmote,
  drawIceBlock,
  drawObject,
  drawPower,
  drawShaft,
  drawSnores,
  drawSwimmer,
  drops,
  dust,
  earshot,
  ellipse,
  faceToward,
  flightBob,
  give,
  groundAt,
  hash,
  held,
  hullsMeet,
  inland,
  isReef,
  isWet,
  itemName,
  makeCanvas,
  mulberry32,
  muse,
  onScreen,
  particles,
  pay,
  pixelsOf,
  player,
  popIcon,
  primary,
  px,
  raiseBubble,
  rand,
  rect,
  renderInventory,
  seaDepth,
  seaDist,
  seaSplash,
  shipAngle,
  shipBlocked,
  shipBox,
  shipBoxes,
  shipObj,
  spawnDrop,
  startHop,
  state,
  stats,
  steerShip,
  tileAt,
  toast,
  viewer,
  wetAt,
  worldScale,
} from '../game.js';

// A few black-sailed longships out on the open sea. Their crews shoot at a passing ship or a low-flying dragon, and
// every arrow that finds the player knocks something out of the pack. Shoot the whole crew down and the ship can be
// boarded and its chest opened; a full beam of dragon breath sends it to the bottom instead, chest and all, for a
// diver to find. A beaten, looted or sunk ship is back at sea with a fresh crew a few days later, and word of it
// brings another ship out to join them, up to PIRATE_MAX.

const PIRATE_N = 4;
const PIRATE_MAX = 6;
const PIRATE_RETURN = 3;
const HARBOUR_MID = [((HARBOUR_BOX[0] + HARBOUR_BOX[2]) / 2) * TILE, ((HARBOUR_BOX[1] + HARBOUR_BOX[3]) / 2) * TILE];
// far enough out to be open sea, near enough that a diver in a helmet can reach a wreck
const PIRATE_DEPTH = [10, 22];
const PIRATE_APART = 1400;
const PIRATE_SIGHT = 300;
const PIRATE_RANGE = 210;
// how far off they like to stand from what they're shooting at, circling it broadside on
const PIRATE_KEEP = 130;
const PIRATE_SPEED = 55;
// past this far from their own waters they give up the chase and turn for home
const PIRATE_LEASH = 700;
const PIRATE_ARROW_SPEED = 170;
const PIRATE_HIT = 12;
const PIRATE_SINK_TIME = 3.5;
const BOARD_REACH = 32;
const CASTAWAY_LIFE = 16;
// how far a pirate swims from his ship before he speaks up
const CLEAR_OF_WRECK = 120;
// Seconds a pirate lies knocked out (or lulled to sleep) before he gets back up, and how long getting up takes.
const PIRATE_WAKE = 20;
const PIRATE_SLEEP = 15;
const PIRATE_RISE = 0.4;
// Frost locks a ship and her crew in ice for PIRATE_ICE seconds. Each water tap fills her hull by FLOOD_HIT, the
// crew bailing it out at FLOOD_BAIL a second; FLOOD_HITS taps in a row, or a water beam, and she floods and sinks
// over FLOOD_TIME seconds (FLOOD_FAST for the beam). FLOOD_DROP is how far she settles in the water full.
const PIRATE_ICE = 12;
const FLOOD_HIT = 0.22;
const FLOOD_HITS = 3;
const FLOOD_BAIL = 0.02;
const FLOOD_TIME = 5;
const FLOOD_FAST = 2.5;
const FLOOD_DROP = 9;
// Fire and lightning set a ship alight instead of sinking it outright: the flames spread out across it from every
// spot the breath touched, FIRE_SPREAD px a second, and it goes down once it's burnt through. A plasma blast only
// feeds a blaze that's already going, and a plasma beam cuts her clean in half instead (see cutPirate).
const FIERY = new Set(['fire', 'plasma', 'lightning', 'thunder']);
const FIRE_SPREAD = 22;
const FIRE_MIN = 3.5;
const FIRE_MAX = 9;
const STORM_SPARKS = 5;
// how far from amidships a beam can cut her, as a share of her length; any further out and it's still cut nearer
// the middle, so neither half is a sliver
const CUT_MID = 0.2;
// how near a dragon has to pass over a pirate to swoop down and snatch him off the deck
const SNATCH_REACH = 34;
// how near a dragon has to be over a wreck's flotsam for the rider to jump off and dive for it
const WRECK_REACH = 40;
const SWIM_BACK = 32;
// Farthest a dropped pirate will swim back through the sea (in px of water route); drop him farther out or behind a
// big island and he gives up on his ship instead.
const SWIM_BACK_MAX = 1400;
const SWIM_A_STAR_LIMIT = 12000;
const SWIM_DIRS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];
const PIRATE_LOOT = ['gold', 'ruby', 'emerald', 'goblet', 'pearl'];

const PIRATE_LOOKS = [
  {
    id: 'pirate1',
    hair: '#2a1a10',
    hairStyle: 'short',
    beard: '#2a1a10',
    tunic: '#a8322a',
    pants: '#2a2630',
    kerchief: '#1e1c22',
  },
  {
    id: 'pirate2',
    hair: '#6a4020',
    hairStyle: 'long',
    tunic: '#2e2c34',
    pants: '#5a3a22',
    kerchief: '#c8402e',
    collar: '#d8d2c4',
  },
  {
    id: 'pirate3',
    hair: '#a8a094',
    hairStyle: 'bald',
    beard: '#a8a094',
    tunic: '#5a4a6e',
    pants: '#2a2630',
    collar: '#c9ae84',
  },
  { id: 'pirate4', hair: '#c46a2a', hairStyle: 'braids', tunic: '#3a5a4a', pants: '#2a2630', kerchief: '#e8c860' },
];

// Where the crew and the chest stand on deck, in px along the keel from amidships.
const CREW_SPOTS = { 2: [-20, 10], 3: [-30, -8, 14] };
const CHEST_SPOT = 32;
const KEEL = {
  right: [1, 0],
  left: [1, 0],
  down: [0, 0.45],
  up: [0, 0.45],
  ne: [0.8, -0.45],
  sw: [0.8, -0.45],
  nw: [0.8, 0.45],
  se: [0.8, 0.45],
  ene: [0.92, -0.22],
  wsw: [0.92, -0.22],
  ese: [0.92, 0.22],
  wnw: [0.92, 0.22],
  nne: [0.42, -0.42],
  ssw: [0.42, -0.42],
  sse: [0.42, 0.42],
  nnw: [0.42, 0.42],
};

// What a crew shouts as their ship burns or floods on deck, and once they've swum clear of her.
const PIRATE_SAYS = {
  fire: [
    "Arrr! She's alight!",
    "Shiver me timbers, she's burnin'!",
    'Fetch the buckets, ye bilge rats!',
    'Save the rum! SAVE THE RUM!',
    "Blow me down, a fire-breathin' beastie!",
    'Avast! Douse it, ye scallywags!',
    "Me beard's smokin'!",
    "Hot! Hot! Hot as a cannon's belly!",
    'Who left the lantern by the powder kegs?!',
    'Me parrot! Somebody grab me parrot!',
  ],
  flood: [
    "We be takin' on water!",
    'Bail, ye dogs, BAIL!',
    'Plug the holes with yer hats!',
    "Me boots be full o' sea!",
    'Who brought a sponge?!',
    "She's springin' leaks, cap'n!",
    "Arrr, me rum's gone all salty!",
    'Fetch a bigger bucket!',
  ],
  swim: [
    'Me ship! Me beautiful ship!',
    'Curse ye, landlubber!',
    'Glub... arrr... glub!',
    "Ye'll walk the plank fer this!",
    'Which way be land, mateys?',
    "I be needin' a new hat...",
    "Down to Davy Jones' locker she goes...",
    'Thar be sharks in these waters, aye?',
  ],
};
const PIRATE_VOICE = 165;
// most pirate bubbles up at once, so a whole crew shouting doesn't bury the screen
const TALK_MAX = 3;

const HIT_SAYS = [
  'Ow! There goes my {item}!',
  'They shot the {item} clean out of my pack!',
  'Hey! That was my {item}!',
  'Not the {item}! Keep your distance from them...',
];

export const pirates = [];
const pirateArrows = [];
export const castaways = [];
// pirate chests a dragon has carried off and dropped on dry land
const landedChests = [];
export const pirateWrecks = [];
// the days new ships are due to join the fleet
const pirateCalls = [];
// the pirate ship the player is standing on, plundering it
state.plunder = null;
// the pirate in the dragon's claws, and the ship he was snatched off
export let clutched = null;
// pirates (on deck or in the water) with a bubble up, and where each kind of line got to
const pirateTalk = [];
const sayNext = Object.fromEntries(Object.entries(PIRATE_SAYS).map(([k, v]) => [k, Math.floor(rand() * v.length)]));
let pirateSayT = 0;

function newCrew(p) {
  return Array.from({ length: p.size }, (_, k) => ({
    look: PIRATE_LOOKS[(p.i + k) % PIRATE_LOOKS.length],
    dir: 'down',
    down: false,
    fallT: 0,
    cd: 1 + k * 0.9,
    emote: null,
    emoteT: 0,
  }));
}

const pirateLoot = (wreck) => ({
  coins: wreck ? 90 + Math.floor(rand() * 80) : 40 + Math.floor(rand() * 50),
  items: [...PIRATE_LOOT].sort(() => rand() - 0.5).slice(0, wreck ? 2 : 1),
});

function launchPirate(p) {
  Object.assign(p, {
    x: p.home.x,
    y: p.home.y,
    vx: 0,
    vy: 0,
    facing: 'left',
    dir: 'left',
    state: 'sail',
    heading: rand() * Math.PI * 2,
    turnT: 0,
    sinkT: 0,
    iceT: 0,
    flood: 0,
    hits: 0,
    floodRate: 0,
    spotted: false,
    lift: 0,
    rider: null,
    fire: null,
    cut: null,
    chest: { opened: false, loot: pirateLoot(false) },
  });
  p.crew = newCrew(p);
}

// Placed on first use rather than at load, once main.js has defined the ship helpers this needs.
let piratesPlaced = false;

function initPirates() {
  if (piratesPlaced) return;
  piratesPlaced = true;
  const rng = mulberry32(31);
  for (let tries = 0; pirates.length < PIRATE_N && tries < 20000; tries++) {
    const home = pirateWaters(rng, PIRATE_APART);
    if (home) addPirate(home, 2 + Math.floor(rng() * 2), rng);
  }
}

// A spot of open sea for a pirate ship to call home, well out from the harbour and apart from the others.
function pirateWaters(rng, apart) {
  const x = (2 + rng() * (MAP_W - 4)) * TILE;
  const y = (6 + rng() * (MAP_H - 8)) * TILE;
  const d = seaDepth(x, y);
  if (d < PIRATE_DEPTH[0] || d > PIRATE_DEPTH[1] || Math.hypot(x - HARBOUR_MID[0], y - HARBOUR_MID[1]) < 1500)
    return null;
  if (pirates.some((p) => Math.hypot(p.home.x - x, p.home.y - y) < apart) || shipBlocked('left', x, y)) return null;
  return { x, y };
}

// Wrecks know their ship by `i`, so it's never handed out twice, even once a ship is taken off a level.
let pirateIds = 0;

export function addPirate(home, size, rng = rand) {
  const p = { key: 'pirateShip', i: pirateIds++, home, size, phase: rng() * 6, circle: rng() < 0.5 ? -1 : 1, day: -1 };
  launchPirate(p);
  pirates.push(p);
  return p;
}

// Every ship the player beats brings word to the others, and in a few days another sails out to join them.
function callPirates() {
  if (state.level) return; // not in the level editor (js/dev/level.js)
  if (pirates.length + pirateCalls.length < PIRATE_MAX) pirateCalls.push(state.dayCount + PIRATE_RETURN);
}

// A ship that's due shows up somewhere out of the player's sight, so never pops into being in front of them.
function answerCalls() {
  const due = pirateCalls.findIndex((d) => state.dayCount >= d);
  if (due < 0) return;
  for (let tries = 0; tries < 50; tries++) {
    const home = pirateWaters(rand, PIRATE_APART * 0.7);
    if (!home || Math.hypot(home.x - player.x, home.y - player.y) < 1200) continue;
    addPirate(home, 2 + Math.floor(rand() * 2));
    pirateCalls.splice(due, 1);
    return;
  }
}

const afloat = (p) =>
  p.state === 'sail' || p.state === 'beaten' || p.state === 'looted' || p.state === 'burning' || p.state === 'flooding';
// Off the deck: `gone` over the side for good, `taken` by a dragon and swimming back.
const onDeck = (c) => !c.gone && !c.taken;
const standing = (p) => p.crew.filter((c) => onDeck(c) && !c.down);

function onHull(p, x, y, m = 0) {
  return shipBoxes(p.facing, p.x, p.y).some(([x0, y0, x1, y1]) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m);
}

// The hulls of the other pirate ships, for shipBlocked.
export const pirateHulls = (self) =>
  pirates.filter((p) => p !== self && afloat(p)).flatMap((p) => shipBoxes(p.facing, p.x, p.y));

function hullGap(a, b) {
  let best = Infinity;
  for (const p of a) {
    for (const q of b) {
      const dx = Math.max(p[0] - q[2], q[0] - p[2], 0);
      const dy = Math.max(p[1] - q[3], q[1] - p[3], 0);
      best = Math.min(best, Math.hypot(dx, dy));
    }
  }
  return best;
}

// A point on deck `t` px along the keel: world x and y, and its height above the waterline.
function deckSpot(p, t) {
  const v = SPR.pirateShip.dirs[p.facing];
  const [kx, ky] = KEEL[p.facing];
  return { x: p.x + kx * t, y: p.y, h: v.oy - v.seat[1] - ky * t };
}

const crewSpot = (p, k) => deckSpot(p, CREW_SPOTS[p.size][k]);

function pirateDeck(p) {
  const v = SPR.pirateShip.dirs[p.facing];
  return { x: p.x + v.seat[0] - v.ox, lift: v.oy - v.seat[1] - 5 };
}

// What the crews shoot at: the player's ship under sail, or their dragon flying low enough to reach.
function pirateTarget() {
  if (state.indoors || deep.on || state.hop) return null;
  if (state.sail) {
    const d = deckPos();
    return { x: d.x, y: shipObj.y, h: d.lift + 8, vx: state.sail.vx, vy: state.sail.vy, ship: true };
  }
  if (state.flight && state.flight.mode === 'fly' && !aloft())
    return { x: state.flight.x, y: state.flight.y, h: state.flight.alt + 14, vx: state.flight.vx, vy: state.flight.vy };
  return null;
}

export function updatePirates(dt) {
  initPirates();
  if (pirateSayT > 0) pirateSayT -= dt;
  answerCalls();
  if (clutched && !state.flight) letGo();
  updateLandedChests(dt);
  const tgt = pirateTarget();
  for (const p of pirates) {
    if (p.state === 'sinking') {
      sinkStep(p, dt);
      continue;
    }
    if (p.state === 'burning') {
      burnStep(p, dt);
      continue;
    }
    if (p.state === 'flooding') {
      floodStep(p, dt);
      continue;
    }
    const spent = p.state !== 'sail' || p.chest.opened;
    if (
      spent &&
      state.plunder !== p &&
      state.dayCount >= p.day + PIRATE_RETURN &&
      Math.hypot(p.home.x - player.x, p.home.y - player.y) > 900
    )
      relaunch(p);
    if (p.state === 'sunk') continue;
    if (p.flood > 0 && (p.flood -= dt * FLOOD_BAIL) <= 0) p.flood = p.hits = 0;
    const iced = p.iceT > 0;
    if (iced && !state.hop && (p.iceT -= dt) <= 0) thawPirate(p);
    else if (!iced && !state.hop)
      rouse(p, "They're back on their feet!", "They're back on their feet! Back to my own ship!");
    for (const c of p.crew) {
      if (c.down) {
        c.fallT = Math.min(1, c.fallT + dt * 3);
        // nobody gets up while he's frozen in
        if (!iced) c.downT = (c.downT || 0) + dt;
        if (c.downT >= wakeAt(c) && onDeck(c) && !state.hop) wakePirate(p, c);
      }
      if (c.emoteT > 0) c.emoteT -= dt;
    }
    if (iced) continue;
    sailPirate(p, dt, p.state === 'sail' ? tgt : null);
    if (p.state === 'sail' && tgt) crewShoot(p, dt, tgt);
  }
  updatePirateArrows(dt);
  updateCastaways(dt);
  for (const who of [...pirateTalk]) if ((who.talk.t -= dt) <= 0) hush(who);
}

// ---------- shouting ----------

// A pirate yells a line of `kind` in a bubble over his head, `at` giving where that is from moment to moment.
function pirateShout(who, kind, at) {
  if (who.talk || pirateTalk.length >= TALK_MAX) return;
  const lines = PIRATE_SAYS[kind];
  const text = lines[sayNext[kind]++ % lines.length];
  const el = document.createElement('div');
  el.className = 'bubble';
  el.textContent = text;
  bubbleLayer.appendChild(el);
  raiseBubble(el);
  el.classList.add('show');
  who.talk = { el, at, t: 2 + text.length * 0.05 };
  pirateTalk.push(who);
  const [x, y] = at();
  Sfx.babble(PIRATE_VOICE + PIRATE_LOOKS.indexOf(who.look) * 25, text, earshot(x, y));
}

function hush(who) {
  if (!who.talk) return;
  who.talk.el.remove();
  who.talk = null;
  pirateTalk.splice(pirateTalk.indexOf(who), 1);
}

const crewHead = (p, k) => () => {
  const s = crewSpot(p, k);
  return [s.x, s.y - s.h - 16];
};
const castawayHead = (c) => () => [c.x, c.y - 12];

export function drawPirateTalk(cx, cy) {
  const hide = !!state.indoors || deep.on || aloft() || worldScale() !== 1;
  for (const who of pirateTalk) {
    const { el, at } = who.talk;
    el.hidden = hide;
    if (hide) continue;
    const [x, y] = at();
    el.style.left = `${(Math.round(x) - cx) * viewer.zoom}px`;
    el.style.top = `${(Math.round(y) - cy) * viewer.zoom}px`;
  }
}

function relaunch(p) {
  const wreck = pirateWrecks.findIndex((w) => w.ship === p.i && w.chest.opened);
  if (wreck >= 0) pirateWrecks.splice(wreck, 1);
  launchPirate(p);
}

function pirateFree(p, facing, x, y) {
  if (seaDepth(x, y) < 4 || shipBlocked(facing, x, y, p)) return false;
  const mine = shipBox(shipObj.facing, shipObj.x, shipObj.y);
  return !shipBoxes(facing, x, y).some((b) => hullsMeet(b, mine));
}

function sailPirate(p, dt, tgt) {
  let want = [0, 0];
  const dist = tgt ? Math.hypot(tgt.x - p.x, tgt.y - p.y) : Infinity;
  if (p.state !== 'sail') {
    p.spotted = false;
  } else if (dist < PIRATE_SIGHT && Math.hypot(p.x - p.home.x, p.y - p.home.y) < PIRATE_LEASH) {
    if (!p.spotted) spotPlayer(p);
    const ux = (tgt.x - p.x) / (dist || 1);
    const uy = (tgt.y - p.y) / (dist || 1);
    const k = dist > PIRATE_KEEP + 30 ? 1 : dist < PIRATE_KEEP - 30 ? -0.7 : 0;
    want = [(ux * k - uy * p.circle * 0.8) * PIRATE_SPEED, (uy * k + ux * p.circle * 0.8) * PIRATE_SPEED];
    for (const c of standing(p)) faceToward(c, tgt.x - p.x, tgt.y - p.y);
  } else {
    if (tgt) p.spotted = false;
    if ((p.turnT -= dt) <= 0) {
      p.turnT = 4 + rand() * 5;
      const far = Math.hypot(p.home.x - p.x, p.home.y - p.y) > 320;
      p.heading = far ? Math.atan2(p.home.y - p.y, p.home.x - p.x) : p.heading + (rand() - 0.5) * 2;
    }
    want = [Math.cos(p.heading) * PIRATE_SPEED * 0.6, Math.sin(p.heading) * PIRATE_SPEED * 0.6];
  }
  // a man overboard: they heave to and wait for him to swim back
  if (p.crew.some((c) => c.taken && clutched?.c !== c)) want = [0, 0];
  const k = 1 - Math.exp(-dt * 0.8);
  p.vx += (want[0] - p.vx) * k;
  p.vy += (want[1] - p.vy) * k;
  const nx = p.x + p.vx * dt;
  if (pirateFree(p, p.facing, nx, p.y)) p.x = nx;
  else [p.vx, p.heading, p.circle] = [p.vx * -0.3, p.heading + Math.PI * 0.7, -p.circle];
  const ny = p.y + p.vy * dt;
  if (pirateFree(p, p.facing, p.x, ny)) p.y = ny;
  else [p.vy, p.heading] = [p.vy * -0.3, p.heading + Math.PI * 0.7];
  if (Math.hypot(p.vx, p.vy) < 14) return;
  steerShip(p, Math.atan2(p.vy, p.vx), dt, (f) => pirateFree(p, f, p.x, p.y));
}

function spotPlayer(p) {
  p.spotted = true;
  Sfx.horn(0.6 * earshot(p.x, p.y));
  for (const c of standing(p)) Object.assign(c, { emote: 'exclaim', emoteT: 1.8 });
  pirateMuse(
    stats.pirateSeen++
      ? "Black sails! Pirates, and they've seen me."
      : "Black sails... pirates! And they're reaching for their bows!",
  );
}

function pirateMuse(text) {
  if (pirateSayT > 0) return;
  pirateSayT = 4;
  muse(text);
}

function crewShoot(p, dt, tgt) {
  const d = Math.hypot(tgt.x - p.x, tgt.y - p.y);
  p.crew.forEach((c, k) => {
    if (c.down || !onDeck(c) || (c.cd -= dt) > 0 || d > PIRATE_RANGE) return;
    c.cd = 2.4 + rand() * 1.8;
    const s = crewSpot(p, k);
    const life = Math.max(0.5, Math.hypot(tgt.x - s.x, tgt.y - s.y) / PIRATE_ARROW_SPEED);
    // they lead a moving target, roughly, and don't always find it
    const miss = Math.sqrt(rand()) * 30;
    const a = rand() * Math.PI * 2;
    const tx = tgt.x + tgt.vx * life * 0.8 + Math.cos(a) * miss;
    const ty = tgt.y + tgt.vy * life * 0.8 + Math.sin(a) * miss * 0.7;
    pirateArrows.push({
      x0: s.x,
      y0: s.y,
      h0: s.h,
      x: s.x,
      y: s.y,
      h: s.h,
      tx,
      ty,
      th: tgt.h,
      t: 0,
      life,
      lob: 8 + d * 0.08,
    });
    Sfx.swish(0.4 * earshot(s.x, s.y));
  });
}

function updatePirateArrows(dt) {
  for (let i = pirateArrows.length - 1; i >= 0; i--) {
    const a = pirateArrows[i];
    a.t += dt;
    const u = Math.min(1, a.t / a.life);
    a.x = a.x0 + (a.tx - a.x0) * u;
    a.y = a.y0 + (a.ty - a.y0) * u;
    a.h = a.h0 + (a.th - a.h0) * u + a.lob * Math.sin(Math.PI * u);
    if (u < 1) continue;
    pirateArrows.splice(i, 1);
    const tgt = pirateTarget();
    if (tgt && Math.abs(tgt.h - a.th) < 24 && Math.hypot(tgt.x - a.x, tgt.y - a.y) < PIRATE_HIT) {
      arrowStruck(tgt, a);
    } else if (
      tgt?.ship &&
      shipBoxes(shipObj.facing, shipObj.x, shipObj.y).some(
        ([x0, y0, x1, y1]) => a.x > x0 && a.x < x1 && a.y > y0 && a.y < y1,
      )
    ) {
      Sfx.thunk(0.5 * earshot(a.x, a.y));
      for (let j = 0; j < 4; j++)
        particles.push({
          type: 'chip',
          x: a.x,
          y: a.y - a.h,
          vx: (rand() - 0.5) * 40,
          vy: -20 - rand() * 20,
          c: PAL.woodLight,
          life: 0,
          max: 0.35,
        });
    } else if (wetAt(a.x, a.y)) {
      seaSplash(a.x, a.y, 0.25);
    }
  }
}

// Hit: something from the pack goes flying, over the side into the sea or down off the dragon.
function arrowStruck(tgt, a) {
  Sfx.thunk();
  burst(tgt.x, tgt.y - tgt.h, ['#fff8e7', '#e2423a'], 6, 40);
  const pack = held();
  if (!pack.length) return pirateMuse("Ow! Lucky there's nothing in my pack to lose.");
  const id = pack[Math.floor(rand() * pack.length)];
  bag[id]--;
  renderInventory();
  const side = a.tx > a.x0 ? 1 : -1;
  if (tgt.ship) spawnDrop(id, tgt.x + side * 8, shipObj.y + 10, side * 20, tgt.h, 50, 20);
  else
    spawnDrop(
      id,
      state.flight.x,
      state.flight.y + 4,
      state.flight.vx * 0.3,
      state.flight.alt + 10,
      30,
      state.flight.vy * 0.3,
    );
  Object.assign(drops[drops.length - 1], { thrown: true, left: true });
  pirateSayT = 0;
  pirateMuse(HIT_SAYS[Math.floor(rand() * HIT_SAYS.length)].replace('{item}', itemName(id)));
}

// ---------- shooting back ----------

// The nearest pirate ship with a crew still standing, in bow range of the deck.
export function aimedPirate() {
  const reach = bowTier().reach + 60;
  let best = null;
  let bestD = reach;
  for (const p of pirates) {
    if (p.state !== 'sail') continue;
    const d = Math.hypot(p.x - player.x, p.y - player.y);
    if (d < bestD) [best, bestD] = [p, d];
  }
  return best;
}

// From the deck the bow turns itself to the pirates; how hard it's drawn is all the player decides.
export function shotDir() {
  const p = aimedPirate();
  if (!p) return [Math.cos(shipAngle(shipObj.facing)), Math.sin(shipAngle(shipObj.facing))];
  const [x, y] = leadPoint(p);
  const m = Math.hypot(x - player.x, y - player.y) || 1;
  return [(x - player.x) / m, (y - player.y) / m];
}

// Where a pirate ship will be by the time an arrow gets there.
function leadPoint(p) {
  let [x, y] = [p.x, p.y - 5];
  for (let i = 0; i < 2; i++) {
    const t = Math.hypot(x - player.x, y - player.y) / bowTier().speed;
    [x, y] = [p.x + p.vx * t, p.y - 5 + p.vy * t];
  }
  return [x, y];
}

// An arrow coming down onto a pirate deck knocks one of the crew over. One still climbing sails on over the top.
export function arrowAtPirates(a) {
  if (state.indoors || a.t < a.life * 0.7) return false;
  const p = pirates.find((q) => q.state === 'sail' && !(q.iceT > 0) && onHull(q, a.x, a.y, 8));
  if (!p) return false;
  knockPirate(p);
  return true;
}

const wakeAt = (c) => (c.asleep ? PIRATE_SLEEP : PIRATE_WAKE);
// Out cold or iced in, she's there for the taking: board her or swoop on her chest.
const subdued = (p) => p.state === 'beaten' || (p.state === 'sail' && p.iceT > 0);

// (Not called `fell`: that's craft.js's fell(o), which topples a tree.)
function knockDown(c, asleep) {
  Object.assign(c, { down: true, asleep, fallT: 0, downT: 0, emote: null, emoteT: 0 });
}

// With nobody left standing the ship is beaten, until one of them comes round (see wakePirate).
function beatenNow(p, line) {
  if (p.state !== 'sail' || standing(p).length || p.crew.some((q) => q.taken)) return;
  p.state = 'beaten';
  p.day = state.dayCount;
  stats.pirates++;
  callPirates();
  pirateSayT = 0;
  if (earshot(p.x, p.y) > 0.3) pirateMuse(line);
}

function knockPirate(p) {
  const up = standing(p);
  if (!up.length) return;
  knockDown(up[Math.floor(rand() * up.length)], false);
  const k = earshot(p.x, p.y);
  Sfx.thunk(k);
  Sfx.grunt(0.8 * k);
  beatenNow(p, "That's the last of them! Quick, alongside and board her before they come round.");
}

// A sonic blast bowls the whole crew over at once.
function knockAll(p) {
  const up = standing(p);
  if (!up.length) return;
  for (const c of up) knockDown(c, false);
  const k = earshot(p.x, p.y);
  Sfx.thunk(k);
  Sfx.grunt(k);
  beatenNow(p, 'Knocked the whole crew flat! Quick, alongside and board her before they come round.');
}

// A rainbow or moonbeam lulls them all off to sleep where they stand.
function lullPirates(p) {
  const up = standing(p);
  if (!up.length) return;
  for (const c of up) knockDown(c, true);
  beatenNow(p, 'Sound asleep, the lot of them! Quietly now... alongside and board her.');
}

// Back on his feet and spoiling for a fight.
function wakePirate(p, c) {
  Object.assign(c, {
    down: false,
    asleep: false,
    fallT: 0,
    downT: 0,
    emote: 'angry',
    emoteT: 2,
    cd: 1.5 + rand(),
  });
  Sfx.grunt(0.7 * earshot(p.x, p.y));
  rouse(p, "They're getting back up!", "They're waking up! Back to my own ship!");
}

// One pirate up and free is enough to take the ship back, and anyone aboard her has to jump for it.
function rouse(p, line, aboard) {
  if (p.state === 'sail' || p.iceT > 0 || !standing(p).length) return;
  Object.assign(p, { state: 'sail', spotted: true });
  pirateSayT = 0;
  if (state.plunder === p) {
    leavePirate();
    muse(aboard);
  } else if (earshot(p.x, p.y) > 0.3) {
    pirateMuse(line);
  }
}

// ---------- ice ----------

function freezePirate(p) {
  if (!(p.iceT > 0)) {
    Sfx.freeze(earshot(p.x, p.y));
    for (const c of p.crew) hush(c);
    if (p.state === 'sail' && earshot(p.x, p.y) > 0.3) {
      pirateSayT = 0;
      pirateMuse("Frozen solid, ship and all! Now's my chance to board her.");
    }
  }
  Object.assign(p, { iceT: PIRATE_ICE, vx: 0, vy: 0 });
}

// The ice cracks and falls away, and they're straight back to it.
function thawPirate(p) {
  p.iceT = 0;
  const [x0, y0, x1, y1] = shipBox(p.facing, p.x, p.y);
  for (let i = 0; i < 24; i++) {
    particles.push({
      type: 'chip',
      x: x0 + rand() * (x1 - x0),
      y: y0 + rand() * (y1 - y0) - 6,
      vx: (rand() - 0.5) * 70,
      vy: -30 - rand() * 40,
      c: [PAL.ice, PAL.iceLight, '#ffffff'][i % 3],
      life: 0,
      max: 0.5,
    });
  }
  Sfx.smash(0.6 * earshot(p.x, p.y));
  for (const c of standing(p)) Object.assign(c, { emote: 'angry', emoteT: 2, cd: 1 + rand() });
  rouse(p, "The ice is cracking... they're breaking free!", 'The ice is breaking! Back to my own ship!');
}

// ---------- water ----------

// Each splash fills her hull a little more, and they bail it out slowly. Enough in a row, or a beam, and she's
// going down.
function floodPirate(p, beam) {
  if (beam) return startFlood(p, FLOOD_FAST);
  p.flood = Math.min(1, p.flood + FLOOD_HIT);
  seaSplash(p.x, p.y - 4, 0.8);
  Sfx.splash(0.5 * earshot(p.x, p.y));
  if (++p.hits >= FLOOD_HITS) return startFlood(p, FLOOD_TIME);
  const c = standing(p).find((q) => !q.talk);
  if (c) pirateShout(c, 'flood', crewHead(p, p.crew.indexOf(c)));
}

function startFlood(p, time) {
  if (p.state === 'sail') callPirates();
  Object.assign(p, { state: 'flooding', floodRate: (1 - p.flood) / time, iceT: 0, vx: 0, vy: 0, day: state.dayCount });
  wreckOf(p);
  for (const c of p.crew) if (onDeck(c)) Object.assign(c, { emote: 'exclaim', emoteT: 2 });
  const k = earshot(p.x, p.y);
  Sfx.splash(k);
  pirateSayT = 0;
  if (k > 0.2) pirateMuse("She's filling up with water! Look at them bail... it won't be enough.");
}

function floodStep(p, dt) {
  p.flood = Math.min(1, p.flood + p.floodRate * dt);
  // the crew bail for all they're worth, buckets of sea flying over the side
  p.crew.forEach((c, k) => {
    if (!onDeck(c) || c.down) return;
    if (!c.talk && rand() < dt * 0.4) pirateShout(c, 'flood', crewHead(p, k));
    if (rand() > dt * 3) return;
    const s = crewSpot(p, k);
    const side = rand() < 0.5 ? -1 : 1;
    for (let i = 0; i < 5; i++) {
      particles.push({
        type: 'drop',
        x: s.x,
        y: s.y - s.h - 10 - (p.lift || 0),
        vx: side * (20 + rand() * 25),
        vy: -40 - rand() * 30,
        life: 0,
        max: 0.5,
      });
    }
  });
  if (rand() < dt * 3) seaSplash(p.x + (rand() - 0.5) * 60, p.y, 0.3);
  if (p.flood >= 1) sinkPirate(p);
}

// ---------- dragon breath ----------

// A plasma beam cuts a ship in two, and any other hot beam sets her alight; once she's burning every fiery touch
// starts another blaze. Sonic knocks the whole crew flat, a rainbow or moonbeam sends them to sleep, frost freezes
// ship and crew in ice and water floods her. Any other beam sinks her, and any other breath knocks one pirate over.
export function pirateBreath(x, y, el, beam) {
  let hit = false;
  for (const p of pirates) {
    if (!afloat(p) || !onHull(p, x, y, beam ? 14 : 10)) continue;
    hit = true;
    if (el === 'plasma' && beam) cutPirate(p, x, y);
    else if (FIERY.has(el) && (beam || p.state === 'burning')) ignitePirate(p, x, y, 0);
    else if (p.state === 'burning' || p.state === 'flooding') continue;
    else if (el === 'sonic') knockAll(p);
    else if (el === 'rainbow' || el === 'moonbeam') lullPirates(p);
    else if (el === 'frost') freezePirate(p);
    else if (el === 'water') floodPirate(p, beam);
    else if (beam) sinkPirate(p);
    else if (p.state === 'sail' && !(p.iceT > 0)) knockPirate(p);
  }
  return hit;
}

// A full-charge storm strikes whatever ships are under its ring, catching fire in several places at once.
export function stormPirates(x, y, r) {
  for (const p of pirates) {
    if (!afloat(p) || Math.hypot(p.x - x, p.y - 6 - y) > r + 30) continue;
    if (p.state !== 'burning') setAlight(p);
    const pts = p.fire.pts;
    for (let n = 0; n < STORM_SPARKS; n++) {
      const q = pts[Math.floor(rand() * pts.length)];
      addSpark(p, q.x, q.y, n === 0 ? 0 : rand() * 0.6);
    }
  }
}

// Where flames can take hold: solid pixels of the ship's sprite, a few px apart, each with its own flicker.
const deckFireCache = new WeakMap();
function deckFirePoints(img) {
  if (deckFireCache.has(img)) return deckFireCache.get(img);
  const data = pixelsOf(img);
  const pts = [];
  for (let row = 0, y = 3; y < img.height; row++, y += 6) {
    for (let x = 3 + (row % 2) * 3; x < img.width; x += 7) {
      if (data[(y * img.width + x) * 4 + 3] < 128) continue;
      pts.push({
        x: x + ((x * 31 + y * 17) % 5) - 2,
        y: y + ((x * 7 + y * 13) % 3) - 1,
        seed: (x * 7.3 + y * 3.1) % 6.28,
        size: 0.45 + ((x * 13 + y * 7) % 10) / 18,
      });
    }
  }
  deckFireCache.set(img, pts);
  return pts;
}

function setAlight(p) {
  if (p.state === 'sail') callPirates();
  const img = SPR.pirateShip.dirs[p.facing].img;
  p.fire = { t: 0, sparks: [], endT: FIRE_MIN, pts: deckFirePoints(img).map((q) => ({ ...q, at: Infinity })) };
  Object.assign(p, { state: 'burning', vx: 0, vy: 0, day: state.dayCount, iceT: 0 });
  wreckOf(p);
  for (const c of p.crew) if (onDeck(c)) Object.assign(c, { emote: 'exclaim', emoteT: 2 });
  const first = p.crew.findIndex(onDeck);
  if (first >= 0) pirateShout(p.crew[first], 'fire', crewHead(p, first));
  const k = earshot(p.x, p.y);
  Sfx.stoke(k);
  pirateSayT = 0;
  if (k > 0.2) pirateMuse("She's caught! Look at it spread... they'll be over the side in a moment.");
}

function ignitePirate(p, wx, wy, delay) {
  if (p.state !== 'burning') setAlight(p);
  const v = SPR.pirateShip.dirs[p.facing];
  // a beam skims the waterline, so the fire starts a little up the hull from where it touched
  addSpark(p, wx - (p.x - v.ox), wy - (p.y - v.oy) - 4, delay);
}

// A new blaze at sprite-local (x, y): every point of the ship catches when the nearest blaze has spread to it.
function addSpark(p, x, y, delay) {
  const f = p.fire;
  if (f.sparks.some((s) => Math.hypot(s.x - x, s.y - y) < 6)) return;
  const t0 = f.t + delay;
  f.sparks.push({ x, y, t0 });
  let last = 0;
  for (const q of f.pts) {
    q.at = Math.min(q.at, t0 + Math.hypot(q.x - x, q.y - y) / FIRE_SPREAD);
    last = Math.max(last, q.at);
  }
  f.endT = Math.min(FIRE_MAX, Math.max(FIRE_MIN, last + 1.5, f.t + 1.5));
}

function burnStep(p, dt) {
  const f = p.fire;
  f.t += dt;
  const v = SPR.pirateShip.dirs[p.facing];
  const [x0, y0] = [p.x - v.ox, p.y - v.oy];
  for (const s of f.sparks) {
    if (s.lit || f.t < s.t0) continue;
    s.lit = true;
    particles.push({ type: 'flash', x: x0 + s.x, y: y0 + s.y, vx: 0, vy: 0, c: '#ffb040', life: 0, max: 0.2 });
    burst(x0 + s.x, y0 + s.y, ['#ffd85a', '#ff7a24', '#fff3c0'], 8, 50);
  }
  const lit = f.pts.filter((q) => f.t >= q.at);
  if (lit.length) {
    const q = () => lit[Math.floor(rand() * lit.length)];
    if (rand() < dt * (8 + lit.length * 0.3)) {
      const e = q();
      particles.push({
        type: 'ember',
        x: x0 + e.x,
        y: y0 + e.y - 3,
        vx: (rand() - 0.5) * 16,
        vy: -20 - rand() * 25,
        life: 0,
        max: 0.7 + rand() * 0.6,
      });
    }
    if (rand() < dt * (2 + lit.length * 0.05)) {
      const s = q();
      particles.push({
        type: 'smoke',
        x: x0 + s.x,
        y: y0 + s.y - 6,
        vx: (rand() - 0.5) * 6,
        vy: -12 - rand() * 8,
        life: 0,
        max: 2 + rand(),
      });
    }
    if (rand() < dt * 1.2) Sfx.stoke(0.35 * earshot(p.x, p.y));
  }
  // the crew go over the side as the flames reach them
  p.crew.forEach((c, k) => {
    if (!onDeck(c)) return;
    if (!c.talk && rand() < dt * 0.5) pirateShout(c, 'fire', crewHead(p, k));
    const s = crewSpot(p, k);
    const [lx, ly] = [s.x - x0, s.y - s.h - y0];
    if (f.sparks.some((sp) => f.t >= sp.t0 + Math.hypot(sp.x - lx, sp.y - ly) / FIRE_SPREAD)) abandon(p, c, k, 0);
  });
  if (f.t >= f.endT) sinkPirate(p);
}

function wreckOf(p) {
  let w = pirateWrecks.find((q) => q.ship === p.i && !q.settled);
  if (!w)
    pirateWrecks.push(
      (w = {
        x: p.x,
        y: p.y,
        ship: p.i,
        chest: { x: p.x + 8, y: p.y + 4, opened: p.chest.opened, pirate: true, loot: pirateLoot(true) },
      }),
    );
  return w;
}

// One of the crew leaps over the side and swims off. If the ship's still afloat he's left it for good.
function abandon(p, c, i, delay) {
  const s = crewSpot(p, i);
  const a = (i / p.size) * Math.PI * 2 + rand() * 1.2;
  const tx = p.x + Math.cos(a) * 52;
  const ty = p.y - 6 + Math.sin(a) * 30;
  c.gone = true;
  hush(c);
  castaways.push({
    look: c.look,
    ship: p,
    mode: 'jump',
    emote: 'exclaim',
    emoteT: 1.8,
    dir: Math.cos(a) > 0 ? 'right' : 'left',
    frame: 0,
    fx: s.x,
    fy: s.y,
    h0: s.h,
    x: s.x,
    y: s.y,
    h: s.h,
    tx,
    ty,
    t: -delay,
    a,
  });
  Sfx.grunt(0.6 * earshot(p.x, p.y));
}

// A plasma beam slices her through where it crossed, sparks spitting from the cut, and she goes down in two halves.
function cutPirate(p, x, y) {
  if (state.plunder === p) return;
  const [x0, , x1] = shipBox(p.facing, p.x, p.y);
  const reach = (x1 - x0) * CUT_MID;
  p.cut = { x: Math.max(-reach, Math.min(reach, x - p.x)) };
  const v = SPR.pirateShip.dirs[p.facing];
  const deck = v.oy - v.seat[1];
  for (let h = 0; h < deck + 30; h += 6) {
    const [sx, sy] = [p.x + p.cut.x, p.y - h];
    particles.push({ type: 'flash', layer: 'sky', x: sx, y: sy, vx: 0, vy: 0, c: state.PLASMA[1], life: 0, max: 0.25 });
    for (let i = 0; i < 2; i++) {
      particles.push({
        type: 'plasma',
        layer: 'sky',
        x: sx,
        y: sy,
        vx: (rand() - 0.5) * 60,
        vy: -10 - rand() * 30,
        pal: state.PLASMA,
        life: 0,
        max: 0.4 + rand() * 0.3,
      });
    }
  }
  seaSplash(p.x + p.cut.x, p.y, 1);
  sinkPirate(p);
}

function sinkPirate(p) {
  if (state.plunder === p) return;
  if (p.state === 'sail') callPirates();
  const k = earshot(p.x, p.y);
  const how = p.cut ? 'cut' : p.state;
  p.crew.forEach((c, i) => {
    if (onDeck(c)) abandon(p, c, i, i * 0.25);
  });
  wreckOf(p);
  Object.assign(p, { state: 'sinking', sinkT: 0, sinkFrom: p.lift || 0, iceT: 0, vx: 0, vy: 0, day: state.dayCount });
  stats.sunkPirates++;
  Sfx.crash(k);
  Sfx.timber(k);
  pirateSayT = 0;
  if (k > 0.2) pirateMuse(SUNK_SAYS[how] || SUNK_SAYS.sail);
}

const SUNK_SAYS = {
  burning: "Burnt to the waterline, and down she goes. There'll be treasure on the seabed now.",
  flooding: "Full to the brim, and under she goes! There'll be treasure on the seabed now.",
  cut: "Sliced clean in two! Both halves going down... there'll be treasure on the seabed now.",
  sail: "She's going down! Look at them swim for it. There'll be treasure on the seabed now.",
};

function sinkStep(p, dt) {
  p.sinkT += dt;
  if (p.fire) {
    p.fire.t += dt;
    if (rand() < dt * 10)
      particles.push({
        type: 'smoke',
        x: p.x + (rand() - 0.5) * 60,
        y: p.y - 4,
        vx: 0,
        vy: -16,
        life: 0,
        max: 1.6,
      });
  }
  if (rand() < dt * 14) {
    const [x0, y0, x1, y1] = shipBox(p.facing, p.x, p.y);
    particles.push({
      type: 'wake',
      layer: 'water',
      x: x0 + rand() * (x1 - x0),
      y: y1 - rand() * (y1 - y0),
      vx: 0,
      vy: 0,
      life: 0,
      max: 1,
    });
  }
  if (rand() < dt * 4) seaSplash(p.x + (rand() - 0.5) * 60, p.y, 0.3);
  if (p.sinkT < PIRATE_SINK_TIME) return;
  p.state = 'sunk';
  p.fire = p.cut = null;
  p.crew = [];
  p.flood = p.hits = 0;
  for (const w of pirateWrecks) if (w.ship === p.i) w.settled = true;
}

// Castaways leap from the deck ('jump') or drop from a dragon's claws ('fall'), then either swim off for good
// ('swim') or, snatched from a ship that's still afloat, swim back and climb aboard ('back').
function updateCastaways(dt) {
  for (let i = castaways.length - 1; i >= 0; i--) {
    const c = castaways[i];
    c.t += dt;
    if (c.t < 0) continue;
    if (c.emoteT > 0) c.emoteT -= dt;
    if (c.mode === 'jump') {
      const u = Math.min(1, c.t / 0.5);
      c.x = c.fx + (c.tx - c.fx) * u;
      c.y = c.fy + (c.ty - c.fy) * u;
      c.h = c.h0 * (1 - u) + Math.sin(Math.PI * u) * 14;
      if (u >= 1) splashDown(c, 'swim');
      continue;
    }
    if (c.mode === 'fall') {
      c.vz -= 320 * dt;
      c.h += c.vz * dt;
      if (c.h <= 0) {
        splashDown(c, 'back');
        if (c.stranded) giveUpSwim(c, c.ship, true);
      }
      continue;
    }
    c.frame = Math.floor(c.t * 4);
    if (c.mode === 'back') {
      swimBack(c, dt, i);
      continue;
    }
    const [vx, vy] = [Math.cos(c.a) * 26, Math.sin(c.a) * 18];
    const [nx, ny] = [c.x + vx * dt, c.y + vy * dt];
    if (swimWaterAt(nx, ny) && swimWaterAt(nx + Math.cos(c.a) * 6, ny + Math.sin(c.a) * 6)) [c.x, c.y] = [nx, ny];
    else c.a += Math.PI * 0.5;
    c.dir = Math.cos(c.a) > 0 ? 'right' : 'left';
    if (!c.talk && !c.grumbled && clearOfWreck(c) && c.t < CASTAWAY_LIFE - 4 && rand() < dt * 1.2) {
      c.grumbled = true;
      pirateShout(c, 'swim', castawayHead(c));
    }
    if (c.t > CASTAWAY_LIFE) {
      hush(c);
      castaways.splice(i, 1);
    }
  }
}

// He holds his tongue till he's swum out from under the flames and the splashing, so his bubble doesn't hide them:
// far enough off her, the sea foreshortened, or once she's gone under.
const clearOfWreck = (c) =>
  !c.ship || c.ship.state === 'sunk' || Math.hypot(c.x - c.ship.x, (c.y - c.ship.y) * 1.6) > CLEAR_OF_WRECK;

function splashDown(c, mode) {
  Object.assign(c, { h: 0, mode, t: 0.5 });
  seaSplash(c.x, c.y, mode === 'back' ? 0.8 : 0.5);
  Sfx.splash(0.4 * earshot(c.x, c.y));
}

// Swimmable open sea at world pixel (x, y), minding diagonal shoreline corners, inland ponds, and reefs.
function swimWaterAt(x, y) {
  if (x < 0 || y < 0 || x >= MAP_W * TILE || y >= MAP_H * TILE) return false;
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  return !inland[ty * MAP_W + tx] && !isReef(tx, ty) && isWet(groundAt(x, y));
}

// A swimmer's body footprint stays wholly in open water so he doesn't clip beaches, docks, or reefs.
function swimClearAt(x, y) {
  return swimWaterAt(x, y) && swimWaterAt(x - 4, y) && swimWaterAt(x + 4, y) && swimWaterAt(x, y - 4);
}

function seaTile(tx, ty) {
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return false;
  const i = ty * MAP_W + tx;
  return isWet(tileAt(tx, ty)) && !inland[i] && !isReef(tx, ty) && swimClearAt((tx + 0.5) * TILE, (ty + 0.5) * TILE);
}

export function waterLineClear(x0, y0, x1, y1) {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist / 8));
  for (let i = 1; i < steps; i++) {
    const u = i / steps;
    if (!swimClearAt(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u)) return false;
  }
  return true;
}

const octile = (x0, y0, x1, y1) => {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
};

// Shortest open-sea route from (x0, y0) to (x1, y1) up to `maxDist` px, or null when unreachable or too far.
function swimRoute(x0, y0, x1, y1, maxDist = SWIM_BACK_MAX) {
  if (Math.hypot(x1 - x0, y1 - y0) > maxDist) return null;
  if (waterLineClear(x0, y0, x1, y1)) return [[x1, y1]];
  const sx = Math.floor(x0 / TILE);
  const sy = Math.floor(y0 / TILE);
  const gx = Math.floor(x1 / TILE);
  const gy = Math.floor(y1 / TILE);
  if (sx < 0 || sy < 0 || sx >= MAP_W || sy >= MAP_H || gx < 0 || gy < 0 || gx >= MAP_W || gy >= MAP_H) return null;
  const start = sy * MAP_W + sx;
  const goal = gy * MAP_W + gx;
  const limitTiles = (maxDist / TILE) * 1.2 + 4;
  const gScore = new Map([[start, 0]]);
  const parent = new Map();
  const closed = new Set();
  const heapK = [start];
  const heapF = [octile(sx, sy, gx, gy)];
  const push = (k, f) => {
    let idx = heapK.length;
    heapK.push(k);
    heapF.push(f);
    while (idx > 0) {
      const p = (idx - 1) >> 1;
      if (heapF[p] <= f) break;
      heapK[idx] = heapK[p];
      heapF[idx] = heapF[p];
      idx = p;
    }
    heapK[idx] = k;
    heapF[idx] = f;
  };
  const pop = () => {
    const top = heapK[0];
    const lastK = heapK.pop();
    const lastF = heapF.pop();
    const n = heapK.length;
    if (n) {
      let idx = 0;
      while (true) {
        const l = idx * 2 + 1;
        const r = l + 1;
        let best = -1;
        let bestF = lastF;
        if (l < n && heapF[l] < bestF) [best, bestF] = [l, heapF[l]];
        if (r < n && heapF[r] < bestF) best = r;
        if (best < 0) break;
        heapK[idx] = heapK[best];
        heapF[idx] = heapF[best];
        idx = best;
      }
      heapK[idx] = lastK;
      heapF[idx] = lastF;
    }
    return top;
  };
  let found = false;
  let expanded = 0;
  while (heapK.length && expanded < SWIM_A_STAR_LIMIT) {
    const cur = pop();
    if (closed.has(cur)) continue;
    if (cur === goal) {
      found = true;
      break;
    }
    closed.add(cur);
    expanded++;
    const tx = cur % MAP_W;
    const ty = (cur - tx) / MAP_W;
    const cg = gScore.get(cur);
    for (const [dx, dy, step] of SWIM_DIRS) {
      const nx = tx + dx;
      const ny = ty + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
      const nk = ny * MAP_W + nx;
      if (closed.has(nk)) continue;
      if (nk !== goal && !seaTile(nx, ny)) continue;
      if (dx && dy && (!seaTile(tx + dx, ty) || !seaTile(tx, ty + dy))) continue;
      // slight offshore bias so swimmers round capes cleanly instead of scraping beaches
      const ng = cg + step + (seaDist[nk] <= 1 ? 0.5 : 0);
      const h = octile(nx, ny, gx, gy);
      if (ng + h > limitTiles) continue;
      if (ng >= (gScore.get(nk) ?? Infinity)) continue;
      gScore.set(nk, ng);
      parent.set(nk, cur);
      push(nk, ng + h);
    }
  }
  if (!found) return null;
  const raw = [];
  for (let k = goal; k !== start; k = parent.get(k)) {
    const tx = k % MAP_W;
    const ty = (k - tx) / MAP_W;
    raw.push([(tx + 0.5) * TILE, (ty + 0.5) * TILE]);
  }
  raw.reverse();
  if (raw.length) raw[raw.length - 1] = [x1, y1];
  else raw.push([x1, y1]);
  // string-pull waypoints so the pirate swims straight legs between headlands instead of stair-stepping on tiles
  const route = [];
  let [cx, cy] = [x0, y0];
  let idx = 0;
  while (idx < raw.length) {
    let far = idx;
    for (let j = idx + 1; j < raw.length; j++) {
      if (waterLineClear(cx, cy, raw[j][0], raw[j][1])) far = j;
      else break;
    }
    route.push(raw[far]);
    [cx, cy] = raw[far];
    idx = far + 1;
  }
  let len = 0;
  [cx, cy] = [x0, y0];
  for (const [wx, wy] of route) {
    len += Math.hypot(wx - cx, wy - cy);
    [cx, cy] = [wx, wy];
  }
  return len <= maxDist ? route : null;
}

function giveUpSwim(c, p, stranded) {
  c.crew.taken = false;
  c.crew.gone = true;
  Object.assign(c, { mode: 'swim', route: null, a: Math.atan2(c.y - p.y, c.x - p.x), t: 0.5 });
  if (!stranded) return;
  if (!c.talk) {
    c.grumbled = true;
    pirateShout(c, 'swim', castawayHead(c));
  }
  const wasSail = p.state === 'sail';
  beatenNow(p, "That's the last of them! The ship's wide open now.");
  if (wasSail && p.state === 'beaten' && earshot(p.x, p.y) <= 0.3)
    pirateMuse("That's the last of them — too far to swim back! The ship's wide open now.");
}

function swimBack(c, dt, i) {
  const p = c.ship;
  if (p.state !== 'sail' && p.state !== 'beaten') {
    giveUpSwim(c, p, false);
    return;
  }
  if (onHull(p, c.x, c.y, 4)) {
    hush(c);
    castaways.splice(i, 1);
    Object.assign(c.crew, { taken: false, down: false, cd: 1.5, emote: 'angry', emoteT: 2 });
    if (p.state === 'beaten') p.state = 'sail';
    seaSplash(c.x, c.y, 0.3);
    Sfx.splash(0.25 * earshot(c.x, c.y));
    return;
  }
  c.swimT = (c.swimT || 0) + dt;
  if (c.swimT > SWIM_BACK_MAX / SWIM_BACK + 20) {
    giveUpSwim(c, p, true);
    return;
  }
  const [gx, gy] = [p.x, p.y - 6];
  if (c.route?.length) {
    const last = c.route[c.route.length - 1];
    if (Math.hypot(gx - last[0], gy - last[1]) > 28) {
      const prev = c.route.length > 1 ? c.route[c.route.length - 2] : [c.x, c.y];
      if (waterLineClear(prev[0], prev[1], gx, gy)) c.route[c.route.length - 1] = [gx, gy];
      else c.route = null;
    }
  }
  if (!c.route) {
    c.route = swimRoute(c.x, c.y, gx, gy, SWIM_BACK_MAX + 160);
    if (!c.route) {
      giveUpSwim(c, p, true);
      return;
    }
  }
  const step = SWIM_BACK * dt;
  while (c.route.length > 1 && Math.hypot(c.route[0][0] - c.x, c.route[0][1] - c.y) <= Math.max(6, step))
    c.route.shift();
  if (c.route.length === 1 && waterLineClear(c.x, c.y, gx, gy)) c.route[0] = [gx, gy];
  const [tx, ty] = c.route[0];
  const [dx, dy] = [tx - c.x, ty - c.y];
  const d = Math.hypot(dx, dy) || 1;
  const mx = (dx / d) * Math.min(step, d);
  const my = (dy / d) * Math.min(step, d);
  const ok = (x, y) => swimClearAt(x, y) || onHull(p, x, y, 4);
  const [ox, oy] = [c.x, c.y];
  if (ok(c.x + mx, c.y + my)) {
    c.x += mx;
    c.y += my;
  } else {
    if (ok(c.x + mx, c.y)) c.x += mx;
    if (ok(c.x, c.y + my)) c.y += my;
  }
  if (Math.hypot(c.x - ox, c.y - oy) < 0.01) {
    c.stuck = (c.stuck || 0) + 1;
    c.route = null;
    if (c.stuck > 5) {
      giveUpSwim(c, p, true);
      return;
    }
  } else {
    c.stuck = 0;
  }
  c.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
}

// ---------- snatching from a dragon ----------

// What the dragon is passing low enough over to swoop down on: a standing pirate, or the chest on a ship whose
// crew are all out cold. Clutched, `c` is the pirate and `loot` the chest's.
export function snatchable() {
  const f = state.flight;
  if (!f || f.mode !== 'fly' || f.loop >= 0 || aloft() || clutched) return null;
  let best = null;
  let bestD = SNATCH_REACH;
  const near = (s, what) => {
    const d = Math.hypot(s.x - f.x, s.y - f.y);
    if (d < bestD) [best, bestD] = [what, d];
  };
  for (const p of pirates) {
    if (subdued(p) && !p.chest.opened) near(deckSpot(p, CHEST_SPOT), { p, loot: p.chest.loot });
    if (p.state !== 'sail' || p.iceT > 0) continue;
    p.crew.forEach((c, k) => {
      if (onDeck(c) && !c.down) near(crewSpot(p, k), { p, c });
    });
  }
  return best;
}

const overOpenSea = () =>
  swimClearAt(state.flight.x, state.flight.y) &&
  !pirates.some((p) => afloat(p) && onHull(p, state.flight.x, state.flight.y, 6));
const overDryLand = () =>
  !wetAt(state.flight.x, state.flight.y) &&
  !blocked(state.flight.x - 6, state.flight.y - 4, state.flight.x + 6, state.flight.y);
const dropSpot = () => (clutched.loot ? overDryLand() : overOpenSea());

// SPACE on a dragon: swoop on a pirate or a chest, or let go of what's in its claws.
export function pirateFlightAct() {
  if (clutched) {
    if (!dropSpot())
      muse(clutched.loot ? 'Not in the sea! Somewhere on dry land.' : 'Not here. Out over the open sea!');
    else if (clutched.loot) dropChest();
    else dropPirate();
    return true;
  }
  const s = snatchable();
  if (!s) return false;
  Object.assign(state.flight, { mode: 'dive', diveT: 0, splashed: true, snatch: s });
  Sfx.whoosh();
  return true;
}

export function pirateFlightPrompt() {
  if (clutched?.loot) return dropSpot() ? 'SPACE  Drop the chest here' : 'Fly over dry land to drop the chest';
  if (clutched) return dropSpot() ? 'SPACE  Drop the pirate in the sea' : 'Fly out over the sea to drop him';
  const s = snatchable();
  return !s ? '' : s.loot ? 'SPACE  Swoop down and grab the treasure chest' : 'SPACE  Swoop down and grab a pirate';
}

// A wreck still holding her treasure, under the dragon, for the rider to drop into the sea over and dive down to.
export function wreckBelow() {
  const f = state.flight;
  if (!f || f.mode !== 'fly' || f.loop >= 0 || aloft() || clutched || state.passenger || carrying()) return null;
  return (
    pirateWrecks.find((w) => w.settled && !w.chest.opened && Math.hypot(w.x - f.x, w.y - 6 - f.y) < WRECK_REACH) || null
  );
}

// At the bottom of the swoop: the dragon's claws close on him, or the chest, if it's still there to take.
export function grabPirate(f) {
  const s = f.snatch;
  if (!s) return;
  f.snatch = null;
  const k = earshot(s.p.x, s.p.y);
  if (s.loot) {
    if (!subdued(s.p) || s.p.chest.opened) return;
    Object.assign(s.p.chest, { opened: true, taken: true });
    Object.assign(s.p, { state: 'looted', day: state.dayCount });
    clutched = s;
    Sfx.thunk(k);
    Sfx.swish(k);
    muse('Got the chest! Heavy, too. Now somewhere on dry land to open it...');
    return;
  }
  if (!onDeck(s.c) || s.c.down || s.p.state !== 'sail' || s.p.iceT > 0) return;
  s.c.taken = true;
  s.c.emote = null;
  clutched = s;
  Sfx.grunt(k);
  Sfx.swish(k);
  for (const c of standing(s.p)) Object.assign(c, { emote: 'exclaim', emoteT: 1.8 });
  muse("Got one! He's kicking like an eel. Now where to drop him...");
}

// Off the dragon with something still in its claws: a pirate scrambles back aboard, a chest is set down beside
// the player, or put back on deck if there's nowhere dry.
function letGo() {
  const { p, c, loot } = clutched;
  clutched = null;
  if (c) {
    c.taken = false;
    return;
  }
  if (!wetAt(player.x, player.y))
    return landedChests.push({ x: player.x + 12, y: player.y, h: 0, vz: 0, loot, opened: false });
  Object.assign(p.chest, { opened: false, taken: false });
  if (p.state === 'looted') p.state = standing(p).length ? 'sail' : 'beaten';
}

function dropPirate() {
  const { p, c } = clutched;
  clutched = null;
  const x = state.flight.x;
  const y = state.flight.y;
  const route = swimRoute(x, y, p.x, p.y - 6, SWIM_BACK_MAX);
  castaways.push({
    look: c.look,
    mode: 'fall',
    crew: c,
    ship: p,
    route,
    stranded: !route,
    swimT: 0,
    stuck: 0,
    dir: 'down',
    frame: 0,
    x,
    y,
    h: state.flight.alt - 10,
    vz: 0,
    t: 0,
  });
  Sfx.whoosh();
  muse(route ? "Splash! He'll have a long swim back." : "Splash! He's never swimming back from out here.");
}

function dropChest() {
  landedChests.push({
    x: state.flight.x,
    y: state.flight.y,
    h: state.flight.alt - 10,
    vz: 0,
    loot: clutched.loot,
    opened: false,
  });
  clutched = null;
  Sfx.whoosh();
  muse("Bombs away! I'll land and see what's inside.");
}

// ---------- chests dropped on land ----------

function updateLandedChests(dt) {
  for (const c of landedChests) {
    if (c.h <= 0) continue;
    c.vz -= 320 * dt;
    c.h = Math.max(0, c.h + c.vz * dt);
    if (c.h > 0) continue;
    const k = earshot(c.x, c.y);
    Sfx.crash(0.6 * k);
    Sfx.thunk(k);
    dust(c.x, c.y);
    burst(c.x, c.y - 4, ['#c8a060', '#8a6a3a', '#e8d8b0'], 10, 40);
  }
  // an emptied chest is left behind once the player's well away from it
  for (let i = landedChests.length - 1; i >= 0; i--) {
    const c = landedChests[i];
    if (c.opened && Math.hypot(c.x - player.x, c.y - player.y) > 600) landedChests.splice(i, 1);
  }
}

// An unopened pirate chest the player's standing at, on foot.
export function landedChestNear() {
  if (state.indoors || state.flight || state.sail || player.swimming || state.hop || carrying()) return null;
  return landedChests.find((c) => !c.opened && c.h <= 0 && Math.hypot(c.x - player.x, c.y - 4 - player.y) < 20) || null;
}

export function openLandedChest(c) {
  const { coins, items } = c.loot;
  c.opened = true;
  pay(coins);
  for (const id of items) give(id);
  stats.treasure++;
  popIcon('goldCoin', c.x, c.y - 20);
  items.forEach((id, i) => popIcon(id, c.x + (i + 1) * 9, c.y - 20, 0.15 * (i + 1)));
  Sfx.coin();
  Sfx.reward();
  toast('PIRATE PLUNDER', `${coinWords(coins)} and a ${items.map(itemName).join(' and a ')}`);
  muse("Snatched from under their noses! They'll wake up to an empty deck.");
}

function drawLandedChest(c, cx, cy) {
  const img = c.opened ? SPR.chestOpen.img : SPR.chest.img;
  const x = Math.round(c.x - img.width / 2) - cx;
  const y = Math.round(c.y - img.height) - cy;
  if (c.h > 0) {
    ctx.globalAlpha = 0.35;
    ellipse(ctx, x + img.width / 2, y + img.height - 1, img.width / 2, 2, '#000');
    ctx.globalAlpha = 1;
  }
  ctx.drawImage(img, x, Math.round(y - c.h));
}

// ---------- boarding ----------

export function pirateToBoard() {
  if (!state.sail || state.hop) return null;
  const mine = shipBoxes(shipObj.facing, shipObj.x, shipObj.y);
  return pirates.find((p) => subdued(p) && hullGap(mine, shipBoxes(p.facing, p.x, p.y)) < BOARD_REACH) || null;
}

export function boardPirate(p) {
  const from = deckPos();
  const to = pirateDeck(p);
  shipObj.rider = null;
  state.sail = null;
  player.fishing = null;
  player.nock = null;
  player.x = from.x;
  player.y = shipObj.y;
  startHop(to.x, p.y, from.lift, to.lift, () => {
    state.plunder = p;
    p.rider = player.look;
    p.dir = player.dir;
    player.flying = true;
    Sfx.thunk();
  });
}

function leavePirate() {
  const p = state.plunder;
  const from = pirateDeck(p);
  const to = deckPos();
  p.rider = null;
  state.plunder = null;
  startHop(to.x, shipObj.y, from.lift, to.lift, () => {
    state.sail = { vx: 0, vy: 0, wakeT: 0, shoreT: 0, shore: null };
    shipObj.rider = player.look;
    player.flying = true;
    Sfx.thunk();
  });
}

function openPirateChest(p) {
  const { coins, items } = p.chest.loot;
  const s = deckSpot(p, CHEST_SPOT);
  p.chest.opened = true;
  p.state = 'looted';
  p.day = state.dayCount;
  pay(coins);
  for (const id of items) give(id);
  stats.treasure++;
  popIcon('goldCoin', s.x, s.y - s.h - 14);
  items.forEach((id, i) => popIcon(id, s.x + (i + 1) * 9, s.y - s.h - 14, 0.15 * (i + 1)));
  Sfx.coin();
  Sfx.reward();
  toast('PIRATE PLUNDER', `${coinWords(coins)} and a ${items.map(itemName).join(' and a ')}`);
  muse("The pirates' plunder! They won't be needing it where they're lying.");
}

export function plunderAct() {
  if (!state.plunder.chest.opened) openPirateChest(state.plunder);
  else leavePirate();
}

export const plunderPrompt = () =>
  state.plunder.chest.opened ? 'SPACE  Hop back to your ship' : "SPACE  Open the pirates' chest";

// ---------- drawing ----------

export function pirateSprites(cx, cy) {
  if (state.indoors || deep.on) return [];
  const out = [];
  for (const p of pirates) {
    if (p.state === 'sunk' || !onScreen(p.x, p.y, cx, cy, 110)) continue;
    out.push({ y: p.y, draw: () => drawPirateShip(p, cx, cy) });
  }
  for (const c of castaways) {
    if (c.t >= 0 && onScreen(c.x, c.y, cx, cy, 20)) out.push({ y: c.y, draw: () => drawCastaway(c, cx, cy) });
  }
  for (const w of pirateWrecks) {
    if (w.settled && !w.chest.opened && onScreen(w.x, w.y, cx, cy, 40))
      out.push({ y: w.y - 30, draw: () => drawFlotsam(w, cx, cy) });
  }
  for (const c of landedChests) {
    if (onScreen(c.x, c.y, cx, cy, 30)) out.push({ y: c.y, draw: () => drawLandedChest(c, cx, cy) });
  }
  return out;
}

function drawPirateShip(p, cx, cy) {
  const sinking = p.state === 'sinking';
  const u = sinking ? Math.min(1, p.sinkT / PIRATE_SINK_TIME) : 0;
  p.lift = sinking ? (p.sinkFrom || 0) - 100 * u * u : -p.flood * FLOOD_DROP;
  if (p.iceT > 0) drawIceFloe(p, cx, cy);
  // settled low or going under, she's cut off at the waterline
  const low = p.lift < 0;
  if (low) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, viewer.w, Math.round(p.y - cy + 3));
    ctx.clip();
    ctx.globalAlpha = 1 - u * 0.4;
  }
  if (p.cut) drawHalves(p, cx, cy, u);
  else drawHull(p, cx, cy, sinking, u);
  if (low) {
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

// Cut in two, each half pulls away from the cut and tips its far end up as the broken ends go under first.
function drawHalves(p, cx, cy, u) {
  const x = Math.round(p.x + p.cut.x) - cx;
  const y = Math.round(p.y) - cy;
  const tilt = 0.1 + 0.32 * Math.min(1, u * 1.6);
  const gap = 4 + 12 * Math.min(1, u * 2);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(x + s * gap, y);
    ctx.rotate(-s * tilt);
    ctx.translate(-x, -y);
    // a ragged edge, the same for both halves so they'd fit back together
    ctx.beginPath();
    ctx.moveTo(x + s * 200, y - 150);
    for (let j = -150; j <= 30; j += 4) ctx.lineTo(x + (j % 8 ? 2 : -1), y + j);
    ctx.lineTo(x + s * 200, y + 30);
    ctx.closePath();
    ctx.clip();
    drawHull(p, cx, cy, true, u);
    ctx.restore();
  }
}

function drawHull(p, cx, cy, sinking, u) {
  drawObject(p, cx, cy);
  const dy = Math.round(Math.sin(state.time * 1.4 + p.phase) * SPR.pirateShip.bob) - (p.lift || 0);
  const v = SPR.pirateShip.dirs[p.facing];
  const [sx, sy] = [Math.round(p.x - v.ox) - cx, Math.round(p.y - v.oy) - cy + dy];
  if (p.fire) drawScorch(p.fire, v.img, sx, sy);
  if (p.flood > 0) drawFloodWater(p, v, sx, sy);
  if (p.iceT > 0) drawTinted(iceImg(v.img), sx, sy, Math.min(1, p.iceT * 2));
  if (!p.chest.taken) {
    const chest = deckSpot(p, CHEST_SPOT);
    const img = p.chest.opened ? SPR.chestOpen.img : SPR.chest.img;
    const top = img.height - 4;
    ctx.drawImage(
      img,
      0,
      0,
      img.width,
      top,
      Math.round(chest.x - img.width / 2) - cx,
      Math.round(chest.y - chest.h) - cy + dy - top,
      img.width,
      top,
    );
  }
  p.crew.forEach((c, k) => {
    if (!onDeck(c)) return;
    const s = crewSpot(p, k);
    const x = Math.round(s.x) - cx;
    const y = Math.round(s.y - s.h) - cy + dy;
    const man = charSprite(c.look, c.dir, 0);
    const iced = p.iceT > 0;
    if (!c.down) {
      const mh = 15 + CHAR_LIFT;
      ctx.drawImage(man, 0, 0, 16, mh, x - 8, y - mh, 16, mh);
      if (iced) drawIceBlock(x, y, 14, 14, p.iceT);
      else if (c.emoteT > 0) drawEmote({ x: x + cx, y: y + cy, emote: c.emote, emoteT: c.emoteT }, cx, cy, 22);
      return;
    }
    // keeled over across the gunwale, seeing stars or snoring, stirring as he comes round and then swinging back
    // upright
    const left = wakeAt(c) - (c.downT || 0);
    const stir = left < 2 ? Math.sin(state.time * 18) * 0.08 : 0;
    ctx.save();
    ctx.translate(x, y - 2);
    ctx.rotate((k % 2 ? 1 : -1) * ((c.fallT * Math.min(1, left / PIRATE_RISE) * Math.PI) / 2 + stir));
    ctx.drawImage(man, 0, 0, 16, 15 + CHAR_LIFT, -8, -15 - CHAR_LIFT, 16, 15 + CHAR_LIFT);
    ctx.restore();
    if (iced) drawIceBlock(x + (k % 2 ? 6 : -6), y, 18, 9, p.iceT);
    if (iced || c.fallT < 1 || left < PIRATE_RISE) return;
    const hx = x + (k % 2 ? 12 : -12);
    if (c.asleep) {
      drawSnores(hx - 2, y - 10, 1);
      ctx.globalAlpha = 1;
      return;
    }
    for (let j = 0; j < 2; j++) {
      const a = state.time * 4 + j * Math.PI + k;
      px(ctx, Math.round(hx + Math.cos(a) * 4), Math.round(y - 8 + Math.sin(a) * 1.5), '#fff27a');
    }
  });
  if (p.fire) drawShipFlames(p.fire, sx, sy, sinking ? 1 - u : 1);
}

// The ship's silhouette washed over in one colour with a scatter of lighter specks: frost, or the sea in her hull.
const tints = new Map();
function tintImg(img, key, fill, speck) {
  let byImg = tints.get(key);
  if (!byImg) tints.set(key, (byImg = new WeakMap()));
  let c = byImg.get(img);
  if (c) return c;
  c = makeCanvas(img.width, img.height);
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = fill;
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < (c.width * c.height) / 30; i++)
    px(g, Math.floor(hash(i, c.width, 640) * c.width), Math.floor(hash(i, c.height, 641) * c.height), speck);
  byImg.set(img, c);
  return c;
}
const iceImg = (img) => tintImg(img, 'ice', 'rgba(196,236,255,0.7)', '#ffffff');
const seaImg = (img) => tintImg(img, 'sea', 'rgba(52,128,206,0.75)', '#9fd4f4');

function drawTinted(img, sx, sy, a) {
  ctx.globalAlpha *= a;
  ctx.drawImage(img, sx, sy);
  ctx.globalAlpha /= a;
}

// The sea in her hull, rising from the waterline toward the deck and sloshing side to side as it comes.
function drawFloodWater(p, v, sx, sy) {
  const deck = v.oy - v.seat[1];
  const top = Math.round(v.oy - p.flood * (deck + 6));
  ctx.save();
  ctx.beginPath();
  for (let x = 0; x < v.img.width; x += 4) {
    const wave = Math.round(Math.sin(state.time * 3 + x * 0.15 + p.phase) * 1.5);
    ctx.rect(sx + x, sy + top + wave, 4, v.oy - top + 4);
  }
  ctx.clip();
  ctx.drawImage(seaImg(v.img), sx, sy);
  ctx.restore();
}

// Sea ice locked round her hull while she's frozen in.
function drawIceFloe(p, cx, cy) {
  const [x0, y0, x1, y1] = shipBox(p.facing, p.x, p.y);
  const [mx, my] = [Math.round((x0 + x1) / 2) - cx, Math.round(y1) - cy - 2];
  const [rx, ry] = [(x1 - x0) / 2 + 12, (y1 - y0) / 2 + 7];
  ctx.globalAlpha = 0.9 * Math.min(1, p.iceT * 2);
  ellipse(ctx, mx, my, rx, ry, PAL.iceLight);
  ellipse(ctx, mx, my - 1, rx - 4, ry - 3, '#eef9ff');
  ctx.globalAlpha = 1;
}

// Charred black wood wherever the fire has already spread, growing out from each blaze.
function drawScorch(f, img, sx, sy) {
  ctx.save();
  ctx.beginPath();
  for (const s of f.sparks) {
    const r = (f.t - s.t0) * FIRE_SPREAD - 3;
    if (r <= 0) continue;
    ctx.moveTo(sx + s.x + r, sy + s.y);
    ctx.arc(sx + s.x, sy + s.y, r, 0, Math.PI * 2);
  }
  ctx.clip();
  ctx.globalAlpha *= 0.9;
  ctx.drawImage(charImg(img), sx, sy);
  ctx.restore();
}

// Tongues of flame on every point the fire has reached: they flare up tall as it arrives, then burn down low,
// so a bright front runs outwards over the ship leaving it smouldering behind.
function drawShipFlames(f, sx, sy, fade) {
  const lit = f.pts.filter((q) => f.t >= q.at);
  if (!lit.length || fade <= 0) return;
  const flare = (q) => {
    const age = f.t - q.at;
    const settle = age < 1.2 ? 1 : Math.max(0.4, 1 - (age - 1.2) * 0.4);
    return Math.min(1, age * 4) * settle * (0.85 + 0.15 * Math.sin(state.time * 5 + q.seed)) * q.size * fade;
  };
  let [mx, my] = [0, 0];
  for (const q of lit) [mx, my] = [mx + q.x, my + q.y];
  const heat = lit.length / f.pts.length;
  const [gx, gy] = [sx + mx / lit.length, sy + my / lit.length - 4];
  const r = 18 + heat * 40;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
  g.addColorStop(0, `rgba(255,140,40,${(0.25 + heat * 0.3) * fade})`);
  g.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = g;
  ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
  ctx.restore();
  for (const q of lit) drawCellularFlame(ctx, sx + q.x, sy + q.y + 1, flare(q), q.seed, 'wood', 0.85);
  // the fresh edge of the fire, still catching, crackles with sparks
  for (const q of lit) {
    if (f.t - q.at > 0.4 || rand() > 0.5) continue;
    px(ctx, Math.round(sx + q.x + (rand() - 0.5) * 4), Math.round(sy + q.y - rand() * 6), '#fff3c0');
  }
}

function drawCastaway(c, cx, cy) {
  ctx.globalAlpha = Math.min(1, (CASTAWAY_LIFE - c.t) / 2);
  if (c.mode === 'back') ctx.globalAlpha = 1;
  if (c.mode === 'jump' || c.mode === 'fall') {
    const dir = c.mode === 'fall' ? ['left', 'down', 'right', 'down'][Math.floor(state.time * 10) % 4] : c.dir;
    ctx.drawImage(charSprite(c.look, dir, 1), Math.round(c.x) - 8 - cx, Math.round(c.y - c.h) - 24 - CHAR_LIFT - cy);
  } else {
    drawSwimmer(c, cx, cy);
  }
  ctx.globalAlpha = 1;
  if (c.emoteT > 0)
    drawEmote({ x: c.x, y: c.y - c.h, emote: c.emote, emoteT: c.emoteT }, cx, cy, c.mode === 'swim' ? 20 : 31);
}

// Kicking and wriggling, or swinging heavily, held under the dragon's belly.
export function drawClutched(cx, cy) {
  const f = state.flight;
  const x = Math.round(f.x) - cx;
  const y = Math.round(f.y - f.alt - flightBob(f)) - cy + 2;
  ctx.save();
  ctx.translate(x, y);
  if (clutched.loot) {
    const img = SPR.chest.img;
    ctx.rotate(Math.sin(state.time * 3) * 0.12);
    ctx.drawImage(img, Math.round(-img.width / 2), 0);
    rect(ctx, -5, -1, 3, 3, '#2a2a30');
    rect(ctx, 3, -1, 3, 3, '#2a2a30');
    ctx.restore();
    return;
  }
  ctx.rotate(Math.sin(state.time * 7) * 0.25);
  ctx.drawImage(charSprite(clutched.c.look, 'down', Math.floor(state.time * 8) % 4), -8, -4 - CHAR_LIFT);
  // the dragon's talons round his shoulders
  rect(ctx, -6, 0, 3, 2, '#2a2a30');
  rect(ctx, 4, 0, 3, 2, '#2a2a30');
  ctx.restore();
}

// Planks and bubbles on the surface over a wreck, to show a diver where to go down.
function drawFlotsam(w, cx, cy) {
  for (let i = 0; i < 3; i++) {
    const x = Math.round(w.x - 18 + i * 15 + Math.sin(state.time * 0.5 + i * 2) * 3) - cx;
    const y = Math.round(w.y - 8 + (i % 2) * 7 + Math.sin(state.time * 1.6 + i) * 0.8) - cy;
    rect(ctx, x, y, 9 - i, 2, '#7a5232');
    rect(ctx, x, y + 2, 9 - i, 1, '#4a2e18');
    ctx.globalAlpha = 0.6;
    rect(ctx, x - 1, y + 3, 11 - i, 1, PAL.foam);
    ctx.globalAlpha = 1;
  }
  const b = (state.time * 0.7 + w.x * 0.01) % 1;
  ctx.globalAlpha = 1 - b;
  ellipse(ctx, Math.round(w.x + 6) - cx, Math.round(w.y + 2) - cy, 1 + b * 4, 0.5 + b * 1.5, PAL.foam);
  ctx.globalAlpha = 1;
}

export function drawPirateArrows(cx, cy) {
  for (const a of pirateArrows) {
    const u = Math.min(1, a.t / a.life);
    const dx = a.tx - a.x0;
    const dy = a.ty - a.y0 - (a.th - a.h0) - a.lob * Math.PI * Math.cos(Math.PI * u);
    const m = Math.hypot(dx, dy) || 1;
    drawShaft(Math.round(a.x) - cx, Math.round(a.y - a.h) - cy, dx / m, dy / m, '#1e1c22');
  }
}

// Where on the water a bow drawn this far will put the arrow down.
export function drawPirateAim(cx, cy) {
  if (!state.sail || !player.nock || primary() !== 'bow') return;
  const [ux, uy] = shotDir();
  const d = ARROW_MIN + (bowTier().reach - ARROW_MIN) * drawPower();
  const x = Math.round(player.x + ux * d) - cx;
  const y = Math.round(player.y + 1 + uy * d) - cy;
  const c = drawPower() >= 1 ? '#fff27a' : '#fff8e7';
  ctx.globalAlpha = 0.85;
  rect(ctx, x - 6, y, 4, 1, c);
  rect(ctx, x + 3, y, 4, 1, c);
  rect(ctx, x, y - 4, 1, 3, c);
  rect(ctx, x, y + 2, 1, 3, c);
  ctx.globalAlpha = 1;
}

// ---------- levels ----------

// Every ship, wreck, castaway and stray chest cleared away, and none scattered about later: a level sets out its own.
export function clearPirates() {
  for (const who of [...pirateTalk]) hush(who);
  for (const list of [pirates, pirateArrows, castaways, landedChests, pirateWrecks, pirateCalls]) list.length = 0;
  clutched = null;
  piratesPlaced = true;
}

// A ship taken off the map: any of her crew swimming back to her give up and swim off instead.
export function removePirate(p) {
  const i = pirates.indexOf(p);
  if (i >= 0) pirates.splice(i, 1);
  for (const c of p.crew) hush(c);
  p.state = 'sunk';
}

// ---------- saving ----------

export function savePirates() {
  // a chest still in the dragon's claws is saved back on its deck
  const held = clutched?.loot ? clutched.p : null;
  const doomed = (p) => p.state === 'sinking' || p.state === 'burning' || p.state === 'flooding';
  return {
    ships: pirates.map((p) => ({
      x: Math.round(p.x),
      y: Math.round(p.y),
      home: [Math.round(p.home.x), Math.round(p.home.y)],
      size: p.size,
      facing: p.facing,
      state: doomed(p) ? 'sunk' : p === held ? 'beaten' : p.state,
      day: p.day,
      down: doomed(p) ? [] : p.crew.map((c) => c.down),
      taken: p !== held && !!p.chest.taken,
    })),
    wrecks: pirateWrecks.map((w) => ({
      x: Math.round(w.x),
      y: Math.round(w.y),
      ship: w.ship,
      opened: w.chest.opened,
      loot: w.chest.loot,
    })),
    chests: landedChests
      .filter((c) => !c.opened)
      .map((c) => ({ x: Math.round(c.x), y: Math.round(c.y), loot: c.loot })),
    calls: [...pirateCalls],
  };
}

export function restorePirates(s) {
  if (!s) return;
  initPirates();
  (s.ships || []).forEach((q, i) => {
    if (!pirates[i] && q.home) addPirate({ x: q.home[0], y: q.home[1] }, q.size);
    const p = pirates[i];
    if (!p) return;
    Object.assign(p, {
      x: q.x,
      y: q.y,
      facing: q.facing,
      dir: FACING_DIR[q.facing] || q.facing,
      state: q.state,
      day: q.day,
    });
    if (q.state === 'sunk') p.crew = [];
    Object.assign(p, { fire: null, iceT: 0, flood: 0, hits: 0 });
    (q.down || []).forEach(
      (d, k) => p.crew[k] && Object.assign(p.crew[k], { down: d, fallT: d ? 1 : 0, taken: false, gone: false }),
    );
    p.chest.opened = q.state === 'looted';
    p.chest.taken = !!q.taken;
  });
  clutched = null;
  landedChests.splice(0, landedChests.length, ...(s.chests || []).map((c) => ({ ...c, h: 0, vz: 0, opened: false })));
  pirateCalls.splice(0, pirateCalls.length, ...(s.calls || []));
  pirateWrecks.length = 0;
  for (const w of s.wrecks || [])
    pirateWrecks.push({
      x: w.x,
      y: w.y,
      ship: w.ship,
      settled: true,
      chest: { x: w.x + 8, y: w.y + 4, opened: w.opened, pirate: true, loot: w.loot },
    });
}
