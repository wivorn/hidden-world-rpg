// Ground that has changed for a while: frozen over, burnt, crusted lava, a hole cut in the ice, dirt washed to mud.
// Each changed tile keeps what it was and how long it has left; then it changes back. What changes the ground, and
// to what, is in js/world/reactions.js; what each kind of tile is like, in js/world/layers.js.
//
// A tile already changed can change again (burnt grass freezing over): the first change waits underneath, its time
// stopped, until the second has gone.

import {
  MAP_W,
  PUDDLE_EXTRA,
  PUDDLE_TIME,
  T,
  TILE,
  addPuddle,
  cam,
  defineFeature,
  dragons,
  emitEvent,
  isPatch,
  isWet,
  map,
  moment,
  onScreen,
  particles,
  player,
  puddles,
  rand,
  retile,
  setTileAt,
  sinkThrough,
  standingOn,
  state,
  tilePuddle,
  weatherNow,
} from '../game.js';

/** @typedef {{ kind: number, was: number, left: number, under?: GroundChange, puddle?: number,
 *   dusting?: boolean }} GroundChange */
// Every changed tile, by its place in `map`.
/** @type {Map<number, GroundChange>} */
export const groundChanges = new Map();
// Tiles changed since they were last painted.
const unpainted = new Set();

export const changedTo = (i, kind) => groundChanges.get(i)?.kind === kind;
// What's under the frost on tile i; undefined if it isn't frozen over, or is ice all the time.
export const underFrost = (i) => (changedTo(i, T.ICE) ? groundChanges.get(i).was : undefined);
// Changes to a kind that's a `patch` (burnt, muddy, crusted over, thawed to slush or a boulder in it) only lie on the
// ground: it's the same ground underneath.
// What's under a patch on tile i; undefined if there isn't one.
export function underPatch(i) {
  const c = groundChanges.get(i);
  return c && isPatch(c.kind) ? c.was : undefined;
}
// The kind of ground tile i is, whatever patch is on it: to the animals that live there, and for where its borders run.
export const usualGround = (i) => underPatch(i) ?? map[i];

// Changes tile i to `kind` for `secs` seconds; if it's that already, for at least that much longer.
export function changeGround(i, kind, secs) {
  const c = groundChanges.get(i);
  if (c?.kind === kind) {
    c.left = Math.max(c.left, secs);
    return;
  }
  // water lying on the tile freezes into this ice, and is there again when it thaws
  const puddle = kind === T.ICE && tilePuddle[i] ? puddles.get(i) : 0;
  if (puddle) moment('puddleFrozen', ((i % MAP_W) + 0.5) * TILE, (Math.floor(i / MAP_W) + 0.5) * TILE);
  groundChanges.set(i, { kind, was: map[i], left: secs, under: c, puddle });
  setTileAt(i, kind);
  unpainted.add(i);
}

// Lets tile i change back as soon as it can.
export function hurryBack(i) {
  const c = groundChanges.get(i);
  if (c) c.left = 0;
}

// Fire melts the ice on tile i, leaving a puddle: on the ground that was frozen over, or, on a pond that's always frozen,
// on the slush it turns to till it freezes again. Ice on water just goes back to water.
export function meltIce(i) {
  moment('melt', ((i % MAP_W) + 0.5) * TILE, (Math.floor(i / MAP_W) + 0.5) * TILE);
  const c = groundChanges.get(i);
  const secs = PUDDLE_TIME + rand() * PUDDLE_EXTRA;
  if (c?.kind !== T.ICE) changeGround(i, T.SNOW, secs);
  else if (c.was === T.WATER) return hurryBack(i);
  else changeBack(i, c);
  addPuddle(i, secs);
}

// Whether the player, or a dragon of theirs sitting on the ground, is on or right next to the tile.
function playerOn(tx, ty) {
  const on = (o) => Math.abs(o.x - (tx + 0.5) * TILE) < TILE && Math.abs(o.y - (ty + 0.5) * TILE) < TILE;
  return (!state.flight && on(player)) || dragons.some((b) => b.perched && on(b.obj));
}

// Changes that wait for anyone in the way: frozen water for anyone but the player, who falls in, and crust for
// everyone, since it's lava underneath.
const inTheWay = (c, tx, ty) =>
  (c.kind === T.ICE && c.was === T.WATER && standingOn(tx, ty)) ||
  (c.kind === T.CRUST && (standingOn(tx, ty) || playerOn(tx, ty)));

function changeBack(i, c) {
  if (c.under) groundChanges.set(i, c.under);
  else groundChanges.delete(i);
  // something else has been put there since
  if (map[i] !== c.kind) {
    groundChanges.delete(i);
    return;
  }
  setTileAt(i, c.was);
  unpainted.add(i);
  if (c.puddle) addPuddle(i, c.puddle);
  if (c.kind === T.ICE) drips(i);
}

function drips(i) {
  const x = ((i % MAP_W) + 0.5) * TILE;
  const y = (Math.floor(i / MAP_W) + 0.5) * TILE;
  if (!onScreen(x, y, cam.x, cam.y, 20)) return;
  for (let k = 0; k < 2; k++)
    particles.push({
      type: 'drop',
      x: x + (rand() - 0.5) * 12,
      y: y - 2,
      vx: (rand() - 0.5) * 20,
      vy: -30 - rand() * 20,
      life: 0,
      max: 0.4,
    });
}

// How fast each kind's time runs: in the rain, burnt ground grows back sooner and mud stays wet.
const RAIN_GROWTH = 3;
function pace(kind, raining) {
  if (raining && kind === T.SCORCHED) return RAIN_GROWTH;
  return raining && kind === T.MUD ? 0 : 1;
}

function updateGround(dt) {
  const raining = weatherNow('rain') > 0.3;
  let sank = false;
  for (const [i, c] of groundChanges) {
    if ((c.left -= dt * pace(c.kind, raining)) > 0) continue;
    if (inTheWay(c, i % MAP_W, Math.floor(i / MAP_W))) {
      c.left = 1;
      continue;
    }
    changeBack(i, c);
    sank ||= isWet(map[i]);
  }
  paintChanges();
  if (sank) sinkThrough();
}

function paintChanges() {
  if (!unpainted.size) return;
  const tiles = [...unpainted].map((i) => [i % MAP_W, Math.floor(i / MAP_W)]);
  unpainted.clear();
  retile(tiles);
  emitEvent('groundChanged', tiles);
}

// Puts every changed tile back as it was.
function undoChanges() {
  for (const [i, c] of groundChanges) {
    let first = c;
    while (first.under) first = first.under;
    if (map[i] === c.kind) setTileAt(i, first.was);
    unpainted.add(i);
  }
  groundChanges.clear();
}

defineFeature({
  id: 'ground',
  update: updateGround,
  // each changed tile: its place, then every change to it, the first one first
  save: () =>
    [...groundChanges].map(([i, c]) => {
      const layers = [];
      for (let l = c; l; l = l.under) layers.unshift([l.kind, Math.round(l.left * 100) / 100]);
      return [i, layers];
    }),
  load(saved = []) {
    undoChanges();
    for (const [i, layers] of saved) for (const [kind, left] of layers) changeGround(i, kind, left);
    paintChanges();
  },
});
