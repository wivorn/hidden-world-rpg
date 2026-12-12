// Animals on ice: whichever way one means to go, its feet only slowly take it there, and it slides on after it stops.

import { TILE, alive, move, particles, rand, slippery, tileAt } from '../game.js';

// How quickly, per second, feet get a hold on ice, and a slide wears off there.
const GRIP = 1.8;
const SLIDE = 0.7;
// Any faster than this and it didn't walk there: it was put there, as when it comes home again.
const TOP_SPEED = 300;
// This close to where it was headed will do, since it can't stop on the spot.
const NEAR_ENOUGH = 10;

export const iceUnder = (a) => slippery(tileAt(Math.floor(a.x / TILE), Math.floor((a.y - 1) / TILE)));

// Runs an animal's own moving about for the frame, `act`, then has it slide if it's on ice. Penguins are at home there,
// and anything off the ground doesn't slide.
const LEAPS = new Set(['leap', 'pounce', 'dive', 'flyoff']);
export function onFooting(a, dt, act) {
  const { x, y } = a;
  act();
  if (dt <= 0 || a.tree || a.kind === 'bat' || a.kind === 'penguin' || LEAPS.has(a.state) || !alive(a)) return;
  const vx = (a.x - x) / dt;
  const vy = (a.y - y) / dt;
  if (Math.hypot(vx, vy) > TOP_SPEED) Object.assign(a, { slideX: 0, slideY: 0 });
  else if (iceUnder({ x, y })) slide(a, x, y, vx, vy, dt);
  else Object.assign(a, { slideX: vx, slideY: vy });
}

// Slides an animal on from (x, y), where the frame found it; (vx, vy) is how fast it was trying to go from there.
function slide(a, x, y, vx, vy, dt) {
  const k = 1 - Math.exp(-dt * (vx || vy ? GRIP : SLIDE));
  a.slideX = (a.slideX || 0) + (vx - (a.slideX || 0)) * k;
  a.slideY = (a.slideY || 0) + (vy - (a.slideY || 0)) * k;
  const speed = Math.hypot(a.slideX, a.slideY);
  if (speed < 1 && !vx && !vy) return;
  Object.assign(a, { x, y });
  move(a, a.slideX * dt, a.slideY * dt);
  if (a.slideX && a.x === x) a.slideX = 0;
  if (a.slideY && a.y === y) a.slideY = 0;
  if (a.target && Math.hypot(a.target.x - a.x, a.target.y - a.y) < NEAR_ENOUGH) a.target = { x: a.x, y: a.y };
  if (speed > 25 && rand() < dt * 8) skidMark(a);
}

function skidMark(a) {
  particles.push({
    type: 'steam',
    x: a.x + (rand() - 0.5) * 8,
    y: a.y - 1,
    vx: -a.slideX * 0.2,
    vy: -6 - rand() * 8,
    life: 0,
    max: 0.4,
  });
}
