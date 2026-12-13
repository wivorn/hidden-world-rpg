// The merchant: his ship lies at anchor in the bay and he buys what you've gathered for coin.

import {
  BOWS,
  DYES,
  FURS,
  ITEMS,
  LURES,
  MERCHANT_DOCK,
  MERCHANT_STAND,
  RECIPES,
  SPR,
  STRINGS,
  Sfx,
  TIER_NOTE,
  TILE,
  TOOL_TIERS,
  addAbs,
  aloft,
  askCraft,
  bag,
  bagFull,
  cam,
  deep,
  dragonLogOpen,
  faceToward,
  fishLogOpen,
  freedBy,
  friendPrice,
  give,
  has,
  haveOf,
  held,
  iconImg,
  iconUrls,
  inNightHome,
  journalOpen,
  keys,
  mapOpen,
  maxTier,
  nearNpc,
  npcSay,
  npcs,
  objects,
  onScreen,
  packSize,
  player,
  recipeFor,
  renderInventory,
  sameSpace,
  setStoryFlag,
  setTier,
  shipBox,
  spook,
  started,
  state,
  stats,
  story,
  tierName,
  tierOf,
  toast,
  unseen,
  viewer,
} from '../game.js';

// All money is counted in copper: ten copper to the silver, ten silver to the gold.
state.coins = 0;
export const upgrades = { sail: false, bow: 0, tools: {}, bell: false };
const purseEl = document.getElementById('purse');
const COIN_KINDS = [
  ['goldCoin', 'gold', 100],
  ['silver', 'silver', 10],
  ['copper', 'copper', 1],
];
const coinParts = (c) =>
  COIN_KINDS.map(([icon, name, v]) => ({ icon, name, n: v === 100 ? Math.floor(c / v) : Math.floor(c / v) % 10 }));
export function coinWords(c) {
  const words = coinParts(c)
    .filter((p) => p.n)
    .map((p) => `${p.n} ${p.name}`);
  return words.length ? words.join(', ').replace(/, ([^,]*)$/, ' and $1') : 'no money';
}

// What Ottar pays for one of each, in copper.
const PRICES = {
  fish: 8,
  mackerel: 20,
  pufferfish: 100,
  trout: 15,
  salmon: 40,
  cod: 30,
  cavefish: 40,
  eel: 50,
  anglerfish: 120,
  emberKoi: 120,
  crystalFish: 150,
  arcticChar: 30,
  frostPike: 90,
  glacierSturgeon: 300,
  runeCarp: 35,
  veilfish: 200,
  goldenFish: 250,
  wool: 15,
  iron: 40,
  gold: 100,
  mushroom: 25,
  meat: 30,
  hide: 35,
  ruby: 150,
  emerald: 150,
  goblet: 250,
  crown: 600,
  pearl: 120,
  deepPearl: 1500,
  seashell: 6,
  carrot: 10,
  potato: 12,
  turnip: 8,
  cabbage: 18,
  wheat: 6,
  foxPelt: 60,
  arcticPelt: 90,
  wolfPelt: 80,
  badgerPelt: 55,
  rabbitPelt: 20,
};
// What the craftspeople pay for the things in their line that Ottar has no use for.
const SHOP_PRICES = {
  apple: 4,
  pear: 4,
  cherries: 5,
  plum: 5,
  peach: 5,
  orange: 5,
  lemon: 5,
  berries: 4,
  wood: 4,
  plank: 8,
  string: 8,
  stone: 2,
};
const priceOf = (id) => PRICES[id] ?? SHOP_PRICES[id];
const WARES = [
  { id: 'torch', price: 35, text: 'Burns six hours once lit. For caves and dark nights.' },
  { id: 'arrow', n: 10, price: 60, text: 'A bundle of ten arrows.' },
  { id: 'satchel', price: 250, text: 'Straps to your pack. Room for two more things.', owned: () => has('satchel') },
  {
    id: 'framePack',
    price: 600,
    text: 'An ash frame with a pack laced on. Room for four more things.',
    owned: () => has('framePack'),
  },
  {
    id: 'goldenLure',
    n: 3,
    price: 150,
    text: 'Three golden lures. Golden fish bite five times as often, and rare fish far oftener.',
  },
  { id: 'sail', price: 300, text: 'A silk sail. The longship runs a third faster.', owned: () => upgrades.sail },
  {
    id: 'divingMask',
    price: 120,
    text: 'Glass and a breathing reed. See clearly underwater, stay down twice as long and dive out over the reef.',
    owned: () => has('divingMask'),
  },
  {
    id: 'swimFins',
    price: 150,
    text: 'Sealskin fins. Swim half as fast again, on the water and under it.',
    owned: () => has('swimFins'),
  },
  {
    id: 'divingHelmet',
    price: 450,
    text: 'Brass, with a bellows of air. A whole minute under, down into the deep water.',
    owned: () => has('divingHelmet'),
  },
  {
    id: 'glowLantern',
    price: 200,
    text: "Glowing jelly sealed in glass. It lights the dark depths, where a torch won't burn.",
    owned: () => has('glowLantern'),
  },
  {
    id: 'divingBell',
    price: 500,
    text: 'Hangs from your longship. Stop out at sea and lower it with B: fresh air at the bottom, even over the abyss.',
    owned: () => upgrades.bell,
    buy: () => {
      upgrades.bell = true;
      toast('UPGRADE', 'Diving bell');
    },
  },
];
const WARE_NAMES = { sail: 'Silk sail', divingBell: 'Diving bell' };

// Each craftsperson's board: what they make and from what, and once the player has had any coin, for how much. The
// sign by their stall opens it (Space, or a click), and so does B beside them once there's coin. Its SELL side
// lists what they `buy` from the player, `wants` says what that is when there's none of it, and `took` thanks them.
export const coinShown = () => state.coins > 0 || stats.sold > 0;
const shopWare = (id, price, text, more) => ({ id, price, text, owned: () => has(id), ...more });
const TIER_PRICE = { bow: [120, 250, 450], tool: [0, 200, 500] };
// One step up a tool: buyable once the tool (and the step before) is in hand.
function tierWare(id, tier) {
  const bow = id === 'bow';
  const was = tierName(id, tier - 1).toLowerCase();
  return {
    id,
    tier,
    name: tierName(id, tier),
    price: TIER_PRICE[bow ? 'bow' : 'tool'][tier],
    needs: RECIPES.find((r) => r.item === id && r.tier === tier).needs,
    text: bow
      ? `Shoots ${BOWS[tier].reach / BOWS[0].reach}x as far as a plain bow.`
      : `${TIER_NOTE[id]}. Works on the ${was} you have.`,
    owned: () => tierOf(id) >= tier,
    locked: () =>
      !has(id)
        ? `Needs a ${tierName(id, 0).toLowerCase()} first`
        : tierOf(id) < tier - 1
          ? `Needs the ${was} first`
          : '',
    buy: () => setTier(id, tier),
  };
}
// Just the next step up a tool, or its top step (owned) once there's nothing higher.
const nextTierWare = (id) => tierWare(id, Math.min(maxTier(id), tierOf(id) + 1));
const LURE_WARE = (id, price) => ({ id, n: 3, price, text: `Three of them. ${LURES[id].note}` });

export const SHOPS = {
  smith: {
    title: 'THE SMITHY',
    who: 'the smith',
    emblem: 'shield',
    wares: () => [
      shopWare('axe', 60, 'Fells trees and hacks through brambles.', { name: 'Axe' }),
      shopWare('pickaxe', 150, 'Breaks ore and boulders.', { name: 'Pickaxe' }),
      shopWare('shovel', 40, 'Digs a patch of soil in the garden fields by the scarecrows, ready for seeds.', {
        name: 'Shovel',
      }),
      shopWare('bow', 120, 'Wood and string. Arrows from the archer.', { name: 'Bow' }),
      shopWare('shield', 180, 'Iron-rimmed. Raise it to block.'),
      { id: 'torch', price: 40, text: 'Burns six hours once lit.' },
      { id: 'lightningRod', price: 100, text: 'An iron spike that draws the lightning down.' },
    ],
    tiers: () => Object.keys(TOOL_TIERS).map(nextTierWare),
    browse: "Bring me the makings and I'll forge any of it. Already got a tool? Ask me to upgrade it.",
    hello: 'Coin, is it? Everything off my anvil is for sale.',
    sold: 'Fresh off the anvil. Use it well, {lad}.',
    bye: 'Mind the sparks on your way out.',
    buys: ['iron', 'gold', 'stone', 'ruby', 'emerald'],
    wants: 'Nothing for my forge. I buy iron, gold, good stone and gems.',
    took: "That'll melt down nicely. Here's your coin.",
  },
  tanner: {
    title: 'THE TANNERY',
    who: 'the tanner',
    emblem: 'hide',
    wares: () => [
      shopWare('toolBelt', 200, 'Worn at the waist. Room for four more things.'),
      shopWare('pouch', 200, 'Worn on the belt. Room for two more things.'),
      shopWare('kitbag', 350, 'Slung over the shoulder. Room for two more things.'),
      shopWare('boots', 180, 'Soft-soled and laced tight. Walk and run a fifth faster on land.', {
        name: 'Leather boots',
      }),
      { id: 'saddle', price: 300, text: 'Double stitched. Strap it on a grown dragon and ride.' },
      shopWare('tent', 400, 'Pitch it anywhere. Nap by day to wake at nightfall, by night to wake at dawn.'),
    ],
    browse: 'Hides make everything here. Bigger the beast, the more hide it gives.',
    hello: 'Buying, are we? Best leather on the island.',
    sold: "Good leather, that. It'll outlast us both.",
    bye: "Come back when you've more coin. Or hides!",
    buys: ['hide', 'meat', 'rabbitPelt', 'foxPelt', 'badgerPelt', 'wolfPelt', 'arcticPelt'],
    wants: 'Nothing I can tan. I buy hides, pelts and meat.',
    took: "Good thick skin on that. Here's your coin.",
  },
  seamstress: {
    title: 'THE SEAMSTRESS',
    who: 'the seamstress',
    emblem: 'furCoat',
    wares: () => [
      shopWare('furCoat', 300, "Fur with a wool lining. Keeps the frozen isle's cold out."),
      shopWare('fireJacket', 400, 'Fire eel skin. Walk the fire mountain without a scald.'),
      shopWare('pocketVest', 220, 'Pockets inside and out. Room for two more things.'),
      shopWare(
        'woolCloak',
        120,
        'Green wool with a bone clasp. Snug on a chilly night, though no match for the frozen isle.',
      ),
      ...Object.values(FURS).map((f) => shopWare(f.cloak, f.price, f.note)),
      shopWare(
        'veilCloak',
        0,
        "Sewn from veilfish skin, and nearly as hard to see. Wild beasts won't notice you in it.",
      ),
    ],
    browse:
      "Bring me the makings and I'll sew you something. Mind, fire eel skin isn't easy to come by, and veilfish skin even less!",
    hello: 'Something warm, or something fireproof? Have a look.',
    sold: 'There you are! Open your equipments and try it on.',
    bye: 'Wear it well!',
    buys: ['wool', 'string', 'foxPelt', 'arcticPelt'],
    wants: 'Nothing I can sew with, dear. I buy wool, string and the finer pelts.',
    took: "Lovely! That'll line a cloak. Here's your coin.",
  },
  weaver: {
    title: 'THE WEAVER',
    who: 'the weaver',
    emblem: 'string',
    wares: () => [
      { id: 'string', price: 12, text: 'Spun fine and strong. For bowstrings and rope.', needs: { wool: 1 } },
      ...STRINGS.slice(1).map((id) => ({
        id,
        price: 15,
        text: `Dyed ${DYES[id].name.toLowerCase()}. Does anything plain string does, and clothes sewn with it are stitched ${DYES[id].name.toLowerCase()}.`,
        needs: { wool: 1 },
      })),
      shopWare('haversack', 180, 'Woven wool, worn on the back. Room for two more things.'),
    ],
    browse: "Every bit of wool you bring, I'll spin into string, one for one. Plain, or dyed any colour you like!",
    hello: 'Need string, dear? I always keep a few lengths spare.',
    sold: "There you are. Strong as a troll's beard.",
    bye: 'Bring me wool any time!',
    buys: ['wool'],
    wants: "No wool on you, dear. That's all I buy.",
    took: "Soft as a cloud! Here's your coin.",
  },
  baker: {
    title: 'THE BAKERY',
    who: 'the baker',
    emblem: 'bread',
    wares: () => [
      { id: 'bread', price: 15, text: 'Dark and chewy. Eat it for a good long while of stamina.' },
      {
        id: 'cinnamonBun',
        price: 20,
        text: 'A sticky swirl of cinnamon and honey glaze. A quick spring in your step.',
      },
      { id: 'creamPuff', price: 25, text: 'Light as a cloud, full of whipped cream. Gone in one bite.' },
      { id: 'honeyCake', price: 35, text: "Sticky and sweet. Twice the bread's worth of stamina." },
      { id: 'cherryTart', price: 30, text: 'Glossy cherries in a crisp pastry case.' },
      { id: 'lemonTart', price: 30, text: 'Lemon curd, sweetened with honey. Sharp enough to wake you up.' },
      {
        id: 'plumCake',
        price: 40,
        text: 'Honey sponge studded with plums. Keeps you going even longer than honey cake.',
      },
      { id: 'berryPie', price: 45, text: "Forest berries under a pastry lattice. The baker's pride." },
      {
        id: 'applePie',
        price: 50,
        text: 'Spiced apples under a golden lid. The longest stamina of anything she bakes.',
      },
    ],
    browse:
      "Everything I bake starts with wheat. Bring me some, and fruit for the pies and tarts, and I'll bake it for free!",
    hello: "Fresh this morning! What'll it be?",
    sold: "Mind, it's still warm!",
    bye: "Come back tomorrow, there's always more.",
    buys: ['wheat', 'apple', 'pear', 'cherries', 'plum', 'peach', 'orange', 'lemon', 'berries'],
    wants: 'Nothing for my oven, dear. I buy wheat, fruit and berries.',
    took: "Into the next batch it goes! Here's your coin.",
  },
  carpenter: {
    title: 'THE CARPENTER',
    who: 'the carpenter',
    emblem: 'bow',
    wares: () => [
      { id: 'plank', n: 2, price: 25, text: 'Sawn true and planed smooth. Ladders and bridges start with these.' },
      { id: 'ladder', price: 90, text: 'Leans up a low cliff, or lies across a stream.' },
      { id: 'bridge', price: 130, text: 'Planks roped together. Lay it over a stream or a narrow channel.' },
    ],
    tiers: () => [nextTierWare('bow')],
    browse: "Bring me wood and string and I'll make you planks, ladders and bridges. Got a bow? I can better it.",
    hello: 'Coin for a ladder, or a better bow? Fair enough.',
    sold: "Measure twice, cut once. That'll last you years.",
    bye: 'Good hunting.',
    buys: ['wood', 'plank'],
    wants: 'Nothing for my bench. I buy wood and planks.',
    took: "Straight grain, that. Here's your coin.",
  },
  fisher: {
    title: 'THE FISHING SHACK',
    who: 'the fisherman',
    emblem: 'fish',
    sells: true,
    wares: () => [
      shopWare('rod', 80, 'A good ash rod with a horsehair line.'),
      LURE_WARE('featherLure', 45),
      LURE_WARE('spinner', 90),
      LURE_WARE('glowLure', 180),
    ],
    browse: "Lures for coin. One goes on the hook each cast, and it's spent once you land a fish.",
    hello: 'Lures! Feathers, spinners, glow lures. Pick your poison.',
    sold: 'Tight lines, {lad}! Choose your lure when you cast.',
    bye: 'May the fish be biting.',
    buys: [
      'fish',
      'trout',
      'mackerel',
      'cod',
      'arcticChar',
      'runeCarp',
      'salmon',
      'cavefish',
      'eel',
      'frostPike',
      'pufferfish',
      'anglerfish',
      'emberKoi',
      'crystalFish',
      'veilfish',
      'goldenFish',
      'glacierSturgeon',
    ],
    wants: "No fish on you. Catch me some and I'll buy every one.",
    took: "A fine catch! Here's your coin.",
  },
  gardener: {
    title: 'THE SEED SHOP',
    who: 'the gardener',
    emblem: 'carrot',
    sells: true,
    wares: () => [
      { id: 'carrotSeed', n: 3, price: 15, text: 'Three carrot seeds. Up in three days of watering.' },
      { id: 'potatoSeed', n: 3, price: 18, text: 'Three seed potatoes. Three spuds from each plant.' },
      { id: 'turnipSeed', n: 3, price: 12, text: 'Three turnip seeds. Cheap, cheerful and quick.' },
      { id: 'cabbageSeed', n: 3, price: 25, text: 'Three cabbage seeds. One big head each, worth the wait.' },
      {
        id: 'wheatSeed',
        n: 3,
        price: 15,
        text: 'Three wheat seeds. Three sheaves a stalk, and the baker turns them into bread and cakes.',
      },
      shopWare(
        'wateringCan',
        60,
        'Hold it by planted soil and press F to water. Once a day grows it a step. Fill it at any water.',
      ),
      shopWare('harvestBasket', 120, 'Wicker, strapped to your pack. Room for two more things.'),
    ],
    browse:
      'Seeds for coin, and a watering can to go with them. Sell me some vegetables, or something to Ottar, and come back.',
    hello: 'Seeds, seeds! What are we growing today?',
    sold: 'Plant them in soil, water them daily, and be patient!',
    bye: 'Happy growing!',
    buys: ['carrot', 'potato', 'turnip', 'cabbage', 'wheat', 'mushroom'],
    wants: 'Nothing from the garden on you. I buy vegetables, wheat and glowcaps.',
    took: "Grown with love, I can tell! Here's your coin.",
  },
};
// The board that's open, or null while it's Ottar's; and its keeper when they're close enough to speak.
let shopKey = null;
let shopNpc = null;
// which side of the board is up: what its keeper makes ('make'), the next step up for the tools in hand ('tiers', where
// the shop has `tiers`), or what they buy from the player ('sell'). A shop with no `wares` opens on its tiers.
let shopTab = 'make';
const shopOf = () => SHOPS[shopKey];
const homeTab = () => (shopOf().wares ? 'make' : 'tiers');

export function openBoard(key) {
  const n = npcs.find((q) => q.look.id === key);
  shopKey = key;
  shopTab = homeTab();
  shopNpc = n && sameSpace(n) && Math.hypot(n.x - player.x, n.y - player.y) < 140 ? n : null;
  toggleTrade(true);
  if (!tradeOpen) {
    shopKey = shopNpc = null;
    return;
  }
  if (!shopNpc) return;
  if (unseen()) return spook(shopNpc, true);
  faceToward(shopNpc, player.x - shopNpc.x, player.y - shopNpc.y);
  npcSay(shopNpc, coinShown() ? shopOf().hello : shopOf().browse);
}
const wareName = (w) => w.name || (w.n > 1 ? `${w.n} ${ITEMS[w.id].plural}` : WARE_NAMES[w.id] || ITEMS[w.id].name);

// ---------- the shop signs ----------

const SIGN_REACH = 26;
let shopSigns = null;
const allSigns = () => (shopSigns ||= objects.filter((o) => o.key === 'shopSign'));

export function nearSign() {
  if (state.indoors || state.flight || state.sail || state.hop) return null;
  let best = null;
  let bd = SIGN_REACH;
  for (const o of allSigns()) {
    const d = Math.hypot(o.x - player.x, o.y - player.y);
    if (d < bd) [best, bd] = [o, d];
  }
  return best;
}

// Space reads the sign unless its keeper is the nearer one to talk to.
export function signFirst() {
  const o = nearSign();
  const n = o && nearNpc();
  return !!o && (!n || Math.hypot(o.x - player.x, o.y - player.y) < Math.hypot(n.x - player.x, n.y - player.y));
}

// The sign under a click on the world, if any.
export function signAt(x, y) {
  if (state.indoors) return null;
  const s = SPR.shopSign;
  return (
    allSigns().find((o) => x >= o.x - s.ox && x < o.x - s.ox + s.img.width && y >= o.y - s.oy - 1 && y <= o.y + 2) ||
    null
  );
}

// ---------- the ship at anchor ----------

// Ottar's ship lies at anchor in the bay for good, and he keeps to the beach beside it, day and night.
export const merchant = { state: 'away', ship: null, npc: null };

export function initTrade() {
  merchant.npc = npcs.find((n) => n.look.id === 'merchant');
  merchant.ship = Object.assign(addAbs('merchantShip', MERCHANT_DOCK.x, MERCHANT_DOCK.y), {
    facing: 'up',
    dir: 'up',
    hidden: true,
  });
  renderPurse();
}

const merchantHere = () => merchant.state === 'docked';

// Once the game's under way he's put in port, ship moored and him on the beach.
export function updateMerchant() {
  if (state.level) return; // not in the level editor (js/dev/level.js)
  if (!started) return;
  if (merchantHere()) return noticeMerchant();
  merchant.state = 'docked';
  merchant.ship.hidden = false;
  const n = merchant.npc;
  Object.assign(n, { x: MERCHANT_STAND.x * TILE, y: MERCHANT_STAND.y * TILE });
  n.home = { x: n.x, y: n.y };
  n.origin = { ...n.home };
}

// The first time the player has Ottar or his ship in view, out in the open world, his quest can start.
function noticeMerchant() {
  if (story.ottarSeen || state.indoors || deep.on || aloft()) return;
  const n = merchant.npc;
  const s = merchant.ship;
  if (onScreen(n.x, n.y, cam.x, cam.y, 0) || onScreen(s.x, s.y, cam.x, cam.y, 0)) setStoryFlag('ottarSeen');
}

// Box of water the merchant's hull takes up, for the longship to bump into.
export function merchantHull() {
  const o = merchant.ship;
  return o && !o.hidden ? shipBox(o.facing, o.x, o.y) : null;
}

export const hullsMeet = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

// Where to find him, for the villagers to mention.
export function merchantNews() {
  return "Ottar's ship is anchored in the bay. He's on the beach past the longship, buying fish, wool and ore for good coin.";
}

// ---------- coins ----------

// A gold, silver and copper coin, each with its count; `small` for prices in the trade panel.
export function coinsEl(c, small = false) {
  const el = Object.assign(document.createElement('span'), { className: small ? 'coins small' : 'coins' });
  const parts = coinParts(c);
  for (const p of small ? parts.filter((q, i) => q.n || (!c && i === 2)) : parts) {
    const img = icon(p.icon);
    img.style.width = `${SPR.icon[p.icon].width * 2}px`;
    el.append(img, Object.assign(document.createElement('b'), { textContent: p.n }));
  }
  return el;
}

export function renderPurse() {
  purseEl.hidden = !state.coins && !stats.sold;
  purseEl.replaceChildren(coinsEl(state.coins));
  purseEl.setAttribute('aria-label', coinWords(state.coins));
}

export function pay(c) {
  state.coins += c;
  renderPurse();
}

export function applySail() {
  SPR.ship.dirs = upgrades.sail ? SPR.silkSail : SPR.plainSail;
}

export const sailBoost = () => (upgrades.sail ? 1.3 : 1);

// ---------- the trade screen ----------

const tradeEl = document.getElementById('trade');
const tradeTitle = document.getElementById('trade-title');
const tradeCols = tradeEl.querySelector('.trade-cols');
const tradeSell = document.getElementById('trade-sell');
const tradeSellTitle = document.getElementById('trade-sell-title');
const tradeBuy = document.getElementById('trade-buy');
const tradeMode = document.getElementById('trade-mode');
const tradeTiers = document.getElementById('trade-tiers');
const tradeBuyTitle = document.getElementById('trade-buy-title');
const tradeHint = document.getElementById('trade-hint');
const tradePurse = document.getElementById('trade-purse');
const tradeClose = document.getElementById('trade-close');
export let tradeOpen = false;

export function tradeTalk(n) {
  if (n.look.id !== 'merchant') return false;
  const goods = Object.keys(PRICES).some(has);
  npcSay(
    n,
    goods
      ? "Ahh, a customer with goods! Let's see what you've got."
      : 'Welcome aboard! Fish, wool, iron, gold, I buy it all. Ten copper to the silver, ten silver to the gold. Have a look at my wares.',
  );
  faceToward(n, player.x - n.x, player.y - n.y);
  toggleTrade(true);
  return true;
}

export function icon(id) {
  const img = document.createElement('img');
  img.src = iconUrls[id] ||= SPR.icon[id].toDataURL();
  img.alt = '';
  img.style.width = `${SPR.icon[id].width * 3}px`;
  return img;
}

export function tradeButton(label, aria, key, on, fn) {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label, disabled: !on });
  b.setAttribute('aria-label', aria);
  b.dataset.key = key;
  b.addEventListener('click', fn);
  return b;
}

function renderTrade() {
  const focused = document.activeElement?.dataset?.key;
  const shop = shopOf();
  const selling = !!shop && shopTab === 'sell';
  const tiers = !!shop?.tiers && shopTab === 'tiers';
  tradeTitle.textContent = shop ? shop.title : "OTTAR'S SHIP";
  tradeSell.closest('section').hidden = !!shop && !selling;
  tradeBuy.closest('section').hidden = selling;
  tradeCols.classList.toggle('solo', !!shop);
  tradeMode.hidden = !shop;
  tradeMode.textContent = selling ? 'BACK' : 'SELL';
  tradeMode.setAttribute('aria-label', selling ? `Back to what ${shop.who} makes` : `Sell things to ${shop?.who}`);
  tradeTiers.hidden = !shop?.tiers || !shop.wares;
  tradeTiers.textContent = tiers ? 'BACK' : 'UPGRADES';
  tradeTiers.setAttribute(
    'aria-label',
    tiers ? `Back to what ${shop.who} makes` : `Upgrades ${shop?.who} can make to your tools`,
  );
  tradePurse.hidden = !!shop && !selling && !coinShown();
  tradePurse.replaceChildren(document.createTextNode('YOUR PURSE '), coinsEl(state.coins));
  tradeSellTitle.textContent = selling ? `SELL TO ${shop.who.toUpperCase()}` : 'SELL';
  const made = tiers ? 'UPGRADES' : 'MADE HERE';
  tradeBuyTitle.textContent = !shop
    ? 'BUY'
    : shop.sells
      ? 'FOR SALE'
      : coinShown()
        ? `${made}   ·   OR BUY FOR COIN`
        : made;
  tradeHint.hidden = !shop || selling;
  const earn = 'Press SELL to sell things here, or take your catch to the merchant Ottar, for coin to buy with.';
  if (shop)
    tradeHint.textContent = shop.sells
      ? coinShown()
        ? ''
        : earn
      : `Bring the makings and ask ${shop.who} to make it${coinShown() ? ', or buy it outright.' : `. ${earn}`}`;
  tradeHint.hidden ||= !tradeHint.textContent;
  if (unseen())
    Object.assign(tradeHint, {
      hidden: false,
      textContent: 'Nobody can see you to serve you. Take off the veil cloak to buy or sell.',
    });
  const priceEl = (c, each) => {
    const el = Object.assign(document.createElement('span'), { className: 'price' });
    el.append(coinsEl(c, true));
    if (each) el.append(' EACH');
    return el;
  };
  const buys = !shop ? Object.keys(PRICES) : selling ? shop.buys : [];
  const sell = buys.filter(has).map((id) => {
    const li = document.createElement('li');
    const k = bag[id];
    const name = ITEMS[id].name;
    const price = priceOf(id);
    li.append(
      icon(id),
      Object.assign(document.createElement('span'), { className: 'what', textContent: `${name} ×${k}` }),
      priceEl(price, true),
    );
    li.append(
      tradeButton('SELL 1', `Sell one ${name.toLowerCase()} for ${coinWords(price)}`, `sell1-${id}`, true, () =>
        sellItem(id, 1),
      ),
    );
    if (k > 1)
      li.append(
        tradeButton('ALL', `Sell all ${k} for ${coinWords(price * k)}`, `sellAll-${id}`, true, () => sellItem(id, k)),
      );
    return li;
  });
  if (!sell.length && (!shop || selling)) {
    const none = shop
      ? shop.wants
      : 'Nothing he wants. He buys fish, meat, hides, pelts, wool, iron, gold, glowcaps, pearls and treasure.';
    sell.push(Object.assign(document.createElement('li'), { className: 'none', textContent: none }));
  }
  tradeSell.replaceChildren(...sell);
  tradeBuy.replaceChildren(
    ...(selling ? [] : !shop ? WARES : tiers ? shop.tiers() : shop.wares()).map((w) => {
      const li = document.createElement('li');
      const owned = w.owned?.();
      const locked = !owned && w.locked?.();
      const name = wareName(w);
      const what = Object.assign(document.createElement('span'), { className: 'what' });
      what.append(
        Object.assign(document.createElement('b'), { textContent: name }),
        Object.assign(document.createElement('small'), { textContent: w.text }),
      );
      const canCraft = !owned && !locked && canCraftAtSmithy(w);
      if (shop && !owned && !shop.sells) what.append(makingsEl(w, shop, canCraft));
      if (canCraft) {
        const craft = tradeButton(
          'CRAFT',
          `Ask the smith to craft ${name.toLowerCase()}`,
          `craft-${w.id}-${w.tier || 0}`,
          true,
          () => craftWare(w),
        );
        const actions = document.createElement('span');
        actions.append(craft);
        what.append(actions);
      }
      if (locked)
        what.append(Object.assign(document.createElement('small'), { className: 'lock', textContent: locked }));
      li.classList.toggle('owned', !!owned);
      li.append(Object.assign(document.createElement('span'), { className: 'ware-icon' }), what);
      li.firstChild.append(iconImg(w.id));
      if (owned) li.append(Object.assign(document.createElement('span'), { className: 'price', textContent: 'OWNED' }));
      else if (!w.price) {
        if (coinShown())
          li.append(Object.assign(document.createElement('span'), { className: 'price', textContent: 'NOT FOR SALE' }));
      } else if (!shop || coinShown()) {
        const price = costOf(w);
        li.append(priceEl(price));
        const room = !bagFull(w.id);
        li.append(
          tradeButton(
            'BUY',
            `Buy ${name.toLowerCase()} for ${coinWords(price)}`,
            `buy-${w.id}-${w.tier || 0}`,
            state.coins >= price && room && !locked,
            () => buyWare(w),
          ),
        );
      }
      return li;
    }),
  );
  const again = focused && tradeEl.querySelector(`[data-key="${focused}"]:not(:disabled)`);
  (again || tradeEl.querySelector('ul button:not(:disabled)') || tradeClose).focus();
}

// What a board's ware is made from, with how much of each the player has; coin-only wares say so.
function wareNeeds(w) {
  return w.needs || (w.tier ? null : RECIPES.find((r) => r.item === w.id && !r.tier)?.needs);
}

function canCraftAtSmithy(w) {
  if (shopKey !== 'smith' || !shopNpc || shopNpc.craft || inNightHome(shopNpc) || !has('backpack')) return false;
  const recipe = recipeFor(wareName(w));
  if (!recipe || recipe.maker !== 'smith' || recipe.item !== w.id || recipe.tier !== w.tier) return false;
  const needs = Object.entries(recipe.needs || {});
  if (needs.length && !has('axe')) return false;
  if (!needs.every(([id, n]) => haveOf(id) >= n)) return false;
  return !bagFull(w.id) || held().length - freedBy(recipe.needs) < packSize();
}

function craftWare(w) {
  if (!tradeOpen || w.owned?.() || w.locked?.() || !canCraftAtSmithy(w)) return;
  const smith = shopNpc;
  askCraft(smith, wareName(w));
  if (smith.craft) toggleTrade(false, false);
}

function makingsEl(w, shop, canCraft) {
  const needs = wareNeeds(w);
  const el = Object.assign(document.createElement('small'), { className: 'makings' });
  if (!needs) {
    const free = !w.tier && RECIPES.some((r) => r.item === w.id && !r.tier);
    el.textContent = free ? `Free! Just ask ${shop.who}.` : 'Sold for coin only';
    return el;
  }
  const ready = Object.entries(needs).every(([id, n]) => haveOf(id) >= n);
  el.append('MAKINGS ');
  for (const [id, n] of Object.entries(needs)) {
    const have = Math.min(haveOf(id), n);
    const chip = Object.assign(document.createElement('span'), { className: have >= n ? 'need got' : 'need' });
    chip.append(iconImg(id, 1), `${ITEMS[id].name} ${have}/${n}`);
    chip.setAttribute('aria-label', `${ITEMS[id].name}, ${have} of ${n}`);
    el.append(chip);
  }
  if (ready && !canCraft && !w.locked?.())
    el.append(Object.assign(document.createElement('em'), { textContent: `Ready! Ask ${shop.who}.` }));
  return el;
}

function sellItem(id, k) {
  if ((bag[id] || 0) < k || unseen()) return;
  bag[id] -= k;
  stats.sold += k;
  pay(priceOf(id) * k);
  renderInventory();
  Sfx.coin();
  if (shopOf()) {
    if (shopNpc) npcSay(shopNpc, shopOf().took);
  } else if (id === 'goldenFish') npcSay(merchant.npc, "A golden fish! By the gods, I'll hang it over my bunk!");
  else if (id === 'glacierSturgeon')
    npcSay(
      merchant.npc,
      "The glacier sturgeon?! I'll need a bigger bunk. Sailors will come from every isle to see it!",
    );
  renderTrade();
}

// What a ware costs from this board's keeper: less for a friend (js/npcs/friendship.js).
const costOf = (w) =>
  friendPrice(
    npcs.find((n) => n.look.id === (shopKey || 'merchant')),
    w.price,
  );

function buyWare(w) {
  const price = costOf(w);
  if (!price || unseen() || state.coins < price || w.owned?.() || w.locked?.()) return;
  state.coins -= price;
  stats.bought++;
  if (w.buy) w.buy();
  else if (w.id === 'sail') {
    upgrades.sail = true;
    applySail();
    toast('UPGRADE', WARE_NAMES[w.id]);
  } else {
    give(w.id, w.n || 1);
    if (ITEMS[w.id].slots) toast('UPGRADE', `Backpack: ${packSize()} slots`);
  }
  renderPurse();
  Sfx.coin();
  Sfx.reward();
  if (shopOf()) {
    if (shopNpc) npcSay(shopNpc, shopOf().sold);
  } else
    npcSay(
      merchant.npc,
      {
        torch: 'One torch. Keep it out of the rain, friend.',
        arrow: 'Ten arrows, fresh from the fletchers of the south.',
        satchel: 'A good satchel, that. Southern leather, double stitched.',
        framePack: 'Carried that frame over half the mountains of Numina. Treat it kindly, friend.',
        goldenLure: "Golden lures! The fish can't resist a bit of shine.",
        sail: "Silk from the far east! I'll have it rigged by the time you reach your ship.",
        divingMask: 'Spit on the glass before you go under. Keeps it clear, friend.',
        swimFins: "Fins! You'll swim like a seal. Look like one too, mind.",
        divingHelmet: "Southern brass, that helmet. Breathe slow and it'll keep you down a whole minute.",
        glowLantern: 'Jelly from the deep, sealed in glass. It glows brighter the darker it gets.',
        divingBell:
          "A diving bell! I'll have it slung from your longship by the time you get aboard. Stop the ship and lower it with B.",
      }[w.id],
    );
  renderTrade();
}

export function toggleTrade(open = !tradeOpen, farewell = true) {
  if (open && (viewer.naming || mapOpen || journalOpen || fishLogOpen || dragonLogOpen)) return;
  tradeOpen = open;
  tradeEl.hidden = !open;
  keys.clear();
  if (open) {
    Sfx.door();
    renderTrade();
  } else {
    if (farewell && !unseen()) {
      if (!shopOf()) npcSay(merchant.npc, 'Fair winds! Come back when your nets are full.');
      else if (shopNpc) npcSay(shopNpc, shopOf().bye);
    }
    shopKey = shopNpc = null;
    shopTab = 'make';
  }
}

tradeClose.addEventListener('click', () => toggleTrade(false));
tradeMode.addEventListener('click', () => {
  shopTab = shopTab === 'sell' ? homeTab() : 'sell';
  renderTrade();
  if (shopTab === 'sell' && shopNpc && !unseen() && !shopOf().buys.some(has)) npcSay(shopNpc, shopOf().wants);
});
tradeTiers.addEventListener('click', () => {
  shopTab = shopTab === 'tiers' ? 'make' : 'tiers';
  renderTrade();
});
tradeEl.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' && !(e.code === 'KeyB' && shopKey)) return;
  e.preventDefault();
  e.stopPropagation();
  toggleTrade(false);
});
tradeEl.addEventListener('pointerdown', (e) => {
  if (e.target === tradeEl) toggleTrade(false);
});
