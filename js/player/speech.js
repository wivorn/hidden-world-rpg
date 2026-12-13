// The player's own words: what they type into the chat (said aloud in a bubble, and heard by anyone near), and
// muse, their thoughts out loud.

import {
  Sfx,
  VOICES,
  bubbleLayer,
  carrying,
  deckPos,
  deep,
  diverTop,
  hear,
  inWater,
  jumpLift,
  player,
  raiseBubble,
  shipObj,
  state,
  touchWords,
} from '../game.js';

export const playerBubble = document.createElement('div');
playerBubble.className = 'bubble player';
bubbleLayer.appendChild(playerBubble);
state.playerSayT = 0;

export function say(text) {
  playerBubble.textContent = text;
  raiseBubble(playerBubble);
  playerBubble.classList.add('show');
  state.playerSayT = 3 + text.length * 0.06;
  Sfx.babble(VOICES[player.look.sex], text);
  hear(text);
}

// The player thinking aloud: shown over their head, but nobody hears it.
export function muse(text) {
  text = touchWords(text);
  playerBubble.textContent = text;
  raiseBubble(playerBubble);
  playerBubble.classList.add('show');
  state.playerSayT = 2.5 + text.length * 0.05;
}

// Screen point (world pixels) just above the player's head, wherever they are.
export function playerHead() {
  const [x, y] = headPos();
  return [x, carrying() ? y - 10 : y];
}

export function headPos() {
  if (state.flight) return [state.flight.x, state.flight.y - state.flight.alt - 50];
  if (state.sail) {
    const d = deckPos();
    return [d.x, shipObj.y - d.lift - 20];
  }
  if (state.hop)
    return [
      player.x,
      player.y -
        24 -
        state.hop.lift0 -
        (state.hop.lift1 - state.hop.lift0) * state.hop.t -
        Math.sin(state.hop.t * Math.PI) * (state.hop.arc ?? 16),
    ];
  if (deep.on) return diverTop();
  if (player.swimming && inWater(player.x, player.y)) return [player.x, player.y - 18];
  return [player.x, player.y - 24 - jumpLift(player)];
}
