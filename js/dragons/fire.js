// Stoking a fire with logs: the bonfire, campfires and the forge blaze up, and fade.

import {
  Sfx,
  drawCellularFlame,
  drops,
  earshot,
  ellipse,
  faceToward,
  objects,
  particles,
  player,
  rand,
} from '../game.js';

const BLAZE_PER_LOG = 0.34;
export const BLAZE_FADE = 1 / 160;

export function fireNear(x, y) {
  return (
    objects.find(
      (o) => (o.key === 'bonfire' || o.key === 'campfire') && !o.out && Math.hypot(o.x - x, o.y - 6 - y) < 46,
    ) || null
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

// Pulsing coal bed and crisp cellular pixel flames over a stoked bonfire or campfire, taller the more it's been fed.
export function drawBlaze(g, x, y, t, o) {
  const k = o.blaze || 0;
  if (o.out || k <= 0.02) return;
  const pulse = 0.72 + 0.28 * Math.sin(t * 8 + (o.phase || 0));
  const a = g.globalAlpha;
  g.globalAlpha = a * Math.min(0.8, 0.35 + k * 0.45) * pulse;
  ellipse(g, x, y - 6, 4 + k * 4, 1.5 + k, '#d83814');
  ellipse(g, x, y - 6, 2 + k * 2.5, 1 + k * 0.5, '#ffb038');
  g.globalAlpha = a;
  const n = 2 + Math.round(k * 2);
  const span = 6 + k * 6;
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0 : i / (n - 1) - 0.5;
    const bx = x + u * span;
    const edge = 1 - Math.abs(u) * 0.55;
    drawCellularFlame(g, bx, y - 6, (0.55 + k * 0.75) * edge, (o.phase || 0) + i * 3.1, 'wood', 0.8 + k * 0.75);
  }
}
