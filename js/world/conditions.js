// What's happening on a tile just now, as against what it is (TILE_KINDS in js/world/layers.js): wet, frozen over,
// burning, burnt, or charged by lightning. Each is kept where it plays out best: water lying on the tile on a layer of
// its own (js/world/puddles.js); frost, burnt grass and dirt washed to mud as changes to the ground that change back
// by themselves (js/world/ground.js); flames and lightning in js/dragons/breath.js. This is the one place to ask
// after any of them.

import { T, changedTo, map, marks, shockedAt, tilePuddle } from '../game.js';

// How wet tile i is: 2 with water lying on it, 1 damp (dirt washed to mud, or sand that's soaked water up), else 0.
export function wetness(i) {
  if (tilePuddle[i]) return map[i] === T.SAND ? 1 : 2;
  return changedTo(i, T.MUD) ? 1 : 0;
}

const frozenOver = (i) => changedTo(i, T.ICE);
export const burningAt = (i) => marks.some((m) => m.kind === 'flames' && m.tile === i);
const burntAt = (i) => map[i] === T.SCORCHED;
const chargedAt = (i) => shockedAt(i);

// Everything that's happening on tile i.
export function conditionsAt(i) {
  return { wet: wetness(i), frozen: frozenOver(i), burning: burningAt(i), burnt: burntAt(i), charged: chargedAt(i) };
}
