// Puddles, which fire leaves when it melts ice (meltIce in ground.js), and water leaves on
// most ground and on the floors of houses. A puddle is a layer of its own (`tilePuddle` in
// layers.js), over whatever the tile is: grass with a puddle on it is still grass, only too wet to burn. On sand it soaks in
// instead, leaving the sand dark, and paler as it dries. It dries up
// after a while, though not in the rain, and anything new laid on the tile, like ice, takes its place.

import {
  DIR_VEC,
  MAP_H,
  MAP_W,
  T,
  TILE,
  defineFeature,
  emitEvent,
  holdsPuddle,
  inBounds,
  map,
  moment,
  nightness,
  particles,
  rand,
  retile,
  solidAt,
  temperatureAt,
  tileHeight,
  tilePuddle,
  weather,
  weatherNow,
} from '../game.js';

// How long a puddle lasts, in seconds; some up to PUDDLE_EXTRA longer.
export const PUDDLE_TIME = 45;
export const PUDDLE_EXTRA = 15;
// How many tiles a puddle grows to, poured on again and again.
export const PUDDLE_MOST = 9;
// How long each puddle has left, in seconds, by its place in `map`.
/** @type {Map<number, number>} */
export const puddles = new Map();
// Puddles come or gone since they were last painted.
const unpainted = new Set();

// Whether there's a puddle underfoot at (x, y): not where it has soaked into sand.
export function inPuddle(x, y) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor((y - 1) / TILE);
  const i = ty * MAP_W + tx;
  return inBounds(tx, ty) && tilePuddle[i] === 1 && map[i] !== T.SAND;
}

// Wet sand with this long left is nearly dry.
const PALE_TIME = 18;
export const nearlyDry = (i) => puddles.get(i) < PALE_TIME;

// Puts a puddle on tile i for `secs` seconds; if there's one already, for at least that much longer.
export function addPuddle(i, secs) {
  puddles.set(i, Math.max(puddles.get(i) || 0, secs));
  tilePuddle[i] = 1;
  unpainted.add(i);
}

// Water comes down on tile i: it makes a puddle, or if there's one there already, tops it up and spreads it to one more
// tile beside it, till it's PUDDLE_MOST tiles big.
export function pourPuddle(i) {
  const secs = PUDDLE_TIME + rand() * PUDDLE_EXTRA;
  const dry = !tilePuddle[i];
  addPuddle(i, secs);
  if (dry) return moment('puddle', ((i % MAP_W) + 0.5) * TILE, (Math.floor(i / MAP_W) + 0.5) * TILE);
  const pool = [i];
  const edge = new Set();
  for (let n = 0; n < pool.length; n++) {
    for (const [dx, dy] of Object.values(DIR_VEC)) {
      const j = pool[n] + dy * MAP_W + dx;
      if (!inBounds((pool[n] % MAP_W) + dx, Math.floor(pool[n] / MAP_W) + dy) || pool.includes(j)) continue;
      if (tileHeight[j] > tileHeight[pool[n]]) continue;
      if (tilePuddle[j]) pool.push(j);
      else if (takesSpread(j)) edge.add(j);
    }
    if (pool.length > PUDDLE_MOST) return;
  }
  for (const j of pool) addPuddle(j, secs);
  if (pool.length === PUDDLE_MOST || !edge.size) return;
  // Fill downhill first. Among equally low neighbours spread roughly around the pour.
  let best = null;
  for (const j of edge) {
    const far = ((j % MAP_W) - (i % MAP_W)) ** 2 + (Math.floor(j / MAP_W) - Math.floor(i / MAP_W)) ** 2 + rand() * 3;
    if (!best || tileHeight[j] < tileHeight[best.j] || (tileHeight[j] === tileHeight[best.j] && far < best.far))
      best = { j, far };
  }
  addPuddle(best.j, secs);
}

// Whether the ground is clear enough to receive runoff.
function takesSpread(j) {
  const [x, y] = [(j % MAP_W) * TILE, Math.floor(j / MAP_W) * TILE];
  return holdsPuddle(j) && !solidAt(x + 3, y + 3, x + TILE - 3, y + TILE - 3);
}

function dryUp(i) {
  puddles.delete(i);
  tilePuddle[i] = 0;
  unpainted.add(i);
}

// Water tipped out indoors at (x, y): it lies on the floorboards.
export function spill(x, y) {
  const i = Math.floor(y / TILE) * MAP_W + Math.floor(x / TILE);
  if (map[i] !== T.FLOOR) return;
  pourPuddle(i);
  emitEvent('spilled', { x, y });
}

// A foot put down in a puddle at (x, y).
export function splashStep(x, y) {
  for (let k = 0; k < 4; k++)
    particles.push({
      type: 'drop',
      x: x + (rand() - 0.5) * 6,
      y: y - 1,
      vx: (rand() - 0.5) * 50,
      vy: -30 - rand() * 25,
      life: 0,
      max: 0.35,
    });
}

// On warm ground a puddle dries twice as fast, and in the sunshine of a clear day half as fast again.
const sunny = () => weather.kind === 'clear' && nightness() < 0.3;
function updatePuddles(dt) {
  const raining = weatherNow('rain') > 0.3;
  for (const [i, left] of puddles) {
    const t = i < MAP_W * MAP_H ? temperatureAt(i) : 'mild';
    // something else has been laid over it since
    if (!tilePuddle[i]) dryUp(i);
    else if (raining && i < MAP_W * MAP_H) continue;
    else if (left <= dt) dryUp(i);
    else {
      puddles.set(i, left - dt * (t === 'warm' ? 2 : 1) * (sunny() && i < MAP_W * MAP_H ? 1.5 : 1));
      if (map[i] === T.SAND && left >= PALE_TIME && nearlyDry(i)) unpainted.add(i);
    }
  }
  paintPuddles();
}

function paintPuddles() {
  if (!unpainted.size) return;
  retile([...unpainted].map((i) => [i % MAP_W, Math.floor(i / MAP_W)]));
  unpainted.clear();
}

defineFeature({
  id: 'puddles',
  update: updatePuddles,
  save: () => [...puddles].map(([i, left]) => [i, Math.round(left * 100) / 100]),
  load(saved = []) {
    for (const i of [...puddles.keys()]) dryUp(i);
    for (const [i, left] of saved) addPuddle(i, left);
    paintPuddles();
  },
});
