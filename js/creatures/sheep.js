// The runaway sheep: the shepherd's flock, broken out through a gap in the pen fence, to be herded back in (walk at
// them and they scatter away), and petted. When they're all back, the shepherd mends the fence.

import {
  OX,
  PEN,
  PEN_GAP,
  SHEEP,
  SHEEP_EATS,
  SPR,
  Sfx,
  TILE,
  afterFood,
  aloft,
  ctx,
  defineFeature,
  drawEmote,
  drawShadow,
  earshot,
  faceMoving,
  faceToward,
  give,
  grounded,
  moment,
  move,
  npcSay,
  npcs,
  onFooting,
  placeCollider,
  player,
  popIcon,
  rand,
  spawnDrop,
  state,
  unseen,
  viewer,
} from '../game.js';

export const sheep = SHEEP.map((s) => ({
  foot: { w: 10, h: 4 },
  x: s.x * TILE,
  y: s.y * TILE,
  dir: rand() < 0.5 ? 'left' : 'right',
  state: 'graze',
  timer: rand() * 3,
  target: null,
  anim: 0,
  stuck: 0,
  phase: rand() * 3,
  baaT: 3 + rand() * 12,
  emote: null,
  emoteT: 0,
}));

export const inPen = (s) => s.x > PEN.x0 && s.x < PEN.x1 && s.y > PEN.y0 && s.y < PEN.y1;

export const sheepLoose = () => sheep.some((s) => !inPen(s));

const penOpen = () => state.hittables.some((o) => o.pen && o.broken && !o.mendNow);

// With a gap in the fence they graze further afield, and slip out through it.
const PASTURE = { x0: PEN.x0 - 5 * TILE, y0: PEN.y0 - 4 * TILE, x1: PEN.x1 + 5 * TILE, y1: PEN.y1 + 4 * TILE };

export const shepherd = npcs.find((n) => n.look.id === 'villager');

const FLOCK_ASK = 'My sheep broke through the fence and scattered! Could you herd them back into the pen for me?';

let looseCount = 0;

export let flockAsked = false;

export let flockDone = false;

for (const o of state.hittables) {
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
  if (state.level) return; // not in the level editor (js/dev/level.js)
  const near = !state.indoors && Math.hypot(shepherd.x - player.x, shepherd.y - player.y) < 320;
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
  for (const o of state.hittables) {
    if (!o.pen || !o.broken) continue;
    o.mendNow = true;
    o.regrowT = 1.5;
  }
}

function updateSheep(s, dt) {
  if (s.emoteT > 0) s.emoteT -= dt;
  s.baaT -= dt;
  if (s.baaT <= 0) {
    s.baaT = 8 + rand() * 14;
    Sfx.baa(0.6 * earshot(s.x, s.y));
  }
  if (herd(s, dt)) return;
  const doing = afterFood(s, dt, SHEEP_EATS, false, (ux, uy) => {
    const x0 = s.x;
    move(s, ux * 26 * dt, uy * 26 * dt);
    faceMoving(s, s.x - x0, dt, 26);
    s.anim += dt * 7;
    s.state = 'walk';
    s.target = { x: s.x, y: s.y };
  });
  if (doing === 'eating') Object.assign(s, { state: 'graze', timer: 1 });
  if (doing) return;
  if (s.state !== 'walk') {
    s.timer -= dt;
    if (s.timer > 0) return;
    // loose sheep graze round the pen rather than wander back in; it takes herding
    const out = !inPen(s) || (penOpen() && flockDone);
    const area = out ? PASTURE : PEN;
    for (let i = 0; i < 8; i++) {
      s.target = { x: area.x0 + rand() * (area.x1 - area.x0), y: area.y0 + rand() * (area.y1 - area.y0) };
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
    s.state = rand() < 0.6 ? 'graze' : 'idle';
    s.timer = 2 + rand() * 4;
    return;
  }
  const sp = 14 * dt;
  if (!move(s, (dx / d) * sp, (dy / d) * sp)) s.stuck += dt;
  if (Math.abs(dx) > 1) s.dir = dx > 0 ? 'right' : 'left';
  s.anim += dt * 5;
}

export function nearSheep() {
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

export function petSheep() {
  const s = nearSheep();
  if (!s) return false;
  moment('pet', s.x, s.y, { animal: s });
  Object.assign(s, { dir: player.x > s.x ? 'right' : 'left', state: 'idle', timer: 1.5, emote: 'heart', emoteT: 1.8 });
  s.baaT = 8 + rand() * 12;
  Sfx.baa(1);
  // a happy sheep now and then sheds a tuft of wool
  if (state.time >= (s.tuftAt || 0)) {
    s.tuftAt = state.time + SHEAR_WAIT;
    spawnDrop('wool', s.x + (player.x > s.x ? -10 : 10), s.y + 3, 0, 10, 40);
  }
  return true;
}

const SHEAR_WAIT = 90;

function drawSheep(s, cx, cy) {
  const chewing = (state.time + s.phase) % 3 < 0.6;
  const f = s.state === 'walk' ? Math.floor(s.anim) % 2 : s.state === 'graze' && !chewing ? 2 : 0;
  ctx.drawImage(SPR.sheep[s.dir][f], Math.round(s.x) - 13 - cx, Math.round(s.y) - 16 - cy);
}

function restoreFlock(f) {
  flockAsked = f.asked;
  flockDone = f.done;
  if (!flockDone) return;
  for (const o of state.hittables) {
    if (!o.pen || !o.broken) continue;
    Object.assign(o, { key: o.base, broken: false, mendNow: false, regrowT: 0 });
    placeCollider(o);
    o.col.off = false;
  }
  sheep.forEach((s, i) =>
    Object.assign(s, {
      x: PEN.x0 + 24 + (i % 3) * 36,
      y: PEN.y0 + 22 + Math.floor(i / 3) * 26,
      state: 'idle',
      timer: 1,
    }),
  );
  looseCount = 0;
  shepherd.line = null;
}

// The sheep on screen this frame: worked out with the ground's shadows, and drawn and given emotes from it.
let sheepShown = [];

defineFeature({
  id: 'sheep',
  worldShadows(cx, cy) {
    sheepShown = sheep.filter(
      (s) => s.x > cx - 20 && s.x < cx + viewer.w + 20 && s.y > cy - 10 && s.y < cy + viewer.h + 30,
    );
    for (const s of sheepShown) drawShadow(Math.round(s.x) - cx, Math.round(s.y) - cy, 8, 2);
  },
  worldItems: (cx, cy) => sheepShown.map((s) => ({ y: s.y, draw: () => drawSheep(s, cx, cy) })),
  worldOver(cx, cy) {
    if (aloft()) return;
    for (const s of sheepShown) if (s.emoteT > 0) drawEmote(s, cx, cy, 24);
  },
  update(dt) {
    for (const s of sheep) onFooting(s, dt, () => updateSheep(s, dt));
    updateFlock();
  },
  save: () => ({ asked: flockAsked, done: flockDone }),
  load(saved) {
    if (saved) restoreFlock(saved);
  },
});
