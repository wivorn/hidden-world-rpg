// Puddles, which fire leaves when it melts ice (meltIce in ground.js). A puddle is a layer of its own (`tilePuddle` in
// layers.js), over whatever the tile is: grass with a puddle on it is still grass, only too wet to burn. It dries up
// after a while, though not in the rain, and anything new laid on the tile, like ice, takes its place.

import { MAP_W, TILE, defineFeature, inBounds, particles, rand, retile, tilePuddle, weatherNow } from '../game.js';

// How long each puddle has left, in seconds, by its place in `map`.
/** @type {Map<number, number>} */
export const puddles = new Map();
// Puddles come or gone since they were last painted.
const unpainted = new Set();

// Whether there's a puddle underfoot at (x, y).
export function inPuddle(x, y) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor((y - 1) / TILE);
  return inBounds(tx, ty) && tilePuddle[ty * MAP_W + tx] === 1;
}

// Puts a puddle on tile i for `secs` seconds; if there's one already, for at least that much longer.
export function addPuddle(i, secs) {
  puddles.set(i, Math.max(puddles.get(i) || 0, secs));
  tilePuddle[i] = 1;
  unpainted.add(i);
}

function dryUp(i) {
  puddles.delete(i);
  tilePuddle[i] = 0;
  unpainted.add(i);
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

function updatePuddles(dt) {
  const raining = weatherNow('rain') > 0.3;
  for (const [i, left] of puddles) {
    // something else has been laid over it since
    if (!tilePuddle[i]) dryUp(i);
    else if (raining) continue;
    else if (left <= dt) dryUp(i);
    else puddles.set(i, left - dt);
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
