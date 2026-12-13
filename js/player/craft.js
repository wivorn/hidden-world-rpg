// Crafting: villagers make tools when asked, and tools let you gather materials.

import {
  ARROW_DAMAGE,
  COATS,
  DIR_VEC,
  DYES,
  EXPOSE,
  FISH_IDS,
  GLOW_TIME,
  ISLANDS,
  LURES,
  MAP_H,
  MAP_W,
  METAL_D,
  PAL,
  PROFILES,
  SEED_CROP,
  SPR,
  SPRITE_KINDS,
  STRINGS,
  Sfx,
  T,
  THING_KINDS,
  TILE,
  WILD,
  addAbs,
  aimedPirate,
  animalAt,
  applyEffects,
  archery,
  arrowAtPirates,
  arrowHit,
  arrowMiss,
  askDye,
  askToFetch,
  blocked,
  boxDist,
  bridgeExit,
  buildHint,
  burnGround,
  burst,
  canCross,
  carriedOut,
  carrying,
  catchFish,
  chipIce,
  colliders,
  ctx,
  currentAt,
  deckPos,
  deep,
  digEnter,
  dog,
  dragons,
  drawCellularFlame,
  drawDropFire,
  drawHotTint,
  drawPour,
  drawShadow,
  dust,
  dyeIn,
  earshot,
  elevationAt,
  ellipse,
  entities,
  exposedTo,
  faceToward,
  farmHint,
  feedFromLine,
  fireAt,
  fireNear,
  flame,
  footBox,
  footElevation,
  freedBy,
  giveFishLog,
  groundAt,
  grounded,
  haveOf,
  headPos,
  heightAt,
  holdTorchTo,
  hungryDragon,
  hurtAnimal,
  iceAhead,
  iconImg,
  inBounds,
  inCave,
  inNightHome,
  isFishable,
  isPushing,
  isSolidTile,
  isWet,
  keepHoleOpen,
  keys,
  kindle,
  layArmPath,
  leafColors,
  leaveSeeds,
  likeOf,
  line,
  lureOn,
  madeOf,
  makeCanvas,
  markEgg,
  moment,
  move,
  mulberry32,
  muse,
  nearPrey,
  npcSay,
  npcs,
  nursery,
  objects,
  obstacleHint,
  onFire,
  particles,
  pickFish,
  placeCollider,
  placeLabel,
  placeThing,
  plantHint,
  plantSeed,
  plantSpot,
  player,
  pourCan,
  primary,
  px,
  rand,
  rect,
  renderInventory,
  restStamina,
  riding,
  roost,
  sameSpace,
  seaLife,
  seaSplash,
  seasonalImg,
  sendHome,
  shade,
  sheep,
  sheepLoose,
  shipBoxes,
  shipObj,
  shotDir,
  slotKey,
  solidAt,
  spend,
  spinIn,
  started,
  state,
  stitch,
  stoke,
  storageGet,
  stowPack,
  strikePrey,
  throwGrapple,
  thrustTorch,
  tileAt,
  tileX,
  tileY,
  tillSoil,
  toast,
  toggleNote,
  toggleTorch,
  torchGround,
  torchHours,
  torchLit,
  torchOut,
  torchTarget,
  tossLog,
  upgrades,
  useLure,
  useShovel,
  viewer,
  waterfallLanding,
} from '../game.js';

// `worn` things are carried about the person and take no backpack slot. `tool`s are the ones F swings, shoots, casts
// or lights; they live on the hotbar and take no backpack slot either.
// `slots` are the extra backpack room a worn upgrade adds. An `outfit` is worn instead of the tunic, one at a time;
// one that `keeps` out the cold or the heat lets the player stay on the frozen isle or the volcano.
// Besides its name, what it's made of (`material`, js/world/materials.js): what `sinks` in water is never thrown in,
// unless it `skips` first, like a stone; what `melts` melts. It burns up in `burnTime` seconds in a fire that reaches
// it lying on the ground. Food has a `taste`, for the animals that like it (js/creatures/appetite.js).
export const ITEMS = madeOf({
  furCoat: { name: 'Thick fur coat', worn: true, outfit: true, keeps: 'cold' },
  fireJacket: { name: 'Fireproof jacket', worn: true, outfit: true, keeps: 'heat' },
  woolCloak: { name: "Traveller's cloak", worn: true, outfit: true },
  veilCloak: { name: 'Invisible cloak', worn: true, outfit: true },
  backpack: { name: 'Backpack', worn: true },
  boots: { name: 'Pair of leather boots', worn: true, plural: 'pairs of leather boots' },
  toolBelt: { name: 'Tool belt', worn: true, slots: 4 },
  satchel: { name: 'Travel satchel', worn: true, slots: 2 },
  pouch: { name: "Hunter's pouch", worn: true, slots: 2, plural: "hunter's pouches" },
  haversack: { name: 'Woollen haversack', worn: true, slots: 2 },
  pocketVest: { name: 'Pocket vest', worn: true, slots: 2 },
  kitbag: { name: 'Kit bag', worn: true, slots: 2 },
  harvestBasket: { name: 'Harvest basket', worn: true, slots: 2 },
  framePack: { name: "Explorer's frame pack", worn: true, slots: 4 },
  map: { name: 'Map', worn: true },
  mapPiece: { name: 'Map piece', worn: true, stack: true, plural: 'map pieces' },
  runeNote: { name: "Sailor's note", worn: true },
  axe: {
    get name() {
      return toolName('axe');
    },
    tool: true,
  },
  wood: { name: 'Wood', stack: true, material: 'wood', burnTime: 14 },
  apple: { name: 'Apple', stack: true, plural: 'apples' },
  pear: { name: 'Pear', stack: true, plural: 'pears' },
  banana: { name: 'Banana', stack: true, plural: 'bananas' },
  pineapple: { name: 'Pineapple', stack: true, plural: 'pineapples' },
  cherries: { name: 'Cherries', stack: true, plural: 'cherries' },
  plum: { name: 'Plum', stack: true, plural: 'plums' },
  peach: { name: 'Peach', stack: true, plural: 'peaches' },
  orange: { name: 'Orange', stack: true, plural: 'oranges' },
  lemon: { name: 'Lemon', stack: true, plural: 'lemons' },
  berries: { name: 'Berries', stack: true },
  coconut: { name: 'Coconut', stack: true, plural: 'coconuts' },
  stone: { name: 'Stone', stack: true, plural: 'stones', material: 'stone', skips: true },
  iceCube: { name: 'Ice Cube', stack: true, plural: 'ice cubes', material: 'ice' },
  wool: { name: 'Wool', stack: true },
  bow: {
    get name() {
      return bowTier().name;
    },
    tool: true,
  },
  shield: { name: 'Shield', tool: true },
  rod: { name: 'Fishing rod', tool: true },
  fishLog: { name: 'Fish log', worn: true },
  fish: { name: 'Herring', stack: true },
  cod: { name: 'Cod', stack: true },
  trout: { name: 'Trout', stack: true },
  eel: { name: 'Fire eel', stack: true, plural: 'fire eels' },
  cavefish: { name: 'Cave fish', stack: true },
  goldenFish: { name: 'Golden fish', stack: true },
  mackerel: { name: 'Mackerel', stack: true },
  pufferfish: { name: 'Pufferfish', stack: true },
  salmon: { name: 'Salmon', stack: true },
  anglerfish: { name: 'Anglerfish', stack: true },
  emberKoi: { name: 'Ember koi', stack: true },
  crystalFish: { name: 'Crystal fish', stack: true },
  arcticChar: { name: 'Arctic char', stack: true },
  frostPike: { name: 'Frost pike', stack: true },
  glacierSturgeon: { name: 'Glacier sturgeon', stack: true },
  runeCarp: { name: 'Rune carp', stack: true },
  veilfish: { name: 'Veilfish', stack: true },
  featherLure: { name: 'Feather lure', stack: true, worn: true, plural: 'feather lures' },
  spinner: { name: 'Silver spinner', stack: true, worn: true, plural: 'silver spinners' },
  glowLure: { name: 'Glow lure', stack: true, worn: true, plural: 'glow lures' },
  goldenLure: { name: 'Golden lure', stack: true, worn: true, plural: 'golden lures' },
  pickaxe: {
    get name() {
      return toolName('pickaxe');
    },
    tool: true,
  },
  iron: { name: 'Iron', stack: true, material: 'metal' },
  lightningRod: { name: 'Lightning rod', stack: true, plural: 'lightning rods', material: 'metal' },
  gold: { name: 'Gold nugget', stack: true, plural: 'gold nuggets', material: 'metal' },
  ruby: { name: 'Ruby', stack: true, plural: 'rubies', material: 'stone' },
  emerald: { name: 'Emerald', stack: true, plural: 'emeralds', material: 'stone' },
  goblet: { name: 'Golden goblet', stack: true, plural: 'golden goblets', material: 'metal' },
  crown: { name: 'Golden crown', stack: true, plural: 'golden crowns', material: 'metal' },
  divingMask: { name: 'Diving mask', worn: true },
  swimFins: { name: 'Swim fins', worn: true },
  divingHelmet: { name: 'Diving helmet', worn: true },
  glowLantern: { name: 'Glow lantern', worn: true },
  pearl: { name: 'Pearl', stack: true, plural: 'pearls' },
  deepPearl: { name: 'Pearl of the Deep', stack: true, plural: 'pearls of the deep' },
  seashell: { name: 'Seashell', stack: true, plural: 'seashells' },
  string: { name: 'String', stack: true, plural: 'lengths of string' },
  feather: { name: 'Feather', stack: true, plural: 'feathers' },
  arrow: { name: 'Arrow', stack: true, plural: 'arrows', worn: true },
  torch: { name: 'Torch', stack: true, plural: 'torches', tool: true },
  saddle: { name: 'Saddle', stack: true, plural: 'saddles' },
  mushroom: { name: 'Glowcap', stack: true, plural: 'glowcaps' },
  grilledFish: { name: 'Grilled fish', stack: true },
  bakedApple: { name: 'Baked apple', stack: true, plural: 'baked apples' },
  bread: { name: 'Rye bread', stack: true, plural: 'loaves of rye bread' },
  honeyCake: { name: 'Honey cake', stack: true, plural: 'honey cakes' },
  applePie: { name: 'Apple pie', stack: true, plural: 'apple pies' },
  berryPie: { name: 'Berry pie', stack: true, plural: 'berry pies' },
  cherryTart: { name: 'Cherry tart', stack: true, plural: 'cherry tarts' },
  lemonTart: { name: 'Lemon tart', stack: true, plural: 'lemon tarts' },
  plumCake: { name: 'Plum cake', stack: true, plural: 'plum cakes' },
  cinnamonBun: { name: 'Cinnamon bun', stack: true, plural: 'cinnamon buns' },
  creamPuff: { name: 'Cream puff', stack: true, plural: 'cream puffs' },
  meat: { name: 'Raw meat', stack: true },
  roast: { name: 'Roast meat', stack: true },
  stew: { name: "Mom's stew", stack: true, plural: 'bowls of stew' },
  hide: { name: 'Hide', stack: true, plural: 'hides' },
  plank: { name: 'Plank', stack: true, plural: 'planks', material: 'wood', burnTime: 10 },
  rope: { name: 'Rope', stack: true, plural: 'ropes' },
  ladder: { name: 'Ladder', stack: true, plural: 'ladders' },
  bridge: { name: 'Bridge kit', stack: true, plural: 'bridge kits' },
  campfire: { name: 'Campfire kit', stack: true, plural: 'campfire kits' },
  tent: { name: 'Camping tent', tool: true },
  grapple: { name: 'Grappling hook', tool: true },
  shovel: { name: 'Shovel', tool: true },
  wateringCan: { name: 'Watering can', tool: true },
});
// Furred beasts leave a pelt besides their meat and hides, by their look, and the seamstress sews `n` of them into a
// cloak in the fur's colours: `body`, `dark` and the `trim` at collar, toggles and hem, with `mark` the pelt's own
// markings. A `warm` cloak keeps out the frozen isle's cold. `where` is her hint for finding the beast. White fox
// comes before red so that "white fox cloak" doesn't stop at the "fox".
export const FURS = {
  arcticFox: {
    pelt: 'arcticPelt',
    peltName: 'Arctic fox pelt',
    cloak: 'snowCloak',
    name: 'White fox cloak',
    words: 'white|arctic|snow\\w*',
    n: 2,
    price: 450,
    warm: true,
    body: '#eef0f6',
    dark: '#b4bccc',
    trim: '#ffffff',
    mark: '#c8d0dc',
    note: 'Arctic fox fur, white as snow. Warm enough for the frozen isle.',
    where: "Arctic foxes live on the frozen isle. You'll need to wrap up warm to hunt them!",
  },
  fox: {
    pelt: 'foxPelt',
    peltName: 'Fox pelt',
    cloak: 'foxCloak',
    name: 'Red fox cloak',
    words: 'red|fox(es)?',
    n: 2,
    price: 280,
    body: '#c8562a',
    dark: '#8a3418',
    trim: '#f4e6d0',
    mark: '#f4e6d0',
    note: 'Fox fur, red as autumn leaves. Grand to look at, though no match for the frozen isle.',
    where: 'Red foxes hunt mice in the snowy valley north of the village. Quick, mind. A bow helps.',
  },
  wolf: {
    pelt: 'wolfPelt',
    peltName: 'Wolf pelt',
    cloak: 'wolfCloak',
    name: 'Wolf fur cloak',
    words: 'gr[ae]y|wol(f|ves)',
    n: 2,
    price: 400,
    warm: true,
    body: '#7a8088',
    dark: '#4e545c',
    trim: '#d0d4da',
    mark: '#4e545c',
    note: 'Thick grey wolf fur. Warm enough for the frozen isle.',
    where:
      'Wolves come out at night, in the snowy valley and on the frozen isle. They run before you get close, so take a bow.',
  },
  badger: {
    pelt: 'badgerPelt',
    peltName: 'Badger pelt',
    cloak: 'badgerCloak',
    name: 'Badger cloak',
    words: 'black|badgers?',
    n: 2,
    price: 260,
    body: '#33302e',
    dark: '#1c1a19',
    trim: '#f0ece4',
    mark: '#f0ece4',
    note: 'Black badger fur with a white stripe. Very smart. Not warm enough for the frozen isle.',
    where: 'Badgers snuffle about the western woods at night.',
  },
  rabbit: {
    pelt: 'rabbitPelt',
    peltName: 'Rabbit pelt',
    cloak: 'rabbitCloak',
    name: 'Rabbit fur cloak',
    words: 'brown|tan|rabbits?|bunn(y|ies)',
    n: 3,
    price: 160,
    body: '#b89870',
    dark: '#8a6e4e',
    trim: '#f2e8d6',
    mark: '#8a6e4e',
    note: 'Soft light brown rabbit fur. Cosy, but no match for the frozen isle.',
    where: 'Rabbits hop about the meadows east of the village.',
  },
};
for (const f of Object.values(FURS)) {
  ITEMS[f.pelt] = { name: f.peltName, stack: true, plural: `${f.peltName.toLowerCase()}s` };
  ITEMS[f.cloak] = { name: f.name, worn: true, outfit: true, ...(f.warm && { keeps: 'cold' }) };
  COATS[f.cloak] = { id: f.cloak, body: f.body, dark: f.dark, trim: f.trim, fur: true };
}

// The hotbar's order. Arrows show as a count on the bow.
export const TOOLS = ['axe', 'pickaxe', 'shovel', 'bow', 'rod', 'wateringCan', 'grapple', 'tent', 'shield', 'torch'];
export const inPack = (id) => ITEMS[id] && !ITEMS[id].worn && !ITEMS[id].tool;
const FOODS = ['apple', 'pear', 'banana', 'pineapple'];
// Milestones the quest journal and the save keep track of; `rabbit`, `deer` and `boar` count the hunt.
export const stats = {
  cooked: 0,
  ate: 0,
  ore: 0,
  gold: 0,
  sold: 0,
  bought: 0,
  fletched: 0,
  caves: 0,
  shots: 0,
  hunted: 0,
  rabbit: 0,
  deer: 0,
  boar: 0,
  sealion: 0,
  escaped: 0,
  roasted: 0,
  gored: 0,
  sandCave: 0,
  treasure: 0,
  tinkered: 0,
  hooked: 0,
  swept: 0,
  hawkTop: 0,
  hawkAcross: 0,
  summits: 0,
  bitten: 0,
  snake: 0,
  lava: 0,
  saddled: 0,
  laid: 0,
  flown: 0,
  pitched: 0,
  torBuzz: 0,
  torTouch: 0,
  torRods: 0,
  iceHoles: 0,
  maelstrom: 0,
  jetRides: 0,
  skyRises: 0,
  skyIsle: 0,
  prisms: 0,
  rainbow: 0,
  tilled: 0,
  planted: 0,
  ripened: 0,
  harvested: 0,
  dives: 0,
  pearls: 0,
  shells: 0,
  sunkChests: 0,
  pirateSeen: 0,
  pirates: 0,
  sunkPirates: 0,
  pirateWrecks: 0,
  orcaFed: 0,
  orcaRides: 0,
  orcaSurfs: 0,
  bellDives: 0,
  trench: 0,
  stews: 0,
  chomped: 0,
};

// `words` is what the player has to mention in chat; the maker forges it at the anvil from `needs`.
export const RECIPES = [
  // the carpenter reworks the bow you have into the bow of `tier`
  {
    item: 'bow',
    tier: 1,
    maker: 'carpenter',
    words: /\b(long ?bows?|yew)\b/,
    time: 2.6,
    needs: { wood: 3, string: 1 },
    start: 'Three lengths of good wood and a fresh string. Hold still while I lengthen the limbs...',
    done: "A longbow! Draw it right back and it'll carry half as far again.",
  },
  {
    item: 'bow',
    tier: 2,
    maker: 'carpenter',
    words: /\b(horn ?bows?|recurve\w*|composite)\b/,
    time: 3,
    needs: { hide: 2, iron: 1, string: 1 },
    start: 'Hide for the glue, iron to cap the grip, and a new string. Now to curve the tips back...',
    done: 'A horn bow. Nothing on the island shoots farther.',
  },
  // what you could tinker yourself from planks and rope, he makes straight from the wood and string
  {
    item: 'plank',
    count: 2,
    maker: 'carpenter',
    words: /\bplanks?\b/,
    time: 1.8,
    needs: { wood: 1 },
    start: "One log? I'll saw it down the middle and plane both halves...",
    done: 'Two planks, smooth as glass. No splinters, I promise.',
  },
  {
    item: 'ladder',
    maker: 'carpenter',
    words: /\bladders?\b/,
    time: 2.4,
    needs: { wood: 1, string: 3 },
    start: 'Two rails from the log, and the string twisted into rope to lash the rungs...',
    done: 'A good stout ladder. Lean it on a low cliff and up you go, or lay it over a stream.',
  },
  {
    item: 'bridge',
    maker: 'carpenter',
    words: /\bbridges?\b/,
    time: 2.8,
    needs: { wood: 2, string: 3 },
    start: 'Boards for the walkway, rope to tie them together. Mind your toes...',
    done: "There's your bridge kit. Lay it over a stream or a narrow channel.",
  },
  {
    item: 'axe',
    maker: 'smith',
    words: /(?<!pick[ -]?)\b(axes?|hatchet)\b/,
    time: 1.8,
    start: 'An axe? Give me a moment...',
    done: 'There you go! Mind the edge, {lad}.',
  },
  {
    item: 'bow',
    maker: 'smith',
    words: /\bbows?\b/,
    time: 2,
    needs: { wood: 1, string: 1 },
    done: 'A fine bow! The archer will be jealous.',
  },
  {
    item: 'pickaxe',
    maker: 'smith',
    words: /\b(pick[ -]?axes?|mattocks?)\b/,
    time: 2.2,
    needs: { wood: 2, iron: 1 },
    done: "A good pickaxe. Ore and boulders won't stand a chance.",
  },
  {
    item: 'shield',
    maker: 'smith',
    words: /\bshields?\b/,
    time: 2.2,
    needs: { wood: 3, iron: 1 },
    done: 'A proper Viking shield, iron-rimmed. Red as a sunset.',
  },
  {
    item: 'shovel',
    maker: 'smith',
    words: /\b(shovels?|spades?|hoes?)\b/,
    time: 1.8,
    needs: { wood: 1, stone: 1 },
    start: 'A shovel? Going to grow your own, are we? A bit of wood and a flat stone...',
    done: 'There! Take it out to the fields by the scarecrows, east of the village, and press F to dig yourself a patch.',
  },
  {
    item: 'lightningRod',
    maker: 'smith',
    words: /\blightning ?(rods?|conductors?)\b/,
    time: 2.2,
    needs: { iron: 2 },
    batch: 6,
    start: 'Lightning rods? Planning to call down the sky, are we? Stand back from the anvil...',
    done: 'There. Point it skyward and stand well clear when the storm comes.',
    doneMany: (k) => `${k} of them, still warm. Point them skyward and stand well clear when the storm comes.`,
  },
  {
    item: 'torch',
    maker: 'smith',
    words: /\btorch(es)?\b/,
    time: 1.6,
    needs: { wood: 1, wool: 1 },
    done: "Wool soaked in pitch, wrapped round good wood. Press F to light it, and it'll burn six hours. Keep it out of the water!",
  },
  // the archer fletches at his post rather than at the anvil
  {
    item: 'arrow',
    count: 5,
    maker: 'archer',
    words: /\barrows?\b/,
    time: 2.2,
    needs: { wood: 1, stone: 1, feather: 1 },
    start: 'Wood for the shafts, stone for the heads, a feather to split for the fletching. Watch and learn...',
    done: "Five arrows, straight and true. Don't waste them on the sheep.",
  },
  {
    item: 'toolBelt',
    maker: 'tanner',
    words: /\b(tool ?)?belts?\b/,
    time: 2.4,
    needs: { hide: 2 },
    start: 'Two hides for a tool belt? Let me cut you a good long strap...',
    done: 'There! Four good pouches on it, so you can carry four more things.',
  },
  // ahead of the pouch, which answers to any old bag
  {
    item: 'kitbag',
    maker: 'tanner',
    words: /\bkit ?bags?\b/,
    time: 2.8,
    needs: { hide: 4, string: 2 },
    start: 'A kit bag? Four hides, stitched double with two strings. Big enough for half a boar...',
    done: "There! Sling it over your shoulder and you've room for two more things.",
  },
  {
    item: 'pouch',
    maker: 'tanner',
    words: /\b(pouch(es)?|bags?|satchels?)\b/,
    time: 2.4,
    needs: { hide: 2 },
    start: 'Two good hides! A bit of scraping, a bit of stitching...',
    done: "A hunter's pouch. Strap it to your pack and you've room for two more things.",
  },
  {
    item: 'haversack',
    maker: 'weaver',
    words: /\b(haversacks?|rucksacks?|knapsacks?)\b/,
    time: 2.6,
    needs: { wool: 4, string: 2 },
    start: 'A haversack? Four good tufts of wool and two lengths of string. Let me get the loom going...',
    done: "Woven tight, it'll never fray. Room for two more things, dear.",
  },
  {
    item: 'pocketVest',
    maker: 'seamstress',
    words: /\b(pocket ?vests?|vests?|waistcoats?|pockets?)\b/,
    time: 2.6,
    needs: { hide: 1, wool: 2, string: 1 },
    start: 'A vest full of pockets? A hide for the outside, wool for the lining. Arms up...',
    done: 'Pockets everywhere! Room for two more things, and the vest itself takes none.',
  },
  {
    item: 'bread',
    maker: 'baker',
    words: /\b(bread|loa(f|ves)|rye)\b/,
    time: 2.4,
    needs: { wheat: 2 },
    start: "Wheat from your own field? I'll grind it down, a handful of rye, knead it well...",
    done: 'A fresh loaf! Crust like a shield and soft as a cloud inside.',
  },
  {
    item: 'cinnamonBun',
    maker: 'baker',
    words: /\b(cinnamon ?)?buns?\b/,
    time: 2.4,
    needs: { wheat: 2 },
    start: 'Flour, butter, and a good thick line of cinnamon. Roll it up tight...',
    done: 'A cinnamon bun, glaze still dripping. Lick your fingers after, dear.',
  },
  {
    item: 'creamPuff',
    maker: 'baker',
    words: /\b(cream ?)?puffs?\b/,
    time: 2.2,
    needs: { wheat: 1 },
    start: 'One sheaf will do for a puff. A hot oven so it rises, then all the cream I can fit...',
    done: "One cream puff, light as a feather! Don't squeeze it.",
  },
  {
    item: 'honeyCake',
    maker: 'baker',
    words: /\bhoney ?cakes?\b/,
    time: 2.8,
    needs: { wheat: 3 },
    start: 'Three sheaves, ground fine, and the last of the honey from the hives. A slow oven...',
    done: 'Honey cake! Sticky enough to glue a longship together.',
  },
  // the apple and lemon ahead of the berry pie and cherry tart, which answer to any old pie or tart
  {
    item: 'applePie',
    maker: 'baker',
    words: /\bapple ?pies?\b/,
    time: 3,
    needs: { apple: 3, wheat: 1 },
    start: 'Three good apples and a sheaf for the pastry! Peel, slice, a pinch of cinnamon, and a lid on top...',
    done: 'Apple pie, hot from the oven! Mind your tongue, dear.',
  },
  {
    item: 'berryPie',
    maker: 'baker',
    words: /\b(berry |berries |bramble )?pies?\b/,
    time: 3,
    needs: { berries: 3, wheat: 1 },
    start: 'Berries! My favourite. Your wheat rolled out into a lattice on top, so they can breathe...',
    done: "One berry pie! It'll stain your chin purple, mind.",
  },
  {
    item: 'lemonTart',
    maker: 'baker',
    words: /\blemon ?tarts?\b/,
    time: 2.6,
    needs: { lemon: 2, wheat: 1 },
    start:
      'Lemons? Sour as the smith first thing in the morning. A crisp wheat case, and plenty of honey to sweeten them...',
    done: "Lemon tart! Sharp and sweet at once. It'll wake you right up.",
  },
  {
    item: 'cherryTart',
    maker: 'baker',
    words: /\b(cherry |cherries )?tarts?\b/,
    time: 2.6,
    needs: { cherries: 2, wheat: 1 },
    start: 'Cherries! Stones out, the wheat pressed into a case, and in they go...',
    done: 'A cherry tart, shiny as a ruby!',
  },
  {
    item: 'plumCake',
    maker: 'baker',
    words: /\bplum ?cakes?\b/,
    time: 3,
    needs: { plum: 3, wheat: 1 },
    start: 'Plums! Your wheat ground into a honey sponge, and the plums pressed in, cut side up...',
    done: 'Plum cake! It keeps for days. Not that it ever lasts that long.',
  },
  // ahead of the traveller's cloak, which answers to any old cloak
  {
    item: 'veilCloak',
    maker: 'seamstress',
    words: /\b(invisib\w*|veil\w*|unseen|vanish\w*|sneak\w*|stealth\w*|see[ -]?through)\b/,
    time: 3.4,
    needs: { veilfish: 1, wool: 2, string: 1 },
    start:
      'A veilfish! Look, my fingers go see-through just holding it. Its skin outside, wool inside, and every stitch by feel...',
    done: "There. Where did it... ah, there it is. Put it on and the beasts of the wild won't see you coming, dear.",
  },
  {
    item: 'woolCloak',
    maker: 'seamstress',
    words: /\b(cloaks?|capes?|mantles?)\b/,
    time: 2.4,
    needs: { wool: 3, string: 1 },
    start: 'A good wool cloak for the road. Three tufts, a string for the clasp...',
    done: "Warm as toast on a chilly night. Mind, it's no fur coat. It won't keep out the frozen isle.",
  },
  {
    item: 'furCoat',
    maker: 'seamstress',
    words: /\b(fur ?coats?|coats?|furs?|parkas?)\b/,
    time: 3,
    needs: { hide: 4, wool: 2 },
    start: 'A fur coat for the frozen isle? Four hides and a wool lining. Hold still while I measure you...',
    done: 'Warm as a bear! Put it on before you land on the ice. Open your equipments (E) and wear it.',
  },
  {
    item: 'fireJacket',
    maker: 'seamstress',
    words: /\b(fire[ -]?proof|jackets?)\b/,
    time: 3,
    needs: { eel: 2, wool: 2 },
    start: "Fire eel skin! Nothing burns it. Wool underneath so it doesn't scald you. Let me stitch...",
    done: "There, fireproof from collar to hem. Wear it on the volcano and the heat won't touch you.",
  },
  {
    item: 'boots',
    maker: 'tanner',
    words: /\b(boots?|shoes?)\b/,
    time: 2.4,
    needs: { hide: 2, string: 1 },
    start: 'Boots? Two hides, soled double, laced with string. Let me see your feet...',
    done: "Soft as a cat's paw and twice as quick. You'll get about a good deal faster on land.",
  },
  {
    item: 'saddle',
    maker: 'tanner',
    words: /\bsaddles?\b/,
    time: 2.8,
    needs: { hide: 3 },
    start: 'A dragon saddle? Three hides, double stitched. Nobody falls off one of mine...',
    done: 'There! Stand by your dragon and press SPACE to strap it on. Then up you get.',
  },
  {
    item: 'tent',
    maker: 'tanner',
    words: /\b(camping )?tents?\b/,
    time: 3,
    needs: { hide: 6, string: 4, wood: 2 },
    start: 'A camping tent? Six hides stitched with four strings, over two poles. This takes some sewing...',
    done: 'Your own tent! Choose it on the hotbar and press F to pitch it, and F again by it to pack it up. Nap in it by day and you wake at nightfall, by night and you wake at dawn.',
  },
];

RECIPES.splice(
  RECIPES.findIndex((r) => r.item === 'woolCloak'),
  0,
  ...Object.values(FURS).map((f) => ({
    item: f.cloak,
    maker: 'seamstress',
    words: new RegExp(`\\b(${f.words})\\b[\\w' ]*\\b(cloaks?|capes?)\\b`),
    time: 3,
    needs: { [f.pelt]: f.n, string: 1 },
    start: `${f.n === 2 ? 'Two' : 'Three'} lovely pelts! Fur outside, a string for the clasp. Turn round, dear, let me pin the shoulders...`,
    done: `There! A ${f.name.toLowerCase()}. ${f.warm ? 'Thick enough for the frozen isle, that.' : "Mind, it's for looking fine, not for the frozen isle."} Open your equipments (E) and wear it.`,
  })),
);

// What the smith can make of a tool you have. Each tier adds a blow's worth to every swing and swings faster:
// fewer chops to fell a tree, fewer strikes to crack ore or bring down game.
export const TOOL_TIERS = {
  axe: ['Axe', 'Steel axe', 'Runed axe'],
  pickaxe: ['Pickaxe', 'Steel pickaxe', 'Runed pickaxe'],
};
const TIER_NEEDS = [null, { iron: 2, wood: 1 }, { iron: 2, gold: 2 }];
const TIER_WORDS = { axe: '(?<!pick[ -]?)axes?', pickaxe: 'pick[ -]?axes?' };
export const TIER_NOTE = { axe: 'Fells trees and game in fewer blows', pickaxe: 'Cracks ore and rock in fewer blows' };
const UPGRADE_ASK = /\b(upgrade\w*|improve\w*|better|stronger|sharper|steel|run(ed|ic))\b/;
export const tierOf = (id) => (id === 'bow' ? upgrades.bow : upgrades.tools[id] || 0);
export const maxTier = (id) => (id === 'bow' ? BOWS : TOOL_TIERS[id]).length - 1;
export const tierName = (id, t) => (id === 'bow' ? BOWS[t] : { name: TOOL_TIERS[id][t] }).name;
const toolName = (id) => tierName(id, tierOf(id));
const nextTier = (id) => RECIPES.find((r) => r.item === id && r.tier === Math.min(maxTier(id), tierOf(id) + 1));
// How many blows' worth one swing does (the pickaxe hits rock twice as hard as the axe), and how long it takes.
export const toolPower = (id) => (id === 'pickaxe' ? 2 : 1) + tierOf(id);
const swingTime = (id) => (id === 'shovel' ? DIG_TIME : CHOP_TIME) / (1 + 0.25 * tierOf(id));
RECIPES.unshift(
  ...Object.entries(TOOL_TIERS).flatMap(([id, names]) =>
    [1, 2].map((tier) => ({
      item: id,
      tier,
      maker: 'smith',
      words: new RegExp(`\\b${tier === 1 ? 'steel' : 'run(ed|ic)'} ${TIER_WORDS[id]}\\b`),
      time: 2.6,
      needs: TIER_NEEDS[tier],
      start:
        tier === 1
          ? "Heat it, fold it, hammer it, fold it again... that's how iron turns to steel."
          : 'Gold for the runes, iron for the edge. The old smiths knew this trick...',
      done:
        tier === 1
          ? `A ${names[1].toLowerCase()}! Twice the bite of the old one.`
          : `A ${names[2].toLowerCase()}. The runes keep that edge keen forever.`,
    })),
  ),
);

// Where the smith sends you for iron. A pickaxe needs iron to make, so the first lump comes from the dog's owner;
// if that's been spent on something else, the smith spares one scrap so the player can't get stuck.
function ironHint(n) {
  if (has('pickaxe')) return 'Iron ore lies on the volcano isle, north of here. Your pickaxe will crack it.';
  if (dog.state !== 'home')
    return 'Ore needs a pickaxe, and a pickaxe needs iron. That girl by the square lost her dog, and her papa mines iron. Help her out.';
  if (n.scrapGiven) return 'Iron ore lies on the volcano isle, north of here. Make yourself a pickaxe first, mind.';
  n.scrapGiven = true;
  give('iron');
  popIcon('iron', player.x, player.y - 30);
  Sfx.reward();
  return 'No pickaxe and no iron? Here, a scrap from my own pile. Make a pickaxe with it this time!';
}

export const bag = {};
export const has = (item) => (bag[item] || 0) > 0;
export const recipeFor = (text) => RECIPES.find((r) => r.words.test(text.toLowerCase()));
// Asked about a bow, the carpenter offers the next one up from the bow you carry.
const BOW_ASK = /\b(bows?|upgrade\w*|improve\w*|better|farther|further)\b/;
const nextBow = () => nextTier('bow');
// What's in the backpack itself: one slot for each kind of thing, however many of it.
export const held = () => Object.keys(ITEMS).filter((id) => has(id) && inPack(id));
export const packSize = () => 8 + Object.keys(ITEMS).reduce((n, id) => n + ((has(id) && ITEMS[id].slots) || 0), 0);
export const bagFull = (item) => inPack(item) && !has(item) && held().length >= packSize();

// With no room in the pack the item lands at the player's feet instead.
export function give(item, n = 1) {
  if (bagFull(item)) {
    for (let i = 0; i < n; i++) {
      spawnDrop(item, player.x + (i - (n - 1) / 2) * 7, player.y + 3, 0, 8, 40);
      drops[drops.length - 1].left = true;
    }
    return;
  }
  bag[item] = (bag[item] || 0) + n;
  renderInventory(item);
}

export const listNeeds = (needs) =>
  Object.entries(needs)
    .map(([id, n]) => `${n} ${(n > 1 && ITEMS[id].plural) || ITEMS[id].name.toLowerCase()}`)
    .join(' and ');

// ---------- items on the ground ----------

export const drops = [];
const REACH = 48;
const DROP_GRAVITY = 320;

// Starts `z` above the ground and tossed up at `vz`; lands at `y`.
export function spawnDrop(item, x, y, vx = 0, z = 0, vz = 70, vy = 0) {
  drops.push({ item, x, y, z, vz, vx, vy, phase: rand() * 6 });
}

// The `i`th of several dropped at once lands a little to the side of the last, in a heap of three across.
export function dropItem(id, i = 0) {
  if (!has(id) || !started || viewer.naming || state.flight || state.sail || state.hop || player.swimming) return;
  if (!i && SEED_CROP[id] && plantSpot()) return plantSeed(id, plantSpot());
  bag[id]--;
  renderInventory();
  const fire = id === 'wood' && fireNear(player.x, player.y);
  if (fire) return tossLog(fire);
  const [vx, vy] = DIR_VEC[player.dir];
  const jx = ((i % 3) - 1) * 4 * Math.sign(i);
  const jy = ((Math.floor(i / 3) % 3) - 1) * 3 * Math.sign(i);
  const x = player.x + vx * 12 + jx;
  const y = player.y + vy * 10 + 2 + jy;
  const ok =
    !blocked(x - 3, y - 3, x + 3, y, player) &&
    (state.indoors || elevationAt(x, y - 1) <= footElevation(footBox(player)));
  spawnDrop(id, ok ? x : player.x + jx, ok ? y : player.y + 3 + jy);
  drops[drops.length - 1].left = true;
  if (!i) Sfx.drop();
}

export function dropAll(id) {
  const n = bag[id] || 0;
  for (let i = 0; i < n; i++) dropItem(id, i);
}

const canReach = (d) =>
  !state.flight &&
  !state.sail &&
  !state.hop &&
  Math.hypot(d.x - player.x, d.y - player.y) < REACH &&
  sameSpace(d) &&
  (state.indoors || canCross(footBox(player), [d.x - 3, d.y - 3, d.x + 3, d.y], PROFILES.walk));

export function nearDrop() {
  if (state.flight || state.sail || state.hop || player.swimming) return null;
  let best = null;
  let bd = 18;
  for (const d of drops) {
    const dist = Math.hypot(d.x - player.x, d.y - 2 - player.y);
    if (d.z <= 0 && dist < bd && !onFire(d)) {
      bd = dist;
      best = d;
    }
  }
  return best;
}

// The item whose sprite is under a world point, if the player can reach it.
export function dropAt(wx, wy) {
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    const img = SPR.icon[d.item];
    const top = d.y - 2 - img.height - 3;
    if (Math.abs(wx - d.x) <= img.width / 2 + 3 && wy >= top && wy <= d.y + 3 && canReach(d) && !onFire(d)) return d;
  }
  return null;
}

// ---------- picking from a pile ----------

// What's on the ground within reach of Space, a kind at a time: [{ item, drops }].
const PILE_REACH = 26;
export function pileNear() {
  if (state.flight || state.sail || state.hop || player.swimming) return [];
  const kinds = new Map();
  for (const d of drops) {
    if (d.z > 0 || !sameSpace(d) || Math.hypot(d.x - player.x, d.y - 2 - player.y) >= PILE_REACH) continue;
    if (!kinds.has(d.item)) kinds.set(d.item, []);
    kinds.get(d.item).push(d);
  }
  return [...kinds].map(([item, ds]) => ({ item, drops: ds }));
}

// Space by one kind of thing picks it all up; by a mix, a little menu asks which.
export function takeFromPile() {
  const pile = pileNear();
  if (pile.length > 1) return openPile();
  if (pile.length) pickAll(pile[0]);
}

function pickAll({ item, drops: ds }) {
  ds.forEach((d, i) => {
    if (!bagFull(item)) pickUp(d, false, i > 0);
  });
}

const pileEl = document.getElementById('pile');
const pileList = document.getElementById('pile-list');
export let pileOpen = false;

function openPile() {
  pileOpen = true;
  keys.clear();
  pileEl.hidden = false;
  renderPile();
  Sfx.drop();
}

export function closePile() {
  pileOpen = false;
  pileEl.hidden = true;
  keys.clear();
}

function renderPile() {
  const pile = pileNear();
  if (!pile.length) return closePile();
  const was = document.activeElement?.dataset?.item;
  pileList.replaceChildren(
    ...pile.map((p, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.item = p.item;
      const n = p.drops.length;
      const name = n > 1 ? `${n} ${ITEMS[p.item].plural || ITEMS[p.item].name.toLowerCase()}` : ITEMS[p.item].name;
      const full = bagFull(p.item);
      b.disabled = full;
      const key = Object.assign(document.createElement('b'), { textContent: i + 1 });
      key.setAttribute('aria-hidden', 'true');
      b.append(
        key,
        iconImg(p.item, 2),
        Object.assign(document.createElement('span'), { textContent: full ? `${name} (bag full)` : name }),
      );
      b.setAttribute('aria-label', `Pick up ${name}${full ? ', backpack full' : ''}`);
      li.append(b);
      return li;
    }),
  );
  const btns = [...pileList.querySelectorAll('button:not(:disabled)')];
  (btns.find((b) => b.dataset.item === was) || btns[0] || pileList.querySelector('button')).focus();
}

function takePileItem(item) {
  const p = pileNear().find((q) => q.item === item);
  if (p) pickAll(p);
  renderPile();
}

pileList.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) takePileItem(b.dataset.item);
});
// Registered before the game's own keys, so while the menu is open they never reach it.
window.addEventListener('keydown', (e) => {
  if (!pileOpen) return;
  e.stopImmediatePropagation();
  const btns = [...pileList.querySelectorAll('button')];
  const i = btns.indexOf(document.activeElement);
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Tab: e.shiftKey ? -1 : 1 }[e.code];
  if (e.code === 'Escape') {
    e.preventDefault();
    closePile();
  } else if (/^Digit[1-9]$/.test(e.code) && btns[+e.code[5] - 1]) {
    e.preventDefault();
    btns[+e.code[5] - 1].click();
  } else if (step) {
    e.preventDefault();
    btns[(i + step + btns.length) % btns.length]?.focus();
  }
});

export function pickUp(d, auto = false, quiet = false) {
  if (bagFull(d.item)) return;
  const idx = drops.indexOf(d);
  if (idx < 0) return;
  drops.splice(idx, 1);
  give(d.item);
  if (!auto) faceToward(player, d.x - player.x, d.y - player.y);
  if (!quiet) Sfx.pickup();
  if (d.item === 'mapPiece') markEgg(d.mark);
  if (d.item === 'runeNote') {
    toast("SAILOR'S NOTE", 'Read it again any time from your equipments (E)');
    toggleNote(true);
  }
}

// With auto pick up on, anything the player walks over goes in the bag if there's room, and aboard the longship
// anything floating alongside the hull is scooped out over the side. Things they put down themselves (`left`) stay
// put until they've moved away from them, and so does a fish a dragon is making for.
const AUTO_REACH = 16;
const HULL_REACH = 8;
state.autoPick = storageGet('hw-autopick') === '1';

const byHull = (d, pad) =>
  shipBoxes(shipObj.facing, shipObj.x, shipObj.y).some(
    ([x0, y0, x1, y1]) => d.x > x0 - pad && d.x < x1 + pad && d.y > y0 - pad && d.y < y1 + pad,
  );

function autoPickUp() {
  if (!state.autoPick || !started || state.fade || state.flight || state.hop || deep.on) return;
  for (const d of [...drops]) {
    const dist = Math.hypot(d.x - player.x, d.y - 2 - player.y);
    if (d.left) {
      if (state.sail ? !byHull(d, HULL_REACH + AUTO_REACH) : dist > AUTO_REACH * 2 || !sameSpace(d)) d.left = false;
      continue;
    }
    if (
      d.z > 0 ||
      onFire(d) ||
      !(state.sail ? byHull(d, HULL_REACH) : dist < AUTO_REACH) ||
      !sameSpace(d) ||
      bagFull(d.item) ||
      dragons.some((b) => b.meal === d || b.fetch?.drop === d)
    )
      continue;
    pickUp(d, true);
    if (!state.sail) continue;
    popIcon(d.item, d.x, d.y - 10);
    if (d.floating) skipRipple(d.x, d.y);
  }
}

export function updateDrops(dt) {
  autoPickUp();
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    if (d.hotT > 0) d.hotT = Math.max(0, d.hotT - dt);
    if (d.roastT > 0) d.roastT = Math.max(0, d.roastT - dt);
    if (d.floating) {
      driftLog(d, dt);
      continue;
    }
    if (d.z <= 0 && d.vz <= 0) continue;
    // a feather drifts down, rocking side to side
    if (d.float) d.vz = Math.max(d.vz - 120 * dt, -14);
    else d.vz -= DROP_GRAVITY * dt;
    d.z += d.vz * dt;
    moveDrop(d, (d.vx + (d.float ? Math.sin(state.time * 4 + d.phase) * 16 : 0)) * dt, (d.vy || 0) * dt);
    if (d.thrown && d.item === 'iceCube' && d.z < ICE_CUBE_HIGH && iceCubeHits(d)) {
      drops.splice(i, 1);
      continue;
    }
    if (d.z > 0) continue;
    d.z = 0;
    d.vz = 0;
    if (d.fuel) {
      drops.splice(i, 1);
      stoke(d.fuel);
    } else if (d.thrown && FISH_IDS.includes(d.item) && wetAt(d.x, d.y)) {
      // a fish thrown back swims off
      drops.splice(i, 1);
      skipRipple(d.x, d.y);
      Sfx.plip(earshot(d.x, d.y), 1);
    } else if (!ITEMS[d.item].sinks && wetAt(d.x, d.y)) {
      // wood, fruit, meat and the rest are lighter than water, so they float where they land, thrown or dropped
      Object.assign(d, { thrown: false, floating: true, vx: d.vx * 0.2, vy: (d.vy || 0) * 0.2 });
      skipRipple(d.x, d.y);
      Sfx.plip(earshot(d.x, d.y), 1);
    } else if (d.thrown && !wetAt(d.x, d.y)) {
      d.thrown = false;
      if (d.item === 'iceCube' && chill(d.x, d.y)) drops.splice(i, 1);
    } else if (d.thrown) {
      // a fast stone skips off the surface a few times, each hop lower and shorter, then sinks
      const sp = Math.hypot(d.vx, d.vy || 0);
      if (ITEMS[d.item].skips && sp > 40 && (d.skips = (d.skips || 0) + 1) <= 4) {
        const k = 0.72 ** d.skips;
        Object.assign(d, { vz: 75 * k, vx: d.vx * 0.75, vy: (d.vy || 0) * 0.75 });
        skipRipple(d.x, d.y);
        Sfx.plip(earshot(d.x, d.y), d.skips);
      } else {
        drops.splice(i, 1);
        seaSplash(d.x, d.y, 0.4);
        Sfx.splash(0.3 * earshot(d.x, d.y));
      }
    }
  }
}

// A thrown ice cube cools the first thing it hits that cold would change, or else where it lands
// (js/world/reactions.js): it puts out a fire, frosts a tree and freezes an animal stock-still, and melts away doing
// it. One that does nothing lies where it falls. It hits things up to ICE_CUBE_HIGH px off the ground, and cools
// ICE_CHILL px round where it hits.
const ICE_CUBE = ['cold'];
const ICE_CUBE_HIGH = 20;
const ICE_CHILL = 12;

function chill(x, y) {
  if (!applyEffects(ICE_CUBE, x, y, ICE_CHILL, { scare: null })) return false;
  for (let i = 0; i < 8; i++)
    particles.push({
      type: 'chip',
      x,
      y: y - 4,
      vx: (rand() - 0.5) * 50,
      vy: -30 - rand() * 30,
      c: [PAL.ice, PAL.iceLight, '#ffffff'][i % 3],
      life: 0,
      max: 0.4,
    });
  return true;
}

const inBox = (c, x, y) => !c.off && x > c.x0 - 2 && x < c.x1 + 2 && y > c.y0 - 2 && y < c.y1 + 2;

function iceCubeHits(d) {
  const a = animalAt(d.x, d.y);
  if (a) return chill(a.x, a.y);
  const o = state.hittables.find((h) => kindOf(h) && h.col && inBox(h.col, d.x, d.y));
  return !!o && chill(o.x, o.y - 4);
}

// The walls of a house or a cave, and its doorway: things in the air bounce off them rather than flying through.
const DROP_BOUNCE = 0.45;
const dropWall = (x, y) => {
  const t = tileAt(Math.floor(x / TILE), Math.floor(y / TILE));
  return t === T.WALL || t === T.DOOR || t === T.VOID;
};

// Moves a drop in the air by (dx, dy), one axis at a time, so a wall it hits sends it back the way it came along that
// axis only: a sideways throw at the back wall still carries on sideways. One that starts inside a wall (thrown from
// right up against it) isn't held there, so it can come out.
function moveDrop(d, dx, dy) {
  if (dropWall(d.x, d.y)) {
    d.x += dx;
    d.y += dy;
    return;
  }
  let hit = false;
  if (dropWall(d.x + dx, d.y)) {
    d.vx = -d.vx * DROP_BOUNCE;
    hit = true;
  } else {
    d.x += dx;
  }
  if (dropWall(d.x, d.y + dy)) {
    d.vy = -(d.vy || 0) * DROP_BOUNCE;
    hit = true;
  } else {
    d.y += dy;
  }
  if (hit) Sfx.thunk(0.25 * earshot(d.x, d.y));
}

// Lying on the water, floating or not (one saved out at sea comes back just lying there).
export const onSea = (d) => d.z <= 0 && (d.floating || wetAt(d.x, d.y));

// Water that things float on: the sea, a lake or a river, or a hot spring.
export const wetAt = (x, y) => y >= 0 && y < MAP_H * TILE && isWet(tileAt(Math.floor(x / TILE), Math.floor(y / TILE)));

// A floating log bobs about and drifts slowly, until it washes up on a shore.
function driftLog(d, dt) {
  const k = Math.exp(-dt * 1.2);
  const [cx, cy] = currentAt(d.x, d.y - 1);
  d.vx = d.vx * k + (cx + Math.sin(state.time * 0.4 + d.phase) * 6) * (1 - k);
  d.vy = (d.vy || 0) * k + (cy + Math.cos(state.time * 0.3 + d.phase) * 3) * (1 - k);
  const [x, y] = [d.x + d.vx * dt, d.y + d.vy * dt];
  if (wetAt(x, y)) Object.assign(d, { x, y });
  else {
    const tile = tileAt(tileX(x), Math.floor(y / TILE));
    const landing = tile === T.WOOD ? bridgeExit(d.x, d.y) : tile === T.FALL && waterfallLanding(d.x, d.y);
    if (landing) {
      Object.assign(d, landing, { vx: 0, vy: 0 });
      seaSplash(d.x, d.y, 0.6);
    } else Object.assign(d, { floating: false, vx: 0, vy: 0 });
  }
  if (rand() < dt * 0.6) skipRipple(d.x, d.y);
}

export function skipRipple(x, y) {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    particles.push({
      type: 'wake',
      layer: 'water',
      x,
      y,
      vx: Math.cos(a) * 10,
      vy: Math.sin(a) * 4,
      life: 0,
      max: 0.7,
    });
  }
  for (let i = 0; i < 3; i++) {
    particles.push({
      type: 'drop',
      x: x + (rand() - 0.5) * 4,
      y,
      vx: (rand() - 0.5) * 20,
      vy: -25 - rand() * 20,
      life: 0,
      max: 0.35,
    });
  }
}

export function drawDrop(d, cx, cy) {
  const img = SPR.icon[d.item];
  if (d.floating) {
    // the bottom of it under the water, with foam round the waterline
    const h = img.height - 3;
    const x = Math.round(d.x - img.width / 2) - cx;
    const y = Math.round(d.y - h + Math.sin(state.time * 2.5 + d.phase)) - cy;
    ctx.drawImage(img, 0, 0, img.width, h, x, y, img.width, h);
    rect(ctx, x - 1, y + h, img.width + 2, 1, PAL.foam);
    return;
  }
  drawShadow(Math.round(d.x) - cx, Math.round(d.y) - cy, img.width / 2 - 1, 1.5);
  const dx = Math.round(d.x) - cx;
  const dy = Math.round(d.y) - 2 - cy;
  const sx = Math.round(d.x - img.width / 2) - cx;
  const sy = Math.round(d.y - 2 - img.height - d.z) - cy;
  if (d.roastT > 0) {
    const rk = Math.min(1, d.roastT / 1.2);
    drawCellularFlame(ctx, dx - 3, dy + 1, rk * 0.75, d.phase, 'roast', 0.65);
    drawCellularFlame(ctx, dx + 3, dy + 1, rk * 0.75, d.phase + 2.4, 'roast', 0.65);
  }
  ctx.drawImage(img, sx, sy);
  if (d.hotT > 0) drawHotTint(ctx, img, sx, sy, Math.min(1, d.hotT / 6), d.phase);
  else if (d.roastT > 0) drawHotTint(ctx, img, sx, sy, Math.min(0.4, (d.roastT / 2.4) * 0.4), d.phase);
  if (onFire(d)) drawDropFire(d, dx, dy);
}

// Floats an item icon up from a spot in the world.
export function popIcon(item, x, y, delay = 0) {
  particles.push({ type: 'icon', layer: 'sky', img: SPR.icon[item], x, y, vx: 0, vy: -14, life: -delay, max: 1.2 });
}

// ---------- the smith at work ----------

let anvil = null;

// Who to see for what the smith doesn't make (the archer, and the carpenter for bows, are sent for above).
const MADE_AT = {
  carpenter: "That's the carpenter's work. His bench is south-east of the square.",
  seamstress: "That's the seamstress's work. Her house is on the north side of the square.",
  tanner: "That's the tanner's work. He's on the west road, by the forge.",
  weaver: "That's the weaver's work. Her loom is on the north side of the square.",
  baker: "That's the baker's work. Follow the smell of fresh bread to her oven.",
};

const NIGHT_CRAFT_NO = {
  smith: 'Forge is cold for the night, {lad}. Bring it by the anvil in the morning.',
  baker: "The oven's banked for the night, dear. Come back at dawn and I'll bake it fresh!",
  carpenter: "Can't saw straight at this hour, {lad}. Catch me at the bench in the morning.",
  tanner: "Shop's shut for the night. Bring your hides round in the morning.",
  weaver: "The loom's put away for the night, dear. Bring it by in the morning!",
  seamstress: "Can't thread a needle in this light, dear! Come see me in the morning.",
};

const refuseNightCraft = (n) =>
  npcSay(n, NIGHT_CRAFT_NO[n.look.id] || "Shop's shut for the night, {lad}. Catch me outside in the morning.");

// Returns true when `n` makes what was asked for and has answered.
export function askCraft(n, text) {
  let r = recipeFor(text);
  if (n.look.id === 'carpenter' && (!r || (r.item === 'bow' && !r.tier)) && BOW_ASK.test(text.toLowerCase()))
    r = nextBow();
  if (n.look.id === 'smith' && r && TOOL_TIERS[r.item] && !r.tier && UPGRADE_ASK.test(text.toLowerCase()))
    r = nextTier(r.item);
  if (r && r.maker === 'archer' && n.look.id !== 'archer') {
    npcSay(n, 'Arrows? Ask the archer at the range. He fletches his own.');
    return true;
  }
  if (r && r.item === 'bow' && r.maker === 'carpenter' && n.look.id !== 'carpenter') {
    npcSay(n, "A better bow? That's the carpenter's work. His shop's south-east of the square.");
    return true;
  }
  if (r && MADE_AT[r.maker] && r.maker !== n.look.id) {
    const asked = ITEMS[r.item].name.toLowerCase();
    npcSay(n, `${/^[aeiou]/.test(asked) ? 'An' : 'A'} ${asked}? ${MADE_AT[r.maker]}`);
    return true;
  }
  if (!r || r.maker !== n.look.id) return false;
  if (r.batch) r = batchOf(r, text);
  const name = (r.tier ? tierName(r.item, r.tier) : ITEMS[r.item].name).toLowerCase();
  const needs = Object.entries(r.needs || {});
  const short = Object.fromEntries(needs.filter(([id, k]) => haveOf(id) < k).map(([id, k]) => [id, k - haveOf(id)]));
  const shortN = Object.keys(short).length;
  const what = r.count ? `${r.count} ${ITEMS[r.item].plural}` : `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`;
  const dye = dyeIn(text);
  // handing over every last piece of a material frees up its slot
  const freed = freedBy(r.needs, dye);
  if (n.craft) npcSay(n, "Patience! I'm working on it.");
  else if (inNightHome(n)) refuseNightCraft(n);
  else if (r.tier && !has(r.item))
    npcSay(
      n,
      r.item === 'bow'
        ? 'Bring me a bow to work on, {lad}. The smith makes one from 1 wood and 1 string.'
        : `Bring me ${TOOL_TIERS[r.item][0].toLowerCase() === 'axe' ? 'an' : 'a'} ${TOOL_TIERS[r.item][0].toLowerCase()} to work on first, {lad}.`,
    );
  else if (r.tier && tierOf(r.item) >= r.tier)
    npcSay(
      n,
      tierOf(r.item) === maxTier(r.item)
        ? `That ${toolName(r.item).toLowerCase()} is as good as they get. Nothing more I can do for it!`
        : `That's a ${toolName(r.item).toLowerCase()} already. Want it a ${tierName(r.item, tierOf(r.item) + 1).toLowerCase()}? Ask me for one.`,
    );
  else if (r.tier && tierOf(r.item) < r.tier - 1)
    npcSay(
      n,
      `One thing at a time, {lad}! A ${tierName(r.item, r.tier - 1).toLowerCase()} first. Bring me ${listNeeds(nextTier(r.item).needs)}.`,
    );
  else if (has(r.item) && !ITEMS[r.item].stack && !r.tier)
    npcSay(
      n,
      `You've already got one of my ${ITEMS[r.item].plural || `${name}s`}!${r.item === 'bow' && upgrades.bow < BOWS.length - 1 ? ' The carpenter can make it shoot farther.' : ''}`,
    );
  else if (!has('backpack')) npcSay(n, 'And carry it how, {lad}? Fetch your backpack first.');
  else if (r.item === 'arrow' && !has('bow'))
    npcSay(n, 'Arrows are no use without a bow. Get the smith to make you one first.');
  else if (needs.length && r.maker === 'smith' && !has('axe'))
    npcSay(n, `A ${name}? All in good time, {lad}. Start with an axe.`);
  else if (shortN) {
    let hint = short.iron && !has('iron') ? ` ${ironHint(n)}` : '';
    if (short.string && !haveOf('string'))
      hint += ' String comes from the weaver. She spins it from wool, in any colour you like.';
    if (short.wool && !has('wool')) hint += ' Wool? Give the sheep a pat, they shed a tuft now and then.';
    if (short.feather && !has('feather'))
      hint += ' Feathers? Chase the hens round the farmyard. Now and then one drops when they flap off.';
    if (short.stone && !has('stone')) hint += ' Stones lie about on the grass and the beaches.';
    if (short.wood && !has('wood')) hint += ' Wood? Take an axe to a tree. Press F facing one to chop.';
    if (short.hide && !has('hide')) hint += ' Deer and boar give hides. The south woods are full of them.';
    if (short.eel && !has('eel'))
      hint +=
        ' Fire eels live in the hot sea round the fire mountain, and in the hot spring up the east stairs from the square.';
    for (const f of Object.values(FURS)) if (short[f.pelt] && !has(f.pelt)) hint += ` ${f.where}`;
    if (['apple', 'cherries', 'plum', 'lemon'].some((id) => short[id] && !has(id)))
      hint += ' Knock a fruit tree with your axe and down comes the fruit. Or plant the pips in the garden fields.';
    if (short.berries && !has('berries'))
      hint += ' The best berries grow on the bushes in the forest. Cut one down and they drop.';
    if (short.wheat && !has('wheat'))
      hint += ' Wheat? The gardener sells the seed. Sow it in the fields by the scarecrows and water it.';
    if (short.veilfish && !has('veilfish'))
      hint +=
        " Veilfish only swim round the ancient ruin, inside its reefs. They're hard to spot and harder to hook. Take your best lure.";
    if (shortN === needs.length)
      npcSay(
        n,
        `${what[0].toUpperCase()}${what.slice(1)}? Get me ${listNeeds(r.needs)} and I'll make you ${r.count ? 'some' : 'one'}.${hint}`,
      );
    else
      npcSay(
        n,
        `${what[0].toUpperCase()}${what.slice(1)} takes ${listNeeds(r.needs)}. You're still short ${listNeeds(short)}.${hint}`,
      );
  } else if (inPack(r.item) && held().length - freed >= packSize() && !has(r.item))
    npcSay(n, "Your pack's full, {lad}. Drop something first.");
  else {
    const yarn = spend(r.needs, dye);
    if (needs.length) renderInventory();
    npcSay(n, r.start || `${listNeeds(r.needs)}, that'll do. One ${name}, coming up!`);
    startCraft(n, r, yarn);
  }
  return true;
}

const COUNT_WORDS = { one: 1, two: 2, pair: 2, couple: 2, three: 3, four: 4, five: 5, six: 6 };

// A recipe with a `batch` makes up to that many at once: as many as the player names, or for a plain plural as
// many as the bag has materials for.
function batchOf(r, text) {
  const words = text.toLowerCase();
  const said = words.match(/\b(\d+|one|two|pair|couple|three|four|five|six)\b/);
  const afford = Math.min(...Object.entries(r.needs).map(([id, k]) => Math.floor(haveOf(id) / k)));
  let k = said ? (COUNT_WORDS[said[1]] ?? Number(said[1])) : r.words.exec(words)[0].endsWith('s') ? afford : 1;
  k = Math.max(1, Math.min(r.batch, Number.isFinite(k) ? k : 1));
  if (k === 1) return r;
  const needs = Object.fromEntries(Object.entries(r.needs).map(([id, n]) => [id, n * k]));
  return { ...r, needs, count: k, time: r.time + k * 0.4, done: r.doneMany(k) };
}

// The weaver spins whatever wool the player brings into string, one length per wool, in the colour they pick
// (see askDye); named in the asking, as in "spin me red string", she needs no picking.
export function spinWool(n, text = '') {
  if (n.look.id !== 'weaver' || !has('wool')) return false;
  faceToward(n, player.x - n.x, player.y - n.y);
  if (inNightHome(n)) {
    refuseNightCraft(n);
    return true;
  }
  const dye =
    dyeIn(text) ||
    STRINGS.find((s) => new RegExp(`\\b(${DYES[s].words})\\b`).test(text.toLowerCase()) && s !== 'string');
  if (dye) {
    state.dyeFor = n;
    spinIn(dye);
    return true;
  }
  npcSay(n, 'Ooh, lovely wool! Plain, or shall I dye it first? Pick a pot, dear.');
  askDye(n);
  return true;
}

// `yarn` is the colour of the string handed over for it, if any, for the stitching.
function startCraft(n, r, yarn) {
  n.craft = { r, t: 0, next: 0.6, yarn };
  n.stuck = 0;
}

// The first time the player talks to the smith, he hands over his old wooden axe.
// Saves from when he forged it instead can say `gaveAxe` with no axe in the bag, so he hands one over then too.
function welcomeAxe(n) {
  if (n.look.id !== 'smith' || n.craft || has('axe')) return false;
  if (!has('backpack')) {
    npcSay(n, "A new face! I've an axe for you, {lad}, but fetch your backpack first.");
    return true;
  }
  const first = !n.gaveAxe;
  n.gaveAxe = true;
  give('axe');
  faceToward(n, player.x - n.x, player.y - n.y);
  popIcon('axe', player.x, player.y - 30);
  Sfx.reward();
  npcSay(
    n,
    first
      ? 'A new face! Every Viking needs an axe. Here, take my old wooden one. Select it, face a tree and press F to chop.'
      : 'No axe, {lad}? Here, have my old wooden one. Try not to lose it this time.',
  );
  return true;
}

// Behind the anvil, facing the player, so the hammer and the bubble above don't cover each other.
const ANVIL_SPOT = 10;

// The first time the player talks to the fisherman, he hands over his spare rod.
// The fish log comes with it; anglers from before the log existed get theirs on the next chat.
function welcomeRod(n) {
  if (n.look.id !== 'fisher') return false;
  if ((n.gaveRod || has('rod')) && !has('fishLog')) {
    giveFishLog();
    npcSay(
      n,
      "Here, {lad}, take this fish log. Keep tally of every kind you land and I'll tell you what I know of each. Press L to read it.",
    );
    return true;
  }
  if (n.gaveRod || has('rod')) return false;
  if (!has('backpack')) {
    npcSay(n, "Ahoy, a new face! I've a spare rod for you, {lad}, but fetch your backpack first.");
    return true;
  }
  n.gaveRod = true;
  give('rod');
  giveFishLog();
  popIcon('rod', player.x, player.y - 30);
  Sfx.reward();
  npcSay(
    n,
    'Ahoy, a new face! Here, my old fishing rod, and a log to keep tally of your catch. Select it, face the water and press F to cast. L opens the log.',
  );
  return true;
}

export function setTier(id, tier) {
  if (id === 'bow') upgrades.bow = tier;
  else upgrades.tools[id] = tier;
  renderInventory(id);
  toast(
    'UPGRADE',
    id === 'bow'
      ? `${bowTier().name}: shoots ${Math.round((bowTier().reach / BOWS[0].reach) * 10) / 10}x as far`
      : `${toolName(id)}: ${TIER_NOTE[id].toLowerCase()}`,
  );
}

export const welcomeGift = (n) => welcomeAxe(n) || welcomeRod(n);

export function updateCraft(n, dt) {
  const c = n.craft;
  const smith = c.r.maker === 'smith';
  const dx = anvil.x - n.x;
  const dy = anvil.y - ANVIL_SPOT - n.y;
  const d = Math.hypot(dx, dy);
  if (smith && !c.atAnvil && d > 1.5 && n.stuck < 0.6) {
    const sp = 34 * dt;
    if (!move(n, (dx / d) * sp, (dy / d) * sp)) n.stuck += dt;
    faceToward(n, dx, dy);
    n.anim += dt * 6;
    n.frame = Math.floor(n.anim) % 4;
    return;
  }
  c.atAnvil = smith;
  c.t += dt;
  n.dir = 'down';
  n.frame = 0;
  if (c.t >= c.next && c.t < c.r.time) {
    c.next += 0.45;
    if (smith) {
      Sfx.clang(earshot(anvil.x, anvil.y));
      for (let i = 0; i < 9; i++) {
        particles.push({
          type: 'spark',
          x: anvil.x + (rand() - 0.5) * 6,
          y: anvil.y - 9,
          vx: (rand() - 0.5) * 90,
          vy: -30 - rand() * 50,
          c: '#fff0a0',
          c2: '#ff8a2a',
          life: 0,
          max: 0.3 + rand() * 0.3,
        });
      }
    } else if (c.r.maker === 'baker') {
      // the oven door opening and shutting: warm puffs of steam
      Sfx.sizzle(0.5 * earshot(n.x, n.y));
      for (let i = 0; i < 2; i++) {
        particles.push({
          type: 'steam',
          x: n.x + (rand() - 0.5) * 10,
          y: n.y - 16,
          vx: (rand() - 0.5) * 6,
          vy: -12,
          life: 0,
          max: 0.9 + rand() * 0.4,
        });
      }
    } else {
      // whittling: shavings and a soft scrape
      Sfx.swish(0.4 * earshot(n.x, n.y));
      for (let i = 0; i < 3; i++) {
        particles.push({
          type: 'chip',
          x: n.x + 4,
          y: n.y - 10,
          vx: 10 + rand() * 25,
          vy: -20 - rand() * 25,
          c: i % 2 ? '#d9b07a' : '#f4f1ea',
          life: 0,
          max: 0.4,
        });
      }
    }
  }
  if (c.t < c.r.time) return;
  n.craft = null;
  if (c.r.tier) setTier(c.r.item, c.r.tier);
  else give(c.r.item, c.r.count || 1);
  if (c.yarn) stitch(c.r.item, c.yarn);
  if (c.r.item === 'arrow') stats.fletched++;
  if (ITEMS[c.r.item].slots) toast('UPGRADE', `Backpack: ${packSize()} slots`);
  npcSay(n, c.r.done);
  faceToward(n, player.x - n.x, player.y - n.y);
  popIcon(c.r.item, player.x, player.y - 30);
  Sfx.reward();
}

// ---------- the axe ----------

// `fruit` falls when the tree is shaken (by a sonic roar, or the first knock of an axe), `crop` of them at most.
export const TREES = {
  pine: { stump: 'stump', hits: 3, wood: 2 },
  pine2: { stump: 'stump', hits: 3, wood: 2 },
  oak: { stump: 'stumpOak', hits: 4, wood: 3 },
  palm: { stump: 'stumpPalm', hits: 3, wood: 1, fruit: 'coconut', crop: 2 },
  snowPine: { stump: 'stump', hits: 3, wood: 2 },
  jungleTree: { stump: 'stumpOak', hits: 4, wood: 3 },
  mangrove: { stump: 'stumpOak', hits: 4, wood: 2 },
  appleTree: { stump: 'stump', hits: 3, wood: 2, fruit: 'apple', crop: 3 },
  pearTree: { stump: 'stump', hits: 3, wood: 2, fruit: 'pear', crop: 3 },
  cherryTree: { stump: 'stump', hits: 3, wood: 2, fruit: 'cherries', crop: 3 },
  plumTree: { stump: 'stump', hits: 3, wood: 2, fruit: 'plum', crop: 3 },
  peachTree: { stump: 'stump', hits: 3, wood: 2, fruit: 'peach', crop: 2 },
  orangeTree: { stump: 'stump', hits: 3, wood: 2, fruit: 'orange', crop: 3 },
  lemonTree: { stump: 'stump', hits: 3, wood: 2, fruit: 'lemon', crop: 2 },
  bananaTree: { stump: 'stumpPalm', hits: 2, wood: 1, fruit: 'banana', crop: 3 },
};
// How long a shaken tree takes to bear again, in seconds.
const RIPEN_TIME = 300;
// Everything else the axe can hit. `done` runs on the last hit; `hit` replaces the hit count.
const AXE = {
  tree: { prompt: 'Chop the tree' },
  stump: { prompt: 'Dig out the stump', hits: 2, chips: ['#d9b07a', PAL.woodDark], done: digStump },
  barrel: { prompt: 'Smash the barrel', hits: 2, chips: [PAL.wood, PAL.woodLight], done: smash },
  bush: { prompt: 'Cut the bush', hits: 2, leaves: 3, done: cutBush },
  fence: { prompt: 'Break the fence', hits: 2, chips: [PAL.wood, PAL.woodDark], done: breakFence },
  target: { prompt: 'Hit the target', chips: [PAL.cream, PAL.red], hit: hitTarget },
  ore: { prompt: 'Mine the iron ore', hits: 4, chips: ['#b0603a', '#56565e'], done: mineOre },
  gold: { prompt: 'Mine the gold', hits: 4, chips: ['#f2c94a', '#3a4252'], done: mineGold },
  boulder: { prompt: 'Break the boulder', hits: 3, chips: [PAL.rock, PAL.rockDark], done: breakBoulder },
  crystal: { prompt: 'Break the ice crystal', hits: 4, chips: [PAL.ice, PAL.iceLight], done: breakCrystal },
  bramble: { prompt: 'Hack through the brambles', hits: 2, chips: [PAL.leafDark, '#5a3a22'], done: cutBramble },
  log: { prompt: 'Chop up the fallen log', hits: 4, chips: [PAL.woodLight, '#d9b07a'], done: chopLog },
};
const CHOP_TIME = 0.36;
const CHOP_HIT = 0.55;
const DIG_TIME = 0.54;
const DIG_ENTRY = 0.24;
const DIG_HIT = 0.62;
const FALL_TIME = 0.7;
export const REGROW_TIME = 240;
state.hittables = [];

export function initCrafting() {
  anvil = objects.find((o) => o.key === 'anvil');
  placeOre();
  state.hittables = objects.filter((o) => {
    if (o.roostFence) return false;
    if (TREES[o.key]) o.tree = o.key;
    else if (SPRITE_KINDS[o.key]) Object.assign(o, { axe: SPRITE_KINDS[o.key], base: o.key });
    return o.tree || o.axe;
  });
  scatterStones();
}

// Iron ore deposits on the volcano isle's black rock, clear of lava and of each other.
state.ores = [];
function placeOre() {
  const isl = ISLANDS.find((i) => i.id === 'volcano');
  if (!isl) return;
  const rng = mulberry32(57);
  const placed = state.ores;
  const ash = (x, y) => tileAt(Math.floor(x), Math.floor(y)) === T.ASH;
  for (let i = 0; i < 3000 && placed.length < 8; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng());
    const tx = isl.x + Math.cos(a) * r * isl.rx;
    const ty = isl.y + Math.sin(a) * r * isl.ry;
    if (
      ![
        [0, 0],
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ].every(([dx, dy]) => ash(tx + dx, ty + dy))
    )
      continue;
    const x = tx * TILE;
    const y = ty * TILE;
    if (placed.some((o) => Math.hypot(o.x - x, o.y - y) < 56)) continue;
    if (solidAt(x - 18, y - 14, x + 18, y + 10)) continue;
    const o = addAbs('ore', tx, ty);
    o.col = { off: false };
    placeCollider(o);
    colliders.push(o.col);
    placed.push(o);
  }
}

// Pebbles lying about on grass and sand, out of the way of anything solid.
export function scatterStones() {
  const rng = mulberry32(31);
  let n = 0;
  for (let i = 0; i < 24000 && n < 140; i++) {
    const tx = Math.floor(rng() * MAP_W);
    const ty = Math.floor(rng() * MAP_H);
    const t = tileAt(tx, ty);
    if (t !== T.GRASS && t !== T.SAND) continue;
    const x = (tx + 0.25 + rng() * 0.5) * TILE;
    const y = (ty + 0.4 + rng() * 0.5) * TILE;
    if (solidAt(x - 8, y - 8, x + 8, y + 6)) continue;
    if (drops.some((d) => Math.hypot(d.x - x, d.y - y) < 64)) continue;
    drops.push({ item: 'stone', x, y, z: 0, vz: 0, vx: 0, phase: 0 });
    n++;
  }
}

// What the axe would do to `o` right now, or null if there's nothing left to hit.
export function kindOf(o) {
  if (o.hidden || o.fall || o.broken) return null;
  if (o.tree) return o.key === o.tree ? 'tree' : 'stump';
  return o.axe || null;
}

// The tools that are swung at things.
const SWUNG = new Set(Object.values(THING_KINDS).flatMap((k) => k.tool || []));
export const EDIBLE = {
  apple: '#c8322a',
  pear: '#b5c94a',
  banana: '#f2d24a',
  pineapple: '#e8b13a',
  cherries: '#a01830',
  plum: '#5a2466',
  peach: '#f09a5a',
  orange: '#ee8a1a',
  lemon: '#e8d02a',
  berries: '#7a3fa0',
  coconut: '#f4efe2',
  grilledFish: '#c8823a',
  bakedApple: '#8a3a1a',
  bread: '#c08a4a',
  honeyCake: '#f2b01a',
  applePie: '#d8a050',
  berryPie: '#6a2f8a',
  cherryTart: '#b01c34',
  lemonTart: '#f0d23a',
  plumCake: '#6a2a6a',
  cinnamonBun: '#c8823a',
  creamPuff: '#f8f0dc',
  mushroom: '#5affd8',
  roast: '#9a4a1e',
  stew: '#8a4a24',
  carrot: '#ee8a2a',
  potato: '#c8a060',
  turnip: '#e8dcec',
  cabbage: '#9ad468',
};

export const canUseTool = () =>
  !state.flight && !state.sail && !state.hop && !carrying() && !player.swimming && grounded() && !(player.downT > 0);
// The rod is the one tool that also works from the deck, once the ship has all but stopped.
export const shipStill = () => Math.hypot(state.sail.vx, state.sail.vy) < 20;
const canCast = () => (state.sail ? !state.hop && !carrying() && shipStill() : canUseTool());
// The bow works from the deck too, under way or not.
const canShoot = () => (state.sail ? !state.hop && !carrying() : canUseTool());
const mendable = (o) => o.broken && o.axe === 'fence' && !o.mendNow;

// The closest thing within arm's length that `tool` can deal with. A log patches a broken fence.
export function nearTarget(tool) {
  if (!has(tool) || !canUseTool()) return null;
  let best = null;
  let bd = 9;
  for (const o of state.hittables) {
    if (!(tool === 'wood' ? mendable(o) : likeOf(o).tool === tool)) continue;
    const d = boxDist(o.col);
    if (d < bd) {
      bd = d;
      best = o;
    }
  }
  return best;
}

// What a swing of `tool` would hit: the chore in reach, else lake ice for the pickaxe, else game, else a bush or target.
function swingAt(tool) {
  const o = nearTarget(tool);
  if (o && likeOf(o).chore) return { o };
  const ice = tool === 'pickaxe' && iceAhead();
  if (ice && !ice.near) return { hole: ice };
  const prey = nearPrey(tool);
  return prey ? { prey } : { o };
}

export function mendWithWood(o) {
  moment('mended', o.x, o.y, { thing: o });
  faceToward(player, o.x - player.x, o.y - 2 - player.y);
  bag.wood--;
  renderInventory();
  Object.assign(o, { mendNow: true, regrowT: 0.01, shakeT: 0.25 });
  Sfx.thunk(earshot(o.x, o.y));
  chips(o, [PAL.wood, PAL.woodLight], 3, 6);
}

export const itemName = (id) => ITEMS[id].name.toLowerCase();

// F: uses the selected tool, or with `shift` its other use, if it has one. At sea only the rod works.
export function useTool(shift) {
  if (state.hop || state.fade || viewer.naming || player.cook) return;
  const id = primary();
  if (state.sail) return id === 'rod' ? useRod() : id === 'bow' && canShoot() ? drawBow() : undefined;
  if (!id || !canUseTool()) return;
  if (id === 'rod') return useRod();
  player.fishing = null;
  if (SWUNG.has(id)) {
    const { o, prey, hole } = swingAt(id);
    swing(id, o, prey, hole);
  } else if (id === 'bow') drawBow();
  else if (id === 'shield') raiseShield();
  else if (id === 'torch') {
    const t = torchTarget();
    const ground = shift && torchGround();
    if (player.thrust) return;
    if (ground) thrustTorch(() => burnGround(ground));
    else if (t) holdTorchTo(t);
    // with SHIFT it's only pointed ahead, whether or not there's anything there to burn
    else if (shift && torchLit()) thrustTorch(null);
    else toggleTorch();
  } else if (id === 'grapple') throwGrapple();
  else if (id === 'tent') placeThing('tent');
  else if (id === 'shovel') useShovel();
  else if (id === 'wateringCan') pourCan();
}

// What could be done here with something from the pack. Only the bag's buttons do it; the prompt just says so.
export function bagHint() {
  if (!canUseTool() || player.cook || player.chop) return '';
  const fire = fireNear(player.x, player.y);
  const raw = fire && Object.keys(COOKS).find(has);
  if (raw) return `${COOK_VERB[raw].toLowerCase()} the ${itemName(raw)}`;
  if (has('wood') && nearTarget('wood')) return 'mend the fence with a log';
  if (fire && has('wood')) return 'throw wood on the fire';
  const kit = ['ladder', 'bridge'].find((id) => has(id) && placeLabel(id));
  return kit ? placeLabel(kit).toLowerCase() : '';
}

export function swing(tool, o, prey = null, hole = null) {
  if (player.chop) return;
  const at = prey || o;
  if (at) faceToward(player, at.x - player.x, at.y - 2 - player.y);
  player.chop = { o, prey, hole, t: 0, hit: false, tool, len: swingTime(tool) };
  if (tool !== 'shovel') Sfx.swish();
}

function toolHit(c) {
  if (c.till) return tillSoil(c.till);
  if (c.prey) return strikePrey(c.prey, c.tool);
  if (c.hole) return chipIce(c.hole, c.tool);
  const o = c.o;
  if (o && boxDist(o.col) < 14 && likeOf(o).tool === c.tool) axeHit(o, c.tool);
}

// The prompt for what F does with the selection, or a nudge to pick the thing that would help here.
export function toolHint() {
  const out = carriedOut();
  if (out && EDIBLE[out])
    return [plantHint(out), `F  Eat the ${itemName(out)}`, `SHIFT+F  Throw the ${itemName(out)}`]
      .filter(Boolean)
      .join('   ·   ');
  if (out)
    return [
      plantHint(out),
      `F  Throw ${out === 'wood' ? 'a log' : `the ${itemName(out)}`}`,
      bag[out] > 1 && `SHIFT+F  ${throwAllLabel(out)}`,
    ]
      .filter(Boolean)
      .join('   ·   ');
  if (player.cook) return `${COOK_VERB[player.cook.id].replace(/e?$/, 'ing')} the ${itemName(player.cook.id)}...`;
  const id = primary();
  const f = player.fishing;
  if (f && f.fight)
    return id === 'rod' ? 'A big one!   ·   Tap F fast to reel it in!' : `${slotKey('rod')}  Ready the rod, quick!`;
  if (f && id === 'rod')
    return f.biting
      ? 'F  Reel it in!'
      : `${f.missT > 0 ? 'It got away!' : 'Waiting for a bite...'}${f.lure ? `   ·   ${ITEMS[f.lure].name} on` : ''}   ·   F  Reel in`;
  if (f) return f.biting ? `${slotKey('rod')}  Ready the rod to reel it in!` : 'Waiting for a bite...';
  if (player.windup)
    return castPower() < 1 ? 'Winding up...   ·   Let go of F to cast' : 'Full cast!   ·   Let go of F to cast';
  const lure = lureOn() ? `   ·   ${ITEMS[lureOn()].name} ×${bag[lureOn()]}` : '';
  const readyRod =
    id === 'rod' ? `F  Cast your line   ·   Hold F to cast farther${lure}` : `${slotKey('rod')}  Ready the rod to fish`;
  const need = EXPOSE[exposedTo()]?.outfit;
  if (need && state.outfit !== need && has(need)) return `E  Put on your ${itemName(need)}`;
  if (state.sail && aimedPirate() && has('bow')) {
    if (id !== 'bow') return `${slotKey('bow')}  Ready the bow`;
    if (player.nock)
      return drawPower() < 1 ? 'Drawing...   ·   Let go of F to shoot' : 'Full draw!   ·   Let go of F to shoot';
    return has('arrow')
      ? 'Hold F to draw, let go to shoot at the pirates. The longer the draw, the farther it flies'
      : 'Out of arrows!';
  }
  if (state.sail) return has('rod') && castSpot() ? readyRod : '';
  if (!canUseTool()) return '';
  const build = buildHint(id) || farmHint(id);
  if (build) return build;
  if (id === 'torch')
    return flame.out
      ? `F  Put the torch out   ·   ${torchGround() ? `SHIFT+F  ${torchGround().say}   ·   ` : ''}${torchHours()}h of burn left`
      : `F  Light the torch${flame.left > 0 ? ` (${torchHours()}h of burn left)` : ''}`;
  if (SWUNG.has(id)) {
    const { o, prey, hole } = swingAt(id);
    if (hole) return 'F  Chop a hole in the ice for fishing';
    if (prey) return `F  Strike the ${WILD[prey.kind].name}`;
    if (o) return `F  ${AXE[kindOf(o)].prompt}`;
    if (id === 'pickaxe' && iceAhead()?.near) return 'Too close to the other hole. The ice would crack right through';
  }
  if (id === 'rod' && castSpot()) return readyRod;
  if (id === 'bow' && player.nock)
    return drawPower() < 1 ? 'Drawing...   ·   Let go of F to shoot' : 'Full draw!   ·   Let go of F to shoot';
  if (id === 'bow' && has('arrow'))
    return 'Hold F to draw the bow, let go to shoot. The longer the draw, the farther it flies';
  const tool = ['axe', 'pickaxe'].find((t) => t !== id && nearTarget(t));
  if (tool) return `${slotKey(tool)}  Ready the ${itemName(tool)}`;
  if (has('rod') && castSpot()) return readyRod;
  if (has('rod') && id !== 'pickaxe' && iceAhead()?.near === false)
    return `${slotKey('pickaxe')}  Ready the pickaxe to chop a fishing hole`;
  const vein =
    !has('pickaxe') &&
    state.hittables.find((o) => ['ore', 'gold', 'crystal'].includes(kindOf(o)) && boxDist(o.col) < 9);
  if (vein)
    return vein.axe === 'crystal'
      ? 'An ice crystal. A pickaxe would break it'
      : `${vein.axe === 'gold' ? 'Gold' : 'Iron ore'}. You need a pickaxe to mine it`;
  return obstacleHint();
}

// ---------- fishing ----------

// From the deck the bobber goes over the near gunwale, a little ahead of the rider; offsets are from the ship's waterline point.
const BOAT_CAST = {
  right: [-2, 14],
  left: [2, 14],
  down: [32, -8],
  up: [32, -30],
  ne: [16, 4],
  nw: [-16, 4],
  se: [44, 8],
  sw: [-44, 8],
  ene: [7, 9],
  wnw: [-7, 9],
  ese: [21, 11],
  wsw: [-21, 11],
  sse: [38, 0],
  ssw: [-38, 0],
  nne: [24, -13],
  nnw: [-24, -13],
};

// Where the bobber lands: just into the first water in front of the player, and with a held cast (`power` 0-1)
// up to CAST_REACH farther, though always landing FAR_BANK px short of where the water runs out, so a full cast
// across a pond drops in the water rather than on the far bank.
const CAST_TIME = 1;
const CAST_REACH = 96;
const FAR_BANK = 10;
export function castSpot(power = 0) {
  if ((state.indoors && !inCave()) || !canCast()) return null;
  const water = (x, y) => isFishable(tileAt(Math.floor(x / TILE), Math.floor(y / TILE)));
  let x0;
  let y0;
  let vx;
  let vy;
  let near = 0;
  if (state.sail) {
    const [dx, dy] = BOAT_CAST[shipObj.facing];
    const n = Math.hypot(dx, dy);
    [x0, y0, vx, vy] = [shipObj.x, shipObj.y, dx / n, dy / n];
    near = n;
    if (!water(x0 + dx, y0 + dy)) return null;
  } else {
    [vx, vy] = DIR_VEC[player.dir];
    [x0, y0] = [player.x, player.y - 3];
    for (let d = 12; d <= 44 && !near; d += 4) if (water(x0 + vx * d, y0 + vy * d)) near = d;
    if (!near) return null;
    if (water(x0 + vx * (near + 8), y0 + vy * (near + 8))) near += 8;
  }
  let reach = near;
  for (let d = near + 4; d <= near + CAST_REACH * power; d += 4) {
    if (!water(x0 + vx * (d + FAR_BANK), y0 + vy * (d + FAR_BANK))) break;
    reach = d;
  }
  const tx = Math.floor((x0 + vx * reach) / TILE);
  const ty = Math.floor((y0 + vy * reach) / TILE);
  if (tileAt(tx, ty) === T.HOLE) return [(tx + 0.5) * TILE, (ty + 0.5) * TILE];
  return [x0 + vx * reach, y0 + vy * reach];
}

// Off the shore the catch flips out of the water in an arc and lands on the ground beside the player: behind them,
// else to one side, wherever is dry and clear.
const FISH_FLIGHT = 0.7;
function landFish(id, f) {
  const [vx, vy] = DIR_VEC[player.dir];
  const spots = [
    [-vx * 12, -vy * 10 + 3],
    [vy * 14, vx * 10 + 3],
    [-vy * 14, -vx * 10 + 3],
    [0, 4],
  ];
  const dry = (x, y) =>
    !blocked(x - 3, y - 3, x + 3, y, player) && !isWet(tileAt(Math.floor(x / TILE), Math.floor(y / TILE)));
  const [dx, dy] = spots.find(([dx, dy]) => dry(player.x + dx, player.y + dy)) || [0, 0];
  const x = player.x + dx;
  const y = player.y + dy;
  // launched at 110 px/s from 2 px up, it comes down after FISH_FLIGHT seconds
  spawnDrop(id, f.x, f.y, (x - f.x) / FISH_FLIGHT, 2, 110, (y - f.y) / FISH_FLIGHT);
}

// Pressing F with the rod winds up a cast and letting go throws it; with a line out it reels in. A big fish has
// to be tapped in before its time runs out.
function useRod() {
  const f = player.fishing;
  if (f && f.fight) return tugFight(f);
  if (f) {
    if (f.biting) return reelIn(f);
    player.fishing = null;
    return Sfx.swish(0.6);
  }
  if (!player.windup && castSpot()) player.windup = { t: 0 };
}

const castPower = () => (player.windup ? Math.min(1, player.windup.t / CAST_TIME) : 0);

// Letting go of F.
export function releaseCast() {
  if (!player.windup) return;
  const power = castPower();
  player.windup = null;
  const spot = primary() === 'rod' && !player.fishing && castSpot(power);
  if (!spot) return;
  const [x, y] = spot;
  const lure = lureOn();
  if (lure) state.lureChoice = lure;
  player.fishing = {
    x,
    y,
    px: player.x,
    py: player.y,
    boat: !!state.sail,
    t: 0,
    bite: biteWait(x, y, lure),
    missT: 0,
    lure,
  };
  Sfx.swish(0.6 + 0.4 * power);
}

function reelIn(f) {
  player.fishing = null;
  const [hx, hy] = headPos();
  const b = f.boat && hungryDragon();
  const id = catchFish(f, f.boat && !b);
  useLure(f.lure);
  if (b) {
    feedFromLine(b, id, f.x, f.y);
    popIcon(id, f.x, f.y - 8);
  } else if (f.boat) popIcon(id, hx, hy - 6);
  else landFish(id, f);
  Sfx.splash(0.4);
  Sfx.reward();
}

// The big ones fight: `taps` presses of F fill the bar, which slips back once you pause for FIGHT_REST seconds, and
// `time` is how long it stays on the hook.
const FIGHT = {
  cod: { taps: 8, time: 3.5 },
  salmon: { taps: 9, time: 3.5 },
  eel: { taps: 10, time: 3.5 },
  anglerfish: { taps: 11, time: 4 },
  emberKoi: { taps: 11, time: 4 },
  frostPike: { taps: 10, time: 3.5 },
  glacierSturgeon: { taps: 15, time: 5 },
  veilfish: { taps: 10, time: 3.5 },
  goldenFish: { taps: 12, time: 4 },
};
const FIGHT_SLIP = 0.25;
const FIGHT_REST = 0.35;

function tugFight(f) {
  f.fight.fill += 1 / FIGHT[f.fish].taps + 0.001;
  f.fight.tugT = 0.12;
  f.fight.restT = 0;
  seaSplash(f.x, f.y, 0.25);
  Sfx.plip(0.5, 1 + Math.floor(f.fight.fill * 4));
  if (f.fight.fill >= 1) reelIn(f);
}

function escapeFight(f) {
  Object.assign(f, { fight: null, fish: null, biting: false, missT: 1.5, bite: f.t + biteWait(f.x, f.y, f.lure) });
  seaSplash(f.x, f.y, 0.8);
  Sfx.splash(0.5);
  if (!stats.escaped++) muse('It got away! The big ones fight. I need to reel faster.');
}

// Seconds until the next nibble; a school nearby bites much sooner, and so does a lure.
function biteWait(x, y, lure) {
  const school = seaLife.schools.some((s) => s.fish.length && Math.hypot(s.x - x, s.y - y) < 90);
  return ((school ? 0.8 : 2) + rand() * (school ? 1.5 : 3)) * (LURES[lure]?.bite || 1);
}

function updateFishing(dt) {
  const f = player.fishing;
  if (!f) return;
  const moved = f.boat
    ? !state.sail || !shipStill() || Math.hypot(player.x - f.px, player.y - f.py) > 12
    : Math.hypot(player.x - f.px, player.y - f.py) > 0.5;
  if (moved || !has('rod') || !canCast()) {
    player.fishing = null;
    return;
  }
  f.t += dt;
  f.missT -= dt;
  if (f.fight) {
    const g = f.fight;
    if ((g.restT += dt) > FIGHT_REST) g.fill = Math.max(0, g.fill - FIGHT_SLIP * dt);
    g.tugT -= dt;
    if ((g.left -= dt) <= 0) escapeFight(f);
    else if (rand() < dt * 6) seaSplash(f.x + (rand() - 0.5) * 8, f.y, 0.2);
    return;
  }
  if (f.biting) {
    if ((f.biteT += dt) < 0.9) return;
    Object.assign(f, { biting: false, fish: null, missT: 1.5, bite: f.t + biteWait(f.x, f.y, f.lure) });
  } else if (f.t >= f.bite) {
    const fish = pickFish(f);
    const big = FIGHT[fish];
    Object.assign(f, {
      biting: true,
      biteT: 0,
      fish,
      fight: big ? { fill: 0, left: big.time, tugT: 0, restT: 0 } : null,
    });
    Sfx.splash(big ? 0.6 : 0.2);
    if (big) seaSplash(f.x, f.y, 0.7);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      particles.push({ type: 'wake', x: f.x, y: f.y, vx: Math.cos(a) * 14, vy: Math.sin(a) * 6, life: 0, max: 0.5 });
    }
  }
}

// ---------- bow, shield, food, stones ----------

export const arrows = [];

// Holding F draws the bow; the longer the draw, up to DRAW_TIME, the farther the arrow flies before it comes down.
const DRAW_TIME = 1;
// What the carpenter can make of a bow: how far a full draw carries, and how fast the arrow flies.
export const BOWS = [
  { name: 'Bow', reach: 200, speed: 260 },
  { name: 'Longbow', reach: 300, speed: 310 },
  { name: 'Horn bow', reach: 400, speed: 360 },
];
export const bowTier = () => BOWS[upgrades.bow] || BOWS[0];
export const ARROW_MIN = 40;
export const drawPower = () => (player.nock ? Math.min(1, player.nock.t / DRAW_TIME) : 0);

function drawBow() {
  if (player.bowT > 0 || player.throwT > 0 || player.nock) return;
  if (!has('arrow')) {
    player.bowT = 0.8;
    player.bowShot = null;
    muse('Out of arrows!');
    return;
  }
  player.bowShot = null;
  player.nock = { t: 0, full: false };
  Sfx.bowDraw();
}

// Letting go of F.
export function loose() {
  if (!player.nock) return;
  const power = drawPower();
  player.nock = null;
  if (primary() !== 'bow' || !has('arrow') || !canShoot()) return;
  bag.arrow--;
  renderInventory();
  stats.shots++;
  player.bowT = 0.45;
  player.bowShot = { power, len: 0.45 };
  const [vx, vy] = state.sail ? shotDir() : DIR_VEC[player.dir];
  const { reach, speed } = bowTier();
  const life = (ARROW_MIN + (reach - ARROW_MIN) * power) / speed;
  const h0 = state.sail ? deckPos().lift + 9 : 9;
  arrows.push({
    x: player.x + vx * 6,
    y: player.y + 1 + vy * 4,
    h: h0,
    h0,
    startH: state.indoors ? 0 : heightAt(tileX(player.x), tileY(player.y)),
    vx: vx * speed,
    vy: vy * speed,
    t: 0,
    life,
    lob: 3 + 9 * power,
    stuck: 0,
    from: { x: player.x, y: player.y },
  });
  Sfx.twang();
}

function updateDraw(dt) {
  if (player.windup) {
    if (primary() !== 'rod' || !canCast() || player.fishing) player.windup = null;
    else player.windup.t += dt;
  }
  if (!player.nock) return;
  if (primary() !== 'bow' || !canShoot()) player.nock = null;
  else {
    player.nock.t += dt;
    if (!player.nock.full && player.nock.t >= DRAW_TIME) {
      player.nock.full = true;
      Sfx.bowFull();
    }
  }
}

// A little bar over the player's head that fills as the bowstring comes back or the cast winds up. Fighting a big
// fish it's a wider green bar to tap full, with the time it stays on the hook running out in red beneath.
export function drawDrawMeter(cx, cy) {
  const g = player.fishing && player.fishing.fight;
  if (!player.nock && !player.windup && !g) return;
  const [hx, hy] = headPos();
  if (g) {
    const x = Math.round(hx) - cx - 14;
    const y = Math.round(hy) - cy - 14;
    ctx.fillStyle = '#3a2414';
    ctx.fillRect(x - 1, y - 1, 30, 7);
    ctx.fillStyle = g.tugT > 0 ? '#d8ffb0' : '#7cf05a';
    ctx.fillRect(x, y, Math.round(28 * g.fill), 3);
    ctx.fillStyle = '#e2423a';
    ctx.fillRect(x, y + 4, Math.round((28 * g.left) / FIGHT[player.fishing.fish].time), 1);
    return;
  }
  const p = player.nock ? drawPower() : castPower();
  const x = Math.round(hx) - cx - 8;
  const y = Math.round(hy) - cy - 12;
  ctx.fillStyle = '#3a2414';
  ctx.fillRect(x - 1, y - 1, 18, 4);
  ctx.fillStyle = p >= 1 ? '#fff27a' : '#e1a03c';
  ctx.fillRect(x, y, Math.round(16 * p), 2);
}

// An arrow that flies through fire catches alight and flies on through it, drawn burning, and gives off heat where it
// comes down (js/world/reactions.js): it sets brambles and logs alight and melts snow and ice, within ARROW_HEAT px,
// and burns grass.
// It burns away doing it, and roasts any animal it kills.
const FIRE_ARROW = ['thaw', 'heat'];
const ARROW_HEAT = 14;

function lightArrow(a) {
  a.fire = true;
  Sfx.stoke(0.3 * earshot(a.x, a.y));
}

function burnOutArrow(a) {
  applyEffects(FIRE_ARROW, a.x, a.y, ARROW_HEAT, { scare: null });
  if (!state.indoors) kindle(a.x, a.y);
  a.keep = null;
}

// Height-aware projectile blocking: an arrow flies cleanly down over cliffs and across east/west height seams,
// stopping on walls, mountains, higher cliffs/ground, solid colliders, and other entities.
function arrowBlocked(a) {
  const [x0, y0, x1, y1] = [a.x - 1, a.y - 1, a.x + 1, a.y];
  const tx = Math.floor(a.x / TILE);
  const ty = Math.floor((a.y - 0.5) / TILE);
  if (!inBounds(tx, ty)) return true;
  const startH = a.startH ?? (state.indoors ? 0 : heightAt(tx, ty));
  const t = groundAt(a.x, a.y - 0.5);
  if (state.indoors) {
    if (isSolidTile(t)) return true;
  } else {
    if (t === T.MOUNT || t === T.WALL || t === T.VOID) return true;
    if (t === T.CLIFF) {
      let topY = ty;
      while (topY > 0 && tileAt(tx, topY) === T.CLIFF) topY--;
      if (heightAt(tx, topY) > startH) return true;
    } else if (heightAt(tx, ty) > startH) {
      return true;
    }
  }
  if (solidAt(x0, y0, x1, y1)) return true;
  for (const e of entities) {
    if (e !== player && !e.flying && !riding(e)) {
      const [ex0, ey0, ex1, ey1] = footBox(e);
      if (x1 > ex0 && x0 < ex1 && y1 > ey0 && y0 < ey1) return true;
    }
  }
  return false;
}

// A spent arrow can be picked up again: always from a target, half the time from the ground, never from the sea.
// During one of the archer's challenges, hits stay `pinned` in the target and are never given back.
const PINNED_MAX = 10;
const TARGET_FACE = 17;
function updateArrows(dt) {
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    if (a.pinned) continue;
    if (a.stuck) {
      if ((a.stuck += dt) > 1.6) {
        arrows.splice(i, 1);
        if (a.keep) spawnDrop('arrow', a.keep.x, a.keep.y);
      }
      continue;
    }
    a.t += dt;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    const u = Math.min(1, a.t / a.life);
    a.h = (a.h0 ?? 9) * (1 - u) + a.lob * Math.sin(Math.PI * u);
    if (arrowAtPirates(a)) {
      arrows.splice(i, 1);
      continue;
    }
    const inFire = fireAt(a.x, a.y);
    if (inFire && !a.fire) lightArrow(a);
    if (a.fire && rand() < dt * 24)
      particles.push({
        type: 'ember',
        x: a.x,
        y: a.y - a.h,
        vx: (rand() - 0.5) * 12,
        vy: -14 - rand() * 12,
        life: 0,
        max: 0.3 + rand() * 0.3,
      });
    const prey = animalAt(a.x, a.y);
    if (prey) {
      arrows.splice(i, 1);
      if (a.fire) prey.roasted = true;
      else if (rand() < 0.5) spawnDrop('arrow', prey.x, prey.y + 2);
      hurtAnimal(prey, ARROW_DAMAGE);
      continue;
    }
    const target = state.hittables.find(
      (o) =>
        o.axe === 'target' &&
        !o.hidden &&
        a.x > o.col.x0 - 3 &&
        a.x < o.col.x1 + 3 &&
        a.y > o.col.y0 - 4 &&
        a.y < o.col.y1 + 2,
    );
    if (target) {
      target.shakeT = 0.25;
      Sfx.thunk(earshot(target.x, target.y));
      a.stuck = 0.01;
      const r = 6 * Math.sqrt(rand());
      const ang = rand() * Math.PI * 2;
      a.x = target.x + Math.max(-6, Math.min(6, (a.x - target.x) * 0.5 + r * Math.cos(ang)));
      a.y = target.y + 1;
      a.h = TARGET_FACE + 1 + r * Math.sin(ang);
      if (archery.active) {
        a.pinned = target;
        const pinned = arrows.filter((p) => p.pinned === target);
        if (pinned.length > PINNED_MAX) arrows.splice(arrows.indexOf(pinned[0]), 1);
      } else a.keep = { x: target.x + (rand() - 0.5) * 8, y: target.y + 6 };
      if (a.fire) burnOutArrow(a);
      arrowHit(target, a);
    } else if (
      a.t > a.life ||
      // fire doesn't stop an arrow: it flies on through, alight
      (!inFire && !((!state.indoors || inCave()) && wetAt(a.x, a.y)) && arrowBlocked(a))
    ) {
      if ((!state.indoors || inCave()) && tileAt(Math.floor(a.x / TILE), Math.floor(a.y / TILE)) === T.WATER) {
        seaSplash(a.x, a.y, 0.3);
        if (a.fire) Sfx.hiss(0.4 * earshot(a.x, a.y));
        arrows.splice(i, 1);
      } else {
        a.stuck = 0.01;
        if (a.fire) burnOutArrow(a);
        else if (rand() < 0.5) a.keep = { x: a.x, y: a.y + 2 };
        Sfx.thunk(0.4 * earshot(a.x, a.y));
      }
      arrowMiss(a);
    }
  }
}

export function drawArrows(cx, cy) {
  for (const a of arrows) {
    if (!sameSpace(a)) continue;
    ctx.globalAlpha = a.stuck > 1.2 ? (1.6 - a.stuck) / 0.4 : 1;
    const m = Math.hypot(a.vx, a.vy) || 1;
    const [x, y] = [Math.round(a.x) - cx, Math.round(a.y - a.h) - cy];
    drawShaft(x, y, a.vx / m, a.vy / m, PAL.red);
    if (a.fire && a.stuck < 1.2) drawArrowFlame(x, y, a.vx / m, a.vy / m, !!a.stuck);
  }
  ctx.globalAlpha = 1;
}

// A velocity-aligned comet tail in flight, and a tight cellular pixel flame at the tip once stuck.
function drawArrowFlame(x, y, ux, uy, stuck) {
  if (stuck) {
    drawCellularFlame(ctx, x, y, 0.75, x * 0.17 + y * 0.23, 'grass', 0.55);
    return;
  }
  const k = Math.floor(state.time * 18) % 2;
  px(ctx, x, y, '#fff2a0');
  px(ctx, Math.round(x - ux * 1.5), Math.round(y - uy * 1.5) - k, '#ffd85a');
  px(ctx, Math.round(x - ux * 3), Math.round(y - uy * 3) - (1 - k), '#ff7820');
  px(ctx, Math.round(x - ux * 4.5), Math.round(y - uy * 4.5), '#b83214');
}

// An arrow with its tip at x, y pointing along the unit vector ux, uy.
export function drawShaft(x, y, ux, uy, fletch) {
  const tx = Math.round(x - ux * 6);
  const ty = Math.round(y - uy * 6);
  const [nx, ny] = [Math.round(-uy), Math.round(ux)];
  line(ctx, tx, ty, x, y, PAL.woodLight);
  px(ctx, Math.round(x + ux), Math.round(y + uy), '#c9ccd4');
  px(ctx, tx + nx, ty + ny, fletch);
  px(ctx, tx - nx, ty - ny, fletch);
}

// F raises the shield and F again lowers it; it stays up until then, or until it's put away or can't be held.
function raiseShield() {
  player.guard = !player.guard;
  Sfx.thunk(player.guard ? 0.4 : 0.25);
}

export function eat(id) {
  bag[id]--;
  renderInventory();
  Sfx.munch();
  // a hot meal fills the stamina bar right up; a bite of anything else gives some of it back
  restStamina(MEALS[id] ? 1 : 0.4);
  leaveSeeds(id);
  for (let i = 0; i < 6; i++) {
    particles.push({
      type: 'chip',
      x: player.x + (rand() - 0.5) * 4,
      y: player.y - 12,
      vx: (rand() - 0.5) * 40,
      vy: -30 - rand() * 30,
      c: EDIBLE[id],
      life: 0,
      max: 0.4 + rand() * 0.2,
    });
  }
  if (id === 'lemon') muse('Sour! My whole face just folded up.');
  if (TREAT_SAYS[id]) muse(TREAT_SAYS[id]);
  if (id === 'mushroom') {
    player.glowT = GLOW_TIME;
    burst(player.x, player.y - 14, ['#5affd8', '#d8fff4', '#2fbfb0'], 12, 36);
    Sfx.reward();
    return;
  }
  if (!MEALS[id]) return;
  stats.ate++;
  player.fedT = Math.max(player.fedT || 0, MEALS[id]);
  burst(player.x, player.y - 14, ['#fff27a', '#ffffff', '#ffb050'], 12, 36);
  Sfx.reward();
}

// F with food carried out of the pack eats one; eating the last of it folds the pack away, as throwing it would.
export function eatCarried(id) {
  eat(id);
  if (!has(id)) stowPack();
}

// ---------- cooking ----------

// Raw food held over a fire turns into a hot meal; eating one puts a spring in your step for `MEALS` seconds.
const GRILLED = [
  'fish',
  'mackerel',
  'pufferfish',
  'cod',
  'trout',
  'salmon',
  'eel',
  'cavefish',
  'anglerfish',
  'emberKoi',
  'crystalFish',
  'arcticChar',
  'frostPike',
  'runeCarp',
];
export const COOKS = {
  ...Object.fromEntries(GRILLED.map((id) => [id, 'grilledFish'])),
  apple: 'bakedApple',
  meat: 'roast',
};
export const COOK_VERB = { ...Object.fromEntries(GRILLED.map((id) => [id, 'Grill'])), apple: 'Bake', meat: 'Roast' };
const MEALS = {
  grilledFish: 90,
  bakedApple: 45,
  roast: 150,
  stew: 240,
  bread: 60,
  honeyCake: 120,
  applePie: 180,
  berryPie: 160,
  plumCake: 140,
  cherryTart: 100,
  lemonTart: 100,
  creamPuff: 80,
  cinnamonBun: 75,
};
// What the player says through a mouthful of the baker's sweets.
const TREAT_SAYS = {
  applePie: 'Warm apple and cinnamon. Just like Mum makes!',
  berryPie: "Mmm! I bet my chin's gone purple.",
  cherryTart: 'Sweet and sharp! Careful of the... no, she got all the stones.',
  lemonTart: 'Ooh, zingy! Much better with honey than a lemon on its own.',
  plumCake: 'So soft! Plums and honey, all squished together.',
  cinnamonBun: 'Sticky fingers. Worth it.',
  creamPuff: 'Pff! Cream right up my nose.',
  stew: "Carrots, turnip, and something I won't ask about. Nobody makes stew like Mum.",
};
const COOK_TIME = 2.6;
const FED_SPEED = 1.3;
export const fedBoost = () => (player.fedT > 0 ? FED_SPEED : 1);

export function startCook(id) {
  if (player.cook || player.chop) return;
  const fire = fireNear(player.x, player.y);
  bag[id]--;
  renderInventory();
  player.cook = { id, fire, t: 0, px: player.x, py: player.y, sizzleT: 0 };
  faceToward(player, fire.x - player.x, fire.y - player.y);
  Sfx.swish(0.6);
}

export function updateCooking(dt) {
  if (player.fedT > 0) {
    player.fedT -= dt;
    if (rand() < dt * 6 && !player.flying) {
      particles.push({
        type: 'sparkle',
        x: player.x + (rand() - 0.5) * 12,
        y: player.y - 4 - rand() * 16,
        vx: 0,
        vy: -10,
        life: 0,
        max: 0.5,
      });
    }
  }
  const c = player.cook;
  if (!c) return;
  if (Math.hypot(player.x - c.px, player.y - c.py) > 2 || state.flight || state.sail || state.hop || player.swimming) {
    player.cook = null;
    give(c.id);
    return;
  }
  c.t += dt;
  if ((c.sizzleT -= dt) <= 0) {
    c.sizzleT = 0.45;
    Sfx.sizzle();
    const [x, y] = cookSpot(c);
    particles.push({
      type: 'steam',
      x: x + (rand() - 0.5) * 4,
      y: y - 4,
      vx: (rand() - 0.5) * 4,
      vy: -14,
      life: 0,
      max: 1.1,
    });
  }
  if (c.t < COOK_TIME) return;
  player.cook = null;
  stats.cooked++;
  if (c.id === 'meat') stats.roasted++;
  const meal = COOKS[c.id];
  give(meal);
  popIcon(meal, player.x, player.y - 30);
  Sfx.reward();
}

// Where the food hangs: on the end of a stick, over the flames.
function cookSpot(c) {
  return [c.fire.x + (player.x - c.fire.x) * 0.25, c.fire.y - 14 - (c.fire.blaze || 0) * 4];
}

export function drawCooking(cx, cy) {
  const c = player.cook;
  if (!c || !sameSpace(player)) return;
  const [fx, fy] = cookSpot(c);
  const x = Math.round(fx + Math.sin(state.time * 5) * 0.8) - cx;
  const y = Math.round(fy) - cy;
  line(ctx, Math.round(player.x) - cx, Math.round(player.y) - 12 - cy, x, y, PAL.woodDark);
  const img = SPR.icon[c.t > COOK_TIME * 0.6 ? COOKS[c.id] : c.id];
  ctx.drawImage(img, x - Math.round(img.width / 2), y - Math.round(img.height / 2));
}

const THROW_SPEED = 140;
const THROW_Z = 14;
const THROW_VZ = 90;
const THROW_FLIGHT = (THROW_VZ + Math.sqrt(THROW_VZ ** 2 + 2 * DROP_GRAVITY * THROW_Z)) / DROP_GRAVITY;
const THROW_SPLASH = 8;
// A handful thrown at once fans out up to THROW_FAN radians either side and up to THROW_SHORT short of a single throw.
const THROW_FAN = 0.35;
const THROW_SHORT = 0.3;

export const throwAllLabel = (id) =>
  `Throw all ${bag[id]} ${id === 'wood' ? 'logs' : ITEMS[id].plural || itemName(id)}`;

const turnVec = ([vx, vy], a) => [vx * Math.cos(a) - vy * Math.sin(a), vx * Math.sin(a) + vy * Math.cos(a)];

// Whether anything thrown from (x, y) along `dir` could come down in water: a single throw where it lands, a handful
// anywhere in its fan.
function throwsWet(x, y, dir, all) {
  const fan = all ? [-THROW_FAN, 0, THROW_FAN] : [0];
  const reach = all ? [1 - THROW_SHORT, 1 - THROW_SHORT / 2, 1] : [1];
  return fan.some((a) =>
    reach.some((k) => {
      const [vx, vy] = turnVec(dir, a);
      const [lx, ly] = [x + vx * THROW_SPEED * THROW_FLIGHT * k, y + vy * THROW_SPEED * THROW_FLIGHT * k];
      return [
        [0, 0],
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => wetAt(lx + dx * THROW_SPLASH, ly + dy * THROW_SPLASH));
    }),
  );
}

// One of `id` goes flying ahead, landing about THROW_SPEED * THROW_FLIGHT away, or with `all` every one of them in a
// spread. Wood by a fire goes on the fire instead; thrown anywhere else, the dragon following goes after it (see
// askToFetch). Throwing the last of it folds the backpack's slots away.
export function throwItem(id, all = false) {
  if (
    player.chop ||
    player.bowT > 0 ||
    player.throwT > 0 ||
    !has(id) ||
    state.flight ||
    state.sail ||
    state.hop ||
    player.swimming
  )
    return;
  if (id === 'wood' && fireNear(player.x, player.y)) return all ? dropAll('wood') : dropItem('wood');
  const dir = DIR_VEC[player.dir];
  let [x, y] = [player.x + dir[0] * 6, player.y + 2 + dir[1] * 4];
  // right up against a wall, it leaves from where they stand, so it bounces off the wall instead of starting inside it
  if (dropWall(x, y)) [x, y] = [player.x, player.y];
  // metal and gold sink for good
  if (ITEMS[id].sinks && !ITEMS[id].skips && throwsWet(x, y, dir, all)) {
    return muse(`My ${itemName(id)} would sink to the bottom. Better not throw it in the water.`);
  }
  const n = all ? bag[id] : 1;
  player.throwT = 0.3;
  bag[id] -= n;
  renderInventory();
  if (!has(id)) stowPack();
  const thrown = [];
  for (let i = 0; i < n; i++) {
    const [vx, vy] = turnVec(dir, i ? (rand() * 2 - 1) * THROW_FAN : 0);
    const speed = THROW_SPEED * (i ? 1 - rand() * THROW_SHORT : 1);
    spawnDrop(id, x, y, vx * speed, THROW_Z, THROW_VZ, vy * speed);
    thrown.push(Object.assign(drops[drops.length - 1], { thrown: true }));
  }
  Sfx.swish();
  if (id === 'wood') askToFetch(thrown[0]);
}

function updateTools(dt) {
  if (player.bowT > 0 && (player.bowT -= dt) <= 0) player.bowShot = null;
  if (player.throwT > 0) player.throwT -= dt;
  if (player.guard && (primary() !== 'shield' || !canUseTool())) player.guard = false;
  updateDraw(dt);
  updateFishing(dt);
  keepHoleOpen();
  updateArrows(dt);
}

export function chips(o, colors, n, y = 5) {
  const side = Math.sign(player.x - o.x) || 1;
  for (let i = 0; i < n; i++) {
    particles.push({
      type: 'chip',
      x: o.x + side * 3,
      y: o.y - y,
      vx: side * (20 + rand() * 40),
      vy: -40 - rand() * 40,
      c: colors[i % colors.length],
      life: 0,
      max: 0.45 + rand() * 0.2,
    });
  }
}

function axeHit(o, tool = 'axe') {
  const kind = kindOf(o);
  if (kind === 'tree') return hitTree(o);
  const k = AXE[kind];
  o.shakeT = 0.25;
  if (likeOf(o).rings) Sfx.clang(0.5 * earshot(o.x, o.y));
  else Sfx.chop(0.8);
  if (k.chips) chips(o, k.chips, 4, 6);
  if (k.leaves) shedLeaves(o, k.leaves);
  if (k.hit) return k.hit(o);
  o.hp = (o.hp ?? k.hits) - toolPower(tool);
  if (o.hp > 0) return;
  o.hp = undefined;
  k.done(o);
}

function hitTree(o) {
  const t = TREES[o.tree];
  o.hp = (o.hp ?? t.hits) - toolPower('axe');
  o.shakeT = 0.25;
  Sfx.chop();
  chips(o, [PAL.woodLight, '#d9b07a'], 6);
  shedLeaves(o, 4);
  // the first knock shakes the fruit loose
  shakeFruit(o);
  if (o.hp <= 0) fell(o);
}

// A fruit tree's fruit drops round its trunk, and it's bare until it ripens again.
export function shakeFruit(o) {
  const t = TREES[o.tree];
  if (!t?.fruit || o.shaken || o.key !== o.tree) return 0;
  o.shaken = true;
  o.ripenT = RIPEN_TIME;
  const n = Math.max(1, t.crop - (rand() < 0.35 ? 1 : 0));
  const away = Math.sign(o.x - player.x) || 1;
  for (let i = 0; i < n; i++) {
    const side = n === 1 ? away : i % 2 ? 1 : -1;
    const x = o.x + side * (6 + rand() * 6) + (rand() - 0.5) * 4;
    spawnDrop(t.fruit, x, o.y + 3 + rand() * 5, side * (8 + rand() * 10), 24 + rand() * 12, 0);
  }
  return n;
}

// Fruit comes back while nobody's looking.
function ripen(o) {
  if (Math.hypot(player.x - o.x, player.y - o.y) < 260) {
    o.ripenT = 5;
    return;
  }
  o.shaken = false;
}

export function shedLeaves(o, n) {
  const img = SPR[o.tree || o.key].img;
  const colors = leafColors(o);
  for (let i = 0; i < n; i++) {
    particles.push({
      type: 'leaf',
      x: o.x + (rand() - 0.5) * img.width * 0.7,
      y: o.y - img.height * (0.45 + rand() * 0.4),
      vx: (rand() - 0.5) * 10,
      vy: 12 + rand() * 10,
      c: colors[(i + 1) % colors.length],
      life: 0,
      max: 1 + rand() * 0.8,
    });
  }
}

// The trunk tips away from the player, leaving a stump that slowly grows back.
export function fell(o) {
  o.fall = { t: 0, dir: player.x <= o.x ? 1 : -1, landed: false };
  o.key = TREES[o.tree].stump;
  o.hp = undefined;
  placeCollider(o);
  o.regrowT = REGROW_TIME;
  Sfx.timber();
}

function landTree(o) {
  const { dir } = o.fall;
  const len = SPR[o.tree].img.height;
  o.fall.landed = true;
  Sfx.crash(earshot(o.x, o.y));
  for (let i = 1; i <= 5; i++) dust(o.x + dir * len * (i / 5), o.y + 2);
  // the logs bounce off the fallen trunk and lie along it to be picked up; any that would land in water or a wall
  // drop just in front of the stump instead
  const n = TREES[o.tree].wood;
  for (let i = 0; i < n; i++) {
    let x = o.x + dir * (12 + i * 10);
    let y = o.y + 3 + (i % 2) * 3;
    if (blocked(x - 3, y - 3, x + 3, y, {}) || isWet(tileAt(Math.floor(x / TILE), Math.floor(y / TILE)))) {
      x = o.x + (i - (n - 1) / 2) * 7;
      y = o.y + 9;
    }
    spawnDrop('wood', x, y, dir * 8, 4, 45 + i * 10);
  }
}

// Grows back (or gets mended) only out of sight, and never on top of someone. `mendNow` skips the out of sight part.
function regrow(o) {
  if ((o.site === 'roost' && roost.asked) || (o.site === 'nursery' && nursery.asked)) return;
  const key = o.tree || o.base;
  // where it first stood, if it's been pushed from there
  const at = o.home || o;
  const f = SPR[key].foot || { w: 0, h: 0 };
  const over = (e) => Math.abs(e.x - at.x) < f.w / 2 + 6 && e.y > at.y - f.h - 1 && e.y < at.y + 5;
  const near = (p) => Math.hypot(player.x - p.x, player.y - p.y) < 260;
  const seen = !o.mendNow && (near(at) || (o.afloat && near(o)));
  if (seen || entities.some(over) || sheep.some(over) || (o.pen && sheepLoose())) {
    o.regrowT = o.mendNow ? 0.3 : 5;
    return;
  }
  sendHome(o);
  Object.assign(o, { key, hidden: false, broken: false, shaken: false, mendNow: false, charred: false });
  if (!o.col) return;
  placeCollider(o);
  o.col.off = false;
}

// The deposit cracks open into rubble and a lump or two of iron; the vein fills back in over time.
function mineOre(o) {
  stats.ore++;
  Object.assign(o, { key: 'oreSpent', broken: true, regrowT: REGROW_TIME });
  o.col.off = true;
  Sfx.smash(earshot(o.x, o.y));
  chips(o, ['#b0603a', '#d88a4a', PAL.rockDark], 10, 6);
  const n = rand() < 0.4 ? 2 : 1;
  for (let i = 0; i < n; i++) spawnDrop('iron', o.x + (i - (n - 1) / 2) * 9, o.y + 4, (i - (n - 1) / 2) * 24, 6, 60);
}

function mineGold(o) {
  stats.gold++;
  Object.assign(o, { key: 'goldOreSpent', broken: true, regrowT: REGROW_TIME });
  o.col.off = true;
  Sfx.smash(earshot(o.x, o.y));
  chips(o, ['#f2c94a', '#fff0a0', '#3a4252'], 10, 6);
  const n = rand() < 0.3 ? 2 : 1;
  for (let i = 0; i < n; i++) spawnDrop('gold', o.x + (i - (n - 1) / 2) * 9, o.y + 4, (i - (n - 1) / 2) * 24, 6, 60);
}

export function breakBoulder(o) {
  Object.assign(o, { hidden: true, regrowT: REGROW_TIME });
  o.col.off = true;
  Sfx.smash(earshot(o.x, o.y));
  chips(o, [PAL.rock, PAL.rockLight, PAL.rockDark], 12, 8);
  for (let i = 0; i < 2; i++) spawnDrop('stone', o.x + (i - 0.5) * 10, o.y + 4, (i - 0.5) * 30, 6, 60);
}

// The crystal shatters into glittering shards, and a few ice cubes skitter out.
export function breakCrystal(o) {
  Object.assign(o, { hidden: true, regrowT: REGROW_TIME });
  o.col.off = true;
  Sfx.smash(earshot(o.x, o.y));
  chips(o, [PAL.ice, PAL.iceLight, PAL.iceDark, '#ffffff'], 14, 10);
  for (let i = 0; i < 3; i++) spawnDrop('iceCube', o.x + (i - 1) * 8, o.y + 4, (i - 1) * 26, 6, 60);
}

// The barrel bursts into staves and hoops, and out rolls something to eat.
export function smash(o) {
  o.hidden = true;
  o.col.off = true;
  o.regrowT = REGROW_TIME;
  Sfx.smash(earshot(o.x, o.y));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    particles.push({
      type: 'chip',
      x: o.x + Math.cos(a) * 4,
      y: o.y - 6,
      vx: Math.cos(a) * (30 + rand() * 40),
      vy: -50 - rand() * 60,
      c: i % 4 === 0 ? METAL_D : i % 2 ? PAL.wood : PAL.woodDark,
      life: 0,
      max: 0.55 + rand() * 0.3,
    });
  }
  dust(o.x, o.y);
  spawnDrop(FOODS[Math.floor(rand() * FOODS.length)], o.x, o.y + 3, (rand() - 0.5) * 30);
}

function digStump(o) {
  o.hidden = true;
  o.col.off = true;
  Sfx.thunk(earshot(o.x, o.y));
  dust(o.x, o.y);
  spawnDrop('wood', o.x, o.y + 3, (rand() - 0.5) * 20);
}

export function cutBush(o) {
  Object.assign(o, { key: 'bushCut', broken: true, regrowT: REGROW_TIME });
  o.col.off = true;
  Sfx.swish();
  shedLeaves(o, 6);
  const n = 1 + (rand() < 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) spawnDrop('berries', o.x + (i ? 6 : -4), o.y + 3, (i ? 1 : -1) * 15);
}

export function cutBramble(o) {
  Object.assign(o, { key: 'brambleCut', broken: true, regrowT: REGROW_TIME });
  o.col.off = true;
  Sfx.swish();
  chips(o, [PAL.leafDark, PAL.leaf, '#5a3a22'], 8, 6);
}

export function chopLog(o) {
  Object.assign(o, { hidden: true, regrowT: REGROW_TIME });
  o.col.off = true;
  Sfx.crash(0.6 * earshot(o.x, o.y));
  for (let i = 0; i < 3; i++) dust(o.x, o.y - 6 - i * 12);
  for (let i = 0; i < 2; i++) spawnDrop('wood', o.x + (i - 0.5) * 12, o.y - 10 + i * 10, (i - 0.5) * 30, 6, 60);
}

export function breakFence(o) {
  Object.assign(o, { key: o.base === 'fenceV' ? 'fenceVBroken' : 'fenceHBroken', broken: true, regrowT: REGROW_TIME });
  o.col.off = true;
  Sfx.smash(0.6 * earshot(o.x, o.y));
  spawnDrop('wood', o.x, o.y + 4, (rand() - 0.5) * 20);
  const who = npcs.find((n) => n.look.id === (o.pen ? 'villager' : 'guard'));
  if (who && Math.hypot(who.x - o.x, who.y - o.y) < 320) {
    npcSay(who, o.pen ? 'Hey! My fence! The sheep will get out!' : 'Oi! That fence keeps the wolves out!');
    Object.assign(who, { emote: 'angry', emoteT: 1.8 });
  }
}

const ARCHER_QUIPS = [
  'Oi! Arrows, not axes!',
  "That's my target!",
  "You'll scare the bullseye off!",
  'Ten points... for enthusiasm.',
];
let quipT = 0;

export function hitTarget(o) {
  Sfx.thunk(earshot(o.x, o.y));
  const archer = npcs.find((n) => n.look.id === 'archer');
  if (state.time < quipT || !archer || Math.hypot(archer.x - o.x, archer.y - o.y) > 200) return;
  quipT = state.time + 4;
  npcSay(archer, ARCHER_QUIPS[Math.floor(rand() * ARCHER_QUIPS.length)]);
}

export function updateChopping(dt) {
  const c = player.chop;
  if (c) {
    c.t += dt;
    if (c.till && !c.entered && c.t >= c.len * DIG_ENTRY) {
      c.entered = true;
      digEnter(c.till);
    }
    const hitAt = c.till ? DIG_HIT : CHOP_HIT;
    if (!c.hit && c.t >= c.len * hitAt) {
      c.hit = true;
      toolHit(c);
    }
    if (c.t >= c.len) player.chop = null;
  }
  updateTools(dt);
  for (const o of state.hittables) {
    if (o.fall) {
      o.fall.t += dt;
      if (!o.fall.landed && o.fall.t >= FALL_TIME) landTree(o);
      if (o.fall.t >= FALL_TIME + 0.5) o.fall = null;
    } else if (o.regrowT > 0 && (o.regrowT -= dt) <= 0) {
      regrow(o);
    } else if (o.ripenT > 0 && (o.ripenT -= dt) <= 0) {
      ripen(o);
    }
  }
}

export function drawFallingTree(o, cx, cy) {
  const f = o.fall;
  const s = SPR[o.tree];
  const u = Math.min(1, f.t / FALL_TIME);
  ctx.save();
  ctx.globalAlpha = f.landed ? Math.max(0, 1 - (f.t - FALL_TIME) / 0.5) : 1;
  ctx.translate(Math.round(o.x - cx), Math.round(o.y - cy) - 4);
  ctx.rotate(f.dir * (Math.PI / 2) * u * u);
  ctx.drawImage(seasonalImg(s.pick ? s.pick(state.time, o) : s.img, o, o.tree), -s.ox, -s.oy + 4);
  ctx.restore();
}

// Swing position: -1 is raised over the shoulder, 1 is buried in the trunk. The wind-up slows as it reaches the top,
// the swing down gathers speed into the blow, and it springs back a little and settles.
const smoothstep = (k) => k * k * (3 - 2 * k);
function swingPose(t, len = CHOP_TIME) {
  const u = t / len;
  if (u < 0.3) return 0.2 - smoothstep(u / 0.3) * 1.2;
  if (u < CHOP_HIT) return -1 + ((u - 0.3) / (CHOP_HIT - 0.3)) ** 2 * 2;
  return 1 - smoothstep((u - CHOP_HIT) / (1 - CHOP_HIT)) * 0.4;
}

// Whatever the player is doing with a tool, drawn behind them when they face away.
export function drawHeldTool(e, x, top, behind) {
  if (e.look?.id === 'guard' && !riding(e)) drawGuardGear(e, x, top, behind);
  if (behind !== (e.dir === 'up')) return;
  if (e.pour) drawPour(e, x, top);
  if (e.chop) drawSwing(e, x, top);
  if (e.fishing) drawFishingLine(e, x, top);
  else if (e.windup) drawWindup(e, x, top);
  const aiming = bowUp(e);
  if (aiming) drawHeldBow(e, x, top);
  if (e.guard) drawHeldShield(e, x, top);
  else if (e === player && torchLit() && !e.chop && !e.pour && !e.fishing && !aiming) drawHeldTorch(e, x, top);
}

// Each bow tier's look: starter shortbow, taller pale-tipped longbow, dark horn bow with gold grip and ivory tips.
const BOW_STYLE = [
  { wood: PAL.wood, light: PAL.woodLight, grip: PAL.woodDark, tip: PAL.woodDark, span: 5.8 },
  { wood: '#7a4a24', light: '#b87a42', grip: '#3e2412', tip: '#dfd5bc', span: 6.8 },
  { wood: '#4a3525', light: '#7a5c44', grip: PAL.gold, tip: '#f0e7cf', span: 6.3 },
];

// A curved bow limb drawn in short integer steps along a quadratic curve, so it bends smoothly as the string is pulled.
function drawBowCurve(x0, y0, cx, cy, x1, y1, color, w = 1) {
  const N = 6;
  let px0 = x0;
  let py0 = y0;
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    const m = 1 - t;
    const px1 = m * m * x0 + 2 * m * t * cx + t * t * x1;
    const py1 = m * m * y0 + 2 * m * t * cy + t * t * y1;
    line(ctx, px0, py0, px1, py1, color, w);
    px0 = px1;
    py0 = py1;
  }
}

// A two-segment arm (shoulder -> elbow -> hand), outlined dark, for pulling the bowstring back.
function drawBentArm(e, sx, sy, ex, ey, hx, hy, sleeve = sleeveOf(e)) {
  layArmPath(
    e,
    [
      [sx, sy],
      [ex, ey],
      [hx, hy],
    ],
    sleeve,
  );
}

// A sleek nocked arrow with red fletching at the nock and a bright glint at the steel tip at full draw.
function drawNockedArrow(tx, ty, hx, hy, ux, uy, full) {
  const [nx, ny] = [-uy, ux];
  // light 1px underside shadow only so the shaft reads crisply without looking bulky
  line(ctx, tx + nx * 0.8, ty + ny * 0.8, hx + nx * 0.8, hy + ny * 0.8, '#22160f');
  line(ctx, tx, ty, hx, hy, PAL.woodLight);
  px(ctx, Math.round(tx + nx), Math.round(ty + ny), PAL.red);
  px(ctx, Math.round(tx - nx), Math.round(ty - ny), PAL.red);
  px(ctx, Math.round(tx - ux + nx), Math.round(ty - uy + ny), PAL.red);
  px(ctx, Math.round(tx - ux - nx), Math.round(ty - uy - ny), PAL.red);
  px(ctx, Math.round(hx), Math.round(hy), '#c9ccd4');
  px(ctx, Math.round(hx + ux), Math.round(hy + uy), full ? '#ffffff' : '#c9ccd4');
  if (full) {
    const pulse = Math.floor(state.time * 8) % 2;
    const gx = Math.round(hx + ux);
    const gy = Math.round(hy + uy);
    if (pulse) {
      px(ctx, gx + Math.round(nx), gy + Math.round(ny), '#fff27a');
      px(ctx, gx - Math.round(nx), gy - Math.round(ny), '#fff27a');
    } else {
      px(ctx, gx + Math.round(ux), gy + Math.round(uy), '#fff27a');
    }
  }
}

// A sleeved elbow peeking out from behind the torso (no hand, since the hand is in front of the body).
function drawElbow(sx, sy, ex, ey, sleeve) {
  line(ctx, sx, sy, ex, ey, '#22160f', 4);
  line(ctx, sx, sy, ex, ey, sleeve, 2);
}

// The bow drawn, held at full tension, and loosed with a vibrating string and archer's follow-through.
// Side-on the bow stands upright in the far hand while the near arm draws the string and nocked arrow back to the
// cheek; facing south or north the bow arcs horizontally ahead (south or north) so it always aims straight forward.
function drawHeldBow(e, x, top) {
  const style = BOW_STYLE[upgrades.bow] || BOW_STYLE[0];
  const drawing = !!e.nock;
  const p = drawing ? Math.min(1, e.nock.t / DRAW_TIME) : 0;
  const shot = !drawing && e.bowShot;
  const rt = shot ? Math.max(0, shot.len - e.bowT) : 0;
  const shotPower = shot ? Math.max(0.35, shot.power) : 0;
  const settle = shot ? smoothstep(Math.max(0, Math.min(1, (rt - 0.24) / 0.21))) : drawing ? 0 : 1;
  // positive bend flexes the limbs back under draw; negative bend is the snappy forward spring right after release
  const bend = drawing ? p : shot ? -0.24 * Math.exp(-rt * 18) * Math.cos(rt * 42) * shotPower : 0;
  const twang = shot ? Math.sin(rt * 95) * Math.exp(-rt * 13) * 2.8 * shotPower : 0;
  const recoil = shot ? Math.exp(-rt * 20) * shotPower : 0;
  const sleeve = sleeveOf(e);
  const farSleeve = shade(sleeve, -0.18);
  const skin = e.look?.skin || PAL.skin;
  const H = style.span;

  ctx.save();
  ctx.translate(x, top);
  if (e.dir === 'right' || e.dir === 'left') {
    if (e.dir === 'left') ctx.scale(-1, 1);
    const bx = 8.4 + p * 0.4 + recoil * 0.8 - settle * 1.1;
    const by = 11.8 - recoil * 0.6 + settle * 1.3;
    const tipX = bx - 2.6 - bend * 2.2;
    const tipDy = H - bend * 0.6;
    const topY = by - tipDy;
    const botY = by + tipDy;
    const strX = drawing ? tipX - 0.5 - p * 4.5 : tipX + twang;
    const ctrlX = bx + 0.9 - bend * 0.4;

    // far (bow) arm extended forward behind the bow
    drawArm(e, 2, 11, bx - 0.5, by, farSleeve);
    // bow stave: dark outline, wood limbs, light inner belly, pale/dark tips, wrapped grip
    drawBowCurve(tipX, topY, ctrlX, by - tipDy * 0.45, bx, by, '#22160f', 3);
    drawBowCurve(bx, by, ctrlX, by + tipDy * 0.45, tipX, botY, '#22160f', 3);
    drawBowCurve(tipX, topY, ctrlX, by - tipDy * 0.45, bx, by, style.wood, 1);
    drawBowCurve(bx, by, ctrlX, by + tipDy * 0.45, tipX, botY, style.wood, 1);
    px(ctx, Math.round(bx), Math.round(by - 2), style.light);
    px(ctx, Math.round(bx), Math.round(by + 2), style.light);
    px(ctx, Math.round(tipX), Math.round(topY), style.tip);
    px(ctx, Math.round(tipX), Math.round(botY), style.tip);
    rect(ctx, Math.round(bx) - 1, Math.round(by) - 1, 2, 3, style.grip);
    // bowstring over the stave tips so the taut V stays crisp against the body
    line(ctx, tipX, topY, strX, by, '#efe8d2');
    line(ctx, tipX, botY, strX, by, '#efe8d2');
    // bow hand wrapping over the grip
    rect(ctx, Math.round(bx) - 1, Math.round(by) - 1, 2, 2, skin);
    // near (draw) arm: pulls elbow back as the string draws to the cheek, snaps back on release follow-through
    const [dx, dy] = drawing ? [strX, by] : shot ? [-2.0 + settle * 2.5, 11.4 + settle * 2.2] : [1.5, 13.5];
    const ex = Math.min(-0.6, dx - 2.0);
    const ey = dy + 0.6;
    if (dx < 2.2) drawBentArm(e, 0, 11, ex, ey, dx, dy, sleeve);
    else drawArm(e, 0, 11, dx, dy, sleeve);
    // nocked arrow over the hands so shaft, red fletching, and tip glint stay sharp
    if (drawing) drawNockedArrow(strX, by, strX + 9.2, by, 1, 0, p >= 1);
  } else if (e.dir === 'down') {
    const by = 17.6 + p * 0.4 + recoil * 0.7 - settle * 1.2;
    const tipDx = H + 0.6 - bend * 0.7;
    const tipY = by - 2.6 - bend * 1.8;
    const strY = drawing ? tipY - 0.5 - p * 2.4 : tipY + twang;
    const ctrlY = by + 0.8 - bend * 0.3;

    // left (bow) arm reaching down to the grip
    drawArm(e, -4, 11, -1.0, by - 0.5, sleeve);
    // horizontal bow arc pointing straight south toward the camera
    drawBowCurve(-tipDx, tipY, -tipDx * 0.48, ctrlY, 0, by, '#22160f', 3);
    drawBowCurve(0, by, tipDx * 0.48, ctrlY, tipDx, tipY, '#22160f', 3);
    drawBowCurve(-tipDx, tipY, -tipDx * 0.48, ctrlY, 0, by, style.wood, 1);
    drawBowCurve(0, by, tipDx * 0.48, ctrlY, tipDx, tipY, style.wood, 1);
    px(ctx, -2, Math.round(by), style.light);
    px(ctx, 2, Math.round(by), style.light);
    px(ctx, Math.round(-tipDx), Math.round(tipY), style.tip);
    px(ctx, Math.round(tipDx), Math.round(tipY), style.tip);
    rect(ctx, -1, Math.round(by) - 1, 3, 2, style.grip);
    // bowstring curving back toward the chest, crisp over the limb tips
    line(ctx, -tipDx, tipY, 0, strY, '#efe8d2');
    line(ctx, tipDx, tipY, 0, strY, '#efe8d2');
    rect(ctx, -1, Math.round(by) - 1, 2, 2, skin);
    // right (draw) arm pulling string back toward chest, kicking slightly aside on release
    const [dx, dy] = drawing ? [0.6, strY] : shot ? [2.6 - settle * 0.6, 10.8 + settle * 2.4] : [2.5, 13.5];
    drawArm(e, 4, 11, dx, dy, sleeve);
    // nocked arrow pointing straight south over the hands
    if (drawing) drawNockedArrow(0, strY, 0, strY + 8.8, 0, 1, p >= 1);
  } else {
    // facing north: drawn behind the hero, arcing straight north above the head with sleeved elbows at the sides
    const by = -1.8 - recoil * 0.7 + settle * 1.8;
    const tipDx = H + 0.6 - bend * 0.6;
    const tipY = by + 2.8 + bend * 2.1;
    const strY = drawing ? tipY + 0.5 + p * 3.0 : tipY - twang;
    const ctrlY = by - 0.8 + bend * 0.3;

    // sleeved elbows peeking past the torso/backpack (hands are hidden in front of the body)
    drawElbow(-4, 11, -5.0, 8.2 + settle * 1.8, sleeve);
    const drawElbowY = drawing ? 9.2 + p * 2.8 : shot ? 12.2 + settle * 0.6 : 11.4;
    drawElbow(4, 11, 5.4, drawElbowY, sleeve);
    // horizontal bow arc crowning the hero and pointing straight north
    drawBowCurve(-tipDx, tipY, -tipDx * 0.48, ctrlY, 0, by, '#22160f', 3);
    drawBowCurve(0, by, tipDx * 0.48, ctrlY, tipDx, tipY, '#22160f', 3);
    drawBowCurve(-tipDx, tipY, -tipDx * 0.48, ctrlY, 0, by, style.wood, 1);
    drawBowCurve(0, by, tipDx * 0.48, ctrlY, tipDx, tipY, style.wood, 1);
    px(ctx, -2, Math.round(by), style.light);
    px(ctx, 2, Math.round(by), style.light);
    px(ctx, Math.round(-tipDx), Math.round(tipY), style.tip);
    px(ctx, Math.round(tipDx), Math.round(tipY), style.tip);
    rect(ctx, -1, Math.round(by) - 1, 3, 2, style.grip);
    // bowstring & nocked arrow pointing straight north
    line(ctx, -tipDx, tipY, 0, strY, '#efe8d2');
    line(ctx, tipDx, tipY, 0, strY, '#efe8d2');
    if (drawing) drawNockedArrow(0, strY, 0, strY - 9.2, 0, -1, p >= 1);
  }
  ctx.restore();
}

// The shield up: side-on facing east or west, held out at arm's length with the hand on its grip; face-on facing
// north or south, low enough to leave the face clear.
// how far down from the top of the hero the arm holding the shield out runs, side-on
const ARM_Y = 11;
function drawHeldShield(e, x, top) {
  if (e.dir === 'right' || e.dir === 'left') {
    const side = SPR.heldSide.shield;
    const [sx, sy] = side.held;
    ctx.save();
    ctx.translate(x, top);
    ctx.scale(e.dir === 'left' ? -1 : 1, 1);
    // the arm, from the shoulder out to the hand on the shield's grip, at the shoulder's height wherever the shield is
    drawArm(e, 1, ARM_Y + 2, sx - 1, ARM_Y + 2);
    ctx.drawImage(side, sx, sy);
    ctx.restore();
  } else {
    const img = SPR.heldFront.shield;
    ctx.drawImage(img, x - Math.round(img.width / 2) + (e.dir === 'down' ? 4 : -2), top + img.heldY);
  }
}

// The village guards stand watch with an upright spear in one hand and a round Viking shield in the other.
function drawGuardGear(e, x, top, behind) {
  const spear = SPR.heldFront.spear;
  const shield = SPR.heldFront.shield;
  const skin = e.look.skin || PAL.skin;
  if (e.dir === 'down') {
    if (behind) return;
    const sx = x - 5;
    ctx.drawImage(spear, sx - 3, top);
    rect(ctx, sx - 1, top + 13, 2, 2, skin);
    ctx.drawImage(shield, x, top + shield.heldY);
  } else if (e.dir === 'up') {
    if (!behind) return;
    ctx.drawImage(spear, x + 4 - 3, top);
    ctx.drawImage(shield, x - shield.width, top + shield.heldY);
  } else if (behind) {
    const side = SPR.heldSide.shield;
    const [sx, sy] = side.held;
    ctx.save();
    ctx.translate(x, top);
    ctx.scale(e.dir === 'left' ? -1 : 1, 1);
    drawArm(e, 1, ARM_Y + 2, sx - 1, ARM_Y + 2);
    ctx.drawImage(side, sx, sy);
    ctx.restore();
  } else {
    const sx = e.dir === 'right' ? x : x - 1;
    ctx.drawImage(spear, sx - 3, top);
    rect(ctx, sx - 1, top + 13, 2, 2, skin);
  }
}

// Tiny cellular pixel-fire buffer for the held torch: tapered flame that always rises upright regardless of how far
// the stick tilts downward, stepped with its own PRNG so it never affects gameplay randomness.
const TORCH_FIRE_W = 8;
const TORCH_FIRE_H = 14;
const TORCH_RAMP = [
  [184, 44, 18],
  [248, 106, 24],
  [255, 206, 70],
  [255, 248, 204],
];
const torchFire = (() => {
  const heat = new Float32Array(TORCH_FIRE_W * TORCH_FIRE_H);
  const canvas = makeCanvas(TORCH_FIRE_W, TORCH_FIRE_H);
  const g = canvas.getContext('2d');
  const img = g.createImageData(TORCH_FIRE_W, TORCH_FIRE_H);
  const glowC = makeCanvas(16, 16);
  const gg = glowC.getContext('2d');
  const grd = gg.createRadialGradient(8, 8, 0, 8, 8, 8);
  grd.addColorStop(0, 'rgba(255,165,55,0.42)');
  grd.addColorStop(0.5, 'rgba(255,110,28,0.16)');
  grd.addColorStop(1, 'rgba(255,90,20,0)');
  gg.fillStyle = grd;
  gg.fillRect(0, 0, 16, 16);

  let rng = 0x51a7c3d1;
  let lastT = -1;
  const next = () => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return rng / 4294967296;
  };
  const step = (lean) => {
    // narrow hot core at bottom so the rising column naturally tapers into a licking torch tip
    for (let x = 2; x <= 5; x++) {
      const edge = 1 - Math.abs((x - 3.5) / 2.2);
      const v = (0.62 + 0.48 * edge) * (0.72 + 0.38 * next());
      heat[(TORCH_FIRE_H - 1) * TORCH_FIRE_W + x] = v > 1.18 ? 1.18 : v;
    }
    for (let y = 0; y < TORCH_FIRE_H - 1; y++) {
      for (let x = 0; x < TORCH_FIRE_W; x++) {
        const centerDist = Math.abs(x - 3.5) / 3.5;
        const drift = Math.round(-lean * 0.7 + (next() - 0.5) * 1.15);
        const sx = x + drift < 0 ? 0 : x + drift >= TORCH_FIRE_W ? TORCH_FIRE_W - 1 : x + drift;
        const below = heat[(y + 1) * TORCH_FIRE_W + sx];
        // edges cool faster than the center so the silhouette tapers cleanly into a dancing point
        const cool = (0.062 + centerDist * 0.085) * (0.65 + next() * 0.8);
        const nv = below - cool;
        heat[y * TORCH_FIRE_W + x] = nv > 0 ? nv : 0;
      }
    }
    for (let x = 0; x < TORCH_FIRE_W; x++) heat[(TORCH_FIRE_H - 1) * TORCH_FIRE_W + x] *= 0.72;
    const d = img.data;
    for (let i = 0; i < TORCH_FIRE_W * TORCH_FIRE_H; i++) {
      const v = heat[i];
      const o = i * 4;
      if (v < 0.16) {
        d[o + 3] = 0;
        continue;
      }
      const idx = Math.min(TORCH_RAMP.length - 1, Math.floor(((v - 0.16) / 0.8) * TORCH_RAMP.length));
      const [r, gr, b] = TORCH_RAMP[idx];
      d[o] = r;
      d[o + 1] = gr;
      d[o + 2] = b;
      d[o + 3] = v < 0.25 ? 190 : 255;
    }
    g.putImageData(img, 0, 0);
  };
  for (let i = 0; i < 18; i++) step(0);
  return {
    draw(fx, fy, lean = 0, flare = 1) {
      if (state.time - lastT >= 1 / 24 || state.time < lastT) {
        lastT = state.time;
        step(lean);
      }
      const rx = Math.round(fx);
      const ry = Math.round(fy);
      // soft radial warmth around the flame (no hard edge)
      const prevComp = ctx.globalCompositeOperation;
      const prevAlpha = ctx.globalAlpha;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.75 * flare;
      ctx.drawImage(glowC, rx - 8, ry - 11);
      ctx.globalCompositeOperation = prevComp;
      ctx.globalAlpha = prevAlpha;
      // crisp upright tapered cellular flame seated on the torch crown
      const cw = Math.round(TORCH_FIRE_W * (0.85 + 0.12 * flare));
      const ch = Math.round(TORCH_FIRE_H * (0.76 + 0.16 * flare));
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(canvas, rx - (cw >> 1), ry - ch + 3, cw, ch);
      ctx.imageSmoothingEnabled = prevSmooth;
    },
  };
})();

// Grip and torch-crown offsets relative to `(x, top)` for both idle carrying and arm-extended thrusting.
const TORCH_TILT = 0.38;
const TORCH_LEN = 8;
function torchPose(e) {
  const u = torchOut(e);
  const s = e.dir === 'left' || e.dir === 'up' ? -1 : 1;
  const side = e.dir === 'right' || e.dir === 'left';
  if (side) {
    // short natural arm extension (~5 px from shoulder) and torch angling past horizontal to point slightly downward
    const hx = s * (4 + 1.2 * u);
    const hy = 13.8 - 0.5 * u;
    const a = s * (TORCH_TILT + 1.46 * u);
    return { hx, hy, a, fx: hx + Math.sin(a) * TORCH_LEN, fy: hy - Math.cos(a) * TORCH_LEN, u, s, side: true };
  }
  if (e.dir === 'down') {
    // arm stays straight down from the right shoulder (x + 4), extending forward slightly while torch pitches straight down
    const hx = 4;
    const hy = 14.5 + 0.8 * u;
    const pitch = -1.2 + 2.05 * u;
    const dx = (1 - u) * 2.2;
    const dy = Math.sin(pitch) * TORCH_LEN * (0.95 - 0.18 * Math.sin(u * Math.PI));
    return { hx, hy, a: Math.atan2(dx, -dy), fx: hx + dx, fy: hy + dy, u, s, side: false, down: true };
  }
  // facing up (drawn behind the hero): short straight reach at the right shoulder (matches withoutArm), torch pointing
  // straight forward (north) and foreshortening slightly as it pitches downward away from the hero
  const hx = 4.5;
  const hy = 13.5 - 2 * u;
  const a = 0.24 * (1 - u) + 0.08 * u;
  const len = TORCH_LEN * (1 - 0.22 * u);
  return { hx, hy, a, fx: hx + Math.sin(a) * len, fy: hy - Math.cos(a) * len, u, s: 1, side: false, up: true };
}

// World-space tip of the player's lit torch, for ember particles.
export function torchTipWorld(e) {
  const p = torchPose(e);
  return [e.x + p.fx, e.y - 20 + p.fy];
}

// The lit torch in hand: slim shaft gripped low so its upright flame stays clear of the face; always drawn with the
// gripping arm and hand (both idle and thrusting), bobbing gently with footsteps when walking.
function drawHeldTorch(e, x, top) {
  const img = SPR.held.torch[Math.floor(state.time * 7) % 2];
  const p = torchPose(e);
  const bob = !e.thrust && (e.frame === 1 || e.frame === 3) ? 1 : 0;
  const hx = x + p.hx;
  const hy = top + p.hy + bob;
  const fx = x + p.fx;
  const fy = top + p.fy + bob;

  if (p.side) drawArm(e, x, top + 11 + bob, hx, hy);
  else if (p.down) drawArm(e, x + 4, top + 11 + bob, hx, hy - 1);
  else drawArm(e, x + 4, top + 11 + bob, hx, hy);

  if (p.down && p.u > 0.05) {
    // foreshortened forward-down pitch facing south: crisp wooden shaft + wrap head
    const mx = (hx + fx) * 0.5;
    const my = (hy + fy) * 0.5;
    line(ctx, Math.round(hx), Math.round(hy), Math.round(fx), Math.round(fy), PAL.woodDark, 2);
    line(ctx, Math.round(hx), Math.round(hy), Math.round(mx), Math.round(my), PAL.wood, 1);
    rect(ctx, Math.round(fx) - 2, Math.round(fy) - 1, 4, 2, '#cfc2aa');
    rect(ctx, Math.round(fx) - 1, Math.round(fy) - 2, 2, 1, '#ff7820');
  } else if (p.up && p.u > 0.05) {
    // foreshortened forward-north pitch facing up: straight ahead away from the hero, tipping slightly downward
    const mx = (hx + fx) * 0.5;
    const my = (hy + fy) * 0.5;
    line(ctx, Math.round(hx), Math.round(hy), Math.round(fx), Math.round(fy), PAL.woodDark, 2);
    line(ctx, Math.round(hx), Math.round(hy), Math.round(mx), Math.round(my), PAL.wood, 1);
    rect(ctx, Math.round(fx) - 2, Math.round(fy) - 1, 4, 2, '#cfc2aa');
    rect(ctx, Math.round(fx) - 1, Math.round(fy) - 2, 2, 1, '#ff7820');
  } else {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(p.a);
    ctx.drawImage(img, -2, -9);
    ctx.restore();
  }

  // hand wrapping over the torch grip (both idle held and extending)
  rect(ctx, Math.round(hx) - 1, Math.round(hy) - 1, 2, 2, e.look?.skin || PAL.skin);

  // flame rises upright from the crown, leaning gently opposite the thrust
  const lean = p.side ? -p.s * p.u * 0.55 : p.u * 0.15;
  torchFire.draw(fx, fy, lean, 1 + p.u * 0.22);
}

// Hand and rod tip, relative to the sprite's top centre.
const ROD = { right: [5, 13, 16, 1], left: [-5, 13, -16, 1], down: [4, 14, 8, 25], up: [4, 14, 7, -3] };

// (rx, ry) is where the bobber floats on screen; by default measured from the angler's feet.
export function drawFishingLine(e, x, top, rx = x + e.fishing.x - e.x, ry = top + 20 + e.fishing.y - e.y) {
  const f = e.fishing;
  const [hx, hy, tx, ty] = ROD[e.dir];
  line(ctx, x + hx, top + hy, x + tx, top + ty, PAL.woodDark, 2);
  line(ctx, x + hx, top + hy, x + tx, top + ty, PAL.woodLight);
  rodArm(e, x, top);
  const u = Math.min(1, f.t / 0.3);
  const bx = Math.round(x + tx + (rx - x - tx) * u);
  const dip = f.fight
    ? 2 + Math.round(Math.sin(state.time * 45) * 2)
    : f.biting
      ? 1 + Math.round(Math.sin(state.time * 30))
      : Math.round(Math.sin(state.time * 4));
  const by = Math.round(top + ty + (ry - top - ty) * u - Math.sin(u * Math.PI) * 10) + (u === 1 ? dip : 0);
  const mx = (x + tx + bx) / 2;
  const my = (top + ty + by) / 2 + (u === 1 ? 4 : 0);
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * 0.8;
  line(ctx, x + tx, top + ty, Math.round(mx), Math.round(my), '#e8e0c8');
  line(ctx, Math.round(mx), Math.round(my), bx, by - 1, '#e8e0c8');
  ctx.globalAlpha = alpha;
  rect(ctx, bx - 1, by - 2, 2, 1, '#c8322a');
  rect(ctx, bx - 1, by - 1, 2, 1, '#f6e7c1');
}

// Winding up, the rod tips back over the shoulder, farther the longer F is held.
function drawWindup(e, x, top) {
  const [hx, hy, tx, ty] = ROD[e.dir];
  const p = castPower();
  const bx = Math.round(tx + (hx - (tx - hx) * 0.4 - tx) * p);
  const by = Math.round(ty + (hy - 16 - ty) * p);
  line(ctx, x + hx, top + hy, x + bx, top + by, PAL.woodDark, 2);
  line(ctx, x + hx, top + hy, x + bx, top + by, PAL.woodLight);
  rodArm(e, x, top);
}

// The arm holding the rod, from the shoulder to the grip, the hand over the rod: side on the near arm, from in front
// or behind the right.
function rodArm(e, x, top) {
  const [hx, hy] = ROD[e.dir];
  const side = e.dir === 'left' || e.dir === 'right';
  drawArm(e, x + (side ? 0 : 4), top + 11, x + hx, top + hy);
}

// The sleeve, as the hero's own arms are drawn (a coat's, else the tunic's shadow), and the skin of the hand.
const sleeveOf = (e) => (e.look?.coat ? e.look.coat.dark : shade(e.look?.tunic || '#3f6ea8', -0.25));

// While a tool is swung (including facing north when digging), drawing/loosing the bow, or holding the shield up
// side-on, the arm(s) are drawn on their own (drawArm), so the hanging one(s) in the hero's picture are left out.
const bowUp = (e) => !e.chop && !e.guard && (e.nock || e.bowT > 0) && has('bow');
const fishingArm = (e) => !!e.fishing || !!e.windup;
const holdingTorch = (e) => e === player && torchLit() && !e.chop && !e.pour && !e.fishing && !bowUp(e) && !e.guard;
export const armDrawnApart = (e) =>
  (e.chop && (e.dir !== 'up' || e.chop.tool === 'shovel')) ||
  !!e.pour ||
  !!e.thrust ||
  holdingTorch(e) ||
  isPushing(e) ||
  bowUp(e) ||
  fishingArm(e) ||
  (e.guard && (e.dir === 'left' || e.dir === 'right'));

// A 1px crouch into the shovel thrust as the blade drives into the earth and levers the soil loose.
export function digBodyDip(e) {
  if (e.chop?.tool !== 'shovel') return 0;
  const u = e.chop.t / e.chop.len;
  return u >= 0.16 && u <= 0.46 ? 1 : 0;
}

// Whether what the hero is doing takes both arms, from in front or behind: digging facing south, and a drawn bow or a
// push facing either way (js/art/arms.js leaves the other arms swinging).
export const twoHanded = (e) =>
  (e.dir === 'down' && e.chop?.tool === 'shovel') ||
  ((e.dir === 'down' || e.dir === 'up') && (bowUp(e) || isPushing(e)));

// The arm swinging a tool, from the shoulder out to the hand gripping it.
// An arm from the shoulder (x0, y0) to the hand (x1, y1), bending at the elbow if the hand is near (js/art/arms.js).
export function drawArm(e, x0, y0, x1, y1, sleeve = sleeveOf(e)) {
  layArmPath(
    e,
    [
      [x0, y0],
      [x1, y1],
    ],
    sleeve,
  );
}

// The pickaxe side-on, drawn a pixel at a time along the angle `a` it's swung to rather than turning a picture, so it
// stays crisp at every angle: the handle up from just below the hand at (hx, hy), and the thin iron head across its
// top, curving down to a point at either end, all outlined dark as the game's pictures are.
function drawPickaxeSide(hx, hy, a) {
  const [ux, uy] = [Math.sin(a), -Math.cos(a)];
  const [nx, ny] = [-uy, ux];
  const at = (u, n) => [hx + ux * u + nx * n, hy + uy * u + ny * n];
  const [bx, by] = at(-2, 0);
  const [tx, ty] = at(8, 0);
  const head = [-1, 1].map((n) => [at(8.5, n * 2.5), at(7, n * 4.5)]);
  // the outline first, a pixel wider all round, then the wood and iron over it
  line(ctx, bx, by, tx, ty, '#22160f', 4);
  for (const [[mx, my], [qx, qy]] of head) {
    line(ctx, tx, ty, mx, my, '#22160f', 3);
    line(ctx, mx, my, qx, qy, '#22160f', 3);
  }
  line(ctx, bx, by, tx, ty, PAL.wood, 2);
  line(ctx, bx, by, tx, ty, PAL.woodLight);
  for (const [[mx, my], [qx, qy]] of head) {
    line(ctx, tx, ty, mx, my, '#8b8b94');
    line(ctx, mx, my, qx, qy, '#8b8b94');
    px(ctx, Math.round(qx), Math.round(qy), '#c9ccd4');
  }
  px(ctx, Math.round(tx), Math.round(ty), '#56565e');
}

// The shovel, drawn a pixel at a time along `a` (radians from +x, clockwise toward +y) starting at the top grip
// `(gx, gy)`: crossbar handle, wooden shaft, iron socket, and spade blade. `face` draws the broad face-on spade
// (facing south or north); otherwise a slightly dished 3/4 side-view blade. `clipY` clips the blade cleanly at the
// ground plane while it's buried in the soil (`clipAbove` when digging north, where the tip goes upward on screen),
// and `dirt` heaps a clod of dark earth on the blade as it lifts.
function drawShovel(
  gx,
  gy,
  a,
  { face = false, shaftLen = face ? 7.0 : 8.5, bladeScale = 1, clipY = null, clipAbove = false, dirt = false } = {},
) {
  const [ux, uy] = [Math.cos(a), Math.sin(a)];
  // normal pointing downward from the shaft (+n = underside/belly, -n = upper/scoop face)
  const [nx, ny] = [-uy, ux];
  const at = (u, n) => [gx + ux * u + nx * n, gy + uy * u + ny * n];
  const span = (u, n0, n1, color) => {
    const [x0, y0] = at(u, n0);
    const [x1, y1] = at(u, n1);
    line(ctx, x0, y0, x1, y1, color);
  };
  const profile = face
    ? [
        [-2.4, 2.4],
        [-2.4, 2.4],
        [-2.1, 2.1],
        [-1.6, 1.6],
        [-0.9, 0.9],
        [-0.2, 0.2],
      ]
    : [
        [-1.2, 1.9],
        [-1.2, 1.9],
        [-1.0, 1.7],
        [-0.7, 1.3],
        [-0.3, 0.8],
        [-0.1, 0.2],
      ];
  const bladeStart = shaftLen + 1;
  const bladeLen = (profile.length - 1) * bladeScale;
  const [tx, ty] = at(-1.5, 0);
  const [sx, sy] = at(shaftLen, 0);
  const [tipX, tipY] = at(bladeStart + bladeLen, 0);
  const buried = clipY !== null && Math.abs(uy) > 0.15 && (clipAbove ? tipY < clipY - 0.5 : tipY > clipY + 0.5);

  ctx.save();
  if (buried) {
    ctx.beginPath();
    if (clipAbove) ctx.rect(-40, clipY, 80, 80);
    else ctx.rect(-40, -40, 80, clipY + 40);
    ctx.clip();
  }
  // dark outline first: crossbar, shaft, blade, and optional soil mound
  for (const du of [-2.2, -1.5, -0.8]) span(du, -2.1, 2.1, '#22160f');
  line(ctx, tx, ty, sx, sy, '#22160f', 4);
  for (let k = -0.5; k <= profile.length; k += 0.5) {
    const [n0, n1] = profile[Math.max(0, Math.min(profile.length - 1, Math.floor(k)))];
    span(bladeStart + k * bladeScale, n0 - 1, n1 + 1, '#22160f');
  }
  if (dirt) {
    const [dx, dy] = face ? at(bladeStart + 1.8 * bladeScale, 0) : at(bladeStart + 2.0, -1.5);
    ellipse(ctx, dx, dy, 2.5, 1.8, '#22160f');
  }
  // wood handle & grip
  line(ctx, tx, ty, sx, sy, PAL.wood, 2);
  line(ctx, tx, ty, sx, sy, PAL.woodLight);
  span(-1.5, -1.4, 1.4, PAL.woodDark);
  // iron socket & shaded spade blade
  span(shaftLen, -0.8, 0.8, '#56565e');
  span(shaftLen + 0.5, -1.0, 1.0, '#56565e');
  for (let k = 0; k < profile.length; k += 0.5) {
    const [n0, n1] = profile[Math.floor(k)];
    span(bladeStart + k * bladeScale, n0, n1, '#8b8b94');
    // sunlit bevel along upper/left rim, deeper iron shadow on the opposite side
    const [hx, hy] = at(bladeStart + k * bladeScale, n0);
    px(ctx, Math.round(hx), Math.round(hy), k >= 3 ? '#c9ccd4' : '#a4a6ae');
    const [lx, ly] = at(bladeStart + k * bladeScale, n1);
    px(ctx, Math.round(lx), Math.round(ly), '#56565e');
  }
  if (face) {
    const [r0x, r0y] = at(bladeStart, 0);
    const [r1x, r1y] = at(bladeStart + 2 * bladeScale, 0);
    line(ctx, r0x, r0y, r1x, r1y, '#56565e');
  }
  px(ctx, Math.round(tipX), Math.round(tipY), '#c9ccd4');
  // mound of fresh soil riding up on the blade before the toss
  if (dirt) {
    const [dx, dy] = face ? at(bladeStart + 1.8 * bladeScale, 0) : at(bladeStart + 2.0, -1.4);
    ellipse(ctx, dx, dy, 1.9, 1.2, '#6e4729');
    px(ctx, Math.round(dx - 1), Math.round(dy), '#4d301a');
    px(ctx, Math.round(dx + 1), Math.round(dy - 0.5), '#8a5c36');
  }
  ctx.restore();

  // dark earth slit & displaced crumbs right where the blade slices into the ground
  if (buried) {
    const ex = Math.round(gx + ((clipY - gy) / uy) * ux);
    const ey = Math.round(clipY);
    rect(ctx, ex - 2, ey, 5, 1, '#2a1a0e');
    const crumbY = clipAbove ? ey + 1 : ey - 1;
    px(ctx, ex - 3, crumbY, '#6e4729');
    px(ctx, ex + 2, crumbY, '#5a3820');
  }
}

// Keyframes [u, gx, gy, angleRad, shaftLen, bladeScale, ease] for the four beats of digging:
// poise above the spot -> sharp downward plunge into the earth -> pry/lever -> heave scoop & toss -> settle.
// Ease 'in' accelerates into the thrust; 'out' snaps upward into the heave; default is smoothstep.
// Facing south or north the shovel stays pointed straight ahead (south = +pi/2, north = -pi/2), reading through
// vertical plunge, foreshortening as the blade pitches forward to scoop, ground clipping, and the rising soil clod.
const DIG_KEYS = {
  side: [
    [0.0, 3.8, 9.2, 1.04, 8.5, 1.0, 'in'],
    [0.24, 4.4, 12.2, 1.08, 8.5, 1.0, 'smooth'],
    [0.4, 1.4, 14.5, 0.5, 8.5, 1.0, 'out'],
    [0.62, 0.8, 14.6, -0.34, 8.5, 1.0, 'smooth'],
    [0.74, 1.2, 14.2, -0.18, 8.5, 1.0, 'smooth'],
    [1.0, 2.4, 12.4, 0.52, 8.5, 1.0, 'smooth'],
  ],
  down: [
    [0.0, 0.0, 12.2, Math.PI / 2, 6.0, 1.0, 'in'],
    [0.24, 0.0, 15.4, Math.PI / 2, 8.2, 1.0, 'smooth'],
    [0.4, 0.0, 15.8, Math.PI / 2, 7.2, 0.92, 'out'],
    [0.62, 0.0, 12.3, Math.PI / 2, 4.4, 0.72, 'smooth'],
    [0.74, 0.0, 12.4, Math.PI / 2, 4.8, 0.78, 'smooth'],
    [1.0, 0.0, 12.8, Math.PI / 2, 6.2, 0.95, 'smooth'],
  ],
  up: [
    [0.0, 4.8, 9.6, -1.64, 7.0, 1.0, 'in'],
    [0.24, 5.2, 14.4, -1.62, 7.4, 1.0, 'smooth'],
    [0.4, 5.0, 15.0, -1.64, 6.6, 0.92, 'out'],
    [0.62, 4.2, 8.2, -1.68, 7.2, 0.85, 'smooth'],
    [0.74, 4.3, 9.0, -1.66, 7.0, 0.9, 'smooth'],
    [1.0, 4.6, 11.0, -1.64, 6.6, 0.95, 'smooth'],
  ],
};

function digPose(keys, u) {
  for (let i = 0; i < keys.length - 1; i++) {
    const [u0, x0, y0, a0, s0, b0, ease] = keys[i];
    const [u1, x1, y1, a1, s1, b1] = keys[i + 1];
    if (u <= u1 || i === keys.length - 2) {
      const t = Math.max(0, Math.min(1, (u - u0) / (u1 - u0)));
      const k = ease === 'in' ? t * t : ease === 'out' ? 1 - (1 - t) * (1 - t) : smoothstep(t);
      return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, a0 + (a1 - a0) * k, s0 + (s1 - s0) * k, b0 + (b1 - b0) * k];
    }
  }
  const [, x, y, a, s, b] = keys[keys.length - 1];
  return [x, y, a, s, b];
}

function drawShovelDig(e, x, top) {
  const u = Math.min(1, e.chop.t / e.chop.len);
  const dip = digBodyDip(e);
  const skin = e.look?.skin || PAL.skin;
  const sleeve = sleeveOf(e);
  const farSleeve = shade(sleeve, -0.18);
  const clipActive = u >= 0.14 && u <= 0.48;
  const dirt = u >= 0.38 && u < DIG_HIT && !e.chop.till?.miss;

  ctx.save();
  ctx.translate(x, top);
  if (e.dir === 'left' || e.dir === 'right') {
    if (e.dir === 'left') ctx.scale(-1, 1);
    const [gx, gy, a, shaftLen, bladeScale] = digPose(DIG_KEYS.side, u);
    const [fx, fy] = [gx + Math.cos(a) * 3.8, gy + Math.sin(a) * 3.8];
    // far arm behind the shaft reaching to the lower grip, then the shovel, then the gripping fingers & near arm
    drawArm(e, 2, 11 + dip, fx, fy, farSleeve);
    drawShovel(gx, gy, a, { face: false, shaftLen, bladeScale, clipY: clipActive ? 20.5 : null, dirt });
    rect(ctx, Math.round(fx) - 1, Math.round(fy) - 1, 2, 2, skin);
    drawArm(e, 0, 11 + dip, gx, gy, sleeve);
  } else if (e.dir === 'down') {
    const [gx, gy, a, shaftLen, bladeScale] = digPose(DIG_KEYS.down, u);
    const mid = Math.min(3.6, shaftLen * 0.65);
    const [fx, fy] = [gx + Math.cos(a) * mid, gy + Math.sin(a) * mid];
    // left hand on the top grip, right hand lower down the shaft, shovel pointing straight south ahead of the boots
    drawShovel(gx, gy, a, { face: true, shaftLen, bladeScale, clipY: clipActive ? 27.5 : null, dirt });
    drawArm(e, -4, 11 + dip, gx - 0.5, gy, sleeve);
    drawArm(e, 4, 11 + dip, fx + 0.5, fy, sleeve);
  } else {
    // facing north: drawn behind the hero, pointing straight north into the garden tile ahead
    const [gx, gy, a, shaftLen, bladeScale] = digPose(DIG_KEYS.up, u);
    const [fx, fy] = [gx + Math.cos(a) * 3.5, gy + Math.sin(a) * 3.5];
    drawShovel(gx, gy, a, {
      face: true,
      shaftLen,
      bladeScale,
      clipY: clipActive ? 3.5 : null,
      clipAbove: true,
      dirt,
    });
    drawArm(e, 4, 11 + dip, fx, fy, sleeve);
  }
  ctx.restore();
}

// The swing: the arm, reaching ARM_REACH px from the shoulder (SWING_SHOULDER, from the top middle of the hero),
// goes from up and back over the head (ARM_UP, in radians from straight up) round to out ahead (ARM_DOWN), and the
// tool is gripped in the fist square to it: raised, it hangs back down behind the hero; in the blow it stands up
// from the outstretched arm. The fist is drawn over the handle. Facing north the arm is hidden behind the body.
const SWING_SHOULDER = { side: [0, 12], front: [3, 11] };
const ARM_REACH = 3;
const ARM_UP = -0.6;
const ARM_DOWN = 2.8;

function drawSwing(e, x, top) {
  const tool = e.chop.tool || 'axe';
  if (tool === 'shovel') return drawShovelDig(e, x, top);
  const s = swingPose(e.chop.t, e.chop.len);
  const img = ((e.dir === 'up' || e.dir === 'down') && SPR.heldFront[tool]) || SPR.held[tool];
  const side = e.dir === 'left' ? -1 : 1;
  ctx.save();
  if (e.dir === 'up' || e.dir === 'down') {
    const [sx, sy] = SWING_SHOULDER.front;
    const [hx, hy] = [x + 4, Math.round(top + sy + s * 3)];
    if (e.dir === 'down') drawArm(e, x + sx, top + sy, hx, hy);
    ctx.translate(hx, hy);
    ctx.scale(1, e.dir === 'down' ? -s * 0.9 : 1 - (s + 1) * 0.3);
  } else {
    const arm = ARM_UP + ((s + 1) / 2) * (ARM_DOWN - ARM_UP);
    const a = arm - Math.PI / 2;
    const [sx, sy] = SWING_SHOULDER.side;
    const [hx, hy] = [sx + Math.sin(arm) * ARM_REACH, sy - Math.cos(arm) * ARM_REACH];
    ctx.translate(x, top);
    ctx.scale(side, 1);
    if (tool === 'pickaxe') drawPickaxeSide(hx, hy, a);
    else {
      ctx.save();
      ctx.translate(Math.round(hx), Math.round(hy));
      ctx.rotate(a);
      ctx.drawImage(img, -(img.hx ?? 4), 2 - img.height);
      ctx.restore();
    }
    drawArm(e, sx, sy, hx, hy);
    ctx.restore();
    return;
  }
  ctx.drawImage(img, -(img.hx ?? 4), 2 - img.height);
  ctx.restore();
}

// The smith faces the player across the anvil: the hammer rises over his shoulder and drops on each clang.
export function drawSmithHammer(e, x, top) {
  const c = e.craft;
  if (!c || !c.atAnvil) return;
  const r = c.next - c.t;
  const a = Math.max(0, Math.min(1, r > 0.25 ? (0.45 - r) / 0.2 : r > 0.1 ? 1 : r / 0.1));
  const hx = x + 4;
  const hy = Math.round(top + 15 - a * 9);
  const kx = Math.round(x + 3 + a * 2);
  const ky = Math.round(hy + 4 - a * 10);
  rect(ctx, x + 4, top + 11, 1, 5, '#22160f');
  line(ctx, x + 4, top + 11, hx, hy, '#22160f', 3);
  line(ctx, x + 4, top + 11, hx, hy, shade(e.look.tunic, -0.25));
  line(ctx, hx, hy, kx, ky, PAL.woodDark, 2);
  rect(ctx, kx - 3, ky - 2, 7, 4, '#22160f');
  rect(ctx, kx - 2, ky - 1, 5, 2, '#8b8b94');
  rect(ctx, kx - 2, ky - 1, 5, 1, '#c9ccd4');
  rect(ctx, hx - 1, hy - 1, 2, 2, e.look.skin || PAL.skin);
}
