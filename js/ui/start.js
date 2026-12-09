// The start screen: make a hero (the customiser, js/ui/customise.js) and name them, and start a new game (or continue
// the saved one, in save.js).

import {
  FADE,
  HERO_PRESETS,
  applyView,
  checkDialogueKey,
  clearSave,
  emitEvent,
  has,
  heroLook,
  keys,
  makeCustomiser,
  mom,
  npcSay,
  player,
  savedGame,
  schedule,
  state,
  updateCamera,
  viewer,
  zoomTarget,
} from '../game.js';

const startEl = document.getElementById('start');
export const startForm = /** @type {HTMLFormElement} */ (document.getElementById('start-form'));
const nameInput = /** @type {HTMLInputElement} */ (document.getElementById('hero-name'));
const DEFAULT_NAMES = { male: 'Hickory', female: 'Astra' };
export let started = false;

// The last hero this device made: their whole look, or 'male' or 'female' from before the customiser.
function lastHero() {
  try {
    const saved = JSON.parse(localStorage.getItem('hw-hero'));
    return typeof saved?.look === 'string' ? HERO_PRESETS[saved.look] : saved?.look;
  } catch (e) {
    return null;
  }
}

function pickHero(parts) {
  player.look = heroLook(parts);
  nameInput.placeholder = DEFAULT_NAMES[parts.sex];
}

const heroCz = makeCustomiser(document.getElementById('start-customiser'), lastHero() || HERO_PRESETS.male, pickHero);
pickHero(heroCz.parts);

nameInput.focus();

export function beginGame() {
  started = true;
  state.fade = { t: FADE, act: null };
  viewer.zoom = zoomTarget();
  applyView();
  updateCamera(0, true);
  keys.clear();
  startEl.remove();
  document.body.classList.remove('title');
}

checkDialogueKey();

startForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (savedGame && !confirm('Start a new game? Your saved adventure will be lost.')) return;
  const look = heroCz.parts;
  player.name = nameInput.value.trim() || DEFAULT_NAMES[look.sex];
  try {
    localStorage.setItem('hw-hero', JSON.stringify({ look }));
  } catch (err) {
    /* storage unavailable */
  }
  clearSave();
  beginGame();
  emitEvent('newGame');
  window.trackEvent?.('game_start', { mode: 'new', hero: look.sex });
  schedule(0.7, () => {
    npcSay(mom, 'Good morning, {name}! Are you ready for a new adventure today?');
    schedule(4, () => {
      if (!has('backpack')) npcSay(mom, "Don't forget your backpack when you go out!{set:momBag}");
    });
  });
});
