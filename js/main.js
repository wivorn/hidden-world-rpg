const screenCanvas = document.getElementById('game');
const screenCtx = screenCanvas.getContext('2d');
const buffer = makeCanvas(1, 1);
const ctx = buffer.getContext('2d');
const bubbleLayer = document.getElementById('bubbles');
const promptEl = document.getElementById('prompt');
const chatForm = document.getElementById('chat');
const chatInput = document.getElementById('chat-input');

let baseZoom = 3;
let flyZoom = 2;
let zoom = 0;
let dpr = 1;
let viewW = 320;
let viewH = 240;
let time = 0;
const cam = { x: 0, y: 0 };
const keys = new Set();
let pointer = null;
let pointerId = null;
let pointerDownAt = 0;
// The touch joystick while a thumb is on it: where it went down and how far it's pushed.
let stick = null;
// The RUN button held down, standing in for SHIFT.
let touchBoost = false;

buildSprites();
generateMap();
placeObjects();
buildColliders();
initGround();
const shipObj = objects.find((o) => o.key === 'ship');
shipObj.facing = shipObj.dir;
// state: wild, carried, warming or hatched
const eggs = objects.filter((o) => o.species).map((o) => Object.assign(o, { state: 'wild', crack: 0, hatchT: 0 }));
const villageFire = objects.find((o) => o.key === 'bonfire');
initSea();
initCrafting();

// 0..1 loudness for a sound at a world position, fading out past the edge of the view.
function earshot(x, y) {
  const d = Math.hypot(x - (cam.x + viewW / 2), y - (cam.y + viewH / 2));
  return Math.max(0, Math.min(1, 1.3 - d / (viewW * 0.6)));
}

const VOICES = {
  male: 330,
  female: 460,
  chief: 150,
  smith: 120,
  baker: 380,
  weaver: 420,
  seamstress: 500,
  tanner: 170,
  carpenter: 200,
  gardener: 440,
  kid: 620,
  girl: 520,
  archer: 300,
  guard: 140,
  villager: 260,
  fisher: 190,
  hermit: 110,
  mom: 400,
  merchant: 230,
};

function surfaceUnder(x, y) {
  const t = tileAt(Math.floor(x / TILE), Math.floor((y - 1) / TILE));
  if (t === T.WOOD) return 'wood';
  if (t === T.PATH || t === T.STAIRS || t === T.ROCK || t === T.ICE) return 'stone';
  if (t === T.SAND || t === T.SNOW || t === T.ASH) return 'sand';
  return 'grass';
}

const FLY_ALT = 46;
let flight = null;
// the villager riding behind the player, while there's a flight to ride
let passenger = null;
const riding = (n) => !!n && n === passenger && !!flight;
let sail = null;
let hop = null;
// How far the dragon story has got, for NPC talk: ruin, carried, warming, hatched, grown. Never goes back.
let eggStage = 'ruin';
let carried = null;
// Every hatched dragon; at most one of them, the `follower`, goes along with the player.
const dragons = [];
let follower = null;
const JUMP_TIME = 0.42;
const JUMP_HEIGHT = 12;

function makeEntity(look, x, y) {
  return { isEntity: true, look, x, y, dir: 'down', frame: 0, anim: 0, flying: false, jumpT: -1, jumpDelay: 0 };
}

const player = makeEntity(PLAYER_LOOKS.male, PLAYER_START.x * TILE, PLAYER_START.y * TILE);
player.name = 'Eli';
player.dir = 'up';
player.stroke = 0;
player.sprinting = false;
player.running = false;
player.stamina = 1;
player.winded = false;

const npcs = NPCS.map((d) =>
  Object.assign(makeEntity(LOOKS[d.look], d.x * TILE, d.y * TILE), {
    home: { x: d.x * TILE, y: d.y * TILE },
    origin: { x: d.x * TILE, y: d.y * TILE },
    roam: (d.roam || 0) * TILE,
    fixed: d.fixed,
    stays: d.stays,
    job: d.job && {
      station: { x: d.job.station[0] * TILE, y: d.job.station[1] * TILE },
      face: d.job.face,
      prop: objects.find((o) => o.key === d.job.prop),
      working: false,
      effectT: 0,
    },
    lines: d.lines,
    nightLines: d.nightLines || d.lines,
    line: null,
    lineI: 0,
    dir: d.fixed || 'down',
    state: 'idle',
    timer: 1 + Math.random() * 3,
    target: null,
    stuck: 0,
    talkT: 0,
    bubble: null,
  }),
);

const entities = [player, ...npcs];

const sheep = SHEEP.map((s) => ({
  x: s.x * TILE,
  y: s.y * TILE,
  dir: Math.random() < 0.5 ? 'left' : 'right',
  state: 'graze',
  timer: Math.random() * 3,
  target: null,
  anim: 0,
  stuck: 0,
  phase: Math.random() * 3,
  baaT: 3 + Math.random() * 12,
  emote: null,
  emoteT: 0,
}));
initHens();
initTrade();
initCave();
initRuin();
initTor();
initDunes();
initTinker();
initBuild();
initIce();
initPeak();
initSkyIsle();
initRoost();
initNursery();
initWildlife();

const cloudRng = mulberry32(42);
const clouds = Array.from({ length: 9 }, (_, i) => ({
  x: cloudRng() * 1600,
  y: cloudRng() * 900,
  v: 5 + cloudRng() * 6,
  img: SPR.clouds[i % SPR.clouds.length],
}));

// ---------- collision ----------

function blocked(x0, y0, x1, y1, self, swim = false) {
  for (let ty = Math.floor(y0 / TILE); ty <= Math.floor((y1 - 0.001) / TILE); ty++) {
    for (let tx = Math.floor(x0 / TILE); tx <= Math.floor((x1 - 0.001) / TILE); tx++) {
      if (!inBounds(tx, ty)) return true;
      if (tileStops(tx, ty, x0, y0, x1, y1, (t, x, y) => (isWet(t) ? !swim || isReef(x, y) : isSolidTile(t))))
        return true;
    }
  }
  if (solidAt(x0, y0, x1, y1)) return true;
  // anyone already caught across a ledge's end can still step off it
  if (acrossTiers(x0, y0, x1, y1) && !(self && acrossTiers(self.x - 5, self.y - 4, self.x + 5, self.y))) return true;
  for (const e of entities) {
    if (e !== self && !e.flying && !riding(e) && x1 > e.x - 5 && x0 < e.x + 5 && y1 > e.y - 4 && y0 < e.y) return true;
  }
  if (swim && !sail) {
    for (const [sx0, sy0, sx1, sy1] of shipBoxes(shipObj.facing, shipObj.x, shipObj.y)) {
      if (x1 > sx0 && x0 < sx1 && y1 > sy0 && y0 < sy1) return true;
    }
  }
  const hull = swim && merchantHull();
  return !!hull && hullsMeet(hull, [x0, y0, x1, y1]);
}

const canStand = (e, x, y) => !blocked(x - 5, y - 4, x + 5, y, e, e.swimming);
const onLand = (x, y) => !blocked(x - 5, y - 4, x + 5, y, player);
const inWater = (x, y) => isWet(groundAt(x, y - 1));

// Slides the entity sideways when it pushes straight into a corner.
function nudge(e, dx, dy) {
  for (let k = 1; k <= 6; k++) {
    for (const s of [-1, 1]) {
      const ox = dy ? s * k : 0;
      const oy = dx ? s * k : 0;
      if (canStand(e, e.x + ox, e.y + oy) && canStand(e, e.x + ox + dx, e.y + oy + dy)) {
        const step = Math.min(k, Math.abs(dx || dy));
        e.x += Math.sign(ox) * step;
        e.y += Math.sign(oy) * step;
        return true;
      }
    }
  }
  return false;
}

function move(e, dx, dy) {
  let moved = false;
  if (dx) {
    if (canStand(e, e.x + dx, e.y)) {
      e.x += dx;
      moved = true;
    } else if (!dy) moved = nudge(e, dx, 0);
  }
  if (dy) {
    if (canStand(e, e.x, e.y + dy)) {
      e.y += dy;
      moved = true;
    } else if (!dx) moved = nudge(e, 0, dy) || moved;
  }
  return moved;
}

function faceToward(e, dx, dy) {
  e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
}

// ---------- input ----------

const boosting = () => keys.has('ShiftLeft') || keys.has('ShiftRight') || touchBoost;

// Sprinting with SHIFT, on foot or in the water, wears the player out: a full bar lasts STAMINA_RUN seconds.
// Walking gets the breath back slowly and standing still faster. Run it right down and there's no more sprinting
// until the bar is back to WINDED. A soak in the hot spring fills a second bar on top, spent first, that resting
// doesn't bring back.
const STAMINA_RUN = 7;
const STAMINA_WALK = 9;
const STAMINA_REST = 4;
const WINDED = 0.35;
const staminaEl = document.getElementById('stamina');
const staminaLine = document.getElementById('stamina-line');
const staminaExtra = document.getElementById('stamina-extra');
const canSprint = () => boosting() && !player.winded;
let staminaShown = -1;

function updateStamina(dt, sprinting, moving) {
  if (sprinting) player.stamina = Math.max(0, player.stamina - dt / STAMINA_RUN);
  else if (player.stamina < 1)
    player.stamina = Math.min(1, player.stamina + dt / (moving ? STAMINA_WALK : STAMINA_REST));
  if (player.stamina <= 0 && !player.winded) {
    player.winded = true;
    muse('Phew... I need to catch my breath.');
  }
  if (player.winded && player.stamina >= WINDED) player.winded = false;
  renderStamina();
}

// Up by `k`, as far as `cap`: the one bar, or with the hot spring's second, two.
function restStamina(k, cap = 1) {
  player.stamina = Math.max(player.stamina, Math.min(cap, player.stamina + k));
  if (player.stamina >= WINDED) player.winded = false;
  renderStamina();
}

// Yellow down to about half, turning orange there and red as it runs out; red too while winded.
const STAMINA_COLORS = [
  [0.15, [224, 52, 42]],
  [0.3, [242, 132, 48]],
  [0.45, [242, 132, 48]],
  [0.6, [242, 194, 48]],
];

function staminaColor(s) {
  const last = STAMINA_COLORS.length - 1;
  if (player.winded || s <= STAMINA_COLORS[0][0]) return `rgb(${STAMINA_COLORS[0][1]})`;
  if (s >= STAMINA_COLORS[last][0]) return `rgb(${STAMINA_COLORS[last][1]})`;
  const i = STAMINA_COLORS.findIndex(([at]) => s < at);
  const [[s0, c0], [s1, c1]] = [STAMINA_COLORS[i - 1], STAMINA_COLORS[i]];
  const k = (s - s0) / (s1 - s0);
  return `rgb(${c0.map((v, j) => Math.round(v + (c1[j] - v) * k))})`;
}

function renderStamina() {
  const v = Math.round(player.stamina * 100);
  if (v === staminaShown && staminaEl.classList.contains('winded') === player.winded) return;
  staminaShown = v;
  const base = Math.min(1, player.stamina);
  const extra = Math.max(0, player.stamina - 1);
  staminaEl.setAttribute('aria-valuemax', extra > 0 ? 200 : 100);
  staminaEl.setAttribute('aria-valuenow', v);
  staminaEl.classList.toggle('winded', player.winded);
  staminaLine.setAttribute('stroke-dasharray', `${(base * 100).toFixed(1)} 100`);
  staminaLine.style.setProperty('--stamina-color', staminaColor(base));
  staminaExtra.setAttribute('stroke-dasharray', `${(extra * 100).toFixed(1)} 100`);
}

function readInput() {
  let ix = 0;
  let iy = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) ix -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) ix += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) iy -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) iy += 1;
  if (stick && !ix && !iy && Math.hypot(stick.dx, stick.dy) > 8) {
    ix = stick.dx;
    iy = stick.dy;
  }
  if (pointer && !ix && !iy) {
    const oy = flight ? flight.y - flight.alt - 12 : sail ? player.y - 30 : player.y - 8;
    const dx = pointer.x / zoom + Math.round(cam.x) - player.x;
    const dy = pointer.y / zoom + Math.round(cam.y) - oy;
    if (Math.hypot(dx, dy) > 6) {
      ix = dx;
      iy = dy;
    }
  }
  const len = Math.hypot(ix, iy);
  return len ? [ix / len, iy / len] : [0, 0];
}

// ---------- walking ----------

function jump() {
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
    for (const n of npcs) if (n.followT > 0 && n.jumpT < 0) n.jumpDelay = 0.12 + Math.random() * 0.1;
    const f = follower;
    if (f && f.stage < GROWN && !f.flying && f.jumpT < 0) f.jumpDelay = 0.15;
    return;
  }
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
function fenceHopSpot() {
  if (indoors || player.swimming || player.flying || hop || sail) return null;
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

function diveSpot() {
  // from up on the mountain it's a fall onto the rocks, not a dive
  if (tierAt(tileX(player.x), tileY(player.y))) return null;
  let [vx, vy] = readInput();
  if (!vx && !vy) [vx, vy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[player.dir];
  for (let d = 2; d <= 56; d += 2) {
    const x = player.x + vx * d;
    const y = player.y + vy * d;
    const t = tileAt(Math.floor(x / TILE), Math.floor((y - 1) / TILE));
    if (t === T.FALL) return null;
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
  if (indoors || hop) return null;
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
    hop = {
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
  hop.dur = 0.35;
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
      vy: -30 - Math.random() * 50,
      life: 0,
      max: 0.5 + Math.random() * 0.5,
    });
  }
  for (let i = 0; i < 8; i++) {
    particles.push({
      type: 'plume',
      x: x + (Math.random() - 0.5) * 12,
      y: y - 6 - Math.random() * 8,
      vx: (Math.random() - 0.5) * 14,
      vy: -18 - Math.random() * 14,
      life: 0,
      max: 1.2 + Math.random() * 0.8,
    });
  }
}

// A singed player trails smoke for a little while after a dip in the lava.
function updateSinged(dt) {
  if (!(player.smokeT > 0)) return;
  player.smokeT -= dt;
  if (Math.random() < dt * 20) {
    const type = Math.random() < 0.4 ? 'plume' : 'smoke';
    particles.push({
      type,
      x: player.x + (Math.random() - 0.5) * 8,
      y: player.y - 8 - Math.random() * 14,
      vx: (Math.random() - 0.5) * 6,
      vy: -16 - Math.random() * 8,
      life: 0,
      max: 0.9 + Math.random() * 0.5,
    });
  }
}

function splash(x, y) {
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
      x: x + (Math.random() - 0.5) * 8,
      y: y - 3,
      vx: (Math.random() - 0.5) * 50,
      vy: -40 - Math.random() * 50,
      life: 0,
      max: 0.55,
    });
  }
}

// Freestyle arm as [shoulder dx, dy, hand dx, dy] from the swimmer's waterline anchor;
// u runs 0..1 as the hand comes out of the water, arcs overhead and goes back in.
function strokeArm(dir, side, u) {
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

function strokeSplash(side) {
  const [, , hx, hy] = strokeArm(player.dir, side, 1);
  const x = player.x + hx;
  const y = player.y - 3 + hy;
  for (let i = 0; i < 5; i++) {
    particles.push({
      type: 'drop',
      x,
      y,
      vx: (Math.random() - 0.5) * 30,
      vy: -25 - Math.random() * 25,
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
  move(player, ix * speed, iy * speed);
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
  if (Math.random() < dt * 14) {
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

function jumpLift(e) {
  return e.jumpT < 0 ? 0 : Math.sin((e.jumpT / JUMP_TIME) * Math.PI) * JUMP_HEIGHT;
}

function updateJump(e, dt) {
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

function updatePlayer(dt) {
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
    player.glide = { vx: ix * speed, vy: iy * speed, t: time };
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
  if (!ice && !move(player, ix * speed * dt, iy * speed * dt) && player.jumpT < 0 && wadeIn(ix, iy)) return;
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
    if (running) {
      for (let i = 0; i < 3; i++) {
        particles.push({
          type: 'dust',
          x: player.x - ix * 4,
          y: player.y - 1,
          vx: -ix * 20 + (Math.random() - 0.5) * 14,
          vy: -iy * 10 - Math.random() * 6,
          life: 0,
          max: 0.3 + Math.random() * 0.15,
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
const onIce = () => !indoors && tileAt(Math.floor(player.x / TILE), Math.floor((player.y - 1) / TILE)) === T.ICE;

// A jump on the ice lands in a long skid, the way the player was sliding or else facing, that no steering checks:
// it carries on to the far edge of the ice or the first thing in the way.
const SKID_SPEED = 150;
const SKID_DRAG = 0.12;
const SKID_END = 25;

function iceSkid() {
  const g = player.glide && time - player.glide.t < 0.1 ? player.glide : null;
  const gs = g ? Math.hypot(g.vx, g.vy) : 0;
  const [fx, fy] =
    gs > 20 ? [g.vx / gs, g.vy / gs] : { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[player.dir];
  const sp = Math.max(SKID_SPEED, gs * 1.2);
  player.glide = { vx: fx * sp, vy: fy * sp, t: time, run: 0, skid: true };
}

function slideOnIce(dt, tx, ty) {
  if (!player.glide || time - player.glide.t > 0.1) player.glide = { vx: 0, vy: 0 };
  const g = player.glide;
  g.t = time;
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
  if (sp > 40 && Math.random() < dt * 14) {
    particles.push({
      type: 'steam',
      x: player.x + (Math.random() - 0.5) * 6,
      y: player.y - 1,
      vx: -g.vx * 0.15,
      vy: -6 - Math.random() * 6,
      life: 0,
      max: 0.35,
    });
  }
}

function updateNpc(n, dt) {
  if (n.talkT > 0) {
    n.talkT -= dt;
    if (n.talkT <= 0) n.bubble.classList.remove('show');
  }
  if (n === mom && momTurn) {
    if (!withinMomEarshot()) momTurn.stale = true;
    if (!momTurn.stale) Object.assign(n, { emote: 'dots', emoteT: 0.2 });
  }
  if (n.emoteT > 0) n.emoteT -= dt;
  updateJump(n, dt);
  if (n.bumpT > 0) n.bumpT -= dt;
  else if (unseen() && grounded() && !sail && sameSpace(n) && Math.hypot(player.x - n.x, player.y - n.y) < 12)
    bumped(n);
  if (n.pending) {
    n.pending.t -= dt;
    if (n.pending.t <= 0) {
      react(n, n.pending);
      n.pending = null;
    }
  }
  if (updateReaction(n, dt)) return;
  // Mom keeps at her cooking with the player beside her; only talking to her stops her
  if (n === mom && !(n.talkT > 0) && momChore(n, dt)) return;
  const near = !player.flying && !unseen() && Math.hypot(player.x - n.x, player.y - n.y) < 30;
  if (near || n.talkT > 0) {
    faceToward(n, player.x - n.x, player.y - n.y);
    n.frame = 0;
    n.state = 'idle';
    n.timer = Math.max(n.timer, 1);
    if (n.job) n.job.prop.active = false;
    return;
  }
  nightHome(n);
  if (n.trip) return nightTrip(n, dt);
  if (festivalNpc(n, dt)) return;
  if (n.job && !n.inside) return updateJob(n, dt);
  if (n.fixed) {
    n.dir = n.fixed;
    n.frame = 0;
    return;
  }
  if (n.state === 'idle') {
    n.frame = 0;
    n.timer -= dt;
    if (n.timer > 0) return;
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * n.roam;
      const tx = n.home.x + Math.cos(a) * r;
      const ty = n.home.y + Math.sin(a) * r;
      if (canStand(n, tx, ty)) {
        n.target = { x: tx, y: ty };
        n.state = 'walk';
        n.stuck = 0;
        return;
      }
    }
    n.timer = 1;
    return;
  }
  const dx = n.target.x - n.x;
  const dy = n.target.y - n.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2 || n.stuck > 0.4) {
    n.state = 'idle';
    n.timer = 1.5 + Math.random() * 3.5;
    return;
  }
  const sp = 28 * dt;
  if (!move(n, (dx / dist) * sp, (dy / dist) * sp)) n.stuck += dt;
  faceToward(n, dx, dy);
  n.anim += dt * 6;
  n.frame = Math.floor(n.anim) % 4;
}

// After dark each shopkeeper shuts up and goes home to bed, and at dawn heads back out to work.
const NIGHT_HOMES = {
  smith: 'smithy',
  tanner: 'tannery',
  weaver: 'weaverHouse',
  seamstress: 'seamstressHouse',
  baker: 'bakery',
  carpenter: 'workshop',
  gardener: 'cottage',
  fisher: 'fishShack',
};
const roomDoor = (r) => ({ x: (r.door + 0.5) * TILE, y: r.doorY * TILE - 4 });

function nightHome(n) {
  const key = NIGHT_HOMES[n.look.id];
  if (!key || n.followT > 0 || fest.on || n.festGoing || isNight() === !!n.inside) return;
  const r = ROOMS[key];
  const out = standSpotNear(n, doorX(r.building), r.building.y + 12);
  if (n.job) Object.assign(n.job, { working: false }).prop.active = false;
  if (n.inside) {
    n.inside = null;
    n.home = { ...n.origin };
    n.trip = [{ ...roomDoor(r), through: out }, n.home];
  } else {
    const bed = objects.find((o) => o.key === 'bed' && inRoom(r, o));
    n.inside = key;
    n.home = standSpotNear(n, bed.x + 18, bed.y - 2);
    n.trip = [{ ...out, through: roomDoor(r) }, n.home];
  }
}

// Walks `n` leg by leg along `n.trip`, stepping through the door at the end of a leg that has one.
function nightTrip(n, dt) {
  const leg = n.trip[0];
  if (!stroll(n, leg.x, leg.y, dt)) return;
  n.trip.shift();
  if (leg.through) Object.assign(n, leg.through);
  if (!n.trip.length) Object.assign(n, { trip: null, state: 'idle', timer: 1, frame: 0, stuck: 0, dir: 'down' });
}

// Shopkeepers mind their stall, and every so often step over to their workstation.
function updateJob(n, dt) {
  const j = n.job;
  const spot = j.working ? j.station : n.home;
  const dx = spot.x - n.x;
  const dy = spot.y - n.y;
  const d = Math.hypot(dx, dy);
  j.prop.active = false;
  if (d > 1.5 && n.stuck < 0.6) {
    const sp = 30 * dt;
    if (!move(n, (dx / d) * sp, (dy / d) * sp)) n.stuck += dt;
    faceToward(n, dx, dy);
    n.anim += dt * 6;
    n.frame = Math.floor(n.anim) % 4;
    return;
  }
  n.frame = 0;
  n.dir = j.working ? j.face : 'down';
  if (j.working) {
    j.prop.active = true;
    j.effectT -= dt;
    if (j.effectT <= 0) j.effectT = WORK[n.look.id](n, j.prop);
  }
  n.timer -= dt;
  if (n.timer > 0) return;
  j.working = !j.working;
  n.stuck = 0;
  n.timer = j.working ? 6 + Math.random() * 4 : 8 + Math.random() * 8;
}

// What each trade looks and sounds like at its workstation; returns the delay until the next beat.
const WORK = {
  baker(n, o) {
    for (let i = 0; i < 3; i++) {
      particles.push({
        type: 'ember',
        x: o.x + (Math.random() - 0.5) * 8,
        y: o.y - 8,
        vx: (Math.random() - 0.5) * 10,
        vy: -18 - Math.random() * 14,
        life: 0,
        max: 0.6 + Math.random() * 0.4,
      });
    }
    return 0.5;
  },
  weaver(n, o) {
    Sfx.thunk(0.25 * earshot(o.x, o.y));
    return 0.4;
  },
  seamstress(n, o) {
    particles.push({
      type: 'sparkle',
      x: o.x + (Math.random() - 0.5) * 8,
      y: o.y - 8 - Math.random() * 14,
      vx: 0,
      vy: -4,
      life: 0,
      max: 0.4,
    });
    return 0.7;
  },
  carpenter(n, o) {
    Sfx.swish(0.5 * earshot(o.x, o.y));
    for (let i = 0; i < 3; i++) {
      particles.push({
        type: 'chip',
        x: o.x + (Math.random() - 0.5) * 10,
        y: o.y - 9,
        vx: (Math.random() - 0.5) * 40,
        vy: -20 - Math.random() * 20,
        c: i % 2 ? '#d9b07a' : '#f4e0b0',
        life: 0,
        max: 0.4,
      });
    }
    return 0.45;
  },
  gardener(n, o) {
    for (let i = 0; i < 4; i++) {
      particles.push({
        type: 'drop',
        x: o.x + (Math.random() - 0.5) * 16,
        y: o.y - 12,
        vx: (Math.random() - 0.5) * 10,
        vy: 10 + Math.random() * 10,
        life: 0,
        max: 0.25,
      });
    }
    return 0.3;
  },
  tanner(n, o) {
    o.shakeT = 0.15;
    Sfx.swish(0.5 * earshot(o.x, o.y));
    for (let i = 0; i < 3; i++) {
      particles.push({
        type: 'chip',
        x: o.x - 2,
        y: o.y - 14,
        vx: 10 + Math.random() * 20,
        vy: -20 - Math.random() * 20,
        c: '#d8b484',
        life: 0,
        max: 0.4,
      });
    }
    return 0.6;
  },
};

function nearNpc() {
  let best = null;
  let bestD = 36;
  for (const n of npcs) {
    if (n.followT > 0 || !sameSpace(n)) continue;
    const d = Math.hypot(n.x - player.x, n.y - player.y);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

function talk() {
  const best = nearNpc();
  if (!best) return false;
  if (unseen()) {
    spook(best, true);
    return true;
  }
  const special =
    welcomeGift(best) ||
    dogTalk(best) ||
    spinWool(best) ||
    tradeTalk(best) ||
    archerTalk(best) ||
    fisherTalk(best) ||
    nurseryTalk(best) ||
    roostTalk(best);
  if (!special) npcSay(best, eggLine(best) || tipLine(best) || skyLine(best) || nextLine(best));
  faceToward(player, best.x - player.x, best.y - player.y);
  return true;
}

// ---------- under the veil cloak ----------

// What the player has in hand, which shows while they don't.
function floatingThing() {
  if (dog.state === 'carried') return 'dog';
  if (carried) return 'egg';
  const item = carriedOut();
  return item && ITEMS[item].name.toLowerCase();
}

// A voice from nowhere: they look all about for whoever spoke, and the one spoken to says so.
let ghostHinted = false;
function spook(n, reply) {
  Object.assign(n, { lookT: 1.6, emote: 'question', emoteT: 1.8 });
  if (!reply) return;
  const thing = floatingThing();
  npcSay(n, thing ? ghostReply(n.look.id, 'float').replace('{thing}', thing) : ghostReply(n.look.id, 'voice'));
  if (ghostHinted) return;
  ghostHinted = true;
  muse("Nobody can see me in this cloak. I'd have to take it off to really talk to anyone.");
}

// "Boo!" from nowhere sends villagers running, all but the few who know better; in plain sight it's just a laugh.
function booed(n, reply) {
  faceToward(n, player.x - n.x, player.y - n.y);
  if (!unseen()) {
    Object.assign(n, { emote: 'smile', emoteT: 1.8 });
    if (reply) npcSay(n, ghostReply(n.look.id, 'booSeen'));
    return;
  }
  const wise = GHOST_WISE.has(n.look.id);
  Object.assign(n, { emote: wise ? 'dots' : 'exclaim', emoteT: 1.8, jumpT: wise ? -1 : 0 });
  if (!wise && !n.fixed && !n.stays) n.fleeT = 2.4;
  if (reply) npcSay(n, ghostReply(n.look.id, 'boo'));
}

// Walking into someone who can't see you.
function bumped(n) {
  faceToward(n, player.x - n.x, player.y - n.y);
  Object.assign(n, { bumpT: 5, jumpT: 0, emote: 'exclaim', emoteT: 1.8 });
  npcSay(n, ghostReply(n.look.id, 'bump'));
}

// A tip some villagers give on every other word until the player has acted on it.
const TIPS = {
  chief: {
    needed: () => !hasMap(),
    text: "There's an old sea map on the wall of the great hall, {name}. Take it, you'll need it out on the water. Press M to read it.",
  },
  archer: {
    needed: () => !has('bow'),
    text: "Want a bow of your own? Take some wool to the weaver and she'll spin you string. Then bring the smith 1 wood and 1 string.",
  },
  baker: {
    needed: () => !stats.cooked,
    text: 'Caught a fish, {name}? Hold it over a fire and grill it. Apples bake nicely too. A hot meal puts a spring in your step!',
  },
  weaver: {
    needed: () => (!has('bow') && !haveOf('string')) || (has('backpack') && !has('haversack') && (bag.wool || 0) >= 2),
    text: () =>
      !has('bow') && !haveOf('string')
        ? "Got any wool, dear? Bring it to me and I'll spin it into string. The shepherd has plenty, if you lend him a hand."
        : "That's good wool you're carrying, dear. Bring me 4 wool and 2 string and ask for a haversack. Room for two more things.",
  },
  fisher: {
    needed: () => eelsWanted() || (has('fishLog') && kindsCaught() < FISH_IDS.length),
    text: () =>
      eelsWanted()
        ? 'Need fire eels, {name}? They only bite in hot water. Sail up to the fire mountain, due north, and cast where the sea steams. Or try the hot spring up the east stairs from the square. Tap F fast when one bites!'
        : fisherTip(),
  },
  tanner: {
    needed: () =>
      needsSaddle() || (has('backpack') && (!has('toolBelt') || (has('hide') && (!has('pouch') || !has('kitbag'))))),
    text: () =>
      needsSaddle()
        ? "Grown yourself a dragon, have you? You'll want a saddle before you climb on. Bring me 3 hides and ask for one."
        : !has('toolBelt')
          ? "Pack filling up, {name}? Bring me two hides and I'll make you a tool belt with four pouches on it. Deer and boar in the south woods give hides."
          : !has('pouch')
            ? "That's a fine hide you've got! Bring me two and I'll stitch you a hunter's pouch. Room for two more things in your pack."
            : 'Still short of room? Bring me 4 hides and 2 string and ask for a kit bag. Two more things, slung over your shoulder.',
  },
  seamstress: {
    needed: () => has('backpack') && (!keeper('cold') || !has('fireJacket') || (!has('pocketVest') && packCramped())),
    text: () =>
      !has('pocketVest') && packCramped()
        ? 'Bursting at the seams, that pack! Bring me 1 hide, 2 wool and 1 string and ask for a pocket vest. Room for two more things.'
        : !keeper('cold')
          ? "Going out to the frozen isle in that tunic, {name}? You'd freeze solid! Bring me 4 hides and 2 wool and I'll sew you a thick fur coat."
          : 'Near the fire mountain the very air burns. Bring me 2 fire eels and 2 wool for a fireproof jacket. Eels love hot water, even the hot spring.',
  },
  carpenter: {
    needed: () => has('bow') && upgrades.bow < BOWS.length - 1,
    text: () =>
      upgrades.bow
        ? 'That longbow could go farther yet. Bring me 2 hides, 1 iron and 1 string and ask for a horn bow.'
        : "A bow, eh? Bring me 3 wood and 1 string and ask for a longbow. It'll shoot half as far again.",
  },
  gardener: {
    needed: () => !stats.harvested,
    text: () =>
      !has('hoe')
        ? 'Want to grow your own, {name}? Get a hoe from the smith and dig a patch in the fields by the scarecrows. Then come back for seeds!'
        : !has('wateringCan')
          ? 'Seeds want water, {name}. One of my watering cans will see them right. Water them once a day.'
          : 'Hold a seed out of your backpack and press X beside your patch to plant it. Water it each day, and a rainbow, they say, ripens anything at once.',
  },
  smith: {
    needed: () => has('pickaxe') && !has('torch') && !stats.caves,
    text: "Heard of the ice cave on the frozen isle? Ice all round the mouth and black as pitch inside. Bring me 1 wood and 1 wool and I'll make you a torch.",
  },
};

const packCramped = () => held().length >= packSize() - 1;
// Once the hermit or the seamstress has said a fireproof jacket is needed, until there are eels enough for one.
const eelsWanted = () => !has('fireJacket') && (bag.eel || 0) < 2 && (stats.hermitEgg || stats.jacketAsked);
const needsSaddle = () => !has('saddle') && dragons.some((d) => d.stage === GROWN && !d.saddled);

// `text` may be a function, for tips that change as the player gets on.
function tipLine(n) {
  const tip = TIPS[n.look.id];
  if (!tip || !tip.needed() || (n.tipTold = (n.tipTold || 0) + 1) % 2 === 0) return null;
  return typeof tip.text === 'function' ? tip.text() : tip.text;
}

// Cycles through an NPC's lines (their `nightLines` after dark), some of which are worked out when said.
// A story or situation line (`line`) comes first whenever it changes, then every other time.
function nextLine(n) {
  if (n.line !== n.saidLine) {
    n.saidLine = n.line;
    n.turn = 0;
  }
  if (n.line && n.turn++ % 2 === 0) return n.line;
  const lines = festivalLines(n) || (isNight() ? n.nightLines : n.lines);
  const line = lines[n.lineI++ % lines.length];
  return typeof line === 'function' ? line() : line;
}

function npcSay(n, text, generated = false) {
  if (!n.bubble) {
    n.bubble = document.createElement('div');
    n.bubble.className = 'bubble';
    bubbleLayer.appendChild(n.bubble);
  }
  if (!generated) text = touchWords(text);
  if (!text) return;
  if (!generated) {
    const pet = follower || dragons[dragons.length - 1];
    text = text
      .replace(/\{name\}/g, player.name)
      .replace(/\{lad\}/g, player.look.id === 'female' ? 'lass' : 'lad')
      .replace(/\{dragon\}/g, pet ? pet.name : 'your dragon');
    learnFrom(n, text);
  }
  // Mom reminding them about their backpack, or sending them to the smith for an axe, starts that quest
  if (n === mom && withinMomEarshot()) {
    if (/\bback ?pack\b/i.test(text)) stats.momBag = 1;
    if (/\baxe\b/i.test(text)) stats.momAxe = 1;
  }
  // the smith telling them they can craft things themselves opens up crafting
  if (n.look.id === 'smith' && /\bcraft/i.test(text) && sameSpace(n) && Math.hypot(player.x - n.x, player.y - n.y) < 80)
    stats.craftTold = 1;
  n.bubble.textContent = text;
  n.bubble.classList.add('show');
  n.talkT = 2.5 + text.length * 0.05;
  Sfx.babble(VOICES[n.look.id] || 250, text, earshot(n.x, n.y));
}

// NPCs in earshot react to what the player says: the addressed or nearest one replies, others emote.
function hear(text) {
  if (sphinxHears(text)) return;
  const [lx, ly] = flight ? [flight.x, flight.y] : sail ? [shipObj.x, shipObj.y] : [player.x, player.y];
  const byDist = (list, r) =>
    list
      .map((n) => [n, Math.hypot(n.x - lx, n.y - ly)])
      .filter(([, d]) => d < r)
      .sort((a, b) => a[1] - b[1]);
  const nearD = byDist(npcs.filter(sameSpace), 80);
  const near = nearD.map(([n]) => n);
  const topic = chatTopic(text);
  // The dragon in `pool` within `r` the words are meant for: one called by name, or the nearest, unless a person
  // is addressed or stands clearly closer.
  const dragonFor = (pool, r) => {
    const named = pool.filter((d) => SPECIES_NAMES[d.species].test(text) || calledBy(d, text));
    if (named.length) pool = named;
    const [hit] = byDist(pool, r);
    const npcFirst = near.some((n) => addresses(n.look.id, text)) || (nearD.length && nearD[0][1] + 30 < hit?.[1]);
    return hit && (named.length || /\b(dragons?|baby)\b/i.test(text) || !npcFirst) ? hit[0] : null;
  };
  if (topic === 'follow' || topic === 'stop') {
    const d = dragonFor(
      topic === 'follow'
        ? dragons.filter((d) => d !== follower && !(flight && flight.dragon === d))
        : [follower].filter(Boolean),
      topic === 'follow' ? 90 : 140,
    );
    if (d) return commandDragon(d, topic);
  }
  if (HUNT_WORDS.test(text) && !flight && follower) {
    const d = dragonFor([follower], 200);
    if (d) return askToHunt(d);
  }
  if (EAT_WORDS.test(text) && !flight && !sail) {
    const d = dragonFor(
      dragons.filter((d) => d.stage < GROWN || d.perched),
      120,
    );
    if (d) return askToEat(d);
  }
  if (!near.length || (!unseen() && teachHears(text, near))) return;
  const tools = topic === 'forge' || (topic === 'wares' && /\btools?\b/i.test(text));
  const makerId = topic === 'craft' ? recipeFor(text).maker : tools ? 'smith' : topic === 'clothes' && 'seamstress';
  const maker = makerId && near.find((n) => n.look.id === makerId);
  const speaker = near.find((n) => addresses(n.look.id, text)) || maker || near[0];
  for (const n of near) {
    n.pending = { t: 0.35 + Math.random() * 0.35 + (n === speaker ? 0.25 : 0), topic, text, reply: n === speaker };
  }
}

const SPECIES_NAMES = {
  nightFury: /\b(shadow ?)?fangs?\b/i,
  lightFury: /\b(moon ?)?frosts?\b/i,
  thunderdrum: /\b(jungle ?)?bellows?\b/i,
  terribleTerror: /\b(dune ?)?sparks?\b/i,
  skrill: /\b(storm ?)?strikers?\b/i,
  tideGlider: /\b(tide ?)?gliders?\b/i,
  cloudDragon: /\bcloud ?dragons?\b/i,
};

const calledBy = (d, text) => new RegExp(`\\b${d.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text);

// "Follow me" makes a dragon the one that comes along (the old one stays put); "stay" sends it home.
function commandDragon(d, topic) {
  d.emoteT = 1.8;
  if (topic === 'follow') {
    setFollower(d);
    d.emote = 'heart';
  } else {
    setFollower(null);
    d.emote = 'note';
  }
  if (d.stage === GROWN) Sfx.flap(earshot(d.x, d.y));
  else Sfx.chirp(earshot(d.x, d.y));
}

// Once the egg leaves the ruin, egg talk (and all of the hermit's hints) moves on with the story.
function storyTopic(n, topic) {
  if (eggStage === 'ruin') return topic;
  const born = eggStage === 'hatched' || eggStage === 'grown';
  if (born && (topic === 'dragon' || (topic === 'fish' && n.look.id === 'fisher'))) return eggStage;
  const hint = n.look.id === 'hermit' && ['help', 'question', 'dragon', 'other'].includes(topic);
  if (topic !== 'egg' && !hint) return topic;
  return born ? eggStage : 'eggFound';
}

function react(n, { topic: heard, text, reply }) {
  if (heard === 'boo') return booed(n, reply);
  if (unseen()) return spook(n, reply);
  const topic = storyTopic(n, heard);
  faceToward(n, player.x - n.x, player.y - n.y);
  n.emote = TOPIC_EMOTES[topic] || 'dots';
  n.emoteT = 1.8;
  if (topic === 'dance' && !n.fixed) n.danceT = 2.4;
  if (!reply) return;
  if (topic !== 'insult' && welcomeGift(n)) return;
  const egg = (topic === 'eggFound' || topic === 'hatch') && eggLine(n, true);
  if (egg) return npcSay(n, egg);
  if (topic === 'craft' && askCraft(n, text)) return;
  if (seamstressHears(n, text)) return;
  if ((topic === 'string' || topic === 'cloth' || topic === 'sheep') && spinWool(n, text)) return;
  if ((topic === 'shop' || topic === 'wares') && tradeTalk(n)) return;
  if (topic === 'roost' && roostChat(n)) return;
  if (topic === 'ride' && !dragons.some((d) => d.stage === GROWN && d.saddled))
    return npcSay(n, "Ride what? You'll need a grown dragon with a saddle on first.");
  // asking Mom for food gets a pot on the hearth, before she answers, so what she says can follow what she does
  if (n === mom) return replyAsMom(text, topic, topic === 'food' && startStew());
  npcSay(n, npcReply(n.look.id, topic));
  playerSayT = Math.min(playerSayT, 0.01);
  if (n.fixed || n.stays) return;
  if (topic === 'follow' || topic === 'ride') n.followT = 45;
  if (topic === 'ride') n.wantsRide = true;
  if (topic === 'stop' && n.followT > 0) {
    n.followT = 0;
    n.wantsRide = false;
    n.home = { x: n.x, y: n.y };
  }
  if (topic === 'insult') n.fleeT = 0.7;
}

let momTurn = null;
// Each visit home is one conversation session: it starts with the first word to Mom after coming in, and when the
// player walks back out she sums up what was said into her insights (see server.mjs).
let momSession = null;
// Where there's no dialogue server for this player (a static host like GitHub Pages, the game opened as a file, or a
// server locked with a key they don't have), Mom quietly sticks to her scripted lines and the game stops asking.
// Only a server that's there but can't get an answer from the model shows the "offline" notice.
let dialogueServer = true;
const noServer = (status) => status === 401 || status === 404 || status === 405 || status === 501;

// A server locked with DIALOGUE_KEY answers only requests that carry it. Opening the game once with
// ?dialogue=<key> keeps the key in this browser (and takes it out of the address bar); ?dialogue= on its own forgets it.
const DIALOGUE_KEY_STORE = 'hw-dialogue-key';
// the key given in the address this time, if any ('' to forget it), for the start screen to check
const dialogueKeyEntry = new URL(location.href).searchParams.get('dialogue');
{
  const url = new URL(location.href);
  const key = dialogueKeyEntry;
  if (key !== null) {
    try {
      if (key) localStorage.setItem(DIALOGUE_KEY_STORE, key);
      else localStorage.removeItem(DIALOGUE_KEY_STORE);
    } catch (e) {
      /* storage unavailable */
    }
    url.searchParams.delete('dialogue');
    history.replaceState(null, '', url);
  }
}
// On the start screen, a little notice says whether the key from the address works on this server.
async function checkDialogueKey() {
  const notice = document.getElementById('dialogue-notice');
  if (dialogueKeyEntry === null || !notice) return;
  const show = (kind, title, text) => {
    notice.className = 'dialogue-notice ' + kind;
    notice.replaceChildren(
      Object.assign(document.createElement('strong'), { textContent: title }),
      document.createTextNode(text),
    );
    notice.hidden = false;
    setTimeout(() => {
      notice.classList.add('gone');
      setTimeout(() => {
        notice.hidden = true;
      }, 650);
    }, 7000);
  };
  if (!dialogueKeyEntry) return show('info', 'DIALOGUE KEY FORGOTTEN', 'Mom will use her usual lines here.');
  let res;
  try {
    res = await fetch('/api/dialogue/check', {
      method: 'POST',
      headers: dialogueHeaders(),
      body: '{}',
      signal: AbortSignal.timeout(8000),
    });
  } catch (e) {
    return show('warn', 'DIALOGUE KEY SAVED', "Couldn't reach a dialogue server to check it.");
  }
  if (res.status === 401) {
    try {
      localStorage.removeItem(DIALOGUE_KEY_STORE);
    } catch (e) {
      /* storage unavailable */
    }
    return show('bad', 'DIALOGUE KEY NOT ACCEPTED', 'Check the key and open the link again.');
  }
  if (noServer(res.status))
    return show('warn', 'DIALOGUE KEY SAVED', "There's no dialogue server here, so Mom uses her usual lines.");
  if (!res.ok) return show('warn', 'DIALOGUE KEY SAVED', "Couldn't check it right now.");
  const { locked, model } = await res.json().catch(() => ({}));
  if (!locked) return show('info', 'NO KEY NEEDED', 'Live dialogue is open on this server.');
  show(
    model ? 'ok' : 'warn',
    'LIVE DIALOGUE UNLOCKED',
    model ? 'Mom will speak her own mind!' : 'But the server has no model key set yet.',
  );
}

function dialogueHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  try {
    const key = localStorage.getItem(DIALOGUE_KEY_STORE);
    if (key) headers.Authorization = 'Bearer ' + key;
  } catch (e) {
    /* storage unavailable */
  }
  return headers;
}

// Mom's memory of this adventure (what was said, her notebook of what the player told her, and her insights) lives
// in this browser, tied to the save by its conversationId, so every player and every new game has its own. It goes
// with each line to the dialogue server, which keeps nothing and sends back the updated memory.
const MOM_MEMORY_KEY = 'hw-mom-memory';
function loadMomMemory(id = conversationId) {
  try {
    const stored = JSON.parse(localStorage.getItem(MOM_MEMORY_KEY));
    if (stored && stored.id === id) return stored.memory;
  } catch (e) {
    /* storage unavailable */
  }
  return {};
}
function saveMomMemory(memory, id = conversationId) {
  try {
    localStorage.setItem(MOM_MEMORY_KEY, JSON.stringify({ id, memory }));
  } catch (e) {
    /* storage full or unavailable */
  }
}

function endMomSession() {
  momSession = null;
  const id = conversationId;
  const memory = loadMomMemory(id);
  if (!id || !dialogueServer || !memory.turns?.length) return;
  fetch('/api/npcs/mom/session-end', {
    method: 'POST',
    headers: dialogueHeaders(),
    body: JSON.stringify({ memory }),
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((done) => {
      // only her insights change; anything said since the summary began is kept
      if (done && conversationId === id)
        saveMomMemory({ ...loadMomMemory(id), insights: done.insights, insightsThrough: done.insightsThrough }, id);
    })
    .catch(() => {});
}

const withinMomEarshot = () => sameSpace(mom) && Math.hypot(player.x - mom.x, player.y - mom.y) < 80;

async function replyAsMom(message, topic, startedStew = false) {
  if (!withinMomEarshot()) return;
  if (momTurn) return toast('MOM', 'Give her a moment to answer.');
  const turn = { stale: false };
  momTurn = turn;
  try {
    if (!conversationId) {
      conversationId = crypto.randomUUID();
      saveGame();
    }
    if (!dialogueServer) throw new Error('No dialogue server');
    const id = conversationId;
    momSession ||= crypto.randomUUID();
    const context = {
      name: player.name,
      hero: player.look.id,
      day: dayCount,
      night: isNight(),
      backpack: has('backpack'),
      toolBelt: has('toolBelt'),
      eggStage,
      stew: startedStew ? 'started' : stewStatus(),
    };
    const response = await fetch('/api/npcs/mom/chat', {
      method: 'POST',
      headers: dialogueHeaders(),
      body: JSON.stringify({
        turnId: crypto.randomUUID(),
        session: momSession,
        message,
        context,
        memory: loadMomMemory(id),
      }),
      signal: AbortSignal.timeout(95000),
    });
    if (noServer(response.status)) dialogueServer = false;
    if (!response.ok) throw new Error('Dialogue unavailable');
    const { reply, memory } = await response.json();
    if (typeof reply !== 'string' || !reply.trim()) throw new Error('Empty reply');
    if (memory && conversationId === id) saveMomMemory(memory, id);
    if (!turn.stale && withinMomEarshot()) npcSay(mom, reply, true);
    window.trackEvent?.('mom_chat', { live: true });
  } catch (e) {
    // a request that can't even be sent means there's nothing at the other end (opened as a file, say)
    if (e instanceof TypeError) dialogueServer = false;
    if (!turn.stale && withinMomEarshot()) {
      const food =
        topic === 'food' &&
        (startedStew
          ? pickLine('stewAsked', ['Stew it is. Give me a few minutes.', "Hungry? Sit. I'll get the pot on."])
          : stewLine());
      npcSay(mom, food || npcReply('mom', topic));
      if (dialogueServer) toast('DIALOGUE OFFLINE', 'Mom is using her usual lines.');
      window.trackEvent?.('mom_chat', { live: false });
    }
  } finally {
    if (!turn.stale && withinMomEarshot()) playerSayT = Math.min(playerSayT, 0.01);
    momTurn = null;
  }
}

// Dancing, fleeing and following override the usual roaming; returns true when handled.
function updateReaction(n, dt) {
  if (riding(n)) {
    updatePassenger(n, dt);
    return true;
  }
  if (n.craft) {
    updateCraft(n, dt);
    return true;
  }
  if (n.lookT > 0) {
    n.lookT -= dt;
    n.dir = ['left', 'right', 'down', 'up'][Math.floor(n.lookT * 3) % 4];
    n.frame = 0;
    return true;
  }
  if (n.danceT > 0) {
    n.danceT -= dt;
    n.dir = ['down', 'left', 'up', 'right'][Math.floor(time * 7) % 4];
    n.frame = 1;
    return true;
  }
  if (n.fleeT > 0) {
    n.fleeT -= dt;
    const dx = n.x - player.x;
    const dy = n.y - player.y;
    const d = Math.hypot(dx, dy) || 1;
    move(n, (dx / d) * 70 * dt, (dy / d) * 70 * dt);
    n.anim += dt * 9;
    n.frame = Math.floor(n.anim) % 4;
    if (n.fleeT <= 0) n.home = { x: n.x, y: n.y };
    return true;
  }
  if (n.followT > 0) {
    n.followT -= dt;
    if (n.followT <= 0) {
      n.home = { x: n.x, y: n.y };
      n.wantsRide = false;
      npcSay(n, "I'd best stay here.");
      return true;
    }
    const dx = player.x - n.x;
    const dy = player.y - n.y;
    const d = Math.hypot(dx, dy);
    faceToward(n, dx, dy);
    if (player.flying || player.swimming || d < 24) {
      n.frame = 0;
      return true;
    }
    const sp = (d > 60 ? 95 : 62) * dt;
    move(n, (dx / d) * sp, (dy / d) * sp);
    n.anim += dt * 8;
    n.frame = Math.floor(n.anim) % 4;
    return true;
  }
  return false;
}

const playerBubble = document.createElement('div');
playerBubble.className = 'bubble player';
bubbleLayer.appendChild(playerBubble);
let playerSayT = 0;

function say(text) {
  playerBubble.textContent = text;
  playerBubble.classList.add('show');
  playerSayT = 3 + text.length * 0.06;
  Sfx.babble(VOICES[player.look.id], text);
  hear(text);
}

// The player thinking aloud: shown over their head, but nobody hears it.
function muse(text) {
  text = touchWords(text);
  playerBubble.textContent = text;
  playerBubble.classList.add('show');
  playerSayT = 2.5 + text.length * 0.05;
}

// Screen point (world pixels) just above the player's head, wherever they are.
function playerHead() {
  const [x, y] = headPos();
  return [x, carrying() ? y - 10 : y];
}

function headPos() {
  if (flight) return [flight.x, flight.y - flight.alt - 50];
  if (sail) {
    const d = deckPos();
    return [d.x, shipObj.y - d.lift - 20];
  }
  if (hop)
    return [
      player.x,
      player.y - 24 - hop.lift0 - (hop.lift1 - hop.lift0) * hop.t - Math.sin(hop.t * Math.PI) * (hop.arc ?? 16),
    ];
  if (deep.on) return diverTop();
  if (player.swimming && inWater(player.x, player.y)) return [player.x, player.y - 18];
  return [player.x, player.y - 24 - jumpLift(player)];
}

// ---------- dragon riding ----------

// Distance from the player to the nearest edge of a collider box.
function boxDist(c) {
  const dx = Math.max(c.x0 - player.x, 0, player.x - c.x1);
  const dy = Math.max(c.y0 - player.y, 0, player.y - c.y1);
  return Math.hypot(dx, dy);
}

// The grown dragon sitting close enough to climb on, if any.
function nearDragon() {
  if (flight || sail || hop) return null;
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
function rideDragon(d) {
  if (d.saddled) return mount(d);
  if (has('saddle')) return saddleUp(d);
  faceToward(player, d.x - player.x, d.y - player.y);
  muse(`Bareback? I'd slide right off ${d.name}. The tanner could make me a saddle from 3 hides.`);
}

function saddleUp(d = nearDragon()) {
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
function mountPrompt(d) {
  if (d.saddled) return `SPACE  Ride ${d.name}`;
  if (!has('saddle')) return `${d.name} needs a saddle before you can ride. The tanner makes one from 3 hides`;
  return `SPACE  Put the saddle on ${d.name}`;
}

// A short jump between the ground and the dragon's back; `lift` is visual height.
function startHop(tx, ty, lift0, lift1, done) {
  hop = { fx: player.x, fy: player.y, tx, ty, lift0, lift1, t: 0, done };
  player.jumpT = -1;
  player.flying = true;
  faceToward(player, tx - player.x, ty - player.y);
}

function updateHop(dt) {
  hop.t = Math.min(1, hop.t + dt / (hop.dur || 0.45));
  const u = hop.climb ? climbPhase(hop.t, hop.moves).rise : hop.t;
  player.x = hop.fx + (hop.tx - hop.fx) * u;
  player.y = hop.fy + (hop.ty - hop.fy) * u;
  if (hop.t >= 1) {
    const done = hop.done;
    hop = null;
    done();
  }
}

function mount(dragon) {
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
    (n) => n.wantsRide && n.followT > 0 && sameSpace(n) && Math.hypot(n.x - flight.x, n.y - flight.y) < PASSENGER_REACH,
  );
  if (!n) return;
  passenger = n;
  dust(n.x, n.y);
  Object.assign(n, {
    chatT: 6 + Math.random() * 3,
    looped: false,
    jumpT: -1,
    danceT: 0,
    fleeT: 0,
    emote: 'exclaim',
    emoteT: 1.8,
  });
  npcSay(n, npcReply(n.look.id, 'takeoff'));
}

function updatePassenger(n, dt) {
  const f = flight;
  Object.assign(n, { x: f.x, y: f.y, frame: 0 });
  if (f.loop >= 0 && !n.looped) npcSay(n, npcReply(n.look.id, 'loop'));
  n.looped = f.loop >= 0;
  n.chatT -= dt;
  if (n.chatT > 0 || n.talkT > 0 || playerSayT > 0 || f.mode !== 'fly') return;
  n.chatT = 14 + Math.random() * 10;
  npcSay(n, npcReply(n.look.id, 'aboard'));
}

// Down beside the rider; one told to stay while aloft stays wherever they're set down.
function alight(n, s) {
  passenger = null;
  const out = s.px > s.x ? 1 : -1;
  Object.assign(n, standSpotNear(n, s.px + out * 14, s.py), { stuck: 0, jumpT: 0, emote: 'heart', emoteT: 1.8 });
  if (n.followT > 0) n.followT = 45;
  else n.home = { x: n.x, y: n.y };
  dust(n.x, n.y);
  npcSay(n, npcReply(n.look.id, 'landed'));
}

// Where a passenger's head is in the air, a little behind the rider's.
function passengerHead() {
  const back = -Math.sign(FACE_VEC[flight.face || flight.dir][0]) * 14;
  return [flight.x + back, flight.y - flight.alt - 46];
}

// Up and away on the dragon's back, from where it stood or caught up out of the sea.
let lastRidden = null;
function takeWing(dragon, x, y, alt, dir) {
  stowPack();
  flight = {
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
  PLASMA = DRAGON_SPECIES[dragon.species].breath;
  BREATH = breathOf(dragon.species);
  player.flying = true;
  lastRidden = dragon;
  dragon.stayBy = false;
}

// Who comes for the player when they fall through the ice: the saddled dragon they last rode, or the one following.
function rescuer() {
  const ok = (b) =>
    b &&
    dragons.includes(b) &&
    b.stage === GROWN &&
    b.saddled &&
    !b.hunt &&
    Math.hypot(b.x - player.x, b.y - player.y) < 900;
  return [lastRidden, follower].find(ok) || null;
}

// The dragon on the wing over a swimmer, near enough to call down to scoop them up.
function dragonOverhead() {
  const b = rescuer();
  return b && !b.rescue && !b.perched && !b.ridden && Math.hypot(b.x - player.x, b.y - player.y) < 200 ? b : null;
}

function callDown(b) {
  b.rescue = true;
  muse(`${b.name}! Down here!`);
}

// A low swoop over the water to the player, who's caught up onto its back as it passes.
const RESCUE_SPEED = 240;
function updateRescue(b, dt) {
  if (b.perched) takeOff(b);
  if (!player.swimming || flight || sail || hop || deep.on) {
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

function landingSpot() {
  if (aloft() || sky.shift) return null;
  const x = Math.round(flight.x);
  const y = Math.round(flight.y);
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

function land() {
  const spot = landingSpot();
  if (!spot) return;
  flight.mode = 'landing';
  flight.land = spot;
}

function finishLanding() {
  const s = flight.land;
  const d = flight.dragon.obj;
  d.x = s.x;
  d.y = s.y;
  d.hidden = false;
  d.faceRight = FACE_VEC[flight.face || flight.dir][0] > 0;
  d.col.off = false;
  placeCollider(d);
  if (riding(passenger)) alight(passenger, s);
  flight = null;
  player.x = s.x;
  player.y = s.y;
  dust(s.x, s.y);
  Sfx.land(2);
  startHop(s.px, s.py, 14, 0, () => {
    player.flying = false;
    faceToward(player, d.x - player.x, d.y - player.y);
  });
}

function updateFlight(dt) {
  const f = flight;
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

  if (speed > 170 && Math.random() < dt * 40) {
    particles.push({
      type: 'wind',
      layer: 'sky',
      x: cam.x + Math.random() * viewW,
      y: cam.y + Math.random() * viewH,
      dx: f.vx / speed,
      dy: f.vy / speed,
      vx: 0,
      vy: 0,
      life: 0,
      max: 0.35,
    });
  }
  if (boost && f.mode === 'fly' && f.loop < 0 && speed > 150) wingWind(f, speed, dt);
  if (BREATH === 'rainbow' && f.mode === 'fly' && Math.random() < dt * (speed > 60 ? 16 : 6)) glitter(f, speed);
}

// A dragon that breathes rainbow leaves a faint glitter of colour drifting in the air behind it.
const GLITTER = RAINBOW.map((c) => shade(c, 0.45));
function glitter(f, speed) {
  const [bx, by] = dragonBody(f);
  const [ux, uy] = speed > 20 ? [f.vx / speed, f.vy / speed] : FACE_VEC[f.face || f.dir];
  const off = (Math.random() - 0.5) * 26;
  particles.push({
    type: 'mote',
    layer: 'sky',
    x: bx - ux * 18 - uy * off,
    y: by - uy * 14 + ux * off * 0.6,
    vx: (Math.random() - 0.5) * 6,
    vy: -4 - Math.random() * 6,
    c: GLITTER[Math.floor(Math.random() * GLITTER.length)],
    life: 0,
    max: 0.8 + Math.random() * 0.6,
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
      max: 0.32 + Math.random() * 0.08,
    });
  }
  if (Math.random() < dt * 12) {
    const off = (Math.random() - 0.5) * 20;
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

// ---------- dragon tricks ----------

const DIR_VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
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
const FACE_VEC = { ...DIR_VEC, se: [0.71, 0.71], sw: [-0.71, 0.71], ne: [0.71, -0.71], nw: [-0.71, -0.71] };
// Breath colours of the dragon being ridden.
let PLASMA = DRAGON_SPECIES.nightFury.breath;
let BREATH = 'plasma';
const fireballs = [];

const flightBob = (f) => (f.mode === 'fly' ? Math.sin(time * 3) * 2 : 0);

// A rainbow breather doesn't loop: it swings across the screen in a great round arch, climbing steeply, levelling
// over the top and swooping down the far side, and leaves a rainbow standing where it went.
const ARC_SPAN = 300; // px across the arch, flown sideways whichever way the dragon was heading
const ARC_RISE = 130; // px up at the top of it
const ARC_TIME = 1.7; // seconds to fly it

// How fast the arching dragon goes across the ground: slow at the feet of the arch, where it's climbing or
// dropping steeply, and fastest over the top.
const arcSpeed = (f) => (f.arc.s * (ARC_SPAN / 2) * Math.PI * Math.sin(Math.PI * f.loop)) / ARC_TIME;

// Offset and rotation of the dragon while looping; side views loop vertically, others spin.
function loopPose(f) {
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
function dragonBody(f) {
  const [ox, oy] = loopPose(f);
  return [f.x + ox, f.y - f.alt - flightBob(f) - 11 + oy];
}

function overWater(f) {
  return tileAt(Math.floor(f.x / TILE), Math.floor((f.y - 1) / TILE)) === T.WATER;
}

function loopTrick() {
  const f = flight;
  if (!f || f.mode !== 'fly' || f.loop >= 0 || sky.shift) return;
  f.loop = 0;
  Sfx.whoosh();
  if (BREATH !== 'rainbow') return;
  const s = Math.sign(FACE_VEC[f.face || f.dir][0] || f.vx) || 1;
  f.arc = { s };
  // it sets off too slowly at the foot of the arch to turn by its speed, so it's turned side on here
  f.dir = f.face = s > 0 ? 'right' : 'left';
  startRainbowTrail();
}

// The rider lets go and drops into the sea, and the dragon circles overhead till it's called back down.
function leapOff() {
  const f = flight;
  const b = f.dragon;
  flight = null;
  b.stayBy = true;
  Object.assign(player, { x: f.x, y: f.y });
  startHop(f.x, f.y + 6, f.alt + 10, 0, () => {
    player.flying = false;
    player.swimming = true;
    splash(player.x, player.y);
    seaSplash(player.x, player.y - 2, 1.4);
    Sfx.splash(1.2);
  });
  hop.dur = 0.7;
  Sfx.whoosh();
  muse(`In I go! ${b.name} will circle up there till I call.`);
}

function splashDive() {
  const f = flight;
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
const swoopable = (f) => overWater(f) && swoopPickings(f).length > 0;
const swoopLabel = (f) =>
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
function scoopFloating(f) {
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
const swimFloater = () => {
  const near = [...floatersNear(player, SWIM_GRAB), ...floatingDropsNear(player, SWIM_GRAB)];
  return near.length ? nearestTo(near, player.x, player.y) : null;
};
const swimGrabLabel = (o) => (floaters.includes(o) ? 'Grab the fish' : `Grab the ${itemName(o.item)}`);

function grabFloater() {
  const o = swimFloater();
  if (!o) return;
  faceToward(player, o.x - player.x, o.y - player.y);
  strokeSplash(1);
  const fish = floaters.includes(o);
  if (!(fish ? takeFloater(o) : takeFloatingDrop(o)))
    muse(`My pack's full! No room for ${fish ? 'more fish' : 'that'}.`);
}

function burst(x, y, colors, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
    const sp = speed * (0.6 + Math.random() * 0.4);
    particles.push({
      type: 'spark',
      layer: 'sky',
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp * 0.8,
      c: colors[i % colors.length],
      c2: colors[(i + 1) % colors.length],
      life: 0,
      max: 0.9 + Math.random() * 0.5,
    });
  }
}

function updateTricks(f, dt) {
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
        x: bx + (Math.random() - 0.5) * 20,
        y: by + (Math.random() - 0.5) * 10,
        vx: 0,
        vy: 0,
        life: 0,
        max: 0.5,
      });
      trailRainbow(f);
    }
  }
}

// ---------- dragon egg & baby dragon ----------

const HATCH_TIME = 6;
const STORY_LINES = {
  carried: {},
  warming: { kid: "It's hatching! It's hatching!" },
  hatched: {
    hermit: 'A dragon of your very own. Young dragons grow strong on fish from the open sea.',
    chief: 'A new dragon in our village! This is a great day.',
    kid: 'Your baby dragon is SO cute!',
    fisher:
      "That little dragon keeps eyeing my fish! Take it out in the longship and fish off the side. Whatever you reel in, it'll dive right in after.",
  },
  grown: {
    hermit: 'It has grown into a true dragon. Grown dragons want a roost, and two that roost together may lay an egg.',
    chief: 'A full-grown dragon! Our people will ride the skies again.',
    kid: '{dragon} is HUGE now! Can I ride too?!',
    fisher: 'Ha! It ate its fill out there. Mighty beast now!',
  },
};

const STAGES = ['ruin', 'carried', 'warming', 'hatched', 'grown'];

// With the first egg in hand the villagers send the player to the chief, the chief sends them on to the old
// adventurer living as a hermit on the north-east isle, and he tells them about the lava. Talking to the next
// one in line moves it on; until then everyone points the way, every other word.
const EGG_TRAIL = {
  chief: {
    default: 'A dragon egg?! You must show the chief, {name}. If anyone knows what to do with it, he does.',
    kid: 'Is that a DRAGON EGG?! Show the chief! Show the chief!',
    mom: "Is that... a DRAGON egg? Go and show the chief this minute, {name}! He'll know what to do.",
    fisher: "Forty winters at sea and I've never seen an egg like that. Take it to the chief, {name}.",
    smith: "That's no hen's egg, {lad}. Take it to the chief.",
    merchant: "I'd pay a fortune for that egg! ...But your chief would never forgive me. Show it to him first.",
  },
  hermit: {
    default: 'The chief sent you to the old hermit? Sail north-east, {name}. His isle is the one with the lone hut.',
    chief: 'The hermit on the north-east isle, {name}. He knows the ways of dragons better than anyone alive.',
    kid: 'The hermit used to be a real adventurer! He fought a sea serpent! ...Probably.',
    fisher:
      'The old hermit? Sail north-east from the harbour till you see his hut on the shore. Quite the adventurer in his day, they say.',
    mom: "All the way out to the hermit's isle? Then wrap up warm, and be home before dark!",
  },
};
const CHIEF_EGG =
  'A dragon egg... I never thought I would see one again. When I was young, a great adventurer sailed every sea, and they say he flew with dragons. He is old now, and lives as a hermit on the isle to the north-east. Take the egg to him, {name}. He will know how to wake it.';
const HERMIT_EGG =
  'A dragon egg! So the old stories were true. No hearth is hot enough to wake it. A cave at the foot of the fire mountain climbs to a pool of lava at its heart: throw the egg in. And wear something fireproof, or the heat will drive you back.';
const eggTrail = () => (eggStage !== 'carried' || stats.hermitEgg ? null : stats.chiefEgg ? 'hermit' : 'chief');

// `asked`: the player brought the egg up, so the answer comes every time.
function eggLine(n, asked) {
  const step = eggTrail();
  if (!step) return null;
  const id = n.look.id;
  if (id === 'hermit') {
    stats.hermitEgg = 1;
    return HERMIT_EGG;
  }
  if (id === 'chief' && step === 'chief') {
    stats.chiefEgg = 1;
    return CHIEF_EGG;
  }
  if (!asked && (n.eggTold = (n.eggTold || 0) + 1) % 2 === 0) return null;
  return EGG_TRAIL[step][id] || EGG_TRAIL[step].default;
}

function setStage(stage) {
  if (STAGES.indexOf(stage) <= STAGES.indexOf(eggStage)) return;
  eggStage = stage;
  const lines = STORY_LINES[stage];
  for (const n of npcs) if (lines[n.look.id]) n.line = lines[n.look.id];
}

const grounded = () => !player.flying && !player.swimming;

function nearEgg() {
  if (carrying() || !grounded()) return null;
  return (
    eggs.find((e) => (e.state === 'wild' || e.state === 'down') && !e.hidden && !e.storm && boxDist(e.col) < 14) || null
  );
}

// F with the egg in hand sets it on the ground just in front, clear of the player's own feet.
function setDownEgg() {
  if (!carried || flight || sail || hop || fade || !grounded()) return;
  if (nearPool()) return throwEgg();
  const e = carried;
  const f = SPR[e.key].foot;
  const [vx, vy] = DIR_VEC[player.dir];
  const x = Math.round(player.x + vx * (5 + f.w / 2 + 2));
  const y = Math.round(player.y + (vy > 0 ? f.h + 3 : vy < 0 ? -6 : 0));
  if (blocked(x - f.w / 2, y - f.h, x + f.w / 2, y, player)) return muse('No room to set it down here.');
  carried = null;
  Object.assign(e, { x, y, hidden: false, state: 'down' });
  placeCollider(e);
  e.col.off = false;
  Sfx.drop();
}

function pickUpEgg(e) {
  if (e === grottoEgg() && e.state === 'wild') wakeJet();
  if (torchLit()) toggleTorch();
  e.hidden = true;
  e.col.off = true;
  e.state = 'carried';
  carried = e;
  faceToward(player, e.x - player.x, e.y - player.y);
  burst(e.x, e.y - 10, ['#ffffff', '#fff27a', DRAGON_SPECIES[e.species].egg.shine], 14, 40);
  Sfx.pickup();
  setStage('carried');
  if (indoors === ROOMS.cave) returnToCaveMouth();
}

// With the egg in hand there's no walking the maze back: a fade, and the player stands just inside the mouth.
function returnToCaveMouth() {
  const r = indoors;
  fadeTo(() => {
    Object.assign(player, {
      x: (r.door + 0.5) * TILE,
      y: r.doorY * TILE - 2,
      dir: 'down',
      fishing: null,
      chop: null,
      nock: null,
      windup: null,
    });
    bringAlong();
    setTimeout(() => muse('Back at the mouth of the cave. Now to get this egg somewhere hot... the volcano!'), 700);
  });
}

// ---------- stoking a fire ----------

const BLAZE_PER_LOG = 0.34;
const BLAZE_FADE = 1 / 160;

function fireNear(x, y) {
  return (
    objects.find((o) => (o.key === 'bonfire' || o.key === 'campfire') && Math.hypot(o.x - x, o.y - 6 - y) < 46) || null
  );
}

// The log arcs from the player's hands into the flames, landing in `t` seconds.
function tossLog(fire) {
  const vz = 90;
  const z = 10;
  const t = (vz + Math.sqrt(vz * vz + 2 * 320 * z)) / 320;
  drops.push({
    item: 'wood',
    x: player.x,
    y: player.y,
    z,
    vz,
    vx: (fire.x - player.x) / t,
    vy: (fire.y - 5 - player.y) / t,
    phase: 0,
    fuel: fire,
  });
  faceToward(player, fire.x - player.x, fire.y - player.y);
  Sfx.swish();
}

function stoke(o) {
  o.blaze = Math.min(1, (o.blaze || 0) + BLAZE_PER_LOG);
  Sfx.stoke(earshot(o.x, o.y));
  for (let i = 0; i < 18; i++) {
    particles.push({
      type: 'ember',
      x: o.x + (Math.random() - 0.5) * 16,
      y: o.y - 8,
      vx: (Math.random() - 0.5) * 50,
      vy: -40 - Math.random() * 50,
      life: 0,
      max: 0.6 + Math.random() * 0.8,
    });
  }
  particles.push({ type: 'smoke', x: o.x, y: o.y - 24, vx: 4, vy: -16, life: 0, max: 2 });
}

// Extra tongues of flame over the bonfire sprite, taller the more it's been fed.
function drawBlaze(g, x, y, t, o) {
  const k = o.blaze || 0;
  if (k <= 0.02) return;
  const n = 3 + Math.round(k * 2);
  for (const [c, s] of [
    ['#c8401e', 1],
    ['#ff8a2a', 0.72],
    ['#ffd85a', 0.42],
  ]) {
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0 : i / (n - 1) - 0.5;
      const h = (10 + 22 * k) * s * (0.75 + 0.25 * Math.sin(t * 11 + i * 2.3 + o.phase)) * (1 - Math.abs(u) * 0.8);
      const w = (3 + 3 * k) * s + 1;
      const bx = Math.round(x + u * (10 + 6 * k));
      const sway = Math.round(Math.sin(t * 7 + i * 1.7) * 2 * k);
      poly(
        g,
        [
          [bx - w, y - 7],
          [bx + w, y - 7],
          [bx + sway, y - 7 - h],
        ],
        c,
      );
    }
  }
}

function updateEggs(dt) {
  for (const e of eggs) {
    if (e.state !== 'warming') continue;
    e.hatchT += dt;
    const crack = Math.min(3, Math.floor((e.hatchT / HATCH_TIME) * 4));
    if (crack !== e.crack) {
      e.crack = crack;
      burst(e.x, e.y - 10, ['#ffe9a8', '#ffffff'], 6, 24);
      Sfx.crack(earshot(e.x, e.y));
    }
    if (e.hatchT >= HATCH_TIME) hatch(e);
  }
}

function hatch(e) {
  const { x, y } = e;
  const ep = DRAGON_SPECIES[e.species].egg;
  e.hidden = true;
  e.col.off = true;
  e.state = 'hatched';
  particles.push({ type: 'flash', layer: 'sky', x, y: y - 10, vx: 0, vy: 0, c: ep.glow, life: 0, max: 0.5 });
  burst(x, y - 10, [ep.base, ep.speck, '#ffe9a8'], 18, 60);
  for (let i = 0; i < 12; i++) {
    particles.push({
      type: 'sparkle',
      layer: 'sky',
      x: x + (Math.random() - 0.5) * 30,
      y: y - 6 - Math.random() * 26,
      vx: 0,
      vy: -10,
      life: 0,
      max: 0.6 + Math.random() * 0.6,
    });
  }
  const d = {
    species: e.species,
    x,
    y,
    alt: 0,
    dir: 'down',
    anim: 0,
    frame: 0,
    flying: false,
    stuck: 0,
    jumpT: 0,
    jumpDelay: 0,
    emote: 'heart',
    emoteT: 1.8,
    chirpT: 4,
    stage: 0,
    swoop: null,
    catchT: 0,
    home: { x, y },
    wanderT: 3,
    name: DRAGON_SPECIES[e.species].defaultName,
  };
  if (e.pool) Object.assign(d, poolHatchSpot(d));
  if (e.crater) Object.assign(d, { flying: true, alt: 30 });
  e.pool = e.crater = false;
  dragons.push(d);
  setFollower(d);
  for (const n of npcs) {
    if (Math.hypot(n.x - x, n.y - y) > 90) continue;
    n.emote = Math.random() < 0.5 ? 'heart' : 'exclaim';
    n.emoteT = 1.8;
    faceToward(n, x - n.x, y - n.y);
  }
  Sfx.hatch();
  setStage('hatched');
  askName(d);
}

// Only one dragon comes along at a time; the one it replaces settles where it is.
function setFollower(d) {
  const prev = follower;
  follower = d;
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

function standSpotNear(e, x, y) {
  for (let r = 0; r <= 72; r += 12) {
    for (let i = 0; i < (r ? 12 : 1); i++) {
      const a = (i / 12) * Math.PI * 2;
      const sx = Math.round(x + Math.cos(a) * r);
      const sy = Math.round(y + Math.sin(a) * r * 0.7);
      if (canStand(e, sx, sy)) return { x: sx, y: sy };
    }
  }
  return { x, y };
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
    b.wanderT = 4 + Math.random() * 5;
    b.snack = Math.random() < SNACK_CHANCE ? snackSpot('nursery', BABY_REACH, (x, y) => canStand(b, x, y), b) : null;
    b.target = b.snack ? b.snack.to : nurserySpot(b) || b.target;
  } else if (b.wanderT <= 0) {
    b.wanderT = 4 + Math.random() * 5;
    const a = Math.random() * Math.PI * 2;
    const r = Math.random();
    const x = b.home.x + Math.cos(a) * 28 * r;
    const y = b.home.y + Math.sin(a) * 18 * r;
    if (canStand(b, x, y)) b.target = { x, y };
  }
  return { x: b.target.x, y: b.target.y, alt: 0, air: false };
}

// Where the follower heads: the player on foot, or a spot trailing them in the air.
function babyLeader() {
  if (flight) {
    const [vx, vy] = DIR_VEC[flight.dir];
    return { x: flight.x - vx * 40 - vy * 16, y: flight.y - vy * 30, alt: flight.alt + 6, air: true };
  }
  if (sail) {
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
function updateBaby(b, dt) {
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
  const lead = b === follower;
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
      b.chirpT = 7 + Math.random() * 7;
      b.emote = moodEmote(b) || (Math.random() < 0.5 ? 'heart' : 'note');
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
function updateDragonFace(b, dt) {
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
function octantFace(vx, vy, face) {
  const a = Math.atan2(vy, vx);
  const i = DRAGON_OCTANTS.indexOf(face);
  const off = i < 0 ? Infinity : Math.abs(Math.atan2(Math.sin(a - (i * Math.PI) / 4), Math.cos(a - (i * Math.PI) / 4)));
  return off > Math.PI / 8 + 0.2 ? DRAGON_OCTANTS[(Math.round(a / (Math.PI / 4)) + 8) % 8] : face;
}

// The grown dragon's flying frames, with its saddle on once it has one.
const flySet = (d) => (d.saddled ? SPR.flyDragonSaddled : SPR.flyDragon)[d.species];

// Which of the sixteen views `o` is drawn in: its heading swung round toward `face` a little each frame, so it
// turns through the views in between rather than snapping to the new one. Turning right round, it comes round
// through the views facing the viewer.
const DRAGON_TURN = 9;
function dragonView(o, face) {
  const to = (DRAGON_OCTANTS.indexOf(face) * Math.PI) / 4;
  const dt = Math.max(0, Math.min(0.1, time - (o.turnAt ?? time)));
  o.turnAt = time;
  if (o.turn == null) o.turn = to;
  const d = Math.atan2(Math.sin(to - o.turn), Math.cos(to - o.turn));
  o.turn += Math.sign(d) * Math.min(Math.abs(d), DRAGON_TURN * dt);
  return DRAGON_RING[((Math.round(o.turn / (Math.PI / 8)) % 16) + 16) % 16];
}

function babyLift(b) {
  if (b.stage === GROWN) return b.alt + Math.sin(time * 3) * 1.5;
  if (b.flying) return b.alt + 2 + Math.sin(time * 6) * 1.5;
  return jumpLift(b) + Math.abs(Math.sin(b.anim * Math.PI)) * 2;
}

// Hidden while it sits in the world as its `obj` or carries the player as `flight`.
const babyShown = (b) => !(b.stage === GROWN && (b.perched || (flight && flight.dragon === b)));

function drawBaby(b, cx, cy) {
  const x = Math.round(b.x) - cx;
  const y = Math.round(b.y - babyLift(b)) - cy;
  const face = dragonView(b, b.face || b.dir);
  if (b.stage === GROWN) {
    const set = flySet(b);
    const fr = set[face][Math.floor(b.flap) % 4];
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

// ---------- feeding & growing up ----------

const GROWN = DRAGON_SCALES.length;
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
const hungryDragon = () =>
  sail && follower && follower.stage < GROWN && !follower.swoop && follower.catchT <= 0 ? follower : null;

// The fish flips off the hook and the dragon dives to snatch it before it hits the water.
function feedFromLine(b, id, x, y) {
  b.swoop = { x, y, id, big: BIG_FISH.has(id), t: 0 };
  b.flying = true;
  Sfx.flap(0.5 * earshot(b.x, b.y));
}

// Told to eat, a dragon makes for the nearest food lying on the ground and gobbles it up; fish and meat make a young
// one grow. A grown one walks over to it if it has landed.
const EAT_WORDS = /\b(eat|eats|eating|feed|food|dinner|hungry)\b/i;
function askToEat(b) {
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
function chew(b, id) {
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

// ---------- fetch ----------

// A log the player throws: the dragon following watches it land, goes after it and brings it back, unless it's too
// glum to play. It gives up after FETCH_TIME, or on a log further than FETCH_RANGE from it.
const FETCH_RANGE = 220;
const FETCH_TIME = 16;
const FETCH_CHEER = 10;

function askToFetch(log) {
  const b = follower;
  if (!b || b.fetch || b.hunt || b.swoop || b.meal || b.rescue || b.catchT > 0) return;
  b.emoteT = 1.8;
  if (moodBand(b) === 'sad') {
    b.emote = 'dots';
    if (b.stage === GROWN && b.perched) idleNow(b, 'sit', 6);
    return;
  }
  b.fetch = { drop: log, phase: 'watch', t: 0 };
  b.emote = 'exclaim';
}

// Where the fetch stands: false once it's over, given up or the log gone (picked up, burnt, or the player away).
function fetchGoing(b, dt) {
  const f = b.fetch;
  f.t += dt;
  const log = f.drop;
  if (f.phase !== 'back' && !drops.includes(log)) return endFetch(b, false);
  if (f.t > FETCH_TIME || flight || sail || indoors || follower !== b) return endFetch(b, false);
  if (f.phase === 'watch' && log.z <= 0) {
    if (Math.hypot(log.x - b.x, log.y - b.y) > FETCH_RANGE) return endFetch(b, false);
    f.phase = 'go';
    if (b.stage < GROWN) Sfx.chirp(earshot(b.x, b.y));
  }
  return true;
}

// Picks the log up in its mouth.
function grabLog(b) {
  const log = b.fetch.drop;
  drops.splice(drops.indexOf(log), 1);
  if (log.floating) seaSplash(log.x, log.y, 0.5);
  b.holding = 'wood';
  b.fetch.phase = 'back';
}

// Drops whatever it has at the player's feet: a heart for a game well played, or a puzzled look if it gave up.
function endFetch(b, brought) {
  b.fetch = null;
  if (b.holding) {
    b.holding = null;
    const [x, y] = brought ? [(b.x + player.x) / 2, (b.y + player.y) / 2 + 2] : [b.x, b.y + 2];
    spawnDrop('wood', Math.round(x), Math.round(y), 0, 4, 40);
    drops[drops.length - 1].left = true;
  }
  Object.assign(b, { emote: brought ? 'heart' : 'question', emoteT: 1.8 });
  if (brought) {
    cheer(b, FETCH_CHEER);
    Sfx.chirp(earshot(b.x, b.y));
  }
  return false;
}

// A young dragon flutters low after the log, snatches it up, and comes back to land beside the player.
function updateFetch(b, dt) {
  if (!fetchGoing(b, dt)) return;
  const f = b.fetch;
  if (f.phase === 'watch') {
    updateJump(b, dt);
    faceToward(b, f.drop.x - b.x, f.drop.y - b.y);
    return;
  }
  const back = f.phase === 'back';
  const side = b.x < player.x ? -12 : 12;
  const [tx, ty] = back ? [player.x + side, player.y + 2] : [f.drop.x, f.drop.y];
  const hover = !back && f.drop.floating ? 3 : 0;
  const dx = tx - b.x;
  const dy = ty - b.y;
  const d = Math.hypot(dx, dy);
  b.flying = true;
  if (d > 0.5) {
    const s = Math.min(d, 120 * dt);
    b.x += (dx / d) * s;
    b.y += (dy / d) * s;
    faceToward(b, dx, dy);
  }
  b.alt += ((d > 12 ? 10 : hover) - b.alt) * (1 - Math.exp(-dt * 6));
  b.anim += dt * 12;
  b.frame = Math.floor(b.anim) % 2;
  if (d > 2 || Math.abs(b.alt - hover) > 1.5) return;
  if (!back) return grabLog(b);
  if (canStand(b, b.x, b.y)) Object.assign(b, { flying: false, alt: 0, anim: 0, frame: 0, stuck: 0 });
  faceToward(b, player.x - b.x, player.y - b.y);
  endFetch(b, true);
}

// The log in a dragon's mouth at screen point (x, y).
function drawHeldLog(x, y) {
  rect(ctx, x - 5, y - 1, 10, 3, PAL.wood);
  rect(ctx, x - 5, y - 1, 10, 1, PAL.woodLight);
  rect(ctx, x - 5, y - 1, 1, 3, PAL.woodDark);
  rect(ctx, x + 4, y - 1, 1, 3, '#d8b07a');
}

function feedBaby(b) {
  b.stage++;
  const lift = babyLift(b);
  burst(b.x, b.y - lift - 10, ['#ffffff', '#fff27a', DRAGON_SPECIES[b.species].eye], 12, 40);
  for (let i = 0; i < 10; i++) {
    particles.push({
      type: 'sparkle',
      layer: 'sky',
      x: b.x + (Math.random() - 0.5) * 34,
      y: b.y - lift - Math.random() * 30,
      vx: 0,
      vy: -12,
      life: 0,
      max: 0.5 + Math.random() * 0.6,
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
    key: `dragon_${b.species}`,
    x: Math.round(b.x),
    y: Math.round(b.y),
    phase: 0,
    hidden: true,
    col: { off: true },
  };
  placeCollider(o);
  objects.push(o);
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

const dragonFits = (x, y) => !blocked(x - 23, y - 12, x + 23, y, null);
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
const AROUND = [[0, 0]];
for (const r of [40, 80, 120, 160]) {
  for (let i = 0; i < 8; i++)
    AROUND.push([Math.round(Math.cos((i * Math.PI) / 4) * r), Math.round(Math.sin((i * Math.PI) / 4) * r * 0.7)]);
}

function perchSpot(cx, cy, offsets) {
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
  if (sail) {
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
const onSeaIce = () => iced.get(tileY(player.y) * MAP_W + tileX(player.x))?.was === T.WATER;
function escortLeader(b) {
  if (!onSeaIce() && !player.swimming) return grownLeader(b);
  const a = time * 0.9;
  return { x: player.x + Math.cos(a) * 56, y: player.y - 10 + Math.sin(a) * 26, alt: 40 };
}

function takeOff(b) {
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
function updateGrown(b, dt) {
  const d = b.obj;
  if (flight && flight.dragon === b) {
    Object.assign(b, { x: flight.x, y: flight.y, alt: flight.alt, dir: flight.dir, ridden: true });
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
    if (hop) Object.assign(d, { walking: false, pose: null, lift: 0 });
    else idleGrown(b, dt);
    b.x = d.x;
    b.y = d.y;
    if (hop || b !== follower) return;
    const p = leadSpot();
    if (sail || player.swimming || flight || Math.hypot(p.x - d.x, p.y - d.y) > 150) takeOff(b);
    return;
  }
  if (hop) return;
  const log = fetching && b.fetch.phase === 'go' ? b.fetch.drop : null;
  const L = log
    ? { x: log.x, y: log.y, alt: 3 }
    : b.stayBy
      ? escortLeader(b)
      : b === follower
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
      if (follower === b) follower = null;
    }
  }
}

// ---------- a grown dragon idling on the ground ----------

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
function idleNow(b, kind, t) {
  b.idle = { ...(b.idle || {}), kind, t, hopT: 0, to: null };
}

function pickIdle(b, w, near) {
  const weights = { ...IDLE_WEIGHTS[moodBand(b)] };
  if (inRoostPen(b.obj.x, b.obj.y) && b !== follower) weights.pace *= 2;
  if (b === follower) weights.pace = 0;
  if (!near) weights.look = 0;
  if (isNight() && !(b === follower && near)) weights.nap = 10;
  const kinds = Object.keys(weights);
  let r = Math.random() * kinds.reduce((s, k) => s + weights[k], 0);
  const kind = kinds.find((k) => (r -= weights[k]) < 0) || 'stand';
  const [lo, hi] = IDLE_TIMES[kind];
  Object.assign(w, { kind, t: lo + Math.random() * (hi - lo), hopT: 0, to: null });
}

function idleGrown(b, dt) {
  const o = b.obj;
  const w = (b.idle ||= { kind: 'stand', t: 1 + Math.random() * 2 });
  w.home ||= { x: o.x, y: o.y };
  const band = moodBand(b);
  const near = !flight && !sail && Math.hypot(player.x - o.x, player.y - o.y) < 70;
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
  if (inRoostPen(o.x, o.y) && b !== follower) return roam(b, dt);
  if (!w.to) {
    if ((w.wait = (w.wait ?? 0) - dt) > 0) return;
    const a = Math.random() * Math.PI * 2;
    const r = 10 + Math.random() * (PACE_REACH - 10);
    w.to = { x: Math.round(w.home.x + Math.cos(a) * r), y: Math.round(w.home.y + Math.sin(a) * r * 0.5) };
  }
  if (strollTo(b, w.to, dt, w) === 'walking') return;
  w.to = null;
  w.wait = 0.8 + Math.random() * 2;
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
  if (u >= 0.5 && (prev - HOP_CROUCH) / HOP_AIR < 0.5 && Math.random() < 0.3) o.faceRight = !o.faceRight;
}

// Now and then its mood shows over its head: more often with the player by. Asleep, it snores.
function idleEmote(b, w, near, dt) {
  if (b.emoteT > 0) return;
  if (w.kind === 'nap') {
    if (Math.random() < dt * 0.5) Object.assign(b, { emote: 'zzz', emoteT: 1.8 });
    return;
  }
  if (Math.random() > dt / (near ? 9 : 20)) return;
  const e = moodEmote(b) || (near ? (Math.random() < 0.5 ? 'heart' : 'note') : null);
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

// ---------- a grown dragon fishing for itself ----------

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
  if (!dragonHungry(b) || time < (b.fishAgain ?? 0) || hop || b.hunt || b.fetch || b.meal || b.stayBy) return false;
  return b !== follower || (!inGrotto() && !indoors);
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
  b.fishAgain = time + FISH_WAIT;
  const s = nearestSchool(b.x, b.y);
  if (!s) return false;
  const home = b.perched ? { x: b.obj.x, y: b.obj.y } : null;
  if (b.perched) takeOff(b);
  b.fishing = { s, phase: 'out', t: 0, tries: 0, wait: 0, spin: Math.random() * Math.PI * 2, home };
  Object.assign(b, { emote: 'exclaim', emoteT: 1.8 });
  if (b === follower) muse(`${b.name}'s off to catch itself a fish.`);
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
  const a = Math.random() * Math.PI * 2;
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
  if (home && b !== follower && b.roost == null && dragonFits(home.x, home.y)) b.spot = home;
}

// ---------- a grown dragon on the hunt ----------

// Told to hunt, the grown dragon following the player goes for the nearest game within HUNT_RANGE of them: it
// either hangs back in the air and breathes fire at it, or swoops down and strikes. Then it comes back to the
// player's side; it gives up after HUNT_TIME. Snakes aren't worth the trouble.
const HUNT_WORDS = /\b(hunt|attack)\b/i;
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

function askToHunt(b) {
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
  b.hunt = { a, t: 0, how: Math.random() < 0.5 ? 'fire' : 'swoop', shots: 0, fireCd: 0.8 };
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
  const [mx, my, mh] = MOUTH[b.face || b.dir];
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
function huntBlast(x, y) {
  for (const a of [...prey()]) if (huntable(a) && alive(a) && Math.hypot(a.x - x, a.y - y) < 18) hurtAnimal(a, 99);
}

// `top` is the top edge of the carrier's sprite, in screen pixels. Drawn before the carrier,
// so the raised hands overlap the egg.
const heldImg = () => (carried ? SPR.heldEgg[carried.species] : SPR.dogHeld);

function drawHeldEgg(x, top) {
  ctx.drawImage(heldImg(), Math.round(x) - 6, Math.round(top) - 11);
}

// A thing out of the backpack, held up in both hands like an egg.
function drawCarriedItem(id, x, top) {
  const img = SPR.icon[id];
  ctx.drawImage(img, Math.round(x) - Math.round(img.width / 2), Math.round(top) - img.height + 3);
}

// ---------- sheep ----------

const inPen = (s) => s.x > PEN.x0 && s.x < PEN.x1 && s.y > PEN.y0 && s.y < PEN.y1;
const sheepLoose = () => sheep.some((s) => !inPen(s));
const penOpen = () => hittables.some((o) => o.pen && o.broken && !o.mendNow);
// With a gap in the fence they graze further afield, and slip out through it.
const PASTURE = { x0: PEN.x0 - 5 * TILE, y0: PEN.y0 - 4 * TILE, x1: PEN.x1 + 5 * TILE, y1: PEN.y1 + 4 * TILE };
const shepherd = npcs.find((n) => n.look.id === 'villager');
const FLOCK_ASK = 'My sheep broke through the fence and scattered! Could you herd them back into the pen for me?';
let looseCount = 0;
let flockAsked = false;
let flockDone = false;
for (const o of hittables) {
  if (!o.gap) continue;
  Object.assign(o, { key: 'fenceHBroken', broken: true });
  o.col.off = true;
}

// Sheep out of the pen scatter away from the player, so they can be herded back in.
function herd(s, dt) {
  const dx = s.x - player.x;
  const dy = s.y - player.y;
  const d = Math.hypot(dx, dy);
  if (inPen(s) || player.flying || unseen() || d > 34) return false;
  const sp = 46 * dt;
  let ux = dx / (d || 1);
  let uy = dy / (d || 1);
  // pushed north just below the gap, a sheep lines up with it instead of butting the rails
  const gx = (PEN_GAP[0] + 0.5 + OX) * TILE;
  if (uy < -0.3 && penOpen() && Math.abs(s.x - gx) < 28 && s.y > PEN.y1 && s.y - PEN.y1 < 40) {
    ux = Math.max(-1, Math.min(1, (gx - s.x) / 6));
    uy = -1;
  }
  const x0 = s.x;
  move(s, ux * sp, uy * sp);
  faceMoving(s, s.x - x0, dt, 46);
  s.anim += dt * 9;
  Object.assign(s, { state: 'idle', timer: 0.8 });
  return true;
}

// The first round-up is the shepherd's errand and earns some wool; later escapes only earn thanks.
function updateFlock() {
  const near = !indoors && Math.hypot(shepherd.x - player.x, shepherd.y - player.y) < 320;
  if (!flockDone && !flockAsked && near && !unseen() && Math.hypot(shepherd.x - player.x, shepherd.y - player.y) < 80) {
    flockAsked = true;
    npcSay(shepherd, FLOCK_ASK);
  }
  const n = sheep.filter((s) => !inPen(s)).length;
  if (n === looseCount) return;
  if (!n && !flockDone) finishFlock();
  else if (!n && near) npcSay(shepherd, "They're all back! Thank you, {name}!");
  else if (n < looseCount && near && !flockDone)
    npcSay(shepherd, n === 1 ? 'Nearly there! Just one more.' : `In you go! ${n} more to go.`);
  else if (n > looseCount && near && flockDone) npcSay(shepherd, "My sheep! They're getting out!");
  shepherd.line = !n
    ? null
    : flockDone
      ? 'Some of my sheep got out! Shoo them back into the pen, would you?'
      : FLOCK_ASK;
  looseCount = n;
}

function finishFlock() {
  flockDone = true;
  npcSay(shepherd, "That's all of them! Thank you, {name}. Here, have some of their wool.");
  faceToward(shepherd, player.x - shepherd.x, player.y - shepherd.y);
  Object.assign(shepherd, { emote: 'heart', emoteT: 1.8 });
  give('wool', 3);
  popIcon('wool', player.x, player.y - 30);
  Sfx.reward();
  for (const o of hittables) {
    if (!o.pen || !o.broken) continue;
    o.mendNow = true;
    o.regrowT = 1.5;
  }
}

function updateSheep(s, dt) {
  if (s.emoteT > 0) s.emoteT -= dt;
  s.baaT -= dt;
  if (s.baaT <= 0) {
    s.baaT = 8 + Math.random() * 14;
    Sfx.baa(0.6 * earshot(s.x, s.y));
  }
  if (herd(s, dt)) return;
  if (s.state !== 'walk') {
    s.timer -= dt;
    if (s.timer > 0) return;
    // loose sheep graze round the pen rather than wander back in; it takes herding
    const out = !inPen(s) || (penOpen() && flockDone);
    const area = out ? PASTURE : PEN;
    for (let i = 0; i < 8; i++) {
      s.target = { x: area.x0 + Math.random() * (area.x1 - area.x0), y: area.y0 + Math.random() * (area.y1 - area.y0) };
      if (!out || !inPen(s.target)) break;
    }
    s.state = 'walk';
    s.stuck = 0;
    return;
  }
  const dx = s.target.x - s.x;
  const dy = s.target.y - s.y;
  const d = Math.hypot(dx, dy);
  if (d < 2 || s.stuck > 0.5) {
    s.state = Math.random() < 0.6 ? 'graze' : 'idle';
    s.timer = 2 + Math.random() * 4;
    return;
  }
  const sp = 14 * dt;
  if (!move(s, (dx / d) * sp, (dy / d) * sp)) s.stuck += dt;
  if (Math.abs(dx) > 1) s.dir = dx > 0 ? 'right' : 'left';
  s.anim += dt * 5;
}

function nearSheep() {
  if (!grounded()) return null;
  let best = null;
  let bestD = 40;
  for (const s of sheep) {
    const d = Math.hypot(s.x - player.x, s.y - player.y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function petSheep() {
  const s = nearSheep();
  if (!s) return false;
  Object.assign(s, { dir: player.x > s.x ? 'right' : 'left', state: 'idle', timer: 1.5, emote: 'heart', emoteT: 1.8 });
  s.baaT = 8 + Math.random() * 12;
  Sfx.baa(1);
  // a happy sheep now and then sheds a tuft of wool
  if (time >= (s.tuftAt || 0)) {
    s.tuftAt = time + SHEAR_WAIT;
    spawnDrop('wool', s.x + (player.x > s.x ? -10 : 10), s.y + 3, 0, 10, 40);
  }
  return true;
}
const SHEAR_WAIT = 90;

function drawSheep(s, cx, cy) {
  const chewing = (time + s.phase) % 3 < 0.6;
  const f = s.state === 'walk' ? Math.floor(s.anim) % 2 : s.state === 'graze' && !chewing ? 2 : 0;
  ctx.drawImage(SPR.sheep[s.dir][f], Math.round(s.x) - 13 - cx, Math.round(s.y) - 16 - cy);
}

// ---------- the lost dog ----------

// The girl's dog is lost in the forest. Carrying him home is how the player gets their first iron.
const dogOwner = npcs.find((n) => n.look.id === 'girl');
const DOG_ASK =
  'Have you seen my dog Fred? He chased a squirrel into the forest, past the west gate! Please find him and carry him home.';
const DOG_THANKS = ["Fred hasn't left my side since you brought him home!", 'Thank you for finding Fred, {name}!'];
const dog = {
  dir: 'left',
  anim: 0,
  state: 'lost',
  asked: false,
  walking: false,
  stuck: 0,
  barkT: 3,
  emote: null,
  emoteT: 0,
};
Object.assign(dog, dogHideout());

// Tucked in behind a pine just outside the woodcutter's clearing, so mostly the barking gives him away.
function dogHideout() {
  const cx = (CLEARING.x + OX) * TILE;
  const cy = (CLEARING.y + OY) * TILE;
  const ring = (o) => Math.hypot(o.x - cx, (o.y - cy) * 1.4);
  const pines = objects
    .filter((o) => (o.key === 'pine' || o.key === 'pine2') && ring(o) > 7.5 * TILE && ring(o) < 12 * TILE)
    .sort((a, b) => a.y - b.y);
  for (const p of pines) {
    for (const dx of [11, -11]) {
      const x = p.x + dx;
      const y = p.y - 7;
      if (!blocked(x - 8, y - 4, x + 8, y, dog)) return { x, y };
    }
  }
  return standSpotNear(dog, cx, cy);
}

const carrying = () => !!carried || dog.state === 'carried';
const dogName = () => (dog.asked ? 'Fred' : 'the dog');

function nearDog() {
  if (carrying() || !grounded() || indoors) return false;
  return Math.hypot(dog.x - player.x, dog.y - player.y) < 20;
}

// Space goes to the dog unless someone to talk to is closer.
function dogFirst() {
  if (!nearDog()) return false;
  const n = nearNpc();
  return !n || Math.hypot(dog.x - player.x, dog.y - player.y) < Math.hypot(n.x - player.x, n.y - player.y);
}

function pickUpDog() {
  dog.state = 'carried';
  faceToward(player, dog.x - player.x, dog.y - player.y);
  Sfx.bark(1);
  Sfx.pickup();
}

function petDog() {
  Object.assign(dog, { emote: 'heart', emoteT: 1.8, dir: player.x > dog.x ? 'right' : 'left', barkT: 6 });
  Sfx.bark(0.8);
}

// The owner asks for her dog until he's back, and takes him when he's carried up to her.
function dogTalk(n) {
  if (n !== dogOwner || dog.state === 'home') return false;
  if (dog.state === 'carried') bringDogHome();
  else {
    dog.asked = true;
    npcSay(n, DOG_ASK);
    Object.assign(n, { emote: 'question', emoteT: 1.8 });
  }
  return true;
}

function bringDogHome() {
  const n = dogOwner;
  const [vx, vy] = DIR_VEC[player.dir];
  Object.assign(dog, standSpotNear(dog, player.x + vx * 12, player.y + vy * 10 + 2), {
    state: 'home',
    asked: true,
    walking: false,
    emote: 'heart',
    emoteT: 1.8,
    barkT: 8,
  });
  dust(dog.x, dog.y);
  Sfx.bark(1);
  npcSay(
    n,
    'Fred! You found him! Thank you, {name}! Here, Papa brought this lump of iron back from the volcano isle. The smith could make you a pickaxe with it!',
  );
  Object.assign(n, { emote: 'heart', emoteT: 1.8 });
  faceToward(n, player.x - n.x, player.y - n.y);
  n.lines = [...DOG_THANKS, ...n.lines];
  n.nightLines = [...DOG_THANKS, ...n.nightLines];
  give('iron');
  popIcon('iron', player.x, player.y - 30);
  Sfx.reward();
}

function updateDog(dt) {
  if (dog.emoteT > 0) dog.emoteT -= dt;
  if (dog.state === 'carried') return;
  dog.barkT -= dt;
  const near = Math.hypot(dog.x - player.x, dog.y - player.y) < 120;
  if (dog.state === 'lost') {
    if (dog.barkT > 0) return;
    dog.barkT = near ? 2.5 + Math.random() * 2 : 5 + Math.random() * 5;
    Sfx.bark(0.7 * earshot(dog.x, dog.y));
    Object.assign(dog, { emote: near ? 'exclaim' : 'question', emoteT: 1.2 });
    if (near && Math.abs(player.x - dog.x) > 2) dog.dir = player.x > dog.x ? 'right' : 'left';
    return;
  }
  // home: trot after the owner and sit at her heel
  const n = dogOwner;
  // the veil cloak hides the player from eyes, not from a nose
  if (unseen() && !indoors && dog.barkT <= 0 && Math.hypot(dog.x - player.x, dog.y - player.y) < 40) {
    dog.barkT = 3 + Math.random() * 2;
    Sfx.bark(earshot(dog.x, dog.y));
    Object.assign(dog, { emote: 'exclaim', emoteT: 1.2, dir: player.x > dog.x ? 'right' : 'left' });
    if (!(n.talkT > 0)) {
      npcSay(n, ghostReply(n.look.id, 'dog'));
      Object.assign(n, { lookT: 1.2, emote: 'question', emoteT: 1.8 });
    }
  }
  const tx = n.x + (n.dir === 'left' ? 14 : -14);
  const ty = n.y + 3;
  const dx = tx - dog.x;
  const dy = ty - dog.y;
  const d = Math.hypot(dx, dy);
  if (d > 160 || dog.stuck > 1.5) {
    Object.assign(dog, standSpotNear(dog, tx, ty), { stuck: 0, walking: false });
    return;
  }
  if (d > 12 || (dog.walking && d > 3)) {
    dog.walking = true;
    const sp = Math.min(d, (d > 40 ? 75 : 48) * dt);
    if (move(dog, (dx / d) * sp, (dy / d) * sp)) dog.stuck = 0;
    else dog.stuck += dt;
    if (Math.abs(dx) > 1) dog.dir = dx > 0 ? 'right' : 'left';
    dog.anim += dt * 10;
  } else {
    dog.walking = false;
    if (Math.abs(n.x - dog.x) > 3) dog.dir = n.x > dog.x ? 'right' : 'left';
  }
  if (dog.barkT <= 0) {
    dog.barkT = 12 + Math.random() * 14;
    Sfx.bark(0.5 * earshot(dog.x, dog.y));
  }
}

function drawDog(cx, cy) {
  const x = Math.round(dog.x) - cx;
  const y = Math.round(dog.y) - cy;
  const wag = dog.state === 'home' || dog.emote === 'exclaim' ? 6 : 2;
  const f = dog.walking ? Math.floor(dog.anim) % 2 : 2 + (Math.floor(time * wag) % 2);
  drawShadow(x, y, 7, 1.5);
  ctx.drawImage(SPR.dog[dog.dir][f], x - 9, y - 13);
}

// ---------- sailing ----------

const isHorizontal = (dir) => dir === 'left' || dir === 'right';
// shipObj.facing is 16-way (clockwise from east in 22.5° steps); shipObj.dir stays 4-way for the rider.
const SHIP_FACINGS = [
  'right',
  'ese',
  'se',
  'sse',
  'down',
  'ssw',
  'sw',
  'wsw',
  'left',
  'wnw',
  'nw',
  'nnw',
  'up',
  'nne',
  'ne',
  'ene',
];
const FACING_STEP = Math.PI / 8;
const FACING_DIR = {
  ene: 'right',
  ne: 'right',
  ese: 'right',
  se: 'right',
  wnw: 'left',
  nw: 'left',
  wsw: 'left',
  sw: 'left',
  sse: 'down',
  ssw: 'down',
  nne: 'up',
  nnw: 'up',
};
const shipAngle = (f) => SHIP_FACINGS.indexOf(f) * FACING_STEP;
const onAxis = (f) => isHorizontal(f) || f === 'up' || f === 'down';

function faceShip(o, f) {
  o.facing = f;
  o.dir = FACING_DIR[f] || f;
}

// How far along the keel, on screen, each of a slanted hull's three boxes sits from the next.
function keelStep(facing) {
  const a = shipAngle(facing);
  return [27 * Math.cos(a), 16.3 * Math.sin(a)];
}

function shipBox(facing, x, y) {
  if (isHorizontal(facing)) return [x - 44, y - 12, x + 44, y + 2];
  if (onAxis(facing)) return [x - 16, y - 50, x + 16, y + 2];
  const [dx, dy] = keelStep(facing).map(Math.abs);
  return [x - dx - 16, y - 24 - dy, x + dx + 16, y - 10 + dy];
}

// A slanted hull is covered by three boxes stepped along the keel instead of its loose bounding box.
function shipBoxes(facing, x, y) {
  if (onAxis(facing)) return [shipBox(facing, x, y)];
  const [dx, dy] = keelStep(facing);
  return [-1, 0, 1].map((k) => [x + k * dx - 16, y - 24 + k * dy, x + k * dx + 16, y - 10 + k * dy]);
}

// Ships come round a point at a time toward heading `a` rather than snapping to it, so going about takes a
// moment; `free(f)` says whether the hull has room to swing to facing f.
const SHIP_TURN = 0.075; // seconds per point of the compass
function steerShip(o, a, dt, free) {
  const i = SHIP_FACINGS.indexOf(o.facing);
  // points still to turn, -8..8, held a little past each sector's edge so near-boundary courses don't flicker
  const off = ((((a / FACING_STEP - i) % 16) + 24) % 16) - 8;
  if (Math.abs(off) < 0.8) {
    o.helm = null;
    return;
  }
  // dead astern either way round will do, so keep going whichever way she's already swinging
  const way = Math.abs(off) > 7 && o.helm ? o.helm.way : Math.sign(off);
  if (!o.helm || o.helm.way !== way) o.helm = { way, t: SHIP_TURN };
  if ((o.helm.t += dt) < SHIP_TURN) return;
  o.helm.t = 0;
  const nf = SHIP_FACINGS[(i + way + 16) % 16];
  if (free(nf)) faceShip(o, nf);
}

// `self` is a pirate ship testing its own way, which mustn't run into itself.
function shipBlocked(facing, x, y, self = null) {
  const hulls = [merchantHull(), ...pirateHulls(self)].filter(Boolean);
  for (const [x0, y0, x1, y1] of shipBoxes(facing, x, y)) {
    if (hulls.some((h) => hullsMeet(h, [x0, y0, x1, y1]))) return true;
    for (let ty = Math.floor(y0 / TILE); ty <= Math.floor(y1 / TILE); ty++) {
      for (let tx = Math.floor(x0 / TILE); tx <= Math.floor(x1 / TILE); tx++) {
        if (
          !inBounds(tx, ty) ||
          tileStops(tx, ty, x0, y0, x1 + 1, y1 + 1, (t, rx, ry) => t !== T.WATER || isReef(rx, ry))
        )
          return true;
      }
    }
  }
  return false;
}

function deckPos() {
  const d = SPR.ship.dirs[shipObj.facing];
  return { x: shipObj.x + d.seat[0] - d.ox, lift: d.oy - d.seat[1] - 5 };
}

function shipDist() {
  const [x0, y0, x1, y1] = shipBox(shipObj.facing, shipObj.x, shipObj.y);
  const dx = Math.max(x0 - player.x, 0, player.x - x1);
  const dy = Math.max(y0 - player.y, 0, player.y - y1);
  return Math.hypot(dx, dy);
}

const nearShip = () => !sail && !flight && !hop && shipDist() < 56;

// What SPACE climbs aboard: the ship or a perched dragon, whichever is closer when both are in reach.
function nearMount() {
  const d = nearDragon();
  if (!nearShip()) return d;
  return d && boxDist(d.obj.col) < shipDist() ? d : 'ship';
}

// A treasure chest in reach as well: SPACE goes to whichever is closer, the chest on a tie.
function treasureFirst() {
  const t = nearTreasure();
  const m = t && nearMount();
  if (!m) return !!t;
  const td = t.col ? boxDist(t.col) : Math.hypot(t.x - player.x, t.y - player.y);
  return td <= (m === 'ship' ? shipDist() : boxDist(m.obj.col));
}

function board() {
  const deck = deckPos();
  player.swimming = false;
  stowPack();
  startHop(deck.x, shipObj.y, 0, deck.lift, () => {
    sail = { vx: 0, vy: 0, wakeT: 0, shoreT: 0, shore: null };
    shipObj.rider = player.look;
    player.flying = true;
    Sfx.thunk();
  });
}

// Nearest walkable spot just off the hull, or null when out at sea.
function shoreSpot() {
  const [x0, y0, x1, y1] = shipBox(shipObj.facing, shipObj.x, shipObj.y);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  let best = null;
  let bestD = Infinity;
  for (let r = 8; r <= 50; r += 6) {
    for (let a = 0; a < 24; a++) {
      const ang = (a / 24) * Math.PI * 2;
      const x = cx + Math.cos(ang) * ((x1 - x0) / 2 + r);
      const y = cy + Math.sin(ang) * ((y1 - y0) / 2 + r);
      if (!canStand(player, x, y)) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d < bestD) {
        bestD = d;
        best = { x, y };
      }
    }
  }
  return best;
}

function disembark() {
  const spot = shoreSpot();
  if (!spot) return;
  const deck = deckPos();
  shipObj.rider = null;
  sail = null;
  player.x = deck.x;
  player.y = shipObj.y;
  startHop(spot.x, spot.y, deck.lift, 0, () => {
    player.flying = false;
    Sfx.land();
  });
}

function sternPos() {
  const { x, y, facing } = shipObj;
  if (facing === 'right') return [x - 44, y - 2];
  if (facing === 'left') return [x + 44, y - 2];
  if (facing === 'down') return [x, y - 50];
  if (facing === 'up') return [x, y + 2];
  const a = shipAngle(facing);
  return [x - 42 * Math.cos(a), y - 21 - 19 * Math.sin(a)];
}

// The ship goes where it's sailed plus wherever the water under it is running (see seaCurrent), and turns to face
// the way it's going.
function updateSail(dt) {
  if (whirlSail(dt)) return;
  const s = sail;
  const o = shipObj;
  const [ix, iy] = readInput();
  const full = boosting() && (ix || iy);
  const max = (full ? 170 : 95) * sailBoost();
  const k = 1 - Math.exp(-dt * (ix || iy ? 1.1 : 0.6));
  s.vx += (ix * max - s.vx) * k;
  s.vy += (iy * max - s.vy) * k;
  const grip = seaCurrent(s, o, dt);
  if (whirl.sink) return;
  const gx = s.vx * grip + s.cx;
  const gy = s.vy * grip + s.cy;

  const nx = o.x + gx * dt;
  if (!shipBlocked(o.facing, nx, o.y)) o.x = nx;
  else [s.vx, s.cx] = [s.vx * -0.2, s.cx * -0.2];
  const ny = o.y + gy * dt;
  if (!shipBlocked(o.facing, o.x, ny)) o.y = ny;
  else [s.vy, s.cy] = [s.vy * -0.2, s.cy * -0.2];

  // she comes round to the helm straight away, even while the way she's carrying still has her going the old way
  if (ix || iy || Math.hypot(gx, gy) > 15) {
    steerShip(o, ix || iy ? Math.atan2(iy, ix) : Math.atan2(gy, gx), dt, (f) => !shipBlocked(f, o.x, o.y));
  }
  player.x = o.x;
  player.y = o.y;

  const speed = Math.hypot(gx, gy);
  s.wakeT -= dt;
  if (speed > 20 && s.wakeT <= 0) {
    s.wakeT = full ? 0.025 : 0.045;
    const [wx, wy] = sternPos();
    const r = (Math.random() - 0.5) * 6;
    const a = shipAngle(o.facing);
    const spread = [-Math.sin(a) * r, Math.cos(a) * r];
    particles.push({
      type: 'wake',
      layer: 'water',
      x: wx + spread[0],
      y: wy + spread[1],
      vx: -s.vx * 0.15,
      vy: -s.vy * 0.15,
      life: 0,
      max: 1.4,
    });
    const side = Math.random() < 0.5 ? -1 : 1;
    const t = Math.random() * 2 - 1;
    const [hx, hy] = !onAxis(o.facing)
      ? [o.x + t * 37 * Math.cos(a), o.y - 14 + t * 21 * Math.sin(a) + side * 6]
      : isHorizontal(o.facing)
        ? [o.x + (Math.random() - 0.5) * 70, o.y + 2]
        : [o.x + side * 15, o.y - Math.random() * 48];
    particles.push({ type: 'wake', layer: 'water', x: hx, y: hy, vx: 0, vy: 0, life: 0, max: 0.8 });
  }

  s.shoreT -= dt;
  if (s.shoreT <= 0) {
    s.shoreT = 0.2;
    s.shore = shoreSpot();
  }
}

// ---------- buildings & interiors ----------

// The room the player is in, or null outdoors. The game starts at home.
let indoors = ROOMS.home;
let fade = null;
const FADE = 0.22;
const buildings = objects.filter((o) => o.room);
for (const b of buildings) ROOMS[b.room].building = b;
const backpack = objects.find((o) => o.key === 'backpack');
const homeBelt = objects.find((o) => o.key === 'toolBelt');
let beltNagged = false;
const mom = npcs.find((n) => n.look.id === 'mom');
let momNagT = 0;

const doorX = (b) => b.x + SPR[b.key].door.dx;
const inRoom = (r, e) => e.x > r.px.x0 && e.x < r.px.x1 && e.y > r.px.y0 && e.y < r.px.y1;
// Whether the player could see or hear `e`: both outdoors, or both in the same room.
const sameSpace = (e) => (indoors ? inRoom(indoors, e) : e.y < MAP_H * TILE);
// The grotto has no door: the way out of it is the maelstrom.
const outsideDoor = (r) =>
  r.building ? standSpotNear(player, doorX(r.building), r.building.y + 12) : { x: WHIRL.x, y: WHIRL.y };
// Where the player's grown dragon waits: by the door while they are inside.
const leadSpot = () => (indoors ? outsideDoor(indoors) : player);

// The building whose door the player is standing at, on foot outside.
function doorAhead() {
  if (indoors || fade || flight || sail || hop || player.swimming || player.jumpT >= 0) return null;
  return (
    buildings.find(
      (b) => Math.abs(player.x - doorX(b)) <= SPR[b.key].door.w / 2 + 1 && player.y > b.y && player.y < b.y + 10,
    ) || null
  );
}

function fadeTo(act) {
  if (fade) return;
  fade = { t: 0, act };
  Sfx.door();
}

function updateFade(dt) {
  const len = fade.len || FADE;
  fade.t += dt;
  if (fade.act && fade.t >= len) {
    fade.act();
    fade.act = null;
    zoom = zoomTarget();
    applyView();
    updateCamera(0, true);
  }
  if (fade.t >= len * 2) fade = null;
}

// A young follower and any villagers tagging along come through the door too.
function bringAlong() {
  const f = follower;
  if (f && f.stage < GROWN && !f.swoop) {
    Object.assign(f, standSpotNear(f, player.x + 14, player.y - 2), { alt: 0, flying: false, stuck: 0, jumpT: -1 });
  }
  for (const n of npcs)
    if (n.followT > 0) Object.assign(n, standSpotNear(n, player.x - 14, player.y - 2), { stuck: 0 });
}

function enterBuilding(b) {
  fadeTo(() => {
    const r = ROOMS[b.room];
    indoors = r;
    if (r === ROOMS.home) momSession = null;
    Object.assign(player, { x: (r.door + 0.5) * TILE, y: r.doorY * TILE - 2, dir: 'up' });
    bringAlong();
  });
}

function leaveRoom() {
  // she won't let them out without the backpack or their breakfast stew, and calls them back for the belt the first time
  const belt = !has('toolBelt') && !homeBelt.hidden && (!beltNagged || momNagT > 0);
  const stew = breakfastWaiting();
  if (indoors === ROOMS.home && (!has('backpack') || belt || stew)) {
    player.y = (indoors.ry + indoors.h + 2) * TILE - 2;
    player.dir = 'up';
    if (momNagT <= 0) {
      momNagT = 2.5;
      npcSay(
        mom,
        !has('backpack')
          ? "{name}! Your backpack! You'll forget your head one day."
          : belt
            ? "Wait, {name}! Take your father's old tool belt too, it's by your bed. Room for four more things!"
            : '{name}! Your stew! Nobody leaves this house on an empty stomach.',
      );
      Object.assign(mom, { emote: 'exclaim', emoteT: 1.2 });
      if (has('backpack') && belt) beltNagged = true;
    }
    return;
  }
  fadeTo(() => {
    for (const n of npcs) {
      const left = inRoom(indoors, n) && !(n.followT > 0) && !n.inside && !inRoom(indoors, n.origin);
      if (left) Object.assign(n, n.origin, { home: { ...n.origin }, trip: null });
    }
    Object.assign(player, outsideDoor(indoors), { dir: 'down' });
    if (indoors === ROOMS.home) endMomSession();
    indoors = null;
    bringAlong();
  });
}

function updateDoors(iy) {
  if (fade) return;
  if (indoors) {
    if (tileAt(Math.floor(player.x / TILE), Math.floor((player.y - 1) / TILE)) === T.DOOR) leaveRoom();
  } else if (iy < -0.5 && doorAhead()) {
    enterBuilding(doorAhead());
  }
}

function nearBackpack() {
  return indoors && !backpack.hidden && Math.hypot(backpack.x - player.x, backpack.y - player.y) < 22;
}

function pickUpBackpack() {
  wearBackpack();
  Sfx.pickup();
  toast(
    'BACKPACK',
    touchScreen.matches
      ? 'Tap a tool to take it in hand, and tap it again to use it. The backpack button opens your backpack, the tunic your equipments'
      : 'Number keys or Tab pick a tool and F uses it, or click a tool to pick it and again to use it. B opens your backpack, E your equipments',
  );
  faceToward(player, backpack.x - player.x, backpack.y - player.y);
  npcSay(
    mom,
    !has('toolBelt')
      ? "That's it! And take your father's old tool belt too, it's right beside it."
      : breakfastWaiting()
        ? "That's it! Now, there's stew on the table. Nobody leaves this house on an empty stomach."
        : "That's it! Off you go then, and be back for supper.",
  );
}

function nearHomeBelt() {
  return indoors && !homeBelt.hidden && Math.hypot(homeBelt.x - player.x, homeBelt.y - player.y) < 22;
}

function pickUpBelt() {
  homeBelt.hidden = true;
  give('toolBelt');
  Sfx.pickup();
  toast('TOOL BELT', 'Worn at the waist: room for four more things in your backpack');
  faceToward(player, homeBelt.x - player.x, homeBelt.y - player.y);
  npcSay(
    mom,
    !has('backpack')
      ? "Good, the belt. Now your backpack, love, it's right there by the bed."
      : breakfastWaiting()
        ? "Your father's old belt! It suits you. Now, there's stew on the table. You're not going anywhere until you take it."
        : "Your father's old belt! It suits you. Off you go, and be back for supper.",
  );
  setMomLines();
}

function wearBackpack() {
  backpack.hidden = true;
  bag.backpack = 1;
  renderInventory();
  player.look = { ...player.look, pack: true };
  setMomLines();
}

// What mom says depends on what's still lying by the bed.
function setMomLines() {
  const belt = !has('toolBelt') && !homeBelt.hidden;
  const food = breakfastWaiting()
    ? "Your stew's on the table, {name}. Eat before you go."
    : "Hungry? Just ask, and I'll put the stew on.";
  if (!has('backpack')) {
    mom.lines = belt
      ? [
          "Your backpack and your father's old tool belt are by your bed. Take them both!",
          "Don't forget your backpack when you go out!",
          food,
        ]
      : ["Now your backpack, love. It's by your bed.", "Don't forget your backpack when you go out!", food];
    mom.nightLines = [
      `Your backpack${belt ? ' and tool belt are' : ' is'} by your bed, sweetheart.`,
      "It's dark out! Adventures can wait for the morning.",
      "There's stew keeping warm by the fire.",
    ];
  } else {
    mom.lines = [
      'The smith makes a fine axe, I hear. Go and ask him.',
      'Be home before dark, {name}!',
      'Say hello to the chief for me.',
      "Off you go! The island won't explore itself.",
      "When it gets dark, come home. Your bed's made.",
    ];
    mom.nightLines = [
      "There you are! It's late, {name}. Your bed's made.",
      'Get some sleep, love. The island will still be there in the morning.',
      "There's stew keeping warm by the fire.",
      "Going out again in the dark? Take a torch, and don't be long.",
    ];
    if (belt) mom.lines.unshift("Your father's old tool belt is still by your bed. It holds four more things!");
    if (breakfastWaiting()) mom.lines.unshift(food);
  }
  mom.lineI = 0;
}

// Paints over everything outside the room's walls.
function maskRoom(cx, cy) {
  const { x0, y0, x1, y1 } = indoors.px;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, viewW, y0 - cy);
  ctx.fillRect(0, y1 - cy, viewW, viewH);
  ctx.fillRect(0, 0, x0 - cx, viewH);
  ctx.fillRect(x1 - cx, 0, viewW, viewH);
}

function action() {
  if (hop || fade || player.downT > 0) return;
  if (deep.on) return deepAct();
  if (flight) {
    if (flight.mode !== 'fly' || sky.shift) return;
    if (aloft()) {
      if (nearSkyEgg()) scoopSkyEgg(nearSkyEgg());
      return;
    }
    if (pirateFlightAct()) return;
    if (wreckBelow()) leapOff();
    else if (overCrater()) dropInCrater();
    else if (swoopable(flight)) splashDive();
    else if (landingSpot()) land();
    else splashDive();
    return;
  }
  if (player.seat) standUp();
  else if (plunder) plunderAct();
  else if (sail) shipAct();
  else if (landedChestNear()) openLandedChest(landedChestNear());
  else if (nearMount() === 'ship' && !treasureFirst()) board();
  else if (swimAct()) swimAct()[1]();
  else if (feedTarget()) feedByHand(feedTarget());
  else if (roostLeave()) leaveAtRoost(roostLeave());
  else if (nurseryLeave()) leaveAtNursery(nurseryLeave());
  else if (carried && nearPool()) throwEgg();
  else if (nearEgg() && !(nearBed() && sleepy())) pickUpEgg(nearEgg());
  else if (nearTorEgg()) touchTorEgg();
  else if (nearRodSocket()) useRodSocket(nearRodSocket());
  else if (treasureFirst()) takeTreasure(nearTreasure());
  else if (nearMount()) rideDragon(nearMount());
  else if (roostBuildable()) raiseRoost();
  else if (nurseryBuildable()) raiseNursery();
  else if (nearRuneStone()) touchStone(nearRuneStone());
  else if (nearCarving()) readCarving(nearCarving());
  else if (nearLookout()) readLookout();
  else if (nearSphinx()) speakToSphinx();
  else if (nearTreasure()) takeTreasure(nearTreasure());
  else if (nearLadder()) climbLadder(nearLadder());
  else if (nearCache()) openCache(nearCache());
  else if (nearBackpack()) pickUpBackpack();
  else if (nearHomeBelt()) pickUpBelt();
  else if (nearStew()) takeStew();
  else if (nearStool()) sitOnStool(nearStool());
  else if (nearBed()) sleep();
  else if (nearTent()) napInTent();
  else if (inHotSpring()) chillInHotSpring();
  else if (nearChest()) toggleChest(true, nearChest());
  else if (nearWallMap()) takeMap();
  else if (nearGlowcap()) pickGlowcap(nearGlowcap());
  else if (ripePlot()) harvest(ripePlot());
  else if (nearDrop()) takeFromPile();
  else if (dogFirst()) dog.state === 'lost' ? pickUpDog() : petDog();
  else if (signFirst()) openBoard(nearSign().shop);
  else if (doorAhead()) enterBuilding(doorAhead());
  else if (!nearNpc() && ledgeDrop()) hopDown(ledgeDrop());
  else if (!nearNpc() && faceClimb()) climbFace(faceClimb());
  else if (!nearNpc() && fenceHopSpot()) jump();
  else if (!talk() && !petSheep()) jump();
}

// ---------- camera & zoom ----------

function applyView() {
  viewW = Math.min(buffer.width, Math.ceil(window.innerWidth / zoom));
  viewH = Math.min(buffer.height, Math.ceil(window.innerHeight / zoom));
}

// One step closer indoors when the whole room still fits on screen.
function roomZoom(r) {
  const fit = Math.min(window.innerWidth / (r.px.x1 - r.px.x0), window.innerHeight / (r.px.y1 - r.px.y0 + 24));
  return Math.max(baseZoom, Math.min(baseZoom + 1, Math.floor(fit)));
}

function zoomTarget() {
  if (!started) return baseZoom;
  if (indoors) return roomZoom(indoors);
  return sail || (flight && flight.mode !== 'landing' && (flight.alt > 8 || flight.mode === 'dive' || sky.shift))
    ? flyZoom
    : baseZoom;
}

function updateZoom(dt) {
  const target = zoomTarget();
  zoom += (target - zoom) * (1 - Math.exp(-dt * 2.5));
  if (Math.abs(target - zoom) < 0.003) zoom = target;
  applyView();
}

function updateCamera(dt, snap) {
  if (flight && flight.warp) {
    Object.assign(cam, flight.warp.cam);
    return;
  }
  const mw = MAP_W * TILE;
  const mh = MAP_H * TILE;
  const focusY = flight
    ? flight.y - (sky.shift ? FLY_ALT : flight.alt) - 12
    : sail
      ? player.y - 30 - (shipObj.lift || 0) * 0.6
      : player.y - 10;
  let tx = player.x - viewW / 2;
  let ty = focusY - viewH / 2;
  // Indoors the view frames the room, following the player only if it doesn't fit.
  const { x0, y0, x1, y1 } = indoors ? indoors.px : { x0: 0, y0: 0, x1: mw, y1: mh };
  tx = x1 - x0 > viewW ? Math.max(x0, Math.min(x1 - viewW, tx)) : (x0 + x1 - viewW) / 2;
  ty = y1 - y0 > viewH ? Math.max(y0, Math.min(y1 - viewH, ty)) : (y0 + y1 - viewH) / 2;
  if (snap) {
    cam.x = tx;
    cam.y = ty;
  } else {
    const k = 1 - Math.exp(-dt * 10);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }
}

// ---------- particles ----------

const particles = [];

function dust(x, y) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    particles.push({
      type: 'dust',
      x,
      y: y - 2,
      vx: Math.cos(a) * 34,
      vy: Math.sin(a) * 12,
      life: 0,
      max: 0.5 + Math.random() * 0.3,
    });
  }
}

function emitParticles(dt) {
  for (const o of objects) {
    if (o.key !== 'forge' && o.key !== 'bonfire' && o.key !== 'campfire' && o.key !== 'oven' && o.key !== 'vat')
      continue;
    if (o.blaze) o.blaze = Math.max(0, o.blaze - dt * BLAZE_FADE);
    o.emitT = (o.emitT ?? 0) - dt;
    if (o.emitT > 0) continue;
    if (o.key === 'oven') {
      o.emitT = 0.3;
      particles.push({
        type: 'smoke',
        x: o.x + (Math.random() - 0.5) * 3,
        y: o.y - 28,
        vx: 4 + Math.random() * 4,
        vy: -12 - Math.random() * 5,
        life: 0,
        max: 1.8 + Math.random(),
      });
    } else if (o.key === 'vat') {
      o.emitT = 0.9 + Math.random() * 0.6;
      particles.push({
        type: 'stink',
        x: o.x + (Math.random() - 0.5) * 10,
        y: o.y - 8,
        vx: 0,
        vy: -9,
        life: 0,
        max: 1.6,
      });
    } else if (o.key === 'forge') {
      o.emitT = 0.18;
      particles.push({
        type: 'smoke',
        x: o.x - 28 + (Math.random() - 0.5) * 6,
        y: o.y - 76,
        vx: 5 + Math.random() * 6,
        vy: -14 - Math.random() * 6,
        life: 0,
        max: 2.4 + Math.random(),
      });
    } else {
      const k = o.blaze || 0;
      o.emitT = 0.07 / (1 + k * 2.5);
      particles.push({
        type: 'ember',
        x: o.x + (Math.random() - 0.5) * (12 + k * 12),
        y: o.y - 10 - k * 8,
        vx: (Math.random() - 0.5) * (10 + k * 20),
        vy: -22 - Math.random() * (18 + k * 30),
        life: 0,
        max: 0.8 + Math.random() * (0.7 + k),
      });
      if (Math.random() < 0.12 + k * 0.1)
        particles.push({
          type: 'smoke',
          x: o.x,
          y: o.y - 22 - k * 16,
          vx: 3 + Math.random() * 4,
          vy: -12 - k * 6,
          life: 0,
          max: 1.8 + k,
        });
    }
  }
  for (const e of eggs) {
    e.emitT = (e.emitT ?? 0) - dt;
    if (e.hidden || e.emitT > 0) continue;
    const warm = e.state === 'warming';
    e.emitT = warm ? 0.08 + Math.random() * 0.1 : 0.35 + Math.random() * 0.4;
    particles.push({
      type: 'sparkle',
      x: e.x + (Math.random() - 0.5) * (warm ? 24 : 18),
      y: e.y - 4 - Math.random() * 18,
      vx: 0,
      vy: -6,
      life: 0,
      max: 0.7,
    });
  }
  emitWorld(dt);
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.max) {
      particles.splice(i, 1);
      continue;
    }
    if (p.life < 0) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.type === 'smoke' || p.type === 'plume') p.vx += 2 * dt;
    if (p.type === 'ember') p.vx += Math.sin(time * 5 + p.y) * 10 * dt;
    if (p.type === 'dust' || p.type === 'wake') {
      p.vx *= Math.exp(-dt * 4);
      p.vy *= Math.exp(-dt * 4);
    }
    if (p.type === 'drop') p.vy += 260 * dt;
    if (p.type === 'spark') {
      p.vy += 40 * dt;
      p.vx *= Math.exp(-dt * 1.8);
      p.vy *= Math.exp(-dt * 1.8);
    }
    if (p.type === 'chip') {
      p.vy += 260 * dt;
      p.vx *= Math.exp(-dt * 2);
    }
    if (p.type === 'leaf') p.vx = Math.sin(time * 4 + p.y * 0.3) * 14;
    if (p.type === 'icon') p.vy *= Math.exp(-dt * 2);
  }
}

let seaShare = 0;
let seaShareT = 0;

// Waves get louder the more sea is on screen; wind rises with flight speed.
function updateAmbience(dt) {
  seaShareT -= dt;
  if (seaShareT <= 0) {
    seaShareT = 0.5;
    let wet = 0;
    for (let j = 0; j < 6; j++) {
      for (let i = 0; i < 8; i++) {
        const x = cam.x + ((i + 0.5) / 8) * viewW;
        const y = cam.y + ((j + 0.5) / 6) * viewH;
        if (tileAt(Math.floor(x / TILE), Math.floor(y / TILE)) === T.WATER) wet++;
      }
    }
    seaShare = wet / 48;
  }
  const air = flight
    ? Math.min(
        1,
        clamp01(flight.alt / FLY_ALT) * (0.35 + 0.65 * Math.min(1, Math.hypot(flight.vx, flight.vy) / 250)) +
          Math.abs(sky.rush || 0) * 0.8,
      )
    : 0;
  if (indoors) Sfx.ambience(indoors.sea ? 0.6 : 0.04, 0);
  else Sfx.ambience(deep.on ? 0.3 : sail || player.swimming ? 1 : 0.15 + seaShare * 0.85, air);
  Sfx.music(started ? musicArea() : null, indoors || deep.on ? 0.6 : 1);
}

// The tune for where the player is: the village's on its island and in its houses, the sea's out on open water,
// the fire mountain's round the volcano isle, and the snow's on snow and ice, the frozen isle and in the ice cave.
// Anywhere else, the last one carries on.
let musicHere = 'village';
const OPEN_SEA = 6;
function musicArea() {
  if (indoors) {
    if (indoors === ROOMS.cave) musicHere = 'snow';
    else if (indoors === ROOMS.fireCave) musicHere = 'volcano';
    else if (indoors.sea) musicHere = 'sea';
    else if (!indoors.cave) musicHere = 'village';
    return musicHere;
  }
  if (aloft()) return 'sky';
  if (deep.on) return 'sea';
  const at = flight || (sail && shipObj) || player;
  const tx = Math.floor(at.x / TILE);
  const ty = Math.floor(at.y / TILE);
  const t = tileAt(tx, ty);
  const near = (id, m) => {
    const i = isle(id);
    return Math.hypot((tx + 0.5 - i.x) / (i.rx + m), (ty + 0.5 - i.y) / (i.ry + m)) < 1;
  };
  const sea = isWet(t) && seaDist[ty * MAP_W + tx] > OPEN_SEA;
  if (near('volcano', 8)) musicHere = 'volcano';
  else if (t === T.SNOW || t === T.ICE || near('frozen', 4)) musicHere = 'snow';
  else if (sea) musicHere = 'sea';
  else if (tx >= OX - 3 && tx < OX + 139 && ty >= OY - 3 && ty < OY + 115) musicHere = 'village';
  if (musicHere === 'village' && festivalOn() && Math.hypot(tx - PLAZA.x, ty - PLAZA.y) < 30) musicHere = 'festival';
  else if (musicHere === 'festival') musicHere = 'village';
  return musicHere;
}

function update(dt) {
  time += dt;
  if (momNagT > 0) momNagT -= dt;
  if (fade) updateFade(dt);
  if (started && (hop || sail || flight || fade)) updateStamina(dt, false, false);
  if (hop) updateHop(dt);
  else if (plunder) player.anim = player.frame = 0;
  else if (sail) updateSail(dt);
  else if (flight) updateFlight(dt);
  else if (fade) player.anim = player.frame = 0;
  else if (deep.on) updateDeep(dt);
  else if (player.seat) updateSeat(dt);
  else updatePlayer(dt);
  for (const n of npcs) updateNpc(n, dt);
  for (const s of sheep) updateSheep(s, dt);
  updateFlock();
  updateDog(dt);
  updateEggs(dt);
  for (const o of objects) if (o.shakeT > 0) o.shakeT -= dt;
  updateChopping(dt);
  updateDrops(dt);
  updateFarm(dt);
  updateHens(dt);
  updateMerchant(dt);
  updateCave(dt);
  updateTorch(dt);
  if (started && !bagOpen) updateExposure(dt);
  updateSinged(dt);
  updateRuin();
  updateTor(dt);
  updateWhirlpool(dt);
  updateSkyIsle(dt);
  updateUnderwater(dt);
  updateDunes(dt);
  updatePeak(dt);
  updateTinker();
  updateActions();
  updateBuild(dt);
  updateIce(dt);
  updateRoost(dt);
  updateNursery();
  updatePens(dt);
  updateWildlife(dt);
  updateBirds(dt);
  updateMap();
  for (const d of dragons) {
    if (started) updateMood(d, dt);
    updateBaby(d, dt);
    updateDragonFace(d, dt);
  }
  if (playerSayT > 0) {
    playerSayT -= dt;
    if (playerSayT <= 0) playerBubble.classList.remove('show');
  }
  for (const c of clouds) c.x += c.v * dt;
  if (started) updateClock(dt);
  updateWeather(dt);
  updateCooking(dt);
  updateStew(dt);
  updateJournal(dt);
  updateSea(dt);
  updatePirates(dt);
  updateFireballs(dt);
  updateRainbowTrails(dt);
  updateAmbience(dt);
  emitParticles(dt);
  updateParticles(dt);
  updateZoom(dt);
  updateCamera(dt, false);
}

// ---------- render ----------

const glowCache = new Map();

function glowSprite(r, color) {
  const key = r + color;
  let c = glowCache.get(key);
  if (!c) {
    c = makeCanvas(r * 2, r * 2);
    const g = c.getContext('2d');
    const rgb = hexToRgb(color).join(',');
    const grd = g.createRadialGradient(r, r, 0, r, r, r);
    grd.addColorStop(0, `rgba(${rgb},0.45)`);
    grd.addColorStop(0.45, `rgba(${rgb},0.15)`);
    grd.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grd;
    g.fillRect(0, 0, r * 2, r * 2);
    glowCache.set(key, c);
  }
  return c;
}

// Warm flickering glows round fires, torches and the like; brighter after dark.
function drawLights(cx, cy, visible) {
  // glows on the ground fade under the cloud going up through it
  const boost = lampBoost() * (1 - skyFade());
  if (!boost) return;
  ctx.globalCompositeOperation = 'lighter';
  for (const o of visible) {
    const l = SPR[o.key].light;
    if (!l) continue;
    const r = o.blaze ? Math.round((l.r * (1 + o.blaze * 0.7)) / 4) * 4 : o.lit ? l.r * 2 : l.r;
    ctx.globalAlpha = Math.min(1, boost * (0.8 + 0.2 * Math.sin(time * 9 + o.phase) * Math.sin(time * 5.7 + o.phase)));
    ctx.drawImage(
      glowSprite(r, l.color),
      Math.round(o.x + l.dx - r - cx),
      Math.round(o.y + l.dy - (o.blaze || 0) * 10 - r - cy),
    );
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

function clippedStreak(X, Y, i, wy0, sy, len, color) {
  const s0 = Math.max(sy, wy0);
  const s1 = Math.min(sy + len, wy0 + TILE);
  if (s1 > s0) rect(ctx, X + i, Y + (s0 - wy0), 2, s1 - s0, color);
}

function drawAnimatedTiles(cx, cy) {
  const x0 = Math.max(0, Math.floor(cx / TILE));
  const y0 = Math.max(0, Math.floor(cy / TILE));
  const x1 = Math.min(MAP_W - 1, Math.floor((cx + viewW) / TILE));
  const y1 = Math.min((indoors ? ROWS : MAP_H) - 1, Math.floor((cy + viewH) / TILE));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const t = map[y * MAP_W + x];
      const X = x * TILE - cx;
      const Y = y * TILE - cy;
      if (t === T.WATER) {
        const h = hash(x, y, 21);
        const s = Math.sin(time * 1.6 + h * 40);
        if (s > 0.55 && !mixedAt(x, y)) {
          ctx.globalAlpha = Math.min(1, (s - 0.55) * 1.8);
          rect(ctx, X + 2 + Math.floor(h * 9), Y + 2 + Math.floor(hash(x, y, 22) * 11), s > 0.85 ? 4 : 3, 1, '#ffffff');
          ctx.globalAlpha = 1;
        }
        if (tileAt(x, y - 1) === T.FALL) {
          for (let k = 0; k < 4; k++) {
            const ph = (time * 1.5 + k * 0.25 + hash(x, k, 3)) % 1;
            ctx.globalAlpha = 0.9 * (1 - ph);
            ellipse(ctx, X + 3 + k * 3.5, Y + 2 + ph * 3, 1 + ph * 3, 1 + ph * 1.5, '#ffffff');
          }
          ctx.globalAlpha = 1;
        }
      } else if (t === T.FALL) {
        rect(ctx, X, Y, TILE, TILE, '#5aa6ec');
        const wy0 = y * TILE;
        for (let i = 0; i < TILE; i += 2) {
          const h = hash(x * 16 + i, 5, 23);
          const period = 10 + Math.floor(h * 6);
          const off = (time * (45 + h * 30) + h * 100) % period;
          const base = wy0 - (wy0 % period) + off;
          for (let k = -1; k <= Math.ceil(TILE / period) + 1; k++) {
            clippedStreak(X, Y, i, wy0, base + k * period, period * 0.6, h < 0.5 ? '#a8d6fa' : '#e6f6ff');
          }
        }
      } else if ((t === T.SPRING || t === T.LAVA) && !mixedAt(x, y)) {
        animTile(t, x, y, X, Y);
      }
    }
  }
}

// Shadows stretch out long, away from the sun, when it's low at either end of the day.
function drawShadow(x, y, rx, ry, alpha = 0.22) {
  const k = lowSun();
  ellipse(ctx, x - sunSide() * rx * 0.8 * k, y - 1, rx * (1 + k), ry, `rgba(0,0,0,${alpha})`);
}

function drawObject(o, cx, cy) {
  const s = SPR[o.key];
  const view = s.dirs ? s.dirs[o.facing || o.dir] : s;
  let img = view.img;
  if (s.pick) img = s.pick(time, o);
  else if (s.frames) img = s.frames[Math.floor(time * s.fps + o.phase) % s.frames.length];
  img = seasonalImg(img, o);
  if (o.snowy > 0) img = snowyImg(img);
  const dy = s.bob ? Math.round(Math.sin(time * 1.4 + o.phase) * s.bob) : 0;
  const shake = o.shakeT > 0 ? Math.sin(o.shakeT * 70) * 1.5 : 0;
  const sx = Math.round(o.x - view.ox - cx + shake);
  const sy = Math.round(o.y - view.oy - cy + dy - (o.lift || 0));
  // a canopy in front of the player thins out so they can see where they're going
  const thin = s.fade && o.y > player.y && o.y - player.y < view.oy + 4 && Math.abs(o.x - player.x) < 24;
  if (thin) ctx.globalAlpha = 0.45;
  ctx.drawImage(img, sx, sy);
  if (o.burnT >= 0 || o.charred) drawCharred(o, img, sx, sy);
  ctx.globalAlpha = 1;
  if (o.rider) {
    const carry = o === shipObj && carrying();
    if (carry) drawHeldEgg(sx + view.seat[0], sy + view.seat[1] - 15);
    const rider = charSprite(o.rider, o.dir, 0, carry);
    ctx.drawImage(rider, 0, 0, 16, 15, sx + view.seat[0] - 8, sy + view.seat[1] - 15, 16, 15);
    const f = o === shipObj && player.fishing;
    if (f)
      drawFishingLine(
        { dir: o.dir, fishing: f },
        sx + view.seat[0],
        sy + view.seat[1] - 15,
        Math.round(f.x) - cx,
        Math.round(f.y) - cy,
      );
  }
  if (s.after) s.after(ctx, o.x - cx, o.y - cy + dy, time, o);
  if (o.fall) drawFallingTree(o, cx, cy);
}

function drawSwimmer(e, cx, cy) {
  const x = Math.round(e.x) - cx;
  const y = Math.round(e.y + Math.sin(time * 3) * 0.8) - cy - 3;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * 0.45;
  ellipse(ctx, x, y, 7 + Math.sin(time * 4), 2.5, PAL.foam);
  ctx.globalAlpha = alpha;
  const carry = e === player && carrying();
  // The far arm in side views passes behind the head.
  const arms = e.sprinting
    ? [
        [-1, e.stroke % 1],
        [1, (e.stroke + 0.5) % 1],
      ].filter(([, p]) => p < 0.5)
    : [];
  const behind = (side) => side > 0 && (e.dir === 'left' || e.dir === 'right');
  for (const [side, p] of arms) if (behind(side)) drawStrokeArm(e, x, y, side, p * 2);
  if (carry) drawHeldEgg(x, y - 14);
  ctx.drawImage(charSprite(e.look, e.dir, e.frame % 2, carry), 0, 0, 16, 14, x - 8, y - 14, 16, 14);
  ctx.globalAlpha = alpha * 0.8;
  rect(ctx, x - 5, y - 1, 10, 1, PAL.foam);
  ctx.globalAlpha = alpha;
  for (const [side, p] of arms) if (!behind(side)) drawStrokeArm(e, x, y, side, p * 2);
}

function drawStrokeArm(e, x, y, side, u) {
  const [sx, sy, hx, hy] = strokeArm(e.dir, side, u).map((v) => Math.round(v));
  line(ctx, x + sx, y + sy, x + hx, y + hy, '#22160f', 3);
  line(ctx, x + sx, y + sy, x + hx, y + hy, shade(e.look.tunic, -0.25));
  rect(ctx, x + hx - 2, y + hy - 2, 4, 4, '#22160f');
  rect(ctx, x + hx - 1, y + hy - 1, 2, 2, e.look.skin || PAL.skin);
}

// In the invisible cloak the player is only a faint shimmer.
// How much of the player still shows through the veil cloak.
const shimmer = () => 0.3 + 0.12 * Math.sin(time * 3);

function drawEntity(e, cx, cy, lift = 0) {
  if (e !== player || !unseen()) return drawBody(e, cx, cy, lift);
  ctx.globalAlpha = shimmer();
  drawBody(e, cx, cy, lift);
  ctx.globalAlpha = 1;
}

function drawBody(e, cx, cy, lift) {
  // on the orca's back the player is drawn along with it
  if (e === player && pal.surf && !hop) return;
  if (e === player && e.seat) return drawSeated(e, cx, cy);
  if (e.swimming && inWater(e.x, e.y)) return drawSwimmer(e, cx, cy);
  if (e.downT > 0) return drawFallen(e, cx, cy);
  const x = Math.round(e.x) - cx;
  const top = Math.round(e.y - lift) - 20 - cy;
  const item = e === player && !hop?.climb && carriedOut();
  const carry = e === player && (carrying() || !!item);
  const run = e.running && !hop;
  const climb = e === player && hop?.climb && !carry;
  const pat = e === player && !carry && !run && !climb && patting(e);
  // what's in hand still shows under the veil cloak
  const faded = ctx.globalAlpha;
  const held = e === player && unseen() ? 1 : faded;
  ctx.globalAlpha = held;
  if (item) drawCarriedItem(item, x, top);
  else if (carry) drawHeldEgg(x, top);
  drawHeldTool(e, x, top, true);
  ctx.globalAlpha = faded;
  const spr = charSprite(e.look, e.dir, e.jumpT >= 0 ? 1 : e.frame, carry, run, climb, pat);
  if (e.craft && e.craft.atAnvil) {
    // leave out the hanging right arm; drawSmithHammer draws it swinging
    ctx.drawImage(spr, 0, 0, 12, 24, x - 8, top, 12, 24);
    ctx.drawImage(spr, 12, 0, 4, 11, x + 4, top, 4, 11);
    ctx.drawImage(spr, 12, 16, 4, 8, x + 4, top + 16, 4, 8);
  } else {
    ctx.drawImage(spr, x - 8, top);
  }
  ctx.globalAlpha = held;
  drawHeldTool(e, x, top, false);
  ctx.globalAlpha = faded;
  drawSmithHammer(e, x, top);
  if (climb) drawClimbArms(e, x, top);
  if (pat) drawPatArm(e, x, top);
}

// The near arm reaches out toward the dragon being patted, and the hand rises and comes down on it PAT_BOBS times.
// Side on it reaches straight ahead; from in front it reaches down toward the viewer, from behind up and away.
function drawPatArm(e, x, top) {
  const u = time - e.patAt;
  const out = Math.max(0, Math.min(1, u / PAT_EXTEND, (PAT_ANIM - u) / PAT_EXTEND));
  const lift = Math.round(Math.abs(Math.sin((u / PAT_ANIM) * Math.PI * PAT_BOBS)) * 2 * out);
  const f = e.jumpT >= 0 ? 1 : e.frame;
  const b = f === 1 || f === 3 ? 1 : 0;
  const sleeve = e.look.coat ? e.look.coat.dark : shade(e.look.tunic, -0.25);
  const skin = e.look.skin || PAL.skin;
  if (e.dir === 'left' || e.dir === 'right') {
    const s = e.dir === 'right' ? 1 : -1;
    const hx = x + s * Math.round(1 + 4 * out);
    const hy = top + 12 + b - lift;
    line(ctx, x, top + 12 + b, hx, hy, sleeve, 2);
    rect(ctx, s > 0 ? hx + 1 : hx - 2, hy - 1, 2, 2, skin);
    return;
  }
  const up = e.dir === 'up';
  const hx = x + 4 + Math.round(2 * out);
  const hy = up ? top + 10 + b - Math.round(2 * out) - lift : top + 13 + b + Math.round(2 * out) - lift;
  line(ctx, x + 4, top + 11 + b, hx, up ? hy + 1 : hy - 1, sleeve);
  rect(ctx, hx, hy, 2, 1, skin);
}

// The foot opposite the reaching hand steps up onto a hold, and pushes until the body has pulled up over it.
const climbFeet = ({ m, pull }) => (pull < 0.7 ? (m % 2 ? 1 : 3) : 0);

// Hand over hand up the rock, seen from behind. Each move one hand lets go and reaches up to the next hold by the
// crown of the head while the body hangs; then the body pulls up, and both gripping hands sink toward the
// shoulders as it rises past them, elbows bending out.
function drawClimbArms(e, x, top) {
  const { m, reach, pull } = climbPhase(hop.t, hop.moves);
  const b = e.frame === 1 || e.frame === 3 ? 1 : 0;
  const sleeve = e.look.coat ? e.look.coat.dark : shade(e.look.tunic, -0.25);
  for (const side of [-1, 1]) {
    const mover = side === (m % 2 ? 1 : -1);
    // 0 at the highest hold, 1 down by the shoulder
    const h = mover ? 1 - reach + 0.5 * pull : 0.5 + 0.5 * pull;
    const sx = x + (side < 0 ? -5 : 4);
    const sy = top + 11 + b;
    const hx = sx + side * (1 + (mover && pull === 0 ? Math.round(Math.sin(reach * Math.PI) * 1.5) : 0));
    const hy = top + 4 + Math.round(h * 6);
    const ex = sx + side * (1 + Math.round(h * 2));
    const ey = Math.round((sy + hy) / 2 + h);
    for (const [w, c] of [
      [3, '#22160f'],
      [1, sleeve],
    ]) {
      line(ctx, sx, sy, ex, ey, c, w);
      line(ctx, ex, ey, hx, hy, c, w);
    }
    rect(ctx, hx - 1, hy - 1, 3, 3, '#22160f');
    px(ctx, hx, hy, e.look.skin || PAL.skin);
  }
}

// Knocked flat on the ground, head to the side they were facing.
function drawFallen(e, cx, cy) {
  const carry = e === player && carrying();
  ctx.save();
  ctx.translate(Math.round(e.x) - cx, Math.round(e.y) - cy - 4);
  ctx.rotate(e.dir === 'left' ? -Math.PI / 2 : Math.PI / 2);
  ctx.drawImage(charSprite(e.look, 'down', 0, carry, false), -8, -12);
  ctx.restore();
}

// The dragon in flight as it's drawn this frame: its pose going through the deck, facing and wing frame.
function flightLook(f) {
  const pose = skyPose();
  const face = pose?.face || f.face || f.dir;
  if (pose) f.turn = null;
  const view = dragonView(f, face);
  return { pose, face, view, fr: flySet(f.dragon)[view][pose?.glide ? 1 : Math.floor(f.flap) % 4] };
}

// Where a passenger sits from the rider's seat, by which way the rider is seen.
const BACK_SEAT = { right: [-7, -1], left: [7, -1], down: [0, -7], up: [0, 7] };

// Dragon, rider, passenger and anything carried, about the dragon's body centre.
function paintFlight(g, { view, fr }) {
  g.drawImage(fr.under, -36 - FLY_PAD, -29 - FLY_PAD);
  const carry = carrying();
  if (carry) g.drawImage(heldImg(), fr.seat[0] - 42, fr.seat[1] - 52);
  // on anything but straight toward or away the rider is seen side on
  const side = view === 'right' || view.endsWith('e') ? 'right' : view === 'left' || view.endsWith('w') ? 'left' : view;
  const rider = charSprite(player.look, side, 0, carry);
  const back = riding(passenger) && charSprite(passenger.look, side, 0, false);
  const [bx, by] = BACK_SEAT[side];
  // flying away from the eye the one behind is the nearer, so drawn over the rider
  if (back && side !== 'up') g.drawImage(back, 0, 0, 16, 15, fr.seat[0] - 44 + bx, fr.seat[1] - 41 + by, 16, 15);
  const alpha = g.globalAlpha;
  if (unseen()) g.globalAlpha = alpha * shimmer();
  g.drawImage(rider, 0, 0, 16, 15, fr.seat[0] - 44, fr.seat[1] - 41, 16, 15);
  g.globalAlpha = alpha;
  if (back && side === 'up') g.drawImage(back, 0, 0, 16, 15, fr.seat[0] - 44 + bx, fr.seat[1] - 41 + by, 16, 15);
  if (fr.over) g.drawImage(fr.over, -36 - FLY_PAD, -29 - FLY_PAD);
}

function drawFlight(cx, cy) {
  const f = flight;
  const look = flightLook(f);
  const [ox, oy, rot] = loopPose(f);
  ctx.save();
  ctx.translate(Math.round(f.x + ox) - cx, Math.round(f.y - f.alt - flightBob(f) + oy) - 11 - cy);
  if (rot) ctx.rotate(rot);
  if (look.pose?.pitch) tiltNose(ctx, look.face, look.pose.pitch);
  paintFlight(ctx, look);
  ctx.restore();
}

function drawSky(cx, cy) {
  const a = flight ? (sky.shift ? 1 : clamp01(flight.alt / FLY_ALT)) : 0;
  if (!a) return;
  const P = 1.35;
  const spanX = viewW + 200;
  const spanY = viewH + 120;
  const list = clouds.map((c) => [
    c.img,
    ((((c.x - cx * P) % spanX) + spanX) % spanX) - 100,
    ((((c.y - cy * P) % spanY) + spanY) % spanY) - 60,
  ]);
  drawDeck(list, 0.5 * a, skyRain());
}

function drawTalkHint(n, cx, cy) {
  const x = Math.round(n.x) - cx;
  const y = Math.round(n.y) - cy - 28 + Math.round(Math.sin(time * 4));
  rect(ctx, x - 6, y, 13, 7, '#3a2414');
  rect(ctx, x - 5, y + 1, 11, 5, '#fff8e7');
  px(ctx, x, y + 7, '#3a2414');
  for (let i = 0; i < 3; i++) px(ctx, x - 3 + i * 3, y + 3, '#3a2414');
}

const EMOTE_ICONS = {
  exclaim: ['..#..', '..#..', '..#..', '.....', '..#..'],
  question: ['.###.', '...#.', '..#..', '.....', '..#..'],
  heart: ['.#.#.', '#####', '#####', '.###.', '..#..'],
  angry: ['.#.#.', '##.##', '.....', '##.##', '.#.#.'],
  note: ['..##.', '..#.#', '..#..', '###..', '##...'],
  smile: ['.#.#.', '.#.#.', '.....', '#...#', '.###.'],
  dots: ['.....', '.....', '#.#.#', '.....', '.....'],
  sad: ['..#..', '..#..', '.###.', '#####', '.###.'],
  zzz: ['#####', '...#.', '..#..', '.#...', '#####'],
};
const EMOTE_COLORS = { heart: '#d83a3a', angry: '#d83a3a', sad: '#3a7ad8', zzz: '#5a5ab0' };

function drawEmote(n, cx, cy, above = 30) {
  // an emote with no icon of its own shows the default "..."
  const icon = EMOTE_ICONS[n.emote] || EMOTE_ICONS.dots;
  const pop = Math.min(1, (1.8 - n.emoteT) * 8);
  const x = Math.round(n.x) - cx - 4;
  const y = Math.round(n.y - above - pop * 2 + Math.sin(time * 5)) - cy;
  const color = EMOTE_COLORS[n.emote] || '#3a2414';
  ctx.globalAlpha = Math.min(1, n.emoteT * 3);
  rect(ctx, x, y, 9, 9, '#3a2414');
  rect(ctx, x + 1, y + 1, 7, 7, '#fff8e7');
  px(ctx, x + 4, y + 9, '#3a2414');
  icon.forEach((row, j) => {
    for (let i = 0; i < 5; i++) if (row[i] === '#') px(ctx, x + 2 + i, y + 2 + j, color);
  });
  ctx.globalAlpha = 1;
}

function drawParticles(cx, cy, layer) {
  for (const p of particles) {
    if ((p.layer || 'world') !== layer || p.life < 0) continue;
    const t = p.life / p.max;
    if (p.type === 'smoke') {
      const r = 1 + t * 3;
      ctx.globalAlpha = 0.5 * (1 - t);
      ellipse(ctx, p.x - cx, p.y - cy, r, r, t < 0.3 ? '#dcd8d2' : '#b8b4b0');
    } else if (p.type === 'steam') {
      const r = 2 + t * 5;
      ctx.globalAlpha = 0.3 * Math.sin(t * Math.PI);
      ellipse(ctx, p.x - cx, p.y - cy, r, r * 0.8, '#f4fbff');
    } else if (p.type === 'plume') {
      const r = 3 + t * 10;
      ctx.globalAlpha = 0.5 * (1 - t);
      ellipse(ctx, p.x - cx, p.y - cy, r, r * 0.85, t < 0.2 ? '#8a7f80' : '#5e5759');
    } else if (p.type === 'ember') {
      ctx.globalAlpha = 1 - t;
      px(ctx, p.x - cx, p.y - cy, t < 0.5 ? '#ffe27a' : '#ff8a2a');
    } else if (p.type === 'dust') {
      const r = 1 + t * 3;
      ctx.globalAlpha = 0.6 * (1 - t);
      ellipse(ctx, p.x - cx, p.y - cy, r, r * 0.7, '#efe6cf');
    } else if (p.type === 'wake') {
      const r = 1 + t * 4;
      ctx.globalAlpha = 0.7 * (1 - t);
      ellipse(ctx, p.x - cx, p.y - cy, r, r * 0.5, PAL.foam);
    } else if (p.type === 'spark') {
      ctx.globalAlpha = 1 - t * t;
      const s = t < 0.3 ? 2 : 1;
      rect(ctx, Math.round(p.x - cx), Math.round(p.y - cy), s, s, t < 0.5 ? p.c : p.c2);
    } else if (p.type === 'plasma') {
      ctx.globalAlpha = 1 - t;
      const s = t < 0.4 ? 2 : 1;
      rect(ctx, Math.round(p.x - cx), Math.round(p.y - cy), s, s, (p.pal || PLASMA)[t < 0.4 ? 1 : 0]);
    } else if (p.type === 'shock') {
      const r = 4 + t * 24;
      ctx.globalAlpha = 0.35 * (1 - t);
      ellipse(ctx, p.x - cx, p.y - cy, r, r * 0.45, (p.pal || PLASMA)[0]);
    } else if (p.type === 'sparkle') {
      ctx.globalAlpha = 1 - t;
      const x = Math.round(p.x - cx);
      const y = Math.round(p.y - cy);
      px(ctx, x, y, '#ffffff');
      if (t < 0.5)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          px(ctx, x + dx, y + dy, '#fff27a');
    } else if (p.type === 'flash') {
      ctx.globalAlpha = 1 - t;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(glowSprite(26, p.c), Math.round(p.x - 26 - cx), Math.round(p.y - 26 - cy));
      ctx.globalCompositeOperation = 'source-over';
    } else if (p.type === 'drop') {
      ctx.globalAlpha = 1 - t * 0.6;
      const s = p.big && t < 0.7 ? 2 : 1;
      rect(ctx, Math.round(p.x - cx), Math.round(p.y - cy), s, s, t < 0.4 ? '#ffffff' : PAL.foam);
    } else if (p.type === 'stink') {
      ctx.globalAlpha = 0.6 * Math.sin(t * Math.PI);
      for (let k = 0; k < 4; k++)
        px(ctx, Math.round(p.x - cx + Math.sin(p.life * 5 + k * 0.9) * 2), Math.round(p.y - cy + k * 2), '#9ab04a');
    } else if (p.type === 'chip') {
      ctx.globalAlpha = 1 - t * t;
      rect(ctx, Math.round(p.x - cx), Math.round(p.y - cy), 2, 1, p.c);
    } else if (p.type === 'leaf') {
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      rect(ctx, Math.round(p.x - cx), Math.round(p.y - cy), 2, Math.sin(time * 6 + p.x) > 0 ? 2 : 1, p.c);
    } else if (p.type === 'icon') {
      ctx.globalAlpha = Math.min(1, (1 - t) * 2.5);
      ctx.drawImage(p.img, Math.round(p.x - p.img.width / 2 - cx), Math.round(p.y - p.img.height / 2 - cy));
    } else if (p.type === 'flake') {
      ctx.globalAlpha = 1 - t;
      const x = Math.round(p.x - cx);
      const y = Math.round(p.y - cy);
      px(ctx, x, y, '#ffffff');
      if (t < 0.6)
        for (const [dx, dy] of [
          [1, 1],
          [-1, -1],
          [1, -1],
          [-1, 1],
        ])
          px(ctx, x + dx, y + dy, p.pal[0]);
    } else if (p.type === 'ring') {
      const r = p.r + p.grow * t;
      ctx.globalAlpha = 0.8 * (1 - t);
      strokeRing(p.x - cx, p.y - cy, r, r * p.flat, p.pal[0], 1);
    } else if (p.type === 'gust') {
      ctx.globalAlpha = 0.7 * (1 - t);
      line(ctx, p.x - cx, p.y - cy, p.x - cx - p.dx * 6, p.y - cy - p.dy * 6, '#ffffff');
    } else if (p.type === 'mote') {
      ctx.globalAlpha = Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.sin(p.life * 17));
      const x = Math.round(p.x - cx);
      const y = Math.round(p.y - cy);
      px(ctx, x, y, p.c);
      if (t > 0.3 && t < 0.5)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          px(ctx, x + dx, y + dy, p.c);
    } else if (p.type === 'wind') {
      ctx.globalAlpha = 0.55 * Math.sin(t * Math.PI);
      line(ctx, p.x - cx, p.y - cy, p.x - cx - p.dx * 12, p.y - cy - p.dy * 12, '#ffffff');
    } else {
      ctx.globalAlpha = 0.6 * (1 - t);
      rect(ctx, p.x - cx, p.y - cy, 2, 2, '#ffffff');
    }
  }
  ctx.globalAlpha = 1;
}

// ---------- touch screens ----------

// With no keyboard, a tap on the world does what SPACE does, a press on a tool's slot what F does, and the buttons
// stand in for their letter keys. Hints that name a key are reworded to match. Prompts for SHIFT, G, R and X go, as
// the action buttons at the bottom right come and go with them and say the same.
const touchScreen = matchMedia('(hover: none) and (pointer: coarse)');
const KEY_BUTTONS = {
  B: 'backpack',
  C: 'craft',
  E: 'equipments',
  H: 'hints',
  J: 'journal',
  L: 'fish log',
  M: 'map',
  P: 'sound',
};
const PROMPT_KEY = /^((?:SPACE|SHIFT|ENTER|[A-Z]|\d+)(?:\s*(?:\+|or)\s*(?:SPACE|SHIFT|ENTER|[A-Z]))*) {2,}(.+)$/;
const NO_TOUCH_KEY = /SHIFT|^[GRX]$/;
// `word` capitalised if the `p` of the "Press" it replaces was.
const likeCase = (p, word) => (p === p.toUpperCase() ? cap(word) : word);
const TOUCH_WORDS = [
  [/\b([Hh])old Shift for full sail\b/g, '$1old FULL SAIL'],
  [/\b([Ll])et go of F\b/g, '$1et go'],
  [/\b([Hh]old|[Tt]ap) F\b/g, '$1 the tool'],
  [/\b([Pp])ress F\b/g, (m, p) => likeCase(p, 'tap the tool')],
  [/\bthen F to\b/g, 'then tap it to'],
  [/,? and F again\b/g, ' and again'],
  [/\b([Pp])ress SPACE\b/g, (m, p) => likeCase(p, 'tap')],
  [/\bwith SPACE\b/g, 'with a tap'],
  [/\b([Pp])ress ENTER\b/g, (m, p) => likeCase(p, 'use the chat')],
  [/\b([Pp])ress ([A-Z])\b/g, (m, p, k) => (KEY_BUTTONS[k] ? likeCase(p, `tap the ${KEY_BUTTONS[k]} button`) : m)],
  [/(^|[.!?] )([A-Z]) opens\b/g, (m, s, k) => (KEY_BUTTONS[k] ? `${s}The ${KEY_BUTTONS[k]} button opens` : m)],
  [/ \([A-Z/]\)/g, ''],
];

// Text for the player to read, as it should read on a touch screen.
function touchWords(text) {
  if (!touchScreen.matches) return text;
  const worded = TOUCH_WORDS.reduce((t, [re, to]) => t.replace(re, to), text);
  return worded
    .split(/(?<=[.!?])\s+/)
    .filter((s) => !/\bshift\b/i.test(s))
    .join(' ');
}

// A prompt is `KEY  action` parts strung together with dots; each loses its key, or goes if it has no stand-in.
function touchPrompt(text) {
  if (!touchScreen.matches) return text;
  return text
    .split(/\s+·\s+/)
    .flatMap((part) => {
      const m = part.match(PROMPT_KEY);
      if (m && m[1] === 'SHIFT + SPACE') return [`Hold RUN, then tap, to ${m[2][0].toLowerCase()}${m[2].slice(1)}`];
      if (m && NO_TOUCH_KEY.test(m[1])) return [];
      const words = touchWords(m ? m[2] : part);
      return words ? [words] : [];
    })
    .join('   ·   ');
}

if (touchScreen.matches) chatInput.placeholder = 'Tap here to chat';

let promptText = null;
// On by default, but not on a touch screen, where the action buttons already show what can be done.
let hintsOn = !touchScreen.matches;

// `text`, and T to pat the dragon beside the player, or else pet a small critter, if there is one.
function withPat(text) {
  const d = nearPet();
  const c = !d && nearCritter();
  return [text, d ? `T  Pat ${d.name}` : c && `T  Pet the ${WILD[c.kind].name}`].filter(Boolean).join('   ·   ');
}

function patNear() {
  const d = nearPet();
  if (d) return patDragon(d);
  const c = nearCritter();
  if (c) petCritter(c);
}

// A new hint swaps straight in; a hint going away keeps its words while it fades out, rather than emptying first.
function setPrompt(text) {
  if (text === promptText) return;
  promptText = text;
  const words = touchPrompt(text);
  if (words) promptEl.textContent = words;
  promptEl.classList.toggle('show', !!words && hintsOn);
}

// The world from above, drawn under the clouds; underwater drawDeep stands in for it.
function drawWorld(cx, cy) {
  ctx.fillStyle = PAL.ocean;
  ctx.fillRect(0, 0, viewW, viewH);
  drawGround(ctx, cx, cy, viewW, viewH);
  drawAnimatedTiles(cx, cy);
  drawPlots(cx, cy);
  drawRapids(cx, cy);
  drawWhirlpool(cx, cy);
  drawParticles(cx, cy, 'water');
  drawMarks(cx, cy);
  drawSeaUnder(cx, cy);
  drawShootingLine(cx, cy);

  const visible = objects.filter(
    (o) => !o.hidden && o.x > cx - 90 && o.x < cx + viewW + 90 && o.y > cy - 10 && o.y < cy + viewH + 120,
  );
  const walkers = entities.filter((e) => !e.flying && !riding(e));
  for (const o of visible) if (SPR[o.key].flat) drawObject(o, cx, cy);
  for (const o of visible) {
    const sh = SPR[o.key].shadow;
    if (sh) drawShadow(o.x - cx, o.y - cy, sh.rx, sh.ry);
  }
  for (const e of walkers) {
    if (e.swimming) continue;
    const k = jumpLift(e) / JUMP_HEIGHT;
    drawShadow(Math.round(e.x) - cx, Math.round(e.y) - cy, 5 - k * 2, 2 - k * 0.5);
  }
  if (hop && !hop.climb) drawShadow(Math.round(player.x) - cx, Math.round(player.y) - cy, 5, 2);
  if (flight && !aloft()) drawGroundShade(cx, cy);
  // a baby tagging along on the wing goes up through the clouds with the dragon, so it's drawn over them
  const skyBaby = flight && skyFade() && follower && follower.flying && babyShown(follower) ? follower : null;
  const shownDragons = dragons.filter((d) => d !== skyBaby && babyShown(d) && onScreen(d.x, d.y, cx, cy, 80));
  const highDragons = shownDragons.filter((d) => babyLift(d) > 20);
  for (const d of shownDragons) {
    const k = Math.min(1, babyLift(d) / 50);
    const s = 3 * (d.stage === GROWN ? 1 : DRAGON_SCALES[d.stage]);
    drawShadow(Math.round(d.x) - cx, Math.round(d.y) - cy, (6 - k * 2) * s, (2 - k * 0.5) * s, 0.22 - k * 0.06);
  }

  const flock = sheep.filter((s) => s.x > cx - 20 && s.x < cx + viewW + 20 && s.y > cy - 10 && s.y < cy + viewH + 30);
  for (const s of flock) drawShadow(Math.round(s.x) - cx, Math.round(s.y) - cy, 8, 2);

  const dragonItems = shownDragons
    .filter((d) => !highDragons.includes(d))
    .map((d) => ({ y: d.y, draw: () => drawBaby(d, cx, cy) }));
  const sheepItems = flock.map((s) => ({ y: s.y, draw: () => drawSheep(s, cx, cy) }));
  const dropItems = drops
    .filter((d) => onScreen(d.x, d.y, cx, cy, 20))
    .map((d) => ({ y: d.y - 2, draw: () => drawDrop(d, cx, cy) }));
  const dogItems =
    dog.state !== 'carried' && !indoors && onScreen(dog.x, dog.y, cx, cy, 20)
      ? [{ y: dog.y, draw: () => drawDog(cx, cy) }]
      : [];
  const henItems = indoors
    ? []
    : hens.filter((h) => onScreen(h.x, h.y, cx, cy, 20)).map((h) => ({ y: h.y, draw: () => drawHen(h, cx, cy) }));
  const list = visible
    .filter((o) => !SPR[o.key].flat)
    .concat(
      walkers,
      seaSprites(cx, cy),
      pirateSprites(cx, cy),
      dragonItems,
      sheepItems,
      dropItems,
      dogItems,
      henItems,
      wildItems(cx, cy),
      cropItems(cx, cy),
      stewItems(cx, cy),
    )
    .sort((a, b) => (a.sortY ?? a.y) - (b.sortY ?? b.y));
  for (const it of list) {
    if (it.draw) it.draw();
    else if (it.isEntity)
      drawEntity(
        it,
        cx,
        cy,
        it.jumpT >= 0 ? Math.round(jumpLift(it)) : it.danceT > 0 ? Math.round(Math.abs(Math.sin(time * 10)) * 4) : 0,
      );
    else drawObject(it, cx, cy);
  }
  drawFestival(cx, cy);

  drawParticles(cx, cy, 'world');
  drawBurning(cx, cy);
  drawGrapple(cx, cy);

  if (hop) {
    const lift = hop.climb
      ? 0
      : hop.lift0 + (hop.lift1 - hop.lift0) * hop.t + Math.sin(hop.t * Math.PI) * (hop.arc ?? 16);
    player.frame = hop.climb ? climbFeet(climbPhase(hop.t, hop.moves)) : 1;
    drawEntity(player, cx, cy, lift);
  }
  for (const d of highDragons) drawBaby(d, cx, cy);
  drawSeaSky(cx, cy);
  return { visible, flock, skyBaby };
}

function render() {
  if (!started) {
    drawTitle(time);
    screenCtx.drawImage(buffer, 0, 0, viewW, viewH, 0, 0, viewW * zoom * dpr, viewH * zoom * dpr);
    return;
  }
  const [sx, sy] = rushShake();
  const camX = Math.round(cam.x) + sx;
  const camY = Math.round(cam.y) + sy;
  // the world below is drawn shrunk away when the dragon is high over it; everything from the clouds up isn't
  let [cx, cy] = beginWorldView(camX, camY);
  const { visible, flock, skyBaby } = deep.on ? drawDeep(cx, cy) : drawWorld(cx, cy);
  endWorldView();
  [cx, cy] = [camX, camY];
  drawSkyLayer(cx, cy);
  drawBirds(cx, cy);
  drawRainbowTrails(cx, cy);
  inSkyPose(cx, cy, () => {
    if (skyBaby) drawBaby(skyBaby, cx, cy);
    if (flight) drawFlight(cx, cy);
    if (flight && clutched) drawClutched(cx, cy);
  });
  drawSkyHigh(cx, cy);
  drawRushLines();
  drawFireballs(cx, cy);
  drawPirateAim(cx, cy);
  drawArrows(cx, cy);
  drawPirateArrows(cx, cy);
  drawDrawMeter(cx, cy);
  drawCooking(cx, cy);
  drawSkyHint(cx, cy);
  drawSky(cx, cy);
  drawParticles(cx, cy, 'sky');
  drawWeather(cx, cy);
  drawNight(cx, cy, visible);
  if (!aloft() && !deep.on) {
    const [wx, wy] = beginWorldView(camX, camY);
    drawCurrents(wx, wy);
    drawLights(wx, wy, visible);
    drawTorBolts(wx, wy);
    endWorldView();
  }
  drawLightning();
  drawDeepHud();
  if (indoors) maskRoom(cx, cy);
  // the dev console's debug overlay (js/dev.js, with ?dev)
  if (window.devDraw) window.devDraw(cx, cy);

  for (const n of npcs) {
    const aboard = riding(n);
    const seen = aboard || (sameSpace(n) && !aloft() && !deep.on && worldScale() === 1);
    if (n.bubble) n.bubble.hidden = !seen;
    if (!seen) continue;
    const [hx, hy] = aboard ? passengerHead() : [n.x, n.y - 24];
    if (n.talkT > 0) {
      n.bubble.style.left = `${(Math.round(hx) - cx) * zoom}px`;
      n.bubble.style.top = `${(Math.round(hy) - cy) * zoom}px`;
    } else if (n.emoteT > 0) {
      drawEmote(n, cx, cy, aboard ? n.y - hy - 6 : 30);
    } else if (!player.flying && !unseen() && Math.hypot(player.x - n.x, player.y - n.y) < 36) {
      drawTalkHint(n, cx, cy);
    }
  }
  drawSphinxBubble(cx, cy);
  drawPirateTalk(cx, cy);
  for (const d of dragons) {
    if (d.emoteT <= 0 || (flight && flight.dragon === d) || aloft() || deep.on) continue;
    const h =
      d.stage === GROWN
        ? d.perched
          ? 44 + (d.obj.lift || 0) - DRAGON_POSES[d.obj.pose || 'stand'].sink * 2
          : 52
        : SPR.babyDragon[d.species][d.stage].top + 4;
    drawEmote(d, cx, cy, h + babyLift(d));
  }
  for (const s of flock) if (s.emoteT > 0 && !aloft()) drawEmote(s, cx, cy, 24);
  if (!indoors && !aloft() && !deep.on)
    for (const a of animals)
      if (a.emoteT > 0 && alive(a)) drawEmote(a, cx, cy, SPR.wild[a.look][a.dir][0].height + 4 + a.lift);
  if (dog.emoteT > 0 && dog.state !== 'carried' && !indoors && !aloft() && !deep.on) drawEmote(dog, cx, cy, 20);
  if (playerSayT > 0) {
    const [hx, hy] = playerHead();
    playerBubble.style.left = `${(Math.round(hx) - cx) * zoom}px`;
    playerBubble.style.top = `${(Math.round(hy) - cy) * zoom}px`;
  }

  if (deep.on) {
    setPrompt(deepPrompt());
  } else if (player.seat) {
    setPrompt(seatPrompt());
  } else if (flight && flight.mode === 'fly' && sky.shift) {
    setPrompt(sky.shift.up ? 'Climbing up through the clouds...' : 'Dropping down through the clouds...');
  } else if (flight && flight.mode === 'fly') {
    const space = aloft()
      ? skySpacePrompt()
      : pirateFlightPrompt()
        ? pirateFlightPrompt()
        : wreckBelow()
          ? 'SPACE  Jump off and dive for the wreck'
          : swoopable(flight)
            ? `SPACE  ${swoopLabel(flight)}`
            : landingSpot()
              ? 'SPACE  Land'
              : overWater(flight)
                ? 'SPACE  Splash dive'
                : 'Find open ground to land';
    const up = aloft() ? '' : canRise() ? '  ·  U  Fly up above the clouds' : '';
    const egg = (carried && !overCrater() ? '  ·  Fly over the volcano to drop the egg in' : '') + up;
    const breath =
      BREATH === 'lightning'
        ? flight.charge == null
          ? 'F  Beam (hold to charge)'
          : flight.charge < 1
            ? 'Charging...   ·   Let go of F to strike'
            : 'Full charge! Let go of F for a storm'
        : flight.charge == null
          ? 'F  Beam (hold to charge)'
          : flight.charge < 1
            ? 'Charging...   ·   Let go of F to fire'
            : 'Full charge! Let go of F for a beam';
    setPrompt(
      `${overCrater() ? 'SPACE  Drop the egg into the volcano' : space}  ·  ${breath}  ·  R  Loop  ·  SHIFT  Boost${egg}`,
    );
  } else if (player.downT > 0) {
    setPrompt("Bitten! You can't move until the venom wears off...");
  } else if (plunder) {
    setPrompt(plunderPrompt());
  } else if (sail && player.fishing) {
    setPrompt(toolHint());
  } else if (sail) {
    const shore =
      [shipSpaceHint(), diveAct() && `U  ${diveAct()[0]}`].filter(Boolean).join('   ·   ') ||
      'Sail close to land to go ashore';
    const rod = toolHint();
    const fish =
      !rod && follower && follower.stage < GROWN && has('rod')
        ? `   ·   Stop the ship and fish to feed ${follower.name}`
        : '';
    setPrompt(`${shore}   ·   SHIFT  Full sail${bellHint()}${rod ? `   ·   ${rod}` : ''}${fish}`);
  } else if (player.fishing) {
    setPrompt(toolHint());
  } else if (landedChestNear()) {
    setPrompt("SPACE  Open the pirates' chest");
  } else if (nearMount() === 'ship' && !treasureFirst()) {
    setPrompt(`SPACE  Board the ship${diveHint()}`);
  } else if (swimAct()) {
    setPrompt(`SPACE  ${swimAct()[0]}${diveHint()}${pal.surf ? '   ·   SHIFT  Full speed' : ''}`);
  } else if (feedTarget()) {
    setPrompt(withPat(`SPACE  Feed the ${itemName(carriedOut())} to ${feedTarget().name}   ·   ${toolHint()}`));
  } else if (roostLeave()) {
    setPrompt(`SPACE  Leave ${roostLeave().name} at the roost`);
  } else if (roostFull()) {
    setPrompt(`The roost holds two dragons. Say "follow me" by one to make room for ${follower.name}`);
  } else if (nurseryLeave()) {
    setPrompt(`SPACE  Leave ${nurseryLeave().name} at the nursery`);
  } else if (carried && nearPool()) {
    setPrompt('SPACE or F  Throw the egg into the lava');
  } else if (nearEgg() && !(nearBed() && sleepy())) {
    setPrompt(`SPACE  Pick up the ${DRAGON_SPECIES[nearEgg().species].name} egg`);
  } else if (nearTorEgg()) {
    setPrompt('SPACE  Touch the egg');
  } else if (nearRodSocket()) {
    setPrompt(rodSocketPrompt());
  } else if (treasureFirst()) {
    setPrompt(treasurePrompt());
  } else if (nearMount()) {
    setPrompt(withPat(mountPrompt(nearMount())));
  } else if (roostSite()) {
    setPrompt(roostPrompt());
  } else if (nurserySite()) {
    setPrompt(nurseryPrompt());
  } else if (nearRuneStone()) {
    setPrompt('SPACE  Touch the rune stone');
  } else if (nearCarving()) {
    setPrompt('SPACE  Read the carving');
  } else if (nearLookout()) {
    setPrompt("SPACE  Read what's scratched on the post");
  } else if (nearSphinx()) {
    setPrompt(sphinxPrompt());
  } else if (nearTreasure()) {
    setPrompt(treasurePrompt());
  } else if (nearLadder()) {
    setPrompt(ladderPrompt(nearLadder()));
  } else if (ladderCliff() && placeLabel('ladder')) {
    setPrompt(`F  ${placeLabel('ladder')}`);
  } else if (nearCache()) {
    setPrompt('SPACE  Reach into the cairn');
  } else if (burnTarget()) {
    setPrompt(
      primary() === 'torch'
        ? 'F  Set the brambles alight with your torch'
        : `${slotKey('torch')}  Ready your torch, then F to set the brambles alight${toolHint() ? `   ·   ${toolHint()}` : ''}`,
    );
  } else if (meltTarget()) {
    setPrompt(
      primary() === 'torch'
        ? 'F  Melt the ice with your torch'
        : `${slotKey('torch')}  Ready your torch, then F to melt the ice`,
    );
  } else if (iceBlocking()) {
    const ready = primary() === 'torch' ? 'F' : slotKey('torch');
    setPrompt(
      has('torch')
        ? `Solid ice, far too thick to break   ·   ${ready}  ${ready === 'F' ? 'Light your torch to melt it' : 'Ready your torch, then F to light it'}`
        : 'Solid ice, far too thick to break. A torch might melt it',
    );
  } else if (nearBackpack()) {
    setPrompt('SPACE  Pick up your backpack');
  } else if (nearHomeBelt()) {
    setPrompt('SPACE  Pick up the tool belt');
  } else if (nearStew()) {
    setPrompt('SPACE  Take the bowl of stew');
  } else if (nearStool()) {
    setPrompt('SPACE  Sit on the stool');
  } else if (nearBed()) {
    const hut = indoors === ROOMS.hut;
    setPrompt(
      sleepy()
        ? hut
          ? "SPACE  Sleep over at the hermit's until morning"
          : 'SPACE  Sleep until morning'
        : hut
          ? "SPACE  Nap at the hermit's until nightfall"
          : 'SPACE  Nap until nightfall',
    );
  } else if (nearTent()) {
    const pack = primary() === 'tent' && tentNear() ? '   ·   F  Pack up the tent' : '';
    setPrompt(`SPACE  ${isNight() ? 'Sleep in the tent until morning' : 'Nap in the tent until nightfall'}${pack}`);
  } else if (inHotSpring()) {
    setPrompt('SPACE  Chill in the hot spring for 2 hours');
  } else if (nearChest()) {
    setPrompt(nearChest().room === 'hut' ? "SPACE  Open the hermit's chest" : 'SPACE  Open the chest');
  } else if (nearWallMap()) {
    setPrompt('SPACE  Take the map');
  } else if (nearGlowcap()) {
    setPrompt('SPACE  Pick the glowcap');
  } else if (ripePlot()) {
    setPrompt(ripeHint(ripePlot()));
  } else if (nearDrop()) {
    const pile = pileNear();
    const { item, drops: ds } = pile.find((p) => p.item === nearDrop().item) || {
      item: nearDrop().item,
      drops: [nearDrop()],
    };
    const what =
      ds.length > 1
        ? `${ds.length} ${ITEMS[item].plural || ITEMS[item].name.toLowerCase()}`
        : ITEMS[item].name.toLowerCase();
    setPrompt(
      pile.length > 1
        ? 'SPACE  Pick from the pile'
        : bagFull(item)
          ? 'Your backpack is full. Take something out (B) and drop it (X) first'
          : `SPACE  Pick up the ${what}`,
    );
  } else if (dogFirst()) {
    setPrompt(dog.state === 'lost' ? `SPACE  Pick up ${dogName()}` : 'SPACE  Pet Fred');
  } else if (dog.state === 'carried' && nearNpc() === dogOwner) {
    setPrompt('SPACE  Give Fred back');
  } else if (signFirst()) {
    setPrompt(`SPACE  See what ${SHOPS[nearSign().shop].who} ${coinShown() ? 'makes and sells' : 'makes'}`);
  } else if (bagHint()) {
    setPrompt(`E  Open your equipments to ${bagHint()}`);
  } else if (doorAhead()) {
    setPrompt(`SPACE  Go into ${ROOMS[doorAhead().room].name}`);
  } else if (!nearNpc() && ledgeDrop()) {
    setPrompt('SPACE  Hop down the ledge');
  } else if (!nearNpc() && faceClimb()) {
    setPrompt('SPACE  Climb up the rock');
  } else if (!nearNpc() && fenceHopSpot()) {
    const tool = toolHint();
    setPrompt(
      !fenceHopSpot().log
        ? 'SPACE  Hop over the fence'
        : `${player.running ? 'SPACE  Leap the log!' : 'SHIFT + SPACE  Take a run at it and leap'}${tool ? `   ·   ${tool}` : ''}`,
    );
  } else if (!nearNpc() && nearSheep()) {
    const tool = toolHint();
    setPrompt(
      `${inPen(nearSheep()) ? 'SPACE  Pet the sheep' : 'SPACE  Pet the sheep   ·   Walk at it to shoo it toward the pen'}${tool ? `   ·   ${tool}` : ''}`,
    );
  } else if (carriedOut()) {
    const more = touchScreen.matches
      ? []
      : [packSlots.filter(Boolean).length > 1 && 'TAB  Hold the next thing', 'B  Put it away'];
    setPrompt(withPat([toolHint(), ...more].filter(Boolean).join('   ·   ')));
  } else if (toolHint() || takeHint()) {
    setPrompt(withPat([toolHint(), takeHint()].filter(Boolean).join('   ·   ')));
  } else if (player.swimming) {
    setPrompt(swimHint());
  } else if (carried) {
    setPrompt("Carry the egg up through the fire mountain's cave and throw it into the lava   ·   F  Set it down");
  } else if (dog.state === 'carried') {
    setPrompt(`Carry ${dogName()} home${dog.asked ? ' to the girl in the village' : ''}`);
  } else if (eggs.some((e) => e.state === 'warming' && Math.hypot(player.x - e.x, player.y - e.y) < 70)) {
    setPrompt('The egg is warming up...');
  } else {
    setPrompt(withPat(''));
  }

  if (fade) {
    // a long fade (sleeping) stays black for a while in the middle
    const len = fade.len || FADE;
    const hold = fade.len ? 1.6 : 1;
    ctx.globalAlpha = Math.max(0, Math.min(1, hold * (1 - Math.abs(fade.t - len) / len)));
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.globalAlpha = 1;
  }
  const s = zoom * dpr;
  screenCtx.drawImage(buffer, 0, 0, viewW, viewH, 0, 0, viewW * s, viewH * s);
}

// ---------- setup ----------

function resize() {
  dpr = window.devicePixelRatio || 1;
  baseZoom = Math.max(2, Math.round(window.innerHeight / 300));
  flyZoom = Math.max(1.5, baseZoom - 1);
  screenCanvas.width = Math.round(window.innerWidth * dpr);
  screenCanvas.height = Math.round(window.innerHeight * dpr);
  screenCanvas.style.width = `${window.innerWidth}px`;
  screenCanvas.style.height = `${window.innerHeight}px`;
  buffer.width = Math.ceil(window.innerWidth / flyZoom) + 1;
  buffer.height = Math.ceil(window.innerHeight / flyZoom) + 1;
  ctx.imageSmoothingEnabled = false;
  screenCtx.imageSmoothingEnabled = false;
  zoom = zoomTarget();
  applyView();
  updateCamera(0, true);
  fitHud();
}

// Turning a phone or tablet can change the button size; the pixel art is blown up again to match.
function fitHud() {
  const art = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hud-art')) || 36;
  const pixel = art < 36 ? dpr : 1;
  if (art === hudArt && pixel === hudPixel) return;
  hudArt = art;
  hudPixel = pixel;
  for (const btn of document.querySelectorAll('[data-icon]')) toggleIcon(btn, btn.dataset.icon);
  const bagImg = bagBtn.querySelector('img');
  if (bagImg.src) bagImg.style.width = `${iconOf('backpack').width * hudScale(iconOf('backpack'))}px`;
  renderInventory();
}

// Held down, these keep stepping, a little slower than the keyboard repeats.
const PICK_KEYS = { Tab: (e) => (trayOpen ? cycleCarried : cycleSelection)(e.shiftKey ? -1 : 1) };
const PICK_REPEAT_MS = 140;
let pickRepeatAt = 0;
const BLOCKED_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

const soundBtn = document.getElementById('sound');

// `scale`, if given, stays fixed; otherwise the art follows the button size.
function toggleIcon(btn, key, scale) {
  btn.dataset.icon = key;
  if (scale) btn.dataset.iconScale = scale;
  const img = btn.querySelector('img');
  img.src = iconUrls[`ui-${key}`] ||= SPR.ui[key].toDataURL();
  img.style.width = `${SPR.ui[key].width * (+btn.dataset.iconScale || hudScale(SPR.ui[key]))}px`;
}

// The menu down the right folds away behind its top button (O). While folded, that button bumps for whatever
// inside it wants noticing.
const menuBtn = document.getElementById('menu-btn');
const menuItems = document.getElementById('menu-items');
let menuFolded = localStorage.getItem('hw-menu-folded') === '1';

function renderMenu() {
  menuItems.hidden = menuFolded;
  menuBtn.setAttribute('aria-expanded', String(!menuFolded));
  menuBtn.setAttribute('aria-label', menuFolded ? 'Open the menu' : 'Fold the menu away');
}

function toggleMenu() {
  menuFolded = !menuFolded;
  localStorage.setItem('hw-menu-folded', menuFolded ? '1' : '0');
  renderMenu();
  Sfx.drop();
}

function flashMenu() {
  if (!menuFolded) return;
  menuBtn.classList.remove('bump');
  void menuBtn.offsetWidth;
  menuBtn.classList.add('bump');
}

menuBtn.addEventListener('click', () => {
  toggleMenu();
  menuBtn.blur();
});
renderMenu();

function toggleSound() {
  Sfx.init();
  const muted = Sfx.toggleMute();
  toggleIcon(soundBtn, muted ? 'soundOff' : 'soundOn');
  soundBtn.setAttribute('aria-pressed', String(!muted));
}

soundBtn.addEventListener('click', () => {
  toggleSound();
  soundBtn.blur();
});

const hintsBtn = document.getElementById('hints');
hintsBtn.setAttribute('aria-pressed', String(hintsOn));
// a touch screen has the action buttons instead, so no hints and no button for them
hintsBtn.hidden = touchScreen.matches;

function toggleHints() {
  hintsOn = !hintsOn;
  hintsBtn.setAttribute('aria-pressed', String(hintsOn));
  promptEl.classList.toggle('show', !!touchPrompt(promptText || '') && hintsOn);
}

const autoPickBtn = document.getElementById('autopick');

function toggleAutoPick() {
  autoPick = !autoPick;
  autoPickBtn.setAttribute('aria-pressed', String(autoPick));
  try {
    localStorage.setItem('hw-autopick', autoPick ? '1' : '0');
  } catch (e) {
    /* storage unavailable */
  }
  toast('AUTO PICK UP', autoPick ? 'On: walk over things to pick them up' : 'Off: press SPACE to pick things up', true);
}

autoPickBtn.setAttribute('aria-pressed', String(autoPick));
autoPickBtn.addEventListener('click', () => {
  toggleAutoPick();
  autoPickBtn.blur();
});

toggleIcon(hintsBtn, 'hints');
toggleIcon(autoPickBtn, 'autoPick');
toggleIcon(soundBtn, 'soundOn');
toggleIcon(equipBtn, 'equip');
toggleIcon(journalBtn, 'journal');
toggleIcon(mapBtn, 'map');
toggleIcon(fishLogBtn, 'fishLog');
toggleIcon(dragonLogBtn, 'dragonLog');
toggleIcon(menuBtn, 'menu');
toggleIcon(hotbarFold, 'fold', 2);

hintsBtn.addEventListener('click', () => {
  toggleHints();
  hintsBtn.blur();
});
window.addEventListener('pointerdown', () => Sfx.init());

window.addEventListener('keydown', (e) => {
  Sfx.init();
  if (
    !started ||
    naming ||
    mapOpen ||
    journalOpen ||
    fishLogOpen ||
    dragonLogOpen ||
    tradeOpen ||
    chestOpen ||
    tinkerOpen ||
    bagOpen ||
    noteOpen ||
    pileOpen ||
    dyePickOpen ||
    (flight && flight.warp) ||
    document.activeElement === chatInput
  )
    return;
  if (
    (hotbarEl.contains(document.activeElement) || packEl.contains(document.activeElement)) &&
    ['Enter', 'NumpadEnter', 'Space'].includes(e.code)
  )
    return;
  if (e.code === 'Enter' || e.code === 'NumpadEnter') {
    e.preventDefault();
    chatInput.focus();
    return;
  }
  if (BLOCKED_KEYS.has(e.code)) e.preventDefault();
  const cycle = PICK_KEYS[e.code];
  if (cycle) {
    e.preventDefault();
    const now = performance.now();
    if (!e.repeat || now - pickRepeatAt >= PICK_REPEAT_MS) {
      pickRepeatAt = now;
      cycle(e);
    }
  }
  if (!e.repeat) pressKey(e.code, e.shiftKey);
  keys.add(e.code);
});

// What a key does going down, from the keyboard or from a touch screen's action buttons.
function pressKey(code, shift) {
  if (deep.on && /^(KeyF|KeyT|KeyR|KeyX|KeyG|KeyC|Digit\d)$/.test(code)) return;
  if (code === 'Space') action();
  if (code === 'KeyF') {
    if (flight) chargeBreath();
    else if (carried) setDownEgg();
    else if (ladderKey()) return;
    // food carried out of the pack is eaten, and SHIFT+F throws one instead (to a dragon, say); anything else is thrown
    else if (carriedOut() && EDIBLE[carriedOut()]) shift ? throwItem(carriedOut()) : eatCarried(carriedOut());
    else if (carriedOut()) throwItem(carriedOut(), shift);
    else useTool();
  }
  if (code === 'KeyT' && !hop && !fade && !(player.downT > 0)) patNear();
  if (code === 'KeyR') loopTrick();
  if (code === 'KeyU') {
    if (deep.on) swimUp();
    else if (diveAct()) diveAct()[1]();
    else toggleAloft();
  }
  if (code === 'KeyP') toggleSound();
  if (code === 'KeyH') toggleHints();
  if (code === 'Slash') toggleAutoPick();
  if (code === 'KeyM') toggleMap(true);
  if (code === 'KeyJ') toggleJournal(true);
  if (code === 'KeyE') toggleBag(true);
  if (code === 'KeyI') toggleVeil();
  if (code === 'KeyB' && canLowerBell()) lowerBell();
  else if (code === 'KeyB' && has('backpack')) toggleTray();
  if (code === 'KeyL') toggleFishLog(true);
  if (code === 'KeyN') nextLure();
  if (code === 'KeyK' && dragons.length) toggleDragonLog(true);
  if (code === 'KeyC') toggleTinker(true);
  if (code === 'KeyX') {
    const id = carriedOut();
    if (id) dropItem(id);
  }
  if (code === 'KeyG') takeBack();
  if (code === 'KeyO') toggleMenu();
  if (code === 'KeyQ' && hotbar.length > 1) toggleToolsFold();
  if (/^Digit\d$/.test(code)) pickTool(+code[5] || 10);
}

// And letting go: F charges, draws and winds up while held.
function releaseKey(code) {
  keys.delete(code);
  if (code === 'KeyF') {
    releaseBreath();
    loose();
    releaseCast();
  }
}

chatInput.addEventListener('focus', () => keys.clear());
chatInput.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  chatInput.value = '';
  chatInput.blur();
});
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (text) say(text);
  chatInput.value = '';
  chatInput.blur();
});
window.addEventListener('keyup', (e) => releaseKey(e.code));
window.addEventListener('blur', () => {
  keys.clear();
  player.nock = player.windup = null;
  touchBoost = false;
  endStick();
});
window.addEventListener('resize', resize);

// ---------- touch controls ----------

// Touch screens have no keys, so along the bottom right, beside the chat button, there's a button for every key that
// would do something right now: RUN, standing in for SHIFT, and whatever else the player could do where they are.
// With the joystick on, a thumb anywhere on the world steers.
const actionsEl = document.getElementById('actions');
const runBtn = document.getElementById('act-run');
const chatBtn = document.getElementById('chat-btn');
const stickBtn = document.getElementById('stick-btn');
const stickEl = document.getElementById('stick');
const stickKnob = stickEl.querySelector('i');
const STICK_R = 40;
let stickOn = localStorage.getItem('hw-stick') !== '0';
let actionsShown = '';

// The key a prompt names, as pressed: its code and whether with SHIFT. SHIFT on its own is the RUN button's.
const ACT_KEYS = {
  SPACE: ['Space'],
  'SPACE or F': ['Space'],
  F: ['KeyF'],
  E: ['KeyE'],
  R: ['KeyR'],
  T: ['KeyT'],
  U: ['KeyU'],
  B: ['KeyB'],
  'SHIFT+F': ['KeyF', true],
  G: ['KeyG'],
  X: ['KeyX'],
  ENTER: ['Enter'],
};
// A button's name is the verb of what it does, and the little word after it, or after "it", if there is one: "Climb
// up the ladder" is CLIMB UP, "Take it down" TAKE DOWN. These read better by another name.
const ACT_NAMES = [
  [/^Ride\b/, 'MOUNT'],
  [/^Put the saddle\b/, 'SADDLE'],
  [/^See what\b/, 'SHOP'],
  [/^Splash dive\b/, 'DIVE'],
  [/^Open your equipments\b/, 'GEAR'],
  [/alight\b|^Light your torch\b/, 'BURN'],
  [/^Pick from\b/, 'PICK UP'],
  [/^Throw all\b/, 'THROW ALL'],
  [/^Sleep\b/, 'SLEEP'],
  [/^Let go\b/, 'LET GO'],
  [/^Toss a fish\b/, 'FEED'],
  [/^Prise open\b/, 'OPEN'],
  [/^Reach into\b/, 'TAKE'],
];
const ACT_PARTICLES = new Set(['up', 'down', 'in', 'into', 'out', 'over', 'on', 'off', 'back', 'ashore', 'again']);

function actName(label) {
  const named = ACT_NAMES.find(([re]) => re.test(label));
  if (named) return named[1];
  const [verb, ...rest] = label
    .replace(/\(.*?\)|[!.,]/g, '')
    .trim()
    .split(/\s+/);
  const next = rest[0] === 'it' ? rest[1] : rest[0];
  return (ACT_PARTICLES.has(next) ? `${verb} ${next}` : verb).toUpperCase();
}

// In the saddle the buttons hold still, whatever the dragon is over or doing: SPACE for what it does here, F the breath
// and R the loop, each greyed out while it can't be used, as through a dive.
function flightActions() {
  const f = flight;
  const free = f.mode === 'fly' && f.loop < 0;
  const act = (code, name, label, on) => ({ code, shift: false, name, label, off: !on });
  const space = aloft()
    ? nearSkyEgg()
      ? ['SCOOP', 'Scoop up the egg']
      : null
    : overCrater()
      ? ['DROP EGG', 'Drop the egg into the volcano']
      : clutched
        ? ['DROP', pirateFlightPrompt().replace('SPACE  ', '')]
        : snatchable()
          ? ['GRAB', pirateFlightPrompt().replace('SPACE  ', '')]
          : wreckBelow()
            ? ['JUMP OFF', 'Jump off and dive for the wreck']
            : swoopable(f)
              ? ['SWOOP', swoopLabel(f)]
              : landingSpot()
                ? ['LAND', 'Land']
                : overWater(f)
                  ? ['DIVE', 'Splash dive']
                  : null;
  return [
    act(
      'Space',
      ...(space || (aloft() ? ['SCOOP', 'Nothing to scoop up here'] : ['LAND', 'Find open ground to land'])),
      free && !!space && !sky.shift,
    ),
    act('KeyF', 'BEAM', 'Breathe (hold to charge)', canBreathe(f) && (f.fireCd <= 0 || f.charge != null)),
    act('KeyR', ...(BREATH === 'rainbow' ? ['ARC', 'Rainbow arc'] : ['LOOP', 'Loop']), free),
    act('KeyU', aloft() ? 'DOWN' : 'UP', aloft() ? 'Drop below the clouds' : 'Fly up above the clouds', canRise()),
  ];
}

// Include the prompt's actions, plus actions for items held or set down.
function touchActions() {
  if (flight) return flightActions();
  const acts = [];
  const add = (key, label) => {
    const digit = /^\d+$/.test(key);
    const [code, shift = false] = digit ? [`Digit${key}`] : ACT_KEYS[key] || [];
    if (!code || acts.some((a) => a.code === code && a.shift === shift)) return;
    const name = digit && hotbar[key - 1] ? `READY ${ITEMS[hotbar[key - 1]].name.toUpperCase()}` : actName(label);
    acts.push({ code, shift, label, name });
  };
  // Fishing keeps its touch action even when the fight hint has no leading key.
  if (player.fishing && primary() === 'rod') add('F', 'Reel in');
  for (const part of (promptText || '').split(/\s+·\s+/)) {
    const m = part.match(PROMPT_KEY);
    if (m) add(m[1], m[2]);
  }
  const id = carriedOut();
  if (id && EDIBLE[id]) {
    add('F', `Eat the ${itemName(id)}`);
    add('SHIFT+F', `Throw the ${itemName(id)}`);
  }
  if (id) add('F', `Throw the ${itemName(id)}`);
  if (id && bag[id] > 1) add('SHIFT+F', throwAllLabel(id));
  if (id && !hop && !naming) add('X', `Drop the ${itemName(id)}`);
  const t = takeable();
  if (t && !acts.some((a) => a.name === actName(t.label))) add('G', t.label);
  return acts;
}

function updateActions() {
  if (!touchScreen.matches || !started) return;
  const run = flight ? 'BOOST' : sail ? 'FULL SAIL' : 'RUN';
  const acts = touchActions();
  const shown = [run, ...acts.map((a) => `${a.code}${a.shift}${a.name}${a.label}${!!a.off}`)].join('|');
  if (shown !== actionsShown) {
    actionsShown = shown;
    runBtn.textContent = run;
    placeActs(acts);
  }
  renderBreathCharge();
}

// A button that's still wanted stays where it is and only takes on its new look, so one held down isn't swapped out
// from under the thumb.
function placeActs(acts) {
  const old = new Map([...actionsEl.children].filter((b) => b !== runBtn).map((b) => [b.dataset.act, b]));
  const btns = acts.map((a) => {
    const key = `${a.code}${a.shift}`;
    const btn = old.get(key) || actButton();
    old.delete(key);
    btn.dataset.act = key;
    btn.act = a;
    if (btn.textContent !== a.name) btn.textContent = a.name;
    btn.disabled = !!a.off;
    btn.setAttribute('aria-label', touchWords(a.label));
    return btn;
  });
  for (const btn of old.values()) btn.remove();
  btns.forEach((btn, i) => {
    const at = actionsEl.children[i + 1] || null;
    if (at !== btn) actionsEl.insertBefore(btn, at);
  });
}

// Holding BEAM fills it from the left as the breath charges, and lights it up once it's full.
function renderBreathCharge() {
  const btn = actionsEl.querySelector('[data-act="KeyFfalse"]');
  if (!btn) return;
  const c = flight && flight.charge != null ? Math.round(flight.charge * 20) / 20 : null;
  if (btn.charge === c) return;
  btn.charge = c;
  btn.classList.toggle('charging', c != null);
  btn.classList.toggle('charged', c === 1);
  btn.style.setProperty('--charge', c ?? 0);
}

function actButton() {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'act';
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (btn.act.code !== 'Enter' && !btn.act.off) pressAct(btn.act, e.pointerId);
  });
  // The chat only takes the keyboard on a click; Enter or Space on a focused button also comes this way.
  btn.addEventListener('click', (e) => {
    if (btn.act.code === 'Enter') {
      showChat(true);
      chatInput.focus();
    } else if (!e.detail && !btn.act.off) {
      pressAct(btn.act);
      releaseKey(btn.act.code);
    }
  });
  return btn;
}

// Held like the key, so F still charges, draws and winds up, until the finger that pressed it lets go, whatever the
// other fingers do; the button may be gone by then.
function pressAct(a, pointerId) {
  pressKey(a.code, a.shift);
  keys.add(a.code);
  if (pointerId == null) return;
  const up = (e) => {
    if (e.pointerId !== pointerId) return;
    releaseKey(a.code);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
  };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}

function holdRun(on) {
  touchBoost = on;
  runBtn.classList.toggle('held', on);
}

runBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  runBtn.setPointerCapture(e.pointerId);
  holdRun(true);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  runBtn.addEventListener(type, () => holdRun(false));

// The button opens the chat and closes it again. Pressing it can blur the chat, which closes it before the click
// lands, so whether it was open is taken on the way down.
let chatWasOpen = false;

function showChat(open) {
  chatForm.classList.toggle('open', open);
  chatBtn.setAttribute('aria-expanded', String(open));
}

chatBtn.addEventListener('pointerdown', (e) => {
  chatWasOpen = chatForm.classList.contains('open');
  e.preventDefault();
});
chatBtn.addEventListener('mousedown', (e) => e.preventDefault());
chatBtn.addEventListener('click', (e) => {
  const open = e.detail ? chatWasOpen : chatForm.classList.contains('open');
  if (open) {
    chatInput.blur();
    showChat(false);
    return;
  }
  showChat(true);
  chatInput.focus();
});
chatInput.addEventListener('blur', () => {
  showChat(false);
  window.scrollTo(0, 0);
});
// The chat bar rides on top of the on-screen keyboard.
if (window.visualViewport) {
  const vv = window.visualViewport;
  vv.addEventListener('resize', () => {
    document.documentElement.style.setProperty(
      '--kb',
      `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`,
    );
  });
}

function renderStickBtn() {
  stickBtn.hidden = !touchScreen.matches;
  stickBtn.setAttribute('aria-pressed', String(stickOn));
}

stickBtn.addEventListener('click', () => {
  stickOn = !stickOn;
  localStorage.setItem('hw-stick', stickOn ? '1' : '0');
  renderStickBtn();
  stickBtn.blur();
  toast(
    'JOYSTICK',
    stickOn ? 'On: hold anywhere on the world and drag to walk, tap to act' : 'Off: hold a finger where you want to go',
    true,
  );
});
toggleIcon(stickBtn, 'stick');
toggleIcon(chatBtn, 'chat');
renderStickBtn();

function startStick(e, p) {
  stick = { id: e.pointerId, x0: p.x, y0: p.y, dx: 0, dy: 0, t: time };
  stickEl.style.left = `${p.x}px`;
  stickEl.style.top = `${p.y}px`;
  stickKnob.style.transform = '';
  stickEl.hidden = false;
}

function moveStick(p) {
  let dx = p.x - stick.x0;
  let dy = p.y - stick.y0;
  const d = Math.hypot(dx, dy);
  if (d > STICK_R) {
    dx *= STICK_R / d;
    dy *= STICK_R / d;
  }
  stick.dx = dx;
  stick.dy = dy;
  stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
}

function endStick() {
  stick = null;
  stickEl.hidden = true;
}

const pointerPos = (e) => {
  const r = screenCanvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

// A tap on something lying about picks it up, and on a notice board reads it.
function tapWorld(p) {
  const [wx, wy] = [p.x / zoom + Math.round(cam.x), p.y / zoom + Math.round(cam.y)];
  const d = started && !naming && dropAt(wx, wy);
  if (d) {
    pickUp(d);
    return true;
  }
  const board = started && !naming && !flight && !sail && signAt(wx, wy);
  if (board) {
    openBoard(board.shop);
    return true;
  }
  return false;
}

screenCanvas.addEventListener('pointerdown', (e) => {
  if (pileOpen) {
    e.preventDefault();
    closePile();
    return;
  }
  const p = pointerPos(e);
  if (e.pointerType === 'touch' && stickOn && started && !naming) {
    if (stick) return;
    e.preventDefault();
    screenCanvas.setPointerCapture(e.pointerId);
    startStick(e, p);
    return;
  }
  if (tapWorld(p)) {
    e.preventDefault();
    return;
  }
  if (pointer) return;
  pointer = p;
  pointerId = e.pointerId;
  pointerDownAt = time;
  screenCanvas.setPointerCapture(e.pointerId);
});
screenCanvas.addEventListener('pointermove', (e) => {
  if (stick && e.pointerId === stick.id) moveStick(pointerPos(e));
  else if (pointer && e.pointerId === pointerId) pointer = pointerPos(e);
});
// A quick tap that didn't drag acts, as SPACE does, on either half.
const endPointer = (e) => {
  if (stick && e.pointerId === stick.id) {
    const tap = e.type === 'pointerup' && time - stick.t < 0.2 && Math.hypot(stick.dx, stick.dy) < 10;
    const p = { x: stick.x0, y: stick.y0 };
    endStick();
    if (tap && !tapWorld(p)) action();
    return;
  }
  if (!pointer || e.pointerId !== pointerId) return;
  if (e.type === 'pointerup' && time - pointerDownAt < 0.2) action();
  pointer = null;
};
screenCanvas.addEventListener('pointerup', endPointer);
screenCanvas.addEventListener('pointercancel', endPointer);
screenCanvas.addEventListener('lostpointercapture', endPointer);

// ---------- naming a hatchling ----------

const namingEl = document.getElementById('naming');
const namingForm = document.getElementById('naming-form');
const namingTitle = document.getElementById('naming-title');
const namingPreview = namingEl.querySelector('.dragon-preview');
const dragonNameInput = document.getElementById('dragon-name');
const nameQueue = [];
let naming = null;

function askName(d) {
  nameQueue.push(d);
  if (!naming) nextName();
}

function nextName() {
  naming = nameQueue.shift() || null;
  namingEl.hidden = !naming;
  if (!naming) return;
  const sp = DRAGON_SPECIES[naming.species];
  const [, , w, h] = SPR.babyDragon[naming.species][0].box;
  namingTitle.textContent = `A ${sp.name.toUpperCase()} HATCHED!`;
  dragonNameInput.value = '';
  dragonNameInput.placeholder = sp.defaultName;
  namingPreview.width = w;
  namingPreview.height = h;
  namingPreview.style.width = `${w * 6}px`;
  namingPreview.style.height = `${h * 6}px`;
  keys.clear();
  dragonNameInput.focus();
}

function drawNamingPreview() {
  const g = namingPreview.getContext('2d');
  g.clearRect(0, 0, namingPreview.width, namingPreview.height);
  const set = SPR.babyDragon[naming.species][0];
  const [x, y] = set.box;
  g.drawImage(set.down[Math.floor(time * 3) % 2], -x, -y);
}

namingForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const d = naming;
  d.name = dragonNameInput.value.trim() || DRAGON_SPECIES[d.species].defaultName;
  d.emote = 'heart';
  d.emoteT = 1.8;
  Sfx.chirp(earshot(d.x, d.y));
  dragonNameInput.blur();
  nextName();
});
dragonNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') namingForm.requestSubmit();
});

// ---------- start screen ----------

const startEl = document.getElementById('start');
const startForm = document.getElementById('start-form');
const nameInput = document.getElementById('hero-name');
const heroInputs = [...startForm.elements.hero];
const DEFAULT_NAMES = { male: 'Hickory', female: 'Astra' };
let started = false;

const chosenLook = () => heroInputs.find((r) => r.checked).value;

function drawHeroPreviews() {
  for (const r of heroInputs) {
    const c = r.nextElementSibling;
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(charSprite(PLAYER_LOOKS[r.value], 'down', r.checked ? Math.floor(time * 6) % 4 : 0), 0, 0);
  }
}

try {
  const saved = JSON.parse(localStorage.getItem('hw-hero'));
  if (saved && PLAYER_LOOKS[saved.look]) heroInputs.find((r) => r.value === saved.look).checked = true;
} catch (e) {
  /* storage unavailable */
}
function pickHero() {
  const look = chosenLook();
  player.look = PLAYER_LOOKS[look];
  nameInput.placeholder = DEFAULT_NAMES[look];
}
pickHero();
for (const r of heroInputs) {
  r.addEventListener('change', () => {
    nameInput.value = '';
    pickHero();
  });
}
nameInput.focus();

function beginGame() {
  started = true;
  fade = { t: FADE, act: null };
  zoom = zoomTarget();
  applyView();
  updateCamera(0, true);
  keys.clear();
  startEl.remove();
  document.body.classList.remove('title');
}

checkDialogueKey();

startForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (savedGame && !confirm('Start a new game? Your saved adventure will be lost.')) return;
  const look = chosenLook();
  player.name = nameInput.value.trim() || DEFAULT_NAMES[look];
  try {
    localStorage.setItem('hw-hero', JSON.stringify({ look }));
  } catch (err) {
    /* storage unavailable */
  }
  clearSave();
  beginGame();
  serveBreakfast();
  window.trackEvent?.('game_start', { mode: 'new', hero: look });
  setTimeout(() => {
    npcSay(mom, 'Good morning, {name}! Are you ready for a new adventure today?');
    setTimeout(() => {
      if (!has('backpack')) npcSay(mom, "Don't forget your backpack when you go out!");
    }, 4000);
  }, 700);
});

resize();
let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  try {
    update(dt);
    render();
    if (!started) drawHeroPreviews();
    if (naming) drawNamingPreview();
    if (mapOpen) drawMap();
  } catch (e) {
    // the world may be half updated, so stop here rather than carry on from it
    crashGame(e);
    return;
  }
  gameRunning = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
