// The hotbar down the left holds every tool carried, in TOOLS order. Unfolded, a press on a slot takes that tool in
// hand and folds the bar (Q) to show only it; F, or a press on it then, uses it. The backpack button
// at the bottom left (B) folds out the backpack's slots and takes out the first thing in them to carry; Tab, or a
// press on a slot, carries another, F throws one, and folding the slots away puts it back. The equipments (E) show
// everything carried: what's worn, the tools and the backpack, and use what's in it.

import {
  COOKS,
  COOK_VERB,
  EDIBLE,
  EGG_MARKS,
  ITEMS,
  LURES,
  OUTFIT_NOTE,
  PLACE,
  SPR,
  Sfx,
  TOOLS,
  bag,
  buildTunicIcon,
  canUseTool,
  carrying,
  charSprite,
  chestOpen,
  coinWords,
  coinsEl,
  dragonLogOpen,
  dropAll,
  dropItem,
  eat,
  fireNear,
  fishLogOpen,
  has,
  held,
  inPack,
  journalOpen,
  keys,
  loose,
  lureControl,
  mapOpen,
  mendWithWood,
  nearDragon,
  nearTarget,
  packSize,
  pileOpen,
  placeThing,
  player,
  releaseCast,
  saddleUp,
  startCook,
  state,
  storageGet,
  storageSet,
  throwItem,
  tinkerOpen,
  toggleNote,
  touchScreen,
  touchWords,
  tradeOpen,
  useTool,
  viewer,
  wear,
} from '../game.js';

export const hotbar = [];
// The tool F works with.
state.hand = null;
// What the player has out of the backpack, held up over their head.
let carriedItem = null;

export const hotbarEl = document.getElementById('hotbar');
const hotbarSlots = document.getElementById('hotbar-slots');
export const bagBtn = document.getElementById('bag-btn');
export const packEl = document.getElementById('pack');
const packTray = document.getElementById('pack-tray');
const packSlotsEl = document.getElementById('pack-slots');
const packRoom = document.getElementById('pack-room');
export const equipBtn = document.getElementById('equip-btn');
export const hotbarFold = document.getElementById('hotbar-fold');
export let trayOpen = false;
let toolsFolded = storageGet('hw-tools-folded') === '1';
export const iconUrls = {};
export const iconOf = (id) => SPR.icon[id] || SPR.ui[id];
const iconUrl = (id) => (iconUrls[id] ||= iconOf(id).toDataURL());
// Every button round the screen is the same size, its pixel art blown up a whole number of times to about hudArt px
// (--hud-art). Phones blow it up a whole number of screen pixels instead, as whole CSS pixels are too coarse a step
// at their size.
viewer.hudArt = 36;
viewer.hudPixel = 1;
export const hudScale = (s) =>
  Math.max(1, Math.floor((viewer.hudArt * viewer.hudPixel) / Math.max(s.width, s.height))) / viewer.hudPixel;
const keyOf = (i) => String((i + 1) % 10);
export const primary = () => (state.hand && has(state.hand) ? state.hand : null);

// With the tool in hand gone, the first one left is picked up instead.
function syncHotbar() {
  hotbar.splice(0, hotbar.length, ...TOOLS.filter(has));
  if (!hotbar.includes(state.hand)) state.hand = hotbar[0] || null;
}

// The key that readies `id`.
export const slotKey = (id) => keyOf(hotbar.indexOf(id));

// A tool taken in hand takes the place of anything out of the backpack, which goes back in.
export function selectHand(i) {
  if (!hotbar[i] || !has('backpack')) return;
  putAwayItem();
  if (hotbar[i] === state.hand) return;
  state.hand = hotbar[i];
  renderInventory();
  Sfx.drop();
}

export const pickTool = (n) => n >= 1 && selectHand(n - 1);

// Tab steps to the next tool, Shift+Tab back, wrapping round.
export function cycleSelection(step) {
  const n = hotbar.length;
  if (n) selectHand((hotbar.indexOf(state.hand) + step + n) % n);
}

// Arrows show as a count on the bow, wherever it is.
const shownCount = (id) => (ITEMS[id].stack ? bag[id] : id === 'bow' ? bag.arrow || 0 : null);
export function itemLabel(id) {
  const n = shownCount(id);
  if (n === null) return ITEMS[id].name;
  return id === 'bow' ? `${ITEMS[id].name}, ${n} ${n === 1 ? 'arrow' : 'arrows'}` : `${ITEMS[id].name} (${n})`;
}

export function iconImg(id, scale = 3) {
  const img = document.createElement('img');
  img.src = iconUrl(id);
  img.alt = '';
  img.style.width = `${iconOf(id).width * scale}px`;
  return img;
}

export function countTag(id) {
  const n = shownCount(id);
  if (n === null) return null;
  const span = document.createElement('span');
  span.textContent = n;
  return span;
}

// The bar and the backpack button only appear once there's a backpack to keep things in.
export function renderInventory(changed) {
  const worn = has('backpack');
  packEl.hidden = !worn;
  equipBtn.hidden = !worn;
  if (carriedItem && !has(carriedItem)) carriedItem = null;
  syncHotbar();
  syncPack();
  hotbarEl.hidden = !worn || !hotbar.length;
  if (!worn) return;
  if (!bagBtn.querySelector('img').src)
    bagBtn.querySelector('img').replaceWith(iconImg('backpack', hudScale(iconOf('backpack'))));
  renderFold();
  const lure = lureControl();
  hotbarSlots.replaceChildren(
    ...hotbar.map((id, i) => {
      const li = document.createElement('li');
      const live = id === state.hand;
      li.classList.toggle('primary', live);
      const key = document.createElement('b');
      key.textContent = keyOf(i);
      key.setAttribute('aria-hidden', 'true');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.slot = i;
      btn.dataset.item = id;
      btn.append(iconImg(id, hudScale(iconOf(id))));
      const n = countTag(id);
      if (n) btn.append(n);
      // a bar for how much burn is left in a torch, or water in the can
      if (id === 'torch' || id === 'wateringCan')
        btn.append(Object.assign(document.createElement('em'), { className: id === 'torch' ? 'burn' : 'burn water' }));
      btn.title = ITEMS[id].name;
      btn.setAttribute(
        'aria-label',
        `${keyOf(i)}, ${itemLabel(id)}${live ? ', in hand' : ''}. Press to ${picking() ? 'take it in hand' : 'use it'}`,
      );
      btn.setAttribute('aria-pressed', String(live));
      li.append(key, btn);
      if (live && id === 'rod' && lure) li.append(lure);
      if (id === changed || (id === 'bow' && changed === 'arrow')) li.classList.add('bump');
      return li;
    }),
  );
  const room = `${held().length}/${packSize()}`;
  bagBtn.querySelector('span').textContent = room;
  bagBtn.setAttribute('aria-label', `Backpack, ${room} full`);
  bagBtn.classList.toggle('full', held().length >= packSize());
  if (changed && !hotbar.includes(changed) && ITEMS[changed] && inPack(changed)) {
    bagBtn.classList.remove('bump');
    void bagBtn.offsetWidth;
    bagBtn.classList.add('bump');
  }
  renderTray(changed);
  if (bagOpen) renderBag();
}

// A well-upgraded pack lays its slots out wider, so they don't run off the bottom of the screen.
export const packCols = () => (packSize() > 16 ? 6 : 4);

// Every slot of the backpack, the empty ones too; picking a thing takes it out to carry instead.
function renderTray(changed) {
  packTray.hidden = !trayOpen;
  bagBtn.setAttribute('aria-expanded', String(trayOpen));
  if (!trayOpen) return;
  packRoom.textContent = `${held().length}/${packSize()}`;
  packSlotsEl.style.setProperty('--cols', packCols());
  packSlotsEl.replaceChildren(
    ...packSlots.map((id) => {
      if (!id) return emptySlot();
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.item = id;
      btn.append(iconImg(id, 2));
      const n = countTag(id);
      if (n) btn.append(n);
      btn.title = ITEMS[id].name;
      btn.setAttribute(
        'aria-label',
        `${itemLabel(id)}${id === carriedItem ? `, carrying it. Press to put it back, or F to ${EDIBLE[id] ? 'eat' : 'throw'} one` : ', carry it'}`,
      );
      btn.setAttribute('aria-pressed', String(id === carriedItem));
      li.classList.toggle('carried', id === carriedItem);
      if (id === changed) li.classList.add('bump');
      li.append(btn);
      return li;
    }),
  );
}

// Opening or closing the backpack's slots changes nothing about what's carried.
export function toggleTray(open = !trayOpen) {
  trayOpen = open;
  syncPack();
  renderInventory();
  Sfx.drop();
}

// ---------- carrying a thing from the backpack ----------

// Only shown, and only dropped, while the hands are free on solid ground.
const handsFree = () =>
  !carrying() && !state.sail && !state.flight && !player.swimming && !player.chop && !player.fishing && !player.cook;
export const carriedOut = () => (carriedItem && has(carriedItem) && handsFree() ? carriedItem : null);

export function carryItem(id) {
  if (id === carriedItem) return;
  carriedItem = id;
  renderInventory();
  Sfx.drop();
}

// Folds the backpack's slots away and puts back what's carried: once the last of it's thrown, or on climbing onto a
// dragon or the ship.
export function stowPack() {
  putAwayItem();
  if (trayOpen) toggleTray(false);
}

export function putAwayItem() {
  if (!carriedItem) return;
  carriedItem = null;
  renderInventory();
}

// With the backpack's slots out, Tab carries the next thing in them, Shift+Tab the one before, wrapping round.
export function cycleCarried(step) {
  const items = packSlots.filter(Boolean);
  if (!items.length) return cycleSelection(step);
  const i = items.indexOf(carriedItem);
  carryItem(items[i < 0 ? (step > 0 ? 0 : items.length - 1) : (i + step + items.length) % items.length]);
}

// Folded, the bar shows only the tool in hand; the number keys and Tab still pick any of them.
function renderFold() {
  hotbarEl.classList.toggle('folded', toolsFolded);
  hotbarFold.hidden = hotbar.length < 2;
  hotbarFold.setAttribute('aria-expanded', String(!toolsFolded));
  hotbarFold.setAttribute('aria-label', toolsFolded ? 'Show every tool' : 'Show only the tool in hand');
}

export function toggleToolsFold(folded = !toolsFolded) {
  toolsFolded = folded;
  storageSet('hw-tools-folded', toolsFolded ? '1' : '0');
  renderInventory();
  Sfx.drop();
}

// Unfolded, pressing a tool's slot takes it in hand and folds the rest away. Folded, pressing the one left uses it,
// as F does, and letting go looses the arrow or the cast, as letting go of F does.
export const picking = () => !toolsFolded && hotbar.length > 1;

function pickSlot(btn) {
  putAwayItem();
  state.hand = hotbar[+btn.dataset.slot] || state.hand;
  toggleToolsFold(true);
}

function releaseSlot() {
  loose();
  releaseCast();
}

function useSlot(btn) {
  selectHand(+btn.dataset.slot);
  if (trayOpen) toggleTray(false);
  useTool();
}

// The lure beside the rod handles its own presses.
hotbarSlots.addEventListener('pointerdown', (e) => {
  const btn = e.target.closest('button');
  if (!btn || e.button || btn.closest('.lure')) return;
  e.preventDefault();
  if (picking()) {
    pickSlot(btn);
    return;
  }
  useSlot(btn);
  const end = () => {
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    releaseSlot();
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
});
// Enter or Space on a focused slot; pointer presses were dealt with on the way down.
hotbarSlots.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn || e.detail || btn.closest('.lure')) return;
  if (picking()) {
    pickSlot(btn);
    hotbarSlots.querySelector('li.primary button')?.focus();
    return;
  }
  useSlot(btn);
  releaseSlot();
});
hotbarFold.addEventListener('click', () => {
  toggleToolsFold();
  hotbarFold.blur();
});
bagBtn.addEventListener('click', () => {
  toggleTray();
  bagBtn.blur();
});
equipBtn.addEventListener('click', () => {
  equipBtn.blur();
  toggleBag(true);
});
packSlotsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  btn.blur();
  // picking what's carried already puts it back; picking anything else takes it out and closes the backpack
  if (btn.dataset.item === carriedItem) return putAwayItem();
  carriedItem = btn.dataset.item;
  toggleTray(false);
});

// ---------- the equipments ----------

const bagEl = document.getElementById('bag');
const bagClose = document.getElementById('bag-close');
const bagHero = document.getElementById('bag-hero');
const bagOutfits = document.getElementById('bag-outfits');
const bagGear = document.getElementById('bag-gear');
const bagTools = document.getElementById('bag-tools');
const bagItems = document.getElementById('bag-items');
const bagRoom = document.getElementById('bag-room');
const bagPurse = document.getElementById('bag-purse');
const bagWhat = document.getElementById('bag-what');
const bagActions = document.getElementById('bag-actions');
export let bagOpen = false;
// The thing picked in the bag, for the buttons under the columns.
let bagPick = null;

export const OUTFIT_IDS = Object.keys(ITEMS).filter((id) => ITEMS[id].outfit);
export const GEAR = [
  'backpack',
  'toolBelt',
  'satchel',
  'pouch',
  'haversack',
  'pocketVest',
  'kitbag',
  'harvestBasket',
  'framePack',
  'boots',
  'divingMask',
  'swimFins',
  'divingHelmet',
  'glowLantern',
  'map',
  'mapPiece',
  'runeNote',
  'fishLog',
  'arrow',
  'featherLure',
  'spinner',
  'glowLure',
  'goldenLure',
];
// the tunic they started in, in its colour (the customiser chooses it), as the outfits row shows it
const tunicId = () => {
  const colour = player.look.parts.tunic;
  const id = `tunic_${colour}`;
  SPR.icon[id] ||= buildTunicIcon(colour);
  return id;
};

// Opens on `pick` if given, else on the first tool or item.
export function toggleBag(open = !bagOpen, pick = null) {
  if (
    open &&
    (!has('backpack') ||
      viewer.naming ||
      mapOpen ||
      journalOpen ||
      fishLogOpen ||
      dragonLogOpen ||
      tradeOpen ||
      chestOpen ||
      tinkerOpen ||
      pileOpen)
  )
    return;
  bagOpen = open;
  bagEl.hidden = !open;
  equipBtn.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('bag-open', open);
  keys.clear();
  Sfx.door();
  if (!open) return;
  bagPick = pick;
  renderBag();
  ((pick && cycleTile(pick)) || bagCycle()[0] || bagClose).focus();
}

// The tools then the backpack's things, which the arrow keys and Tab step through, wrapping round.
const bagCycle = () => [...bagTools.querySelectorAll('[data-pick]'), ...bagItems.querySelectorAll('[data-pick]')];
const cycleTile = (id) => bagCycle().find((b) => b.dataset.pick === id);

function stepFocus(step) {
  const list = bagCycle();
  if (!list.length) return;
  const i = list.indexOf(document.activeElement);
  list[i < 0 ? (step > 0 ? 0 : list.length - 1) : (i + step + list.length) % list.length].focus();
}

// Whatever has focus is the pick, without redrawing the tiles under it.
function setPick(id) {
  bagPick = id;
  for (const b of bagEl.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed', String(b.dataset.pick === id));
  renderPick();
}

// X drops one of the pick, Shift+X all of it; focus stays on its tile, or moves to the next one once it's gone.
function dropPicked(all) {
  const id = bagPick;
  if (!ITEMS[id] || !inPack(id) || !has(id)) return;
  const i = bagCycle().findIndex((b) => b.dataset.pick === id);
  if (all) dropAll(id);
  else dropItem(id);
  renderBag();
  const after = bagCycle();
  (cycleTile(id) || after[Math.min(i, after.length - 1)] || bagClose).focus();
}

// The backpack's slots: each thing keeps its slot, new things take the first free one, null is an empty slot.
export const packSlots = [];

export function syncPack() {
  const items = held();
  packSlots.forEach((id, i) => {
    if (id && !items.includes(id)) packSlots[i] = null;
  });
  for (const id of items) {
    if (packSlots.includes(id)) continue;
    const free = packSlots.indexOf(null);
    if (free < 0) packSlots.push(id);
    else packSlots[free] = id;
  }
  while (packSlots.length < packSize()) packSlots.push(null);
  while (packSlots.length > packSize() && packSlots.at(-1) === null) packSlots.pop();
}

const bagHas = (id) => id === tunicId() || has(id);

// One tile: a button with the icon and count, pressed while it's the bag's pick.
function bagTile(id, note = '') {
  const li = document.createElement('li');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.pick = id;
  btn.append(iconImg(id));
  const n = ITEMS[id] && countTag(id);
  if (n) btn.append(n);
  if (ITEMS[id] && hotbar.includes(id)) {
    const k = document.createElement('b');
    k.textContent = keyOf(hotbar.indexOf(id));
    k.setAttribute('aria-hidden', 'true');
    btn.append(k);
  }
  const name = id === tunicId() ? 'Tunic' : ITEMS[id].name;
  btn.setAttribute('aria-label', `${ITEMS[id] ? itemLabel(id) : name}${note}`);
  btn.title = name;
  btn.setAttribute('aria-pressed', String(id === bagPick));
  li.append(btn);
  return li;
}

export function emptySlot() {
  const li = document.createElement('li');
  li.className = 'empty';
  li.setAttribute('aria-hidden', 'true');
  return li;
}

function renderBag() {
  if (bagPick && !bagHas(bagPick)) bagPick = null;
  bagPurse.replaceChildren(document.createTextNode('PURSE '), coinsEl(state.coins));
  bagPurse.setAttribute('aria-label', `Purse: ${coinWords(state.coins)}`);
  const g = bagHero.getContext('2d');
  g.clearRect(0, 0, bagHero.width, bagHero.height);
  g.drawImage(charSprite(player.look, 'down', Math.floor(state.time * 4) % 4 === 1 ? 1 : 0), 0, 0);
  const worn = state.outfit || tunicId();
  bagOutfits.replaceChildren(
    ...[tunicId(), ...OUTFIT_IDS.filter(has)].map((id) => {
      const li = bagTile(id, id === worn ? ', wearing' : '');
      li.classList.toggle('worn', id === worn);
      return li;
    }),
  );
  bagGear.replaceChildren(...GEAR.filter(has).map((id) => bagTile(id)));
  bagTools.replaceChildren(...hotbar.map((id) => bagTile(id)));
  if (!hotbar.length)
    bagTools.append(Object.assign(document.createElement('li'), { className: 'none', textContent: 'None yet' }));
  syncPack();
  bagRoom.textContent = `${held().length}/${packSize()}`;
  bagItems.style.setProperty('--cols', packCols());
  bagItems.replaceChildren(...packSlots.map((id) => (id ? bagTile(id) : emptySlot())));
  renderPick();
}

// What the picked thing is, and what can be done with it here.
function renderPick() {
  const id = bagPick;
  bagActions.replaceChildren();
  if (!id) {
    bagWhat.textContent = 'Pick something to see what you can do with it.';
    return;
  }
  // `use` marks what Enter does from the tile: anything but dropping
  const btn = (label, act, use = true) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (use) b.dataset.use = '';
    b.addEventListener('click', () => {
      act();
      renderBag();
      (bagEl.querySelector(`[data-pick="${CSS.escape(id)}"]`) || bagCycle()[0] || bagClose).focus();
    });
    bagActions.append(b);
  };
  if (id === tunicId() || ITEMS[id].outfit) {
    const name = id === tunicId() ? 'Your tunic' : ITEMS[id].name;
    bagWhat.textContent = `${name}. ${OUTFIT_NOTE[id] || ''}${(state.outfit || tunicId()) === id ? ' You have it on.' : ''}`;
    if ((state.outfit || tunicId()) !== id) btn('WEAR', () => wear(id === tunicId() ? null : id));
    else if (state.outfit === id) btn('TAKE OFF', () => wear(null));
  } else {
    const where = ITEMS[id].worn
      ? 'Worn, so it takes no backpack slot.'
      : ITEMS[id].tool
        ? `On the hotbar: ${touchScreen.matches ? 'tap it there to take it in hand, and again to use it' : `press ${slotKey(id)} to ready it, F to use it`}. Tools take no backpack slot.`
        : '';
    bagWhat.textContent = `${itemLabel(id)}. ${where}`.trim();
    // what's done out in the world closes the bag first
    const out = (label, act) =>
      btn(label, () => {
        toggleBag(false);
        act();
      });
    const here = canUseTool() && !player.cook && !player.chop;
    const fire = here && fireNear(player.x, player.y);
    if (EDIBLE[id]) btn('EAT', () => eat(id));
    if (COOKS[id] && fire) out(COOK_VERB[id].toUpperCase(), () => startCook(id));
    const fence = here && id === 'wood' && nearTarget('wood');
    if (fence) out('MEND FENCE', () => mendWithWood(fence));
    if (id === 'wood' && fire) out('ADD TO FIRE', () => dropItem('wood'));
    if (here && PLACE[id]) out('PLACE', () => placeThing(id));
    if (here && id === 'stone') out('THROW', () => throwItem('stone'));
    if (id === 'saddle') {
      if (nearDragon()) out('SADDLE UP', saddleUp);
      else bagWhat.textContent += ' Stand by a grown dragon and press SPACE to strap it on.';
    }
    if (id === 'runeNote') btn('READ', () => toggleBag(false) || toggleNote(true));
    if (LURES[id])
      bagWhat.textContent += ` ${LURES[id].note} With the rod in hand, pick the lure beside it on the hotbar${touchScreen.matches ? '' : ' (N)'}; it's used up when you land a fish.`;
    if (id === 'mapPiece')
      bagWhat.textContent += ` Each piece marks a dragon egg on your map (${bag.mapPiece}/${EGG_MARKS.length}).`;
    if (inPack(id) && has(id)) btn('DROP', () => dropItem(id), false);
    if (inPack(id) && bag[id] > 1) btn('DROP ALL', () => dropAll(id), false);
  }
  bagWhat.textContent = touchWords(bagWhat.textContent);
}

bagEl.addEventListener('click', (e) => {
  if (e.target === bagEl) return toggleBag(false);
  const t = e.target.closest('[data-pick]');
  if (!t) return;
  Sfx.drop();
  setPick(t.dataset.pick);
  t.focus();
});
bagEl.addEventListener('focusin', (e) => {
  const t = e.target.closest('[data-pick]');
  if (t && t.dataset.pick !== bagPick) setPick(t.dataset.pick);
});
bagClose.addEventListener('click', () => toggleBag(false));

// Registered before the game's own keys, so while the bag is open they never reach it.
window.addEventListener('keydown', (e) => {
  if (!bagOpen) return;
  e.stopImmediatePropagation();
  const step =
    e.code === 'Tab' ? (e.shiftKey ? -1 : 1) : { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code];
  if (e.code === 'Escape' || e.code === 'KeyE') {
    e.preventDefault();
    toggleBag(false);
  } else if (step) {
    e.preventDefault();
    stepFocus(step);
  } else if (e.code === 'KeyX' && !e.repeat) {
    e.preventDefault();
    dropPicked(e.shiftKey);
  } else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && document.activeElement?.dataset.pick) {
    e.preventDefault();
    bagActions.querySelector('[data-use]')?.click();
  }
});

renderInventory();
