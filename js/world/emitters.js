// What smokes, steams and glows in the world each frame: the forge, ovens, vats and fires, and dragon eggs.

function emitParticles(dt) {
  for (const o of objects) {
    if (o.key !== 'forge' && o.key !== 'bonfire' && o.key !== 'campfire' && o.key !== 'oven' && o.key !== 'vat')
      continue;
    if (o.blaze) o.blaze = Math.max(0, o.blaze - dt * BLAZE_FADE);
    o.emitT = (o.emitT ?? 0) - dt;
    if (o.emitT > 0) continue;
    if (o.key === 'oven') {
      o.emitT = 0.3;
      particles.push({
        type: 'smoke',
        x: o.x + (Math.random() - 0.5) * 3,
        y: o.y - 28,
        vx: 4 + Math.random() * 4,
        vy: -12 - Math.random() * 5,
        life: 0,
        max: 1.8 + Math.random(),
      });
    } else if (o.key === 'vat') {
      o.emitT = 0.9 + Math.random() * 0.6;
      particles.push({
        type: 'stink',
        x: o.x + (Math.random() - 0.5) * 10,
        y: o.y - 8,
        vx: 0,
        vy: -9,
        life: 0,
        max: 1.6,
      });
    } else if (o.key === 'forge') {
      o.emitT = 0.18;
      particles.push({
        type: 'smoke',
        x: o.x - 28 + (Math.random() - 0.5) * 6,
        y: o.y - 76,
        vx: 5 + Math.random() * 6,
        vy: -14 - Math.random() * 6,
        life: 0,
        max: 2.4 + Math.random(),
      });
    } else {
      const k = o.blaze || 0;
      o.emitT = 0.07 / (1 + k * 2.5);
      particles.push({
        type: 'ember',
        x: o.x + (Math.random() - 0.5) * (12 + k * 12),
        y: o.y - 10 - k * 8,
        vx: (Math.random() - 0.5) * (10 + k * 20),
        vy: -22 - Math.random() * (18 + k * 30),
        life: 0,
        max: 0.8 + Math.random() * (0.7 + k),
      });
      if (Math.random() < 0.12 + k * 0.1)
        particles.push({
          type: 'smoke',
          x: o.x,
          y: o.y - 22 - k * 16,
          vx: 3 + Math.random() * 4,
          vy: -12 - k * 6,
          life: 0,
          max: 1.8 + k,
        });
    }
  }
  for (const e of eggs) {
    e.emitT = (e.emitT ?? 0) - dt;
    if (e.hidden || e.emitT > 0) continue;
    const warm = e.state === 'warming';
    e.emitT = warm ? 0.08 + Math.random() * 0.1 : 0.35 + Math.random() * 0.4;
    particles.push({
      type: 'sparkle',
      x: e.x + (Math.random() - 0.5) * (warm ? 24 : 18),
      y: e.y - 4 - Math.random() * 18,
      vx: 0,
      vy: -6,
      life: 0,
      max: 0.7,
    });
  }
  emitWorld(dt);
}
