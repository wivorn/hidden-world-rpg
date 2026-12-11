// The keyboard: what each key does (passed on to the game, the hotbar or the chat), keys held and let go, and the
// chat box's own keys.

import {
  EDIBLE,
  Sfx,
  action,
  bagOpen,
  canLowerBell,
  carriedOut,
  chargeBreath,
  chatForm,
  chatInput,
  chestOpen,
  cycleCarried,
  cycleSelection,
  deep,
  diveAct,
  dragonLogOpen,
  dragons,
  dropItem,
  dyePickOpen,
  eatCarried,
  endStick,
  fishLogOpen,
  has,
  hotbar,
  hotbarEl,
  journalOpen,
  keys,
  ladderKey,
  loopTrick,
  loose,
  lowerBell,
  mapOpen,
  mirrorOpen,
  nextLure,
  noteOpen,
  packEl,
  patNear,
  pickTool,
  pileOpen,
  player,
  putAwayItem,
  releaseBreath,
  releaseCast,
  resize,
  say,
  setDownEgg,
  started,
  state,
  swimUp,
  takeBack,
  throwItem,
  tinkerOpen,
  toggleAloft,
  toggleAutoPick,
  toggleBag,
  toggleDragonLog,
  toggleFishLog,
  toggleHints,
  toggleJournal,
  toggleMap,
  toggleMenu,
  toggleSound,
  toggleTinker,
  toggleToolsFold,
  toggleTray,
  toggleVeil,
  tradeOpen,
  trayOpen,
  useTool,
  viewer,
} from '../game.js';

// Held down, these keep stepping, a little slower than the keyboard repeats.
const PICK_KEYS = {
  Tab(e) {
    const step = e.shiftKey ? -1 : 1;
    if (trayOpen) cycleCarried(step);
    else if (carriedOut()) putAwayItem();
    else cycleSelection(step);
  },
};
const PICK_REPEAT_MS = 140;
let pickRepeatAt = 0;
const BLOCKED_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

window.addEventListener('pointerdown', () => Sfx.init());

window.addEventListener('keydown', (e) => {
  Sfx.init();
  if (
    !started ||
    viewer.naming ||
    mapOpen ||
    journalOpen ||
    fishLogOpen ||
    dragonLogOpen ||
    tradeOpen ||
    chestOpen ||
    tinkerOpen ||
    bagOpen ||
    noteOpen ||
    pileOpen ||
    dyePickOpen ||
    mirrorOpen ||
    (state.flight && state.flight.warp) ||
    document.activeElement === chatInput
  )
    return;
  if (
    (hotbarEl.contains(document.activeElement) || packEl.contains(document.activeElement)) &&
    ['Enter', 'NumpadEnter', 'Space'].includes(e.code)
  )
    return;
  if (e.code === 'Enter' || e.code === 'NumpadEnter') {
    e.preventDefault();
    chatInput.focus();
    return;
  }
  if (BLOCKED_KEYS.has(e.code)) e.preventDefault();
  const cycle = PICK_KEYS[e.code];
  if (cycle) {
    e.preventDefault();
    const now = performance.now();
    if (!e.repeat || now - pickRepeatAt >= PICK_REPEAT_MS) {
      pickRepeatAt = now;
      cycle(e);
    }
  }
  if (!e.repeat) pressKey(e.code, e.shiftKey);
  keys.add(e.code);
});

// What a key does going down, from the keyboard or from a touch screen's action buttons.
export function pressKey(code, shift) {
  if (deep.on && /^(KeyF|KeyT|KeyR|KeyX|KeyG|KeyC|Digit\d)$/.test(code)) return;
  if (code === 'Space') action();
  if (code === 'KeyF') {
    if (state.flight) chargeBreath();
    else if (state.carried) setDownEgg();
    else if (ladderKey()) return;
    // food carried out of the pack is eaten, and SHIFT+F throws one instead (to a dragon, say); anything else is thrown
    else if (carriedOut() && EDIBLE[carriedOut()]) shift ? throwItem(carriedOut()) : eatCarried(carriedOut());
    else if (carriedOut()) throwItem(carriedOut(), shift);
    else useTool(shift);
  }
  if (code === 'KeyT' && !state.hop && !state.fade && !(player.downT > 0)) patNear();
  if (code === 'KeyR') loopTrick();
  if (code === 'KeyU') {
    if (deep.on) swimUp();
    else if (diveAct()) diveAct()[1]();
    else toggleAloft();
  }
  if (code === 'KeyP') toggleSound();
  if (code === 'KeyH') toggleHints();
  if (code === 'Slash') toggleAutoPick();
  if (code === 'KeyM') toggleMap(true);
  if (code === 'KeyJ') toggleJournal(true);
  if (code === 'KeyE') toggleBag(true);
  if (code === 'KeyI') toggleVeil();
  if (code === 'KeyB' && canLowerBell()) lowerBell();
  else if (code === 'KeyB' && has('backpack')) toggleTray();
  if (code === 'KeyL') toggleFishLog(true);
  if (code === 'KeyN') nextLure();
  if (code === 'KeyK' && dragons.length) toggleDragonLog(true);
  if (code === 'KeyC') toggleTinker(true);
  if (code === 'KeyX') {
    const id = carriedOut();
    if (id) dropItem(id);
  }
  if (code === 'KeyG') takeBack();
  if (code === 'KeyO') toggleMenu();
  if (code === 'KeyQ' && hotbar.length > 1) toggleToolsFold();
  if (/^Digit\d$/.test(code)) pickTool(+code[5] || 10);
}

// And letting go: F charges, draws and winds up while held.
export function releaseKey(code) {
  keys.delete(code);
  if (code === 'KeyF') {
    releaseBreath();
    loose();
    releaseCast();
  }
}

chatInput.addEventListener('focus', () => keys.clear());
chatInput.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  chatInput.value = '';
  chatInput.blur();
});
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (text) say(text);
  chatInput.value = '';
  chatInput.blur();
});
window.addEventListener('keyup', (e) => releaseKey(e.code));
window.addEventListener('blur', () => {
  keys.clear();
  player.nock = player.windup = null;
  viewer.touchBoost = false;
  endStick();
});
window.addEventListener('resize', resize);
