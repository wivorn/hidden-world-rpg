// Sitting down indoors: SPACE right beside a stool hops the player up onto it, facing the table if there's one at
// hand. SPACE again, or any step, hops them back down. Stools are only ever furniture in the houses.

import {
  CHAR_LIFT,
  Sfx,
  boxDist,
  carrying,
  charSprite,
  ctx,
  faceToward,
  grounded,
  inRoom,
  objects,
  player,
  readInput,
  rect,
  standSpotNear,
  startHop,
  state,
  stowPack,
  toolHint,
  updateStamina,
} from '../game.js';

// How close to a stool's footprint SPACE has to be pressed.
export const STOOL_REACH = 8;
// The hop up: its height above the floor at the end, how high it arcs, and how long it takes.
const SEAT_LIFT = 7;
const SEAT_ARC = 6;
const SEAT_HOP = 0.32;
const TABLES = ['table', 'bareTable', 'longTable'];

export function nearStool() {
  if (!state.indoors || player.seat || state.hop || state.fade || carrying() || !grounded() || player.jumpT >= 0)
    return null;
  let best = null;
  let bd = STOOL_REACH;
  for (const o of objects) {
    if (o.key !== 'stool' || o.hidden || !inRoom(state.indoors, o)) continue;
    const d = boxDist(o.col);
    if (d < bd) [best, bd] = [o, d];
  }
  return best;
}

// Seated, they face the table beside the stool, or else out into the room.
function seatFacing(stool) {
  const table = objects.find(
    (o) =>
      TABLES.includes(o.key) &&
      inRoom(state.indoors, o) &&
      Math.abs(o.x - stool.x) < 40 &&
      Math.abs(o.y - stool.y) < 16,
  );
  if (!table) return 'down';
  return table.x > stool.x ? 'right' : 'left';
}

export function sitOnStool(stool) {
  stowPack();
  // just in front of the stool in the drawing order, so they're drawn over it
  startHop(stool.x, stool.y + 0.5, 0, SEAT_LIFT, () => {
    player.seat = stool;
    Object.assign(player, { flying: false, frame: 0, anim: 0, dir: seatFacing(stool) });
  });
  Object.assign(state.hop, { arc: SEAT_ARC, dur: SEAT_HOP });
  Sfx.swish(0.4);
}

// Down off the stool, the way they pressed to go, or else out in front of it.
export function standUp(ix = 0, iy = 0) {
  const stool = player.seat;
  if (!stool || state.hop) return;
  const [dx, dy] = ix || iy ? [Math.sign(ix), Math.sign(iy)] : [0, 1];
  const to = standSpotNear(player, stool.x + dx * 14, stool.y + dy * 10 + (dy ? 0 : 6));
  player.seat = null;
  startHop(to.x, to.y, SEAT_LIFT, 0, () => {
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
  const stool = e.seat;
  const x = Math.round(stool.x) - cx;
  const hip = Math.round(stool.y) - 6 - cy;
  const pants = e.look.pants || '#4b3a2a';
  const boots = '#33241a';
  const spr = charSprite(e.look, e.dir, 0);
  const sh = 16 + CHAR_LIFT;
  ctx.drawImage(spr, 0, 0, 16, sh, x - 8, hip - sh, 16, sh);
  if (e.dir === 'down') {
    // knees towards us, shins hanging down the front of the stool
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
