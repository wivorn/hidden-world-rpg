// A HUD button's icon: the pixel art drawn at the size the button shows it (fitHud redraws them all when that changes).

import { SPR, hudScale, iconUrls } from '../game.js';

// `scale`, if given, stays fixed; otherwise the art follows the button size.
export function toggleIcon(btn, key, scale) {
  btn.dataset.icon = key;
  if (scale) btn.dataset.iconScale = scale;
  const img = btn.querySelector('img');
  img.src = iconUrls[`ui-${key}`] ||= SPR.ui[key].toDataURL();
  img.style.width = `${SPR.ui[key].width * (+btn.dataset.iconScale || hudScale(SPR.ui[key]))}px`;
}
