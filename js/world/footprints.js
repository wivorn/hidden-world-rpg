// Footprints, in snow, sand, ash, mud, burnt grass and ice (`prints` in js/world/layers.js), and wet ones on any ground
// for a few steps after a puddle, or for as long as it's raining out of doors: the player's, the villagers' and every
// animal's, a print every PRINT_STEP px, left foot then right, fading over PRINT_LIFE seconds. Not saved.

import {
  MAP_H,
  MAP_W,
  T,
  TILE,
  alive,
  animals,
  cam,
  ctx,
  defineFeature,
  dog,
  entities,
  groundAt,
  onScreen,
  rect,
  sheep,
  snowy,
  state,
  tileKind,
  weatherNow,
  wetness,
} from '../game.js';

const PRINT_STEP = 6;
const PRINT_LIFE = 30;
const PRINT_FADE = 8;
const MOST = 400;
// The colour a print shows in each kind of ground.
const PRINT_COLOURS = {
  [T.SNOW]: '#7f98b2',
  [T.SAND]: '#a87d45',
  [T.MUD]: '#2a2014',
  [T.ASH]: '#2e2829',
  [T.SCORCHED]: '#17110e',
  [T.ICE]: '#c3d8e8',
};

const prints = [];
// where each walker last left a print, and which foot it was
const lastPrint = new WeakMap();

// How many steps after walking through a puddle the feet still leave wet prints, on any ground.
const WET_STEPS = 8;
const WET_PRINT = '#4a5a6a';

// In rain this heavy, out of doors, every step leaves a wet print on any ground.
const RAIN_PRINTS = 0.2;
const rainyUnderfoot = () => !state.indoors && !snowy && weatherNow('rain') >= RAIN_PRINTS;

function stepFor(e) {
  const [tx, ty] = [Math.floor(e.x / TILE), Math.floor((e.y - 1) / TILE)];
  const t = groundAt(e.x, e.y - 1);
  const k = tileKind(t);
  const last = lastPrint.get(e);
  const rainy = k.walk && rainyUnderfoot();
  if (wetness(ty * MAP_W + tx) === 2) {
    lastPrint.set(e, { x: e.x, y: e.y, foot: last?.foot || 1, wet: WET_STEPS });
    return;
  }
  if (!k.prints && !(last?.wet > 0 && k.walk) && !rainy) return;
  if (!last) return lastPrint.set(e, { x: e.x, y: e.y, foot: 1, wet: 0 });
  const [dx, dy] = [e.x - last.x, e.y - last.y];
  const far = Math.hypot(dx, dy);
  if (far < PRINT_STEP) return;
  const wet = !k.prints;
  // anything much further was put there, not walked
  if (far < PRINT_STEP * 4) {
    if (prints.length >= MOST) prints.shift();
    prints.push({
      x: e.x,
      y: e.y,
      ux: dx / far,
      uy: dy / far,
      foot: last.foot,
      t: wet ? PRINT_LIFE - PRINT_FADE : 0,
      c: wet ? WET_PRINT : PRINT_COLOURS[t] || PRINT_COLOURS[T.SAND],
    });
  }
  // the rain keeps the feet wet; after a puddle they dry a step at a time
  const dried = wet && !rainy ? 1 : 0;
  lastPrint.set(e, { x: e.x, y: e.y, foot: -last.foot, wet: Math.max(0, (last.wet || 0) - dried) });
}

// How many footprints there are about, for the tests.
export const footprintCount = () => prints.length;

function walkers() {
  const near = (e) => onScreen(e.x, e.y, cam.x, cam.y, 80);
  return [
    ...entities.filter((e) => !e.flying && !e.swimming && near(e)),
    ...animals.filter((a) => alive(a) && !a.tree && a.kind !== 'bat' && !(a.lift > 2) && near(a)),
    ...sheep.filter(near),
    ...(dog.state === 'carried' ? [] : [dog]),
  ];
}

defineFeature({
  id: 'footprints',
  update(dt) {
    for (let i = prints.length - 1; i >= 0; i--) if ((prints[i].t += dt) >= PRINT_LIFE) prints.splice(i, 1);
    if (state.indoors || state.flight || state.hop) return;
    for (const e of walkers()) if (e.y < MAP_H * TILE) stepFor(e);
  },
  worldShadows(cx, cy) {
    if (state.indoors) return;
    for (const p of prints) {
      if (!onScreen(p.x, p.y, cx, cy, 8)) continue;
      ctx.globalAlpha = 0.7 * Math.min(1, (PRINT_LIFE - p.t) / PRINT_FADE);
      // to the left or right of the line walked, by which foot
      const x = Math.round(p.x - cx - p.uy * 1.5 * p.foot);
      const y = Math.round(p.y - cy - 1 + p.ux * 1.5 * p.foot);
      // a little oval, heel and toe
      rect(ctx, x, y, 2, 2, p.c);
      rect(ctx, x + Math.round(p.ux * 2), y + Math.round(p.uy * 2), 2, 1, p.c);
    }
    ctx.globalAlpha = 1;
  },
});
