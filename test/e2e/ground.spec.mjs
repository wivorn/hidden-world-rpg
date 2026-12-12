import { test, expect } from './game.mjs';

// Ground that changes for a while and then changes back (js/world/ground.js), and what changes it (GROUND in
// js/world/reactions.js).

// The middle of the tile of `kind` nearest the player whose neighbours are all the same, put on window.testSpot.
const findSpot = (game, kind) =>
  game.run((name) => {
    let best = null;
    for (let i = 0; i < MAP_W * MAP_H; i++) {
      if (map[i] !== T[name]) continue;
      if (name === 'GRASS' && [-1, 1, -MAP_W, MAP_W].some((n) => map[i + n] !== T.GRASS)) continue;
      const [x, y] = [((i % MAP_W) + 0.5) * TILE, (Math.floor(i / MAP_W) + 0.5) * TILE];
      const d = Math.hypot(x - player.x, y - player.y);
      if (d > 60 && !(best && best.d <= d)) best = { i, x, y, d };
    }
    window.testSpot = best;
    return best.i;
  }, kind);
const kindThere = (game) => game.run(() => Object.keys(T).find((k) => T[k] === map[testSpot.i]));
const affect = (game, effect) => game.run((e) => affectGround([e], testSpot.x, testSpot.y, 2), effect);
const nearlyOver = (game) => game.run(() => (groundChanges.get(testSpot.i).left = 0.5));

test('fire burns grass black, so it will not burn again till it grows back', async ({ game }) => {
  await game.at('leftHome');
  await findSpot(game, 'GRASS');
  await affect(game, 'flame');
  expect(await kindThere(game)).toBe('SCORCHED');
  expect(await game.run(() => burnable(map[testSpot.i]))).toBe(false);
  await nearlyOver(game);
  await game.play(1);
  expect(await kindThere(game)).toBe('GRASS');
});

test('a soaking, or rain, brings burnt grass back sooner', async ({ game }) => {
  await game.at('leftHome');
  await findSpot(game, 'GRASS');
  await affect(game, 'flame');
  await game.run(() => Object.assign(weather, { kind: 'rain', want: 'rain', level: 1, left: 999 }));
  const before = await game.run(() => groundChanges.get(testSpot.i).left);
  await game.play(2);
  expect(before - (await game.run(() => groundChanges.get(testSpot.i).left))).toBeGreaterThan(4);
  await affect(game, 'wet');
  await game.play(6);
  expect(await kindThere(game)).toBe('GRASS');
});

test('burnt grass frozen over thaws back to burnt grass', async ({ game }) => {
  await game.at('leftHome');
  await findSpot(game, 'GRASS');
  await affect(game, 'flame');
  await affect(game, 'cold');
  expect(await kindThere(game)).toBe('ICE');
  await affect(game, 'thaw');
  await game.play(0.5);
  expect(await kindThere(game)).toBe('SCORCHED');
  await nearlyOver(game);
  await game.play(1);
  expect(await kindThere(game)).toBe('GRASS');
});

test('water turns dirt to mud, which dries, sooner for a fire', async ({ game }) => {
  await game.at('leftHome');
  await findSpot(game, 'DIRT');
  await affect(game, 'wet');
  expect(await kindThere(game)).toBe('MUD');
  await affect(game, 'flame');
  await game.play(0.5);
  expect(await kindThere(game)).toBe('DIRT');
});

test('lava crusts over to walk on, and waits for whoever is on it before it melts', async ({ game }) => {
  await game.at('leftHome');
  await findSpot(game, 'LAVA');
  await affect(game, 'wet');
  expect(await kindThere(game)).toBe('CRUST');
  const stands = await game.run(() => {
    Object.assign(player, { x: testSpot.x, y: testSpot.y + 2 });
    groundChanges.get(testSpot.i).left = 0.5;
    return isLand(tileAt(Math.floor(player.x / TILE), Math.floor(player.y / TILE)));
  });
  expect(stands).toBe(true);
  await game.play(2);
  expect(await kindThere(game)).toBe('CRUST');
  await game.run(() => Object.assign(player, { x: testSpot.x - 200 }));
  await game.play(2);
  expect(await kindThere(game)).toBe('LAVA');
});

test('changed ground comes back after saving and continuing, and then changes back', async ({ game, page }) => {
  await game.at('leftHome');
  const i = await findSpot(game, 'GRASS');
  await affect(game, 'flame');
  await affect(game, 'cold');
  await game.run(() => saveGame());
  await page.goto('/');
  await page.click('#continue');
  await page.waitForFunction(() => started && !state.fade);
  const back = await game.run((at) => {
    const kinds = [map[at]];
    hurryBack(at);
    for (let t = 0; t < 0.2; t += MAX_STEP) update(MAX_STEP);
    kinds.push(map[at]);
    hurryBack(at);
    for (let t = 0; t < 0.2; t += MAX_STEP) update(MAX_STEP);
    kinds.push(map[at]);
    return kinds.map((t) => Object.keys(T).find((k) => T[k] === t));
  }, i);
  expect(back).toEqual(['ICE', 'SCORCHED', 'GRASS']);
});

test('repainting only the tiles that changed leaves the ground as painting it all afresh would', async ({ game }) => {
  await game.at('leftHome');
  const differ = await game.run(() => {
    const hall = isle('hawk');
    // shores, the trail past the steps, the stream, lava, the mountain's ledges, Hawk Rock's cliffs, the frozen isle
    const spots = [
      [player.x / TILE, player.y / TILE],
      [208, 172],
      [226, 172],
      [250, 62],
      [246, 145],
      [hall.x - 12, hall.y + 7],
      [70, 60],
      [OX + 85, OY + 98],
    ];
    const out = [];
    for (const [tx, ty] of spots) {
      const [x, y] = [tx * TILE, ty * TILE];
      for (const effects of [['flame'], ['wet'], ['cold']]) {
        // the ground in view painted, then changed and painted again tile by tile
        drawGround(document.createElement('canvas').getContext('2d'), x - 300, y - 200, 600, 400);
        for (let k = 0; k < 5; k++) affectGround(effects, x + (k - 2) * 37, y + ((k * 53) % 90) - 45, 14);
        updateFeatures(0);
        for (const [k, c] of chunks) {
          const ci = k % CW;
          const cj = Math.floor(k / CW);
          if (Math.abs((ci + 0.5) * CHUNK_PX - x) > 500 || Math.abs((cj + 0.5) * CHUNK_PX - y) > 400) continue;
          const pixels = (canvas) => canvas.getContext('2d').getImageData(0, 0, CHUNK_PX, CHUNK_PX).data;
          const now = pixels(c);
          const whole = pixels(paintChunk(makeCanvas(CHUNK_PX, CHUNK_PX), ci, cj));
          let wrong = 0;
          // but for a browser rounding a see-through colour a shade differently
          for (let p = 0; p < whole.length; p++) if (Math.abs(now[p] - whole[p]) > 3) wrong++;
          if (wrong) out.push([Math.round(tx), Math.round(ty), effects[0], wrong]);
        }
      }
    }
    return { out, changed: groundChanges.size };
  });
  expect(differ.out).toEqual([]);
  expect(differ.changed).toBeGreaterThan(40);
});

// The player stood just below testSpot, facing it, with `tool` in hand.
const faceSpot = (game, tool) =>
  game.run((id) => {
    for (const each of ['torch', 'wateringCan', 'bow']) bag[each] = 1;
    hotbar.splice(0, hotbar.length, 'torch', 'wateringCan', 'bow');
    Object.assign(player, { x: testSpot.x, y: testSpot.y + 14, dir: 'up' });
    updateCamera(0, true);
    selectHand(hotbar.indexOf(id));
  }, tool);

test('SHIFT+F with a lit torch burns the grass ahead, which spreads but not to trees; F puts it out', async ({
  game,
  page,
}) => {
  await game.at('leftHome');
  await findSpot(game, 'GRASS');
  await faceSpot(game, 'torch');
  await game.run(() => Object.assign(flame, { out: true, left: TORCH_BURN }));
  await game.play(0.1);
  expect(await game.run(() => toolHint())).toContain('SHIFT+F  Burn the grass');
  // a pine right by the fire
  await game.run(() => {
    window.testPine = state.hittables.find((t) => kindOf(t) === 'tree' && !t.hidden);
    Object.assign(testPine, { x: testSpot.x + 8, y: testSpot.y + 4 });
  });
  await page.keyboard.press('Shift+F');
  // the torch is pushed out ahead first
  expect(await game.run(() => !!player.thrust)).toBe(true);
  await game.play(0.3);
  expect(await game.run(() => marks.some((m) => m.kind === 'flames' && m.tile === testSpot.i))).toBe(true);
  await game.play(1.2);
  expect(await kindThere(game)).toBe('SCORCHED');
  expect(await game.run(() => [flame.out, testPine.burnT === undefined])).toEqual([true, true]);
  // a dragon's fire does catch it
  await game.run(() => {
    hurryBack(testSpot.i);
    for (let t = 0; t < 0.2; t += MAX_STEP) update(MAX_STEP);
    breathHit(testSpot.x, testSpot.y, 'fire', state.PLASMA, false);
  });
  await game.play(1.2);
  expect(await game.run(() => testPine.burnT !== undefined)).toBe(true);
  await page.keyboard.press('f');
  expect(await game.run(() => flame.out)).toBe(false);
});

test('the watering can turns the dirt ahead to mud', async ({ game, page }) => {
  await game.at('leftHome');
  await findSpot(game, 'DIRT');
  await faceSpot(game, 'wateringCan');
  await game.play(0.1);
  expect(await game.run(() => toolHint())).toBe('F  Wet the dirt');
  await page.keyboard.press('f');
  await game.play(1);
  expect(await kindThere(game)).toBe('MUD');
});

test('the watering can pours freely anywhere, indoors and in all four directions', async ({ game, page }) => {
  await game.at('leftHome');
  await findSpot(game, 'GRASS');
  await faceSpot(game, 'wateringCan');
  await game.play(0.1);
  expect(await game.run(() => toolHint())).toBe('F  Water');

  // the frames are held, and the game played on by hand: a splash's ring is gone in a moment
  await game.run(() => {
    loop.update = () => {};
  });
  // Pouring in all four directions starts cleanly, keeps droplets visible in flight, and depth-sorts north drops behind
  const results = {};
  for (const dir of ['right', 'left', 'down', 'up']) {
    await game.run((d) => {
      player.dir = d;
      player.pour = null;
      for (let i = 0; i < 40; i++) updateFarm(0.05);
      particles.length = 0;
    }, dir);
    await page.keyboard.press('f');
    const started = await game.run(() => Boolean(player.pour && player.pour.free));
    await game.play(0.45);
    const mid = await game.run(() => {
      const items = cropItems(cam.x, cam.y);
      return {
        drops: items.length,
        ys: items.map((it) => it.y - player.y),
        stillPouring: Boolean(player.pour),
      };
    });
    await game.play(0.45);
    const after = await game.run(() => ({
      done: player.pour === null,
      rings: particles.some((p) => p.type === 'ring'),
    }));
    results[dir] = { started, mid, after };
  }
  for (const dir of ['right', 'left', 'down', 'up']) {
    expect(results[dir].started).toBe(true);
    expect(results[dir].mid.drops).toBeGreaterThan(0);
    expect(results[dir].after.done).toBe(true);
    expect(results[dir].after.rings).toBe(true);
  }
  expect(results.up.mid.ys.every((dy) => dy < 0)).toBe(true);
  expect(results.down.mid.ys.every((dy) => dy > 0)).toBe(true);

  // Indoors too: no refusal, hint is 'F  Water', and droplets render indoors
  await game.at('newGame');
  await game.run(() => {
    bag.backpack = 1;
    bag.wateringCan = 1;
    hotbar.splice(0, hotbar.length, 'wateringCan');
    selectHand(0);
  });
  await game.play(0.1);
  expect(await game.run(() => [state.indoors === ROOMS.home, toolHint()])).toEqual([true, 'F  Water']);
  await page.keyboard.press('f');
  await game.play(0.45);
  expect(await game.run(() => Boolean(player.pour) && cropItems(cam.x, cam.y).length > 0)).toBe(true);
});

test('the watering can runs dry, and fills again only by water', async ({ game, page }) => {
  await game.at('leftHome');
  await findSpot(game, 'GRASS');
  await faceSpot(game, 'wateringCan');
  const pourOnce = async () => {
    await page.keyboard.press('f');
    await game.play(1);
    return game.run(() => canWater.left);
  };
  const full = await game.run(() => CAN_FULL);
  expect(await pourOnce()).toBe(full - 1);
  await game.run(() => (canWater.left = 1));
  expect(await pourOnce()).toBe(0);
  const bar = () =>
    game.run(() => hotbarEl.querySelector('[data-item="wateringCan"] .burn').style.getPropertyValue('--burn'));
  expect(+(await bar())).toBe(0);
  // empty, and nowhere near water: no more comes out
  expect(await game.run(() => toolHint())).toContain('empty');
  await page.keyboard.press('f');
  expect(await game.run(() => !!player.pour)).toBe(false);
  // at the edge of the river, facing it
  await game.run(() => {
    for (let i = MAP_W; i < MAP_W * (MAP_H - 1); i++) {
      const [x, y] = [((i % MAP_W) + 0.5) * TILE, (Math.floor(i / MAP_W) + 0.7) * TILE];
      if (map[i] !== T.GRASS || map[i + 1] !== T.WATER || !inland[i + 1] || blocked(x - 5, y - 4, x + 5, y, player))
        continue;
      Object.assign(player, { x: x + 2, y, dir: 'right' });
      break;
    }
  });
  expect(await game.run(() => toolHint())).toBe('F  Fill the watering can');
  expect(await pourOnce()).toBe(full);
  expect(+(await bar())).toBe(1);
  // full, it pours instead, and what's left is saved
  expect(await pourOnce()).toBe(full - 1);
  await game.run(() => saveGame());
  await page.goto('/');
  await page.click('#continue');
  await page.waitForFunction(() => started && !state.fade);
  expect(await game.run(() => canWater.left)).toBe(full - 1);
});

test('a fire arrow burns the grass where it comes down', async ({ game }) => {
  await game.at('leftHome');
  await findSpot(game, 'GRASS');
  const landed = await game.run(() => {
    arrows.push({ x: testSpot.x, y: testSpot.y, vx: 0, vy: 0, t: 0, life: 0.1, lob: 0, fire: true });
    for (let t = 0; t < 0.3; t += MAX_STEP) update(MAX_STEP);
    return marks.some((m) => m.kind === 'flames' && m.small);
  });
  expect(landed).toBe(true);
  await game.play(1);
  expect(await kindThere(game)).toBe('SCORCHED');
});

test('a burnt patch moves no borders: no tile is split between burnt and green, and shores and paths stay put', async ({
  game,
}) => {
  await game.at('leftHome');
  const moved = await game.run(() => {
    // the grass along every path and shore near the village, a third of it burnt here and there
    const splits = () => {
      const out = [];
      for (let y = OY + 30; y < OY + 110; y++)
        for (let x = OX; x < OX + 130; x++) {
          const s = splitAt(x, y);
          out.push(s ? `${s.sx},${s.sy}` : '');
        }
      return out;
    };
    const before = splits();
    let burnt = 0;
    for (let y = OY + 30; y < OY + 110; y++)
      for (let x = OX; x < OX + 130; x++)
        if (chars(tileAt(x, y)) && (x * 7 + y * 13) % 3 === 0) {
          changeGround(y * MAP_W + x, T.SCORCHED, 60);
          burnt++;
        }
    const after = splits();
    return { burnt: burnt > 500, moved: after.filter((s, k) => s !== before[k]).length };
  });
  expect(moved).toEqual({ burnt: true, moved: 0 });
});

// ---------- ice, puddles and slipping ----------

const puddleThere = (game) => game.run(() => tilePuddle[testSpot.i] === 1);

test('fire melts ice into a puddle, which is too wet to burn, freezes again and dries up', async ({ game }) => {
  await game.at('leftHome');
  await findSpot(game, 'GRASS');
  await affect(game, 'cold');
  await affect(game, 'thaw');
  expect([await kindThere(game), await puddleThere(game)]).toEqual(['GRASS', true]);
  // still grass, but it won't catch
  await affect(game, 'flame');
  await game.run(() => kindle(testSpot.x, testSpot.y));
  expect(await kindThere(game)).toBe('GRASS');
  expect(await game.run(() => marks.some((m) => m.kind === 'flames' && m.tile === testSpot.i))).toBe(false);
  await affect(game, 'cold');
  expect([await kindThere(game), await puddleThere(game)]).toEqual(['ICE', false]);
  await affect(game, 'thaw');
  await game.run(() => puddles.set(testSpot.i, 0.5));
  await game.play(1);
  expect([await kindThere(game), await puddleThere(game)]).toEqual(['GRASS', false]);
  await affect(game, 'flame');
  expect(await kindThere(game)).toBe('SCORCHED');
});

test('the watering can leaves a puddle on grass, which stays grass', async ({ game, page }) => {
  await game.at('leftHome');
  await findSpot(game, 'GRASS');
  await faceSpot(game, 'wateringCan');
  await page.keyboard.press('f');
  await game.play(1);
  // just the one tile, near where the water came down
  expect(await game.run(() => puddles.size)).toBe(1);
  expect(await game.run(() => [...puddles.keys()].every((i) => map[i] === T.GRASS))).toBe(true);
});

test('pouring on a puddle again spreads it a tile at a time, up to a limit', async ({ game, page }) => {
  await game.at('leftHome');
  await findSpot(game, 'GRASS');
  await faceSpot(game, 'wateringCan');
  const sizes = [];
  for (let pours = 0; pours < 3; pours++) {
    await page.keyboard.press('f');
    await game.play(1);
    sizes.push(await game.run(() => puddles.size));
  }
  expect(sizes).toEqual([1, 2, 3]);
  const big = await game.run(() => {
    const first = [...puddles.keys()][0];
    for (let pours = 0; pours < 20; pours++) pourPuddle(first);
    const tiles = [...puddles.keys()];
    const level = tiles.every((i) => holdsPuddle(i) && tileHeight[i] === tileHeight[first]);
    return { most: PUDDLE_MOST, size: tiles.length, level };
  });
  expect(big).toEqual({ most: big.most, size: big.most, level: true });
});

test('water lies in puddles, ices snow, muddies ash and dirt, and keeps mud wet', async ({ game }) => {
  await game.at('leftHome');
  const got = {};
  for (const kind of ['JUNGLE', 'HAY', 'PATH', 'ROCK', 'SAND', 'SNOW', 'ASH']) {
    await findSpot(game, kind);
    await affect(game, 'wet');
    got[kind] = [await kindThere(game), await puddleThere(game)];
  }
  expect(got).toEqual({
    JUNGLE: ['JUNGLE', true],
    HAY: ['HAY', true],
    PATH: ['PATH', true],
    ROCK: ['ROCK', true],
    SAND: ['SAND', true],
    SNOW: ['ICE', false],
    ASH: ['MUD', false],
  });
  await findSpot(game, 'DIRT');
  await affect(game, 'wet');
  await nearlyOver(game);
  await affect(game, 'wet');
  await game.play(1);
  expect(await kindThere(game)).toBe('MUD');
});

test('sand soaks water up, so there is nothing to splash in, and it pales as it dries', async ({ game }) => {
  await game.at('leftHome');
  await findSpot(game, 'SAND');
  await affect(game, 'wet');
  const splashy = () => game.run(() => inPuddle(testSpot.x, testSpot.y));
  expect(await splashy()).toBe(false);
  expect(await game.run(() => nearlyDry(testSpot.i))).toBe(false);
  await game.run(() => puddles.set(testSpot.i, 10));
  expect(await game.run(() => nearlyDry(testSpot.i))).toBe(true);
});

test('water poured on the floor at home makes a puddle there, and Mom tells you off', async ({ game, page }) => {
  await game.at('newGame');
  await game.run(() => {
    bag.backpack = 1;
    bag.wateringCan = 1;
    hotbar.splice(0, hotbar.length, 'wateringCan');
    selectHand(0);
    // rain outside doesn't keep it wet
    Object.assign(weather, { kind: 'rain', want: 'rain', level: 1, left: 999 });
    Object.assign(player, { x: (ROOMS.home.rx + 4) * TILE, y: (ROOMS.home.ry + 6) * TILE, dir: 'down' });
  });
  await page.keyboard.press('f');
  await game.play(1);
  expect(await game.run(() => [...puddles.keys()].map((i) => map[i] === T.FLOOR))).toEqual([true]);
  expect(await game.run(() => mom.bubble?.textContent)).toContain('Not on my clean floor');
  // more spreads it over the boards
  await page.keyboard.press('f');
  await game.play(1);
  expect(await game.run(() => [...puddles.keys()].map((i) => map[i] === T.FLOOR))).toEqual([true, true]);
  await game.run(() => [...puddles.keys()].forEach((i) => puddles.set(i, 0.5)));
  await game.play(1);
  expect(await game.run(() => puddles.size)).toBe(0);
});

test('a pond that is always frozen melts to a puddle too, and freezes over again', async ({ game }) => {
  await game.at('leftHome');
  await findSpot(game, 'ICE');
  await affect(game, 'thaw');
  expect([await kindThere(game), await puddleThere(game)]).toEqual(['SNOW', true]);
  await nearlyOver(game);
  await game.play(1);
  expect([await kindThere(game), await puddleThere(game)]).toEqual(['ICE', false]);
});

test('ice on water melts back to water, with no puddle', async ({ game }) => {
  await game.at('leftHome');
  await findSpot(game, 'WATER');
  await affect(game, 'cold');
  expect(await kindThere(game)).toBe('ICE');
  await affect(game, 'thaw');
  await game.play(0.5);
  expect([await kindThere(game), await puddleThere(game)]).toEqual(['WATER', false]);
});

test('puddles are saved, and stay while it rains', async ({ game, page }) => {
  await game.at('leftHome');
  const i = await findSpot(game, 'GRASS');
  await affect(game, 'cold');
  await affect(game, 'thaw');
  await game.run(() => saveGame());
  await page.goto('/');
  await page.click('#continue');
  await page.waitForFunction(() => started && !state.fade);
  expect(await game.run((k) => [tilePuddle[k], map[k] === T.GRASS], i)).toEqual([1, true]);
  const rest = await game.run((k) => {
    Object.assign(weather, { kind: 'rain', want: 'rain', level: 1, left: 999 });
    puddles.set(k, 0.5);
  }, i);
  expect(rest).toBeUndefined();
  await game.play(2);
  expect(await game.run((k) => tilePuddle[k], i)).toBe(1);
});

test('animals slide on ice after they stop, but not on grass', async ({ game }) => {
  await game.at('leftHome');
  await findSpot(game, 'GRASS');
  const ran = await game.run(() => {
    // an animal running for half a second and then stopping, on grass or on ice: how far it slid on
    const run = (kind, frozen) => {
      const beast = { kind, state: 'idle', x: testSpot.x, y: testSpot.y + 4, dir: 'right' };
      if (frozen) affectGround(['cold'], testSpot.x, testSpot.y, 160);
      let stopped = 0;
      for (let beat = 0; beat < 120; beat++) {
        const running = beat < 30;
        onFooting(beast, 1 / 60, () => running && move(beast, 1.2, 0));
        if (running) stopped = beast.x;
      }
      if (frozen) for (const k of groundChanges.keys()) hurryBack(k);
      return beast.x - stopped;
    };
    return { grass: run('deer', false), deer: run('deer', true), sheep: run(undefined, true) };
  });
  expect(ran.grass).toBe(0);
  expect(ran.deer).toBeGreaterThan(3);
  expect(ran.sheep).toBeGreaterThan(3);
});

test('lava beside a crusted tile draws no rim along it, as beside more lava', async ({ game }) => {
  await game.at('leftHome');
  const same = await game.run(() => {
    const i = Array.from(map).findIndex(
      (t, j) => t === T.LAVA && j < MAP_W * MAP_H && [1, -1, MAP_W, -MAP_W, 2].every((n) => map[j + n] === T.LAVA),
    );
    const [x, y] = [i % MAP_W, Math.floor(i / MAP_W)];
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = TILE;
    const g = canvas.getContext('2d');
    // the column of pixels along its east side
    const eastEdge = () => {
      g.setTransform(1, 0, 0, 1, -x * TILE, -y * TILE);
      groundTile(g, x, y);
      return Array.from(g.getImageData(TILE - 2, 0, 2, TILE).data).join();
    };
    const before = eastEdge();
    changeGround(i + 1, T.CRUST, 30);
    return eastEdge() === before;
  });
  expect(same).toBe(true);
});
