// Input as it arrives: the keys held down, a finger or mouse held on the world, the touch joystick, and RUN held. What
// a key or a tap does in the game is decided in main.js; readInput turns what's held into a direction to walk.

import { cam, player, screenCanvas, state, storageGet, viewer } from '../game.js';

export const keys = new Set();
viewer.pointer = null;
viewer.pointerId = null;
viewer.pointerDownAt = 0;
// The touch joystick while a thumb is on it: where it went down and how far it's pushed.
export let stick = null;
// The RUN button held down, standing in for SHIFT.
viewer.touchBoost = false;

// SHIFT or the RUN button
export const boosting = () => keys.has('ShiftLeft') || keys.has('ShiftRight') || viewer.touchBoost;

const STICK_DEAD = 8;

export function readInput() {
  let ix = 0;
  let iy = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) ix -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) ix += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) iy -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) iy += 1;
  if (ix || iy) {
    const len = Math.hypot(ix, iy);
    return [ix / len, iy / len];
  }
  if (stick) {
    const d = Math.hypot(stick.dx, stick.dy);
    if (d > STICK_DEAD) {
      const mag = Math.min(1, (d - STICK_DEAD) / (STICK_R - STICK_DEAD));
      return [(stick.dx / d) * mag, (stick.dy / d) * mag];
    }
  }
  if (viewer.pointer) {
    const oy = state.flight ? state.flight.y - state.flight.alt - 12 : state.sail ? player.y - 30 : player.y - 8;
    const dx = viewer.pointer.x / viewer.zoom + Math.round(cam.x) - player.x;
    const dy = viewer.pointer.y / viewer.zoom + Math.round(cam.y) - oy;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      const mag = Math.min(1, (d - 6) / 24);
      return [(dx / d) * mag, (dy / d) * mag];
    }
  }
  return [0, 0];
}

export const pointerPos = (e) => {
  const r = screenCanvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

// ---------- the touch joystick ----------

const stickEl = document.getElementById('stick');
const stickKnob = stickEl.querySelector('i');
const STICK_R = 40;
// whether a thumb on the world works as a joystick (the setting is saved), and how far the knob goes
viewer.stickOn = storageGet('hw-stick') !== '0';

export function startStick(e, p) {
  stick = { id: e.pointerId, x0: p.x, y0: p.y, dx: 0, dy: 0, t: state.time };
  stickEl.style.left = `${p.x}px`;
  stickEl.style.top = `${p.y}px`;
  stickKnob.style.transform = '';
  stickEl.hidden = false;
}

export function moveStick(p) {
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

export function endStick() {
  stick = null;
  stickEl.hidden = true;
}
