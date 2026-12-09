// Stamina: sprinting wears it down and resting brings it back, shown as the ring round the player's portrait.

import { boosting, muse, player } from '../game.js';

// Sprinting with SHIFT, on foot or in the water, wears the player out: a full bar lasts STAMINA_RUN seconds.
// Walking gets the breath back slowly and standing still faster. Run it right down and there's no more sprinting
// until the bar is back to WINDED. A soak in the hot spring fills a second bar on top, spent first, that resting
// doesn't bring back.
const STAMINA_RUN = 7;
const STAMINA_WALK = 9;
const STAMINA_REST = 4;
const WINDED = 0.35;
const staminaEl = document.getElementById('stamina');
const staminaLine = document.getElementById('stamina-line');
const staminaExtra = document.getElementById('stamina-extra');
export const canSprint = () => boosting() && !player.winded;
let staminaShown = -1;

export function updateStamina(dt, sprinting, moving) {
  if (sprinting) player.stamina = Math.max(0, player.stamina - dt / STAMINA_RUN);
  else if (player.stamina < 1)
    player.stamina = Math.min(1, player.stamina + dt / (moving ? STAMINA_WALK : STAMINA_REST));
  if (player.stamina <= 0 && !player.winded) {
    player.winded = true;
    muse('Phew... I need to catch my breath.');
  }
  if (player.winded && player.stamina >= WINDED) player.winded = false;
  renderStamina();
}

// Up by `k`, as far as `cap`: the one bar, or with the hot spring's second, two.
export function restStamina(k, cap = 1) {
  player.stamina = Math.max(player.stamina, Math.min(cap, player.stamina + k));
  if (player.stamina >= WINDED) player.winded = false;
  renderStamina();
}

// Yellow down to about half, turning orange there and red as it runs out; red too while winded.
/** @type {[number, number[]][]} */
const STAMINA_COLORS = [
  [0.15, [224, 52, 42]],
  [0.3, [242, 132, 48]],
  [0.45, [242, 132, 48]],
  [0.6, [242, 194, 48]],
];

function staminaColor(s) {
  const last = STAMINA_COLORS.length - 1;
  if (player.winded || s <= STAMINA_COLORS[0][0]) return `rgb(${STAMINA_COLORS[0][1]})`;
  if (s >= STAMINA_COLORS[last][0]) return `rgb(${STAMINA_COLORS[last][1]})`;
  const i = STAMINA_COLORS.findIndex(([at]) => s < at);
  const [[s0, c0], [s1, c1]] = [STAMINA_COLORS[i - 1], STAMINA_COLORS[i]];
  const k = (s - s0) / (s1 - s0);
  return `rgb(${c0.map((v, j) => Math.round(v + (c1[j] - v) * k))})`;
}

export function renderStamina() {
  const v = Math.round(player.stamina * 100);
  if (v === staminaShown && staminaEl.classList.contains('winded') === player.winded) return;
  staminaShown = v;
  const base = Math.min(1, player.stamina);
  const extra = Math.max(0, player.stamina - 1);
  staminaEl.setAttribute('aria-valuemax', String(extra > 0 ? 200 : 100));
  staminaEl.setAttribute('aria-valuenow', String(v));
  staminaEl.classList.toggle('winded', player.winded);
  staminaLine.setAttribute('stroke-dasharray', `${(base * 100).toFixed(1)} 100`);
  staminaLine.style.setProperty('--stamina-color', staminaColor(base));
  staminaExtra.setAttribute('stroke-dasharray', `${(extra * 100).toFixed(1)} 100`);
}
