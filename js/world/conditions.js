// What's happening on a tile just now, as against what it is (TILE_KINDS in js/world/layers.js): wet, frozen over,
// burning, burnt, or charged by lightning. Each is kept where it plays out best: water lying on the tile on a layer of
// its own (js/world/puddles.js); frost, burnt grass and dirt washed to mud as changes to the ground that change back
// by themselves (js/world/ground.js); flames and lightning in js/dragons/breath.js. This is the one place to ask
// after any of them.

import {
  MAP_H,
  MAP_W,
  ROOMS,
  T,
  TILE,
  changedTo,
  groundAt,
  inBounds,
  isle,
  map,
  marks,
  shockedAt,
  state,
  tileKind,
  tilePuddle,
} from '../game.js';

// How wet tile i is: 2 with water lying on it, 1 damp (dirt washed to mud, or sand that's soaked water up), else 0.
export function wetness(i) {
  if (tilePuddle[i]) return map[i] === T.SAND ? 1 : 2;
  return changedTo(i, T.MUD) ? 1 : 0;
}

export const frozenOver = (i) => changedTo(i, T.ICE);
export const burningAt = (i) => marks.some((m) => m.kind === 'flames' && m.tile === i);
const burntAt = (i) => map[i] === T.SCORCHED;
export const chargedAt = (i) => shockedAt(i);

// The rooms that have a climate of their own.
const ROOM_TEMPERATURES = { cave: 'chilly', fireCave: 'warm' };

// How hot or cold ground of `kind` is at tile i. In a room, the room's climate; outdoors, the island's climate wins (the Frozen Isle's chilly, the fire
// mountain's warm), but for ground that's scorching or freezing whatever the weather; else the kind's own
// `temperature`; else mild.
const ISLE_TEMPERATURES = { frozen: 'chilly', volcano: 'warm' };
const EXTREMES = new Set(['scorching', 'freezing']);
export function temperatureAt(i, kind = map[i]) {
  const own = tileKind(kind).temperature;
  if (EXTREMES.has(own) || state.level) return own || 'mild';
  const [x, y] = [i % MAP_W, Math.floor(i / MAP_W)];
  if (y >= MAP_H) {
    const room = Object.entries(ROOMS).find(
      ([, r]) => x >= r.rx && x <= r.rx + r.w + 1 && y >= r.ry && y <= r.ry + r.h + 2,
    );
    return (room && ROOM_TEMPERATURES[room[0]]) || own || 'mild';
  }
  for (const [id, t] of Object.entries(ISLE_TEMPERATURES)) {
    const it = isle(id);
    if (Math.hypot((x - it.x) / (it.rx + 4), (y - it.y) / (it.ry + 4)) < 1) return t;
  }
  return own || 'mild';
}

// What the ground under (x, y) is like underfoot, for anyone or anything on it: whether it's `slippery`, how much it
// `slows` them, its acceleration `grip`, and what a footstep on it sounds like. Water lying on it splashes; ice is slippery.
const GROUND_GRIP = 38;
const ICE_GRIP = 4;

export function footing(x, y) {
  const [tx, ty] = [Math.floor(x / TILE), Math.floor((y - 1) / TILE)];
  if (!inBounds(tx, ty)) return { slippery: false, slows: 1, grip: GROUND_GRIP, step: 'grass' };
  const i = ty * MAP_W + tx;
  const k = tileKind(groundAt(x, y - 1));
  const slippery = !!k.slippery || frozenOver(i);
  return {
    slippery,
    slows: k.slows ?? 1,
    grip: slippery ? ICE_GRIP : (k.grip ?? GROUND_GRIP),
    step: wetness(i) === 2 ? 'puddle' : k.step || 'grass',
  };
}

// Everything that's happening on tile i.
export function conditionsAt(i) {
  return { wet: wetness(i), frozen: frozenOver(i), burning: burningAt(i), burnt: burntAt(i), charged: chargedAt(i) };
}
