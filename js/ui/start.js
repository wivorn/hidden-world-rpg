// The start screen: choose a hero and a name, and start a new game (or continue the saved one, in save.js).

import {
  FADE,
  PLAYER_LOOKS,
  applyView,
  charSprite,
  checkDialogueKey,
  clearSave,
  emitEvent,
  has,
  keys,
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
const heroInputs = /** @type {HTMLInputElement[]} */ ([...startForm.querySelectorAll('input[name="hero"]')]);
const DEFAULT_NAMES = { male: 'Hickory', female: 'Astra' };
export let started = false;

const chosenLook = () => heroInputs.find((r) => r.checked).value;

export function drawHeroPreviews() {
  for (const r of heroInputs) {
    const c = /** @type {HTMLCanvasElement} */ (r.nextElementSibling);
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(charSprite(PLAYER_LOOKS[r.value], 'down', r.checked ? Math.floor(state.time * 6) % 4 : 0), 0, 0);
  }
}

try {
  const saved = JSON.parse(localStorage.getItem('hw-hero'));
  if (saved && PLAYER_LOOKS[saved.look]) heroInputs.find((r) => r.value === saved.look).checked = true;
} catch (e) {
  /* storage unavailable */
}

function pickHero() {
  const look = chosenLook();
  player.look = PLAYER_LOOKS[look];
  nameInput.placeholder = DEFAULT_NAMES[look];
}

pickHero();

for (const r of heroInputs) {
  r.addEventListener('change', () => {
    nameInput.value = '';
    pickHero();
  });
}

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
  const look = chosenLook();
  player.name = nameInput.value.trim() || DEFAULT_NAMES[look];
  try {
    localStorage.setItem('hw-hero', JSON.stringify({ look }));
  } catch (err) {
    /* storage unavailable */
  }
  clearSave();
  beginGame();
  emitEvent('newGame');
  window.trackEvent?.('game_start', { mode: 'new', hero: look });
  schedule(0.7, () => {
    npcSay(mom, 'Good morning, {name}! Are you ready for a new adventure today?');
    schedule(4, () => {
      if (!has('backpack')) npcSay(mom, "Don't forget your backpack when you go out!{set:momBag}");
    });
  });
});
