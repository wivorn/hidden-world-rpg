// Everything placed in the world (trees, rocks, buildings, props), and the villagers with their homes and lines.

import {
  BAY,
  CLEARING,
  FIRE_POOL,
  GROTTO,
  HAWK,
  ISLANDS,
  MAP_H,
  MAP_W,
  NURSERY_AT,
  NURSERY_PEN,
  OX,
  OY,
  ROOMS,
  ROOST_AT,
  ROWS,
  RUIN_ORDER,
  SKY_ISLE,
  SKY_MAZE,
  SPR,
  T,
  TILE,
  TOR_AT,
  VOLCANO,
  caveSpot,
  dragons,
  fireSpot,
  grottoSpot,
  hash,
  inNurserySite,
  inRoostSite,
  isLand,
  isMurk,
  isReef,
  isle,
  lt,
  merchantNews,
  mulberry32,
  placeMountain,
  roomSpot,
  sandSpot,
  setTile,
  tileAt,
  vnoise,
} from '../game.js';

export const objects = [];

// Every object has an id from what it is and where it was put (`pine@4532,2896`), so an object has the same id in
// every copy of the world, whatever order things were added in: the host's and a guest's in co-op, or the game before
// and after loading a save. The world is built the same way every time, and a system that adds objects (building,
// the festival) adds the same ones in the same places. Two of the same kind in one spot get `#2`. Something that moves
// about and is made again where it ended up comes with an id of its own instead: a grown dragon's is `dragon#0` for
// the first dragon. Add and remove objects with these, never with objects.push, so the ids stay right.
export const objectById = new Map();

export function addObject(o) {
  const at = o.id ?? `${o.key}@${Math.round(o.x)},${Math.round(o.y)}`;
  let id = at;
  for (let n = 2; objectById.has(id); n++) id = `${at}#${n}`;
  o.id = id;
  objectById.set(id, o);
  objects.push(o);
  return o;
}

export function removeObject(o) {
  const i = objects.indexOf(o);
  if (i < 0) return;
  objects.splice(i, 1);
  objectById.delete(o.id);
}

// a grown dragon's object, wherever it has flown (see above)
export const dragonObjectId = (d) => `dragon#${dragons.indexOf(d)}`;
// Tiles taken by something placed, so trees don't grow through it.
export const occ = new Uint8Array(MAP_W * MAP_H);
const occAt = (x, y) => (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H ? occ[y * MAP_W + x] : 1);

export function addAbs(key, tx, ty) {
  const o = {
    key,
    x: Math.round(tx * TILE),
    y: Math.round(ty * TILE),
    phase: hash(Math.round(tx * 10), Math.round(ty * 10), 99) * 10,
  };
  addObject(o);
  const s = SPR[key];
  const img = s.img || s.frames[0];
  const big = img.width >= 40;
  const w = big ? img.width : (s.foot?.w ?? 8);
  const h = big ? img.height : 8;
  const m = big ? 1 : 0;
  for (let y = Math.floor((o.y - h) / TILE); y <= Math.floor((o.y - 1) / TILE) + m; y++) {
    for (let x = Math.floor((o.x - w / 2) / TILE) - m; x <= Math.floor((o.x + w / 2 - 1) / TILE) + m; x++) {
      if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) occ[y * MAP_W + x] = 1;
    }
  }
  return o;
}

const addObj = (key, tx, ty) => addAbs(key, tx + OX, ty + OY);
// A trader's house and stall, placed so the counter's middle lands on (sx, sy).
const shopAt = (key, sx, sy, room) => {
  addObj(key, sx - SPR[key].stall / TILE, sy).room = room;
};
// The board by a shop that lists what's made there; `shop` keys into SHOPS.
const signBy = (shop, x, y) => {
  addObj('shopSign', x, y).shop = shop;
};

export const SOIL = {
  snowPine: [T.SNOW, T.ROCK],
  palm: [T.SAND, T.GRASS, T.JUNGLE],
  fern: [T.GRASS, T.SAND, T.JUNGLE],
  jungleTree: [T.JUNGLE],
  deadTree: [T.ASH],
  boulderDark: [T.ASH],
  boulderSnow: [T.SNOW, T.ROCK],
  iceCrystal: [T.SNOW, T.ICE],
  boulder: [T.ROCK, T.GRASS],
  stone: [T.GRASS, T.SAND, T.ROCK, T.SNOW],
  bananaTree: [T.JUNGLE, T.GRASS, T.SAND],
  orangeTree: [T.GRASS, T.JUNGLE],
  lemonTree: [T.GRASS, T.JUNGLE],
  splitTree: [T.GRASS, T.ROCK],
  cactus: [T.SAND],
  cactusTall: [T.SAND],
  barrelCactus: [T.SAND],
  mangrove: [T.MUD],
  deadSnag: [T.MUD],
  reeds: [T.MUD],
};
let homes = [];

// Puts a tree (or the like) at absolute tile coords if the ground suits it and nothing's in the way.
export function plant(key, x, y) {
  const tx = Math.floor(x);
  const ty = Math.floor(y - 0.01);
  const soil = SOIL[key] || [T.GRASS];
  for (let dy = -2; dy <= 0; dy++)
    for (let dx = -1; dx <= 1; dx++) if (!soil.includes(tileAt(tx + dx, ty + dy))) return null;
  if (occAt(tx, ty) || occAt(tx, ty - 1)) return null;
  if (homes.some(([hx, hy]) => Math.hypot(hx - x, hy - y) < 2.75)) return null;
  return addAbs(key, x, y);
}
const plantL = (key, x, y) => plant(key, x + OX, y + OY);

// Trees on a jittered grid over a box of absolute tiles, clumped by noise; `inside` gets local village coords.
export function woods(x0, y0, x1, y1, step, seed, density, pick, inside = () => true) {
  const rng = mulberry32(seed);
  for (let gy = y0; gy < y1; gy += step) {
    for (let gx = x0; gx < x1; gx += step) {
      const x = gx + rng() * step;
      const y = gy + rng() * step;
      const r = rng();
      if (vnoise(x, y, 5, seed) > density || !inside(x - OX, y - OY)) continue;
      plant(pick(r, x, y), x, y);
    }
  }
}
const woodsL = (x0, y0, x1, y1, ...rest) => woods(x0 + OX, y0 + OY, x1 + OX, y1 + OY, ...rest);
const mixed = (r) => (r < 0.4 ? 'pine' : r < 0.75 ? 'pine2' : 'oak');
const evergreen = (r) => (r < 0.5 ? 'pine' : r < 0.92 ? 'pine2' : 'oak');
const ORCHARD = ['appleTree', 'pearTree', 'cherryTree', 'plumTree', 'peachTree'];
// Up to `n` of `keys`, taking turns, planted a little apart on open ground within a few tiles of (cx, cy).
function grove(keys, cx, cy, n, seed) {
  const rng = mulberry32(seed);
  const put = [];
  for (let i = 0; i < 120 && put.length < n; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * 5.5;
    const [x, y] = [cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7];
    if (put.some(([px, py]) => Math.hypot(px - x, py - y) < 2.6)) continue;
    if (plant(keys[put.length % keys.length], x, y)) put.push([x, y]);
  }
}

// `pick`, but with `odds` of one of `fruits` instead.
const fruity = (pick, fruits, odds) => (r, x, y) =>
  r >= 1 - odds
    ? fruits[Math.floor(((r - 1 + odds) / odds) * fruits.length) % fruits.length]
    : pick(r / (1 - odds), x, y);

export const VILLAGE_NPCS = [
  {
    look: 'chief',
    x: 78,
    y: 42.6,
    roam: 1.5,
    lines: [
      'Welcome to Numina, {name}.',
      'Every island hides a story. Go and find them.',
      'Our smith can make you all kinds of tools. Pay him a visit.',
      'The great hall is always open to you.',
      'Behind the hall the mountains rise ledge on ledge. Climb the rock from one to the next, all the way up to the snow.',
    ],
    nightLines: [
      'Still about, {name}? The fire in the great hall burns all night.',
      'Look at those stars. Our ancestors steered their ships by them.',
      'Night is for the old stories. Sit a while.',
      'Rest well tonight. The islands will still be waiting in the morning.',
    ],
  },
  {
    look: 'smith',
    x: 61.6,
    y: 59,
    roam: 1,
    lines: [
      "You don't need me for everything, {lad}. Some things you can craft yourself: press C and put a few bits together.{set:craftTold}",
      'I can make all kinds of tools for you. Just ask!',
      'Mind the sparks, {lad}!',
      "Those woods won't chop themselves. Bring me wood and stone and I'll make you more tools.",
      'Hot iron waits for no one.',
      'The best timber grows in the forest, out past the west gate.',
    ],
    nightLines: [
      "You don't need me for everything, {lad}. Some things you can craft yourself: press C and put a few bits together.{set:craftTold}",
      'The forge is banked for the night, but I can still make you something. Just ask.',
      'Late one, {lad}. Even hot iron has to cool some time.',
      'Best light in the village, these coals.',
      "Heading out in the dark? Bring me 1 wood and 1 wool and I'll make you a torch.",
    ],
  },
  {
    look: 'baker',
    x: 69.5,
    y: 68.6,
    job: { station: [67, 68.6], face: 'left', prop: 'oven' },
    lines: [
      'Fresh bread! Still warm.',
      'I bake rye loaves, honey cakes and berry pies.',
      "Bring me apples and a sheaf of wheat and I'll bake you a pie. Cherries, plums and lemons too!",
      "Grow me some wheat and I'll bake it into bread, buns or honey cake.",
      'Mind the oven, dear. It bites!',
      'The best berries grow on the bushes in the forest.',
    ],
    nightLines: [
      "The oven's still warm. I'm setting the dough for the morning.",
      'Up late, dear? The first loaves come out at dawn.',
      'Night baking is the best baking. Nobody pinching the buns.',
      'Mind the oven in the dark, dear. It still bites!',
    ],
  },
  {
    look: 'weaver',
    x: 72,
    y: 51.9,
    job: { station: [74.3, 51.9], face: 'right', prop: 'loom' },
    lines: [
      'Wool in, cloth out. Clack, clack!',
      'I can weave you linen or wool, in any colour you like.',
      "The shepherd's sheep give me the softest wool.",
    ],
    nightLines: [
      "Weaving by firelight. My eyes aren't what they were.",
      'One more row, then bed. ...I said that an hour ago.',
      'The sheep are all asleep. Lucky things.',
    ],
  },
  {
    look: 'seamstress',
    x: 84.5,
    y: 51.9,
    job: { station: [81.7, 51.9], face: 'left', prop: 'dressForm' },
    lines: [
      'Every stitch by hand, dear.',
      'I can sew you a tunic, a dress or a warm cloak.',
      "Hold still, I'm measuring you with my eyes.",
      'Going up the mountain pass? Take a warm cloak, it snows up there all year.',
    ],
    nightLines: [
      "Can't see my stitches in this light! I'll finish in the morning.",
      'A warm cloak is just the thing on a chilly night, dear.',
      "Out late? Mind you don't snag your sleeve in the dark.",
    ],
  },
  {
    look: 'tanner',
    x: 60.5,
    y: 63.6,
    job: { station: [62.1, 63.7], face: 'right', prop: 'hideFrame' },
    lines: [
      "Don't mind the smell. That's good leather, that is.",
      "Pack filling up? Bring me two hides and I'll make you a tool belt with pouches.",
      "A hide sits weeks in the vat before it's ready.",
      'After work I soak in the hot spring, up the east stairs. Best cure for aching bones.',
      "Off up the mountain? Six hides, four strings and two lengths of wood, and I'll make you a tent to camp in.",
    ],
    nightLines: [
      'Hides dry slower at night. Patience.',
      "A soak in the hot spring under the stars. That's the life.",
      'Still after a tool belt? Two hides, day or night.',
      'Far from your bed at this hour? Pitch one of my tents and sleep till dawn.',
    ],
  },
  {
    look: 'kid',
    x: 82.5,
    y: 61.3,
    roam: 1.5,
    lines: [
      'I wish I had a dragon!',
      "Wanna race? I'm the fastest in the village!",
      'The old hermit says there are dragon eggs out at sea!',
      "I swam in the hot spring! It's like a big warm bath!",
    ],
    nightLines: [
      "I'm not tired! ...*yawn*",
      'Five more minutes! I only just got inside!',
      'Do dragons sleep at night? I bet they fly about!',
      'Tell Mom I am almost asleep... right after I tell you about the frogs!',
    ],
  },
  {
    look: 'girl',
    x: 86.5,
    y: 64.3,
    roam: 3,
    lines: [
      'Lovely day for flying.',
      'I counted forty clouds this morning.',
      'Do you think dragons dream?',
      'Have you seen the waterfall? It comes all the way down from the mountains.',
    ],
    nightLines: [
      'Look at all the stars! I got to a hundred and lost my place.',
      'Do you think dragons dream?',
      'The moon looks close enough to fly to.',
      'I love the night. The sky goes on forever.',
    ],
  },
  {
    look: 'archer',
    x: 97,
    y: 78.5,
    fixed: 'up',
    lines: [
      "Shh... I'm aiming.",
      "I can hit a herring's eye at fifty paces.",
      "Mind the targets. And don't you dare take an axe to them.",
      "Get yourself a bow and I'll set you a few challenges.",
      'Deer graze in the western forest. Shoot from a distance, they spook easily.',
    ],
    nightLines: [
      "Too dark to aim properly. I'm practising by ear.",
      "Hear that thunk? That's a hit. You learn the sound.",
      "Careful on the range at night. I can't see where you're standing.",
    ],
  },
  {
    look: 'guard',
    x: 75.6,
    y: 94.6,
    fixed: 'down',
    lines: [
      'Stay close to the village.',
      'The cliffs are steep. Mind your step.',
      'All quiet at the southern gate.',
      "Keep to the trail in the forest. It's easy to get lost in there.",
      'Wild boar in the south woods. Leave them be, or bring a shield.',
    ],
    nightLines: [
      'Quiet night at the southern gate. Just how I like it.',
      "Don't wander far in the dark. The cliffs are steep.",
      'Going into the forest at night? Take a torch.',
      "Wolves howl up in the mountains at night. That's what the wall is for.",
    ],
  },
  {
    look: 'villager',
    x: 118.8,
    y: 58.6,
    roam: 1.2,
    lines: [
      'Give my sheep a pat, they love it.',
      'I count them every night. Puts me right to sleep.',
      'Their wool goes to the weaver for her cloth.',
    ],
    nightLines: [
      'Shh! The sheep are sleeping.',
      'Counting sheep... forty-one, forty-two... *yawn*',
      "Night's when the wolves get ideas. I keep one eye open.",
    ],
  },
  {
    look: 'fisher',
    x: 80,
    y: 99.5,
    roam: 2,
    lines: [
      "She's yours to sail. Fair winds!",
      () => merchantNews(),
      'Hold Shift for full sail!',
      'The deep water is where the big fish hide.',
      "Sail north-east and you'll find an old hermit.",
      () => merchantNews(),
      'Due north a volcano smokes day and night. Far to the north-west lies a frozen isle.',
      "South-east, a long way out, there's a jungle isle with palms as tall as masts.",
      'Little skerries dot the open sea. Old sailors stashed their loot on them, so the story goes.',
      "Mind the black sails out on the open sea. Pirates! Keep a bow handy, and don't let them get close.",
    ],
    nightLines: [
      'A calm night on the water. Just you and the stars.',
      () => merchantNews(),
      "Sailing in the dark? Keep the village fires behind you and you'll find your way home.",
      "Fish don't mind the dark. Cast away, if you've the patience.",
    ],
  },
];

const HERMIT = isle('hermit');
export const NPCS = [
  ...VILLAGE_NPCS.map((n) => ({
    ...n,
    x: n.x + OX,
    y: n.y + OY,
    job: n.job && { ...n.job, station: [n.job.station[0] + OX, n.job.station[1] + OY] },
  })),
  {
    look: 'hermit',
    x: HERMIT.x - 1,
    y: HERMIT.y + 1.4,
    roam: 2.5,
    lines: [
      'Sail south-west to the ancient ruin. A dragon egg sleeps beneath its stones.',
      'The egg rises only at night, when the rune stones wake.',
      'The broken walls of the ruin remember the order of the stones.',
      'Reefs ring the ruin. In from the east, round by the north.',
      'A dragon egg hatches only in the lava at the heart of the fire mountain. A cave climbs up to it.',
    ],
    nightLines: [
      'Few sail this far out... and fewer still by night.',
      'The rune stones of the ruin are waking now. Can you feel it?',
      "Touch all nine stones in order. The walls remember the start; a sailor's note on the skerries has the rest.",
      'Reefs ring the ruin. In from the east, round by the north.',
      'A dragon egg hatches only in the lava at the heart of the fire mountain. A cave climbs up to it.',
    ],
  },
  {
    look: 'mom',
    ...xy(roomSpot(ROOMS.home, 5.8, 2.4)),
    roam: 1.2,
    stays: true,
    lines: [
      "Your backpack and your father's old tool belt are by your bed. Take them both!{set:momBag}",
      "Don't forget your backpack when you go out!{set:momBag}",
      "Hungry? Just ask, and I'll put the stew on.",
    ],
    nightLines: [
      'Your backpack and tool belt are by your bed, sweetheart.{set:momBag}',
      "It's dark out! Adventures can wait for the morning.",
      "There's stew keeping warm by the fire.",
    ],
  },
  // the merchant waits out of the world until the game starts and he's put ashore by his ship
  {
    look: 'merchant',
    x: MAP_W - 4,
    y: ROWS - 2,
    fixed: 'left',
    lines: [
      'Silver for fish, silver for wool! Ottar buys it all!',
      "I've sailed all of Numina. This bay suits me best.",
      'Mind the gangplank, friend.',
    ],
    nightLines: [
      'Late trade? Ottar never sleeps!',
      'Silver for fish, silver for wool, night or day!',
      "Mind the gangplank, friend. It's slippery in the dark.",
    ],
  },
  // after the merchant, so the villagers in old saves keep their places
  {
    look: 'carpenter',
    x: 94 + OX,
    y: 67.5 + OY,
    job: { station: [92.1 + OX, 67.9 + OY], face: 'left', prop: 'workbench' },
    lines: [
      'Measure twice, cut once.',
      "Got a bow, {lad}? Bring it here and I'll make it shoot farther.",
      'Good yew makes a good longbow. Good horn makes a better one.',
      'Every plank in this village went over my bench.',
    ],
    nightLines: [
      "Can't saw straight in the dark. I'll whittle a little instead.",
      "Still need that bow seen to? I'm not too tired for that.",
      'Sawdust in my beard again. Ah well.',
    ],
  },
  {
    look: 'gardener',
    x: 91.4 + OX,
    y: 57 + OY,
    job: { station: [89 + OX, 57.6 + OY], face: 'left', prop: 'planter' },
    lines: [
      'Seeds! Carrots, potatoes, turnips, cabbages, wheat. Plant them and watch them come up.',
      "Wheat for the baker, {lad}! She'll bake whatever you grow.",
      'Dig a patch with a shovel, {lad}, out in the fields by the scarecrows. The smith makes shovels.',
      'Water your patch once a day and it grows a little each time.',
      'Eat a fruit and keep the pips. They grow too, you know.',
    ],
    nightLines: [
      'The seeds sleep in the dark, same as us.',
      "A drop of water before bed, and they'll be taller by morning.",
      'Still up, {lad}? I can sell you seeds by moonlight.',
    ],
  },
  {
    look: 'guard',
    x: 81.4 + OX,
    y: 94.6 + OY,
    fixed: 'down',
    lines: [
      'Two of us on the gate now. Nothing slips past.',
      'Fair winds if you are heading for the harbour, {name}.',
      'Keep your shield up if a boar charges.',
      'All clear down to the water.',
    ],
    nightLines: [
      'Torches lit, gate held. Quiet watch tonight.',
      'Out past the palisade after dark? Take a torch, {name}.',
      'The sea looks black as pitch from here.',
      'We take turns keeping an eye on the shore.',
    ],
  },
  {
    look: 'sailor',
    ...xy(roomSpot(ROOMS.fisherHouse, 4.6, 3.6)),
    roam: 1.2,
    stays: true,
    lines: [
      'My knees gave up the sea before my heart did. Still chart the winds from here, though.',
      'My daughter has her head in the clouds all day. Takes after me, only she looks up instead of out to sea.',
      'I hauled iron back from the volcano isle in my day. Hot enough to blister your boots!',
      "If that little dog Fred tracked mud in here again, I'll have words with him.",
      'Watch the reefs to the south-west if you sail out, {name}. Every skerry hides a story.',
    ],
    nightLines: [
      'Glad to have the lass home before the fog rolls in.',
      'At night I still steer by the stars, even from my own hearth.',
      'The sea calls louder after dark. Keep a lantern handy if you sail, {name}.',
      "She's already dreaming of clouds again, and Fred's hogging the rug.",
    ],
  },
  {
    look: 'shepherdWife',
    ...xy(roomSpot(ROOMS.shepherdHouse, 3.5, 3.6)),
    roam: 1.2,
    stays: true,
    lines: [
      'Carding wool keeps the hands busy. Once it is soft, it goes straight to the weaver.',
      "Have you seen my boy out in the square? Fastest pair of heels in Numina, and never where he's told!",
      'My husband says he counts the sheep to sleep, though I think the sheep herd him.',
      'There is always a slice of apple pie cooling if you drop by, {name}.',
      "If you're heading up the mountain pass, wrap up warm, dear.",
    ],
    nightLines: [
      "He swears he's not tired, and then yawns big enough to swallow a turnip.",
      'Husband in from the pen, boy in from the square — that is my favourite hour of the day.',
      'The hearth is warm and the wool basket can wait till morning.',
      'Out so late, {name}? Tell your Mum I said hello!',
    ],
  },
  {
    look: 'woodcutter',
    ...xy(roomSpot(ROOMS.woodcutterHut, 3.2, 2.8)),
    roam: 1.1,
    stays: true,
    lines: [
      'A visitor this deep in the woods? Pull up a stool, {name}.',
      'I fell deadfall and stack timber for the carpenter and the smith. Quiet work, good company in the pines.',
      'Deer come out to the clearing at dawn, and wild berries grow thick along the trails.',
      'Mind the wild boar in the south woods. Give them room, or carry a sturdy shield.',
      'A scruffy little dog tore right through my woodpile chasing a squirrel not long ago!',
    ],
    nightLines: [
      'The woods get pitch-black past the clearing. Keep a torch lit if you walk back, {name}.',
      'Wolves sing up on the ridge at night, but they leave an old woodcutter be.',
      'Nothing beats pine logs crackling on the hearth after a long day with the axe.',
      'Stay by the fire a moment before heading back to the village.',
    ],
  },
  {
    look: 'skald',
    ...xy(roomSpot(ROOMS.chiefHouse, 4.2, 3.5)),
    roam: 1.2,
    stays: true,
    lines: [
      'Welcome, {name}. Every thread on these walls remembers a tale of Numina.',
      'The old songs say dragons once nested in the high peaks and rode the winds above the clouds.',
      'My husband stands outside the great hall all day keeping watch. Someone has to keep the hearth lit for him.',
      'Each season turns the islands anew — listen to the wind and you can hear the festivals coming.',
      'A young Viking with curious eyes? The sagas always begin with someone like you.',
    ],
    nightLines: [
      'Evening, {name}. Night is the proper time for old songs and quiet embers.',
      'At last I coaxed the Chief in out of the night air.',
      'Look up when you step outside — our ancestors read whole voyages in those stars.',
      'Rest well tonight, {name}. Tomorrow will have its own verse to write.',
    ],
  },
  {
    look: 'watchman',
    ...xy(roomSpot(ROOMS.guardHouse, 4.4, 3.4)),
    roam: 1.1,
    stays: true,
    lines: [
      'Off shift till dawn! The lads at the southern gate have the watch for now.',
      'Feels good to set the helmet down for a few hours. Iron gets heavy by noon.',
      'Keep an eye out past the bay — we spotted black pirate sails on the horizon last week.',
      'Two beds, three guards, and one pot of rations. That is the watchman life.',
      'Wild boars by the south woods and wolves up the mountain — never a dull patrol.',
    ],
    nightLines: [
      'Catching my breath before I relieve the gate watch at first light.',
      'All quiet from the palisade so far — if the horn blew, you would hear it across the bay.',
      'Take a torch if you go wandering in the dark, {name}. Even guards trip over roots.',
      'My mates at the gate have the torches burning bright tonight.',
    ],
  },
];
// Where the merchant's ship ties up in the bay, east of the longship, and where he stands on the beach beside it.
export const MERCHANT_DOCK = { x: 93 + OX, y: 106.2 + OY };
export const MERCHANT_STAND = { x: 96.4 + OX, y: 104.4 + OY };

function xy(p) {
  return { x: p[0], y: p[1] };
}

// Sheep wander inside the pen's fences, but they start out scattered round it.
// Everything inside the fence lines; a sheep is in once its feet are past the south rail's collider.
export const PEN = {
  x0: (111.25 + OX) * TILE,
  y0: (52 + OY) * TILE,
  x1: (120.25 + OX) * TILE,
  y1: (56.75 + OY) * TILE,
};
export const SHEEP = [
  [122, 54],
  [117.5, 59.8],
  [108.5, 58.2],
  [122.5, 57.8],
].map(([x, y]) => ({ x: x + OX, y: y + OY }));
// The broken stretch of the pen's south fence the sheep got out through.
export const PEN_GAP = [115];

export const PLAZA = { x: 78.5 + OX, y: 64 + OY };
export const PLAYER_START = xy(roomSpot(ROOMS.home, 3.5, 4.2));

export function placeObjects() {
  // the great hall on the shelf under the mountains
  addObj('hall', 78, 41).room = 'hall';
  addObj('torch', 76, 41.9);
  addObj('torch', 80, 41.9);
  addObj('bannerRed', 71, 42.6);
  addObj('bannerRed', 85, 42.6);
  addObj('bushPink', 69.7, 41.4);
  addObj('bushYellow', 86.3, 41.4);

  // the crafts quarter on the west road: forge and tannery
  addObj('forge', 58.5, 58).room = 'smithy';
  addObj('anvil', 61.6, 59.6);
  addObj('barrel', 64.2, 58.6);
  signBy('smith', 65.6, 58.6);
  shopAt('shopTanner', 60.5, 64.6, 'tannery');
  addObj('hideFrame', 63.5, 63.9);
  addObj('vat', 62.9, 66.3);
  signBy('tanner', 64.6, 65.4);

  // the market round the square: each trader lives in the house behind their stall
  shopAt('shopWeaver', 72, 52.9, 'weaverHouse');
  addObj('loom', 75.6, 52.2);
  signBy('weaver', 73.9, 53.9);
  shopAt('shopSeamstress', 84.5, 52.9, 'seamstressHouse');
  addObj('dressForm', 80.9, 52.1);
  signBy('seamstress', 83.1, 53.9);
  shopAt('shopBaker', 69.5, 69.6, 'bakery');
  addObj('oven', 65.6, 68.9);
  signBy('baker', 67.2, 70.7);
  // the carpenter's, out in the open south-east of the square
  shopAt('shopCarpenter', 94, 68.5, 'workshop');
  addObj('workbench', 90.4, 68.4);
  addObj('logPile', 89.4, 70.6);
  signBy('carpenter', 92.3, 70.2);
  // the gardener's seed shop, east of the square
  shopAt('shopGardener', 91.4, 58, 'cottage');
  addObj('planter', 87.4, 58.2);
  signBy('gardener', 89.3, 59.4);
  addObj('bonfire', 78.5, 60);
  addObj('bannerBlue', 75.5, 56.7);
  addObj('bannerBlue', 81.5, 56.7);
  addObj('bannerRed', 66.4, 61.6);
  addObj('bannerRed', 90.6, 61.6);

  // homes along the lanes south of the square
  addObj('house', 60, 78).room = 'home';
  addObj('barrel', 56.4, 78.1);
  addObj('bushYellow', 64.2, 78);
  addObj('houseC', 69, 78).room = 'shepherdHouse';
  addObj('houseB', 87, 78).room = 'archerHouse';
  addObj('houseD', 60, 86).room = 'guardHouse';
  addObj('houseC', 69, 86).room = 'fisherHouse';
  addObj('houseD', 87, 86).room = 'chiefHouse';
  addObj('barrel', 98.3, 58.2);
  addObj('barrel', 99.2, 58);
  for (const [k, x, y] of [
    ['bushPink', 73.6, 78.2],
    ['bushPink', 64.6, 86.2],
    ['barrel', 73.2, 86.3],
    ['bushYellow', 82.6, 86.2],
    ['bench', 74.2, 62.6],
    ['bench', 82.8, 62.6],
    ['oak', 74.5, 75.6],
    ['oak', 83.2, 83.4],
    ['bushYellow', 91.8, 79.2],
  ])
    addObj(k, x, y);

  // archery range
  addObj('target', 95.5, 75.4);
  addObj('target', 98.2, 75.4);
  addObj('barrel', 100.3, 78.6);

  // the farm: sheep pen, fields and a scarecrow
  for (let x = 111; x <= 119; x++) {
    addObj('fenceH', x + 0.5, 52).pen = true;
    Object.assign(addObj('fenceH', x + 0.5, 57), { pen: true, gap: PEN_GAP.includes(x) });
  }
  for (const x of [111.25, 120.25]) {
    addObj('post', x, 52);
    addObj('post', x, 57);
  }
  for (let y = 52; y <= 56; y++) {
    addObj('fenceV', 111.25, y + 1).pen = true;
    addObj('fenceV', 120.25, y + 1).pen = true;
  }
  addObj('scarecrow', 111.5, 68.8);
  addObj('scarecrow', 120.4, 76.6);
  addObj('barrel', 123.4, 61.2);

  // the palisade, with the southern gate and the west gate to the forest
  for (let x = 52; x <= 130; x++) {
    if (x >= 76 && x <= 80) continue;
    if (lt(x, 91) === T.GRASS && lt(x, 92) !== T.WATER) addObj('fenceH', x + 0.5, 92);
  }
  for (let y = 53; y < 92; y++) {
    if (y >= 58 && y <= 62) continue;
    if (lt(52, y) === T.GRASS) addObj('fenceV', 52.25, y + 1);
  }
  addObj('post', 52.25, 58);
  addObj('post', 52.25, 63);
  addObj('torch', 51.2, 58.6);
  addObj('torch', 51.2, 63.6);
  addObj('pillarL', 76.5, 92.2);
  addObj('pillarR', 80.5, 92.2);
  addObj('torch', 75.4, 93.3);
  addObj('torch', 81.6, 93.3);
  addObj('bannerRed', 74.3, 92.8);
  addObj('bannerRed', 82.7, 92.8);

  // the harbour, with the fisher's shack on the beach by the jetty
  addObj('fishShack', 76, 97.9).room = 'fishShack';
  signBy('fisher', 77.9, 98.8);
  addObj('barrel', 78.3, 96.7);
  addObj('barrel', 83.2, 97.4);
  addObj('ship', 84.2, 102.5).dir = 'right';

  // hot spring among the rocks
  for (const [k, x, y] of [
    ['boulder', 101.6, 35.4],
    ['boulder', 102.8, 40],
    ['boulderSnow', 108.6, 31.9],
    ['boulder', 109.4, 39.8],
    ['boulder', 116, 32.4],
    ['boulder', 115.8, 41],
    ['boulderSnow', 122.2, 35.8],
    ['stone', 104.2, 33.8],
    ['stone', 121, 41],
    ['stone', 99.6, 38.2],
    ['snowPine', 100, 33.2],
    ['snowPine', 113, 31.2],
    ['snowPine', 120.6, 33],
    ['snowPine', 124, 39],
  ])
    addObj(k, x, y);

  // the forest clearing with the woodcutter's hut
  addObj('houseC', 15, 55.2).room = 'woodcutterHut';
  addObj('logPile', 19.8, 55.8);
  addObj('stump', 22.6, 58.6);
  addObj('stumpOak', 24.4, 56.2);
  addObj('stump', 18.2, 60.2);

  placeIslands();

  // trees
  homes = NPCS.map((n) => [n.x, n.y]).concat(
    [[PLAZA.x, PLAZA.y]],
    SHEEP.map((s) => [s.x, s.y]),
  );
  const clearing = (x, y) =>
    ((x - CLEARING.x) / (CLEARING.rx + 1)) ** 2 + ((y - CLEARING.y) / (CLEARING.ry + 1)) ** 2 < 1;
  const forest = (x, y) => x < 47 + (vnoise(0, y, 8, 31) - 0.5) * 8 && !clearing(x, y);
  const core = (x, y) => x > 50 && x < 126 && y > 44 && y < 92;
  woodsL(0, 0, 60, 112, 1.35, 1337, 0.72, evergreen, forest);
  woodsL(46, 30, 126, 43, 2.2, 1338, 0.42, mixed, (x, y) => !(x > 70 && x < 87) && !(x > 98 && x < 125));
  woodsL(
    46,
    44,
    136,
    112,
    2.4,
    1339,
    0.4,
    fruity(mixed, ORCHARD.slice(0, 4), 0.12),
    (x, y) => !core(x, y) && !forest(x, y) && Math.hypot(x - BAY.x, y - BAY.y) > 14,
  );
  placeMountain();
  woodsL(0, 0, 60, 112, 4, 1341, 0.4, (r) => (r < 0.5 ? 'bushPink' : 'bushYellow'), forest);
  for (const [k, x, y] of [
    ['oak', 56.6, 70.2],
    ['oak', 102.4, 66],
    ['pine', 103.2, 70.4],
    ['oak', 72.6, 47.6],
    ['pine2', 87.2, 47.4],
    ['bushPink', 89.4, 51.4],
    ['bushYellow', 66.2, 49.6],
  ])
    plantL(k, x, y);
  // the orchard south of the fields
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 5; i++)
      plantL(ORCHARD[(i + row * 2) % ORCHARD.length], 108.6 + i * 3.4 + (row % 2) * 1.2, 81.6 + row * 3);
  }

  // interiors
  for (const r of Object.values(ROOMS)) for (const [k, x, y] of r.furniture) addAbs(k, ...roomSpot(r, x, y));
}

// The heart of the jungle isle is a maze walled with vine trees: cells `pitch` tiles apart inside an oval, carved
// by a seeded walk out from the clearing in the middle, where the thunderdrum nests. One way in from the west, one
// from the east.
export const JUNGLE_MAZE = { cols: 11, rows: 7, pitch: 3, seed: 77 };

function jungleMaze(j) {
  const { cols, rows, pitch } = JUNGLE_MAZE;
  const x0 = Math.round(j.x - (cols * pitch) / 2);
  const y0 = Math.round(j.y - (rows * pitch) / 2);
  const inside = (c, r) =>
    c >= 0 &&
    r >= 0 &&
    c < cols &&
    r < rows &&
    Math.hypot((c + 0.5 - cols / 2) / (cols / 2), (r + 0.5 - rows / 2) / (rows / 2)) < 1.08;
  const mc = Math.floor(cols / 2);
  const mr = Math.floor(rows / 2);
  const room = (c, r) => Math.abs(c - mc) <= 1 && Math.abs(r - mr) <= 1;
  // top[r][c] closes the north side of cell (c, r); left[r][c] its west side
  const top = Array.from({ length: rows + 1 }, () => Array(cols).fill(true));
  const left = Array.from({ length: rows }, () => Array(cols + 1).fill(true));
  const open = (c, r, dc, dr) => {
    if (dc) left[r][c + Math.max(dc, 0)] = false;
    else top[r + Math.max(dr, 0)][c] = false;
  };
  const STEPS = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const seen = new Set();
  const stack = [];
  for (let r = mr - 1; r <= mr + 1; r++) {
    for (let c = mc - 1; c <= mc + 1; c++) {
      seen.add(r * cols + c);
      stack.push([c, r]);
      for (const [dc, dr] of STEPS) if (room(c + dc, r + dr)) open(c, r, dc, dr);
    }
  }
  const rng = mulberry32(JUNGLE_MAZE.seed);
  while (stack.length) {
    const [c, r] = stack[stack.length - 1];
    const next = STEPS.filter(([dc, dr]) => inside(c + dc, r + dr) && !seen.has((r + dr) * cols + c + dc));
    if (!next.length) {
      stack.pop();
      continue;
    }
    const [dc, dr] = next[Math.floor(rng() * next.length)];
    open(c, r, dc, dr);
    seen.add((r + dr) * cols + c + dc);
    stack.push([c + dc, r + dr]);
  }
  left[mr][0] = false;
  left[mr][cols] = false;

  const walls = new Set();
  const wall = (tx, ty) => walls.add(`${tx},${ty}`);
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!top[r][c] || !(inside(c, r) || inside(c, r - 1))) continue;
      for (let k = 0; k <= pitch; k++) wall(x0 + c * pitch + k, y0 + r * pitch);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c <= cols; c++) {
      if (!left[r][c] || !(inside(c, r) || inside(c - 1, r))) continue;
      for (let k = 0; k <= pitch; k++) wall(x0 + c * pitch, y0 + r * pitch + k);
    }
  }
  for (const k of walls) {
    const [tx, ty] = k.split(',').map(Number);
    if (tileAt(tx, ty) === T.SAND) setTile(tx, ty, T.JUNGLE);
    addAbs('vineTree', tx + 0.5, ty + 1).variant = Math.floor(hash(tx, ty, 78) * 3);
  }
  return {
    x: x0 + (cols * pitch) / 2,
    y: y0 + (rows * pitch) / 2,
    rx: (cols * pitch) / 2 + 1.5,
    ry: (rows * pitch) / 2 + 1.5,
  };
}

// Points round an oval of tiles, `gap` pixels apart, starting due east.
function ovalRing(cx, cy, rx, ry, gap) {
  const ring = [];
  for (let i = 0; i < 400; i++) {
    const a = (i / 400) * Math.PI * 2;
    const p = [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
    if (
      !ring.length ||
      Math.hypot((p[0] - ring[ring.length - 1][0]) * TILE, (p[1] - ring[ring.length - 1][1]) * TILE) >= gap
    )
      ring.push(p);
  }
  return ring;
}

function placeIslands() {
  // the hermit's isle: his hut, his garden and his fire
  const h = isle('hermit');
  addAbs('houseB', h.x, h.y - 1).room = 'hut';
  addAbs('barrel', h.x + 3.3, h.y - 0.8);
  addAbs('bonfire', h.x - 3.5, h.y + 1.8);
  addAbs('scarecrow', h.x + 4.5, h.y + 1.2);
  addAbs('cairn', h.x - 9, h.y - 4);

  // east of the hut, the hermit's stakes mark where the dragon roost goes: first its stand of pines must be felled
  const site = ROOST_AT;
  const clear = (x, y) => !inRoostSite(x + OX, y + OY) && !inNurserySite(x + OX, y + OY);
  addAbs('roost', site.x, site.y).hidden = true;
  addAbs('nest', site.x, site.y + 30 / TILE - 0.05).roostNest = true;
  for (const [x, y] of [
    [-6.2, -2.6],
    [6.2, -2.6],
    [-6.2, 5.6],
    [6.2, 5.6],
  ])
    addAbs('stake', site.x + x, site.y + y);
  // once it's built, fences run stake to stake round the roost, with a gap at the front to walk in through
  const fence = (key, x, y) => {
    addAbs(key, site.x + x, site.y + y).roostFence = true;
  };
  for (let i = 0; i < 12; i++) {
    const x = -6.2 + ((i + 0.5) * 12.4) / 12;
    fence('fenceH', x, -2.6);
    if (Math.abs(x) > 1.6) fence('fenceH', x, 5.6);
  }
  for (let i = 0; i < 8; i++) for (const x of [-6.2, 6.2]) fence('fenceV', x, -2.6 + ((i + 1) * 8.2) / 8);
  const prop = (key, x, y, pen) =>
    Object.assign(addAbs(key, x, y), {
      dragonPen: pen,
      sortY: key === 'dragonPool' ? Math.round(y * TILE) - 18 : undefined,
    });
  prop('fishPlate', site.x - 5.25, site.y + 3.5, 'roost');
  prop('fishPlate', site.x + 5.25, site.y + 3.5, 'roost');
  prop('dragonPool', site.x - 5, site.y + 1, 'roost');
  [
    [-4.5, -1.2],
    [-1.6, -1.6],
    [1.4, -1],
    [4.3, -1.5],
    [-3.2, 1.6],
    [0, 2],
    [3.1, 1.4],
    [-4.6, 4.4],
    [-1.5, 4.8],
    [1.8, 4.2],
    [4.6, 4.8],
  ].forEach(([x, y], i) => {
    addAbs(i % 3 ? 'pine' : 'pine2', site.x + x, site.y + y).site = 'roost';
  });

  // west of the hut, more stakes and a stand of trees for the nursery where hatchlings are left to grow
  const ns = NURSERY_AT;
  const np = NURSERY_PEN;
  addAbs('nursery', ns.x, ns.y).hidden = true;
  for (const [x, y] of [
    [-np.x, np.top],
    [np.x, np.top],
    [-np.x, np.bottom],
    [np.x, np.bottom],
  ])
    addAbs('stake', ns.x + x, ns.y + y).nursery = true;
  const pen = (key, x, y) => {
    addAbs(key, ns.x + x, ns.y + y).nurseryFence = true;
  };
  for (let i = 0; i < 9; i++) {
    const x = -np.x + ((i + 0.5) * 2 * np.x) / 9;
    pen('fenceH', x, np.top);
    if (Math.abs(x) > 1.2) pen('fenceH', x, np.bottom);
  }
  for (let i = 0; i < 6; i++)
    for (const x of [-np.x, np.x]) pen('fenceV', x, np.top + ((i + 1) * (np.bottom - np.top)) / 6);
  prop('fishPlate', ns.x - 3.6, ns.y + 1.4, 'nursery');
  prop('fishPlate', ns.x + 3.5, ns.y + 2.5, 'nursery');
  prop('dragonPool', ns.x - 2.9, ns.y + 3.4, 'nursery');
  [
    [-3.2, -0.6],
    [-0.8, -1.2],
    [2.4, -0.7],
    [3.4, 1.9],
    [-2.8, 2.5],
    [0.4, 1.6],
    [2, 3.5],
    [-1.2, 3.6],
  ].forEach(([x, y], i) => {
    addAbs(i % 2 ? 'oak' : 'pine', ns.x + x, ns.y + y).site = 'nursery';
  });
  woods(
    h.x - h.rx,
    h.y - h.ry,
    h.x + h.rx,
    h.y + h.ry,
    2,
    1400,
    0.55,
    fruity(mixed, ['appleTree', 'orangeTree', 'cherryTree', 'pearTree', 'lemonTree', 'peachTree'], 0.18),
    clear,
  );
  woods(
    h.x - h.rx,
    h.y - h.ry,
    h.x + h.rx,
    h.y + h.ry,
    4,
    1401,
    0.45,
    (r) => (r < 0.5 ? 'bushPink' : 'bushYellow'),
    clear,
  );

  // the jungle isle: palms and bananas on the beach, broad trees, citrus and ferns round a maze of vine trees, and a thunderdrum's
  // nest in the clearing at its heart
  const j = isle('jungle');
  const nest = (species, x, y) => {
    addAbs('nest', x, y - 0.05);
    addAbs(`egg_${species}`, x, y).species = species;
  };
  const maze = jungleMaze(j);
  nest('thunderdrum', maze.x, maze.y + 0.5);
  for (const [x, y] of [
    [maze.x - 3, maze.y - 2],
    [maze.x + 3.2, maze.y + 3],
    [maze.x + 2.8, maze.y - 2.2],
    [maze.x - 2.6, maze.y + 3.2],
  ])
    addAbs('fern', x, y);
  const wild = (x, y) => Math.hypot((x + OX - maze.x) / maze.rx, (y + OY - maze.y) / maze.ry) > 1;
  const jungly = (r) =>
    r < 0.45 ? 'jungleTree' : r < 0.62 ? 'bananaTree' : r < 0.68 ? 'orangeTree' : r < 0.73 ? 'lemonTree' : 'palm';
  const beachy = (r) => (r < 0.3 ? 'bananaTree' : 'palm');
  woods(
    j.x - j.rx - 2,
    j.y - j.ry - 2,
    j.x + j.rx + 2,
    j.y + j.ry + 2,
    1.7,
    1402,
    0.8,
    (r, x, y) => (tileAt(Math.floor(x), Math.floor(y - 0.01)) === T.SAND ? beachy(r) : jungly(r)),
    wild,
  );
  woods(j.x - j.rx, j.y - j.ry, j.x + j.rx, j.y + j.ry, 1.6, 1403, 0.6, () => 'fern', wild);

  // the swamp: mangroves and grey snags standing in the mud, reeds round the pools and lily pads out on the water
  const sw = isle('swamp');
  woods(sw.x - sw.rx - 2, sw.y - sw.ry - 2, sw.x + sw.rx + 2, sw.y + sw.ry + 2, 2.2, 1420, 0.62, (r) =>
    r < 0.8 ? 'mangrove' : 'deadSnag',
  );
  for (let y = sw.y - sw.ry - 3; y <= sw.y + sw.ry + 3; y++) {
    for (let x = sw.x - sw.rx - 3; x <= sw.x + sw.rx + 3; x++) {
      const bank = [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ].some(([dx, dy]) => isMurk(x + dx, y + dy));
      if (tileAt(x, y) === T.MUD && bank && !occAt(x, y) && hash(x, y, 1421) < 0.45) {
        addAbs('reeds', x + 0.2 + hash(x, y, 1422) * 0.6, y + 0.5 + hash(x, y, 1423) * 0.4).variant = Math.floor(
          hash(x, y, 1424) * 3,
        );
      } else if (isMurk(x, y) && hash(x, y, 1425) < 0.22) {
        addAbs('lilyPad', x + 0.2 + hash(x, y, 1426) * 0.6, y + 0.3 + hash(x, y, 1427) * 0.5).variant =
          hash(x, y, 1428) < 0.3 ? 1 : 0;
      }
    }
  }

  // the ancient ruin: a ring of rune stones round the slab that seals the night fury's egg
  const r = isle('ruin');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 - Math.PI / 2;
    addAbs('menhir', r.x + Math.cos(a) * 4.6, r.y + 0.8 + Math.sin(a) * 3.4).rune = i;
  }
  addAbs('altar', r.x, r.y + 0.95);
  addAbs('egg_nightFury', r.x, r.y + 1).species = 'nightFury';
  for (const y of [r.y - 13, r.y - 9.5, r.y - 6]) {
    addAbs('column', r.x - 2.4, y);
    addAbs('column', r.x + 2.6, y);
  }
  [
    [r.x - 9.5, r.y - 1],
    [r.x + 9, r.y + 2.5],
    [r.x - 6.5, r.y + 7],
    [r.x + 6, r.y - 5],
  ].forEach(([x, y], i) => {
    Object.assign(addAbs('ruinWall', x, y), { rune: RUIN_ORDER[i], notches: i + 1 });
  });
  for (let y = r.y - 40; y <= r.y + 40; y++) {
    for (let x = r.x - 48; x <= r.x + 48; x++) {
      if (isReef(x, y) && hash(x, y, 1405) < 0.7)
        addAbs(
          `reef-${Math.floor(hash(x, y, 1406) * 3)}`,
          x + 0.2 + hash(x, y, 1407) * 0.6,
          y + 0.4 + hash(x, y, 1408) * 0.5,
        );
    }
  }
  addAbs('stone', r.x + 4, r.y + 9);
  // an old grove of oranges and lemons on the sunny south-east slope
  grove(['orangeTree', 'lemonTree'], r.x + 11, r.y + 6, 7, 1410);
  woods(
    r.x - r.rx,
    r.y - r.ry,
    r.x + r.rx,
    r.y + r.ry,
    2.2,
    1404,
    0.5,
    fruity(mixed, ['plumTree', 'peachTree', 'orangeTree'], 0.14),
    (x, y) => Math.hypot((x + OX - r.x) / 9, (y + OY - r.y) / 7) > 1 && Math.abs(x + OX - r.x) > 4,
  );

  // the frozen isle: snow, a frozen lake, ice crystals, and an ice cave with a light fury's nest at the end
  const f = isle('frozen');
  const cave = ROOMS.cave.spots;
  nest('lightFury', ...caveSpot(...cave.egg));
  const mouth = [f.x - 6, f.y - 1.6];
  addAbs('caveMouth', ...mouth).room = 'cave';
  // a ring of glacier ice round the mouth that only a torch, or a dragon's fire, will melt
  const rim = [mouth[0], mouth[1] - 0.3, 4.6, 3.4];
  for (const [x, y] of ovalRing(...rim, 10)) addAbs('iceWall', x, y);
  for (const [x, y] of cave.glowcaps) addAbs('glowcaps', ...caveSpot(x, y));
  for (const [x, y] of cave.gold) addAbs('goldOre', ...caveSpot(x, y));
  cave.stalagmites.forEach(([x, y], i) => addAbs(`stalagmite-${i % 3}`, ...caveSpot(x, y)));
  for (const [x, y] of [...cave.eggCrystals, ...cave.crystals]) addAbs('caveCrystal', ...caveSpot(x, y));
  for (const [x, y] of [
    [f.x - 2.4, f.y - 3.2],
    [f.x + 9.6, f.y - 2],
    [f.x + 4, f.y + 3.4],
    [f.x - 1, f.y + 3.6],
    [f.x + 1, f.y - 5.4],
    [f.x - 10, f.y + 8.4],
  ])
    addAbs('iceCrystal', x, y);
  for (const [x, y] of [
    [f.x - 12, f.y - 2],
    [f.x + 13, f.y + 4],
    [f.x + 6, f.y + 8],
    [f.x - 5, f.y + 9.5],
    [f.x + 15, f.y - 6],
  ])
    addAbs('boulderSnow', x, y);
  addAbs('cairn', f.x - 8.6, f.y - 6.2);
  woods(
    f.x - f.rx,
    f.y - f.ry,
    f.x + f.rx,
    f.y + f.ry,
    1.8,
    1405,
    0.62,
    () => 'snowPine',
    (x, y) => Math.hypot((x + OX - rim[0]) / (rim[2] + 1.5), (y + OY - rim[1]) / (rim[3] + 1.2)) > 1,
  );

  // the dune isle: a sphinx lies across the door of a sandstone bluff, and behind it the sand cave's hoard,
  // with a terrible terror's egg on the dais at the very back
  const s = isle('speck');
  addAbs('sandCave', s.x, s.y - 3).room = 'sandCave';
  addAbs('sphinx', s.x, s.y - 3 + 17 / TILE);
  addAbs('dais', ...sandSpot(22.5, 5.3));
  nest('terribleTerror', ...sandSpot(22.5, 5.4));
  for (const x of [12.5, 17.5, 27.5, 32.5]) for (const y of [14.5, 22.5]) addAbs('sandPillar', ...sandSpot(x, y));
  for (const [x, y] of [
    [9.5, 18],
    [35.5, 18],
    [19.5, 24.5],
    [25.5, 24.5],
    [8.5, 7.5],
    [36.5, 7.5],
    [27.5, 6.8],
  ])
    addAbs('brazier', ...sandSpot(x, y));
  [
    [9.5, 15.5],
    [35.5, 15.5],
    [10, 21],
    [35, 21],
    [4, 10],
    [41, 10],
  ].forEach(([x, y], i) => addAbs(`urn-${i % 2}`, ...sandSpot(x, y)));
  for (const [x, y] of [
    [18.5, 4.8],
    [26.5, 4.8],
  ])
    addAbs('goldStatue', ...sandSpot(x, y));
  for (const [x, y] of [
    [15, 18.5],
    [30, 18.5],
    [22.5, 13.5],
    [20, 21.5],
    [25, 21.5],
    [5, 11.2],
    [40, 11.2],
  ])
    addAbs('coinPile', ...sandSpot(x, y));
  for (const [x, y] of [
    [6.5, 11],
    [38.5, 11],
  ])
    addAbs('goldHeap', ...sandSpot(x, y));
  for (const [x, y, loot] of [
    [4.5, 8, ['ruby', 'ruby', 'goblet']],
    [40.5, 8, ['emerald', 'emerald', 'goblet']],
    [17.5, 6.8, ['crown', 'ruby', 'emerald']],
  ]) {
    addAbs('hoardChest', ...sandSpot(x, y)).loot = loot;
  }
  for (const [x, y] of [
    [s.x + 8, s.y + 2.5],
    [s.x + 14.5, s.y + 3.5],
    [s.x + 9, s.y + 8],
    [s.x + 14, s.y + 7.6],
    [s.x + 6.5, s.y + 6],
  ])
    addAbs('palm', x, y);
  for (const [x, y] of [
    [s.x - 12, s.y + 2],
    [s.x - 9.5, s.y + 6.5],
    [s.x - 15, s.y - 2],
  ])
    addAbs('column', x, y);
  for (const [x, y] of [
    [s.x - 6, s.y + 9],
    [s.x + 17, s.y - 5],
    [s.x - 17, s.y + 7],
  ])
    addAbs('boulder', x, y);
  addAbs('stone', s.x + 3.4, s.y + 6.6);
  // cacti dotted over the dunes, leaving the ground before the sphinx and the cave door clear
  const cactusKind = (r) => (r < 0.4 ? 'cactus' : r < 0.65 ? 'cactusTall' : 'barrelCactus');
  woods(
    s.x - s.rx,
    s.y - s.ry,
    s.x + s.rx,
    s.y + s.ry,
    2.4,
    1406,
    0.5,
    cactusKind,
    (x, y) => Math.hypot((x + OX - s.x) / 8, (y + OY - s.y - 1) / 6) > 1,
  );

  // Hawk Rock: Old Bjorn's cache in a thicket of brambles on the plateau, its mouth stopped with a boulder;
  // a fallen trunk across the gap in the spur below
  const k = isle('hawk');
  const cx = k.x + HAWK.cache[0];
  const cy = k.y + HAWK.cache[1];
  addAbs('stoneCache', cx, cy - 0.4);
  addAbs('looseRock', cx, cy - 0.4 + 8 / TILE);
  for (const [x, y] of ovalRing(cx, cy + 0.2, 4.4, 3.1, 9)) addAbs('bramble', x, y);
  addAbs('fallenLog', k.x + HAWK.spur[0] + 1, k.y + HAWK.gap[1] + 1 + 2 / TILE);
  for (const [x, y, key] of [
    [k.x + 6, k.y + 10, 'pine'],
    [k.x + 10, k.y + 12.5, 'oak'],
    [k.x + 15, k.y + 9.5, 'pine2'],
    [k.x + 3, k.y + 13.5, 'pine'],
    [k.x - 9, k.y + 13, 'pine2'],
    [k.x - 17, k.y + 11, 'oak'],
    [k.x - 12, k.y - 6, 'pine'],
    [k.x - 8, k.y - 11, 'pine2'],
    [k.x + 12, k.y - 7, 'oak'],
    [k.x + 15, k.y - 3.5, 'pine'],
    [k.x - 16, k.y + 2.6, 'pine2'],
  ])
    addAbs(key, x, y);
  for (const [x, y] of [
    [k.x + 14, k.y + 10.5],
    [k.x - 13, k.y - 3],
    [k.x + 9, k.y - 12],
  ])
    addAbs('boulder', x, y);
  addAbs('cairn', k.x - 12, k.y + 9.3);

  // the fire mountain, with the fire cave's mouth at the foot of its west face, and inside at the top the lava pool
  addAbs('volcano', VOLCANO.x, VOLCANO.y + 0.4);
  addAbs('fireCaveMouth', VOLCANO.x - 2.75, VOLCANO.y + 0.4).room = 'fireCave';
  addAbs('lavaPool', ...fireSpot(FIRE_POOL.x, FIRE_POOL.y));
  for (const [x, y] of [
    [9, 9.5],
    [26.5, 7.5],
    [24, 14.2],
  ])
    addAbs('boulderDark', ...fireSpot(x, y));
  const v = isle('volcano');
  woods(v.x - v.rx, v.y - v.ry, v.x + v.rx, v.y + v.ry, 3, 1406, 0.5, (q) => (q < 0.55 ? 'deadTree' : 'boulderDark'));

  // the islets: a chest half-hidden among a few trees, open to the south
  for (const i of ISLANDS.filter((n) => n.islet)) {
    Object.assign(addAbs('hoardChest', i.x + 0.5, i.y + 0.6), {
      loot: i.islet.loot,
      mark: i.islet.mark,
      note: i.islet.note,
    });
    addAbs('stone', i.x - 2.5, i.y + 1.8);
    for (const [dx, dy] of [
      [-3.2, -1],
      [3.4, -0.6],
      [-0.8, -2.2],
      [2.2, -2.6],
      [-3.8, 1.8],
      [3.6, 2.2],
    ]) {
      if (isLand(tileAt(Math.floor(i.x + dx), Math.floor(i.y + dy - 0.01)))) addAbs(i.islet.trees, i.x + dx, i.y + dy);
    }
  }

  // Stormcrown Tor: the barrow with the skrill's egg on its crown and six rod sockets round it (each with its rod,
  // hidden until one is set), the weather-watcher's fallen lookout, glassy streaks where lightning struck the
  // ground, and trees it split
  const t = isle('tor');
  const m = TOR_AT;
  addAbs('torMound', m.x, m.y);
  Object.assign(addAbs('egg_skrill', m.x, m.y + 0.3), { species: 'skrill', storm: true });
  m.sockets.forEach(([dx, dy], i) => {
    Object.assign(addAbs('rodSocket', m.x + dx, m.y + dy), { socket: i });
    Object.assign(addAbs('lightningRodSet', m.x + dx, m.y + dy + 0.06), { socket: i, hidden: true });
  });
  addAbs('lookout', t.x - 9, t.y + 4.5);
  for (const [x, y] of [
    [t.x + 8, t.y + 6],
    [t.x - 13, t.y - 3],
    [t.x + 12, t.y - 6],
    [t.x - 5, t.y + 9],
    [t.x + 16, t.y + 3],
  ])
    addAbs('glassStreak', x, y);
  for (const [x, y] of [
    [t.x - 15, t.y + 4],
    [t.x + 14, t.y + 8],
    [t.x + 6, t.y - 9],
    [t.x - 8, t.y - 8],
  ])
    plant('boulder', x, y);
  const clearOf = (x, y) =>
    Math.hypot((x + OX - m.x) / 8, (y + OY - m.y) / 6) > 1 && Math.hypot(x + OX - (t.x - 9), y + OY - (t.y + 4.5)) > 3;
  woods(
    t.x - t.rx,
    t.y - t.ry,
    t.x + t.rx,
    t.y + t.ry,
    2.8,
    1409,
    0.5,
    (r) => (r < 0.55 ? 'splitTree' : 'pine2'),
    clearOf,
  );

  // the drowned grotto under the maelstrom: a tide glider's nest on the islet, ringed with glowing crystals
  nest('tideGlider', ...grottoSpot(...GROTTO.egg));
  for (const [x, y] of [
    [-3, -1],
    [3.2, -0.6],
    [-2.2, 1.6],
    [2.6, 1.5],
  ])
    addAbs('caveCrystal', ...grottoSpot(GROTTO.egg[0] + x, GROTTO.egg[1] + y));

  // high over the eastern sea, a cloud dragon's egg on the sky island; only the sky layer draws it (see skyisle.js)
  // pushed rather than added so it claims no tile of the sea below
  addObject({
    key: 'egg_cloudDragon',
    x: SKY_ISLE.x * TILE,
    y: SKY_ISLE.y * TILE + SKY_MAZE.cell,
    phase: 0,
    species: 'cloudDragon',
  });
}
