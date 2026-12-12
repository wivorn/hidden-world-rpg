// The dev console, loaded only with ?dev (index.html adds this script after the others). Type dev.help() in the
// browser console. Everything here goes through the game's own functions, so what it sets up is a world the game
// could have got to itself. ?dev&at=firstDragon starts a new game at one of the story points in DEV_SCENARIOS.
//
// Dev mode saves like the game does, so cheats end up in this browser's save. Start a new game to be rid of them.

import {
  CHESTS,
  CHEST_REACH,
  GROWN,
  HEART,
  ITEMS,
  MAP_W,
  POIS,
  QUESTS,
  ROOMS,
  STEW_REACH,
  STOOL_REACH,
  STORY_FLAGS,
  T,
  TILE,
  TOOL_TIERS,
  advanceClock,
  applySail,
  applyView,
  backpack,
  bag,
  beginGame,
  boxDist,
  bringAlong,
  chestObjOf,
  clearSave,
  conditionsAt,
  ctx,
  deep,
  dragons,
  drops,
  eggs,
  emitEvent,
  endMomSession,
  feedBaby,
  friendPoints,
  give,
  has,
  hasMap,
  hatch,
  hearts,
  inRoom,
  journal,
  learnPlace,
  map,
  maxTier,
  namingForm,
  npcs,
  objects,
  outsideDoor,
  pickUpBackpack,
  pickUpBelt,
  player,
  randomSeed,
  renderClock,
  renderInventory,
  roomId,
  ruin,
  seedRandom,
  seen,
  setFollower,
  setStage,
  setStoryFlag,
  setWeather,
  standSpotNear,
  started,
  state,
  stats,
  stew,
  stewBowlAt,
  stewFurniture,
  stewTable,
  stewWaiting,
  story,
  syncRuin,
  takeMap,
  tileHeight,
  tileKind,
  timeOfDay,
  updateCamera,
  upgrades,
  viewer,
  worldScale,
  zoomTarget,
} from '../game.js';

// Story points to jump to, each from a fresh game, in order: each one starts from the one before it.
const DEV_SCENARIOS = {
  // the very start: at home, with Mom, the backpack, the belt and breakfast waiting
  newGame: () => {},
  // backpack, belt and breakfast taken, standing outside the front door in the morning
  leftHome() {
    if (!has('backpack')) pickUpBackpack();
    if (!has('toolBelt')) pickUpBelt();
    if (stew.breakfast) {
      Object.assign(stew, { onTable: 0, breakfast: 0 });
      give('stew');
    }
    devTeleport('home');
  },
  // the rune stones woken and the first egg hatched: a baby Night Fury following, named
  firstDragon() {
    DEV_SCENARIOS.leftHome();
    const egg = eggs.find((e) => e.species === 'nightFury' && e.state === 'wild');
    if (!egg) return;
    ruin.solved = true;
    syncRuin();
    hatch(egg);
    if (viewer.naming) namingForm.requestSubmit();
    const d = dragons.at(-1);
    Object.assign(d, standSpotNear(d, player.x + 14, player.y));
  },
  // the first dragon grown up and saddled, landed beside the player, ready to ride
  grownDragon() {
    DEV_SCENARIOS.firstDragon();
    const d = dragons.at(-1);
    while (d.stage < GROWN) feedBaby(d);
    d.saddled = true;
    setStage('grown');
  },
  // everything, for trying out what the world does: every tool and outfit, every bag and a pack of useful things,
  // tools at their best, every egg hatched and grown and saddled round the player (the Night Fury following), the
  // whole map known, every story flag set and every quest done. Discoveries are left to find.
  everything() {
    DEV_SCENARIOS.grownDragon();
    // the bags and the belt first, so there's room in the pack for the rest
    for (const id of Object.keys(ITEMS)) if ((ITEMS[id].worn || ITEMS[id].tool) && !SKIP_ITEMS.has(id)) give(id);
    for (const [id, n] of Object.entries(PLAY_ITEMS)) give(id, n);
    for (const id of Object.keys(TOOL_TIERS)) upgrades.tools[id] = maxTier(id);
    upgrades.bow = maxTier('bow');
    Object.assign(upgrades, { sail: true, bell: true });
    applySail();
    state.coins = 9999;
    renderInventory();
    // the map, all of it
    if (!hasMap()) takeMap();
    seen.fill(1);
    for (const p of POIS) {
      p.seen = true;
      learnPlace(p);
    }
    for (const flag of Object.keys(STORY_FLAGS)) if (!story[flag]) setStoryFlag(flag);
    for (const q of QUESTS) {
      journal.started[q.id] = true;
      for (const step of q.steps) journal.done[step.id] = true;
    }
    // every egg left in the world, hatched and grown, standing round the player
    const first = dragons.at(-1);
    for (const egg of eggs.filter((e) => e.state === 'wild' || e.state === 'carried')) {
      if (egg.state === 'carried') state.carried = null;
      hatch(egg);
      if (viewer.naming) namingForm.requestSubmit();
      const d = dragons.at(-1);
      while (d.stage < GROWN) feedBaby(d);
      d.saddled = true;
    }
    setFollower(first);
    dragons.forEach((d, k) => {
      const a = (k / dragons.length) * Math.PI * 2;
      Object.assign(d, standSpotNear(d, player.x + Math.cos(a) * 48, player.y + Math.sin(a) * 36), {
        flying: false,
        alt: 0,
      });
      d.home = { x: d.x, y: d.y };
    });
    setStage('grown');
  },
};

// Not handed out by dev.at('everything'): what only a puzzle or a quest should give.
const SKIP_ITEMS = new Set(['mapPiece', 'runeNote']);
// What dev.at('everything') puts in the pack: things to build with, burn, freeze, feed and throw.
const PLAY_ITEMS = {
  wood: 30,
  plank: 10,
  stone: 10,
  iceCube: 10,
  iron: 5,
  gold: 3,
  apple: 10,
  berries: 10,
  fish: 10,
  meat: 5,
  bread: 5,
  wool: 5,
  string: 5,
  arrow: 30,
  ladder: 3,
  rope: 3,
  bridge: 2,
  campfire: 2,
  tent: 1,
  grapple: 1,
  saddle: 1,
  shovel: 1,
  wateringCan: 1,
  mushroom: 5,
};

// A building's front door by its room's name (dev.tp('home')), inside it with room: (dev.tp('room:home')), the map's
// places by id (dev.tp('falls')), or a tile (dev.tp(80, 60)).
function devTeleport(place, y) {
  if (state.sail || state.flight || deep.on || state.hop || player.seat)
    throw new Error('dev.tp works on foot only: land, get off the ship or stand up first');
  if (state.indoors === ROOMS.home) endMomSession();
  if (typeof place === 'number') {
    state.indoors = null;
    Object.assign(player, standSpotNear(player, place * TILE, y * TILE));
  } else if (place.startsWith('room:')) {
    const r = ROOMS[place.slice(5)];
    if (!r) throw new Error(`No room "${place.slice(5)}". Rooms: ${Object.keys(ROOMS).join(', ')}`);
    state.indoors = r;
    Object.assign(player, { x: (r.door + 0.5) * TILE, y: r.doorY * TILE - 2, dir: 'up' });
  } else if (ROOMS[place]?.building) {
    // a building: outside its front door, where walking out of it puts you
    state.indoors = null;
    Object.assign(player, outsideDoor(ROOMS[place]), { dir: 'down' });
  } else {
    const p = POIS.find((q) => q.id === place);
    if (!p)
      throw new Error(
        `No place "${place}". Places: ${POIS.map((q) => q.id).join(', ')}, or room:<${Object.keys(ROOMS).join('|')}>, or tile x, y`,
      );
    state.indoors = null;
    Object.assign(player, standSpotNear(player, p.x * TILE, p.y * TILE));
  }
  Object.assign(player, { swimming: false, flying: false, jumpT: -1, dir: player.dir || 'down' });
  bringAlong();
  viewer.zoom = zoomTarget();
  applyView();
  updateCamera(0, true);
}

export const dev = {
  help() {
    console.table({
      'dev.give(id, n)': 'put n of an item in the backpack (dev.give() lists the ids)',
      'dev.tp(place)': "go to a place on the map, a room ('room:home') or a tile (x, y)",
      'dev.time(hour)': 'set the time of day, 0 to 24',
      'dev.nextDay()': 'skip to tomorrow morning, as after a night in bed',
      'dev.flag(name, value)': 'set a story flag or counter in stats (dev.flag() lists them)',
      'dev.skip(point)': `jump to a story point: ${Object.keys(DEV_SCENARIOS).join(', ')}`,
      'dev.start(point)': 'start a new game at a story point (or ?dev&at=point in the address)',
      'dev.state()': 'where and when the player is, and what they carry',
      'dev.ground()': "the ground under the player: what it is, and what's happening on it",
      'dev.friends(id, hearts)': 'how much each villager likes the player, or set one (dev.friends("baker", 3))',
      'dev.seed(n)': 'start the random numbers again from a seed (?seed=n in the address for a whole run)',
      'dev.overlay()': 'collision boxes, reaches, room bounds and frame time (also the ` key)',
    });
  },

  give(id, n = 1) {
    if (!id) return Object.keys(ITEMS).sort();
    if (!ITEMS[id])
      throw new Error(
        `No item "${id}". Close: ${
          Object.keys(ITEMS)
            .filter((k) => k.toLowerCase().includes(String(id).toLowerCase().slice(0, 3)))
            .join(', ') || 'none'
        }`,
      );
    give(id, n);
    return `${ITEMS[id].name} ×${bag[id] || 0}`;
  },

  tp(place, y) {
    devTeleport(place, y);
    return dev.state();
  },

  time(hour) {
    state.clock = (((hour / 24) % 1) + 1) % 1;
    renderClock();
    return `Day ${state.dayCount}, ${timeOfDay()} (${hour}:00)`;
  },

  nextDay() {
    advanceClock(1 - state.clock + 0.27);
    setWeather('clear', true);
    emitEvent('morning', { atHome: true });
    return `Day ${state.dayCount}, morning`;
  },

  // start the random numbers again from a seed (dev.seed() says which one this run started from)
  seed(n) {
    if (n === undefined) return randomSeed;
    seedRandom(n);
    return `random numbers from seed ${n}`;
  },

  // a story flag (js/story/flags.js) or a counter in stats; dev.flag() lists both
  flag(name, value = 1) {
    if (!name) return { story: { ...story }, stats: { ...stats } };
    if (name in STORY_FLAGS) value ? setStoryFlag(name) : (story[name] = 0);
    else stats[name] = value;
    return `${name} = ${value}`;
  },

  skip(point) {
    const go = DEV_SCENARIOS[point];
    if (!go) throw new Error(`No story point "${point}". Points: ${Object.keys(DEV_SCENARIOS).join(', ')}`);
    go();
    return dev.state();
  },

  // A new game, past the start screen, at a story point.
  start(point = 'newGame') {
    if (!DEV_SCENARIOS[point])
      throw new Error(`No story point "${point}". Points: ${Object.keys(DEV_SCENARIOS).join(', ')}`);
    if (started) {
      // the start screen is gone, so a new game means a fresh page
      clearSave();
      location.search = `?dev&at=${point}`;
      return 'reloading';
    }
    clearSave();
    beginGame();
    emitEvent('newGame');
    return dev.skip(point);
  },

  // Collision boxes, reaches, the room's bounds and frame time; also ` (backquote).
  overlay(on = !devOverlayOn) {
    devOverlayOn = on;
    devStats.hidden = !on;
    return on ? 'overlay on' : 'overlay off';
  },

  ground() {
    const i = Math.floor((player.y - 1) / TILE) * MAP_W + Math.floor(player.x / TILE);
    const kind = Object.keys(T).find((k) => T[k] === map[i]);
    return { kind, height: tileHeight[i], ...tileKind(map[i]), ...conditionsAt(i) };
  },

  // Every villager's hearts and points and what they remember seeing; with an id, sets theirs to that many hearts.
  friends(id, n) {
    if (id !== undefined) {
      const v = npcs.find((q) => q.look.id === id);
      if (!v) throw new Error(`No villager "${id}". They are: ${npcs.map((q) => q.look.id).join(', ')}`);
      Object.assign(v, { friend: Math.round(n * HEART), hurt: 0, met: true });
    }
    return Object.fromEntries(
      npcs.map((q) => [
        q.look.id,
        { hearts: hearts(q), points: friendPoints(q), saw: (q.saw || []).map((s) => `${s.kind} (${s.tone})`) },
      ]),
    );
  },

  state() {
    return {
      day: state.dayCount,
      time: timeOfDay(),
      place: state.indoors ? `room:${roomId()}` : 'outdoors',
      tile: [Math.floor(player.x / TILE), Math.floor(player.y / TILE)],
      carrying: Object.fromEntries(Object.entries(bag).filter(([, n]) => n > 0)),
      dragons: dragons.map((d) => d.name),
    };
  },
};

// ---------- the debug overlay: ` (backquote) or dev.overlay() ----------

// What SPACE or a tool reaches, as the game measures it: from the edge of a thing's collision box, or from a point.
/** @type {[string, (o: any) => boolean, () => number][]} */
const DEV_BOX_REACHES = [
  ['stool', (o) => o.key === 'stool', () => STOOL_REACH],
  ['chest', (o) => CHESTS.some((c) => chestObjOf(c) === o), () => CHEST_REACH],
  ['tool target', (o) => state.hittables.includes(o), () => 9],
];
const devPointReaches = () => [
  ...(backpack.hidden ? [] : [[backpack.x, backpack.y, 22]]),
  ...(state.indoors === ROOMS.home && stewWaiting() && stewFurniture()
    ? [[stewBowlAt().x, stewTable.y, STEW_REACH]]
    : []),
  ...drops.filter((d) => d.z <= 0).map((d) => [d.x, d.y - 2, 18]),
];

let devOverlayOn = false;
const devStats = Object.assign(document.createElement('div'), { id: 'dev-stats', hidden: true });
Object.assign(devStats.style, {
  position: 'fixed',
  left: '8px',
  top: '8px',
  zIndex: 50,
  padding: '6px 8px',
  background: 'rgba(0,0,0,0.7)',
  color: '#7cf05a',
  font: '10px/1.5 monospace',
  whiteSpace: 'pre',
  pointerEvents: 'none',
});
document.body.append(devStats);
const devFrames = { last: 0, times: [], shownAt: 0 };

// Called by render() after the world is drawn, in world pixels from the camera at (cx, cy).
window.devDraw = (cx, cy) => {
  const now = performance.now();
  if (devFrames.last) devFrames.times.push(now - devFrames.last);
  devFrames.last = now;
  if (devFrames.times.length > 60) devFrames.times.shift();
  if (!devOverlayOn || worldScale() !== 1) return;

  const onScreen = (o) =>
    o.col &&
    !o.col.off &&
    !o.hidden &&
    (!state.indoors || inRoom(state.indoors, o)) &&
    o.x > cx - 60 &&
    o.x < cx + viewer.w + 60 &&
    o.y > cy - 60 &&
    o.y < cy + viewer.h + 60;
  const shown = objects.filter(onScreen);
  ctx.save();
  ctx.lineWidth = 1;
  // collision boxes
  ctx.strokeStyle = 'rgba(255, 70, 70, 0.9)';
  for (const o of shown)
    ctx.strokeRect(
      Math.round(o.col.x0 - cx) + 0.5,
      Math.round(o.col.y0 - cy) + 0.5,
      o.col.x1 - o.col.x0,
      o.col.y1 - o.col.y0,
    );
  // reaches: green where the player is in reach now
  for (const [, is, reach] of DEV_BOX_REACHES) {
    const r = reach();
    for (const o of shown) {
      if (!is(o)) continue;
      ctx.strokeStyle = boxDist(o.col) < r ? 'rgba(124, 240, 90, 0.95)' : 'rgba(90, 200, 255, 0.7)';
      ctx.beginPath();
      ctx.roundRect(
        Math.round(o.col.x0 - r - cx) + 0.5,
        Math.round(o.col.y0 - r - cy) + 0.5,
        o.col.x1 - o.col.x0 + 2 * r,
        o.col.y1 - o.col.y0 + 2 * r,
        r,
      );
      ctx.stroke();
    }
  }
  for (const [x, y, r] of devPointReaches()) {
    ctx.strokeStyle =
      Math.hypot(player.x - x, player.y - y) < r ? 'rgba(124, 240, 90, 0.95)' : 'rgba(90, 200, 255, 0.7)';
    ctx.beginPath();
    ctx.arc(Math.round(x - cx) + 0.5, Math.round(y - cy) + 0.5, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // the room's bounds
  if (state.indoors) {
    const { x0, y0, x1, y1 } = state.indoors.px;
    ctx.strokeStyle = 'rgba(255, 211, 107, 0.9)';
    ctx.strokeRect(Math.round(x0 - cx) + 0.5, Math.round(y0 - cy) + 0.5, x1 - x0 - 1, y1 - y0 - 1);
  }
  // the point the player stands on, which every reach is measured from
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(player.x - cx) - 1, Math.round(player.y - cy), 3, 1);
  ctx.fillRect(Math.round(player.x - cx), Math.round(player.y - cy) - 1, 1, 3);
  ctx.restore();

  if (now - devFrames.shownAt > 250) {
    devFrames.shownAt = now;
    const ms = devFrames.times.reduce((a, b) => a + b, 0) / (devFrames.times.length || 1);
    const worst = Math.max(0, ...devFrames.times);
    devStats.textContent = [
      `${(1000 / ms).toFixed(0)} fps   ${ms.toFixed(1)} ms/frame   worst ${worst.toFixed(0)} ms`,
      `x ${player.x.toFixed(1)}  y ${player.y.toFixed(1)}  tile ${Math.floor(player.x / TILE)}, ${Math.floor(player.y / TILE)}  ${state.indoors ? 'room:' + roomId() : 'outdoors'}`,
      `${shown.length} colliders on screen   red: collision   blue: reach   green: in reach`,
    ].join('\n');
  }
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'Backquote' && document.activeElement?.tagName !== 'INPUT') dev.overlay();
});

{
  const at = new URLSearchParams(location.search).get('at');
  if (at) dev.start(at);
  console.info('Dev mode. Type dev.help() for the commands; ` shows the debug overlay.');
}
