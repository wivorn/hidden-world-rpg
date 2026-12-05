// Mom's stew. Once a day, a little while after you come home, Mom hangs a pot over the hearth, stirs it, ladles out a
// bowl and carries it over to the table. SPACE at the table takes it. Ask her for food and she starts a pot straight
// away, if she hasn't made one today. Whether a bowl is waiting, and the day she last cooked, are kept in `stats` so
// they're saved with the game; a pot still on the fire isn't, and she simply makes it again.

const STEW_COOK = 7;
// How long the player has to be home before she thinks of supper.
const STEW_SETTLE = 4;
const STEW_REACH = 26;

// step: null (not cooking), 'toHearth', 'stir' or 'toTable'
const stew = { step: null, t: 0, beatT: 0, homeT: 0, spot: null };
let stewHearth = null;
let stewTable = null;

function stewFurniture() {
  stewHearth ||= objects.find((o) => o.key === 'hearth' && inRoom(ROOMS.home, o));
  stewTable ||= objects.find((o) => o.key === 'table' && inRoom(ROOMS.home, o));
  return stewHearth && stewTable;
}

// Where the bowl sits: on the plate at the left end of the table.
const stewBowlAt = () => ({ x: stewTable.x - 7, y: stewTable.y - 12 });
const stewCooking = () => !!stew.step;
const stewWaiting = () => !!stats.stewOnTable;
const stewStatus = () => (stewWaiting() ? 'onTable' : stewCooking() ? 'cooking' : stats.stewDay === dayCount ? 'eaten' : 'none');

// Starts a pot unless one's on, a bowl's waiting, or she's cooked today already. Returns whether she started.
function startStew() {
  if (stew.step || stewWaiting() || stats.stewDay === dayCount || !stewFurniture()) return false;
  Object.assign(stew, { step: 'toHearth', t: 0, beatT: 0, spot: standSpotNear(mom, stewHearth.x + 12, stewHearth.y + 10) });
  return true;
}

// Runs every frame. Mom remembers supper once the player has been home a little while (and has their backpack, so
// she isn't cooking through the first morning's reminders).
function updateStew(dt) {
  if (!stewFurniture()) return;
  stew.homeT = indoors === ROOMS.home && !fade ? stew.homeT + dt : 0;
  if (stew.homeT > STEW_SETTLE && has('backpack') && !(mom.talkT > 0) && !momTurn && startStew()) {
    npcSay(mom, pickLine('stewStart', ['You look half starved, {name}. I\'ll put the stew on.', 'Sit down before you fall down. Stew\'s going on.', 'Right. Supper.']));
  }
  if (stewWaiting() && indoors === ROOMS.home && Math.random() < dt * 2.5) {
    const b = stewBowlAt();
    particles.push({ type: 'steam', x: b.x + (Math.random() - 0.5) * 6, y: b.y - 3, vx: (Math.random() - 0.5) * 3, vy: -8 - Math.random() * 4, life: 0, max: 1 });
  }
}

// Mom's side of it, from updateNpc. Returns true while the stew has her busy.
function momChore(n, dt) {
  if (!stew.step || !stewFurniture()) return false;
  if (stew.step === 'toHearth') {
    if (stroll(n, stew.spot.x, stew.spot.y, dt)) Object.assign(stew, { step: 'stir', t: 0 });
    return true;
  }
  if (stew.step === 'stir') {
    n.dir = 'left';
    // she sways as she stirs
    n.frame = Math.floor(stew.t * 3) % 2;
    stew.t += dt;
    if ((stew.beatT -= dt) <= 0) {
      stew.beatT = 0.35;
      const p = stewPotAt();
      particles.push({ type: 'steam', x: p.x + (Math.random() - 0.5) * 8, y: p.y - 4, vx: (Math.random() - 0.5) * 4, vy: -12 - Math.random() * 6, life: 0, max: 1.1 });
      if (sameSpace(n) && Math.random() < 0.4) Sfx.sizzle(0.6);
      if (Math.random() < 0.12) Object.assign(n, { emote: 'note', emoteT: 1.2 });
    }
    if (stew.t >= STEW_COOK) Object.assign(stew, { step: 'toTable', spot: standSpotNear(n, stewTable.x - 24, stewTable.y + 8) });
    return true;
  }
  // toTable, bowl in hand
  if (!stroll(n, stew.spot.x, stew.spot.y, dt)) return true;
  Object.assign(stew, { step: null });
  Object.assign(n, { dir: 'right', frame: 0, state: 'idle', timer: 2 });
  stats.stewOnTable = 1;
  stats.stewDay = dayCount;
  if (sameSpace(n)) {
    Sfx.thunk(0.5);
    npcSay(n, pickLine('stewServed', ['Stew\'s on the table, {name}. Eat it while it\'s hot.', 'There. Stew. Don\'t tell the baker it\'s better than her bread.', 'Bowl\'s on the table. If the hens ask, it\'s not chicken.']));
  }
  return true;
}

// The pot hangs in the mouth of the hearth while she's at it.
const stewPotAt = () => ({ x: stewHearth.x, y: stewHearth.y - 8 });

function nearStew() {
  if (indoors !== ROOMS.home || !stewWaiting() || !stewFurniture()) return false;
  const b = stewBowlAt();
  return Math.hypot(player.x - b.x, player.y - stewTable.y) < STEW_REACH;
}

function takeStew() {
  const b = stewBowlAt();
  stats.stewOnTable = 0;
  give('stew');
  Sfx.pickup();
  popIcon('stew', b.x, b.y - 6);
  faceToward(player, b.x - player.x, b.y - player.y);
  if (!stats.stews) toast('MOM\'S STEW', 'The heartiest meal on the island. Eat it from your backpack for a long burst of energy');
  stats.stews = (stats.stews || 0) + 1;
  npcSay(mom, pickLine('stewTaken', ['Mind, it\'s hot.', 'Take it with you if you must. Bring the bowl back.', 'That\'s the last of the carrots. Blame the hens.']));
}

// What she says when asked for food, in her scripted voice: about the stew, or nothing to leave it to her usual lines.
function stewLine() {
  if (stewWaiting()) return pickLine('stewWaiting', ['There\'s a bowl on the table with your name on it.', 'Stew. Table. Go on.']);
  if (stewCooking()) return pickLine('stewCooking', ['It\'s on the fire. Patience, {name}.', 'Stirring as fast as I can, love.']);
  if (stats.stewDay === dayCount) return pickLine('stewDone', ['One pot a day, love. I\'m your mother, not the baker.', 'You\'ve had your stew. The baker sells bread, I hear.']);
  return null;
}

// Things to draw among the room's furniture and people, sorted by depth with them.
function stewItems(cx, cy) {
  if (indoors !== ROOMS.home || !stewFurniture()) return [];
  const items = [];
  if (stew.step === 'stir') {
    items.push({ y: stewHearth.y, sortY: stewHearth.y + 0.1, draw: () => drawStewPot(cx, cy) });
  }
  if (stew.step === 'toTable') {
    const side = { left: -5, right: 5 }[mom.dir] || 0;
    items.push({ y: mom.y, sortY: mom.y + (mom.dir === 'up' ? -0.1 : 0.1), draw: () => drawStewBowl(mom.x + side, mom.y - 1, cx, cy) });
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
  const bub = Math.floor(time * 4) % 3;
  px(ctx, sx - 2 + bub * 2, sy - 3, '#c8823a');
  rect(ctx, sx - 6, sy - 2, 12, 1, '#1c1c20');
}
