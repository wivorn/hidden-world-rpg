// Setting up the world, as the page loads: the sprites, the map and everything placed on it, the player and the
// villagers, and each system's starting state. Everything else lives in its own file (js/game.js lists them, in the
// order they run); js/boot.js starts the game once they all have.

import {
  HERO_PRESETS,
  LOOKS,
  NPCS,
  PLAYER_START,
  SPR,
  T,
  TILE,
  buildColliders,
  buildSprites,
  cam,
  generateMap,
  heroLook,
  initBuild,
  initCave,
  initCrafting,
  initDunes,
  initGround,
  initHens,
  initIce,
  initNursery,
  initPeak,
  initRoost,
  initRuin,
  initSea,
  initSkyIsle,
  initTinker,
  initTor,
  initTrade,
  initWildlife,
  mulberry32,
  objects,
  placeObjects,
  rand,
  state,
  tileAt,
  viewer,
} from './game.js';

export const bubbleLayer = document.getElementById('bubbles');
export const promptEl = document.getElementById('prompt');
export const chatForm = document.getElementById('chat');
export const chatInput = /** @type {HTMLInputElement} */ (document.getElementById('chat-input'));

state.time = 0;

buildSprites();
generateMap();
placeObjects();
buildColliders();
initGround();
export const shipObj = objects.find((o) => o.key === 'ship');
shipObj.facing = shipObj.dir;
// state: wild, carried, warming or hatched
export const eggs = objects
  .filter((o) => o.species)
  .map((o) => Object.assign(o, { state: 'wild', crack: 0, hatchT: 0 }));
export const villageFire = objects.find((o) => o.key === 'bonfire');
initSea();
initCrafting();

// 0..1 loudness for a sound at a world position, fading out past the edge of the view.
export function earshot(x, y) {
  const d = Math.hypot(x - (cam.x + viewer.w / 2), y - (cam.y + viewer.h / 2));
  return Math.max(0, Math.min(1, 1.3 - d / (viewer.w * 0.6)));
}

// a voice for the player by the sex they chose, and one for each villager
export const VOICES = {
  male: 330,
  female: 460,
  chief: 150,
  smith: 120,
  baker: 380,
  weaver: 420,
  seamstress: 500,
  tanner: 170,
  carpenter: 200,
  gardener: 440,
  kid: 620,
  girl: 520,
  archer: 300,
  guard: 140,
  villager: 260,
  fisher: 190,
  hermit: 110,
  mom: 400,
  merchant: 230,
};

export function surfaceUnder(x, y) {
  const t = tileAt(Math.floor(x / TILE), Math.floor((y - 1) / TILE));
  if (t === T.WOOD) return 'wood';
  if (t === T.PATH || t === T.STAIRS || t === T.ROCK || t === T.ICE) return 'stone';
  if (t === T.SAND || t === T.SNOW || t === T.ASH) return 'sand';
  return 'grass';
}

export const FLY_ALT = 46;
state.flight = null;
// the villager riding behind the player, while there's a flight to ride
state.passenger = null;
export const riding = (n) => !!n && n === state.passenger && !!state.flight;
state.sail = null;
state.hop = null;
// How far the dragon story has got, for NPC talk: ruin, carried, warming, hatched, grown. Never goes back.
state.eggStage = 'ruin';
state.carried = null;
// Every hatched dragon; at most one of them, the `follower`, goes along with the player.
export const dragons = [];
state.follower = null;
export const JUMP_TIME = 0.42;
export const JUMP_HEIGHT = 12;

function makeEntity(look, x, y) {
  return { isEntity: true, look, x, y, dir: 'down', frame: 0, anim: 0, flying: false, jumpT: -1, jumpDelay: 0 };
}

export const player = makeEntity(heroLook(HERO_PRESETS.male), PLAYER_START.x * TILE, PLAYER_START.y * TILE);
player.name = 'Eli';
player.dir = 'up';
player.stroke = 0;
player.sprinting = false;
player.running = false;
player.stamina = 1;
player.winded = false;

export const npcs = NPCS.map((d) =>
  Object.assign(makeEntity(LOOKS[d.look], d.x * TILE, d.y * TILE), {
    home: { x: d.x * TILE, y: d.y * TILE },
    origin: { x: d.x * TILE, y: d.y * TILE },
    roam: (d.roam || 0) * TILE,
    fixed: d.fixed,
    stays: d.stays,
    job: d.job && {
      station: { x: d.job.station[0] * TILE, y: d.job.station[1] * TILE },
      face: d.job.face,
      prop: objects.find((o) => o.key === d.job.prop),
      working: false,
      effectT: 0,
    },
    lines: d.lines,
    nightLines: d.nightLines || d.lines,
    line: null,
    lineI: 0,
    dir: d.fixed || 'down',
    state: 'idle',
    timer: 1 + rand() * 3,
    target: null,
    stuck: 0,
    talkT: 0,
    bubble: null,
  }),
);

export const entities = [player, ...npcs];

initHens();
initTrade();
initCave();
initRuin();
initTor();
initDunes();
initTinker();
initBuild();
initIce();
initPeak();
initSkyIsle();
initRoost();
initNursery();
initWildlife();

const cloudRng = mulberry32(42);
export const clouds = Array.from({ length: 9 }, (_, i) => ({
  x: cloudRng() * 1600,
  y: cloudRng() * 900,
  v: 5 + cloudRng() * 6,
  img: SPR.clouds[i % SPR.clouds.length],
}));
