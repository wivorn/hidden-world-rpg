// The quest journal: each quest shows up once the player hears of it, and ticks off its steps as they happen.
// Starts and steps are worked out from the game itself, then remembered so they stay ticked.

import {
  CHALLENGES,
  DEEP_SITES,
  FISH_IDS,
  MOMENTS,
  NURSERY_DAYS,
  NURSERY_WOOD,
  POIS,
  ROOST_DAYS,
  ROOST_WOOD,
  RUIN_ORDER,
  STAGES,
  Sfx,
  TINKER,
  WEATHER,
  archery,
  dateOf,
  dog,
  dragonLogBtn,
  dragonLogOpen,
  dragons,
  eggs,
  emitEvent,
  fishLog,
  flashMenu,
  flockAsked,
  flockDone,
  friendName,
  grottoEgg,
  has,
  hasMap,
  haveOf,
  hawk,
  hearts,
  iceRing,
  inPen,
  keys,
  kindsCaught,
  mapOpen,
  npcs,
  nursery,
  nurseryTrees,
  nurseryTreesLeft,
  onEvent,
  pal,
  playerSaw,
  precipitation,
  rodCount,
  roost,
  roosting,
  ruin,
  ruinEgg,
  seabed,
  sheep,
  siteTrees,
  skyEgg,
  snowy,
  sphinx,
  started,
  state,
  stats,
  story,
  timeOfDay,
  tinker,
  torEgg,
  torSky,
  touchWords,
  treesLeft,
  viewer,
  weather,
} from '../game.js';

// started quests and steps done, by id; and what the player has found out (DISCOVERIES), by id, with the day
export const journal = { started: {}, done: {}, found: {} };
export const npcBy = (id) => npcs.find((n) => n.look.id === id);
export const eggPast = (stage) => STAGES.indexOf(state.eggStage) >= STAGES.indexOf(stage);

// `text` may be a function, for steps that count something.
export const QUESTS = [
  {
    id: 'backpack',
    title: 'Off You Go',
    start: () => story.momBag > 0 || has('backpack'),
    steps: [{ id: 'backpack', text: 'Pick up your backpack at home', done: () => has('backpack') }],
  },
  {
    id: 'axe',
    title: 'Every Viking Needs an Axe',
    start: () => story.momAxe > 0 || has('axe'),
    steps: [{ id: 'axe', text: 'Visit the smith at the forge', done: () => has('axe') }],
  },
  {
    id: 'map',
    title: 'The Old Sea Map',
    start: () => npcBy('chief').tipTold > 0 || hasMap(),
    steps: [{ id: 'map', text: 'Take the map from the wall of the great hall', done: hasMap }],
  },
  {
    id: 'sheep',
    title: 'Runaway Sheep',
    start: () => flockAsked || flockDone,
    steps: [
      {
        id: 'sheep',
        text: () => `Herd the sheep back into the pen (${sheep.filter(inPen).length}/${sheep.length})`,
        done: () => flockDone,
      },
    ],
  },
  {
    id: 'dog',
    title: "Where's Fred?",
    start: () => dog.asked || dog.state !== 'lost',
    steps: [
      { id: 'dogFound', text: 'Find Fred in the forest past the west gate', done: () => dog.state !== 'lost' },
      { id: 'dogHome', text: 'Carry him home to the girl in the village', done: () => dog.state === 'home' },
    ],
  },
  {
    id: 'iron',
    title: 'Iron from the Fire Mountain',
    start: () => dog.state === 'home' || has('iron') || has('pickaxe'),
    steps: [
      { id: 'pickaxe', text: 'Ask the smith for a pickaxe (2 wood, 1 iron)', done: () => has('pickaxe') },
      {
        id: 'ironJacket',
        text: 'Ask the seamstress for a fireproof jacket (2 fire eels, 2 wool). The volcano is too hot without one',
        done: () => has('fireJacket') || stats.ore > 0,
      },
      { id: 'ore', text: 'Mine iron ore on the volcano isle', done: () => stats.ore > 0 },
    ],
  },
  {
    id: 'bow',
    title: 'A Bow of Your Own',
    start: () => npcBy('archer').tipTold > 0 || npcBy('weaver').tipTold > 0 || haveOf('string') > 0 || has('bow'),
    steps: [
      {
        id: 'string',
        text: 'Bring wool to the weaver to spin into string, in any colour you like',
        done: () => haveOf('string') > 0 || has('bow'),
      },
      { id: 'bow', text: 'Ask the smith for a bow (1 wood, 1 string)', done: () => has('bow') },
    ],
  },
  {
    id: 'egg',
    title: 'The Dragon Egg',
    start: () => eggPast('carried') || POIS.find((p) => p.id === 'ruin').learned,
    steps: [
      {
        id: 'reach',
        text: 'Find a way through the reefs to the ancient ruin',
        done: () => eggPast('carried') || stats.ruinLanded > 0,
      },
      {
        id: 'stones',
        text: () =>
          `At night, touch all nine rune stones in order. The walls show the start; the sailor's note in a skerry chest has the rest${ruinEgg && ruin.step && !ruin.solved ? ` (${ruin.step}/${RUIN_ORDER.length})` : ''}`,
        done: () => eggPast('carried') || ruin.solved,
      },
      { id: 'egg', text: 'Take the dragon egg', done: () => eggPast('carried') },
      {
        id: 'eggChief',
        text: 'Show the egg to the chief',
        done: () => story.chiefEgg || story.hermitEgg || eggPast('warming'),
      },
      {
        id: 'eggHermit',
        text: 'Take the egg to the old hermit on the north-east isle',
        done: () => story.hermitEgg || eggPast('warming'),
      },
      {
        id: 'eggJacket',
        text: 'Get a fireproof jacket from the seamstress (2 fire eels, 2 wool) and put it on',
        done: () => state.outfit === 'fireJacket' || eggPast('warming'),
      },
      {
        id: 'hatch',
        text: 'Climb up through the cave at the foot of the fire mountain and throw the egg into the lava pool at the top, or drop it into the crater from dragonback',
        done: () => eggPast('hatched'),
      },
      {
        id: 'grow',
        text: "Feed your dragon fish till it's grown: fish from the longship, or put a fish down and tell it to eat",
        done: () => eggPast('grown'),
      },
    ],
  },
  {
    id: 'saddle',
    title: 'Saddle Up',
    start: () => eggPast('grown'),
    steps: [
      {
        id: 'made',
        text: 'Bring the tanner 3 hides and ask for a saddle',
        done: () => has('saddle') || dragons.some((d) => d.saddled),
      },
      {
        id: 'on',
        text: 'Stand by your grown dragon and press SPACE to strap the saddle on',
        done: () => dragons.some((d) => d.saddled),
      },
      { id: 'fly', text: 'Climb on with SPACE and take to the skies', done: () => stats.flown > 0 },
    ],
  },
  {
    id: 'roost',
    title: 'A Roost for Dragons',
    start: () => roost.asked,
    steps: [
      {
        id: 'clear',
        text: () =>
          `Fell the pines between the hermit's stakes (${siteTrees.length - treesLeft()}/${siteTrees.length})`,
        done: () => roost.built || !treesLeft(),
      },
      { id: 'build', text: `Bring ${ROOST_WOOD} wood and build the roost between the stakes`, done: () => roost.built },
      {
        id: 'leave',
        text: 'Bring two grown dragons and tell them to stay at the roost',
        done: () => roost.bred.length > 0 || roosting().length >= 2,
      },
      {
        id: 'laid',
        text: `Wait ${ROOST_DAYS} days for an egg to turn up in the nest`,
        done: () => roost.bred.length > 0,
      },
      {
        id: 'newKind',
        text: 'Hatch it in the volcano: a kind of dragon never seen before',
        done: () => dragons.some((d) => d.species.startsWith('bred')),
      },
    ],
  },
  {
    id: 'nursery',
    title: 'A Nursery for Hatchlings',
    start: () => nursery.asked,
    steps: [
      {
        id: 'nurseryClear',
        text: () =>
          `Fell the trees between the stakes west of the hermit's hut (${nurseryTrees.length - nurseryTreesLeft()}/${nurseryTrees.length})`,
        done: () => nursery.built || !nurseryTreesLeft(),
      },
      {
        id: 'nurseryBuild',
        text: `Bring ${NURSERY_WOOD} wood and build the nursery between the stakes`,
        done: () => nursery.built,
      },
      {
        id: 'nurseryLeave',
        text: 'Bring a baby dragon and tell it to stay at the nursery',
        done: () => nursery.raised > 0 || dragons.some((d) => d.nursery),
      },
      {
        id: 'nurseryRaised',
        text: `Let it grow up there, a size every ${NURSERY_DAYS} days`,
        done: () => nursery.raised > 0,
      },
    ],
  },
  {
    id: 'cook',
    title: 'A Hot Meal',
    start: () => npcBy('baker').tipTold > 0 || stats.cooked > 0,
    steps: [
      { id: 'cooked', text: 'Grill a fish or bake an apple over a fire', done: () => stats.cooked > 0 },
      { id: 'ate', text: "Eat it while it's hot", done: () => stats.ate > 0 },
    ],
  },
  {
    id: 'hunt',
    title: 'The Hunt',
    start: () => has('bow') || stats.hunted > 0,
    steps: [
      {
        id: 'hunted',
        text: 'Hunt a rabbit, deer or boar for meat. Deer graze in the western forest',
        done: () => stats.hunted > 0,
      },
      { id: 'roasted', text: 'Roast the meat over a fire', done: () => stats.roasted > 0 },
      {
        id: 'boar',
        text: 'Bring down a wild boar. Raise a shield as it charges and it bounces off!',
        done: () => stats.boar > 0,
      },
    ],
  },
  {
    id: 'fishlog',
    title: 'Fill the Fish Log',
    start: () => has('fishLog'),
    steps: [
      {
        id: 'fishlog',
        text: () => `Catch every kind of fish (${kindsCaught()}/${FISH_IDS.length}). Press L to read the log`,
        done: () => kindsCaught() >= FISH_IDS.length,
      },
    ],
  },
  {
    id: 'veil',
    title: 'The Invisible Cloak',
    start: () => stats.ruinLanded > 0 || !!fishLog.caught.veilfish || has('veilCloak'),
    steps: [
      {
        id: 'veilfish',
        text: "Catch a veilfish in the water inside the ancient ruin's reefs. It's rare: try a glow lure",
        done: () => !!fishLog.caught.veilfish || has('veilCloak'),
      },
      {
        id: 'veilSewn',
        text: 'Ask the seamstress for an invisible cloak (1 veilfish, 2 wool, 1 string)',
        done: () => has('veilCloak'),
      },
      {
        id: 'veilWorn',
        text: 'Put on the cloak (I) and walk right up to a deer without it running off',
        done: () => state.outfit === 'veilCloak',
      },
    ],
  },
  {
    id: 'trade',
    title: 'The Merchant in the Bay',
    start: () => story.ottarSeen > 0 || stats.sold > 0,
    steps: [
      { id: 'sold', text: () => 'Sell something to Ottar, on the beach by his ship', done: () => stats.sold > 0 },
      { id: 'bought', text: 'Buy something with your coins', done: () => stats.bought > 0 },
    ],
  },
  {
    id: 'fletch',
    title: 'Feathers and Fletching',
    start: () => archery.intro || has('feather'),
    steps: [
      {
        id: 'feather',
        text: 'Chase a hen in the farmyard until she drops a feather',
        done: () => has('feather') || stats.fletched > 0,
      },
      { id: 'fletch', text: 'Ask the archer for arrows (1 wood, 1 stone, 1 feather)', done: () => stats.fletched > 0 },
    ],
  },
  {
    id: 'archery',
    title: "The Archer's Challenges",
    start: () => archery.active || archery.stage > 0,
    steps: CHALLENGES.map((c, i) => ({
      id: `archery${i}`,
      text: () => `${c.title}${archery.active && archery.stage === i && c.progress ? c.progress() : ''}`,
      done: () => archery.stage > i,
    })),
  },
  {
    id: 'cave',
    title: 'The Ice Cave',
    start: () => POIS.find((p) => p.id === 'cave').learned || stats.caves > 0,
    steps: [
      {
        id: 'coat',
        text: 'Get a thick fur coat from the seamstress (4 hides, 2 wool). The frozen isle is too cold without one',
        done: () => has('furCoat') || stats.caves > 0,
      },
      {
        id: 'torch',
        text: 'Get a torch: the smith makes one from 1 wood and 1 wool. Ready it and press F to light it',
        done: () => has('torch') || stats.caves > 0,
      },
      {
        id: 'iceMelted',
        text: 'Melt a way through the ring of ice round the cave mouth',
        done: () => iceRing.some((o) => o.hidden) || stats.caves > 0,
      },
      { id: 'caveFound', text: 'Go inside the ice cave on the frozen isle', done: () => stats.caves > 0 },
      {
        id: 'caveEnd',
        text: 'Find what waits at the far end of the cave',
        done: () => eggs.find((e) => e.species === 'lightFury').state !== 'wild',
      },
    ],
  },
  {
    id: 'sphinx',
    title: "The Sphinx's Riddles",
    start: () => POIS.find((p) => p.id === 'speck').learned || sphinx.met,
    steps: [
      { id: 'sphinxMet', text: 'Find the sphinx on the dune isle, far to the south', done: () => sphinx.met },
      {
        id: 'riddles',
        text: () => `Answer its three riddles. Press ENTER to speak (${sphinx.step}/3)`,
        done: () => sphinx.solved,
      },
      {
        id: 'sandEgg',
        text: 'Find the dragon egg in the sand cave',
        done: () => eggs.find((e) => e.species === 'terribleTerror').state !== 'wild',
      },
    ],
  },
  {
    id: 'tinker',
    title: 'Crafting',
    start: () => tinker.told || tinker.known.size > 0,
    steps: [
      {
        id: 'tinkerFirst',
        text: 'Press C and put things together to discover something new',
        done: () => tinker.known.size > 0,
      },
      {
        id: 'tinkerAll',
        text: () => `Discover everything there is to make (${tinker.known.size}/${TINKER.length}). Ask villagers how`,
        done: () => tinker.known.size >= TINKER.length,
      },
    ],
  },
  {
    id: 'hawk',
    title: "Old Bjorn's Cache",
    start: () => POIS.find((p) => p.id === 'hawk').learned || stats.hawkTop > 0,
    steps: [
      { id: 'hawkTop', text: 'Get up the cliffs of Hawk Rock, out to the west', done: () => stats.hawkTop > 0 },
      { id: 'hawkAcross', text: 'Find a way across the rapids', done: () => stats.hawkAcross > 0 },
      { id: 'hawkCache', text: "Get through to the cairn and open Old Bjorn's cache", done: () => hawk.opened },
    ],
  },
  {
    id: 'tor',
    title: 'The Storm on the Tor',
    start: () => POIS.find((p) => p.id === 'tor').learned || story.torLanded > 0,
    steps: [
      {
        id: 'torLanded',
        text: "Go ashore on Stormcrown Tor, far out east past the hermit's isle",
        done: () => story.torLanded > 0,
      },
      {
        id: 'torSeen',
        text: 'Find what lies on the barrow at the top. It only shows in the rain',
        done: () => story.torSeen > 0,
      },
      {
        id: 'torRods',
        text: () => `Set a lightning rod in each of the six sockets round the barrow (${rodCount()}/6)`,
        done: () => rodCount() === 6 || torEgg.state === 'hatched',
      },
      { id: 'torHatched', text: 'Find a way to crack the egg', done: () => torEgg.state === 'hatched' },
    ],
  },
  {
    id: 'maelstrom',
    title: 'Down the Maelstrom',
    start: () => POIS.find((p) => p.id === 'maelstrom').learned || stats.maelstrom > 0,
    steps: [
      {
        id: 'maelstromIn',
        text: 'Sail into the maelstrom, far out in the south-eastern sea',
        done: () => stats.maelstrom > 0,
      },
      {
        id: 'grottoEgg',
        text: 'Ride the currents of the drowned grotto to the dragon egg',
        done: () => grottoEgg().state !== 'wild',
      },
      { id: 'jetOut', text: 'Find a way back up to the sea', done: () => stats.jetRides > 0 },
    ],
  },
  {
    id: 'skyIsle',
    title: 'Above the Clouds',
    start: () => POIS.find((p) => p.id === 'skyIsle').learned || stats.skyRises > 0,
    steps: [
      { id: 'skyRise', text: 'On dragonback, fly up above the clouds (U)', done: () => stats.skyRises > 0 },
      {
        id: 'skyIsleFound',
        text: 'Find the island floating on the clouds, high over the eastern sea',
        done: () => stats.skyIsle > 0,
      },
      {
        id: 'skyRainbow',
        text: 'Turn the prisms with dragon breath and bring the sunbeam to the great prism',
        done: () => stats.rainbow > 0,
      },
      {
        id: 'skyEgg',
        text: 'Scoop up the egg from the nest the rainbow uncovers',
        done: () => skyEgg().state !== 'wild',
      },
    ],
  },
  {
    id: 'deep',
    title: 'The World Beneath the Waves',
    start: () => stats.dives > 0 || stats.orcaFed > 0 || POIS.some((p) => DEEP_SITES[p.id] && p.learned),
    steps: [
      { id: 'deepDive', text: 'Swim out from a beach and dive beneath the waves (U)', done: () => stats.dives > 0 },
      {
        id: 'deepPearl',
        text: 'Prise a pearl from a giant clam out on the reef. A diving mask from Ottar lets you dive that deep',
        done: () => stats.pearls > 0,
      },
      {
        id: 'deepOrca',
        text: 'Make friends with an orca: toss it a fish while it pokes its head up to look at you',
        done: () => pal.friend,
      },
      {
        id: 'deepWreck',
        text: 'Find the longship that sank south of the bay, down in the deep water, and open its treasure chest',
        done: () => seabed().chests.some((c) => c.wreck && c.opened),
      },
      {
        id: 'deepTrench',
        text: 'Get down into the abyss trench, far out to the south-west, and find what glows at the bottom',
        done: () => stats.trench > 0,
      },
    ],
  },
];

const questDone = (q) => q.steps.every((s) => journal.done[s.id]);
const stepText = (s) => touchWords(typeof s.text === 'function' ? s.text() : s.text);

let journalT = 0;

// a story flag can start a quest: check straight away rather than at the next half-second check
onEvent('storyFlag', () => {
  journalT = 0;
});

export function updateJournal(dt) {
  if (state.level) return; // not in the level editor (js/dev/level.js)
  if (!started || (journalT -= dt) > 0) return;
  journalT = 0.5;
  // the dragon log turns up with the first dragon
  dragonLogBtn.hidden = !dragons.length;
  for (const q of QUESTS) {
    if (!journal.started[q.id]) {
      if (!q.start()) continue;
      journal.started[q.id] = true;
      toast('NEW QUEST', q.title);
    }
    const was = questDone(q);
    for (const s of q.steps) {
      if (journal.done[s.id] || !s.done()) continue;
      journal.done[s.id] = true;
      emitEvent('questStep', { quest: q.id, step: s.id });
    }
    if (!was && questDone(q)) toast('QUEST COMPLETE', q.title);
  }
  // the journal turns up with the backpack
  journalBtn.hidden = !has('backpack');
  if (journalOpen) renderJournal();
}

// ---------- toasts ----------

const toastEl = document.getElementById('toast');
const toasts = [];
let toastTimer = null;

// `setting` for one telling the player what a setting they turned on or off does now.
export function toast(kind, text, setting = false) {
  toasts.push([kind, text, setting]);
  if (!toastTimer) nextToast();
  if (has('backpack')) flashJournalButton();
}

function nextToast() {
  const t = toasts.shift();
  toastEl.classList.toggle('show', !!t);
  if (!t) {
    toastTimer = null;
    return;
  }
  toastEl.classList.toggle('setting', t[2]);
  toastEl.replaceChildren(
    Object.assign(document.createElement('small'), { textContent: t[0] }),
    document.createTextNode(touchWords(t[1])),
  );
  toastTimer = setTimeout(nextToast, 3200);
}

// ---------- the journal screen ----------

export const journalBtn = document.getElementById('journal-btn');
const journalEl = document.getElementById('journal');
const journalWhen = document.getElementById('journal-when');
const journalList = document.getElementById('journal-list');
const journalClose = document.getElementById('journal-close');
// the journal's pages, each with its tab
const JOURNAL_TABS = ['open', 'done', 'friends', 'found'].map((id) => ({
  id,
  el: document.getElementById(`journal-tab-${id}`),
}));

let journalTab = 'open';

function pickJournalTab(tab, focus = false) {
  journalTab = tab;
  renderJournal();
  if (focus) JOURNAL_TABS.find((t) => t.id === tab).el.focus();
}

for (const t of JOURNAL_TABS) t.el.addEventListener('click', () => pickJournalTab(t.id));
// the arrow keys move between the tabs
document.getElementById('journal-tabs').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  const at = JOURNAL_TABS.findIndex((t) => t.id === journalTab);
  const next = (at + (e.key === 'ArrowRight' ? 1 : JOURNAL_TABS.length - 1)) % JOURNAL_TABS.length;
  pickJournalTab(JOURNAL_TABS[next].id, true);
});
export let journalOpen = false;

function flashJournalButton() {
  journalBtn.classList.remove('bump');
  void journalBtn.offsetWidth;
  journalBtn.classList.add('bump');
  flashMenu();
}

function weatherName() {
  if (snowy && precipitation() > 0.05) return 'Snow';
  if (torSky() > 0.5) return 'Storm';
  return WEATHER[weather.level > 0.4 ? weather.kind : weather.want === weather.kind ? weather.kind : 'clear'].name;
}

// Quests in progress come first, each with its finished steps ticked and only the next one still to do.
function renderJournal() {
  const d = dateOf();
  journalWhen.textContent = `DAY ${state.dayCount}  ·  ${d.month.toUpperCase()} ${d.day}, ${d.season.name.toUpperCase()}  ·  ${timeOfDay().toUpperCase()}  ·  ${weatherName().toUpperCase()}`;
  const open = QUESTS.filter((q) => journal.started[q.id] && !questDone(q));
  const done = QUESTS.filter((q) => journal.started[q.id] && questDone(q));
  const friends = npcs.filter((n) => n.met && n.look.id !== 'mom');
  const found = DISCOVERY_ORDER.filter((id) => journal.found[id]);
  const counts = { open: open.length, done: done.length, friends: friends.length, found: found.length };
  const labels = { open: 'ACTIVE', done: 'COMPLETED', friends: 'FRIENDS', found: 'DISCOVERIES' };
  for (const t of JOURNAL_TABS) {
    const on = t.id === journalTab;
    t.el.textContent = `${labels[t.id]} (${counts[t.id]})`;
    t.el.setAttribute('aria-selected', String(on));
    t.el.tabIndex = on ? 0 : -1;
  }
  journalList.setAttribute('aria-labelledby', `journal-tab-${journalTab}`);
  const pages = {
    open: () => open.map((q) => questCard(q, false)),
    done: () => done.map((q) => questCard(q, true)),
    friends: () => friends.map(friendCard),
    found: () => found.map((id) => card('quest found', DISCOVERIES[id])),
  };
  const items = pages[journalTab]();
  if (!items.length) items.push(card('quest empty', EMPTY_PAGES[journalTab]));
  journalList.replaceChildren(...items);
}

const EMPTY_PAGES = {
  open: 'Nothing to do right now. Go and explore, or talk to the villagers!',
  done: 'No quests finished yet. Off you go!',
  friends: 'Talk to the villagers to make friends.',
  found: 'Nothing found out yet. Try things and see what happens!',
};

const card = (className, textContent) => Object.assign(document.createElement('li'), { className, textContent });

// A villager on the Friends page, with a heart for each of five they like the player.
function friendCard(n) {
  const li = card('quest friend', '');
  const name = friendName(n);
  li.append(Object.assign(document.createElement('h3'), { textContent: name[0].toUpperCase() + name.slice(1) }));
  const row = Object.assign(document.createElement('span'), { className: 'hearts' });
  row.setAttribute('aria-label', `${hearts(n)} of 5 hearts`);
  for (let h = 0; h < 5; h++)
    row.append(
      Object.assign(document.createElement('span'), {
        className: h < hearts(n) ? '' : 'empty-heart',
        textContent: '\u2665',
      }),
    );
  li.append(row);
  return li;
}

// ---------- discoveries ----------

// What the player can find out, by the discovery a moment names (MOMENTS in js/npcs/witness.js), in the order shown.
// Only what they've found shows: the rest are for them to come across.
export const DISCOVERIES = {
  putOut: 'Water puts out fire.',
  melt: 'Fire melts ice into a puddle.',
  frostPuddle: 'Frost freezes a puddle over.',
  mud: 'Water turns dirt to mud.',
  wetWontBurn: "Wet things won't catch fire.",
  crust: 'Cold cools lava into a crust you can walk on.',
  metalArc: 'Lightning runs through metal, from one piece to the next.',
  struck: 'Lightning makes your hair stand on end!',
  freezeAnimal: 'Frost breath freezes an animal where it stands.',
  rainbow: 'A dragon can breathe a rainbow.',
  floats: 'Wood floats: a barrel pushed in bobs away.',
  steppingStone: 'A boulder pushed into a river or lake makes a stepping stone.',
  sinks: 'Stone sinks in the deep sea.',
  lure: 'Animals come to food they like, left on the ground.',
};
const DISCOVERY_ORDER = Object.keys(DISCOVERIES);

onEvent('moment', (m) => {
  const id = MOMENTS[m.kind]?.discovery;
  if (!id || journal.found[id] || !playerSaw(m)) return;
  journal.found[id] = state.dayCount;
  toast('DISCOVERY', DISCOVERIES[id]);
  if (journalOpen) renderJournal();
});

// A quest and its steps: an open one up to the step the player is on, a finished one with every step ticked off.
function questCard(q, finished) {
  const li = document.createElement('li');
  li.className = finished ? 'quest finished' : 'quest';
  li.append(Object.assign(document.createElement('h3'), { textContent: q.title }));
  const steps = document.createElement('ul');
  for (const s of q.steps) {
    const fin = finished || !!journal.done[s.id];
    const step = document.createElement('li');
    step.className = fin ? 'step done' : 'step';
    step.textContent = stepText(s);
    if (fin) step.prepend(Object.assign(document.createElement('span'), { className: 'sr', textContent: 'Done: ' }));
    steps.append(step);
    if (!fin) break;
  }
  li.append(steps);
  return li;
}

export function toggleJournal(open = !journalOpen) {
  if (open && (journalBtn.hidden || viewer.naming || mapOpen || dragonLogOpen)) return;
  journalOpen = open;
  journalEl.hidden = !open;
  journalBtn.setAttribute('aria-expanded', String(open));
  keys.clear();
  if (open) {
    Sfx.door();
    renderJournal();
    journalClose.focus();
  } else {
    journalBtn.blur();
  }
}

journalBtn.addEventListener('click', () => toggleJournal());
journalClose.addEventListener('click', () => toggleJournal(false));
journalEl.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' && e.code !== 'KeyJ') return;
  e.preventDefault();
  e.stopPropagation();
  toggleJournal(false);
});
journalEl.addEventListener('pointerdown', (e) => {
  if (e.target === journalEl) toggleJournal(false);
});
