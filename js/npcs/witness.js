// Moments: something worth noticing has happened in the world, where anyone about could see it. Whatever makes it
// happen says so with moment(kind, x, y), and the `moment` event carries it to whoever's watching: villagers react to
// what they see and remember it, and the player's discoveries are kept from it (MOMENTS below says what each kind is).

import { emitEvent } from '../game.js';

// Something of `kind` happened at (x, y): `thing` is the thing in the world it happened to, `animal` the animal.
export function moment(kind, x, y, about = {}) {
  emitEvent('moment', { kind, x, y, ...about });
}
