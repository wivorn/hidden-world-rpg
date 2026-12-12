// The ice cave under the frozen isle: pitch dark without a torch, with glowcaps to pick, gold to mine and an egg at the end.

import {
  DAY_LENGTH,
  Sfx,
  TILE,
  applyEffects,
  bag,
  bagFull,
  canUseTool,
  earshot,
  faceToward,
  give,
  grottoLights,
  groundTarget,
  has,
  hotbarEl,
  iceRing,
  inCave,
  isLand,
  kindOf,
  kindle,
  muse,
  objects,
  particles,
  player,
  popIcon,
  primary,
  rand,
  renderInventory,
  smooth,
  state,
  stats,
  tileAt,
  toolTarget,
  torchTipWorld,
  viewer,
} from '../game.js';

export const GLOW_TIME = 120;
const GLOWCAP_REGROW = 300;
let glowcaps = [];
let wasInCave = false;
let dripT = 0;

// Torches are used up. F with one selected pulls it out and lights it, or puts it away again (snuffed, keeping what's
// left of it). A lit torch burns six game hours in all; water puts it out, to be lit again on land,
// and it's put away to take up the watering can.
export const TORCH_BURN = (6 / 24) * DAY_LENGTH;
export const flame = { out: false, left: 0 };
export const torchLit = () => flame.out && has('torch');

// What a lit torch does to what it's held to (js/world/reactions.js): it melts snow and ice, and sets bushes, brambles,
// reeds and other small plants alight. Trees it can't catch: that takes a dragon's fire. It reaches things within
// TORCH_REACH px of the player, and its heat TORCH_HEAT px round the thing it's held to. Grass it can burn.
const TORCH = ['thaw', 'heat'];
const TORCH_REACH = 12;
const TORCH_HEAT = 18;
const TORCH_LINES = { bramble: 'Burn, you thorny thing!', log: 'That should burn nicely.' };

export const torchTarget = () => (torchLit() && canUseTool() ? toolTarget(TORCH, TORCH_REACH) : null);

// The torch is pushed out ahead and drawn back over THRUST_TIME seconds, and what it's held to catches THRUST_HIT in.
const THRUST_TIME = 0.5;
const THRUST_HIT = 0.16;
const THRUST_OUT = 0.14;

// Pushes the torch out ahead; `act` is what it does there, if anything.
export function thrustTorch(act) {
  if (player.thrust) return;
  player.thrust = { t: 0, act };
  Sfx.swish(0.5);
}

// How far out the torch is held, from 0 (at the player's side) to 1.
export function torchOut(e) {
  if (!e.thrust) return 0;
  const { t } = e.thrust;
  return smooth(Math.max(0, Math.min(1, t / THRUST_OUT, (THRUST_TIME - t) / THRUST_OUT)));
}

function updateThrust(dt) {
  const p = player.thrust;
  if (!p) return;
  if (!torchLit() || !canUseTool()) {
    player.thrust = null;
    return;
  }
  p.t += dt;
  if (p.act && p.t >= THRUST_HIT) {
    p.act();
    p.act = null;
  }
  if (p.t >= THRUST_TIME) player.thrust = null;
}

// SHIFT+F sets light to the grass ahead, or melts frozen ground.
export const torchGround = () => (torchLit() && canUseTool() ? groundTarget(['thaw', 'flame']) : null);

export function burnGround({ x, y }) {
  kindle(x, y);
  Sfx.stoke(0.9);
}

export function holdTorchTo({ o }) {
  faceToward(player, o.x - player.x, o.y - 4 - player.y);
  thrustTorch(() => touchTorchTo(o));
}

function touchTorchTo(o) {
  if (o.key === 'iceWall' && !iceRing.some((n) => n.hidden)) muse('It hisses and drips... the ice is giving way!');
  else if (o.snowy > 0) muse('Drip, drip... the snow is melting off it.');
  else if (TORCH_LINES[kindOf(o)]) muse(TORCH_LINES[kindOf(o)]);
  applyEffects(TORCH, o.x, o.y - 4, TORCH_HEAT, { scare: null });
  Sfx.stoke(0.9);
}
export const torchHours = () => Math.max(1, Math.ceil(((flame.left || TORCH_BURN) / DAY_LENGTH) * 24));

export function toggleTorch() {
  if (flame.out) {
    flame.out = false;
    Sfx.hiss(0.5);
    for (let i = 0; i < 4; i++)
      particles.push({
        type: 'smoke',
        x: player.x + 4,
        y: player.y - 20,
        vx: (rand() - 0.5) * 6,
        vy: -12,
        life: 0,
        max: 1,
      });
    return;
  }
  if (flame.left <= 0) {
    flame.left = TORCH_BURN;
    renderInventory();
  }
  flame.out = true;
  Sfx.stoke(0.6);
  for (let i = 0; i < 8; i++) {
    particles.push({
      type: 'ember',
      x: player.x + (rand() - 0.5) * 6,
      y: player.y - 22,
      vx: (rand() - 0.5) * 30,
      vy: -20 - rand() * 30,
      life: 0,
      max: 0.5 + rand() * 0.4,
    });
  }
}

// One torch fewer, and the next one starts fresh.
function loseTorch() {
  bag.torch--;
  flame.out = false;
  flame.left = 0;
  renderInventory();
}

function showBurn() {
  const bar = hotbarEl.querySelector('[data-item="torch"] .burn');
  if (!bar) return;
  bar.style.setProperty('--burn', (flame.left / TORCH_BURN).toFixed(3));
  bar.classList.toggle('lit', flame.out);
}

export function updateTorch(dt) {
  showBurn();
  updateThrust(dt);
  if (!flame.out) return;
  if (!has('torch')) {
    flame.out = false;
    return;
  }
  if (primary() === 'wateringCan') return toggleTorch();
  if (player.swimming) {
    flame.out = false;
    Sfx.sizzle();
    for (let i = 0; i < 8; i++)
      particles.push({
        type: 'steam',
        x: player.x + (rand() - 0.5) * 8,
        y: player.y - 8,
        vx: (rand() - 0.5) * 10,
        vy: -16 - rand() * 10,
        life: 0,
        max: 1.2,
      });
    muse("Pssst! The water put my torch out. I'll light it again once I'm ashore.");
    return;
  }
  if (rand() < dt * 3 && !state.flight && !state.sail) {
    const [tx, ty] = torchTipWorld(player);
    particles.push({
      type: 'ember',
      x: tx + (rand() - 0.5) * 2,
      y: ty - 3,
      vx: (rand() - 0.5) * 8,
      vy: -18 - rand() * 12,
      life: 0,
      max: 0.6,
    });
  }
  if ((flame.left -= dt) > 0) return;
  loseTorch();
  Sfx.hiss(0.6);
  muse(
    has('torch') ? "My torch has burnt down to a stub. I've another in my pack." : 'My torch has burnt down to a stub.',
  );
}

export function initCave() {
  glowcaps = objects.filter((o) => o.key === 'glowcaps');
}

export function nearGlowcap() {
  if (!inCave() || player.chop) return null;
  let best = null;
  let bd = 20;
  for (const o of glowcaps) {
    const d = Math.hypot(o.x - player.x, o.y - player.y);
    if (o.key === 'glowcaps' && d < bd) {
      bd = d;
      best = o;
    }
  }
  return best;
}

export function pickGlowcap(o) {
  if (bagFull('mushroom')) {
    muse("My pack's full.");
    return;
  }
  Object.assign(o, { key: 'glowcapsPicked', regrowT: GLOWCAP_REGROW });
  give('mushroom');
  faceToward(player, o.x - player.x, o.y - player.y);
  popIcon('mushroom', o.x, o.y - 14);
  Sfx.pickup();
  for (let i = 0; i < 6; i++)
    particles.push({
      type: 'sparkle',
      x: o.x + (rand() - 0.5) * 12,
      y: o.y - 4 - rand() * 8,
      vx: 0,
      vy: -8,
      life: 0,
      max: 0.6,
    });
}

export function updateCave(dt) {
  if (player.glowT > 0) player.glowT -= dt;
  for (const o of glowcaps) {
    if (o.regrowT > 0 && (o.regrowT -= dt) <= 0) {
      if (inCave()) o.regrowT = 5;
      else o.key = 'glowcaps';
    }
  }
  const cave = inCave();
  if (cave && !wasInCave && !state.fade) {
    if (state.indoors.sand) {
      stats.sandCave++;
      muse("Gold glinting in the firelight... it's a treasure cave!");
    } else if (state.indoors.fire) {
      muse('Phew, the heat! Steps cut in the rock, climbing up inside the mountain.');
    } else if (!state.indoors.sea) {
      stats.caves++;
      muse(
        torchLit()
          ? 'Brr... My torch lights the way.'
          : has('torch')
            ? "It's pitch dark in here... I should light my torch."
            : "It's pitch dark in here... I need a torch.",
      );
    }
  }
  wasInCave = cave && !state.fade;
  if (!cave || state.indoors.sand || state.indoors.fire || state.indoors.sea) return;
  // meltwater dripping from the roof somewhere in view
  if ((dripT -= dt) <= 0) {
    dripT = 0.4 + rand() * 0.9;
    const x = player.x + (rand() - 0.5) * viewer.w * 0.8;
    const y = player.y + (rand() - 0.7) * viewer.h * 0.6;
    if (isLand(tileAt(Math.floor(x / TILE), Math.floor(y / TILE)))) {
      particles.push({ type: 'drop', x, y: y - 30, vx: 0, vy: 20, life: 0, max: 0.4 });
      if (rand() < 0.35) Sfx.plip(0.25 * earshot(x, y), 1 + Math.floor(rand() * 3));
    }
  }
}

// The light round the player: a torch pushes the dark well back, a glowcap supper adds a cold blue halo.
// Out under the night sky there's no halo without a torch; in the cave a faint one keeps the player in sight.
export function playerLights(x, y) {
  const cave = inCave();
  const out = [];
  if (torchLit()) {
    const flicker = Math.round(Math.sin(state.time * 11) * Math.sin(state.time * 7.3) * 2) * 4;
    out.push({ x, y: y - 4, r: (cave ? 112 : 88) + flicker, k: 1, glow: 48 + flicker });
  } else if (cave) out.push({ x, y, r: 30, k: 0.5 });
  if (player.glowT > 0) out.push({ x, y, r: 64, k: 0.9 * Math.min(1, player.glowT / 5), glow: 16, color: '#5affd8' });
  if (cave && state.indoors.sea) out.push(...grottoLights());
  else if (cave) out.push({ x: (state.indoors.door + 0.5) * TILE, y: state.indoors.doorY * TILE + 8, r: 72, k: 1 });
  return out;
}
