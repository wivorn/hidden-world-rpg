// The start screen: make a hero (the customiser, js/ui/customise.js) and name them, and start a new game (or continue
// the saved one, in save.js).

import {
  FADE,
  HERO_PRESETS,
  applyView,
  charSprite,
  checkDialogueKey,
  clearSave,
  emitEvent,
  has,
  heroLook,
  heroParts,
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
const startForm = /** @type {HTMLFormElement} */ (document.getElementById('start-form'));
const nameInput = /** @type {HTMLInputElement} */ (document.getElementById('hero-name'));
const heroInputs = /** @type {HTMLInputElement[]} */ ([...startForm.querySelectorAll('input[name="hero"]')]);
const pickStep = document.getElementById('start-pick');
const lookStep = document.getElementById('start-look');
const DEFAULT_NAMES = { male: 'Hickory', female: 'Astra' };
export let started = false;

// The last hero this device made: their whole look, or 'male' or 'female' from before the customiser; null if none.
function lastHero() {
  try {
    const saved = JSON.parse(localStorage.getItem('hw-hero'));
    if (!saved?.look) return null;
    return heroParts(typeof saved.look === 'string' ? HERO_PRESETS[saved.look] : saved.look);
  } catch (e) {
    return null;
  }
}

// Each card's hero: the last one made here if it was that one's sex, or else the one a new game starts from.
const remembered = lastHero();
const cardLook = (sex) => (remembered?.sex === sex ? remembered : HERO_PRESETS[sex]);
const chosenSex = () => heroInputs.find((r) => r.checked).value;
if (remembered) heroInputs.find((r) => r.value === remembered.sex).checked = true;

function pickHero(parts) {
  player.look = heroLook(parts);
  nameInput.placeholder = DEFAULT_NAMES[parts.sex];
}

// Step 2's rows, all but male or female, which step 1 chose.
const heroCz = makeCustomiser(document.getElementById('start-customiser'), cardLook(chosenSex()), {
  onChange: pickHero,
  hide: ['sex'],
});

// A card picked: its hero, to customise from.
function chooseCard() {
  heroCz.set(cardLook(chosenSex()));
  pickHero(heroCz.parts);
}
chooseCard();
for (const r of heroInputs) {
  r.addEventListener('change', () => {
    nameInput.value = '';
    chooseCard();
  });
}

// The cards' heroes, the chosen one walking.
export function drawHeroPreviews(time) {
  for (const r of heroInputs) {
    const c = /** @type {HTMLCanvasElement} */ (r.nextElementSibling);
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    const parts = r.checked ? heroCz.parts : cardLook(r.value);
    g.drawImage(charSprite(heroLook(parts), 'down', r.checked ? Math.floor(time * 6) % 4 : 0), 0, 0);
  }
}

let step = 1;
function showStep(n) {
  step = n;
  pickStep.hidden = n !== 1;
  lookStep.hidden = n !== 2;
  startForm.classList.toggle('looking', n === 2);
  /** @type {HTMLElement} */ (n === 1 ? nameInput : lookStep.querySelector('.cz-row button'))?.focus();
}
document.getElementById('start-back').addEventListener('click', () => showStep(1));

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
  if (step === 1) return showStep(2);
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
