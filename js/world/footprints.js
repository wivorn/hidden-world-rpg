// Footprints, in snow, sand, ash and mud (`prints` in js/world/layers.js): the player's, the villagers' and every
// animal's, a print every PRINT_STEP px, left foot then right, fading over PRINT_LIFE seconds. Not saved.

import {
  MAP_H,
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
  state,
  tileKind,
} from '../game.js';

const PRINT_STEP = 6;
const PRINT_LIFE = 30;
const PRINT_FADE = 8;
const MOST = 400;
// The colour a print shows in each kind of ground.
const PRINT_COLOURS = { snow: '#7f98b2', sand: '#a87d45', mud: '#2a2014', ash: '#2e2829' };

const prints = [];
// where each walker last left a print, and which foot it was
const lastPrint = new WeakMap();

function stepFor(e) {
  const t = groundAt(e.x, e.y - 1);
  const k = tileKind(t);
  if (!k.prints) return;
  const last = lastPrint.get(e);
  if (!last) return lastPrint.set(e, { x: e.x, y: e.y, foot: 1 });
  const [dx, dy] = [e.x - last.x, e.y - last.y];
  const far = Math.hypot(dx, dy);
  if (far < PRINT_STEP) return;
  // anything much further was put there, not walked
  if (far < PRINT_STEP * 4) {
    if (prints.length >= MOST) prints.shift();
    prints.push({
      x: e.x,
      y: e.y,
      ux: dx / far,
      uy: dy / far,
      foot: last.foot,
      t: 0,
      c: PRINT_COLOURS[k.step] || PRINT_COLOURS.sand,
    });
  }
  lastPrint.set(e, { x: e.x, y: e.y, foot: -last.foot });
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
