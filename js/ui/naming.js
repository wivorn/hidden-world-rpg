// Naming a hatchling: a dialog with the baby dragon turning on the spot, as each egg hatches. Several hatching at once
// are named one after another.

import { DRAGON_SPECIES, SPR, Sfx, earshot, keys, state, viewer } from '../game.js';

export const namingEl = document.getElementById('naming');
export const namingForm = /** @type {HTMLFormElement} */ (document.getElementById('naming-form'));
const namingTitle = document.getElementById('naming-title');
const namingPreview = /** @type {HTMLCanvasElement} */ (namingEl.querySelector('.dragon-preview'));
const dragonNameInput = /** @type {HTMLInputElement} */ (document.getElementById('dragon-name'));
export const nameQueue = [];
viewer.naming = null;

export function askName(d) {
  nameQueue.push(d);
  if (!viewer.naming) nextName();
}

function nextName() {
  viewer.naming = nameQueue.shift() || null;
  namingEl.hidden = !viewer.naming;
  if (!viewer.naming) return;
  const sp = DRAGON_SPECIES[viewer.naming.species];
  const [, , w, h] = SPR.babyDragon[viewer.naming.species][0].box;
  namingTitle.textContent = `A ${sp.name.toUpperCase()} HATCHED!`;
  dragonNameInput.value = '';
  dragonNameInput.placeholder = sp.defaultName;
  namingPreview.width = w;
  namingPreview.height = h;
  namingPreview.style.width = `${w * 6}px`;
  namingPreview.style.height = `${h * 6}px`;
  keys.clear();
  dragonNameInput.focus();
}

export function drawNamingPreview() {
  const g = namingPreview.getContext('2d');
  g.clearRect(0, 0, namingPreview.width, namingPreview.height);
  const set = SPR.babyDragon[viewer.naming.species][0];
  const [x, y] = set.box;
  g.drawImage(set.down[Math.floor(state.time * 3) % 2], -x, -y);
}

namingForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const d = viewer.naming;
  d.name = dragonNameInput.value.trim() || DRAGON_SPECIES[d.species].defaultName;
  d.emote = 'heart';
  d.emoteT = 1.8;
  Sfx.chirp(earshot(d.x, d.y));
  dragonNameInput.blur();
  nextName();
});

dragonNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') namingForm.requestSubmit();
});
