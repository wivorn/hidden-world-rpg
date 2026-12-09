// The chests at home and in the hermit's hut: somewhere to keep what won't fit in the backpack. Their contents stay
// put between visits and saves. The hermit's starts with his spare saddles in it.
//
// The chest screen shows the backpack's slots beside the chest's, laid out like the backpack tray. Clicking a stack
// moves the whole of it across. A chest holds CHEST_SLOTS kinds of thing, CHEST_PAGE to a page.

import {
  ITEMS,
  ROOMS,
  Sfx,
  bag,
  bagFull,
  boxDist,
  carrying,
  defineFeature,
  dragonLogOpen,
  emptySlot,
  fishLogOpen,
  give,
  has,
  held,
  iconImg,
  inRoom,
  journalOpen,
  keys,
  mapOpen,
  objects,
  packCols,
  packSize,
  packSlots,
  renderInventory,
  state,
  syncPack,
  tradeOpen,
  viewer,
} from '../game.js';

export const chestStore = {};
const HERMIT_SADDLES = 10;
export const hermitStore = { saddle: HERMIT_SADDLES };
const CHEST_SLOTS = 60;
const CHEST_PAGE = 12;
// `slots` is where each thing sits in the chest (null for an empty slot), kept so things stay put; `page` is the
// page being looked at.
export const CHESTS = [
  { room: 'home', store: chestStore, title: 'STORAGE CHEST', slots: [], page: 0 },
  { room: 'hut', store: hermitStore, title: "THE HERMIT'S CHEST", slots: [], page: 0 },
];
const chestEl = document.getElementById('chest');
const chestTitle = document.getElementById('chest-title');
const chestBag = document.getElementById('chest-bag');
const chestBagRoom = document.getElementById('chest-bag-room');
const chestList = document.getElementById('chest-store');
const chestRoom = document.getElementById('chest-store-room');
const chestPageEl = document.getElementById('chest-page');
const chestPrev = document.getElementById('chest-prev');
const chestNext = document.getElementById('chest-next');
const chestSay = document.getElementById('chest-say');
const chestClose = document.getElementById('chest-close');
export let chestOpen = false;
// The chest being looked in.
let chestAt = CHESTS[0];
let chestSayT = null;

export const chestObjOf = (c) =>
  (c.obj ||= objects.find((o) => (o.key === 'chest' || o.key === 'chestOpen') && inRoom(ROOMS[c.room], o)));

// Within this many pixels of the chest's footprint, from any side; right up against it, the gap is about 5.
export const CHEST_REACH = 12;

// The chest in this room, if the player is standing right at it.
export function nearChest() {
  if (!has('backpack') || carrying()) return null;
  const c = CHESTS.find((k) => state.indoors === ROOMS[k.room]);
  const o = c && chestObjOf(c);
  return o && boxDist(o.col) < CHEST_REACH ? c : null;
}

const chestKept = (c = chestAt) => Object.keys(c.store).filter((id) => ITEMS[id] && c.store[id] > 0);
const chestPages = (c = chestAt) => Math.ceil(c.slots.length / CHEST_PAGE);

// Like the backpack's: each thing keeps its slot and anything new takes the first free one. An old save with more
// kinds of thing than slots gets extra pages rather than losing any.
export function syncChest(c = chestAt) {
  const kept = chestKept(c);
  c.slots.forEach((id, i) => {
    if (id && !kept.includes(id)) c.slots[i] = null;
  });
  for (const id of kept) {
    if (c.slots.includes(id)) continue;
    const free = c.slots.indexOf(null);
    if (free < 0) c.slots.push(id);
    else c.slots[free] = id;
  }
  while (c.slots.length < CHEST_SLOTS) c.slots.push(null);
  while (c.slots.length % CHEST_PAGE) c.slots.push(null);
  c.page = Math.min(c.page, chestPages(c) - 1);
}

// A free slot for something new: on the page being looked at if there's room there, or else the first free one.
function freeChestSlot(c = chestAt) {
  const start = c.page * CHEST_PAGE;
  const here = c.slots.slice(start, start + CHEST_PAGE).indexOf(null);
  return here >= 0 ? start + here : c.slots.indexOf(null);
}

// A row saying there's nothing to show; the craft screen uses it too.
export const noneRow = (text) => Object.assign(document.createElement('li'), { className: 'none', textContent: text });

function chestSlot(id, n, label, fn) {
  const li = document.createElement('li');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.item = id;
  btn.append(iconImg(id, 2));
  if (ITEMS[id].stack) btn.append(Object.assign(document.createElement('span'), { textContent: n }));
  btn.title = n > 1 ? `${ITEMS[id].name} ×${n}` : ITEMS[id].name;
  btn.setAttribute('aria-label', `${ITEMS[id].name}${ITEMS[id].stack ? `, ${n}` : ''}. ${label}`);
  btn.addEventListener('click', () => fn(btn));
  li.append(btn);
  return li;
}

function renderChest() {
  syncPack();
  syncChest();
  chestBagRoom.textContent = `${held().length}/${packSize()}`;
  chestBag.style.setProperty('--cols', packCols());
  chestBag.replaceChildren(
    ...packSlots.map((id) =>
      id ? chestSlot(id, bag[id], 'Put them all in the chest', (btn) => storeItem(id, btn)) : emptySlot(),
    ),
  );
  const c = chestAt;
  const start = c.page * CHEST_PAGE;
  chestRoom.textContent = `${chestKept().length}/${c.slots.length}`;
  chestList.replaceChildren(
    ...c.slots
      .slice(start, start + CHEST_PAGE)
      .map((id) => (id ? chestSlot(id, c.store[id], 'Take them all out', (btn) => takeItem(id, btn)) : emptySlot())),
  );
  // just the numbers on screen; a screen reader hears "Page" too
  chestPageEl.replaceChildren(
    Object.assign(document.createElement('span'), { className: 'sr', textContent: 'Page ' }),
    `${c.page + 1}/${chestPages()}`,
  );
  chestPrev.disabled = c.page === 0;
  chestNext.disabled = c.page >= chestPages() - 1;
}

// A word under the slots for a moment, when something can't be moved.
function chestMuse(text) {
  chestSay.textContent = text;
  clearTimeout(chestSayT);
  chestSayT = setTimeout(() => {
    chestSay.textContent = '';
  }, 2000);
}

// After a move, the focus stays on the same slot of the same grid if there's still something there, or else the next
// thing along, so the keyboard can keep moving things.
function refocus(grid, i) {
  const slots = [...grid.children];
  const here =
    slots.slice(i).find((li) => li.querySelector('button')) ||
    slots
      .slice(0, i)
      .reverse()
      .find((li) => li.querySelector('button'));
  (
    here?.querySelector('button') ||
    chestEl.querySelector('#chest-bag button, #chest-store button') ||
    chestClose
  ).focus();
}

function storeItem(id, btn) {
  const n = bag[id] || 0;
  if (!n) return;
  const c = chestAt;
  if (!c.slots.includes(id)) {
    const free = freeChestSlot(c);
    if (free < 0) return chestMuse('The chest is full.');
    c.slots[free] = id;
    c.page = Math.floor(free / CHEST_PAGE);
  }
  const i = [...chestBag.children].indexOf(btn.parentElement);
  bag[id] = 0;
  c.store[id] = (c.store[id] || 0) + n;
  renderInventory();
  Sfx.drop();
  renderChest();
  refocus(chestBag, i);
}

function takeItem(id, btn) {
  const store = chestAt.store;
  const n = store[id] || 0;
  if (!n) return;
  if (bagFull(id)) return chestMuse('No room in your backpack.');
  const i = [...chestList.children].indexOf(btn.parentElement);
  delete store[id];
  give(id, n);
  Sfx.pickup();
  renderChest();
  refocus(chestList, i);
}

function turnChestPage(step) {
  const c = chestAt;
  const page = Math.max(0, Math.min(chestPages() - 1, c.page + step));
  if (page === c.page) return;
  c.page = page;
  renderChest();
}

// Opens the chest `c` (the one the player is at), or shuts whichever is open.
export function toggleChest(open = !chestOpen, c = chestAt) {
  if (open && (!c || viewer.naming || mapOpen || journalOpen || fishLogOpen || dragonLogOpen || tradeOpen)) return;
  if (open) chestAt = c;
  chestOpen = open;
  chestEl.hidden = !open;
  chestObjOf(chestAt).key = open ? 'chestOpen' : 'chest';
  chestTitle.textContent = chestAt.title;
  chestSay.textContent = '';
  keys.clear();
  Sfx.door();
  if (!open) return;
  renderChest();
  (chestEl.querySelector('#chest-bag button, #chest-store button') || chestClose).focus();
}

// The slot layouts, for the save; a save from before there were slots lays the chest out afresh.
const saveChestSlots = () => CHESTS.map((c) => [...c.slots]);
function restoreChestSlots(s) {
  if (!Array.isArray(s)) return;
  s.forEach((slots, i) => {
    if (CHESTS[i] && Array.isArray(slots))
      CHESTS[i].slots = slots.map((id) => (typeof id === 'string' && ITEMS[id] ? id : null));
  });
}

chestPrev.addEventListener('click', () => turnChestPage(-1));
chestNext.addEventListener('click', () => turnChestPage(1));
chestClose.addEventListener('click', () => toggleChest(false));
chestEl.addEventListener('keydown', (e) => {
  // [ and ] turn the chest's pages
  if (e.key === '[' || e.key === ']') {
    e.preventDefault();
    turnChestPage(e.key === '[' ? -1 : 1);
    return;
  }
  if (e.key !== 'Escape') return;
  e.preventDefault();
  e.stopPropagation();
  toggleChest(false);
});
chestEl.addEventListener('pointerdown', (e) => {
  if (e.target === chestEl) toggleChest(false);
});

defineFeature({
  id: 'chest',
  save: () => ({ home: { ...chestStore }, hermit: { ...hermitStore }, slots: saveChestSlots() }),
  load(saved) {
    if (!saved) return;
    Object.assign(chestStore, saved.home);
    for (const id of Object.keys(hermitStore)) delete hermitStore[id];
    Object.assign(hermitStore, saved.hermit);
    restoreChestSlots(saved.slots);
  },
});
