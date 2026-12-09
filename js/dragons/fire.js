// Stoking a fire with logs: the bonfire, campfires and the forge blaze up, and fade.

import { Sfx, drops, earshot, faceToward, objects, particles, player, poly, rand } from '../game.js';

const BLAZE_PER_LOG = 0.34;
export const BLAZE_FADE = 1 / 160;

export function fireNear(x, y) {
  return (
    objects.find((o) => (o.key === 'bonfire' || o.key === 'campfire') && Math.hypot(o.x - x, o.y - 6 - y) < 46) || null
  );
}

// The log arcs from the player's hands into the flames, landing in `t` seconds.
export function tossLog(fire) {
  const vz = 90;
  const z = 10;
  const t = (vz + Math.sqrt(vz * vz + 2 * 320 * z)) / 320;
  drops.push({
    item: 'wood',
    x: player.x,
    y: player.y,
    z,
    vz,
    vx: (fire.x - player.x) / t,
    vy: (fire.y - 5 - player.y) / t,
    phase: 0,
    fuel: fire,
  });
  faceToward(player, fire.x - player.x, fire.y - player.y);
  Sfx.swish();
}

export function stoke(o) {
  o.blaze = Math.min(1, (o.blaze || 0) + BLAZE_PER_LOG);
  Sfx.stoke(earshot(o.x, o.y));
  for (let i = 0; i < 18; i++) {
    particles.push({
      type: 'ember',
      x: o.x + (rand() - 0.5) * 16,
      y: o.y - 8,
      vx: (rand() - 0.5) * 50,
      vy: -40 - rand() * 50,
      life: 0,
      max: 0.6 + rand() * 0.8,
    });
  }
  particles.push({ type: 'smoke', x: o.x, y: o.y - 24, vx: 4, vy: -16, life: 0, max: 2 });
}

// Extra tongues of flame over the bonfire sprite, taller the more it's been fed.
export function drawBlaze(g, x, y, t, o) {
  const k = o.blaze || 0;
  if (k <= 0.02) return;
  const n = 3 + Math.round(k * 2);
  /** @type {[string, number][]} */
  const layers = [
    ['#c8401e', 1],
    ['#ff8a2a', 0.72],
    ['#ffd85a', 0.42],
  ];
  for (const [c, s] of layers) {
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0 : i / (n - 1) - 0.5;
      const h = (10 + 22 * k) * s * (0.75 + 0.25 * Math.sin(t * 11 + i * 2.3 + o.phase)) * (1 - Math.abs(u) * 0.8);
      const w = (3 + 3 * k) * s + 1;
      const bx = Math.round(x + u * (10 + 6 * k));
      const sway = Math.round(Math.sin(t * 7 + i * 1.7) * 2 * k);
      poly(
        g,
        [
          [bx - w, y - 7],
          [bx + w, y - 7],
          [bx + sway, y - 7 - h],
        ],
        c,
      );
    }
  }
}
