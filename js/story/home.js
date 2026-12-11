// The first morning at home: the backpack and the tool belt by the bed, Mom's lines about them, and Mom stopping
// them at the door until they've taken the backpack, the belt and their breakfast.

import {
  ROOMS,
  Sfx,
  TILE,
  bag,
  breakfastWaiting,
  faceToward,
  give,
  has,
  npcSay,
  npcs,
  objects,
  onEvent,
  player,
  renderInventory,
  sameSpace,
  state,
  toast,
  touchScreen,
  unseen,
} from '../game.js';

export const backpack = objects.find((o) => o.key === 'backpack');
export const homeBelt = objects.find((o) => o.key === 'toolBelt');
let beltNagged = false;
export const mom = npcs.find((n) => n.look.id === 'mom');
state.momNagT = 0;

export function nearBackpack() {
  return state.indoors && !backpack.hidden && Math.hypot(backpack.x - player.x, backpack.y - player.y) < 22;
}

export function pickUpBackpack() {
  wearBackpack();
  Sfx.pickup();
  toast(
    'BACKPACK',
    touchScreen.matches
      ? 'Tap a tool to take it in hand, and tap it again to use it. The backpack button opens your backpack, the tunic your equipments'
      : 'Number keys or Tab pick a tool and F uses it, or click a tool to pick it and again to use it. B opens your backpack, E your equipments',
  );
  faceToward(player, backpack.x - player.x, backpack.y - player.y);
  npcSay(
    mom,
    !has('toolBelt')
      ? "That's it! And take your father's old tool belt too, it's right beside it."
      : breakfastWaiting()
        ? "That's it! Now, there's stew on the table. Nobody leaves this house on an empty stomach."
        : "That's it! Off you go then, and be back for supper.",
  );
}

export function nearHomeBelt() {
  return state.indoors && !homeBelt.hidden && Math.hypot(homeBelt.x - player.x, homeBelt.y - player.y) < 22;
}

export function pickUpBelt() {
  homeBelt.hidden = true;
  give('toolBelt');
  Sfx.pickup();
  toast('TOOL BELT', 'Worn at the waist: room for four more things in your backpack');
  faceToward(player, homeBelt.x - player.x, homeBelt.y - player.y);
  npcSay(
    mom,
    !has('backpack')
      ? "Good, the belt. Now your backpack, love, it's right there by the bed.{set:momBag}"
      : breakfastWaiting()
        ? "Your father's old belt! It suits you. Now, there's stew on the table. You're not going anywhere until you take it."
        : "Your father's old belt! It suits you. Off you go, and be back for supper.",
  );
  setMomLines();
}

export function wearBackpack() {
  backpack.hidden = true;
  bag.backpack = 1;
  renderInventory();
  player.look = { ...player.look, pack: true };
  setMomLines();
}

// What mom says depends on what's still lying by the bed.
export function setMomLines() {
  const belt = !has('toolBelt') && !homeBelt.hidden;
  const food = breakfastWaiting()
    ? "Your stew's on the table, {name}. Eat before you go."
    : "Hungry? Just ask, and I'll put the stew on.";
  if (!has('backpack')) {
    mom.lines = belt
      ? [
          "Your backpack and your father's old tool belt are by your bed. Take them both!{set:momBag}",
          "Don't forget your backpack when you go out!{set:momBag}",
          food,
        ]
      : [
          "Now your backpack, love. It's by your bed.{set:momBag}",
          "Don't forget your backpack when you go out!{set:momBag}",
          food,
        ];
    mom.nightLines = [
      `Your backpack${belt ? ' and tool belt are' : ' is'} by your bed, sweetheart.{set:momBag}`,
      "It's dark out! Adventures can wait for the morning.",
      "There's stew keeping warm by the fire.",
    ];
  } else {
    mom.lines = [
      'The smith makes a fine axe, I hear. Go and ask him.{set:momAxe}',
      'Be home before dark, {name}!',
      'Say hello to the chief for me.',
      "Off you go! The island won't explore itself.",
      "When it gets dark, come home. Your bed's made.",
    ];
    mom.nightLines = [
      "There you are! It's late, {name}. Your bed's made.",
      'Get some sleep, love. The island will still be there in the morning.',
      "There's stew keeping warm by the fire.",
      "Going out again in the dark? Take a torch, and don't be long.",
    ];
    if (belt) mom.lines.unshift("Your father's old tool belt is still by your bed. It holds four more things!");
    if (breakfastWaiting()) mom.lines.unshift(food);
  }
  mom.lineI = 0;
}

// At the door of the house on the first morning: she won't let them out without the backpack or their breakfast stew,
// and calls them back for the belt the first time. True if she stopped them.
export function momStopsLeaving() {
  const belt = !has('toolBelt') && !homeBelt.hidden && (!beltNagged || state.momNagT > 0);
  const stew = breakfastWaiting();
  if (state.indoors !== ROOMS.home || (has('backpack') && !belt && !stew)) return false;
  player.y = (state.indoors.ry + state.indoors.h + 2) * TILE - 2;
  player.dir = 'up';
  if (state.momNagT <= 0) {
    state.momNagT = 2.5;
    npcSay(
      mom,
      !has('backpack')
        ? "{name}! Your backpack! You'll forget your head one day.{set:momBag}"
        : belt
          ? "Wait, {name}! Take your father's old tool belt too, it's by your bed. Room for four more things!"
          : '{name}! Your stew! Nobody leaves this house on an empty stomach.',
    );
    Object.assign(mom, { emote: 'exclaim', emoteT: 1.2 });
    if (has('backpack') && belt) beltNagged = true;
  }
  return true;
}

// What Mom says about water on her floor, the first time, the next, and from then on.
const SPILL_LINES = [
  '{name}! Not on my clean floor!',
  "Again? The garden's outside, {name}.",
  "Watering the floorboards won't make them grow, love. Your father tried it once.",
  'Right. Next time, you get the mop.',
];
let spills = 0;
let scoldedAt = -9;

onEvent('spilled', () => {
  if (state.indoors !== ROOMS.home || !sameSpace(mom) || Math.abs(state.time - scoldedAt) < 4) return;
  scoldedAt = state.time;
  Object.assign(mom, { emote: 'exclaim', emoteT: 1.2 });
  // under the veil cloak, there's nobody there to tell off
  if (unseen()) return npcSay(mom, 'Where is all this water coming from? Not the roof again!');
  faceToward(mom, player.x - mom.x, player.y - mom.y);
  npcSay(mom, SPILL_LINES[Math.min(spills++, SPILL_LINES.length - 1)]);
});
