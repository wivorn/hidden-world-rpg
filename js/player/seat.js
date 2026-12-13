// Sitting down: SPACE right beside a stool, bench or throne hops the player up onto it, facing a nearby table if
// there's one at hand. SPACE again, or any step, hops them back down.

import {
  CHAR_LIFT,
  Sfx,
  boxDist,
  carrying,
  charSprite,
  ctx,
  faceToward,
  grounded,
  muse,
  npcSay,
  npcs,
  objects,
  player,
  rand,
  readInput,
  rect,
  sameSpace,
  standSpotNear,
  startHop,
  state,
  stowPack,
  toolHint,
  updateStamina,
} from '../game.js';

// How close to a seat's footprint SPACE has to be pressed.
export const STOOL_REACH = 8;
// The hop up: how high it arcs, and how long it takes.
const SEAT_ARC = 6;
const SEAT_HOP = 0.32;
const TABLES = ['table', 'bareTable', 'longTable'];

const SEATS = {
  stool: { label: 'stool', lift: 7, hip: 6, spread: 0 },
  bench: { label: 'bench', lift: 7, hip: 6, spread: 10 },
  throne: { label: 'throne', lift: 10, hip: 10, spread: 0 },
};

const THRONE_MUSE = [
  "Comfortable! Good thing the Chief isn't looking.",
  'Not a bad view from up here. I could get used to this.',
  'A bit big for me, maybe. Still the best cushion in the village.',
];

const THRONE_CHIEF = [
  'Keeping my seat warm, {name}?',
  'Careful — sit there too long and the village will start bringing you their roof leaks.',
  "Enjoy the cushion, {name}. The crown's heavier than it looks.",
];

export const isSeat = (o) => !!SEATS[o?.key];
export const seatLabel = (o) => SEATS[o?.key]?.label || 'seat';

export function nearStool() {
  if (player.seat || state.hop || state.fade || carrying() || !grounded() || player.jumpT >= 0) return null;
  let best = null;
  let bd = STOOL_REACH;
  for (const o of objects) {
    if (!SEATS[o.key] || o.hidden || o.burnT >= 0 || !sameSpace(o)) continue;
    const d = boxDist(o.col);
    if (d < bd) [best, bd] = [o, d];
  }
  return best;
}

// Seated, face the table beside the seat, or else out toward the camera.
function seatFacing(seat) {
  if (seat.key === 'throne') return 'down';
  if (seat.key === 'bench') {
    const table = objects.find(
      (o) => TABLES.includes(o.key) && sameSpace(o) && Math.abs(o.x - seat.x) < 28 && Math.abs(o.y - seat.y) < 36,
    );
    if (table) return table.y < seat.y ? 'up' : 'down';
    return 'down';
  }
  const table = objects.find(
    (o) => TABLES.includes(o.key) && sameSpace(o) && Math.abs(o.x - seat.x) < 40 && Math.abs(o.y - seat.y) < 16,
  );
  if (!table) return 'down';
  return table.x > seat.x ? 'right' : 'left';
}

const choose = (list) => list[Math.floor(rand() * list.length)];

function throneRemark() {
  const chief = npcs.find((n) => n.id === 'chief' && sameSpace(n));
  if (chief) {
    faceToward(chief, player.x - chief.x, player.y - chief.y);
    npcSay(chief, choose(THRONE_CHIEF));
  } else {
    muse(choose(THRONE_MUSE));
  }
}

export function sitOnStool(seat) {
  stowPack();
  const cfg = SEATS[seat.key] || SEATS.stool;
  const seatX = cfg.spread ? Math.max(seat.x - cfg.spread, Math.min(seat.x + cfg.spread, player.x)) : seat.x;
  // just in front of the seat in the drawing order, so they're drawn over it
  startHop(seatX, seat.y + 0.5, 0, cfg.lift, () => {
    player.seat = seat;
    player.seatX = seatX;
    Object.assign(player, { flying: false, frame: 0, anim: 0, dir: seatFacing(seat) });
    if (seat.key === 'throne') throneRemark();
  });
  Object.assign(state.hop, { arc: SEAT_ARC, dur: SEAT_HOP });
  Sfx.swish(0.4);
}

// Down off the seat, the way they pressed to go, or else out in front of it.
export function standUp(ix = 0, iy = 0) {
  const seat = player.seat;
  if (!seat || state.hop) return;
  const cfg = SEATS[seat.key] || SEATS.stool;
  const sx = player.seatX ?? seat.x;
  const [dx, dy] = ix || iy ? [Math.sign(ix), Math.sign(iy)] : [0, 1];
  const to = standSpotNear(player, sx + dx * 14, seat.y + dy * 10 + (dy ? 0 : 6));
  player.seat = null;
  player.seatX = null;
  startHop(to.x, to.y, cfg.lift, 0, () => {
    player.flying = false;
    if (ix || iy) faceToward(player, ix, iy);
  });
  Object.assign(state.hop, { arc: SEAT_ARC, dur: SEAT_HOP });
}

// Sitting still: a rest for the legs, and any step gets them up.
export function updateSeat(dt) {
  updateStamina(dt, false, false);
  const [ix, iy] = readInput();
  if (ix || iy) standUp(ix, iy);
}

export const seatPrompt = () => ['SPACE  Get up', toolHint()].filter(Boolean).join('   ·   ');

// The top half of their usual sprite, with the hips on the seat, and the legs bent over the front of it.
export function drawSeated(e, cx, cy) {
  const seat = e.seat;
  const cfg = SEATS[seat.key] || SEATS.stool;
  const x = Math.round(e.seatX ?? seat.x) - cx;
  const hip = Math.round(seat.y) - cfg.hip - cy;
  const pants = e.look.pants || '#4b3a2a';
  const boots = '#33241a';
  const spr = charSprite(e.look, e.dir, 0);
  const sh = 16 + CHAR_LIFT;
  ctx.drawImage(spr, 0, 0, 16, sh, x - 8, hip - sh, 16, sh);
  if (e.dir === 'down') {
    // knees towards us, shins hanging down the front of the seat
    for (const lx of [-3, 1]) {
      rect(ctx, x + lx, hip, 2, 2, pants);
      rect(ctx, x + lx, hip + 2, 2, 2, boots);
    }
  } else if (e.dir === 'left' || e.dir === 'right') {
    // thighs out along the seat, shins down from the knee
    const s = e.dir === 'right' ? 1 : -1;
    const knee = x + s * 4;
    rect(ctx, Math.min(x, knee), hip - 2, 5, 2, pants);
    rect(ctx, s > 0 ? knee - 1 : knee, hip, 2, 3, pants);
    // the boot points forward, the way they face
    rect(ctx, knee - 1, hip + 3, 3, 1, boots);
  }
}
