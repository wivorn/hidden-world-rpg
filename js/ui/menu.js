// The menu of toggles down the side (sound, hints, auto pick up, and the panels' buttons), folding it away, and
// fitting the HUD's pixel art to the screen.

import {
  Sfx,
  bagBtn,
  dpr,
  dragonLogBtn,
  equipBtn,
  fishLogBtn,
  hotbarFold,
  hudScale,
  iconOf,
  journalBtn,
  mapBtn,
  promptEl,
  promptText,
  renderInventory,
  state,
  toast,
  toggleIcon,
  touchPrompt,
  touchScreen,
  viewer,
} from '../game.js';

// Turning a phone or tablet can change the button size; the pixel art is blown up again to match.
export function fitHud() {
  const art = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hud-art')) || 36;
  const pixel = art < 36 ? dpr : 1;
  if (art === viewer.hudArt && pixel === viewer.hudPixel) return;
  viewer.hudArt = art;
  viewer.hudPixel = pixel;
  for (const btn of document.querySelectorAll('[data-icon]')) toggleIcon(btn, btn.dataset.icon);
  const bagImg = bagBtn.querySelector('img');
  if (bagImg.src) bagImg.style.width = `${iconOf('backpack').width * hudScale(iconOf('backpack'))}px`;
  renderInventory();
}

const soundBtn = document.getElementById('sound');

// The menu down the right folds away behind its top button (O). While folded, that button bumps for whatever
// inside it wants noticing.
const menuBtn = document.getElementById('menu-btn');
const menuItems = document.getElementById('menu-items');
let menuFolded = localStorage.getItem('hw-menu-folded') === '1';

function renderMenu() {
  menuItems.hidden = menuFolded;
  menuBtn.setAttribute('aria-expanded', String(!menuFolded));
  menuBtn.setAttribute('aria-label', menuFolded ? 'Open the menu' : 'Fold the menu away');
}

export function toggleMenu() {
  menuFolded = !menuFolded;
  localStorage.setItem('hw-menu-folded', menuFolded ? '1' : '0');
  renderMenu();
  Sfx.drop();
}

export function flashMenu() {
  if (!menuFolded) return;
  menuBtn.classList.remove('bump');
  void menuBtn.offsetWidth;
  menuBtn.classList.add('bump');
}

menuBtn.addEventListener('click', () => {
  toggleMenu();
  menuBtn.blur();
});
renderMenu();

export function toggleSound() {
  Sfx.init();
  const muted = Sfx.toggleMute();
  toggleIcon(soundBtn, muted ? 'soundOff' : 'soundOn');
  soundBtn.setAttribute('aria-pressed', String(!muted));
}

soundBtn.addEventListener('click', () => {
  toggleSound();
  soundBtn.blur();
});

export const hintsBtn = document.getElementById('hints');
hintsBtn.setAttribute('aria-pressed', String(viewer.hintsOn));
// a touch screen has the action buttons instead, so no hints and no button for them
hintsBtn.hidden = touchScreen.matches;

export function toggleHints() {
  viewer.hintsOn = !viewer.hintsOn;
  hintsBtn.setAttribute('aria-pressed', String(viewer.hintsOn));
  promptEl.classList.toggle('show', !!touchPrompt(promptText || '') && viewer.hintsOn);
}

const autoPickBtn = document.getElementById('autopick');

export function toggleAutoPick() {
  state.autoPick = !state.autoPick;
  autoPickBtn.setAttribute('aria-pressed', String(state.autoPick));
  try {
    localStorage.setItem('hw-autopick', state.autoPick ? '1' : '0');
  } catch (e) {
    /* storage unavailable */
  }
  toast(
    'AUTO PICK UP',
    state.autoPick ? 'On: walk over things to pick them up' : 'Off: press SPACE to pick things up',
    true,
  );
}

autoPickBtn.setAttribute('aria-pressed', String(state.autoPick));
autoPickBtn.addEventListener('click', () => {
  toggleAutoPick();
  autoPickBtn.blur();
});

toggleIcon(hintsBtn, 'hints');
toggleIcon(autoPickBtn, 'autoPick');
toggleIcon(soundBtn, 'soundOn');
toggleIcon(equipBtn, 'equip');
toggleIcon(journalBtn, 'journal');
toggleIcon(mapBtn, 'map');
toggleIcon(fishLogBtn, 'fishLog');
toggleIcon(dragonLogBtn, 'dragonLog');
toggleIcon(menuBtn, 'menu');
toggleIcon(hotbarFold, 'fold', 2);

hintsBtn.addEventListener('click', () => {
  toggleHints();
  hintsBtn.blur();
});
