// Drawing what the player carries: an egg in both arms, or an item held out.

import { SPR, ctx, dog, state } from '../game.js';

// `top` is the top edge of the carrier's sprite, in screen pixels. Drawn before the carrier,
// so the raised hands overlap the egg.
export const heldImg = () => (state.carried ? SPR.heldEgg[state.carried.species] : SPR.dogHeld);

export function drawHeldEgg(x, top) {
  ctx.drawImage(heldImg(), Math.round(x) - 6, Math.round(top) - 11);
}

// A thing out of the backpack, held up in both hands like an egg.
export function drawCarriedItem(id, x, top) {
  const img = SPR.icon[id];
  ctx.drawImage(img, Math.round(x) - Math.round(img.width / 2), Math.round(top) - img.height + 3);
}

export const carrying = () => !!state.carried || dog.state === 'carried';
