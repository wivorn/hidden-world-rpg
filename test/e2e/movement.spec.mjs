import { test, expect } from './game.mjs';

// Movement and collision (js/core/collision.js, js/player/movement.js, js/world/mountain.js):
// contact resolution, depenetration, corner sliding, tunnelling guard, elevation rules, unified velocity,
// analog joystick input, diagonal facing, soft separation and per-entity footprints.

test('walking and sprinting into a wall stop flush at contact with no speed-dependent gap', async ({ game }) => {
  await game.at('leftHome');
  const gaps = await game.run(() => {
    loop.update = () => {};
    animals.length = 0;
    // a wide building wall so corner-nudging doesn't slide around it
    const hall = objects.find((o) => o.col && !o.col.off && o.col.y1 - o.col.y0 >= 24 && o.y < MAP_H * TILE);
    const midY = (hall.col.y0 + hall.col.y1) / 2;
    const runInto = (sprint) => {
      Object.assign(player, { x: hall.col.x0 - 24, y: midY, dir: 'right', stamina: 1, winded: false });
      player.vel = null;
      keys.add('ArrowRight');
      if (sprint) keys.add('ShiftLeft');
      for (let t = 0; t < 0.8; t += MAX_STEP) update(MAX_STEP);
      keys.delete('ArrowRight');
      keys.delete('ShiftLeft');
      return { gap: hall.col.x0 - (player.x + 5), vx: player.vel?.vx ?? 0 };
    };
    return { walk: runInto(false), sprint: runInto(true) };
  });
  expect(gaps.walk.gap).toBeGreaterThanOrEqual(0);
  expect(gaps.walk.gap).toBeLessThan(0.5);
  expect(gaps.sprint.gap).toBeGreaterThanOrEqual(0);
  expect(gaps.sprint.gap).toBeLessThan(0.5);
  // hitting a wall genuinely zeroes velocity along that axis
  expect(gaps.walk.vx).toBe(0);
  expect(gaps.sprint.vx).toBe(0);
});

test('an entity overlapping a collider can step out of it, never deeper in', async ({ game }) => {
  await game.at('leftHome');
  const res = await game.run(() => {
    loop.update = () => {};
    const tree = state.hittables.find((o) => o.key === 'pine' && o.col && !o.col.off && o.y < MAP_H * TILE);
    // place player overlapping the left edge of the collider by 2px
    Object.assign(player, { x: tree.col.x0 - 3, y: (tree.col.y0 + tree.col.y1) / 2 + 2 });
    const startX = player.x;
    const deeper = move(player, 1.5, 0, true);
    const afterDeeper = player.x;
    const out = move(player, -1.5, 0, true);
    const afterOut = player.x;
    return { startX, deeper, afterDeeper, out, afterOut };
  });
  expect(res.deeper).toBe(false);
  expect(res.afterDeeper).toBe(res.startX);
  expect(res.out).toBe(true);
  expect(res.afterOut).toBeLessThan(res.startX);
});

test('a fast movement step cannot tunnel through a thin 3px fence', async ({ game }) => {
  await game.at('leftHome');
  const stopped = await game.run(() => {
    loop.update = () => {};
    const fence = objects.find((o) => o.key === 'fenceH' && o.col && !o.col.off && o.y < MAP_H * TILE);
    Object.assign(player, { x: fence.x, y: fence.col.y1 + 6, swimming: false, flying: false });
    move(player, 0, -24, true, true);
    return player.y >= fence.col.y1 - 0.01;
  });
  expect(stopped).toBe(true);
});

test('corner nudging works on mostly-axial diagonal input and prefers the lean side', async ({ game }) => {
  await game.at('leftHome');
  const slid = await game.run(() => {
    loop.update = () => {};
    const tree = state.hittables.find((o) => o.key === 'pine' && o.col && !o.col.off && o.y < MAP_H * TILE);
    // align just inside the bottom edge of the collider so downward slide clears in <= 4px
    Object.assign(player, { x: tree.col.x0 - 5.1, y: tree.col.y1 + 2.5, swimming: false, flying: false });
    const y0 = player.y;
    move(player, 1.8, 0.25, false, true);
    return player.y - y0;
  });
  expect(slid).toBeGreaterThan(0);
});

test('straddling a ledge seam allows stepping down only, and mud beside a ledge stays blocked', async ({ game }) => {
  await game.at('leftHome');
  const res = await game.run(() => {
    loop.update = () => {};
    // find an east-west sheer ledge end (higher on left, lower on right by 1 level)
    let ledge = null;
    for (let i = 0; i < MAP_W * MAP_H && !ledge; i++) {
      const x = i % MAP_W;
      const y = Math.floor(i / MAP_W);
      if (
        isLand(map[i]) &&
        isLand(map[i + 1]) &&
        !tileSlope[i] &&
        heightAt(x, y) === heightAt(x + 1, y) + 1 &&
        !splitAt(x, y) &&
        !splitAt(x + 1, y)
      )
        ledge = [x, y];
    }
    const [lx, ly] = ledge;
    const seamX = (lx + 1) * TILE;
    const seamY = ly * TILE + 10;
    Object.assign(player, { x: seamX, y: seamY, swimming: false, flying: false });
    const up = move(player, -1.5, 0, true, true);
    Object.assign(player, { x: seamX, y: seamY });
    const down = move(player, 1.5, 0, true, true);

    // wetting ground into mud beside a sheer 1-level ledge must not open a slope up the cliff
    const rightIdx = ly * MAP_W + lx + 1;
    const prev = map[rightIdx];
    setTileAt(rightIdx, T.MUD);
    const mudBlocked = acrossLevels((lx + 1) * TILE - 5, ly * TILE + 6, (lx + 1) * TILE + 5, ly * TILE + 10);
    setTileAt(rightIdx, prev);
    return { up, down, mudBlocked };
  });
  expect(res.up).toBe(false);
  expect(res.down).toBe(true);
  expect(res.mudBlocked).toBe(true);
});

test('arrows fly down off cliffs and across ledge seams without sticking in midair', async ({ game }) => {
  await game.at('leftHome');
  const flew = await game.run(() => {
    loop.update = () => {};
    // find the Great Hall terrace brink above the 2-row cliff face
    let spot = null;
    for (let x = OX + 40; x < OX + 130 && !spot; x++) {
      if (
        heightAt(x, OY + 42) === 2 &&
        tileAt(x, OY + 43) === T.CLIFF &&
        tileAt(x, OY + 44) === T.CLIFF &&
        isLand(tileAt(x, OY + 45))
      )
        spot = [x, OY + 42];
    }
    const [tx, ty] = spot;
    const x = (tx + 0.5) * TILE;
    const y = ty * TILE + 10;
    arrows.length = 0;
    arrows.push({ x, y, h: 9, h0: 9, startH: 2, vx: 0, vy: 200, t: 0, life: 0.4, lob: 6, stuck: 0, fire: false });
    for (let t = 0; t < 0.25; t += MAX_STEP) update(MAX_STEP);
    const a = arrows[0];
    return { stuck: a ? a.stuck : -1, y: a ? a.y : 0, pastCliff: a ? a.y > (OY + 45) * TILE : false };
  });
  expect(flew.stuck).toBe(0);
  expect(flew.pastCliff).toBe(true);
});

test('analog joystick scales walking speed and diagonal wall sliding keeps full speed', async ({ game }) => {
  await game.at('leftHome');
  const res = await game.run(() => {
    loop.update = () => {};
    animals.length = 0;
    // open grass patch
    let open = null;
    for (let i = 0; i < MAP_W * MAP_H && !open; i++) {
      const [tx, ty] = [i % MAP_W, Math.floor(i / MAP_W)];
      let ok = true;
      for (let dy = -1; dy <= 1 && ok; dy++)
        for (let dx = -1; dx <= 6 && ok; dx++) ok = tileAt(tx + dx, ty + dy) === T.GRASS;
      if (ok && !solidAt((tx - 1) * TILE, (ty - 1) * TILE, (tx + 7) * TILE, (ty + 2) * TILE)) open = [tx, ty];
    }
    const [ox, oy] = open;
    const walkWithStick = (dx) => {
      Object.assign(player, { x: (ox + 0.5) * TILE, y: (oy + 0.7) * TILE, dir: 'right', swimming: false });
      player.vel = null;
      const from = player.x;
      startStick({ pointerId: 1 }, { x: 100, y: 100 });
      moveStick({ x: 100 + dx, y: 100 });
      for (let t = 0; t < 0.5; t += MAX_STEP) update(MAX_STEP);
      endStick();
      return player.x - from;
    };
    const gentle = walkWithStick(18);
    const full = walkWithStick(40);

    // diagonal wall sliding preserves full speed along the free axis (not ~71%)
    const hall = objects.find((o) => o.col && !o.col.off && o.col.x1 - o.col.x0 >= 60 && o.y < MAP_H * TILE);
    const clearX = hall.col.x0 + 10;
    Object.assign(player, { x: clearX, y: hall.col.y1 + 4, dir: 'right', swimming: false });
    player.vel = null;
    keys.add('ArrowRight');
    keys.add('ArrowUp');
    for (let t = 0; t < 0.4; t += MAX_STEP) update(MAX_STEP);
    keys.delete('ArrowRight');
    keys.delete('ArrowUp');
    const wallSlide = player.x - clearX;

    // diagonal sticky facing in faceToward
    player.dir = 'right';
    faceToward(player, 1, 1);
    const keptRight = player.dir;
    player.dir = 'left';
    faceToward(player, 1, 1);
    const turnedDown = player.dir;

    return { gentle, full, wallSlide, keptRight, turnedDown };
  });
  expect(res.gentle).toBeGreaterThan(2);
  expect(res.gentle).toBeLessThan(res.full * 0.6);
  expect(res.wallSlide).toBeGreaterThan(22);
  expect(res.keptRight).toBe('right');
  expect(res.turnedDown).toBe('down');
});

test('overlapping villagers and player separate smoothly without pushing NPCs, and animals have proportional footprints', async ({
  game,
}) => {
  await game.at('leftHome');
  const res = await game.run(() => {
    loop.update = () => {};
    const npc = npcs.find((n) => n !== mom);
    Object.assign(npc, { x: player.x, y: player.y, talkT: 0, state: 'idle', timer: 5 });
    const [nx0, ny0] = [npc.x, npc.y];
    for (let t = 0; t < 0.5; t += MAX_STEP) update(MAX_STEP);
    const separated = Math.hypot(player.x - npc.x, player.y - npc.y);
    const overlapNpcMoved = Math.hypot(npc.x - nx0, npc.y - ny0);

    // walking straight into the NPC never pushes them
    player.x = npc.x - 14;
    player.y = npc.y;
    keys.add('KeyD');
    for (let t = 0; t < 0.5; t += MAX_STEP) update(MAX_STEP);
    keys.delete('KeyD');
    const pushedNpcMoved = Math.hypot(npc.x - nx0, npc.y - ny0);

    const rabbit = animals.find((a) => a.kind === 'rabbit');
    const deer = animals.find((a) => a.kind === 'deer');
    return { separated, overlapNpcMoved, pushedNpcMoved, rabbitW: footOf(rabbit).w, deerW: footOf(deer).w };
  });
  expect(res.separated).toBeGreaterThanOrEqual(4);
  expect(res.overlapNpcMoved).toBe(0);
  expect(res.pushedNpcMoved).toBe(0);
  expect(res.rabbitW).toBeLessThan(res.deerW);
});

test('cannot dive off high diagonal mountain ledges, swim up onto them, or walk into diagonal solid corners', async ({
  game,
}) => {
  await game.at('leftHome');
  const res = await game.run(() => {
    loop.update = () => {};
    // 1. Standing on the land half of a high diagonal coast tile (own=WATER h=0, off=LAND h>=2) cannot dive into ocean
    let diagHighDive = false;
    for (let y = 120; y <= 170 && !diagHighDive; y++) {
      for (let x = 180; x <= 305 && !diagHighDive; x++) {
        const s = splitAt(x, y);
        if (!s || !isWet(tileAt(x, y)) || heightAt(x, y) !== 0 || !standsOn(s.t) || heightAt(s.x, s.y) < 2) continue;
        const px = x * TILE + (s.sx < 0 ? 5 : 11);
        const py = y * TILE + (s.sy < 0 ? 4 : 15);
        if (!canStand(player, px, py)) continue;
        Object.assign(player, {
          x: px,
          y: py,
          dir: s.sx > 0 ? 'left' : 'right',
          swimming: false,
          flying: false,
          jumpT: -1,
        });
        state.hop = null;
        jump();
        if (state.hop) {
          diagHighDive = true;
          state.hop = null;
          player.flying = false;
        }
      }
    }

    // 2. Facing a diagonal cliff/water split tile from a high mountain tile cannot dive into ocean
    let faceDiagDive = false;
    for (let y = 120; y <= 170 && !faceDiagDive; y++) {
      for (let x = 180; x <= 305 && !faceDiagDive; x++) {
        if (!standsOn(tileAt(x, y)) || heightAt(x, y) < 2) continue;
        const s = splitAt(x, y - 1);
        if (!s || !isWet(s.t) || heightAt(s.x, s.y) !== 0 || isWet(tileAt(x, y - 1))) continue;
        const px = x * TILE + 8;
        const py = y * TILE + 4;
        if (!canStand(player, px, py)) continue;
        Object.assign(player, { x: px, y: py, dir: 'up', swimming: false, flying: false, jumpT: -1 });
        state.hop = null;
        jump();
        if (state.hop) {
          faceDiagDive = true;
          state.hop = null;
          player.flying = false;
        }
      }
    }

    // 3. Swimming in the ocean beside a high ledge (including diagonal cliff split) cannot climb onto high land
    let swimUpHigh = false;
    for (let y = 125; y <= 170 && !swimUpHigh; y++) {
      for (let x = 220; x <= 306 && !swimUpHigh; x++) {
        if (tileAt(x, y) !== T.WATER || heightAt(x, y) !== 0) continue;
        for (const [dx, dy] of [
          [-1, 0],
          [-1, 1],
          [0, 1],
        ]) {
          if (heightAt(x + dx, y + dy) < 2 && !(splitAt(x + dx, y) && heightAt(x + dx - 1, y) >= 2)) continue;
          Object.assign(player, { x: (x + 0.5) * TILE, y: (y + 0.7) * TILE, swimming: true, flying: false });
          for (let k = 0; k < 25; k++) {
            move(player, dx * 1.4, dy * 1.4, false, true);
            if (onLand(player.x, player.y)) {
              player.swimming = false;
              break;
            }
          }
          if (!player.swimming && elevationAt(player.x, player.y - 1) >= 2) {
            swimUpHigh = true;
            break;
          }
        }
      }
    }

    // 4. Touching the water half of a diagonal split tile allows stepping back out onto land, never deeper into water
    let deeperIntoDiag = null;
    let outOfDiag = null;
    for (let y = 125; y <= 170 && deeperIntoDiag === null; y++) {
      for (let x = 220; x <= 305 && deeperIntoDiag === null; x++) {
        const s = splitAt(x, y);
        if (!s || !standsOn(tileAt(x, y)) || !isWet(s.t) || s.sx !== 1 || s.sy !== -1) continue;
        Object.assign(player, { x: x * TILE + 10, y: y * TILE + 6, swimming: false, flying: false });
        deeperIntoDiag = move(player, 1.5, 0, true, true);
        outOfDiag = move(player, -1.5, 0, true, true);
      }
    }

    // 5. Sea lions never spawn on raised terraces or mountain ledges
    const highLions = seaLife.lions
      .flatMap((c) => c.members)
      .filter((m) => heightAt(m.tx, m.ty) !== 1 || tierAt(m.tx, m.ty) > 0).length;

    return {
      diagHighDive,
      faceDiagDive,
      swimUpHigh,
      deeperIntoDiag,
      outOfDiag,
      highLions,
      colonies: seaLife.lions.length,
    };
  });
  expect(res.diagHighDive).toBe(false);
  expect(res.faceDiagDive).toBe(false);
  expect(res.swimUpHigh).toBe(false);
  expect(res.deeperIntoDiag).toBe(false);
  expect(res.outOfDiag).toBe(true);
  expect(res.highLions).toBe(0);
  expect(res.colonies).toBeGreaterThan(8);
});

test('tileShape, tileSlopeDir, terrainAt, forceAt, and downhill boulder rolling/cliff tumbling work together', async ({
  game,
}) => {
  await game.at('leftHome');
  const res = await game.run(() => {
    loop.update = () => {};
    animals.length = 0;

    // 1. Hawk Rock scree has compiled downhill tileSlopeDir and non-zero downhill forceAt
    const hawk = isle('hawk');
    const screeX = hawk.x + HAWK.low[1];
    const screeY = hawk.y + HAWK.scree - 1;
    const screeTile = terrainAt((screeX + 0.5) * TILE, (screeY + 0.5) * TILE);
    const screeForce = forceAt((screeX + 0.5) * TILE, (screeY + 0.5) * TILE);

    // 2. Diagonal coast cliff tiles carry explicit SHAPE.CLIFF flag in tileShape
    let diagCliffFlag = false;
    for (let y = 125; y <= 170 && !diagCliffFlag; y++) {
      for (let x = 220; x <= 305 && !diagCliffFlag; x++) {
        const sh = tileShape[y * MAP_W + x];
        if (sh & 7 && sh & SHAPE.CLIFF) diagCliffFlag = true;
      }
    }

    // 3. Pushing a boulder onto a sloped tile rolls it downhill automatically via forceAt
    const boulder = state.hittables.find((o) => o.key === 'boulder' && o.y < MAP_H * TILE);
    // clear any blockers along the scree east edge onto the lowland
    for (const o of objects) {
      if (o !== boulder && o.col && Math.hypot(o.x - (screeX + 1) * TILE, o.y - (screeY + 0.5) * TILE) < 64)
        o.col.off = true;
    }
    Object.assign(boulder, { x: (screeX - 0.6) * TILE, y: (screeY + 0.6) * TILE });
    placeCollider(boulder);
    Object.assign(player, { x: boulder.col.x0 - 6, y: boulder.y - 1, dir: 'right', swimming: false, flying: false });
    const startBX = boulder.x;
    keys.add('ArrowRight');
    for (let t = 0; t < 0.55; t += MAX_STEP) update(MAX_STEP);
    keys.delete('ArrowRight');
    const afterPushBX = boulder.x;
    // release keys and let the slope roll the boulder further downhill on its own
    for (let t = 0; t < 1.0; t += MAX_STEP) update(MAX_STEP);
    const rolledFurther = boulder.x - afterPushBX;

    // 4. Pushing a boulder south off the Great Hall terrace cliff tumbles it down onto the village below
    let brinkX = null;
    for (let x = OX + 42; x < OX + 70 && brinkX === null; x++) {
      if (
        heightAt(x, OY + 42) === 2 &&
        tileAt(x, OY + 43) === T.CLIFF &&
        tileAt(x, OY + 44) === T.CLIFF &&
        isLand(tileAt(x, OY + 45)) &&
        !solidAt(x * TILE - 12, (OY + 41) * TILE, (x + 1) * TILE + 12, (OY + 46) * TILE)
      )
        brinkX = x;
    }
    const bx = (brinkX + 0.5) * TILE;
    const by = (OY + 42) * TILE + 14;
    Object.assign(boulder, { x: bx, y: by });
    placeCollider(boulder);
    Object.assign(player, { x: bx, y: boulder.col.y0 - 3, dir: 'down', swimming: false, flying: false });
    keys.add('ArrowDown');
    for (let t = 0; t < 1.2; t += MAX_STEP) update(MAX_STEP);
    keys.delete('ArrowDown');
    for (let t = 0; t < 0.5; t += MAX_STEP) update(MAX_STEP);
    const tumbledH = terrainAt(boulder.x, boulder.y - 1).height;

    return {
      screeSlopeDir: screeTile.slopeDir,
      screeBed: screeTile.bed,
      screeForceMag: Math.hypot(screeForce[0], screeForce[1]),
      diagCliffFlag,
      pushed: afterPushBX - startBX,
      rolledFurther,
      tumbledH,
    };
  });
  expect(res.screeSlopeDir).toBeGreaterThan(0);
  expect(res.screeBed).toBe(16);
  expect(res.screeForceMag).toBeGreaterThan(10);
  expect(res.diagCliffFlag).toBe(true);
  expect(res.pushed).toBeGreaterThan(2);
  expect(res.rolledFurther).toBeGreaterThan(3);
  expect(res.tumbledH).toBe(1);
});
