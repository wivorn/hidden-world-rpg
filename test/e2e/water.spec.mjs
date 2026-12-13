import { test, expect } from './game.mjs';

test('all three waterfall columns land directly below the stream, with uniform depth through the river', async ({
  game,
}) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    const depths = new Set();
    for (let i = 0; i < river.length; i++) if (river[i] && map[i] === T.WATER) depths.add(waterDepth(i));
    const aligned = [53, 54, 55].every((x) => {
      const px = (OX + x + 0.5) * TILE;
      const landing = waterfallLanding(px, (OY + 42.5) * TILE);
      return landing?.x === px && Math.floor(landing.y / TILE) === OY + 45;
    });
    return { aligned, depths: [...depths] };
  });
  expect(result).toEqual({ aligned: true, depths: [6] });
});

test('the stream moves a floating log under the bridge and over the falls and into the pool', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    loop.update = () => {};
    const x = (OX + 54.5) * TILE;
    const y = (OY + 35.5) * TILE;
    spawnDrop('wood', x, y, 0, 0, 0);
    const log = drops.at(-1);
    Object.assign(log, { floating: true, left: true, phase: 0 });
    const current = currentAt(x, y);
    for (let n = 0; n < 270; n++) updateDrops(MAX_STEP);
    return { current, below: log.y >= (OY + 45) * TILE, floating: log.floating };
  });
  expect(result).toEqual({ current: [0, 24], below: true, floating: true });
});

test('freezing the stream above the falls backs up water, dries the face and persists until thaw', async ({
  game,
  page,
}) => {
  await game.at('leftHome');
  const frozen = await game.run(() => {
    loop.update = () => {};
    const i = (OY + 42) * MAP_W + OX + 53;
    const normal = saveFeatures().water.length;
    for (let k = 0; k < 3; k++) affectGround(['cold'], (OX + 53.5 + k) * TILE, (OY + 42.5) * TILE, 1);
    for (let n = 0; n < 45; n++) updateFeatures(0.1);
    saveGame();
    return {
      normal,
      backedUp: saveFeatures().water.some(([j, amount]) => j === i - MAP_W && amount > 1),
      depth: waterDepth(i - MAP_W),
      stopped: currentAt((OX + 53.5) * TILE, (OY + 42.5) * TILE),
      dry: [0, 1, 2].every((k) => map[i + MAP_W + k] === T.CLIFF),
    };
  });
  expect(frozen).toEqual({ normal: 0, backedUp: true, depth: 6, stopped: [0, 0], dry: true });
  await page.goto('/');
  await page.click('#continue');
  await page.waitForFunction(() => started && !state.fade);
  const restored = await game.run(() => {
    loop.update = () => {};
    const i = (OY + 42) * MAP_W + OX + 53;
    const dry = map[i + MAP_W] === T.CLIFF;
    for (let k = 0; k < 3; k++) hurryBack(i + k);
    for (let n = 0; n < 30; n++) updateFeatures(0.1);
    return {
      dry,
      falling: [0, 1, 2].every((k) => map[i + MAP_W + k] === T.FALL && map[i + 2 * MAP_W + k] === T.FALL),
      flow: currentAt((OX + 54.5) * TILE, (OY + 42.5) * TILE)[1] > 0,
    };
  });
  expect(restored).toEqual({ dry: true, falling: true, flow: true });
});

test('walk to the bank, jump into the river and swim across to the far side', async ({ game, page }) => {
  await game.at('leftHome');
  const atBank = await game.run(() => {
    loop.update = () => {};
    Object.assign(player, { x: (OX + 52.5) * TILE, y: (OY + 32.65) * TILE, swimming: false, dir: 'right' });
    keys.add('ArrowRight');
    for (let n = 0; n < 30; n++) update(MAX_STEP);
    return !player.swimming && player.x < (OX + 53) * TILE;
  });
  expect(atBank).toBe(true);
  await page.keyboard.press('Space');
  const result = await game.run(() => {
    const depths = new Set();
    for (let n = 0; n < 130; n++) {
      update(MAX_STEP);
      // The swim state lasts until the whole foot box clears the bank.
      if (player.swimming && groundAt(player.x, player.y - 1) === T.WATER)
        depths.add(waterDepthAt(player.x, player.y - 1));
    }
    keys.clear();
    return { depths: [...depths], out: !player.swimming && player.x > (OX + 56) * TILE };
  });
  expect(result).toEqual({ depths: [6], out: true });
});

test('Hawk Rock carries a swimmer east over the live falls to the sea', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    loop.update = () => {};
    const i = rapids.findIndex((v, j) => v && map[j + 1] === T.FALL && rapids[j + MAP_W] && rapids[j - MAP_W]);
    const x = ((i % MAP_W) + 0.5) * TILE;
    const y = (Math.floor(i / MAP_W) + 0.6) * TILE;
    Object.assign(player, { x, y, swimming: true });
    const current = currentAt(x, y);
    for (let n = 0; n < 80; n++) update(MAX_STEP);
    return { current, swept: stats.swept, below: player.x > x + TILE, swimming: player.swimming };
  });
  expect(result).toEqual({ current: [120, 0], swept: 1, below: true, swimming: true });
});

test('a second pour spreads downhill first and cannot climb out of a hollow', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    const offsets = [-1, 1, -MAP_W, MAP_W];
    const i = map.findIndex((t, j) => {
      if (t !== T.GRASS || !offsets.every((k) => map[j + k] === T.GRASS)) return false;
      const x = ((j % MAP_W) + 1) * TILE,
        y = Math.floor(j / MAP_W) * TILE;
      return !solidAt(x + 3, y + 3, x + TILE - 3, y + TILE - 3);
    });
    tileHeight[i] = 2;
    for (const k of offsets) tileHeight[i + k] = 2;
    tileHeight[i + 1] = 1;
    pourPuddle(i);
    pourPuddle(i);
    const downhill = !!tilePuddle[i + 1];
    for (const k of offsets) tileHeight[i + 1 + k] = 2;
    pourPuddle(i + 1);
    return { downhill, size: puddles.size };
  });
  expect(result).toEqual({ downhill: true, size: 2 });
});

test('a log caught in ice floats again after the thaw', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    loop.update = () => {};
    const x = (OX + 54.5) * TILE,
      y = (OY + 40.5) * TILE;
    spawnDrop('wood', x, y, 0, 0, 0);
    const log = drops.at(-1);
    Object.assign(log, { floating: true, left: true, z: 0, vz: 0 });
    affectGround(['cold'], x, y, 1);
    updateDrops(MAX_STEP);
    const frozen = !log.floating;
    hurryBack((OY + 40) * MAP_W + OX + 54);
    for (let n = 0; n < 10; n++) updateFeatures(0.1);
    updateDrops(MAX_STEP);
    return { frozen, floating: log.floating };
  });
  expect(result).toEqual({ frozen: true, floating: true });
});

test('surface highlights cross tile seams, stay fixed to the world and only touch water', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    loop.update = () => {};
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const x = (OX + 50) * TILE;
    const y = (OY + 35) * TILE;
    const w = 10 * TILE,
      h = 16 * TILE;
    const surfaceFrame = (pan) => {
      ctx.clearRect(0, 0, w + pan, h);
      drawWaterSurface(x - pan, y);
      return ctx.getImageData(pan, 0, w, h).data;
    };
    affectGround(['cold'], (OX + 53.5) * TILE, (OY + 40.5) * TILE, 1);
    state.time = 0;
    const initial = surfaceFrame(0);
    let animated = false,
      crossed = false,
      clipped = true,
      worldAligned = true;
    for (let n = 0; n < 24; n++) {
      state.time = n / 12;
      const pixels = surfaceFrame(0);
      if (n === 1) animated = pixels.some((value, k) => value !== initial[k]);
      if (!n) {
        const shifted = surfaceFrame(9);
        worldAligned = pixels.every((value, k) => value === shifted[k]);
      }
      for (let k = 0; k < w * h; k++) {
        if (!pixels[k * 4 + 3]) continue;
        const col = k % w,
          row = Math.floor(k / w);
        if (groundAt(x + col, y + row) !== T.WATER) clipped = false;
        if (row === 6 * TILE && pixels[(k - w) * 4 + 3]) crossed = true;
      }
    }
    ctx.restore();
    return { animated, crossed, clipped, worldAligned };
  });
  expect(result).toEqual({ animated: true, crossed: true, clipped: true, worldAligned: true });
});

test('waterfalls animate across both south-facing and east-facing faces with live flow', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    loop.update = () => {};
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const sample = (tx, ty, t) => {
      state.time = t;
      ctx.clearRect(0, 0, TILE, TILE);
      drawWaterfall(tx, ty, 0, 0);
      return [...ctx.getImageData(0, 0, TILE, TILE).data];
    };
    const southA = sample(OX + 54, OY + 43, 0.2);
    const southB = sample(OX + 54, OY + 43, 0.5);
    const eastIdx = rapids.findIndex((v, j) => v && map[j + 1] === T.FALL);
    const eastX = (eastIdx % MAP_W) + 1;
    const eastY = Math.floor(eastIdx / MAP_W);
    const eastA = sample(eastX, eastY, 0.2);
    const eastB = sample(eastX, eastY, 0.5);
    ctx.restore();
    return {
      southDrawn: southA.some((v, k) => k % 4 === 3 && v > 0),
      southAnimated: southA.some((v, k) => v !== southB[k]),
      eastDrawn: eastA.some((v, k) => k % 4 === 3 && v > 0),
      eastAnimated: eastA.some((v, k) => v !== eastB[k]),
      eastDetected: fallInfo(eastY * MAP_W + eastX).east,
    };
  });
  expect(result).toEqual({
    southDrawn: true,
    southAnimated: true,
    eastDrawn: true,
    eastAnimated: true,
    eastDetected: true,
  });
});

test('freezing both above and below the waterfall dries every waterfall row completely', async ({ game }) => {
  await game.at('leftHome');
  const dry = await game.run(() => {
    loop.update = () => {};
    for (let k = 0; k < 3; k++) {
      affectGround(['cold'], (OX + 53.5 + k) * TILE, (OY + 42.5) * TILE, 1);
      affectGround(['cold'], (OX + 53.5 + k) * TILE, (OY + 45.5) * TILE, 1);
    }
    for (let n = 0; n < 60; n++) updateFeatures(0.1);
    return [43, 44].every((y) => [53, 54, 55].every((x) => map[(OY + y) * MAP_W + OX + x] === T.CLIFF));
  });
  expect(dry).toBe(true);
});
