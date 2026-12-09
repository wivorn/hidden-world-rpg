// Saving the adventure in the browser: every so often, when the tab is hidden or closed, and after a night's sleep.
// Felled trees, mined ore and the like grow back anyway, so the save keeps the story and the player's things.

const SAVE_KEY = 'hw-save';
const SAVE_VERSION = 1;
const AUTOSAVE_MS = 20000;
// The last place the player stood on firm ground; a game saved while swimming resumes there, and one saved
// mid-flight carries on in the air (older saves without the flight land there instead).
let safeSpot = null;
let conversationId = null;

function readSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    return s && s.v === SAVE_VERSION ? s : null;
  } catch (e) {
    return null;
  }
}

function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(MOM_MEMORY_KEY);
  } catch (e) {
    /* storage unavailable */
  }
}

const roomId = () => (indoors ? Object.keys(ROOMS).find((k) => ROOMS[k] === indoors) : null);
const onFirmGround = () =>
  !flight && !sail && !hop && !fade && !player.seat && !player.swimming && !player.flying && player.jumpT < 0;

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
  fogDirty = true;
  lastReveal = '';
}

// The map saves made before it grew, and the rooms below it, which moved down with its bottom edge.
const OLD_WORLD = [480, 360];
function movedRooms(s) {
  const [, h] = s.world || OLD_WORLD;
  if (h === MAP_H) return;
  const dy = (MAP_H - h) * TILE;
  const down = (y) => (y >= h * TILE ? y + dy : y);
  s.player.y = down(s.player.y);
  for (const d of s.drops) d[2] = down(d[2]);
  for (const e of s.eggs) e.y = down(e.y);
  for (const d of s.dragons) d.y = down(d.y);
}

function snapshot() {
  // underwater off the ship, or over on a pirate deck, the game picks up again aboard it
  const aboard = !!sail || !!plunder || (deep.on && deep.ship);
  // seated on a stool, they're saved standing on the floor in front of it
  const seat = player.seat && { ...standSpotNear(player, player.seat.x, player.seat.y + 10), room: roomId() };
  const spot =
    seat ||
    (aboard && !sail
      ? { x: shipObj.x, y: shipObj.y, room: null }
      : sail || onFirmGround() || !safeSpot
        ? { x: player.x, y: player.y, room: roomId() }
        : safeSpot);
  const things = { ...bag };
  if (player.cook) things[player.cook.id] = (things[player.cook.id] || 0) + 1;
  return {
    v: SAVE_VERSION,
    conversationId,
    world: [MAP_W, MAP_H],
    hero: { name: player.name, look: player.look.id },
    clock,
    dayCount,
    weather: weather.want,
    player: { ...spot, dir: player.dir, fedT: Math.max(0, player.fedT || 0), flight: flightSave(), sail: aboard },
    ship: { x: shipObj.x, y: shipObj.y, facing: shipObj.facing, dir: shipObj.dir },
    bag: things,
    pack: packSlots,
    hand,
    outfit,
    stitches: { ...stitches },
    dye: dyes.last,
    lure: lureChoice,
    stats: { ...stats },
    journal,
    npcs: npcs.map((n) => ({ gaveAxe: n.gaveAxe, gaveRod: n.gaveRod, scrapGiven: n.scrapGiven, tipTold: n.tipTold })),
    flock: { asked: flockAsked, done: flockDone },
    dog: { state: dog.state, asked: dog.asked },
    eggStage,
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
      const at = flight && flight.dragon === d ? spot : d.fishing?.home || d;
      return {
        species: d.species,
        name: d.name,
        stage: d.stage,
        x: Math.round(at.x),
        y: Math.round(at.y),
        follower: d === follower,
        saddled: !!d.saddled,
        roost: d.roost ?? null,
        nursery: !!d.nursery,
        grow: +(d.grow || 0).toFixed(3),
        mood: Math.round(moodOf(d)),
        fedAt: +(d.fedAt ?? gameDays()).toFixed(3),
        favKnown: !!d.favKnown,
        disKnown: !!d.disKnown,
      };
    }),
    map: {
      seen: packSeen(),
      learned: POIS.filter((p) => p.learned).map((p) => p.id),
      seenPois: POIS.filter((p) => p.seen).map((p) => p.id),
      marked: POIS.filter((p) => p.marked).map((p) => p.id),
    },
    drops: drops
      .filter((d) => d.z <= 0 && !d.fuel && !d.thrown)
      .map((d) =>
        d.mark ? [d.item, Math.round(d.x), Math.round(d.y), d.mark] : [d.item, Math.round(d.x), Math.round(d.y)],
      ),
    coins,
    upgrades: { ...upgrades },
    fishLog,
    chest: { ...chestStore },
    hermitChest: { ...hermitStore },
    chestSlots: saveChestSlots(),
    archery: { stage: archery.stage, active: archery.active, intro: archery.intro },
    ruin: { solved: ruin.solved },
    dunes: saveDunes(),
    sky: saveSkyIsle(),
    deep: saveDeep(),
    pirates: savePirates(),
    tinker: saveTinker(),
    build: saveBuild(),
    ice: saveIce(),
    torch: { out: flame.out, left: Math.round(flame.left) },
    stamina: player.stamina,
    roost: saveRoost(),
    nursery: saveNursery(),
    farm: savePlots(),
  };
}

function flightSave() {
  if (!flight || flight.warp || !dragons.includes(flight.dragon)) return null;
  return {
    x: Math.round(flight.x),
    y: Math.round(flight.y),
    dir: flight.dir,
    face: flight.face,
    dragon: dragons.indexOf(flight.dragon),
    species: flight.dragon.species,
  };
}

// Back on the same dragon's back, flying where the game was saved, with a little dragon following along beside.
function restoreFlight(f) {
  const d = f && dragons[f.dragon];
  if (!d || d.species !== f.species || d.stage !== GROWN || !d.saddled || sail) return;
  indoors = null;
  d.obj.hidden = true;
  d.obj.col.off = true;
  Object.assign(d, { perched: false, roost: null, x: f.x, y: f.y, alt: FLY_ALT });
  takeWing(d, f.x, f.y, FLY_ALT, f.dir);
  Object.assign(flight, { mode: 'fly', face: f.face || f.dir });
  Object.assign(player, { x: f.x, y: f.y, flying: true, swimming: false });
  if (follower && follower !== d && follower.stage < GROWN)
    Object.assign(follower, { x: f.x - 30, y: f.y, flying: true, alt: 30 });
}

function saveGame(announce = false) {
  // a world that crashed part way through a frame may be broken; the last save from before it is safer
  if (!started || gameCrashed) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot()));
    if (announce) toast('GAME SAVED', `Day ${dayCount}`);
  } catch (e) {
    /* storage full or unavailable */
  }
}

// ---------- loading ----------

function restore(s) {
  conversationId = s.conversationId || null;
  movedRooms(s);
  player.name = s.hero.name;
  if (PLAYER_LOOKS[s.hero.look]) player.look = PLAYER_LOOKS[s.hero.look];
  clock = s.clock;
  dayCount = s.dayCount;
  setWeather(s.weather, true);

  // items since retired (the hammer) are dropped
  for (const [id, n] of Object.entries(s.bag)) if (ITEMS[id]) bag[id] = n;
  Object.assign(stats, s.stats);
  Object.assign(journal.started, s.journal.started);
  Object.assign(journal.done, s.journal.done);
  restoreHotbar(s);
  packSlots.splice(0, Infinity, ...(s.pack || []));
  syncPack();
  s.npcs.forEach((d, i) => {
    if (npcs[i]) Object.assign(npcs[i], d);
  });
  homeBelt.hidden = has('toolBelt');
  if (has('backpack')) wearBackpack();
  if (hasMap()) {
    wallMap().hidden = true;
    mapBtn.hidden = false;
  }
  unpackSeen(s.map.seen, (s.world || OLD_WORLD)[0]);
  for (const p of POIS) {
    p.learned ||= s.map.learned.includes(p.id);
    p.seen ||= s.map.seenPois.includes(p.id);
    p.marked ||= !!s.map.marked?.includes(p.id);
  }
  if (hasMap()) revealHomeIsle();

  restoreFlock(s.flock);
  restoreDog(s.dog);
  restoreTinker(s.tinker);
  restoreBuild(s.build);
  restoreIce(s.ice);
  restorePlayer(s);
  restoreRoost(s.roost);
  restoreNursery(s.nursery);
  restorePlots(s.farm);
  restoreEggs(s);
  // saves from before the rune stones that already took the egg count the stones as woken
  ruin.solved = !!s.ruin?.solved || eggs.some((e) => e.species === 'nightFury' && e.state !== 'wild');
  ruinNight = isNight();
  syncRuin();
  restoreDunes(s.dunes);
  restoreSkyIsle(s.sky);
  restoreDeep(s.deep);
  restorePirates(s.pirates);
  restoreDragons(s.dragons);
  restoreFlight(s.player.flight);

  drops.length = 0;
  for (const [item, x, y, mark] of s.drops) {
    if (!ITEMS[item]) continue;
    spawnDrop(item, x, y, 0, 0, 0);
    Object.assign(
      drops[drops.length - 1],
      { left: true, floating: wetAt(x, y) && item !== 'stone' && !SINKS.has(item) },
      mark && { mark },
    );
  }
  restoreSkerryPapers();
  restoreTrade(s);
  Object.assign(flame, s.torch);
  player.stamina = s.stamina ?? 1;
  restoreOutfit(s);
  renderInventory();
}

// The tool in hand; older saves kept it as a slot of their own hotbar, or older still as the active tool.
function restoreHotbar(s) {
  const id =
    typeof s.hand === 'string' ? s.hand : s.hotbar ? s.hotbar[s.hand] : s.focus === 'tools' ? s.activeTool : null;
  hand = ITEMS[id]?.tool ? id : null;
  if (s.lure === null || LURE_IDS.includes(s.lure)) lureChoice = s.lure;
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
    outfit = need && has(need) ? need : null;
  } else outfit = s.outfit && has(s.outfit) ? s.outfit : null;
  dress();
}

// Saves from before the merchant, the fish log and the archer's challenges simply start those fresh. The golden
// lure used to be bought once and kept for good; now lures get used up, so a save that bought it gets ten.
function restoreTrade(s) {
  coins = s.coins ?? (s.silver || 0) * 10;
  const { lure, ...kept } = s.upgrades || {};
  Object.assign(upgrades, kept, { tools: { ...kept.tools } });
  if (lure) bag.goldenLure = (bag.goldenLure || 0) + 10;
  Object.assign(chestStore, s.chest);
  if (s.hermitChest) {
    for (const id of Object.keys(hermitStore)) delete hermitStore[id];
    Object.assign(hermitStore, s.hermitChest);
  }
  restoreChestSlots(s.chestSlots);
  if (s.fishLog) {
    Object.assign(fishLog.caught, s.fishLog.caught);
    Object.assign(fishLog.told, s.fishLog.told);
  }
  Object.assign(archery, s.archery);
  fishLogBtn.hidden = !has('fishLog');
  applySail();
  renderPurse();
  updateArcherLines();
}

function restoreFlock(f) {
  flockAsked = f.asked;
  flockDone = f.done;
  if (!flockDone) return;
  for (const o of hittables) {
    if (!o.pen || !o.broken) continue;
    Object.assign(o, { key: o.base, broken: false, mendNow: false, regrowT: 0 });
    placeCollider(o);
    o.col.off = false;
  }
  sheep.forEach((s, i) =>
    Object.assign(s, {
      x: PEN.x0 + 24 + (i % 3) * 36,
      y: PEN.y0 + 22 + Math.floor(i / 3) * 26,
      state: 'idle',
      timer: 1,
    }),
  );
  looseCount = 0;
  shepherd.line = null;
}

function restoreDog(d) {
  dog.asked = d.asked;
  if (d.state === 'carried') dog.state = 'carried';
  if (d.state !== 'home') return;
  Object.assign(dog, standSpotNear(dog, dogOwner.x - 14, dogOwner.y + 3), { state: 'home' });
  dogOwner.lines = [...DOG_THANKS, ...dogOwner.lines];
  dogOwner.nightLines = [...DOG_THANKS, ...dogOwner.nightLines];
}

function restorePlayer(s) {
  // a ship saved at its old mooring, too far off the jetty to step aboard, comes alongside it
  const oldMooring = s.ship.x === Math.round((85.6 + OX) * TILE) && s.ship.y === Math.round((102.5 + OY) * TILE);
  if (!oldMooring) Object.assign(shipObj, s.ship);
  const p = s.player;
  indoors = p.room ? ROOMS[p.room] || null : null;
  Object.assign(player, { x: p.x, y: p.y, dir: p.dir, fedT: p.fedT, swimming: false, flying: false });
  // a spot saved in an older layout of the cave may now be solid rock
  if (indoors?.cave && !indoors.sea && !canStand(player, p.x, p.y))
    Object.assign(player, { x: (indoors.door + 0.5) * TILE, y: indoors.doorY * TILE - 2, dir: 'up' });
  // and one out on the mountain may now be inside a rock face
  else if (!indoors && tierAt(tileX(p.x), tileY(p.y)) && !canStand(player, p.x, p.y))
    Object.assign(player, standSpotNear(player, p.x, p.y));
  if (!p.sail) return;
  const deck = deckPos();
  sail = { vx: 0, vy: 0, wakeT: 0, shoreT: 0, shore: null };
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
    if (d.state === 'carried') carried = e;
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
      roost: roost.built && !s.follower && s.roost < ROOST_SLOTS.length ? (s.roost ?? null) : null,
      nursery: nursery.built && !s.follower && !!s.nursery && s.stage < GROWN,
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
      objects.push(o);
      colliders.push(o.col);
      Object.assign(d, { obj: o, x: spot.x, y: spot.y, perched: true, flap: 0, spot: null, settleOnLand: false });
    } else {
      const near =
        s.follower && !sail
          ? standSpotNear(d, player.x + 14, player.y - 2)
          : canStand(d, s.x, s.y)
            ? { x: s.x, y: s.y }
            : standSpotNear(d, villageFire.x, villageFire.y + 34);
      Object.assign(d, near, { home: { ...near }, target: { ...near } });
      if (s.follower && sail) Object.assign(d, { flying: true, alt: 30 });
    }
    if (s.follower) follower = d;
  }
}

// ---------- start screen and autosave ----------

const continueBtn = document.getElementById('continue');
const savedGame = readSave();
if (savedGame) {
  continueBtn.hidden = false;
  continueBtn.textContent = `CONTINUE: ${savedGame.hero.name.toUpperCase()}, DAY ${savedGame.dayCount}`;
  startForm.querySelector('button[type="submit"]').textContent = 'NEW GAME';
  continueBtn.focus();
}

continueBtn.addEventListener('click', () => {
  try {
    restore(savedGame);
  } catch (e) {
    console.error('Could not load the saved game', e);
  }
  beginGame();
  window.trackEvent?.('game_start', { mode: 'continue', hero: player.look.id });
  setTimeout(() => toast('WELCOME BACK', `${player.name}, day ${dayCount}`), 600);
});

setInterval(() => {
  if (started && onFirmGround()) safeSpot = { x: player.x, y: player.y, room: roomId() };
}, 500);
setInterval(() => saveGame(), AUTOSAVE_MS);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveGame();
});
window.addEventListener('pagehide', () => saveGame());
