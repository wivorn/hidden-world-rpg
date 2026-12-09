// The start screen: make a hero (the customiser, js/ui/customise.js) and name them, and start a new game (or continue
// the saved one, in save.js).

import {
  FADE,
  HERO_PRESETS,
  Sfx,
  applyView,
  charSprite,
  checkDialogueKey,
  clearSave,
  dateOf,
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
  toggleIcon,
  toggleSound,
  updateCamera,
  viewer,
  zoomTarget,
} from '../game.js';

const startEl = document.getElementById('start');
const startForm = /** @type {HTMLFormElement} */ (document.getElementById('start-form'));
const nameInput = /** @type {HTMLInputElement} */ (document.getElementById('hero-name'));
const heroInputs = /** @type {HTMLInputElement[]} */ ([...startForm.querySelectorAll('input[name="hero"]')]);
const STEPS = {
  menu: document.getElementById('start-menu'),
  pick: document.getElementById('start-pick'),
  look: document.getElementById('start-look'),
};
const continueCard = /** @type {HTMLCanvasElement} */ (document.querySelector('#start-menu .hero canvas'));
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

// The saved game's hero, above CONTINUE (showReturning).
let returning = null;

// The cards' heroes, the chosen one walking, and the saved game's on its card.
export function drawHeroPreviews(time) {
  if (returning && !STEPS.menu.hidden) {
    const g = continueCard.getContext('2d');
    g.clearRect(0, 0, 16, 24);
    g.drawImage(charSprite(returning, 'down', Math.floor(time * 6) % 4), 0, 0);
  }
  for (const r of heroInputs) {
    const c = /** @type {HTMLCanvasElement} */ (r.nextElementSibling);
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    const parts = r.checked ? heroCz.parts : cardLook(r.value);
    g.drawImage(charSprite(heroLook(parts), 'down', r.checked ? Math.floor(time * 6) % 4 : 0), 0, 0);
  }
}

let step = 'pick';
function showStep(name) {
  step = name;
  for (const [k, el] of Object.entries(STEPS)) el.hidden = k !== name;
  startForm.classList.toggle('looking', name === 'look');
  const first = { menu: '#continue', pick: '#hero-name', look: '.cz-row button' }[name];
  /** @type {HTMLElement} */ (startForm.querySelector(first))?.focus();
}
document.getElementById('start-back').addEventListener('click', () => showStep('pick'));
document.getElementById('start-new').addEventListener('click', () => showStep('pick'));
document.getElementById('start-pick-back').addEventListener('click', () => showStep('menu'));

// Sound on or off before the game starts: the same switch as the game's (P, or the menu, once it has).
const soundToggle = document.getElementById('start-sound');
toggleIcon(soundToggle, 'soundOn');
soundToggle.addEventListener('click', () => {
  toggleSound();
  toggleIcon(soundToggle, Sfx.muted ? 'soundOff' : 'soundOn');
  soundToggle.setAttribute('aria-pressed', String(!Sfx.muted));
});

// A saved game to go back to: the screen opens on it (save.js calls this as it loads), with NEW GAME under it.
export function showReturning(save) {
  const { hero } = save.player;
  returning = heroLook(typeof hero.look === 'string' ? HERO_PRESETS[hero.look] : hero.look);
  const { season } = dateOf(save.world.dayCount);
  document.getElementById('continue-name').textContent = hero.name.toUpperCase();
  document.getElementById('continue-when').textContent = `Day ${save.world.dayCount} · ${season.name}`.toUpperCase();
  document.getElementById('start-pick-back').hidden = false;
  showStep('menu');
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
  if (step !== 'look') return showStep('look');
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
