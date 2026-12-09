// The screen: the canvas on the page and the pixel buffer the world is drawn into, the zoom (closer indoors, further
// out at sea and on the wing) and the camera following the player. Loaded just before main.js.

import {
  FLY_ALT,
  MAP_H,
  MAP_W,
  TILE,
  fitHud,
  makeCanvas,
  player,
  shipObj,
  sky,
  started,
  state,
  viewer,
} from '../game.js';

export const screenCanvas = /** @type {HTMLCanvasElement} */ (document.getElementById('game'));
export const screenCtx = screenCanvas.getContext('2d');
export const buffer = makeCanvas(1, 1);
export const ctx = buffer.getContext('2d');

// the world's pixels shown per screen pixel, and how many world pixels the view spans
let baseZoom = 3;
let flyZoom = 2;
viewer.zoom = 0;
export let dpr = 1;
viewer.w = 320;
viewer.h = 240;
// the top left of the view, in world pixels
export const cam = { x: 0, y: 0 };

// Sizes the canvases to the window and the screen's pixel density, and picks the zoom to match.
export function resize() {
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
  viewer.zoom = zoomTarget();
  applyView();
  updateCamera(0, true);
  fitHud();
}

export function applyView() {
  viewer.w = Math.min(buffer.width, Math.ceil(window.innerWidth / viewer.zoom));
  viewer.h = Math.min(buffer.height, Math.ceil(window.innerHeight / viewer.zoom));
}

// One step closer indoors when the whole room still fits on screen.
function roomZoom(r) {
  const fit = Math.min(window.innerWidth / (r.px.x1 - r.px.x0), window.innerHeight / (r.px.y1 - r.px.y0 + 24));
  return Math.max(baseZoom, Math.min(baseZoom + 1, Math.floor(fit)));
}

export function zoomTarget() {
  if (!started) return baseZoom;
  if (state.indoors) return roomZoom(state.indoors);
  return state.sail ||
    (state.flight &&
      state.flight.mode !== 'landing' &&
      (state.flight.alt > 8 || state.flight.mode === 'dive' || sky.shift))
    ? flyZoom
    : baseZoom;
}

export function updateZoom(dt) {
  const target = zoomTarget();
  viewer.zoom += (target - viewer.zoom) * (1 - Math.exp(-dt * 2.5));
  if (Math.abs(target - viewer.zoom) < 0.003) viewer.zoom = target;
  applyView();
}

export function updateCamera(dt, snap) {
  if (state.flight && state.flight.warp) {
    Object.assign(cam, state.flight.warp.cam);
    return;
  }
  const mw = MAP_W * TILE;
  const mh = MAP_H * TILE;
  const focusY = state.flight
    ? state.flight.y - (sky.shift ? FLY_ALT : state.flight.alt) - 12
    : state.sail
      ? player.y - 30 - (shipObj.lift || 0) * 0.6
      : player.y - 10;
  let tx = player.x - viewer.w / 2;
  let ty = focusY - viewer.h / 2;
  // Indoors the view frames the room, following the player only if it doesn't fit.
  const { x0, y0, x1, y1 } = state.indoors ? state.indoors.px : { x0: 0, y0: 0, x1: mw, y1: mh };
  tx = x1 - x0 > viewer.w ? Math.max(x0, Math.min(x1 - viewer.w, tx)) : (x0 + x1 - viewer.w) / 2;
  ty = y1 - y0 > viewer.h ? Math.max(y0, Math.min(y1 - viewer.h, ty)) : (y0 + y1 - viewer.h) / 2;
  if (snap) {
    cam.x = tx;
    cam.y = ty;
  } else {
    const k = 1 - Math.exp(-dt * 10);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }
}
