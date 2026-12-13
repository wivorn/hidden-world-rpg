// Particles: short-lived bits of smoke, sparks, dust, splashes, leaves and floating icons. Anything pushes one onto
// `particles` (type, layer, position, velocity, colour, life and max); each frame updateParticles moves and expires
// them and drawParticles draws one layer of them. Which fires smoke and what glows is decided elsewhere.

import { PAL, ctx, ellipse, glowSprite, line, px, rand, rect, state, strokeRing } from '../game.js';

export const particles = [];

export function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.max) {
      particles.splice(i, 1);
      continue;
    }
    if (p.life < 0) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.type === 'smoke' || p.type === 'plume') p.vx += 2 * dt;
    if (p.type === 'ember') p.vx += Math.sin(state.time * 5 + p.y) * 10 * dt;
    if (p.type === 'dust' || p.type === 'wake') {
      p.vx *= Math.exp(-dt * 4);
      p.vy *= Math.exp(-dt * 4);
    }
    if (p.type === 'mist') {
      p.vx *= Math.exp(-dt * 1.6);
      p.vy *= Math.exp(-dt * 1.2);
    }
    if (p.type === 'drop') p.vy += 260 * dt;
    if (p.type === 'spark') {
      p.vy += 40 * dt;
      p.vx *= Math.exp(-dt * 1.8);
      p.vy *= Math.exp(-dt * 1.8);
    }
    if (p.type === 'chip') {
      p.vy += 260 * dt;
      p.vx *= Math.exp(-dt * 2);
    }
    if (p.type === 'leaf') p.vx = Math.sin(state.time * 4 + p.y * 0.3) * 14;
    if (p.type === 'icon') p.vy *= Math.exp(-dt * 2);
  }
}

export function drawParticles(cx, cy, layer) {
  for (const p of particles) {
    if ((p.layer || 'world') !== layer || p.life < 0) continue;
    const t = p.life / p.max;
    if (p.type === 'smoke') {
      const r = 1 + t * 3;
      ctx.globalAlpha = 0.5 * (1 - t);
      ellipse(ctx, p.x - cx, p.y - cy, r, r, t < 0.3 ? '#dcd8d2' : '#b8b4b0');
    } else if (p.type === 'steam') {
      const r = 2 + t * 5;
      ctx.globalAlpha = 0.3 * Math.sin(t * Math.PI);
      ellipse(ctx, p.x - cx, p.y - cy, r, r * 0.8, '#f4fbff');
    } else if (p.type === 'mist') {
      const r = 2 + t * 5.5;
      ctx.globalAlpha = 0.24 * Math.sin(t * Math.PI);
      ellipse(ctx, p.x - cx, p.y - cy, r, r * 0.72, '#e8f8ff');
    } else if (p.type === 'plume') {
      const r = 3 + t * 10;
      ctx.globalAlpha = 0.5 * (1 - t);
      ellipse(ctx, p.x - cx, p.y - cy, r, r * 0.85, t < 0.2 ? '#8a7f80' : '#5e5759');
    } else if (p.type === 'ember') {
      ctx.globalAlpha = 1 - t;
      px(ctx, p.x - cx, p.y - cy, t < 0.5 ? '#ffe27a' : '#ff8a2a');
    } else if (p.type === 'dust') {
      const r = 1 + t * 3;
      ctx.globalAlpha = 0.6 * (1 - t);
      ellipse(ctx, p.x - cx, p.y - cy, r, r * 0.7, '#efe6cf');
    } else if (p.type === 'wake') {
      const r = 1 + t * 4;
      ctx.globalAlpha = 0.7 * (1 - t);
      ellipse(ctx, p.x - cx, p.y - cy, r, r * 0.5, PAL.foam);
    } else if (p.type === 'spark') {
      ctx.globalAlpha = 1 - t * t;
      const s = t < 0.3 ? 2 : 1;
      rect(ctx, Math.round(p.x - cx), Math.round(p.y - cy), s, s, t < 0.5 ? p.c : p.c2);
    } else if (p.type === 'plasma') {
      ctx.globalAlpha = 1 - t;
      const s = t < 0.4 ? 2 : 1;
      rect(ctx, Math.round(p.x - cx), Math.round(p.y - cy), s, s, (p.pal || state.PLASMA)[t < 0.4 ? 1 : 0]);
    } else if (p.type === 'shock') {
      const r = 4 + t * 24;
      ctx.globalAlpha = 0.35 * (1 - t);
      ellipse(ctx, p.x - cx, p.y - cy, r, r * 0.45, (p.pal || state.PLASMA)[0]);
    } else if (p.type === 'sparkle') {
      ctx.globalAlpha = 1 - t;
      const x = Math.round(p.x - cx);
      const y = Math.round(p.y - cy);
      px(ctx, x, y, '#ffffff');
      if (t < 0.5)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          px(ctx, x + dx, y + dy, '#fff27a');
    } else if (p.type === 'flash') {
      ctx.globalAlpha = 1 - t;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(glowSprite(26, p.c), Math.round(p.x - 26 - cx), Math.round(p.y - 26 - cy));
      ctx.globalCompositeOperation = 'source-over';
    } else if (p.type === 'drop') {
      ctx.globalAlpha = 1 - t * 0.6;
      const s = p.big && t < 0.7 ? 2 : 1;
      rect(ctx, Math.round(p.x - cx), Math.round(p.y - cy), s, s, t < 0.4 ? '#ffffff' : PAL.foam);
    } else if (p.type === 'stink') {
      ctx.globalAlpha = 0.6 * Math.sin(t * Math.PI);
      for (let k = 0; k < 4; k++)
        px(ctx, Math.round(p.x - cx + Math.sin(p.life * 5 + k * 0.9) * 2), Math.round(p.y - cy + k * 2), '#9ab04a');
    } else if (p.type === 'chip') {
      ctx.globalAlpha = 1 - t * t;
      rect(ctx, Math.round(p.x - cx), Math.round(p.y - cy), 2, 1, p.c);
    } else if (p.type === 'leaf') {
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      rect(ctx, Math.round(p.x - cx), Math.round(p.y - cy), 2, Math.sin(state.time * 6 + p.x) > 0 ? 2 : 1, p.c);
    } else if (p.type === 'icon') {
      ctx.globalAlpha = Math.min(1, (1 - t) * 2.5);
      ctx.drawImage(p.img, Math.round(p.x - p.img.width / 2 - cx), Math.round(p.y - p.img.height / 2 - cy));
    } else if (p.type === 'flake') {
      ctx.globalAlpha = 1 - t;
      const x = Math.round(p.x - cx);
      const y = Math.round(p.y - cy);
      px(ctx, x, y, '#ffffff');
      if (t < 0.6)
        for (const [dx, dy] of [
          [1, 1],
          [-1, -1],
          [1, -1],
          [-1, 1],
        ])
          px(ctx, x + dx, y + dy, p.pal[0]);
    } else if (p.type === 'ring') {
      const r = p.r + p.grow * t;
      ctx.globalAlpha = 0.8 * (1 - t);
      strokeRing(p.x - cx, p.y - cy, r, r * p.flat, p.pal[0], 1);
    } else if (p.type === 'gust') {
      ctx.globalAlpha = 0.7 * (1 - t);
      line(ctx, p.x - cx, p.y - cy, p.x - cx - p.dx * 6, p.y - cy - p.dy * 6, '#ffffff');
    } else if (p.type === 'mote') {
      ctx.globalAlpha = Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.sin(p.life * 17));
      const x = Math.round(p.x - cx);
      const y = Math.round(p.y - cy);
      px(ctx, x, y, p.c);
      if (t > 0.3 && t < 0.5)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          px(ctx, x + dx, y + dy, p.c);
    } else if (p.type === 'wind') {
      ctx.globalAlpha = 0.55 * Math.sin(t * Math.PI);
      line(ctx, p.x - cx, p.y - cy, p.x - cx - p.dx * 12, p.y - cy - p.dy * 12, '#ffffff');
    } else {
      ctx.globalAlpha = 0.6 * (1 - t);
      rect(ctx, p.x - cx, p.y - cy, 2, 2, '#ffffff');
    }
  }
  ctx.globalAlpha = 1;
}

export function dust(x, y) {
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    particles.push({
      type: 'dust',
      x,
      y: y - 2,
      vx: Math.cos(a) * 34,
      vy: Math.sin(a) * 12,
      life: 0,
      max: 0.5 + rand() * 0.3,
    });
  }
}

export function burst(x, y, colors, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.2;
    const sp = speed * (0.6 + rand() * 0.4);
    particles.push({
      type: 'spark',
      layer: 'sky',
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp * 0.8,
      c: colors[i % colors.length],
      c2: colors[(i + 1) % colors.length],
      life: 0,
      max: 0.9 + rand() * 0.5,
    });
  }
}
