// What bites depends on where the line goes in. The fish log keeps tally, and the fisher has a word for each first catch.

import {
  DIR_VEC,
  ISLANDS,
  ITEMS,
  MAP_H,
  MAP_W,
  PAL,
  REEF_RINGS,
  ROOMS,
  SPR,
  Sfx,
  T,
  TILE,
  bag,
  burst,
  canUseTool,
  chips,
  countTag,
  dragonLogOpen,
  earshot,
  faceToward,
  give,
  has,
  hudScale,
  iced,
  iconImg,
  iconOf,
  iconUrls,
  inland,
  isle,
  itemLabel,
  journalOpen,
  keys,
  makeCanvas,
  map,
  mapOpen,
  muse,
  npcSay,
  picking,
  player,
  primary,
  rand,
  renderInventory,
  retile,
  seaDist,
  seaSplash,
  setTileAt,
  solidAt,
  standingOn,
  state,
  stats,
  tileAt,
  toast,
  toolPower,
  tradeOpen,
  viewer,
} from '../game.js';

// `size` is the range in cm and `where` fills the log once caught. Each water has its common fish and a rarer one or
// two, which bite `RARITY` times as often.
export const FISH = {
  fish: { zone: 'shallows', rarity: 'common', size: [18, 32], where: 'Shallow sea, close to shore' },
  mackerel: { zone: 'shallows', rarity: 'uncommon', size: [28, 46], where: 'Shallow sea, now and then' },
  pufferfish: { zone: 'shallows', rarity: 'rare', size: [14, 30], where: 'Shallow sea, very rarely' },
  cod: { zone: 'deep', rarity: 'common', size: [40, 95], where: 'Deep open sea' },
  anglerfish: { zone: 'deep', rarity: 'rare', size: [30, 80], where: 'Deep open sea, very rarely' },
  trout: { zone: 'lake', rarity: 'common', size: [24, 52], where: 'Lakes and rivers' },
  salmon: { zone: 'lake', rarity: 'uncommon', size: [50, 95], where: 'Lakes and rivers, now and then' },
  eel: {
    zone: 'volcano',
    rarity: 'common',
    size: [50, 130],
    where: 'Hot sea round the fire mountain, and the hot spring',
  },
  emberKoi: { zone: 'volcano', rarity: 'rare', size: [35, 70], where: 'Hot water by the fire mountain, very rarely' },
  cavefish: { zone: 'cave', rarity: 'common', size: [10, 22], where: 'The pool deep in the ice cave' },
  crystalFish: { zone: 'cave', rarity: 'rare', size: [12, 26], where: 'The ice cave pool, very rarely' },
  arcticChar: { zone: 'ice', rarity: 'common', size: [30, 60], where: 'Through a hole in a frozen lake' },
  frostPike: { zone: 'ice', rarity: 'uncommon', size: [60, 120], where: 'Under the lake ice, now and then' },
  glacierSturgeon: {
    zone: 'ice',
    rarity: 'legendary',
    size: [150, 290],
    where: 'Deep under the lake ice, once in a long while',
  },
  runeCarp: { zone: 'ruin', rarity: 'common', size: [30, 64], where: 'Inside the reefs round the ancient ruin' },
  veilfish: {
    zone: 'ruin',
    rarity: 'rare',
    size: [26, 52],
    where: "Inside the ruin's reefs, very rarely. Its skin makes an invisible cloak",
  },
  goldenFish: { zone: 'any', rarity: 'legendary', size: [30, 48], where: 'Anywhere at all, once in a long while' },
};
export const FISH_IDS = Object.keys(FISH);
const RARITY = { common: 1, uncommon: 0.18, rare: 0.05, legendary: 0.012 };
const GOLDEN_CHANCE = 0.025;

// One lure goes on the hook per cast, and is used up when a fish is landed with it. Fish bite `bite` times as soon,
// the rarer fish of each water come `boost` times as often, and a golden fish bites at the `golden` chance.
export const LURES = {
  featherLure: {
    bite: 0.8,
    boost: { uncommon: 2, rare: 1.5 },
    golden: 0.03,
    note: 'Bites come sooner; rarer fish a little oftener.',
  },
  spinner: {
    bite: 0.7,
    boost: { uncommon: 3, rare: 3 },
    golden: 0.04,
    note: 'Flashes silver. Rarer fish come three times as often.',
  },
  glowLure: {
    bite: 0.6,
    boost: { uncommon: 3, rare: 6 },
    golden: 0.05,
    note: "Glows in deep or dark water. The rarest fish can't resist it.",
  },
  goldenLure: {
    bite: 0.6,
    boost: { uncommon: 4, rare: 8 },
    golden: 0.12,
    note: 'Golden fish bite five times as often, and rare fish far oftener.',
  },
};
export const LURE_IDS = Object.keys(LURES);

// `caught[id]` = { n, best }; `told[id]` once the fisher has had his say about it.
export const fishLog = { caught: {}, told: {} };

function fishZone(x, y) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (ty >= MAP_H) {
    const room = Object.values(ROOMS).find(
      (r) => r.cave && tx >= r.rx && tx < r.rx + r.w && ty >= r.ry && ty < r.ry + r.h,
    );
    return room?.sea ? 'deep' : 'cave';
  }
  if (tileAt(tx, ty) === T.HOLE) return 'ice';
  if (tileAt(tx, ty) === T.SPRING) return 'volcano';
  if (inland[ty * MAP_W + tx]) return 'lake';
  const v = ISLANDS.find((i) => i.id === 'volcano');
  if (Math.hypot((tx - v.x) / (v.rx + 16), (ty - v.y) / (v.ry + 14)) < 1) return 'volcano';
  const r = isle('ruin');
  const outer = REEF_RINGS[REEF_RINGS.length - 1].grow;
  if (Math.hypot((tx - r.x) / (r.rx + outer[0]), (ty - r.y) / (r.ry + outer[1])) < 1) return 'ruin';
  return seaDist[ty * MAP_W + tx] >= 7 ? 'deep' : 'shallows';
}

// What takes the bait at the bobber's water.
export function pickFish(f) {
  const lure = LURES[f.lure];
  if (rand() < (lure ? lure.golden : GOLDEN_CHANCE)) return 'goldenFish';
  const zone = fishZone(f.x, f.y);
  const pool = FISH_IDS.filter((k) => FISH[k].zone === zone);
  const odds = pool.map((k) => RARITY[FISH[k].rarity] * (lure?.boost[FISH[k].rarity] || 1));
  let r = rand() * odds.reduce((a, b) => a + b, 0);
  return pool.find((k, i) => (r -= odds[i]) < 0) || pool[0];
}

// Lands the fish on the line and logs it (into the pack unless `keep` is false); returns which kind.
export function catchFish(f, keep = true) {
  const id = f.fish || pickFish(f);
  const golden = id === 'goldenFish';
  const legend = FISH[id].rarity === 'legendary';
  const [a, b] = FISH[id].size;
  const size = Math.round(a + (b - a) * rand() ** 1.6);
  if (keep) give(id);
  const log = fishLog.caught[id];
  if (!log) {
    fishLog.caught[id] = { n: 1, best: size };
    toast(
      legend
        ? 'LEGENDARY CATCH!'
        : FISH[id].rarity === 'common'
          ? 'NEW FISH'
          : `${FISH[id].rarity.toUpperCase()} CATCH!`,
      `${ITEMS[id].name}  ·  ${size} cm`,
    );
  } else {
    log.n++;
    if (size > log.best) {
      log.best = size;
      toast('NEW RECORD', `${ITEMS[id].name}  ·  ${size} cm`);
    }
  }
  if (legend)
    burst(
      player.x,
      player.y - 20,
      golden ? ['#f2c03a', '#fff0a0', '#ffffff'] : ['#8cc0da', '#e9f8ff', '#ffffff'],
      18,
      50,
    );
  if (fishLogOpen) renderFishLog();
  return id;
}

export const kindsCaught = () => FISH_IDS.filter((id) => fishLog.caught[id]).length;

// ---------- ice fishing ----------

// The pickaxe chops a hole through lake ice, though not through a dragon's frost, which thaws on its own. Holes
// skin back over once they've gone HOLE_FREEZE seconds without a line in them, and none opens right next to
// another, so a ring of them can never box anyone in.
const HOLE_HITS = 4;
const HOLE_REACH = 10;
const HOLE_FREEZE = 150;
export const holes = new Map();
let holeCut = null;

const lakeIce = (tx, ty) => ty < MAP_H && tileAt(tx, ty) === T.ICE && !iced.has(ty * MAP_W + tx);

// The tile just past the player's feet in the way they face, if it's lake ice the pickaxe could open; `near` marks
// one beside another hole.
export function iceAhead() {
  if (state.indoors || !has('pickaxe') || !canUseTool()) return null;
  const { x, y } = player;
  const [vx, vy] = DIR_VEC[player.dir];
  const back = vx + vy < 0;
  const [lo, hi] = vx ? [x - 5, x + 5] : [y - 4, y];
  const k = back ? Math.floor(lo / TILE) - 1 : Math.floor((hi - 0.001) / TILE) + 1;
  if ((back ? lo - (k + 1) * TILE : k * TILE - hi) > HOLE_REACH) return null;
  const tx = vx ? k : Math.floor(x / TILE);
  const ty = vx ? Math.floor((y - 2) / TILE) : k;
  if (!lakeIce(tx, ty) || standingOn(tx, ty) || solidAt(tx * TILE, ty * TILE, (tx + 1) * TILE, (ty + 1) * TILE))
    return null;
  let near = false;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) near ||= tileAt(tx + dx, ty + dy) === T.HOLE;
  return { tx, ty, near };
}

export function chipIce({ tx, ty }, tool) {
  if (!lakeIce(tx, ty) || standingOn(tx, ty)) return;
  const i = ty * MAP_W + tx;
  const at = { x: (tx + 0.5) * TILE, y: (ty + 0.8) * TILE };
  if (holeCut?.i !== i) holeCut = { i, hp: HOLE_HITS };
  chips(at, [PAL.ice, PAL.iceLight, '#ffffff'], 6, 4);
  Sfx.clang(0.4 * earshot(at.x, at.y));
  if ((holeCut.hp -= toolPower(tool)) > 0) return;
  holeCut = null;
  setTileAt(i, T.HOLE);
  holes.set(i, 0);
  retile([[tx, ty]]);
  seaSplash(at.x, at.y - 4, 0.5);
  Sfx.splash(0.4);
  if (!stats.iceHoles++) muse("Through the ice! There's dark water down there. Now for the rod...");
}

export function updateHoles(dt) {
  const f = player.fishing;
  const fished = f && !f.boat ? Math.floor(f.y / TILE) * MAP_W + Math.floor(f.x / TILE) : -1;
  for (const [i, t] of holes) {
    if (i === fished || t + dt < HOLE_FREEZE) {
      holes.set(i, i === fished ? 0 : t + dt);
      continue;
    }
    holes.delete(i);
    if (map[i] !== T.HOLE) continue;
    setTileAt(i, T.ICE);
    retile([[i % MAP_W, Math.floor(i / MAP_W)]]);
  }
}

// ---------- the fisher's commentary ----------

const FISHER_SAYS = {
  fish: "A herring! That's how every angler starts. Fry it, salt it, or feed it to a dragon.",
  cod: "A cod from the deep! You took the longship out, didn't you? Proper fisherfolk now.",
  trout: 'Trout! Sweet as honey, from fresh water. The lake by the village is full of them.',
  eel: 'A fire eel?! From the hot water by the volcano? Hold it by the tail, they bite!',
  cavefish: "A cave fish... no eyes at all! Where did you find that? Brr, it's cold as ice.",
  mackerel: 'A mackerel! Look at those stripes. Quick little things, they go for anything shiny.',
  pufferfish: "A pufferfish! Look at it swell up. Mind the spines, and whatever you do, don't eat the wrong bit.",
  salmon: 'A salmon, from fresh water! Strong as an ox, those. You did well to land it.',
  anglerfish: "By the gods, what IS that? An anglerfish, from the very bottom of the deep. It's got its own lantern!",
  emberKoi: "An ember koi! I've heard of them but never seen one. It's still warm!",
  crystalFish: 'A crystal fish... you can see right through it! The hermit will never believe this.',
  arcticChar:
    'An arctic char! You fished through the ice? Look at that red belly. Best eating there is, in the cold months.',
  frostPike:
    'A frost pike! Look at the teeth on it. They lurk under the ice all winter, waiting for something to swim by.',
  glacierSturgeon:
    'Is that... the glacier sturgeon? My grandfather swore it was real, older than the ice itself. And you pulled it up through a hole!',
  runeCarp:
    "A rune carp, from the ruin? Look at its scales, marked like the old stones. Some say they've swum round that isle since the towers stood.",
  veilfish:
    "Where's... oh! It's right there in your hand, I just can't see it. A veilfish! Take that to the seamstress. Its skin makes a cloak nobody can see.",
  goldenFish:
    "By Odin's beard... a GOLDEN FISH! Forty winters I've fished and never landed one. The merchant would pay a fortune for that.",
};

// The first time the fisher sees a new kind in your bag (or your log), he has something to say.
export function fisherTalk(n) {
  if (n.look.id !== 'fisher' || !has('fishLog')) return false;
  const id = FISH_IDS.find((k) => fishLog.caught[k] && !fishLog.told[k]);
  if (!id) return false;
  fishLog.told[id] = true;
  const left = FISH_IDS.length - kindsCaught();
  npcSay(
    n,
    `${FISHER_SAYS[id]}${left ? '' : " And that's every fish in these waters. You're a master angler, {name}!"}`,
  );
  faceToward(n, player.x - n.x, player.y - n.y);
  return true;
}

// The fisher's standing tip: where to find a fish the log is still missing.
export function fisherTip() {
  const id = FISH_IDS.find((k) => !fishLog.caught[k]);
  return {
    fish: 'Start simple, {name}: cast off the jetty. The herring practically jump on the hook.',
    cod: "Want a big one? Sail the longship out into the deep sea and cast from the deck. That's where the cod are.",
    trout: 'Try the lake by the village sometime. Fresh water, fresh fish. Trout, mostly.',
    eel: 'The water round the fire mountain runs hot. Something lives in it, red as embers. Fire eels!',
    cavefish:
      "The hermit swears there's a pool inside the ice cave on the frozen isle, with pale fish in it. Bring a torch.",
    mackerel:
      "Mackerel dart about the shallows, but they're choosy. A feather lure or a spinner from my shack gets their attention.",
    pufferfish:
      'Now and then a pufferfish wanders into the shallows. Round as a ball and twice as grumpy. A spinner helps.',
    salmon: "There's salmon in the lake, now and then. Put a lure on and be patient.",
    anglerfish: "Out in the deep there's a fish with its own lantern. They say a glow lure fools it.",
    emberKoi: 'Among the fire eels by the volcano swims an ember koi, once in a blue moon. Try a glow lure.',
    crystalFish: 'The ice cave pool hides a fish clear as glass. Rare as rubies. Take your best lure.',
    arcticChar:
      "The lake on the frozen isle is iced over, but there's fish under it. Chop a hole with your pickaxe and drop a line in.",
    frostPike:
      "Under the frozen isle's lake ice there are pike, long as your arm. A spinner tempts them. Hold on tight!",
    glacierSturgeon:
      "There's a tale of a sturgeon under the frozen isle's lake, longer than a longship's oar. It almost never bites, and when it does it pulls like a troll. Keep at it.",
    runeCarp:
      "Inside the reefs round the ancient ruin the water's still as glass, and there are carp in it with runes on their scales.",
    veilfish:
      'Among the rune carp at the ruin swims a fish you can see right through: the veilfish. A glow lure helps. Its skin makes an invisible cloak!',
    goldenFish:
      "Every so often there's a golden fish, anywhere at all. The merchant sells a golden lure that tempts them.",
  }[id];
}

// ---------- the fish log screen ----------

export const fishLogBtn = document.getElementById('fishlog-btn');
const fishLogEl = document.getElementById('fishlog');
const fishLogSum = document.getElementById('fishlog-sum');
const fishLogList = document.getElementById('fishlog-list');
const fishLogClose = document.getElementById('fishlog-close');
export let fishLogOpen = false;
const silhouettes = {};

function silhouette(id) {
  if (silhouettes[id]) return silhouettes[id];
  const src = SPR.icon[id];
  const c = makeCanvas(src.width, src.height);
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#000000';
  g.fillRect(0, 0, c.width, c.height);
  return (silhouettes[id] = c.toDataURL());
}

const LOG_ORDER = ['common', 'uncommon', 'rare', 'legendary'];
const byRarity = FISH_IDS.toSorted((a, b) => LOG_ORDER.indexOf(FISH[a].rarity) - LOG_ORDER.indexOf(FISH[b].rarity));

export function giveFishLog() {
  bag.fishLog = 1;
  fishLogBtn.hidden = false;
}

function renderFishLog() {
  fishLogSum.textContent = `${kindsCaught()} OF ${FISH_IDS.length} KINDS CAUGHT`;
  fishLogList.replaceChildren(
    ...byRarity.map((id) => {
      const got = fishLog.caught[id];
      const li = document.createElement('li');
      li.className = got ? 'fish got' : 'fish';
      const img = document.createElement('img');
      img.src = got ? (iconUrls[id] ||= SPR.icon[id].toDataURL()) : silhouette(id);
      img.alt = '';
      img.style.width = `${SPR.icon[id].width * 3}px`;
      const name = Object.assign(document.createElement('h3'), { textContent: got ? ITEMS[id].name : '???' });
      li.append(img, name);
      if (got) li.append(Object.assign(document.createElement('p'), { textContent: FISH[id].where }));
      if (FISH[id].rarity !== 'common')
        li.append(
          Object.assign(document.createElement('p'), {
            className: `rarity ${FISH[id].rarity}`,
            textContent: FISH[id].rarity.toUpperCase(),
          }),
        );
      if (got)
        li.append(
          Object.assign(document.createElement('p'), {
            className: 'tally',
            textContent: `CAUGHT ${got.n}  ·  BEST ${got.best} CM`,
          }),
        );
      return li;
    }),
  );
}

export function toggleFishLog(open = !fishLogOpen) {
  if (open && (!has('fishLog') || viewer.naming || mapOpen || journalOpen || dragonLogOpen || tradeOpen)) return;
  fishLogOpen = open;
  fishLogEl.hidden = !open;
  fishLogBtn.setAttribute('aria-expanded', String(open));
  keys.clear();
  if (open) {
    Sfx.door();
    renderFishLog();
    fishLogClose.focus();
  } else {
    fishLogBtn.blur();
  }
}

fishLogBtn.addEventListener('click', () => toggleFishLog());
fishLogClose.addEventListener('click', () => toggleFishLog(false));
fishLogEl.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' && e.code !== 'KeyL') return;
  e.preventDefault();
  e.stopPropagation();
  toggleFishLog(false);
});
fishLogEl.addEventListener('pointerdown', (e) => {
  if (e.target === fishLogEl) toggleFishLog(false);
});

// ---------- the lure on the hook ----------

// With the rod picked and lures in the bag, a button beside the rod shows the one each cast goes out with; pressing it
// folds out the lures carried underneath to pick another, and N steps to the next. It's the last one cast with until
// that runs out, and then the first one left. A bare hook, once picked, holds too (`lureChoice` null; undefined is
// unpicked). While the tools are spread out to pick from, it keeps out of the way.
state.lureChoice = undefined;
export let lureTrayOpen = false;

export const lureOn = () =>
  state.lureChoice === null ? null : has(state.lureChoice) ? state.lureChoice : LURE_IDS.find(has) || null;
const lureShown = () => primary() === 'rod' && !picking() && LURE_IDS.some(has);
const lureName = (id) => (id ? ITEMS[id].name : 'Bare hook');
const hookIcon = () => Object.assign(document.createElement('i'), { className: 'hook' });

function chooseLure(id) {
  lureTrayOpen = false;
  if (id !== lureOn()) muse(id ? `${ITEMS[id].name} on the hook.` : 'Bare hook it is. That saves my lures.');
  state.lureChoice = id;
  renderInventory();
  Sfx.drop();
}

export function toggleLureTray(open = !lureTrayOpen) {
  lureTrayOpen = open;
  renderInventory();
  Sfx.drop();
}

// N: the next lure carried, then the bare hook, and round again.
export function nextLure() {
  if (!lureShown()) return;
  const ids = [...LURE_IDS.filter(has), null];
  chooseLure(ids[(ids.indexOf(lureOn()) + 1) % ids.length]);
}

// A lure is spent once a fish is landed on it.
export function useLure(id) {
  if (!id || !has(id)) return;
  bag[id]--;
  renderInventory();
  if (!has(id))
    muse(
      `That was my last ${ITEMS[id].name.toLowerCase()}.${lureOn() ? ` On with a ${ITEMS[lureOn()].name.toLowerCase()}.` : ''}`,
    );
}

// The button and its tray, for the rod's slot on the hotbar; null while it's not shown.
export function lureControl() {
  if (!lureShown()) {
    lureTrayOpen = false;
    return null;
  }
  const on = lureOn();
  const box = Object.assign(document.createElement('div'), { className: 'lure' });
  const btn = Object.assign(document.createElement('button'), {
    type: 'button',
    className: 'lure-btn toggle',
    title: `${lureName(on)} (N)`,
  });
  btn.dataset.key = 'N';
  btn.setAttribute('aria-expanded', String(lureTrayOpen));
  btn.setAttribute('aria-label', `Lure: ${on ? `${itemLabel(on)}` : 'bare hook'}. Press to pick another`);
  btn.append(on ? iconImg(on, hudScale(iconOf(on))) : hookIcon());
  const n = on && countTag(on);
  if (n) btn.append(n);
  box.append(btn);
  if (lureTrayOpen) {
    const tray = Object.assign(document.createElement('section'), { className: 'lure-tray' });
    const head = Object.assign(document.createElement('h3'), { textContent: 'LURE ' });
    head.append(Object.assign(document.createElement('small'), { textContent: lureName(on) }));
    const list = document.createElement('ul');
    list.replaceChildren(
      ...[...LURE_IDS.filter(has), null].map((id) => {
        const li = document.createElement('li');
        li.classList.toggle('on', id === on);
        const b = Object.assign(document.createElement('button'), {
          type: 'button',
          title: id ? `${ITEMS[id].name}: ${LURES[id].note}` : 'Bare hook: saves your lures',
        });
        b.dataset.lure = id || '';
        b.setAttribute('aria-label', id ? `${itemLabel(id)}. ${LURES[id].note}` : 'Bare hook. Saves your lures');
        b.setAttribute('aria-pressed', String(id === on));
        b.append(id ? iconImg(id, 2) : hookIcon());
        const c = id && countTag(id);
        if (c) b.append(c);
        li.append(b);
        return li;
      }),
    );
    tray.append(head, list);
    box.append(tray);
  }
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    b.blur();
    if (b === btn) toggleLureTray();
    else chooseLure(b.dataset.lure || null);
  });
  return box;
}
