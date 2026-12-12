// Saving the adventure in the browser: every so often, when the tab is hidden or closed, and after a night's sleep.
// Felled trees, mined ore and the like grow back anyway, so the save keeps the story and the player's things.

import {
  AROUND,
  COATS,
  DRAGON_SPECIES,
  EXPOSE,
  FLY_ALT,
  GROWN,
  HERO_PRESETS,
  ITEMS,
  LURE_IDS,
  MAP_H,
  MAP_W,
  MOM_MEMORY_KEY,
  MOOD_START,
  OX,
  OY,
  POIS,
  ROOMS,
  ROOST_SLOTS,
  STAGES,
  TILE,
  addObject,
  applySail,
  archery,
  backpack,
  bag,
  beginGame,
  canStand,
  canWater,
  colliders,
  craterSpot,
  deckPos,
  deep,
  dragonObjectId,
  dragons,
  dress,
  drops,
  dyes,
  eggPast,
  eggs,
  exposedTo,
  fishLog,
  fishLogBtn,
  flame,
  gameDays,
  groundAt,
  has,
  hasMap,
  hash,
  heroLook,
  homeBelt,
  iceRing,
  isNight,
  isString,
  isWet,
  journal,
  lavaPool,
  loadFeatures,
  mapBtn,
  moodOf,
  npcs,
  nursery,
  packSlots,
  perchSpot,
  placeCollider,
  player,
  renderInventory,
  renderPurse,
  restitch,
  restoreBuild,
  restoreDeep,
  restoreDunes,
  restoreIce,
  restoreNursery,
  restorePirates,
  restorePlots,
  restoreRoost,
  restoreSkerryPapers,
  restoreSkyIsle,
  restoreTinker,
  revealHomeIsle,
  roost,
  roostSpot,
  ruin,
  saveBuild,
  saveDeep,
  saveDunes,
  saveFeatures,
  saveIce,
  saveNursery,
  savePirates,
  savePlots,
  saveRoost,
  saveSkyIsle,
  saveTinker,
  seen,
  setStage,
  setWeather,
  shipObj,
  showReturning,
  spawnDrop,
  standSpotNear,
  started,
  state,
  stats,
  stitches,
  syncPack,
  syncRuin,
  takeWing,
  toast,
  updateArcherLines,
  upgrades,
  viewer,
  villageFire,
  wallMap,
  wearBackpack,
  weather,
  wetAt,
} from './game.js';

const SAVE_KEY = 'hw-save';
const SAVE_VERSION = 2;
const AUTOSAVE_MS = 20000;
// The last place the player stood on firm ground; a game saved while swimming resumes there, and one saved
// mid-flight carries on in the air (older saves without the flight land there instead).
let safeSpot = null;
state.conversationId = null;

function readSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    return s?.v === SAVE_VERSION ? s : s?.v === 1 ? fromV1(s) : null;
  } catch (e) {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(MOM_MEMORY_KEY);
  } catch (e) {
    /* storage unavailable */
  }
}

export const roomId = () => (state.indoors ? Object.keys(ROOMS).find((k) => ROOMS[k] === state.indoors) : null);
const onFirmGround = () =>
  !state.flight &&
  !state.sail &&
  !state.hop &&
  !state.fade &&
  !player.seat &&
  !player.swimming &&
  !player.flying &&
  player.jumpT < 0;

// The explored parts of the map, as run lengths of alternating unseen and seen tiles.
function packSeen() {
  const runs = [];
  let v = 0;
  let n = 0;
  for (const b of seen) {
    if (b === v) n++;
    else {
      runs.push(n);
      v = b;
      n = 1;
    }
  }
  runs.push(n);
  return runs.join(',');
}

// A save from a narrower map is unpacked at its own width, then copied over row by row.
function unpackSeen(s, w = MAP_W) {
  const runs = s.split(',').map(Number);
  const out = w === MAP_W ? seen : new Uint8Array(runs.reduce((a, n) => a + n, 0));
  let i = 0;
  let v = 0;
  for (const n of runs) {
    out.fill(v, i, i + n);
    i += n;
    v ^= 1;
  }
  if (out !== seen)
    for (let y = 0; y < Math.min(MAP_H, out.length / w); y++) seen.set(out.subarray(y * w, (y + 1) * w), y * MAP_W);
  viewer.fogDirty = true;
  viewer.lastReveal = '';
}

// The map saves made before it grew, and the rooms below it, which moved down with its bottom edge.
const OLD_WORLD = [480, 360];
function movedRooms({ world: w, player: p }) {
  const [, h] = w.size;
  if (h === MAP_H) return;
  const dy = (MAP_H - h) * TILE;
  const down = (y) => (y >= h * TILE ? y + dy : y);
  p.at.y = down(p.at.y);
  for (const d of w.drops) d[2] = down(d[2]);
  for (const e of w.eggs) e.y = down(e.y);
  for (const d of w.dragons) d.y = down(d.y);
}

// Saves from before the world and the player were saved apart (version 1, with everything side by side): the same
// fields, sorted into the two.
function fromV1(s) {
  const up = s.upgrades || {};
  const bag = { ...s.bag };
  // older saves took the tent off the hotbar while it was pitched; the golden lure was once bought for good
  if (s.build?.placed?.some((p) => p.kind === 'tent')) bag.tent ||= 1;
  if (up.lure) bag.goldenLure = (bag.goldenLure || 0) + 10;
  const follower = s.dragons.findIndex((d) => d.follower);
  const { x, y, room, dir, fedT, flight, sail } = s.player;
  return {
    v: SAVE_VERSION,
    world: {
      size: s.world || OLD_WORLD,
      clock: s.clock,
      dayCount: s.dayCount,
      weather: s.weather,
      ship: { ...s.ship, sail: !!up.sail, bell: !!up.bell },
      taken: { backpack: !!bag.backpack, belt: !!bag.toolBelt, wallMap: !!bag.map },
      stats: s.stats,
      eggStage: s.eggStage,
      eggs: s.eggs,
      dragons: s.dragons.map(({ follower, ...d }) => (follower ? { ...d, roost: null, nursery: false } : d)),
      drops: s.drops,
      ruin: s.ruin,
      dunes: s.dunes,
      sky: s.sky,
      deep: s.deep,
      pirates: s.pirates,
      build: s.build,
      ice: s.ice,
      roost: s.roost,
      nursery: s.nursery,
      farm: s.farm,
      features: s.features,
    },
    player: {
      conversationId: s.conversationId,
      hero: s.hero,
      at: { x, y, room, dir, fedT },
      flight,
      aboard: sail,
      bag,
      pack: s.pack,
      ...Object.fromEntries(
        ['hand', 'hotbar', 'focus', 'activeTool', 'outfit'].filter((k) => k in s).map((k) => [k, s[k]]),
      ),
      stitches: s.stitches,
      dye: s.dye,
      lure: s.lure,
      journal: s.journal,
      npcs: s.npcs,
      map: { ...s.map, width: (s.world || OLD_WORLD)[0] },
      coins: s.coins ?? (s.silver || 0) * 10,
      upgrades: { bow: up.bow || 0, tools: { ...up.tools } },
      fishLog: s.fishLog,
      archery: s.archery,
      tinker: s.tinker,
      torch: s.torch,
      stamina: s.stamina,
      follower: follower < 0 ? null : follower,
      carrying: s.eggs.some((e) => e.state === 'carried'),
    },
  };
}

// The save, in two parts: the world, the same for every player (in co-op, what the host sends a guest), and the
// player's own: where they are, what they carry and know, which dragon follows them. Each loads on its own, the world
// first. A new field goes in the part it belongs to: would a guest in the host's world see it (world), or is it the
// host's own (player)?
export function snapshot() {
  return { v: SAVE_VERSION, world: saveWorld(), player: savePlayer() };
}

// underwater off the ship, or over on a pirate deck, the game picks up again aboard it
const aboard = () => !!state.sail || !!state.plunder || (deep.on && deep.ship);

// Where the player picks up again.
function savedSpot() {
  // seated on a stool, they're saved standing on the floor in front of it
  if (player.seat) return { ...standSpotNear(player, player.seat.x, player.seat.y + 10), room: roomId() };
  if (aboard() && !state.sail) return { x: shipObj.x, y: shipObj.y, room: null };
  return state.sail || onFirmGround() || !safeSpot ? { x: player.x, y: player.y, room: roomId() } : safeSpot;
}

export function saveWorld() {
  return {
    size: [MAP_W, MAP_H],
    clock: state.clock,
    dayCount: state.dayCount,
    weather: weather.want,
    ship: {
      x: shipObj.x,
      y: shipObj.y,
      facing: shipObj.facing,
      dir: shipObj.dir,
      sail: upgrades.sail,
      bell: upgrades.bell,
    },
    // what's been taken from where it started out
    taken: { backpack: !!backpack.hidden, belt: !!homeBelt.hidden, wallMap: !!wallMap().hidden },
    stats: { ...stats },
    eggStage: state.eggStage,
    eggs: eggs.map((e) => ({
      species: e.species,
      state: e.state,
      x: e.x,
      y: e.y,
      hatchT: e.hatchT,
      pool: !!e.pool,
      crater: !!e.crater,
    })),
    dragons: dragons.map((d) => {
      const at = state.flight && state.flight.dragon === d ? savedSpot() : d.fishing?.home || d;
      // the one following the player is the player's (see savePlayer), and not in a roost or the nursery
      const following = d === state.follower;
      return {
        species: d.species,
        name: d.name,
        stage: d.stage,
        x: Math.round(at.x),
        y: Math.round(at.y),
        saddled: !!d.saddled,
        roost: following ? null : (d.roost ?? null),
        nursery: !following && !!d.nursery,
        grow: +(d.grow || 0).toFixed(3),
        mood: Math.round(moodOf(d)),
        fedAt: +(d.fedAt ?? gameDays()).toFixed(3),
        favKnown: !!d.favKnown,
        disKnown: !!d.disKnown,
      };
    }),
    drops: drops
      .filter((d) => d.z <= 0 && !d.fuel && !d.thrown)
      .map((d) =>
        d.mark ? [d.item, Math.round(d.x), Math.round(d.y), d.mark] : [d.item, Math.round(d.x), Math.round(d.y)],
      ),
    ruin: { solved: ruin.solved },
    dunes: saveDunes(),
    sky: saveSkyIsle(),
    deep: saveDeep(),
    pirates: savePirates(),
    build: saveBuild(),
    ice: saveIce(),
    roost: saveRoost(),
    nursery: saveNursery(),
    farm: savePlots(),
    features: saveFeatures(),
  };
}

function savePlayer() {
  const things = { ...bag };
  if (player.cook) things[player.cook.id] = (things[player.cook.id] || 0) + 1;
  return {
    conversationId: state.conversationId,
    hero: { name: player.name, look: player.look.parts },
    at: { ...savedSpot(), dir: player.dir, fedT: Math.max(0, player.fedT || 0) },
    flight: flightSave(),
    aboard: aboard(),
    bag: things,
    pack: packSlots,
    hand: state.hand,
    outfit: state.outfit,
    stitches: { ...stitches },
    dye: dyes.last,
    lure: state.lureChoice,
    journal,
    // what each villager has given or told them
    // with how much each likes the player (js/npcs/friendship.js)
    npcs: npcs.map((n) => ({
      gaveAxe: n.gaveAxe,
      gaveRod: n.gaveRod,
      scrapGiven: n.scrapGiven,
      tipTold: n.tipTold,
      friend: n.friend,
      hurt: n.hurt,
      met: n.met,
      chatDay: n.chatDay,
      warmedBy: n.warmedBy,
      heartGifts: n.heartGifts,
    })),
    map: {
      seen: packSeen(),
      width: MAP_W,
      learned: POIS.filter((p) => p.learned).map((p) => p.id),
      seenPois: POIS.filter((p) => p.seen).map((p) => p.id),
      marked: POIS.filter((p) => p.marked).map((p) => p.id),
    },
    coins: state.coins,
    upgrades: { bow: upgrades.bow, tools: { ...upgrades.tools } },
    fishLog,
    archery: { stage: archery.stage, active: archery.active, intro: archery.intro },
    tinker: saveTinker(),
    torch: { out: flame.out, left: Math.round(flame.left) },
    can: { left: canWater.left },
    stamina: player.stamina,
    follower: state.follower ? dragons.indexOf(state.follower) : null,
    // the egg out of its place (in the world part) is in their arms
    carrying: !!state.carried,
  };
}

function flightSave() {
  if (!state.flight || state.flight.warp || !dragons.includes(state.flight.dragon)) return null;
  return {
    x: Math.round(state.flight.x),
    y: Math.round(state.flight.y),
    dir: state.flight.dir,
    face: state.flight.face,
    dragon: dragons.indexOf(state.flight.dragon),
    species: state.flight.dragon.species,
  };
}

// Back on the same dragon's back, flying where the game was saved, with a little dragon following along beside.
function restoreFlight(f) {
  const d = f && dragons[f.dragon];
  if (!d || d.species !== f.species || d.stage !== GROWN || !d.saddled || state.sail) return;
  state.indoors = null;
  d.obj.hidden = true;
  d.obj.col.off = true;
  Object.assign(d, { perched: false, roost: null, x: f.x, y: f.y, alt: FLY_ALT });
  takeWing(d, f.x, f.y, FLY_ALT, f.dir);
  Object.assign(state.flight, { mode: 'fly', face: f.face || f.dir });
  Object.assign(player, { x: f.x, y: f.y, flying: true, swimming: false });
  if (state.follower && state.follower !== d && state.follower.stage < GROWN)
    Object.assign(state.follower, { x: f.x - 30, y: f.y, flying: true, alt: 30 });
}

export function saveGame(announce = false) {
  if (state.level) return; // not in the level editor (js/dev/level.js)
  // a world that crashed part way through a frame may be broken; the last save from before it is safer
  if (!started || gameCrashed) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot()));
    if (announce) toast('GAME SAVED', `Day ${state.dayCount}`);
  } catch (e) {
    /* storage full or unavailable */
  }
}

// ---------- loading ----------

function restore(s) {
  movedRooms(s);
  loadWorld(s.world);
  loadPlayer(s.player);
  // a paper from the skerry's hoard that's neither lying about nor theirs goes back where it blew to
  restoreSkerryPapers();
  renderInventory();
}

export function loadWorld(w) {
  state.clock = w.clock;
  state.dayCount = w.dayCount;
  setWeather(w.weather, true);
  Object.assign(stats, w.stats);
  backpack.hidden = !!w.taken.backpack;
  homeBelt.hidden = !!w.taken.belt;
  wallMap().hidden = !!w.taken.wallMap;
  restoreBuild(w.build);
  restoreIce(w.ice);
  restoreShip(w.ship);
  restoreRoost(w.roost);
  restoreNursery(w.nursery);
  restorePlots(w.farm);
  restoreEggs(w);
  // saves from before the rune stones that already took the egg count the stones as woken
  ruin.solved = !!w.ruin?.solved || eggs.some((e) => e.species === 'nightFury' && e.state !== 'wild');
  state.ruinNight = isNight();
  syncRuin();
  restoreDunes(w.dunes);
  restoreSkyIsle(w.sky);
  restoreDeep(w.deep);
  restorePirates(w.pirates);
  restoreDragons(w.dragons);
  drops.length = 0;
  for (const [item, x, y, mark] of w.drops) {
    if (!ITEMS[item]) continue;
    spawnDrop(item, x, y, 0, 0, 0);
    Object.assign(
      drops[drops.length - 1],
      { left: true, floating: wetAt(x, y) && !ITEMS[item].sinks },
      mark && { mark },
    );
  }
  loadFeatures(w.features);
}

function loadPlayer(p) {
  state.conversationId = p.conversationId || null;
  player.name = p.hero.name;
  // saves from before the customiser keep the hero they chose, 'male' or 'female'
  player.look = heroLook(typeof p.hero.look === 'string' ? HERO_PRESETS[p.hero.look] : p.hero.look);
  // items since retired (the hammer) are dropped
  for (const [id, n] of Object.entries(p.bag)) if (ITEMS[id]) bag[id] = n;
  Object.assign(journal.started, p.journal.started);
  Object.assign(journal.done, p.journal.done);
  Object.assign(journal.found, p.journal.found);
  restoreHotbar(p);
  packSlots.splice(0, Infinity, ...(p.pack || []));
  syncPack();
  p.npcs.forEach((d, i) => {
    if (npcs[i]) Object.assign(npcs[i], d);
  });
  if (has('backpack')) wearBackpack();
  if (hasMap()) mapBtn.hidden = false;
  unpackSeen(p.map.seen, p.map.width);
  for (const poi of POIS) {
    poi.learned ||= p.map.learned.includes(poi.id);
    poi.seen ||= p.map.seenPois.includes(poi.id);
    poi.marked ||= !!p.map.marked?.includes(poi.id);
  }
  if (hasMap()) revealHomeIsle();
  restoreTinker(p.tinker);
  restorePosition(p);
  restoreFollower(p.follower);
  if (p.carrying) state.carried = eggs.find((e) => e.state === 'carried') || null;
  restoreFlight(p.flight);
  restoreTrade(p);
  Object.assign(flame, p.torch);
  Object.assign(canWater, p.can);
  player.stamina = p.stamina ?? 1;
  restoreOutfit(p);
}

// The tool in hand; older saves kept it as a slot of their own hotbar, or older still as the active tool.
function restoreHotbar(s) {
  const id =
    typeof s.hand === 'string' ? s.hand : s.hotbar ? s.hotbar[s.hand] : s.focus === 'tools' ? s.activeTool : null;
  state.hand = ITEMS[id]?.tool ? id : null;
  if (s.lure === null || LURE_IDS.includes(s.lure)) state.lureChoice = s.lure;
}

// Saves from before clothes keep their way onto the frozen isle and the volcano: whoever has already been into the
// ice cave has a fur coat, and whoever has worked the volcano a fireproof jacket.
function restoreOutfit(s) {
  Object.assign(stitches, s.stitches);
  for (const id of Object.keys(stitches)) if (COATS[id]) restitch(id);
  if (isString(s.dye)) dyes.last = s.dye;
  if (!('outfit' in s)) {
    if (stats.caves > 0 || iceRing.some((o) => o.hidden)) bag.furCoat = 1;
    if (eggPast('warming') || stats.ore > 0 || stats.lava > 0) bag.fireJacket = 1;
    const need = EXPOSE[exposedTo()]?.outfit;
    state.outfit = need && has(need) ? need : null;
  } else state.outfit = s.outfit && has(s.outfit) ? s.outfit : null;
  dress();
}

// Saves from before the merchant, the fish log and the archer's challenges simply start those fresh.
function restoreTrade(p) {
  state.coins = p.coins;
  Object.assign(upgrades, { bow: p.upgrades.bow, tools: { ...p.upgrades.tools } });
  if (p.fishLog) {
    Object.assign(fishLog.caught, p.fishLog.caught);
    Object.assign(fishLog.told, p.fishLog.told);
  }
  Object.assign(archery, p.archery);
  fishLogBtn.hidden = !has('fishLog');
  renderPurse();
  updateArcherLines();
}

function restoreShip({ sail, bell, ...ship }) {
  // a ship saved at its old mooring, too far off the jetty to step aboard, comes alongside it
  const oldMooring = ship.x === Math.round((85.6 + OX) * TILE) && ship.y === Math.round((102.5 + OY) * TILE);
  if (!oldMooring) Object.assign(shipObj, ship);
  Object.assign(upgrades, { sail: !!sail, bell: !!bell });
  applySail();
}

function restorePosition({ at: p, aboard }) {
  state.indoors = p.room ? ROOMS[p.room] || null : null;
  Object.assign(player, { x: p.x, y: p.y, dir: p.dir, fedT: p.fedT, swimming: false, flying: false });
  // a spot saved in an older layout of the cave may now be solid rock
  if (state.indoors?.cave && !state.indoors.sea && !canStand(player, p.x, p.y))
    Object.assign(player, { x: (state.indoors.door + 0.5) * TILE, y: state.indoors.doorY * TILE - 2, dir: 'up' });
  // and one outdoors may now be inside a rock face
  else if (!state.indoors && !isWet(groundAt(p.x, p.y - 1)) && !canStand(player, p.x, p.y))
    Object.assign(player, standSpotNear(player, p.x, p.y));
  if (!aboard) return;
  const deck = deckPos();
  state.sail = { vx: 0, vy: 0, wakeT: 0, shoreT: 0, shore: null };
  shipObj.rider = player.look;
  Object.assign(player, { x: deck.x, y: shipObj.y, flying: true });
}

function restoreEggs(s) {
  for (const stage of STAGES) if (STAGES.indexOf(stage) <= STAGES.indexOf(s.eggStage)) setStage(stage);
  // saves from before eggs kept their kind line up with the eggs there were then, in order
  const before = !s.eggs.some((d) => d.species) && eggs.filter((e) => e.species !== 'skrill');
  s.eggs.forEach((d, i) => {
    const e = before ? before[i] : eggs.find((n) => n.species === d.species);
    if (!e || d.state === 'wild') return;
    // in the cave's lava pool or the crater, only the egg's own drawing shows it
    if (d.state === 'warming') {
      const at = d.pool ? lavaPool : d.crater ? craterSpot() : d;
      const sunk = !!(d.pool || d.crater);
      Object.assign(e, {
        x: at.x,
        y: at.y,
        hidden: sunk,
        pool: !!d.pool,
        crater: !!d.crater,
        crack: 0,
        hatchT: d.hatchT,
        state: 'warming',
      });
      placeCollider(e);
      e.col.off = sunk;
      return;
    }
    if (d.state === 'down') {
      Object.assign(e, { x: d.x, y: d.y, hidden: false, state: 'down' });
      placeCollider(e);
      e.col.off = false;
      return;
    }
    Object.assign(e, { hidden: true, state: d.state });
    e.col.off = true;
  });
}

function restoreDragons(list) {
  for (const s of list) {
    if (!DRAGON_SPECIES[s.species]) continue;
    const d = {
      species: s.species,
      x: s.x,
      y: s.y,
      alt: 0,
      dir: 'down',
      anim: 0,
      frame: 0,
      flying: false,
      stuck: 0,
      jumpT: 0,
      jumpDelay: 0,
      emote: null,
      emoteT: 0,
      chirpT: 4,
      stage: s.stage,
      swoop: null,
      catchT: 0,
      home: { x: s.x, y: s.y },
      wanderT: 3,
      name: s.name,
      // dragons grown before saddles were a thing were already being ridden, so they keep a saddle on
      saddled: s.saddled ?? s.stage === GROWN,
      roost: roost.built && s.roost < ROOST_SLOTS.length ? (s.roost ?? null) : null,
      nursery: nursery.built && !!s.nursery && s.stage < GROWN,
      grow: s.grow || 0,
      mood: s.mood ?? MOOD_START,
      fedAt: s.fedAt ?? null,
      favKnown: !!s.favKnown,
      disKnown: !!s.disKnown,
    };
    dragons.push(d);
    if (d.stage === GROWN) {
      const spot =
        d.roost !== null
          ? roostSpot(d.roost)
          : perchSpot(s.x, s.y, AROUND) || perchSpot(villageFire.x, villageFire.y + 40, AROUND);
      const o = {
        id: dragonObjectId(d),
        key: `dragon_${d.species}`,
        x: spot.x,
        y: spot.y,
        phase: 0,
        hidden: false,
        saddled: d.saddled,
        col: { off: false },
        faceRight: d.roost !== null ? ROOST_SLOTS[d.roost][0] < 0 : hash(spot.x, spot.y, 5) < 0.5,
      };
      placeCollider(o);
      addObject(o);
      colliders.push(o.col);
      Object.assign(d, { obj: o, x: spot.x, y: spot.y, perched: true, flap: 0, spot: null, settleOnLand: false });
    } else {
      const near = canStand(d, s.x, s.y) ? { x: s.x, y: s.y } : standSpotNear(d, villageFire.x, villageFire.y + 34);
      Object.assign(d, near, { home: { ...near }, target: { ...near } });
    }
  }
}

// The dragon following the player, once the player is back where they were: a young one beside them, or on the wing
// over the ship.
function restoreFollower(i) {
  const d = i === null ? null : dragons[i];
  if (!d) return;
  state.follower = d;
  if (d.stage === GROWN) return;
  if (state.sail) Object.assign(d, { flying: true, alt: 30 });
  else {
    const near = standSpotNear(d, player.x + 14, player.y - 2);
    Object.assign(d, near, { home: { ...near }, target: { ...near } });
  }
}

// ---------- start screen and autosave ----------

const continueBtn = document.getElementById('continue');
export const savedGame = readSave();
if (savedGame) showReturning(savedGame);

continueBtn.addEventListener('click', () => {
  try {
    restore(savedGame);
  } catch (e) {
    // stop on the crash screen rather than starting half-loaded and letting autosave overwrite the save
    crashGame(e);
    return;
  }
  beginGame();
  window.trackEvent?.('game_start', { mode: 'continue', hero: player.look.sex });
  setTimeout(() => toast('WELCOME BACK', `${player.name}, day ${state.dayCount}`), 600);
});

setInterval(() => {
  if (started && onFirmGround()) safeSpot = { x: player.x, y: player.y, room: roomId() };
}, 500);
setInterval(() => saveGame(), AUTOSAVE_MS);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveGame();
});
window.addEventListener('pagehide', () => saveGame());
