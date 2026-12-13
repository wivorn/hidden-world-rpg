// Fred, the girl's lost dog: hiding somewhere on the island until found, then carried home to her (or petted, once
// he's home).

import {
  CLEARING,
  DIR_VEC,
  DOG_EATS,
  OX,
  OY,
  SPR,
  Sfx,
  TILE,
  afterFood,
  aloft,
  blocked,
  carrying,
  ctx,
  defineFeature,
  drawEmote,
  drawShadow,
  dust,
  earshot,
  faceToward,
  ghostReply,
  give,
  grounded,
  move,
  nearNpc,
  npcSay,
  npcs,
  objects,
  onFooting,
  onScreen,
  player,
  popIcon,
  rand,
  sameSpace,
  standSpotNear,
  state,
  unseen,
} from '../game.js';

// The girl's dog is lost in the forest. Carrying him home is how the player gets their first iron.
export const dogOwner = npcs.find((n) => n.look.id === 'girl');

const DOG_ASK =
  'Have you seen my dog Fred? He chased a squirrel into the forest, past the west gate! Please find him and carry him home.';

const DOG_THANKS = ["Fred hasn't left my side since you brought him home!", 'Thank you for finding Fred, {name}!'];

export const dog = {
  foot: { w: 8, h: 4 },
  dir: 'left',
  anim: 0,
  state: 'lost',
  asked: false,
  walking: false,
  stuck: 0,
  barkT: 3,
  emote: null,
  emoteT: 0,
};

Object.assign(dog, dogHideout());

// Tucked in behind a pine just outside the woodcutter's clearing, so mostly the barking gives him away.
function dogHideout() {
  const cx = (CLEARING.x + OX) * TILE;
  const cy = (CLEARING.y + OY) * TILE;
  const ring = (o) => Math.hypot(o.x - cx, (o.y - cy) * 1.4);
  const pines = objects
    .filter((o) => (o.key === 'pine' || o.key === 'pine2') && ring(o) > 7.5 * TILE && ring(o) < 12 * TILE)
    .sort((a, b) => a.y - b.y);
  for (const p of pines) {
    for (const dx of [11, -11]) {
      const x = p.x + dx;
      const y = p.y - 7;
      if (!blocked(x - 8, y - 4, x + 8, y, dog)) return { x, y };
    }
  }
  return standSpotNear(dog, cx, cy);
}

export const dogName = () => (dog.asked ? 'Fred' : 'the dog');

function nearDog() {
  if (carrying() || !grounded() || !sameSpace(dog)) return false;
  return Math.hypot(dog.x - player.x, dog.y - player.y) < 20;
}

// Space goes to the dog unless someone to talk to is closer.
export function dogFirst() {
  if (!nearDog()) return false;
  const n = nearNpc();
  return !n || Math.hypot(dog.x - player.x, dog.y - player.y) < Math.hypot(n.x - player.x, n.y - player.y);
}

export function pickUpDog() {
  dog.state = 'carried';
  faceToward(player, dog.x - player.x, dog.y - player.y);
  Sfx.bark(1);
  Sfx.pickup();
}

export function petDog() {
  Object.assign(dog, { emote: 'heart', emoteT: 1.8, dir: player.x > dog.x ? 'right' : 'left', barkT: 6 });
  Sfx.bark(0.8);
}

// The owner asks for her dog until he's back, and takes him when he's carried up to her.
export function dogTalk(n) {
  if (n !== dogOwner || dog.state === 'home') return false;
  if (dog.state === 'carried') bringDogHome();
  else {
    dog.asked = true;
    npcSay(n, DOG_ASK);
    Object.assign(n, { emote: 'question', emoteT: 1.8 });
  }
  return true;
}

function bringDogHome() {
  const n = dogOwner;
  const [vx, vy] = DIR_VEC[player.dir];
  Object.assign(dog, standSpotNear(dog, player.x + vx * 12, player.y + vy * 10 + 2), {
    state: 'home',
    asked: true,
    walking: false,
    emote: 'heart',
    emoteT: 1.8,
    barkT: 8,
  });
  dust(dog.x, dog.y);
  Sfx.bark(1);
  npcSay(
    n,
    'Fred! You found him! Thank you, {name}! Here, Papa brought this lump of iron back from the volcano isle. The smith could make you a pickaxe with it!',
  );
  Object.assign(n, { emote: 'heart', emoteT: 1.8 });
  faceToward(n, player.x - n.x, player.y - n.y);
  n.lines = [...DOG_THANKS, ...n.lines];
  n.nightLines = [...DOG_THANKS, ...n.nightLines];
  give('iron');
  popIcon('iron', player.x, player.y - 30);
  Sfx.reward();
}

function updateDog(dt) {
  if (state.level) return; // not in the level editor (js/dev/level.js)
  if (dog.emoteT > 0) dog.emoteT -= dt;
  if (dog.state === 'carried') return;
  dog.barkT -= dt;
  const near = sameSpace(dog) && Math.hypot(dog.x - player.x, dog.y - player.y) < 120;
  if (dog.state === 'lost') {
    if (dog.barkT > 0) return;
    dog.barkT = near ? 2.5 + rand() * 2 : 5 + rand() * 5;
    if (sameSpace(dog)) Sfx.bark(0.7 * earshot(dog.x, dog.y));
    Object.assign(dog, { emote: near ? 'exclaim' : 'question', emoteT: 1.2 });
    if (near && Math.abs(player.x - dog.x) > 2) dog.dir = player.x > dog.x ? 'right' : 'left';
    return;
  }
  // home: trot after the owner and sit at her heel
  const n = dogOwner;
  // the veil cloak hides the player from eyes, not from a nose
  if (unseen() && sameSpace(dog) && dog.barkT <= 0 && Math.hypot(dog.x - player.x, dog.y - player.y) < 40) {
    dog.barkT = 3 + rand() * 2;
    Sfx.bark(earshot(dog.x, dog.y));
    Object.assign(dog, { emote: 'exclaim', emoteT: 1.2, dir: player.x > dog.x ? 'right' : 'left' });
    if (!(n.talkT > 0)) {
      npcSay(n, ghostReply(n.look.id, 'dog'));
      Object.assign(n, { lookT: 1.2, emote: 'question', emoteT: 1.8 });
    }
  }
  const doing = afterFood(dog, dt, DOG_EATS, false, (ux, uy) => {
    move(dog, ux * 60 * dt, uy * 60 * dt);
    if (Math.abs(ux) > 0.2) dog.dir = ux > 0 ? 'right' : 'left';
    dog.anim += dt * 10;
  });
  if (doing) {
    dog.walking = doing === 'going';
    return;
  }
  const tx = n.x + (n.dir === 'left' ? 14 : -14);
  const ty = n.y + 3;
  const dx = tx - dog.x;
  const dy = ty - dog.y;
  const d = Math.hypot(dx, dy);
  if (d > 160 || dog.stuck > 1.5) {
    Object.assign(dog, standSpotNear(dog, tx, ty), { stuck: 0, walking: false });
    return;
  }
  if (d > 12 || (dog.walking && d > 3)) {
    dog.walking = true;
    const sp = Math.min(d, (d > 40 ? 75 : 48) * dt);
    if (move(dog, (dx / d) * sp, (dy / d) * sp)) dog.stuck = 0;
    else dog.stuck += dt;
    if (Math.abs(dx) > 1) dog.dir = dx > 0 ? 'right' : 'left';
    dog.anim += dt * 10;
  } else {
    dog.walking = false;
    if (Math.abs(n.x - dog.x) > 3) dog.dir = n.x > dog.x ? 'right' : 'left';
  }
  if (dog.barkT <= 0) {
    dog.barkT = 12 + rand() * 14;
    if (sameSpace(dog)) Sfx.bark(0.5 * earshot(dog.x, dog.y));
  }
}

function drawDog(cx, cy) {
  const x = Math.round(dog.x) - cx;
  const y = Math.round(dog.y) - cy;
  const wag = dog.state === 'home' || dog.emote === 'exclaim' ? 6 : 2;
  const f = dog.walking ? Math.floor(dog.anim) % 2 : 2 + (Math.floor(state.time * wag) % 2);
  drawShadow(x, y, 7, 1.5);
  ctx.drawImage(SPR.dog[dog.dir][f], x - 9, y - 13);
}

function restoreDog(d) {
  dog.asked = d.asked;
  if (d.state === 'carried') dog.state = 'carried';
  if (d.state !== 'home') return;
  Object.assign(dog, standSpotNear(dog, dogOwner.x - 14, dogOwner.y + 3), { state: 'home' });
  dogOwner.lines = [...DOG_THANKS, ...dogOwner.lines];
  dogOwner.nightLines = [...DOG_THANKS, ...dogOwner.nightLines];
}

defineFeature({
  id: 'dog',
  worldItems: (cx, cy) =>
    dog.state !== 'carried' && sameSpace(dog) && onScreen(dog.x, dog.y, cx, cy, 20)
      ? [{ y: dog.y, draw: () => drawDog(cx, cy) }]
      : [],
  worldOver(cx, cy) {
    if (dog.emoteT > 0 && dog.state !== 'carried' && sameSpace(dog) && !aloft()) drawEmote(dog, cx, cy, 20);
  },
  update: (dt) => onFooting(dog, dt, () => updateDog(dt)),
  save: () => ({ state: dog.state, asked: dog.asked }),
  load(saved) {
    if (saved) restoreDog(saved);
  },
});
