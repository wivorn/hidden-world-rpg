// ---------- farming ----------
// A shovel digs a plot of soil in a garden patch; a seed held out and dropped (X) by it is planted; each day's first
// watering (the can, or a water dragon's breath) grows it a stage, and rainbow breath ripens it outright.

import {
  DIR_VEC,
  EDIBLE,
  ITEMS,
  MAP_W,
  PAL,
  RAINBOW,
  SPR,
  Sfx,
  TILE,
  affectGround,
  aloft,
  applyEffects,
  bag,
  burst,
  canUseTool,
  ctx,
  digs,
  drawArm,
  drops,
  faceToward,
  give,
  groundAt,
  groundTarget,
  has,
  hotbarEl,
  isSolidTile,
  isWet,
  itemName,
  moment,
  muse,
  nearWet,
  particles,
  player,
  popIcon,
  primary,
  px,
  rand,
  rect,
  renderInventory,
  skipRipple,
  solidAt,
  spawnDrop,
  spill,
  state,
  stats,
  swing,
  tileAt,
  tileX,
  tileY,
  toolTarget,
  viewer,
} from '../game.js';

export const CROPS = {
  carrot: { shape: 'root', leaf: '#5aa83a', color: '#ee8a2a', yield: 2 },
  potato: { shape: 'bush', leaf: '#4e8a34', color: '#c8a060', yield: 3 },
  turnip: { shape: 'root', leaf: '#6aa84a', color: '#e8dcec', top: '#a04a9a', yield: 2 },
  cabbage: { shape: 'head', leaf: '#4e9a3a', color: '#9ad468', yield: 1 },
  wheat: { shape: 'grain', leaf: '#7aa83a', color: '#e8c25a', yield: 3 },
  ...Object.fromEntries(
    [
      ['apple', '#3a2414'],
      ['pear', '#3a2414'],
      ['cherries', '#c8a878'],
      ['plum', '#c8a060'],
      ['peach', '#8a5a3a'],
      ['orange', '#f4e8c8'],
      ['lemon', '#f4ecc8'],
      ['berries', '#2a1a0e'],
    ].map(([id, pip]) => [id, { fruit: true, shape: 'fruit', leaf: '#3e7a2e', color: EDIBLE[id], pip, yield: 3 }]),
  ),
};
export const seedOf = (id) => `${id}Seed`;
export const SEED_CROP = Object.fromEntries(Object.keys(CROPS).map((id) => [seedOf(id), id]));
const SEED_NAMES = { cherries: 'Cherry', berries: 'Berry' };

Object.assign(ITEMS, {
  carrot: { name: 'Carrot', stack: true, plural: 'carrots' },
  potato: { name: 'Potato', stack: true, plural: 'potatoes' },
  turnip: { name: 'Turnip', stack: true, plural: 'turnips' },
  cabbage: { name: 'Cabbage', stack: true, plural: 'cabbages' },
  wheat: { name: 'Wheat', stack: true, plural: 'sheaves of wheat' },
  ...Object.fromEntries(
    Object.keys(CROPS).map((id) => {
      const name = `${SEED_NAMES[id] || ITEMS[id]?.name || id[0].toUpperCase() + id.slice(1)} seed`;
      return [seedOf(id), { name, stack: true, plural: `${name.toLowerCase()}s` }];
    }),
  ),
});
const cropName = (id) => itemName(seedOf(id)).replace(/ seed$/, '');

const RIPE = 3;
// { tx, ty, crop, stage, wet: the day it was last watered, grew: the day it last grew }
export const plots = [];
const pourDrops = [];

const plotAt = (tx, ty) => plots.find((p) => p.tx === tx && p.ty === ty);
const plotX = (p) => p.tx * TILE + TILE / 2;
const plotY = (p) => p.ty * TILE + TILE / 2;
const nearPlot = (p, r) => Math.hypot(plotX(p) - player.x, plotY(p) - player.y) < r;
const openAir = () => !state.indoors && !aloft();

// The tile the player stands on, or the one just ahead of them.
export function tileAhead() {
  const [vx, vy] = DIR_VEC[player.dir];
  return [Math.floor((player.x + vx * 12) / TILE), Math.floor((player.y - 2 + vy * 12) / TILE)];
}

function tillSpot() {
  if (!openAir()) return null;
  const [tx, ty] = tileAhead();
  if (!digs(tileAt(tx, ty)) || plotAt(tx, ty)) return null;
  const x = tx * TILE;
  const y = ty * TILE;
  if (solidAt(x + 3, y + 3, x + TILE - 3, y + TILE - 3)) return null;
  return { tx, ty };
}

// What the player thinks when the shovel finds nowhere to dig.
function tillMiss() {
  if (!openAir()) return 'Not in here. The shovel wants open ground.';
  const [tx, ty] = tileAhead();
  if (!digs(tileAt(tx, ty)))
    return "I shouldn't dig up just anywhere. The garden patches are by the scarecrows, on the farm east of the village or out on the hermit's isle.";
  if (plotAt(tx, ty)) return "That bit's dug already.";
  return "Something's in the way there.";
}

export function useShovel() {
  if (player.chop) return;
  const spot = tillSpot();
  swing('shovel', null);
  if (player.chop) player.chop.till = spot || { miss: true };
}

// When the shovel blade drives into the ground: an earthy crunch and a few turf flecks.
export function digEnter(spot) {
  const ok = !spot.miss && !plotAt(spot.tx, spot.ty) && digs(tileAt(spot.tx, spot.ty));
  Sfx.digIn(ok ? 0.85 : 0.4);
  if (!ok) return;
  const [vx, vy] = DIR_VEC[player.dir];
  const ex = player.x + vx * 10;
  const ey = player.y - 1 + vy * 6;
  for (let i = 0; i < 4; i++) {
    particles.push({
      type: 'chip',
      x: ex + (rand() - 0.5) * 6,
      y: ey + (rand() - 0.5) * 2,
      vx: (rand() - 0.5) * 34,
      vy: -24 - rand() * 18,
      c: ['#5a3a22', '#4a8a2a', '#7a5232'][i % 3],
      life: 0,
      max: 0.28,
    });
  }
}

export function tillSoil(spot) {
  if (spot.miss || plotAt(spot.tx, spot.ty) || !digs(tileAt(spot.tx, spot.ty))) {
    if (spot.miss) muse(tillMiss());
    return;
  }
  const p = { tx: spot.tx, ty: spot.ty, crop: null, stage: 0, wet: -1, grew: -1 };
  plots.push(p);
  stats.tilled++;
  Sfx.dig(0.85);
  // Toss dirt clods in an arc matching the facing direction (forward-sideways for east/west, fanned forward for north/south).
  const [vxDir, vyDir] = DIR_VEC[player.dir];
  for (let i = 0; i < 10; i++) {
    particles.push({
      type: 'chip',
      x: plotX(p) + (rand() - 0.5) * 8,
      y: plotY(p) - 2,
      vx: vxDir ? vxDir * (16 + rand() * 44) + (rand() - 0.5) * 18 : (rand() - 0.5) * 58,
      vy: -32 - rand() * 34 + vyDir * 8,
      c: ['#7a5232', '#5a3a22', '#6e4729', '#4a8a2a'][i % 4],
      life: 0,
      max: 0.38 + rand() * 0.14,
    });
  }
  for (let i = 0; i < 2; i++) {
    particles.push({
      type: 'dust',
      x: plotX(p) + (rand() - 0.5) * 8,
      y: plotY(p) + (rand() - 0.5) * 4,
      vx: vxDir ? vxDir * (6 + rand() * 12) : (rand() - 0.5) * 16,
      vy: -6 - rand() * 6 + vyDir * 4,
      life: 0,
      max: 0.35,
    });
  }
  if (stats.tilled === 1)
    muse('A patch of good soil! Hold a seed out of the backpack (B) and press X beside it to plant it.');
}

// An empty plot in reach: the one ahead first, then the nearest.
export function plantSpot() {
  if (!openAir()) return null;
  const [tx, ty] = tileAhead();
  const ahead = plotAt(tx, ty);
  if (ahead && !ahead.crop) return ahead;
  let best = null;
  let bestD = 26;
  for (const p of plots) {
    if (p.crop) continue;
    const d = Math.hypot(plotX(p) - player.x, plotY(p) - player.y);
    if (d < bestD) {
      best = p;
      bestD = d;
    }
  }
  return best;
}

export function plantSeed(id, p) {
  bag[id]--;
  renderInventory();
  p.crop = SEED_CROP[id];
  p.stage = 0;
  p.grew = -1;
  stats.planted++;
  Sfx.drop();
  faceToward(player, plotX(p) - player.x, plotY(p) - player.y);
  burst(plotX(p), plotY(p), ['#a8d86a', '#f0e0a8'], 6, 20);
  if (stats.planted === 1) {
    muse(
      `The ${cropName(p.crop)} seed is in! Water it once a day and it'll grow a little each time.${has('wateringCan') ? '' : ' The gardener at the seed shop, east of the square, sells watering cans.'}`,
    );
  }
}

export const plantHint = (id) => (SEED_CROP[id] && plantSpot() ? `X  Plant the ${cropName(SEED_CROP[id])} seed` : '');

// What water does to what it's poured on (js/world/reactions.js): it puts out fires and washes snow off trees. The
// can reaches things within CAN_REACH px of the player, and wets CAN_WET px round the one it's poured on.
// How many times the can pours before it's empty, and how many it has left in it. It's filled at any water: by
// facing it, or once it's empty just by standing next to it.
export const CAN_FULL = 20;
export const canWater = { left: CAN_FULL };
const FILL_REACH = 22;

function waterAhead() {
  const [vx, vy] = DIR_VEC[player.dir];
  for (let d = 6; d <= FILL_REACH; d += 4) {
    const [x, y] = [player.x + vx * d, player.y - 1 + vy * d];
    const t = groundAt(x, y);
    if (isWet(t)) return { x, y };
    if (isSolidTile(t)) return null;
  }
  return null;
}

// Where the can could be filled from here, or null if there's no water to hand, or no need.
function fillSpot() {
  if (canWater.left >= CAN_FULL) return null;
  return waterAhead() || (canWater.left <= 0 && !state.indoors ? nearWet(tileX(player.x), tileY(player.y), 1) : null);
}

// The bar under the can on the hotbar, as under a torch.
function showWater() {
  const bar = /** @type {HTMLElement | null} */ (hotbarEl.querySelector('[data-item="wateringCan"] .burn'));
  bar?.style.setProperty('--burn', (canWater.left / CAN_FULL).toFixed(3));
}

const CAN = ['wet'];
const CAN_REACH = 14;
const CAN_WET = 14;
const canThing = () => (!aloft() ? toolTarget(CAN, CAN_REACH) : null);
const canGround = () => (openAir() ? groundTarget(CAN) : null);

// A planted plot in reach of the can's spout, not yet ripe; the one ahead first.
function canTarget() {
  if (!openAir()) return null;
  const [tx, ty] = tileAhead();
  const ahead = plotAt(tx, ty);
  if (ahead?.crop && ahead.stage < RIPE) return ahead;
  let best = null;
  let bestD = 30;
  for (const p of plots) {
    if (!p.crop || p.stage >= RIPE) continue;
    const d = Math.hypot(plotX(p) - player.x, plotY(p) - player.y);
    if (d < bestD) {
      best = p;
      bestD = d;
    }
  }
  return best;
}

// Water on the plot in reach, or else on whatever water would change (a fire, a snowy tree, dirt/fire ground), or
// simply pour straight ahead anywhere with no restriction.
export function pourCan() {
  if (player.pour) return;
  const water = fillSpot();
  if (water) {
    faceToward(player, water.x - player.x, water.y - player.y);
    player.pour = { t: 0, fill: true, x: water.x, y: water.y, done: false };
    Sfx.swish(0.4);
    return;
  }
  if (canWater.left <= 0) return muse("It's empty! I'll fill it up again by some water.");
  const p = canTarget();
  const thing = !p && canThing();
  if (thing) {
    const { o } = thing;
    faceToward(player, o.x - player.x, o.y - 4 - player.y);
    player.pour = { t: 0, thing: o, x: o.x, y: o.y - 2, done: false };
    Sfx.swish(0.4);
    return;
  }
  const ground = !p && canGround();
  if (ground) {
    player.pour = { t: 0, ground, x: ground.x, y: ground.y, done: false };
    Sfx.swish(0.4);
    return;
  }
  if (p) {
    faceToward(player, plotX(p) - player.x, plotY(p) - player.y);
    player.pour = { t: 0, plot: p, x: plotX(p), y: plotY(p), done: false };
    Sfx.swish(0.4);
    return;
  }
  const [vx, vy] = DIR_VEC[player.dir];
  const x = player.x + vx * 16;
  const y = player.y + (vy < 0 ? -19 : vy > 0 ? 12 : -1);
  const bare = openAir() ? plotAt(Math.floor(x / TILE), Math.floor(y / TILE)) : null;
  player.pour = { t: 0, plot: bare || null, free: true, x, y, done: false };
  Sfx.swish(0.4);
}

const POUR_TIME = 0.85;
const DROP_G = 320;
const DROP_FLIGHT = 0.22;

// Smooth raise -> steady pouring tilt with a slight rhythmic bob -> settle back upright.
function pourTilt(t) {
  const ease = (u) => u * u * (3 - 2 * u);
  const up = ease(Math.min(1, t / 0.2));
  const down = ease(Math.min(1, Math.max(0, (POUR_TIME - t) / 0.16)));
  const bob = t > 0.2 && t < POUR_TIME - 0.16 ? Math.sin((t - 0.2) * 14) * 0.06 : 0;
  return up * down * (1 + bob);
}

// Rigid-arm hand position and watering-can rose tip in `(x, top)` coordinates: the arm rotates cleanly around the
// shoulder with constant length (no stretching) while the wrist tilts the can forward.
const POUR_ARM_SIDE = 5.5;
const POUR_ARM_DOWN = 3.8;
const POUR_ARM_UP = 5.0;
const CAN_GRIP_X = 3;
const CAN_GRIP_Y = 5;
// Sprinkler rose face offset from the upper-back handle grip (3, 5) for each rigid side pose (0°, +22°, +45°).
const CAN_ROSE_OFFSETS = [
  [10.5, 1.5],
  [9.0, 4.5],
  [7.0, 6.5],
];

function pourGeom(e) {
  const tilt = pourTilt(e.pour.t);
  if (e.dir === 'right' || e.dir === 'left') {
    const side = e.dir === 'left' ? -1 : 1;
    // arm rotates clockwise downward from shoulder (0, 11) right along with the rigid watering can
    const armA = -0.26 + tilt * 0.5;
    const hx = Math.round(Math.cos(armA) * POUR_ARM_SIDE);
    const hy = Math.round(11 + Math.sin(armA) * POUR_ARM_SIDE);
    const pose = tilt < 0.32 ? 0 : tilt < 0.78 ? 1 : 2;
    const [rx, ry] = CAN_ROSE_OFFSETS[pose];
    return { kind: 'side', side, tilt, pose, hx, hy, tipX: side * (hx + rx), tipY: hy + ry };
  }
  if (e.dir === 'down') {
    // rigid arm rotating smoothly downward around right shoulder (4, 11) as the can tips south
    const armA = 2.42 - tilt * 0.3;
    const hx = 4 + Math.cos(armA) * POUR_ARM_DOWN;
    const hy = 11 + Math.sin(armA) * POUR_ARM_DOWN;
    const by = Math.round(hy + 1);
    const ry = Math.round(by + 5 + tilt * 2);
    return { kind: 'down', tilt, hx, hy, by, ry, tipX: 0, tipY: ry + 2 };
  }
  // facing up: rigid arm rotating cleanly upward from right shoulder (4, 11), keeping the barrel & rose clear of the head
  const armA = -0.08 - tilt * 0.44;
  const hx = 4 + Math.cos(armA) * POUR_ARM_UP;
  const hy = 11 + Math.sin(armA) * POUR_ARM_UP;
  const bx = Math.round(hx - 3);
  const by = Math.round(hy - 2.5);
  const rx = Math.round(bx - tilt * 0.6);
  const ry = Math.round(by - 2 - tilt * 1.4);
  return { kind: 'up', tilt, hx, hy, bx, by, rx, ry, tipX: rx + 1.5, tipY: ry };
}

// Where the watering can's rose sits in world space: [groundX, groundY, heightAboveGround], matching drawPour pixel
// for pixel in all four facings so droplets always emerge right from the spout tip.
function spoutAt(e) {
  const g = pourGeom(e);
  const screenY = e.y - 20 + g.tipY;
  if (g.kind === 'side') return [e.x + g.tipX, e.y, Math.max(2, e.y - screenY)];
  if (g.kind === 'down') {
    const gy = e.y + 8;
    return [e.x + g.tipX, gy, Math.max(2, gy - screenY)];
  }
  const gy = Math.min(e.y - 10, (e.pour?.y ?? e.y - 19) + 6);
  return [e.x + g.tipX, gy, Math.max(2, gy - screenY)];
}

// The first watering each day grows it a stage; later ones just keep the soil dark.
function waterPlot(p, quiet = false) {
  moment('watered', plotX(p), plotY(p));
  if (!p.crop) {
    p.wet = state.dayCount;
    return false;
  }
  if (p.stage >= RIPE) return false;
  const fresh = p.grew !== state.dayCount;
  p.wet = state.dayCount;
  if (!fresh) {
    if (!quiet && !stats.ripened) muse("It's had its water for today. It'll grow again tomorrow.");
    return false;
  }
  p.grew = state.dayCount;
  p.stage++;
  burst(plotX(p), plotY(p) - 4, [CROPS[p.crop].leaf, '#c8f08a'], 6, 18);
  if (p.stage >= RIPE) ripened(p);
  return true;
}

function ripenPlot(p) {
  if (!p.crop || p.stage >= RIPE) return false;
  p.stage = RIPE;
  p.grew = state.dayCount;
  burst(plotX(p), plotY(p) - 8, RAINBOW, 12, 40);
  for (let i = 0; i < 6; i++)
    particles.push({
      type: 'sparkle',
      layer: 'sky',
      x: plotX(p) + (rand() - 0.5) * 14,
      y: plotY(p) - 4 - rand() * 14,
      vx: 0,
      vy: -12,
      life: -i * 0.06,
      max: 0.7,
    });
  ripened(p);
  return true;
}

function ripened(p) {
  stats.ripened++;
  Sfx.chirp?.(0.5);
  if (stats.ripened === 1 && nearPlot(p, 160) && !state.flight)
    muse(`The ${cropName(p.crop)} is ripe! Press SPACE beside it to pick it.`);
}

// Where breath lands: water soaks the soil (and grows today's stage); rainbow ripens what's planted.
export function farmBreath(x, y, el, r) {
  for (const p of plots) {
    if (Math.hypot(plotX(p) - x, plotY(p) - y) > r) continue;
    if (el === 'rainbow') ripenPlot(p);
    else waterPlot(p, true);
  }
}

export function ripePlot() {
  if (!openAir() || state.flight || state.sail || state.hop) return null;
  let best = null;
  let bestD = 26;
  for (const p of plots) {
    if (p.stage < RIPE) continue;
    const d = Math.hypot(plotX(p) - player.x, plotY(p) - (player.y - 4));
    if (d < bestD) {
      best = p;
      bestD = d;
    }
  }
  return best;
}

// The fruit trees give pips back each time; the vegetables, now and then.
export function harvest(p) {
  const id = p.crop;
  const c = CROPS[id];
  give(id, c.yield);
  const seed = c.fruit || rand() < 0.5;
  if (seed) give(seedOf(id));
  popIcon(id, plotX(p), plotY(p) - 12);
  if (seed) popIcon(seedOf(id), plotX(p), plotY(p) - 12, 0.3);
  stats.harvested++;
  Sfx.pickup();
  p.crop = null;
  p.stage = 0;
  p.grew = -1;
  faceToward(player, plotX(p) - player.x, plotY(p) - player.y);
  for (let i = 0; i < 6; i++) {
    particles.push({
      type: 'chip',
      x: plotX(p),
      y: plotY(p),
      vx: (rand() - 0.5) * 50,
      vy: -30 - rand() * 30,
      c: ['#7a5232', c.leaf][i % 2],
      life: 0,
      max: 0.4,
    });
  }
  if (stats.harvested === 1)
    muse(
      `${c.yield} ${c.yield > 1 ? ITEMS[id].plural : itemName(id)}${seed ? ', and a seed to plant again' : ''}! The soil's ready for another.`,
    );
}

export const ripeHint = (p) => `SPACE  Pick the ${cropName(p.crop)}`;

let pipsTold = false;
export function leaveSeeds(id) {
  if (!CROPS[id]?.fruit || state.flight || state.sail || state.hop || player.swimming) return;
  const side = rand() < 0.5 ? -1 : 1;
  spawnDrop(seedOf(id), player.x + side * 7, player.y + 3, side * 14, 10, 50);
  drops[drops.length - 1].left = true;
  if (!pipsTold && !stats.planted) {
    pipsTold = true;
    muse('I spat the pips out. Those could grow, given a patch of soil.');
  }
}

export function farmHint(id) {
  if (id === 'shovel') return tillSpot() ? 'F  Dig a patch of soil' : '';
  if (id !== 'wateringCan') return '';
  if (fillSpot()) return 'F  Fill the watering can';
  if (canWater.left <= 0) return 'The watering can is empty. Fill it by some water';
  const p = canTarget();
  const thing = !p && canThing();
  if (thing) return `F  ${thing.say}`;
  if (!p) return canGround() ? `F  ${canGround().say}` : 'F  Water';
  return p.grew === state.dayCount
    ? `F  Water the ${cropName(p.crop)} (it's grown today)`
    : `F  Water the ${cropName(p.crop)}`;
}

export function updateFarm(dt) {
  showWater();
  const pour = player.pour;
  if (pour) {
    pour.t += dt;
    if (pour.free) {
      const [vx, vy] = DIR_VEC[player.dir];
      pour.x = player.x + vx * 16;
      pour.y = player.y + (vy < 0 ? -19 : vy > 0 ? 12 : -1);
    }
    if (!pour.fill && pour.t > 0.18 && pour.t < POUR_TIME - 0.14 && rand() < dt * 48) {
      const [sx, sy, sz] = spoutAt(player);
      const tx = pour.x + (rand() - 0.5) * 7;
      const ty = pour.y + (rand() - 0.5) * 5;
      const ft = DROP_FLIGHT * (0.85 + rand() * 0.3);
      pourDrops.push({
        x: sx + (rand() - 0.5) * 2,
        y: sy,
        z: sz,
        vx: (tx - sx) / ft,
        vy: (ty - sy) / ft,
        vz: (0.5 * DROP_G * ft * ft - sz) / ft,
        life: 0,
      });
    }
    if (!pour.done && pour.t > 0.42) {
      pour.done = true;
      if (pour.fill) {
        canWater.left = CAN_FULL;
        skipRipple(pour.x, pour.y);
      } else canWater.left--;
      if (pour.plot) waterPlot(pour.plot, !!pour.free);
      if (pour.ground) affectGround(CAN, pour.x, pour.y, 1);
      else if (pour.thing) applyEffects(CAN, pour.thing.x, pour.thing.y - 4, CAN_WET, { scare: null });
      else if (!pour.fill && openAir()) {
        affectGround(CAN, pour.x, pour.y, 1);
        applyEffects(CAN, pour.x, pour.y, CAN_WET, { scare: null });
      } else if (!pour.fill && state.indoors) {
        if (!applyEffects(CAN, pour.x, pour.y, CAN_WET, { scare: null })) spill(pour.x, pour.y);
      }
      Sfx.splash(pour.fill ? 0.4 : 0.25);
    }
    if (pour.t > POUR_TIME) player.pour = null;
  }
  for (let i = pourDrops.length - 1; i >= 0; i--) {
    const d = pourDrops[i];
    d.life += dt;
    d.vz -= DROP_G * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.z += d.vz * dt;
    if (d.z <= 0 || d.life > 1) {
      if (rand() < 0.45)
        particles.push({
          type: 'ring',
          layer: 'water',
          x: d.x,
          y: d.y,
          vx: 0,
          vy: 0,
          r: 1,
          grow: 6,
          flat: 0.45,
          pal: ['#bfe4f4'],
          life: 0,
          max: 0.3,
        });
      pourDrops.splice(i, 1);
    }
  }
  if (!openAir()) return;
  for (const p of plots) {
    if (p.stage >= RIPE && rand() < dt * 0.8) {
      particles.push({
        type: 'sparkle',
        x: plotX(p) + (rand() - 0.5) * 12,
        y: plotY(p) - 6 - rand() * 10,
        vx: 0,
        vy: -8,
        life: 0,
        max: 0.6,
      });
    }
  }
}

// ---------- drawing ----------

const SEED_PIPS = [
  [4, 4],
  [10, 4],
  [7, 8],
  [12, 8],
  [4, 12],
  [10, 12],
];

function outlineTile(x, y, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x + 1, y, TILE - 2, 1);
  ctx.fillRect(x + 1, y + TILE - 1, TILE - 2, 1);
  ctx.fillRect(x, y + 1, 1, TILE - 2);
  ctx.fillRect(x + TILE - 1, y + 1, 1, TILE - 2);
}

// The soil and seeds, flat on the ground under everything else.
export function drawPlots(cx, cy) {
  if (!openAir()) return;
  const dug = new Set(plots.map((p) => p.ty * MAP_W + p.tx));
  for (const p of plots) {
    const x = p.tx * TILE - cx;
    const y = p.ty * TILE - cy;
    if (x < -TILE || y < -TILE || x > viewer.w || y > viewer.h) continue;
    const k = p.ty * MAP_W + p.tx;
    const open =
      (dug.has(k - MAP_W) ? 0 : 1) | (dug.has(k + 1) ? 0 : 2) | (dug.has(k + MAP_W) ? 0 : 4) | (dug.has(k - 1) ? 0 : 8);
    ctx.drawImage(SPR.soil[p.wet === state.dayCount ? 1 : 0][open], x, y);
    if (p.crop && p.stage === 0) {
      const c = CROPS[p.crop];
      for (const [sx, sy] of SEED_PIPS) {
        ctx.fillStyle = c.fruit ? c.pip : '#f0e0a8';
        ctx.fillRect(x + sx, y + sy, 1, 1);
      }
    }
  }
  const tool = canUseTool() && !player.chop && primary();
  const aim = tool === 'shovel' ? tillSpot() : tool === 'wateringCan' && !player.pour ? canTarget() : null;
  if (aim) {
    ctx.globalAlpha = 0.45 + Math.sin(performance.now() / 180) * 0.2;
    outlineTile(aim.tx * TILE - cx, aim.ty * TILE - cy, '#fff4c8');
    ctx.globalAlpha = 1;
  }
}

// What's growing, depth-sorted with the rest of the scene, along with any falling water droplets (also indoors).
export function cropItems(cx, cy) {
  const out = [];
  if (openAir()) {
    for (const p of plots) {
      if (!p.crop || !p.stage) continue;
      const img = SPR.crop[p.crop][p.stage];
      const x = plotX(p) - cx;
      const by = p.ty * TILE + TILE - 3;
      if (x < -TILE || x > viewer.w + TILE || by - cy < -TILE || by - cy > viewer.h + TILE * 2) continue;
      const sway = p.stage >= RIPE ? Math.round(Math.sin(performance.now() / 600 + p.tx) * 0.6) : 0;
      out.push({
        y: by,
        draw: () => ctx.drawImage(img, Math.round(x - img.width / 2) + sway, by - cy - img.height + 2),
      });
    }
  }
  if (pourDrops.length) {
    const back = [];
    const front = [];
    for (const d of pourDrops) (d.y < player.y ? back : front).push(d);
    const drawBatch = (list) => () => {
      for (const d of list) {
        const dx = Math.round(d.x - cx);
        const dy = Math.round(d.y - d.z - cy);
        ctx.fillStyle = '#bfe4f4';
        ctx.fillRect(dx, dy, 1, 2);
        ctx.fillStyle = '#e8f8ff';
        ctx.fillRect(dx, dy, 1, 1);
      }
    };
    if (back.length) out.push({ y: player.y - 2, draw: drawBatch(back) });
    if (front.length) out.push({ y: player.y + 2, draw: drawBatch(front) });
  }
  return out;
}

// The watering can in the player's hand, drawn with a rigid rotating arm (no stretching) and compact body + clearly
// flared sprinkler rose head across all four directions.
export function drawPour(e, x, top) {
  const g = pourGeom(e);
  const skin = e.look?.skin || PAL.skin;

  ctx.save();
  ctx.translate(x, top);

  if (g.kind === 'side') {
    ctx.scale(g.side, 1);
    drawArm(e, 0, 11, g.hx, g.hy);
    ctx.drawImage(SPR.held.wateringCan[g.pose], g.hx - CAN_GRIP_X, g.hy - CAN_GRIP_Y);
    // hand wrapping over the can's handle
    rect(ctx, g.hx - 1, g.hy - 1, 2, 2, skin);
  } else if (g.kind === 'down') {
    const { hx, hy, by, ry, tilt } = g;
    // right arm rotating rigidly around shoulder (4, 11) to grip the top handle
    drawArm(e, 4, 11, hx, hy);
    // dark outline behind compact barrel (5x5), handle, slim spout neck, and clear flared rose head
    rect(ctx, -3, by - 1, 7, 7, '#22160f');
    rect(ctx, -2, by - 3, 5, 3, '#22160f');
    rect(ctx, -1, by + 4, 3, Math.max(1, ry - (by + 4)) + 1, '#22160f');
    rect(ctx, -3, ry - 1, 7, 4, '#22160f');
    // arched top handle
    rect(ctx, -1, by - 2, 3, 1, '#2f4656');
    px(ctx, -1, by - 1, '#2f4656');
    px(ctx, 1, by - 1, '#2f4656');
    // compact barrel body (5x5), opening its top rim as it tilts forward
    rect(ctx, -2, by, 5, 5, '#6a8ea4');
    rect(ctx, -2, by, 5, 1, '#9ab8c8');
    if (tilt > 0.25) rect(ctx, -1, by + 1, 3, 1, '#2f4656');
    rect(ctx, -2, by + 2, 5, 1, '#5a7c90');
    rect(ctx, -2, by + 4, 5, 1, '#4f6e82');
    px(ctx, -1, by + 2, '#b8d4e0');
    // slim 1px spout neck + clearly flared 5px-wide sprinkler rose face pointing south
    rect(ctx, 0, by + 4, 1, Math.max(1, ry - (by + 4)), '#4f6e82');
    rect(ctx, -2, ry, 5, 2, '#4f6e82');
    rect(ctx, -2, ry + 1, 5, 1, '#d8eef8');
    px(ctx, -1, ry + 1, '#2f4656');
    px(ctx, 1, ry + 1, '#2f4656');
    px(ctx, 0, ry, '#9ab8c8');
    // hand over the handle
    rect(ctx, Math.round(hx) - 1, Math.round(hy) - 1, 2, 2, skin);
  } else {
    const { hx, hy, bx, by, rx, ry, tilt } = g;
    const nx = Math.round((rx + 1 + bx + 1) / 2);
    // right arm rotating rigidly upward from shoulder (4, 11) to grip the rear handle
    drawArm(e, 4, 11, hx, hy);
    // dark outline behind compact barrel (5x5), back handle, slim spout neck, and clear flared rose head
    rect(ctx, bx - 1, by - 1, 7, 7, '#22160f');
    rect(ctx, bx + 4, by + 1, 3, 4, '#22160f');
    rect(ctx, rx, ry + 1, 3, Math.max(1, by - ry), '#22160f');
    rect(ctx, nx - 1, ry + 2, 3, Math.max(1, by - ry - 1), '#22160f');
    rect(ctx, rx - 2, ry - 1, 7, 4, '#22160f');
    // back handle loop
    rect(ctx, bx + 5, by + 2, 1, 2, '#2f4656');
    // compact barrel body (5x5) seen from behind-and-above
    rect(ctx, bx, by, 5, 5, '#5a7c90');
    rect(ctx, bx, by, 5, 1, '#9ab8c8');
    rect(ctx, bx + 3, by + 1, 1, 2, '#6a8ea4');
    rect(ctx, bx, by + 3, 5, 2, '#4f6e82');
    if (tilt > 0.25) rect(ctx, bx + 1, by + 4, 3, 1, '#2f4656');
    // slim 1px spout neck + clearly flared 5px-wide sprinkler rose head pointing north
    rect(ctx, rx + 1, ry + 2, 1, Math.max(1, by - ry - 1), '#4f6e82');
    if (nx > rx + 1) rect(ctx, nx, Math.min(by - 1, ry + 3), 1, Math.max(1, by - ry - 2), '#6a8ea4');
    rect(ctx, rx - 1, ry, 5, 2, '#4f6e82');
    rect(ctx, rx - 1, ry, 5, 1, '#d8eef8');
    px(ctx, rx, ry, '#2f4656');
    px(ctx, rx + 2, ry, '#2f4656');
    px(ctx, rx + 1, ry + 1, '#9ab8c8');
    // hand gripping the rear handle
    rect(ctx, Math.round(hx) - 1, Math.round(hy) - 1, 2, 2, skin);
  }

  ctx.restore();
}

// ---------- saving ----------

export const savePlots = () => plots.map((p) => [p.tx, p.ty, p.crop, p.stage, p.wet, p.grew]);

export function restorePlots(list) {
  plots.length = 0;
  for (const [tx, ty, crop, stage, wet, grew] of list || []) {
    if (crop && !CROPS[crop]) continue;
    plots.push({ tx, ty, crop, stage, wet, grew });
  }
}
