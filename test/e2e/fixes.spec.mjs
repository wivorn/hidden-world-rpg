import { test, expect } from './game.mjs';

test('asking the smith for 0 lightning rods never produces NaN or free crafting', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    const smith = npcs.find((n) => n.look.id === 'smith');
    bag.iron = 0;
    bag.lightningRod = 0;
    askCraft(smith, 'make me 0 lightning rods');
    return {
      crafting: !!smith.craft,
      iron: bag.iron,
      rods: bag.lightningRod,
    };
  });
  expect(result).toEqual({ crafting: false, iron: 0, rods: 0 });
});

test('pickUp on an already-removed drop does not delete another drop or duplicate items', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    drops.length = 0;
    bag.wood = 0;
    bag.stone = 0;
    spawnDrop('wood', player.x, player.y, 0, 0, 0);
    spawnDrop('stone', player.x + 8, player.y, 0, 0, 0);
    const woodDrop = drops[0];
    pickUp(woodDrop, true, true);
    // calling pickUp again on the already-picked drop must be a no-op
    pickUp(woodDrop, true, true);
    return {
      wood: bag.wood,
      stone: bag.stone,
      leftItems: drops.map((d) => d.item),
    };
  });
  expect(result).toEqual({ wood: 1, stone: 0, leftItems: ['stone'] });
});

test('the 10th tool uses key 0 and works from touch action buttons', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    for (const id of TOOLS) bag[id] = 1;
    renderInventory();
    const lastTool = hotbar[9];
    const key = slotKey(lastTool);
    selectHand(0);
    pressKey('Digit0', false);
    return { count: hotbar.length, lastTool, key, hand: state.hand };
  });
  expect(result.count).toBeGreaterThanOrEqual(10);
  expect(result.key).toBe('0');
  expect(result.hand).toBe(result.lastTool);
});

test('tanner tent is marked owned once the player already has one', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    bag.tent = 0;
    const before = SHOPS.tanner
      .wares()
      .find((w) => w.id === 'tent')
      .owned();
    bag.tent = 1;
    const after = SHOPS.tanner
      .wares()
      .find((w) => w.id === 'tent')
      .owned();
    return { before, after };
  });
  expect(result).toEqual({ before: false, after: true });
});

test('campfires and tents cannot be placed on temporary dragon-frozen sea ice', async ({ game }) => {
  await game.at('leftHome');
  const result = await game.run(() => {
    // find an open water patch far from shores/ships and freeze a 9x9 area of sea ice
    let wx = -1;
    let wy = -1;
    for (let y = 15; y < MAP_H - 15 && wx < 0; y += 2) {
      for (let x = 15; x < MAP_W - 15; x += 2) {
        if (tileAt(x, y) === T.WATER && seaDist[y * MAP_W + x] >= 8) {
          wx = x;
          wy = y;
          break;
        }
      }
    }
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const tx = wx + dx;
        const ty = wy + dy;
        const idx = ty * MAP_W + tx;
        changeGround(idx, T.ICE, 25);
      }
    }
    state.indoors = null;
    player.swimming = false;
    player.dir = 'down';
    player.x = (wx + 0.5) * TILE;
    player.y = (wy - 1) * TILE;
    bag.campfire = 1;
    bag.tent = 1;
    const before = objects.length;
    placeThing('campfire');
    placeThing('tent');
    const afterSeaIce = objects.length - before;
    // forgetting that it's only frozen for now leaves permanent ice where both can be placed
    groundChanges.clear();
    placeThing('campfire');
    const afterCampfire = objects.length - before;
    player.dir = 'up';
    placeThing('tent');
    const afterTent = objects.length - before;
    return { afterSeaIce, afterCampfire, afterTent };
  });
  expect(result).toEqual({ afterSeaIce: 0, afterCampfire: 1, afterTent: 2 });
});

test('a chopped burning tree stops burning immediately', async ({ game }) => {
  await game.at('leftHome');
  const stillBurning = await game.run(() => {
    const tree = state.hittables.find((o) => o.tree && !o.hidden && !o.broken);
    ignite(tree, 0, true);
    tree.fall = { dir: 1, a: 0, v: 0 };
    updateBuild(0.05);
    return burning.includes(tree) || tree.burnT !== undefined;
  });
  expect(stillBurning).toBe(false);
});

test('ocean fishing zone is checked at bobber coordinates even while the player is inside a cave', async ({ game }) => {
  await game.at('leftHome');
  const fishes = await game.run(() => {
    state.indoors = ROOMS.cave;
    // pick an open deep-sea spot above MAP_H
    let sx = 0;
    let sy = 0;
    for (let y = 10; y < MAP_H - 10 && !sx; y += 2) {
      for (let x = 10; x < MAP_W - 10; x += 2) {
        if (tileAt(x, y) === T.WATER && seaDist[y * MAP_W + x] >= 8) {
          sx = (x + 0.5) * TILE;
          sy = (y + 0.5) * TILE;
          break;
        }
      }
    }
    const caught = [];
    for (let i = 0; i < 12; i++) caught.push(pickFish({ x: sx, y: sy, lure: null }));
    return caught;
  });
  expect(fishes.includes('cavefish')).toBe(false);
  expect(fishes.includes('crystalFish')).toBe(false);
});

test('a full cast across a pond lands in the water short of the far bank', async ({ game }) => {
  await game.at('leftHome');
  const cast = await game.run(() => {
    // a narrow pond: a row with land, then 3-5 tiles of water, then land again
    let pond = null;
    for (let y = 10; y < MAP_H - 10 && !pond; y++) {
      for (let x = 10; x < MAP_W - 10 && !pond; x++) {
        if (isWet(tileAt(x, y)) || !isWet(tileAt(x + 1, y))) continue;
        let w = 1;
        while (w < 6 && isFishable(tileAt(x + 1 + w, y))) w++;
        if (w >= 3 && w <= 5 && !isWet(tileAt(x + 1 + w, y))) pond = { x, y, w };
      }
    }
    if (!pond) return null;
    player.x = (pond.x + 0.5) * TILE;
    player.y = (pond.y + 0.5) * TILE + 3;
    player.dir = 'right';
    const spot = castSpot(1);
    return spot && { bobberX: spot[0], farBankX: (pond.x + 1 + pond.w) * TILE, nearBankX: (pond.x + 1) * TILE };
  });
  expect(cast).not.toBeNull();
  expect(cast.bobberX).toBeGreaterThan(cast.nearBankX);
  expect(cast.bobberX).toBeLessThanOrEqual(cast.farBankX - 8);
});

test('a dropped pirate swims around an island instead of through it, and gives up when dropped too far', async ({
  game,
}) => {
  await game.at('leftHome');
  const res = await game.run(() => {
    clearPirates();
    state.indoors = null;
    const is = isle('isletSouth');
    const shipX = (is.x - is.rx - 5) * TILE;
    const shipY = is.y * TILE;
    const dropX = (is.x + is.rx + 5) * TILE;
    const dropY = is.y * TILE;
    const p = addPirate({ x: shipX, y: shipY }, 2);
    // verify the islet genuinely sits between drop point and ship
    const blockedStraight = !waterLineClear(dropX, dropY, p.x, p.y - 6);

    // snatch pirate 0 and check inland pond is rejected as a drop site
    state.flight = { x: dropX, y: dropY, alt: 40, vx: 0, vy: 0, mode: 'fly', loop: -1, snatch: { p, c: p.crew[0] } };
    grabPirate(state.flight);
    let pondX = 0;
    let pondY = 0;
    for (let y = 10; y < MAP_H - 10 && !pondX; y++) {
      for (let x = 10; x < MAP_W - 10 && !pondX; x++) {
        if (tileAt(x, y) === T.WATER && inland[y * MAP_W + x]) {
          pondX = (x + 0.5) * TILE;
          pondY = (y + 0.5) * TILE;
        }
      }
    }
    state.flight.x = pondX;
    state.flight.y = pondY;
    const pondPrompt = pirateFlightPrompt();

    // drop him on the far side of the islet and step until he reaches his ship
    state.flight.x = dropX;
    state.flight.y = dropY;
    const seaPrompt = pirateFlightPrompt();
    pirateFlightAct();
    let drySteps = 0;
    let steps = 0;
    while (p.crew[0].taken && steps < 600) {
      updatePirates(0.05);
      const c = castaways.find((q) => q.crew === p.crew[0]);
      if (c && c.mode === 'back' && !isWet(groundAt(c.x, c.y))) drySteps++;
      steps++;
    }
    const climbedBack = !p.crew[0].taken && !p.crew[0].gone;

    // now knock down pirate 1 and drop pirate 0 far out across open sea (> SWIM_BACK_MAX): he should give up & beat ship
    p.crew[1].down = true;
    p.crew[1].downT = 0;
    let farX = 0;
    let farY = 0;
    for (let y = 20; y < MAP_H - 20 && !farX; y += 8) {
      for (let x = 20; x < MAP_W - 20 && !farX; x += 8) {
        const wx = (x + 0.5) * TILE;
        const wy = (y + 0.5) * TILE;
        if (
          Math.hypot(wx - p.x, wy - p.y) > 1800 &&
          tileAt(x, y) === T.WATER &&
          !inland[y * MAP_W + x] &&
          seaDist[y * MAP_W + x] > 4
        ) {
          farX = wx;
          farY = wy;
        }
      }
    }
    state.flight.x = farX;
    state.flight.y = farY;
    state.flight.snatch = { p, c: p.crew[0] };
    grabPirate(state.flight);
    pirateFlightAct();
    for (let i = 0; i < 40; i++) updatePirates(0.05);
    const farCastaway = castaways.find((q) => q.crew === p.crew[0]);
    state.flight = null;
    return {
      blockedStraight,
      pondAllowed: pondPrompt.startsWith('SPACE'),
      seaAllowed: seaPrompt.startsWith('SPACE'),
      drySteps,
      climbedBack,
      gaveUp: !!p.crew[0].gone && !p.crew[0].taken && farCastaway?.mode === 'swim',
      shipState: p.state,
    };
  });
  expect(res).toEqual({
    blockedStraight: true,
    pondAllowed: false,
    seaAllowed: true,
    drySteps: 0,
    climbedBack: true,
    gaveUp: true,
    shipState: 'beaten',
  });
});

test('craftspeople refuse to craft or spin wool at night in their homes', async ({ game }) => {
  await game.at('leftHome');
  const res = await game.run(() => {
    const smith = npcs.find((n) => n.look.id === 'smith');
    const weaver = npcs.find((n) => n.look.id === 'weaver');
    const seamstress = npcs.find((n) => n.look.id === 'seamstress');
    give('axe');
    give('wood', 3);
    give('wool', 3);
    give('hide', 4);
    state.clock = 0; // midnight
    const putHome = (n, key) => {
      const [rx, ry] = roomSpot(ROOMS[key], 2, 2);
      n.x = rx * TILE;
      n.y = ry * TILE;
      n.inside = key;
    };
    putHome(smith, 'smithy');
    putHome(weaver, 'weaverHouse');
    putHome(seamstress, 'seamstressHouse');

    const woodBefore = bag.wood;
    const woolBefore = bag.wool;
    const hideBefore = bag.hide;

    askCraft(smith, 'make me a torch');
    const smithNightCraft = !!smith.craft;
    const smithNightReply = smith.bubble?.textContent || '';

    spinWool(weaver, 'spin string');
    const weaverPicker = dyePickOpen;
    const weaverNightReply = weaver.bubble?.textContent || '';

    seamstressHears(seamstress, 'please make me a warm coat for the cold');
    const seamstressNightCraft = !!seamstress.craft;
    const seamstressNightReply = seamstress.bubble?.textContent || '';

    const materialsKept = bag.wood === woodBefore && bag.wool === woolBefore && bag.hide === hideBefore;

    // during the day outside, the smith crafts normally
    state.clock = 0.5;
    Object.assign(smith, smith.origin, { inside: null });
    askCraft(smith, 'make me a torch');
    const smithDayCraft = !!smith.craft;

    return {
      smithNightCraft,
      smithNightRefused: /morning/i.test(smithNightReply),
      weaverPicker,
      weaverNightRefused: /morning/i.test(weaverNightReply),
      seamstressNightCraft,
      seamstressNightRefused: /morning/i.test(seamstressNightReply),
      materialsKept,
      smithDayCraft,
    };
  });
  expect(res).toEqual({
    smithNightCraft: false,
    smithNightRefused: true,
    weaverPicker: false,
    weaverNightRefused: true,
    seamstressNightCraft: false,
    seamstressNightRefused: true,
    materialsKept: true,
    smithDayCraft: true,
  });
});

test('villager A* pathfinding avoids buildings, kids shelter in storms, and neighbours exchange banter', async ({
  game,
}) => {
  await game.at('leftHome');
  const res = await game.run(() => {
    loop.update = () => {};
    // 1. A* routes from Great Hall to chiefHouse and sheep pen to shepherdHouse never clip solid colliders
    const chief = npcs.find((n) => n.look.id === 'chief');
    const shepherd = npcs.find((n) => n.look.id === 'villager');
    const doorOf = (key) => {
      const r = ROOMS[key];
      return standSpotNear(chief, doorX(r.building), r.building.y + 12);
    };
    const chiefDoor = doorOf('chiefHouse');
    const shepDoor = doorOf('shepherdHouse');
    const chiefPath = walkRoute(chief.origin.x, chief.origin.y, chiefDoor.x, chiefDoor.y);
    const shepPath = walkRoute(shepherd.origin.x, shepherd.origin.y, shepDoor.x, shepDoor.y);
    const allClear = (path) => !!path?.length && path.every(([x, y]) => !solidAt(x - 4, y - 3, x + 4, y));

    // 2. Kids hurry indoors during a daytime storm and return when it clears
    const kid = npcs.find((n) => n.look.id === 'kid');
    const girl = npcs.find((n) => n.look.id === 'girl');
    state.clock = 0.5;
    Object.assign(weather, { kind: 'storm', want: 'storm', level: 1, left: 999 });
    // keep player away so near-player pause doesn't hold them
    player.x = 60 * TILE + OX * TILE;
    player.y = 82 * TILE + OY * TILE;
    updateNpc(kid, 0.05);
    updateNpc(girl, 0.05);
    const stormSheltered = kid.inside === 'shepherdHouse' && girl.inside === 'fisherHouse' && !!kid.hurry;
    Object.assign(weather, { kind: 'clear', want: 'clear', level: 1, left: 999 });
    updateNpc(kid, 0.05);
    updateNpc(girl, 0.05);
    const stormCleared = !kid.inside && !girl.inside;

    // 3. Ambient banter triggers a two-line exchange between the two gate guards
    const guards = npcs.filter((n) => n.look.id === 'guard');
    state.indoors = null;
    player.x = (guards[0].x + guards[1].x) / 2;
    player.y = guards[0].y + 24;
    for (const n of npcs) {
      n.talkT = 0;
      n.pending = null;
    }
    let firstSpoke = false;
    let secondSpoke = false;
    for (let t = 0; t < 40; t += 0.25) {
      for (const g of guards) if (g.talkT > 0) g.talkT = Math.max(0, g.talkT - 0.25);
      updateBanter(0.25);
      if (guards[0].talkT > 0 || guards[1].talkT > 0) {
        if (!firstSpoke) firstSpoke = true;
        else if (guards[0].bubble?.textContent && guards[1].bubble?.textContent) secondSpoke = true;
      }
      if (firstSpoke && secondSpoke) break;
    }

    return {
      chiefPathOk: allClear(chiefPath),
      shepPathOk: allClear(shepPath),
      stormSheltered,
      stormCleared,
      banterExchanged: firstSpoke && secondSpoke,
    };
  });
  expect(res).toEqual({
    chiefPathOk: true,
    shepPathOk: true,
    stormSheltered: true,
    stormCleared: true,
    banterExchanged: true,
  });
});

test('villagers in their homes at night use relaxed off-duty lines instead of quest prompts', async ({ game }) => {
  await game.at('leftHome');
  const res = await game.run(() => {
    loop.update = () => {};
    state.clock = 0; // midnight
    const put = (n, key) => {
      const r = ROOMS[key];
      const [rx, ry] = roomSpot(r, 2, 3);
      state.indoors = r;
      n.x = rx * TILE;
      n.y = ry * TILE;
      n.inside = key;
      player.x = n.x + 12;
      player.y = n.y;
    };

    const girl = npcs.find((n) => n.look.id === 'girl');
    dog.asked = false;
    put(girl, 'fisherHouse');
    talk();
    const girlLine = girl.bubble?.textContent || '';
    const dogAskedAtNight = dog.asked;

    const smith = npcs.find((n) => n.look.id === 'smith');
    smith.gaveAxe = false;
    bag.axe = 0;
    put(smith, 'smithy');
    talk();
    const smithLine = smith.bubble?.textContent || '';
    const gotAxeAtNight = has('axe');

    const archer = npcs.find((n) => n.look.id === 'archer');
    bag.bow = 1;
    put(archer, 'archerHouse');
    talk();
    const archerLine = archer.bubble?.textContent || '';

    const chief = npcs.find((n) => n.look.id === 'chief');
    put(chief, 'chiefHouse');
    talk();
    const chiefLine = chief.bubble?.textContent || '';

    return {
      dogAskedAtNight,
      gotAxeAtNight,
      girlCozy: /Papa|cosy|wind|square/i.test(girlLine),
      smithCozy: /hammer|boots|shoulders|quiet/i.test(smithLine),
      archerCozy: /shooting indoors|quiet|drawing arm|off the clock/i.test(archerLine),
      chiefCozy: /hearth|great hall|councils|sleep/i.test(chiefLine),
    };
  });
  expect(res).toEqual({
    dogAskedAtNight: false,
    gotAxeAtNight: false,
    girlCozy: true,
    smithCozy: true,
    archerCozy: true,
    chiefCozy: true,
  });
});
