// The screen: the canvas on the page and the pixel buffer the world is drawn into, the zoom (closer indoors, further
// out at sea and on the wing) and the camera following the player. Loaded just before main.js.

const screenCanvas = /** @type {HTMLCanvasElement} */ (document.getElementById('game'));
const screenCtx = screenCanvas.getContext('2d');
const buffer = makeCanvas(1, 1);
const ctx = buffer.getContext('2d');

// the world's pixels shown per screen pixel, and how many world pixels the view spans
let baseZoom = 3;
let flyZoom = 2;
let zoom = 0;
let dpr = 1;
let viewW = 320;
let viewH = 240;
// the top left of the view, in world pixels
const cam = { x: 0, y: 0 };

// Sizes the canvases to the window and the screen's pixel density, and picks the zoom to match.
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
