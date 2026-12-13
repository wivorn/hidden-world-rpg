// Mom's stew. Ask her for food and she hangs a pot over the hearth, stirs it, ladles out a bowl and carries it over to
// the table, once a day. SPACE at the table takes it. Whether a bowl is waiting, and the day she last cooked, are kept in `stats` so
// they're saved with the game; a pot still on the fire isn't, and she simply makes it again.

import {
  ROOMS,
  SPR,
  Sfx,
  ctx,
  defineFeature,
  ellipse,
  faceToward,
  give,
  has,
  homeBelt,
  inRoom,
  mom,
  npcSay,
  objects,
  particles,
  pickLine,
  player,
  popIcon,
  px,
  rand,
  rect,
  relightFire,
  sameSpace,
  setMomLines,
  standSpotNear,
  state,
  stats,
  stroll,
  toast,
} from '../game.js';

const STEW_COOK = 7;
export const STEW_REACH = 26;

// step: null (not cooking), 'toHearth', 'stir' or 'toTable'
// onTable: a bowl is waiting on the table; day: the day the last one was served; breakfast: it's the first morning's,
// which Mom won't let them leave without
export const stew = { step: null, t: 0, beatT: 0, spot: null, onTable: 0, day: 0, breakfast: 0 };
let stewHearth = null;
export let stewTable = null;

export function stewFurniture() {
  stewHearth ||= objects.find((o) => o.key === 'hearth' && inRoom(ROOMS.home, o));
  stewTable ||= objects.find((o) => o.key === 'bareTable' && inRoom(ROOMS.home, o));
  return stewHearth && stewTable;
}

// Where the bowl sits: in the middle of the table.
export const stewBowlAt = () => ({ x: stewTable.x, y: stewTable.y - 12 });
const stewCooking = () => !!stew.step;
export const stewWaiting = () => !!stew.onTable;
export const stewStatus = () =>
  stewWaiting() ? 'onTable' : stewCooking() ? 'cooking' : stew.day === state.dayCount ? 'eaten' : 'none';

// A new game starts with a bowl of stew on the table, and Mom won't let them out of the door until they've taken it.
// Later bowls they can leave where they are.
export const breakfastWaiting = () => !!stew.breakfast && stewWaiting();

function serveBreakfast() {
  Object.assign(stew, { onTable: 1, day: state.dayCount, breakfast: 1 });
  setMomLines();
}

// Every morning they wake up at home there's a bowl on the table: that day's pot, so she won't make another today.
// A pot she had on the fire when they went to bed has become this bowl.
function serveMorningStew() {
  stew.step = null;
  Object.assign(stew, { onTable: 1, day: state.dayCount });
}

// Starts a pot unless one's on, a bowl's waiting, or she's cooked today already. Returns whether she started.
export function startStew() {
  if (stew.step || stewWaiting() || stew.day === state.dayCount || !stewFurniture()) return false;
  Object.assign(stew, {
    step: 'toHearth',
    t: 0,
    beatT: 0,
    spot: standSpotNear(mom, stewHearth.x + 12, stewHearth.y + 10),
  });
  return true;
}

// Runs every frame: a bowl waiting on the table steams.
function updateStew(dt) {
  if (!stewFurniture()) return;
  if (stewWaiting() && state.indoors === ROOMS.home && rand() < dt * 2.5) {
    const b = stewBowlAt();
    particles.push({
      type: 'steam',
      x: b.x + (rand() - 0.5) * 6,
      y: b.y - 3,
      vx: (rand() - 0.5) * 3,
      vy: -8 - rand() * 4,
      life: 0,
      max: 1,
    });
  }
}

// Mom's side of it, from updateNpc. Returns true while the stew has her busy.
export function momChore(n, dt) {
  if (!stew.step || !stewFurniture()) return false;
  if (stew.step === 'toHearth') {
    if (stroll(n, stew.spot.x, stew.spot.y, dt)) {
      if (stewHearth.out) relightFire(stewHearth);
      Object.assign(stew, { step: 'stir', t: 0 });
    }
    return true;
  }
  if (stew.step === 'stir') {
    if (stewHearth.out) {
      relightFire(stewHearth);
      if (sameSpace(n)) npcSay(n, "Hey! I'm still cooking on that — let me get it lit again.");
    }
    n.dir = 'left';
    // she sways as she stirs
    n.frame = Math.floor(stew.t * 3) % 2;
    stew.t += dt;
    if ((stew.beatT -= dt) <= 0) {
      stew.beatT = 0.35;
      const p = stewPotAt();
      particles.push({
        type: 'steam',
        x: p.x + (rand() - 0.5) * 8,
        y: p.y - 4,
        vx: (rand() - 0.5) * 4,
        vy: -12 - rand() * 6,
        life: 0,
        max: 1.1,
      });
      if (sameSpace(n) && rand() < 0.4) Sfx.sizzle(0.6);
      if (rand() < 0.12) Object.assign(n, { emote: 'note', emoteT: 1.2 });
    }
    if (stew.t >= STEW_COOK)
      Object.assign(stew, { step: 'toTable', spot: standSpotNear(n, stewTable.x - 24, stewTable.y + 8) });
    return true;
  }
  // toTable, bowl in hand
  if (!stroll(n, stew.spot.x, stew.spot.y, dt)) return true;
  Object.assign(stew, { step: null });
  Object.assign(n, { dir: 'right', frame: 0, state: 'idle', timer: 2 });
  stew.onTable = 1;
  stew.day = state.dayCount;
  if (sameSpace(n)) {
    Sfx.thunk(0.5);
    npcSay(
      n,
      pickLine('stewServed', [
        "Stew's on the table, {name}. Eat it while it's hot.",
        "There. Stew. Don't tell the baker it's better than her bread.",
        "Bowl's on the table. If the hens ask, it's not chicken.",
      ]),
    );
  }
  return true;
}

// The pot hangs in the mouth of the hearth while she's at it.
const stewPotAt = () => ({ x: stewHearth.x, y: stewHearth.y - 8 });

export function nearStew() {
  if (state.indoors !== ROOMS.home || !stewWaiting() || !stewFurniture()) return false;
  const b = stewBowlAt();
  return Math.hypot(player.x - b.x, player.y - stewTable.y) < STEW_REACH;
}

export function takeStew() {
  const b = stewBowlAt();
  stew.onTable = 0;
  give('stew');
  Sfx.pickup();
  popIcon('stew', b.x, b.y - 6);
  faceToward(player, b.x - player.x, b.y - player.y);
  if (!stats.stews)
    toast("MOM'S STEW", 'The heartiest meal on the island. Eat it from your backpack for a long burst of energy');
  stats.stews = (stats.stews || 0) + 1;
  const breakfast = stew.breakfast;
  stew.breakfast = 0;
  setMomLines();
  if (breakfast && has('backpack') && (has('toolBelt') || homeBelt.hidden))
    return npcSay(mom, 'Good. Now off you go, and be back for supper.');
  npcSay(
    mom,
    pickLine('stewTaken', [
      "Mind, it's hot.",
      'Take it with you if you must. Bring the bowl back.',
      "That's the last of the carrots. Blame the hens.",
    ]),
  );
}

// What she says when asked for food, in her scripted voice: about the stew, or nothing to leave it to her usual lines.
export function stewLine() {
  if (stewWaiting())
    return pickLine('stewWaiting', ["There's a bowl on the table with your name on it.", 'Stew. Table. Go on.']);
  if (stewCooking())
    return pickLine('stewCooking', ["It's on the fire. Patience, {name}.", 'Stirring as fast as I can, love.']);
  if (stew.day === state.dayCount)
    return pickLine('stewDone', [
      "One pot a day, love. I'm your mother, not the baker.",
      "You've had your stew. The baker sells bread, I hear.",
    ]);
  return null;
}

// Things to draw among the room's furniture and people, sorted by depth with them.
function stewItems(cx, cy) {
  if (state.indoors !== ROOMS.home || !stewFurniture()) return [];
  const items = [];
  if (stew.step === 'stir') {
    items.push({ y: stewHearth.y, sortY: stewHearth.y + 0.1, draw: () => drawStewPot(cx, cy) });
  }
  if (stew.step === 'toTable') {
    const side = { left: -5, right: 5 }[mom.dir] || 0;
    items.push({
      y: mom.y,
      sortY: mom.y + (mom.dir === 'up' ? -0.1 : 0.1),
      draw: () => drawStewBowl(mom.x + side, mom.y - 1, cx, cy),
    });
  }
  if (stewWaiting()) {
    const b = stewBowlAt();
    items.push({ y: stewTable.y, sortY: stewTable.y + 0.1, draw: () => drawStewBowl(b.x, b.y, cx, cy) });
  }
  return items;
}

// The bowl icon with its foot at (x, y).
function drawStewBowl(x, y, cx, cy) {
  const img = SPR.icon.stew;
  ctx.drawImage(img, Math.round(x - img.width / 2) - cx, Math.round(y - img.height) - cy);
}

function drawStewPot(cx, cy) {
  const { x, y } = stewPotAt();
  const sx = Math.round(x) - cx;
  const sy = Math.round(y) - cy;
  rect(ctx, sx, sy - 14, 1, 8, '#2a2a2e');
  ellipse(ctx, sx, sy, 6, 4, '#2a2a2e');
  ellipse(ctx, sx, sy - 3, 6, 1.5, '#4a4a52');
  ellipse(ctx, sx, sy - 3, 4.5, 1, '#8a4a24');
  const bub = Math.floor(state.time * 4) % 3;
  px(ctx, sx - 2 + bub * 2, sy - 3, '#c8823a');
  rect(ctx, sx - 6, sy - 2, 12, 1, '#1c1c20');
}

defineFeature({
  id: 'stew',
  update: updateStew,
  save: () => ({ onTable: stew.onTable, day: stew.day, breakfast: stew.breakfast }),
  load(saved) {
    Object.assign(stew, { onTable: saved?.onTable || 0, day: saved?.day || 0, breakfast: saved?.breakfast || 0 });
  },
  worldItems: stewItems,
  on: {
    newGame: serveBreakfast,
    morning: ({ atHome }) => atHome && serveMorningStew(),
  },
});
