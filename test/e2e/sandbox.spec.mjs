import { test, expect } from './game.mjs';

// The elements sandbox (js/dev/sandbox.js), opened from the level editor's New... menu, as a player would.
async function openSandbox(game, page) {
  await page.goto('/?editor');
  await page.waitForFunction(() => gameRunning && typeof sandboxLevel === 'function');
  await page.selectOption('select[aria-label="New level"]', 'sandbox');
}

test('the elements sandbox sets out everything, every dragon and the test yard', async ({ game, page }) => {
  await openSandbox(game, page);
  const level = await game.run(() => ({
    name: ed.L.name,
    // everything in the level came to life in the game
    missing: ed.L.things.filter((t) => !live.get(t)).map((t) => `${t.type} ${t.key || t.kind || t.species}`),
    breaths: [...new Set(ed.L.things.filter((t) => t.type === 'dragon').map((t) => breathOf(t.species)))].sort(),
    glacier: iceRing.length,
    // each thing in the yard stands at its spot, and each patch of ground lies under its own
    yard: Object.entries(SANDBOX.things).filter(
      ([key, at]) => !objects.some((o) => o.key === key && Math.hypot(o.x - at.x, o.y - at.y) < 2),
    ),
    ground: Object.entries(SANDBOX.ground).filter(
      ([id, at]) => tileAt(Math.floor(at.x / TILE), Math.floor((at.y - 1) / TILE)) !== T[id.toUpperCase()],
    ),
  }));
  expect(level).toEqual({
    name: 'Elements sandbox',
    missing: [],
    breaths: ['fire', 'frost', 'lightning', 'moonbeam', 'plasma', 'rainbow', 'sonic', 'steam', 'thunder', 'water'],
    glacier: expect.any(Number),
    yard: [],
    ground: [],
  });
  expect(level.glacier).toBeGreaterThan(10);
});

test("the sandbox plays, and its glacier ice melts like the ice cave's", async ({ game, page }) => {
  await openSandbox(game, page);
  await game.run(() => toPlay());
  await game.play(2);
  expect(
    await game.run(() => ({
      play: ed.mode,
      onLand: isLand(tileAt(Math.floor(player.x / TILE), Math.floor((player.y - 1) / TILE))),
      dragons: dragons.length,
    })),
  ).toEqual({ play: 'play', onLand: true, dragons: 10 });
  const ice = await game.run(() => {
    const at = SANDBOX.things.iceWall;
    meltAt(at.x, at.y, 4);
    return iceRing.findIndex((o) => Math.hypot(o.x - at.x, o.y - at.y) < 2);
  });
  expect(ice).toBeGreaterThanOrEqual(0);
  expect(await game.playUntil(`() => iceRing[${ice}].hidden`, 5)).toBe(true);
});

// The same rule wherever it can apply: what one breath does to a thing, every breath with that effect does.
test('thunder breaks glacier ice, lightning cooks what it kills, and steam waters crops', async ({ game, page }) => {
  await openSandbox(game, page);
  await game.run(() => toPlay());
  await game.play(1);
  const after = await game.run(() => {
    const { iceWall: ice, ore: rock } = SANDBOX.things;
    const field = SANDBOX.ground.field;
    breathHit(ice.x, ice.y - 4, 'thunder', state.PLASMA, true);
    const rabbit = spawnThing(newThing('animal', { kind: 'rabbit' }, rock.x + 6, rock.y), true);
    breathHit(rabbit.x, rabbit.y, 'lightning', state.PLASMA, true);
    const plot = { tx: Math.floor(field.x / TILE), ty: Math.floor((field.y - 1) / TILE), crop: null, stage: 0 };
    plots.push(Object.assign(plot, { wet: -1, grew: -1 }));
    breathHit(field.x, field.y - 4, 'steam', state.PLASMA, true);
    return {
      melting: iceRing.some((o) => Math.hypot(o.x - ice.x, o.y - ice.y) < 2 && o.meltT !== undefined),
      roasted: rabbit.roasted,
      watered: plot.wet === state.dayCount,
    };
  });
  expect(after).toEqual({ melting: true, roasted: true, watered: true });
});

// Stands the player just below a spot in the sandbox yard, facing it, with `tool` in hand.
function standAt(game, spot, tool) {
  return game.run(
    ({ spot, tool }) => {
      const at = SANDBOX.things[spot];
      Object.assign(player, standSpotNear(player, at.x, at.y + 8), { dir: 'up' });
      faceToward(player, at.x - player.x, at.y - 4 - player.y);
      updateCamera(0, true);
      selectHand(hotbar.indexOf(tool));
    },
    { spot, tool },
  );
}

test('a lit torch melts snow and ice and lights brambles and logs, but not trees', async ({ game, page }) => {
  await openSandbox(game, page);
  await game.run(() => toPlay());
  await game.play(1);
  await game.run(() => {
    Object.assign(flame, { out: true, left: TORCH_BURN });
    const tree = SANDBOX.things.pine;
    breathHit(tree.x, tree.y - 4, 'frost', state.PLASMA, true);
  });
  const held = {};
  for (const spot of ['bramble', 'fallenLog', 'pine', 'iceWall', 'oak']) {
    await standAt(game, spot, 'torch');
    await game.play(0.1);
    held[spot] = await game.run(() => torchTarget()?.say || null);
    if (held[spot]) await page.keyboard.press('f');
    await game.play(0.5);
  }
  expect(held).toEqual({
    bramble: 'Set the brambles alight',
    fallenLog: 'Set the log alight',
    pine: 'Melt the snow off the tree',
    iceWall: 'Melt the ice',
    oak: null,
  });
  await game.play(1);
  expect(
    await game.run(() => {
      // the thing standing at its spot in the yard
      const at = (spot) =>
        objects.find((o) => Math.hypot(o.x - SANDBOX.things[spot].x, o.y - SANDBOX.things[spot].y) < 2);
      return {
        bramble: at('bramble').burnT !== undefined || at('bramble').key === 'brambleBurnt',
        log: at('fallenLog').burnT !== undefined || !!at('fallenLog').hidden,
        pineSnowy: at('pine').snowy > 0,
        iceMelted: !!at('iceWall').hidden,
        oakAlight: at('oak').burnT !== undefined,
        // and the torch is still lit: F only puts it out when there's nothing to hold it to
        lit: flame.out,
      };
    }),
  ).toEqual({ bramble: true, log: true, pineSnowy: false, iceMelted: true, oakAlight: false, lit: true });
  // with nothing to hold it to, F puts it out
  await game.run(() => Object.assign(player, standableNear(player.x + 40, player.y + 40)));
  await page.keyboard.press('f');
  expect(await game.run(() => flame.out)).toBe(false);
});

test('the watering can puts out fires and washes snow off trees', async ({ game, page }) => {
  await openSandbox(game, page);
  await game.run(() => toPlay());
  await game.play(1);
  await game.run(() => {
    const { bramble, pine: tree } = SANDBOX.things;
    breathHit(bramble.x, bramble.y - 4, 'fire', state.PLASMA, false);
    breathHit(tree.x, tree.y - 4, 'frost', state.PLASMA, true);
  });
  await game.play(0.4);
  const poured = {};
  for (const spot of ['bramble', 'pine']) {
    await standAt(game, spot, 'wateringCan');
    await game.play(0.1);
    poured[spot] = await game.run(() => buildHint('wateringCan') || farmHint('wateringCan'));
    await page.keyboard.press('f');
    await game.play(1);
  }
  expect(poured).toEqual({ bramble: 'F  Put out the fire', pine: 'F  Wash the snow off the tree' });
  expect(
    await game.run(() => {
      const at = (spot) =>
        objects.find((o) => Math.hypot(o.x - SANDBOX.things[spot].x, o.y - SANDBOX.things[spot].y) < 2);
      return { brambleAlight: at('bramble').burnT !== undefined, pineSnowy: at('pine').snowy > 0 };
    }),
  ).toEqual({ brambleAlight: false, pineSnowy: false });
});

test('whatever puts out a fire puts out burning grass', async ({ game, page }) => {
  await openSandbox(game, page);
  await game.run(() => toPlay());
  await game.play(1);
  const out = await game.run(() => {
    // a patch of open grass in the yard for each, between the first two rows (frost leaves its patch iced over)
    const things = Object.values(SANDBOX.things);
    const result = {};
    ['water', 'frost', 'moonbeam', 'steam'].forEach((breath, i) => {
      const [x, y] = [(things[i].x + things[i + 1].x) / 2, things[i].y + 40];
      const flames = () => marks.filter((m) => m.kind === 'flames' && Math.hypot(m.x - x, m.y - y) < 40).length;
      breathHit(x, y, 'fire', state.PLASMA, true);
      for (let t = 0; t < 0.3; t += MAX_STEP) update(MAX_STEP);
      const before = flames();
      breathHit(x, y, breath, state.PLASMA, true);
      result[breath] = [before > 0, flames()];
    });
    return result;
  });
  expect(out).toEqual({ water: [true, 0], frost: [true, 0], moonbeam: [true, 0], steam: [true, 0] });
});

test('a thrown ice cube puts out a fire, freezes an animal and frosts a tree', async ({ game, page }) => {
  await openSandbox(game, page);
  await game.run(() => toPlay());
  await game.play(1);
  await game.run(() => {
    bag.iceCube = 3;
    const { bramble } = SANDBOX.things;
    breathHit(bramble.x, bramble.y - 4, 'fire', state.PLASMA, false);
  });
  await game.play(0.4);
  const results = {};
  for (const spot of ['bramble', 'rabbit', 'oak']) {
    await standAt(game, spot === 'rabbit' ? 'ore' : spot, 'axe');
    results[spot] = await game.run((spot) => {
      // a rabbit just ahead, off to the side of the ore
      if (spot === 'rabbit')
        window.testRabbit = spawnThing(newThing('animal', { kind: 'rabbit' }, player.x, player.y - 12), true);
      throwItem('iceCube');
      for (let t = 0; t < 1; t += MAX_STEP) update(MAX_STEP);
      const at = (s) => objects.find((o) => Math.hypot(o.x - SANDBOX.things[s].x, o.y - SANDBOX.things[s].y) < 2);
      if (spot === 'bramble') return at('bramble').burnT === undefined;
      if (spot === 'rabbit') return testRabbit.frozenT > 0;
      return at('oak').snowy > 0;
    }, spot);
  }
  expect(results).toEqual({ bramble: true, rabbit: true, oak: true });
  // each one melted away doing it
  expect(await game.run(() => [bag.iceCube || 0, drops.filter((d) => d.item === 'iceCube').length])).toEqual([0, 0]);
});

test('an arrow shot through a campfire catches alight and sets light to the bramble it hits', async ({
  game,
  page,
}) => {
  await openSandbox(game, page);
  await game.run(() => toPlay());
  await game.play(1);
  const shot = await game.run(() => {
    const fire = SANDBOX.things.campfire;
    const bramble = spawnThing(newThing('object', { key: 'bramble' }, fire.x + 40, fire.y), true);
    Object.assign(player, { x: fire.x - 40, y: fire.y - 3, dir: 'right' });
    updateCamera(0, true);
    selectHand(hotbar.indexOf('bow'));
    player.nock = { t: 1 };
    loose();
    const arrow = arrows.at(-1);
    let flying = false;
    for (let t = 0; t < 1; t += MAX_STEP) {
      update(MAX_STEP);
      flying ||= !!arrow.fire && arrow.x > fire.x && !arrow.stuck;
    }
    return {
      alight: flying,
      landedBy: arrow.x < bramble.x,
      bramble: bramble.burnT !== undefined || bramble.broken === true,
    };
  });
  expect(shot).toEqual({ alight: true, landedBy: true, bramble: true });
});

test('F raises the shield and it stays up until F lowers it, or it is put away', async ({ game, page }) => {
  await openSandbox(game, page);
  await game.run(() => toPlay());
  await game.play(1);
  await game.run(() => selectHand(hotbar.indexOf('shield')));
  const guard = () => game.run(() => !!player.guard);
  await page.keyboard.press('f');
  await game.play(3);
  expect(await guard()).toBe(true);
  await page.keyboard.press('f');
  await game.play(0.1);
  expect(await guard()).toBe(false);
  await page.keyboard.press('f');
  await game.play(0.1);
  expect(await guard()).toBe(true);
  // the axe in hand instead puts the shield down
  await game.run(() => selectHand(hotbar.indexOf('axe')));
  await game.play(0.1);
  expect(await guard()).toBe(false);
});

test('permanent fires (bonfire, brazier, torch) can be doused by water/frost and re-lit by fire/torch', async ({
  game,
  page,
}) => {
  await openSandbox(game, page);
  await game.run(() => toPlay());
  await game.play(1);

  // Frost breath puts out the brazier, water breath puts out the torch
  const breathOut = await game.run(() => {
    const brazier = objects.find(
      (o) => o.key === 'brazier' && Math.hypot(o.x - SANDBOX.things.brazier.x, o.y - SANDBOX.things.brazier.y) < 2,
    );
    const torch = objects.find(
      (o) => o.key === 'torch' && Math.hypot(o.x - SANDBOX.things.torch.x, o.y - SANDBOX.things.torch.y) < 2,
    );
    breathHit(brazier.x, brazier.y - 4, 'frost', state.PLASMA, true);
    breathHit(torch.x, torch.y - 4, 'water', state.PLASMA, true);
    return {
      brazierOut: !!brazier.out,
      torchOut: !!torch.out,
      brazierFireAt: fireAt(brazier.x, brazier.y - 2),
      torchFireAt: fireAt(torch.x, torch.y - 2),
    };
  });
  expect(breathOut).toEqual({ brazierOut: true, torchOut: true, brazierFireAt: false, torchFireAt: false });

  // Fire breath re-lights both brazier and torch
  const breathRelit = await game.run(() => {
    const brazier = objects.find(
      (o) => o.key === 'brazier' && Math.hypot(o.x - SANDBOX.things.brazier.x, o.y - SANDBOX.things.brazier.y) < 2,
    );
    const torch = objects.find(
      (o) => o.key === 'torch' && Math.hypot(o.x - SANDBOX.things.torch.x, o.y - SANDBOX.things.torch.y) < 2,
    );
    breathHit(brazier.x, brazier.y - 4, 'fire', state.PLASMA, true);
    breathHit(torch.x, torch.y - 4, 'fire', state.PLASMA, true);
    return {
      brazierOut: !!brazier.out,
      torchOut: !!torch.out,
      brazierFireAt: fireAt(brazier.x, brazier.y - 2),
    };
  });
  expect(breathRelit).toEqual({ brazierOut: false, torchOut: false, brazierFireAt: true });

  // Watering can puts out the bonfire (prompt, out state, and fireNear becomes null)
  await standAt(game, 'bonfire', 'wateringCan');
  await expect.poll(() => game.run(() => promptText)).toContain('Put out the bonfire');
  await page.keyboard.press('f');
  await expect
    .poll(() =>
      game.run(() => {
        const b = objects.find(
          (o) => o.key === 'bonfire' && Math.hypot(o.x - SANDBOX.things.bonfire.x, o.y - SANDBOX.things.bonfire.y) < 2,
        );
        return !!b.out && !fireNear(b.x, b.y);
      }),
    )
    .toBe(true);

  // Held lit torch re-lights the bonfire
  await game.run(() => {
    selectHand(hotbar.indexOf('torch'));
    if (!torchLit()) toggleTorch();
  });
  await expect.poll(() => game.run(() => promptText)).toContain('Light the bonfire');
  await page.keyboard.press('f');
  await expect
    .poll(() =>
      game.run(() => {
        const b = objects.find(
          (o) => o.key === 'bonfire' && Math.hypot(o.x - SANDBOX.things.bonfire.x, o.y - SANDBOX.things.bonfire.y) < 2,
        );
        return !b.out && !!fireNear(b.x, b.y);
      }),
    )
    .toBe(true);
});

test('indoor hearth can be doused with the watering can, re-lit with a torch, and persists in saves', async ({
  game,
  page,
}) => {
  await game.at('leftHome');
  await game.run(() => {
    dev.give('wateringCan', 1);
    dev.give('torch', 1);
    dev.tp('room:home');
    const hearth = objects.find((o) => o.key === 'hearth' && inRoom(ROOMS.home, o));
    Object.assign(player, standSpotNear(player, hearth.x, hearth.y + 8), { dir: 'up' });
    updateCamera(0, true);
    selectHand(hotbar.indexOf('wateringCan'));
  });
  await expect.poll(() => game.run(() => promptText)).toContain('Put out the hearth');
  await page.keyboard.press('f');
  await expect
    .poll(() => game.run(() => !!objects.find((o) => o.key === 'hearth' && inRoom(ROOMS.home, o)).out))
    .toBe(true);

  // Save/load preserves the unlit hearth state
  const persisted = await game.run(() => {
    const w = JSON.parse(JSON.stringify(saveWorld()));
    const hearth = objects.find((o) => o.key === 'hearth' && inRoom(ROOMS.home, o));
    hearth.out = false;
    loadWorld(w);
    return !!hearth.out;
  });
  expect(persisted).toBe(true);

  // Re-light the hearth with a lit torch
  await game.run(() => {
    selectHand(hotbar.indexOf('torch'));
    if (!torchLit()) toggleTorch();
  });
  await expect.poll(() => game.run(() => promptText)).toContain('Light the hearth');
  await page.keyboard.press('f');
  await expect
    .poll(() => game.run(() => !objects.find((o) => o.key === 'hearth' && inRoom(ROOMS.home, o)).out))
    .toBe(true);
});
