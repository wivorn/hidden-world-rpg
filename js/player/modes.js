// The player's mode: diving, flying, sitting, plundering a pirate ship, sailing, or else on foot. The modes never
// overlap (taking to the ship, the air or the water ends the others), so at most one is on; a hop or a fade can be
// under way in any of them. Each mode says how the player moves in it, what SPACE does, and what the prompt says.
//
//   { id, on() {}, update(dt) {}, act() {}, prompt() { return text, or null for the on-foot prompt },
//     throughFade: true if it keeps going while the screen fades }

import {
  GROWN,
  aloft,
  bellHint,
  canRise,
  deep,
  deepAct,
  deepPrompt,
  diveAct,
  dropInCrater,
  has,
  interact,
  interactionPrompt,
  jump,
  land,
  landingSpot,
  leapOff,
  nearSkyEgg,
  overCrater,
  overWater,
  petSheep,
  pirateFlightAct,
  pirateFlightPrompt,
  player,
  plunderAct,
  plunderPrompt,
  scoopSkyEgg,
  seatPrompt,
  shipAct,
  shipSpaceHint,
  sky,
  skySpacePrompt,
  splashDive,
  standUp,
  state,
  swoopLabel,
  swoopable,
  talk,
  toolHint,
  updateDeep,
  updateFlight,
  updateHop,
  updatePlayer,
  updateSail,
  updateSeat,
  wreckBelow,
} from '../game.js';

/** @typedef {{ id: string, on: () => boolean, update: (dt: number) => void, act: () => void,
 *   prompt: () => string | null, throughFade?: boolean }} PlayerMode */

/** @type {PlayerMode[]} */
const PLAYER_MODES = [
  { id: 'deep', on: () => deep.on, update: (dt) => updateDeep(dt), act: () => deepAct(), prompt: () => deepPrompt() },
  {
    id: 'flight',
    on: () => !!state.flight,
    throughFade: true,
    update: (dt) => updateFlight(dt),
    act: () => flightAct(),
    prompt: () => flightPrompt(),
  },
  {
    id: 'seat',
    on: () => !!player.seat,
    update: (dt) => updateSeat(dt),
    act: () => standUp(),
    prompt: () => seatPrompt(),
  },
  {
    id: 'plunder',
    on: () => !!state.plunder,
    throughFade: true,
    update: () => {
      player.anim = player.frame = 0;
    },
    act: () => plunderAct(),
    prompt: () => plunderPrompt(),
  },
  {
    id: 'sail',
    on: () => !!state.sail,
    throughFade: true,
    update: (dt) => updateSail(dt),
    act: () => shipAct(),
    prompt: () => (player.fishing ? toolHint() : sailPrompt()),
  },
  {
    id: 'foot',
    on: () => true,
    update: (dt) => updatePlayer(dt),
    // everything nearby, in INTERACTIONS (js/interactions.js); with nothing there, talk, pet a sheep or jump
    act: () => {
      if (!interact() && !talk() && !petSheep()) jump();
    },
    prompt: () => null,
  },
];

export const playerMode = () => PLAYER_MODES.find((m) => m.on());

// Moving the player this frame: a hop under way takes over, and a fade freezes them unless the mode goes on through
// it (the ship and the dragon keep moving).
export function updatePlayerMode(dt) {
  if (state.hop) return updateHop(dt);
  const m = playerMode();
  if (state.fade && !m.throughFade) player.anim = player.frame = 0;
  else m.update(dt);
}

// The prompt on foot, and in a mode that has nothing of its own to say.
const footPrompt = () =>
  player.downT > 0 ? "Bitten! You can't move until the venom wears off..." : interactionPrompt();

export const modePrompt = () => playerMode().prompt() ?? footPrompt();

// SPACE on the wing: scoop a sky egg, a pirate ship's tricks, dive for a wreck, drop the egg into the volcano, a swoop,
// or land. Nothing while taking off, landing or passing through the clouds.
function flightAct() {
  if (state.flight.mode !== 'fly' || sky.shift) return;
  if (aloft()) {
    if (nearSkyEgg()) scoopSkyEgg(nearSkyEgg());
    return;
  }
  if (pirateFlightAct()) return;
  if (wreckBelow()) leapOff();
  else if (overCrater()) dropInCrater();
  else if (swoopable(state.flight)) splashDive();
  else if (landingSpot()) land();
  else splashDive();
}

// Taking off and landing have no prompt of their own.
function flightPrompt() {
  if (state.flight.mode !== 'fly') return null;
  if (sky.shift) return sky.shift.up ? 'Climbing up through the clouds...' : 'Dropping down through the clouds...';
  const space = aloft()
    ? skySpacePrompt()
    : pirateFlightPrompt()
      ? pirateFlightPrompt()
      : wreckBelow()
        ? 'SPACE  Jump off and dive for the wreck'
        : swoopable(state.flight)
          ? `SPACE  ${swoopLabel(state.flight)}`
          : landingSpot()
            ? 'SPACE  Land'
            : overWater(state.flight)
              ? 'SPACE  Splash dive'
              : 'Find open ground to land';
  const up = aloft() ? '' : canRise() ? '  ·  U  Fly up above the clouds' : '';
  const egg = (state.carried && !overCrater() ? '  ·  Fly over the volcano to drop the egg in' : '') + up;
  const breath =
    state.BREATH === 'lightning'
      ? state.flight.charge == null
        ? 'F  Beam (hold to charge)'
        : state.flight.charge < 1
          ? 'Charging...   ·   Let go of F to strike'
          : 'Full charge! Let go of F for a storm'
      : state.flight.charge == null
        ? 'F  Beam (hold to charge)'
        : state.flight.charge < 1
          ? 'Charging...   ·   Let go of F to fire'
          : 'Full charge! Let go of F for a beam';
  return `${overCrater() ? 'SPACE  Drop the egg into the volcano' : space}  ·  ${breath}  ·  R  Loop  ·  SHIFT  Boost${egg}`;
}

function sailPrompt() {
  const shore =
    [shipSpaceHint(), diveAct() && `U  ${diveAct()[0]}`].filter(Boolean).join('   ·   ') ||
    'Sail close to land to go ashore';
  const rod = toolHint();
  const fish =
    !rod && state.follower && state.follower.stage < GROWN && has('rod')
      ? `   ·   Stop the ship and fish to feed ${state.follower.name}`
      : '';
  return `${shore}   ·   SHIFT  Full sail${bellHint()}${rod ? `   ·   ${rod}` : ''}${fish}`;
}
