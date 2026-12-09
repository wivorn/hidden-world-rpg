// The player's own words: what they type into the chat (said aloud in a bubble, and heard by anyone near), and
// muse, their thoughts out loud.

const playerBubble = document.createElement('div');
playerBubble.className = 'bubble player';
bubbleLayer.appendChild(playerBubble);
let playerSayT = 0;

function say(text) {
  playerBubble.textContent = text;
  playerBubble.classList.add('show');
  playerSayT = 3 + text.length * 0.06;
  Sfx.babble(VOICES[player.look.id], text);
  hear(text);
}

// The player thinking aloud: shown over their head, but nobody hears it.
function muse(text) {
  text = touchWords(text);
  playerBubble.textContent = text;
  playerBubble.classList.add('show');
  playerSayT = 2.5 + text.length * 0.05;
}

// Screen point (world pixels) just above the player's head, wherever they are.
function playerHead() {
  const [x, y] = headPos();
  return [x, carrying() ? y - 10 : y];
}

function headPos() {
  if (flight) return [flight.x, flight.y - flight.alt - 50];
  if (sail) {
    const d = deckPos();
    return [d.x, shipObj.y - d.lift - 20];
  }
  if (hop)
    return [
      player.x,
      player.y - 24 - hop.lift0 - (hop.lift1 - hop.lift0) * hop.t - Math.sin(hop.t * Math.PI) * (hop.arc ?? 16),
    ];
  if (deep.on) return diverTop();
  if (player.swimming && inWater(player.x, player.y)) return [player.x, player.y - 18];
  return [player.x, player.y - 24 - jumpLift(player)];
}
