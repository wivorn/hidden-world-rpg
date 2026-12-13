// What the player can do where they stand, in priority order: the one list that both the prompt and SPACE read. The
// first entry whose `when` holds gives the prompt; SPACE does the first entry, with an `act`, whose `can` (or else
// `when`) holds. Entries with no `act` only say something (a hint, a reason it can't be done), and SPACE passes them
// by. The touch buttons are made from the prompt, so they follow too.
//
//   { id, when() { return target or falsy }, prompt(target) { return text }, act(target) {}, can() {} }
//
// Riding, sailing, plundering, sitting and diving come before this list in action() and render(): they're modes the
// player is in, not things nearby, and have their own refactor coming (docs/roadmap.md, 3d).
//
// Functions are called by name inside each entry rather than stored, so a test or the dev console can replace one.

import {
  DRAGON_SPECIES,
  ITEMS,
  ROOMS,
  SHOPS,
  bagFull,
  bagHint,
  board,
  carriedOut,
  chillInHotSpring,
  climbFace,
  climbLadder,
  coinShown,
  diveHint,
  dog,
  dogFirst,
  dogName,
  dogOwner,
  doorAhead,
  eggs,
  enterBuilding,
  faceClimb,
  feedByHand,
  feedTarget,
  fenceHopSpot,
  giftPrompt,
  giftTarget,
  giveGift,
  harvest,
  has,
  hopDown,
  iceBlocking,
  inHotSpring,
  inPen,
  isNight,
  itemName,
  jump,
  ladderCliff,
  ladderPrompt,
  landedChestNear,
  leaveAtNursery,
  leaveAtRoost,
  ledgeDrop,
  mountPrompt,
  napInTent,
  nearBackpack,
  nearBed,
  nearCache,
  nearCarving,
  nearChest,
  nearDrop,
  nearEgg,
  nearGlowcap,
  nearHomeBelt,
  nearLadder,
  nearLookout,
  nearMirror,
  nearMount,
  nearNpc,
  nearPool,
  nearRodSocket,
  nearRuneStone,
  nearSheep,
  nearSign,
  nearSphinx,
  nearStew,
  nearStool,
  nearTent,
  nearTorEgg,
  nearTreasure,
  nearWallMap,
  nurseryBuildable,
  nurseryLeave,
  nurseryPrompt,
  nurserySite,
  openBoard,
  openCache,
  openLandedChest,
  openMirror,
  packSlots,
  pal,
  petDog,
  pickGlowcap,
  pickUpBackpack,
  pickUpBelt,
  pickUpDog,
  pickUpEgg,
  pileNear,
  placeLabel,
  player,
  playerMode,
  primary,
  raiseNursery,
  raiseRoost,
  readCarving,
  readLookout,
  rideDragon,
  ripeHint,
  ripePlot,
  rodSocketPrompt,
  roostBuildable,
  roostFull,
  roostLeave,
  roostPrompt,
  roostSite,
  seatLabel,
  signFirst,
  sitOnStool,
  sleep,
  sleepy,
  slotKey,
  speakToSphinx,
  sphinxPrompt,
  state,
  swimAct,
  swimHint,
  takeFromPile,
  takeHint,
  takeMap,
  takeStew,
  takeTreasure,
  tentNear,
  throwEgg,
  toggleChest,
  toolHint,
  torchTarget,
  touchScreen,
  touchStone,
  touchTorEgg,
  trayOpen,
  treasureFirst,
  treasurePrompt,
  useRodSocket,
  withPat,
} from './game.js';

/** @typedef {{ id: string, when: () => any, prompt: (target: any) => string, act?: (target: any) => void,
 *   can?: () => any }} Interaction */

/** @type {Interaction[]} */
const INTERACTIONS = [
  { id: 'fishing', when: () => player.fishing, prompt: () => toolHint() },
  {
    id: 'pirateChest',
    when: () => landedChestNear(),
    prompt: () => "SPACE  Open the pirates' chest",
    act: (c) => openLandedChest(c),
  },
  {
    id: 'boardShip',
    when: () => nearMount() === 'ship' && !treasureFirst(),
    prompt: () => `SPACE  Board the ship${diveHint()}`,
    act: () => board(),
  },
  {
    id: 'swim',
    when: () => swimAct(),
    prompt: (a) => `SPACE  ${a[0]}${diveHint()}${pal.surf ? '   ·   SHIFT  Full speed' : ''}`,
    act: (a) => a[1](),
  },
  {
    id: 'feedByHand',
    when: () => feedTarget(),
    prompt: (d) => withPat(`SPACE  Feed the ${itemName(carriedOut())} to ${d.name}   ·   ${toolHint()}`),
    act: (d) => feedByHand(d),
  },
  { id: 'give', when: () => giftTarget(), prompt: (n) => giftPrompt(n), act: (n) => giveGift(n) },
  {
    id: 'leaveAtRoost',
    when: () => roostLeave(),
    prompt: (d) => `SPACE  Leave ${d.name} at the roost`,
    act: (d) => leaveAtRoost(d),
  },
  {
    id: 'roostFull',
    when: () => roostFull(),
    prompt: () => `The roost holds two dragons. Say "follow me" by one to make room for ${state.follower.name}`,
  },
  {
    id: 'leaveAtNursery',
    when: () => nurseryLeave(),
    prompt: (d) => `SPACE  Leave ${d.name} at the nursery`,
    act: (d) => leaveAtNursery(d),
  },
  {
    id: 'throwEgg',
    when: () => state.carried && nearPool(),
    prompt: () => 'SPACE or F  Throw the egg into the lava',
    act: () => throwEgg(),
  },
  {
    id: 'pickUpEgg',
    when: () => nearEgg() && !(nearBed() && sleepy()) && nearEgg(),
    prompt: (e) => `SPACE  Pick up the ${DRAGON_SPECIES[e.species].name} egg`,
    act: (e) => pickUpEgg(e),
  },
  { id: 'torEgg', when: () => nearTorEgg(), prompt: () => 'SPACE  Touch the egg', act: () => touchTorEgg() },
  {
    id: 'rodSocket',
    when: () => nearRodSocket(),
    prompt: () => rodSocketPrompt(),
    act: (s) => useRodSocket(s),
  },
  {
    id: 'treasureFirst',
    when: () => treasureFirst(),
    prompt: () => treasurePrompt(),
    act: () => takeTreasure(nearTreasure()),
  },
  {
    id: 'mount',
    when: () => nearMount(),
    prompt: (m) => withPat(mountPrompt(m)),
    act: (m) => rideDragon(m),
  },
  {
    id: 'roost',
    when: () => roostSite(),
    prompt: () => roostPrompt(),
    can: () => roostBuildable(),
    act: () => raiseRoost(),
  },
  {
    id: 'nursery',
    when: () => nurserySite(),
    prompt: () => nurseryPrompt(),
    can: () => nurseryBuildable(),
    act: () => raiseNursery(),
  },
  {
    id: 'runeStone',
    when: () => nearRuneStone(),
    prompt: () => 'SPACE  Touch the rune stone',
    act: (s) => touchStone(s),
  },
  { id: 'carving', when: () => nearCarving(), prompt: () => 'SPACE  Read the carving', act: (c) => readCarving(c) },
  {
    id: 'lookout',
    when: () => nearLookout(),
    prompt: () => "SPACE  Read what's scratched on the post",
    act: () => readLookout(),
  },
  { id: 'sphinx', when: () => nearSphinx(), prompt: () => sphinxPrompt(), act: () => speakToSphinx() },
  { id: 'treasure', when: () => nearTreasure(), prompt: () => treasurePrompt(), act: (t) => takeTreasure(t) },
  { id: 'ladder', when: () => nearLadder(), prompt: (l) => ladderPrompt(l), act: (l) => climbLadder(l) },
  {
    id: 'ladderCliff',
    when: () => ladderCliff() && placeLabel('ladder'),
    prompt: () => `F  ${placeLabel('ladder')}`,
  },
  { id: 'cache', when: () => nearCache(), prompt: () => 'SPACE  Reach into the cairn', act: (c) => openCache(c) },
  {
    id: 'torch',
    when: () => torchTarget(),
    prompt: ({ say }) =>
      primary() === 'torch'
        ? `F  ${say} with your torch`
        : `${slotKey('torch')}  Ready your torch, then F to ${say[0].toLowerCase()}${say.slice(1)}${toolHint() ? `   ·   ${toolHint()}` : ''}`,
  },
  {
    id: 'iceBlocking',
    when: () => iceBlocking(),
    prompt: () => {
      const ready = primary() === 'torch' ? 'F' : slotKey('torch');
      return has('torch')
        ? `Solid ice, far too thick to break   ·   ${ready}  ${ready === 'F' ? 'Light your torch to melt it' : 'Ready your torch, then F to light it'}`
        : 'Solid ice, far too thick to break. A torch might melt it';
    },
  },
  {
    id: 'backpack',
    when: () => nearBackpack(),
    prompt: () => 'SPACE  Pick up your backpack',
    act: () => pickUpBackpack(),
  },
  { id: 'toolBelt', when: () => nearHomeBelt(), prompt: () => 'SPACE  Pick up the tool belt', act: () => pickUpBelt() },
  { id: 'stew', when: () => nearStew(), prompt: () => 'SPACE  Take the bowl of stew', act: () => takeStew() },
  {
    id: 'stool',
    when: () => nearStool(),
    prompt: (s) => `SPACE  Sit on the ${seatLabel(s)}`,
    act: (s) => sitOnStool(s),
  },
  {
    id: 'bed',
    when: () => nearBed(),
    prompt: () => {
      const hut = state.indoors === ROOMS.hut;
      if (sleepy()) return hut ? "SPACE  Sleep over at the hermit's until morning" : 'SPACE  Sleep until morning';
      return hut ? "SPACE  Nap at the hermit's until nightfall" : 'SPACE  Nap until nightfall';
    },
    act: () => sleep(),
  },
  {
    id: 'tent',
    when: () => nearTent(),
    prompt: () => {
      const pack = primary() === 'tent' && tentNear() ? '   ·   F  Pack up the tent' : '';
      return `SPACE  ${isNight() ? 'Sleep in the tent until morning' : 'Nap in the tent until nightfall'}${pack}`;
    },
    act: () => napInTent(),
  },
  {
    id: 'hotSpring',
    when: () => inHotSpring(),
    prompt: () => 'SPACE  Chill in the hot spring for 2 hours',
    act: () => chillInHotSpring(),
  },
  {
    id: 'chest',
    when: () => nearChest(),
    prompt: (c) => (c.room === 'hut' ? "SPACE  Open the hermit's chest" : 'SPACE  Open the chest'),
    act: (c) => toggleChest(true, c),
  },
  { id: 'wallMap', when: () => nearWallMap(), prompt: () => 'SPACE  Take the map', act: () => takeMap() },
  { id: 'mirror', when: () => nearMirror(), prompt: () => 'SPACE  Look in the mirror', act: () => openMirror() },
  { id: 'glowcap', when: () => nearGlowcap(), prompt: () => 'SPACE  Pick the glowcap', act: (g) => pickGlowcap(g) },
  { id: 'harvest', when: () => ripePlot(), prompt: (p) => ripeHint(p), act: (p) => harvest(p) },
  {
    id: 'pickUp',
    when: () => nearDrop(),
    prompt: (d) => {
      const pile = pileNear();
      const { item, drops: ds } = pile.find((p) => p.item === d.item) || { item: d.item, drops: [d] };
      const what =
        ds.length > 1
          ? `${ds.length} ${ITEMS[item].plural || ITEMS[item].name.toLowerCase()}`
          : ITEMS[item].name.toLowerCase();
      if (pile.length > 1) return 'SPACE  Pick from the pile';
      return bagFull(item)
        ? 'Your backpack is full. Take something out (B) and drop it (X) first'
        : `SPACE  Pick up the ${what}`;
    },
    act: () => takeFromPile(),
  },
  {
    id: 'dog',
    when: () => dogFirst(),
    prompt: () => (dog.state === 'lost' ? `SPACE  Pick up ${dogName()}` : 'SPACE  Pet Fred'),
    act: () => (dog.state === 'lost' ? pickUpDog() : petDog()),
  },
  {
    id: 'dogHome',
    when: () => dog.state === 'carried' && nearNpc() === dogOwner,
    prompt: () => 'SPACE  Give Fred back',
  },
  {
    id: 'shopSign',
    when: () => signFirst(),
    prompt: () => `SPACE  See what ${SHOPS[nearSign().shop].who} ${coinShown() ? 'makes and sells' : 'makes'}`,
    act: () => openBoard(nearSign().shop),
  },
  {
    id: 'equipHint',
    when: () => bagHint(),
    prompt: (h) => [toolHint(), `E  Open your equipments to ${h}`].filter(Boolean).join('   ·   '),
  },
  {
    id: 'door',
    when: () => doorAhead(),
    prompt: (b) => `SPACE  Go into ${ROOMS[b.room].name}`,
    act: (b) => enterBuilding(b),
  },
  {
    id: 'ledge',
    when: () => !nearNpc() && ledgeDrop(),
    prompt: () => 'SPACE  Hop down the ledge',
    act: (l) => hopDown(l),
  },
  {
    id: 'climbRock',
    when: () => !nearNpc() && faceClimb(),
    prompt: () => 'SPACE  Climb up the rock',
    act: (f) => climbFace(f),
  },
  {
    id: 'fence',
    when: () => !nearNpc() && fenceHopSpot(),
    prompt: (spot) => {
      const tool = toolHint();
      if (!spot.log) return 'SPACE  Hop over the fence';
      return `${player.running ? 'SPACE  Leap the log!' : 'SHIFT + SPACE  Take a run at it and leap'}${tool ? `   ·   ${tool}` : ''}`;
    },
    act: () => jump(),
  },
  {
    id: 'sheep',
    when: () => !nearNpc() && nearSheep(),
    prompt: (s) => {
      const tool = toolHint();
      return `${inPen(s) ? 'SPACE  Pet the sheep' : 'SPACE  Pet the sheep   ·   Walk at it to shoo it toward the pen'}${tool ? `   ·   ${tool}` : ''}`;
    },
  },
  {
    id: 'holding',
    when: () => carriedOut(),
    prompt: () => {
      const more = touchScreen.matches
        ? []
        : [!trayOpen ? 'TAB  Put it away' : packSlots.filter(Boolean).length > 1 && 'TAB  Hold the next thing'];
      return withPat([toolHint(), ...more].filter(Boolean).join('   ·   '));
    },
  },
  {
    id: 'toolHint',
    when: () => toolHint() || takeHint(),
    prompt: () => withPat([toolHint(), takeHint()].filter(Boolean).join('   ·   ')),
  },
  { id: 'swimming', when: () => player.swimming, prompt: () => swimHint() },
  {
    id: 'carryingEgg',
    when: () => state.carried,
    prompt: () => "Carry the egg up through the fire mountain's cave and throw it into the lava   ·   F  Set it down",
  },
  {
    id: 'carryingDog',
    when: () => dog.state === 'carried',
    prompt: () => `Carry ${dogName()} home${dog.asked ? ' to the girl in the village' : ''}`,
  },
  {
    id: 'eggWarming',
    when: () => eggs.some((e) => e.state === 'warming' && Math.hypot(player.x - e.x, player.y - e.y) < 70),
    prompt: () => 'The egg is warming up...',
  },
];

// The entry the prompt shows, and what it's about: [entry, target], or null.
function interactionHere() {
  for (const e of INTERACTIONS) {
    const target = e.when();
    if (target) return [e, target];
  }
  return null;
}

export function interactionPrompt() {
  const here = interactionHere();
  return here ? here[0].prompt(here[1]) : withPat('');
}

// Does what SPACE does here, if anything in the list; false if nothing did.
export function interact() {
  for (const e of INTERACTIONS) {
    if (!e.act) continue;
    const target = (e.can || e.when)();
    if (target) {
      e.act(target);
      return true;
    }
  }
  return false;
}

// SPACE: nothing during a hop, a fade or a bite; otherwise whatever the player's mode does (js/player/modes.js), on
// foot the first thing in INTERACTIONS.
export function action() {
  if (state.hop || state.fade || player.downT > 0) return;
  playerMode().act();
}
