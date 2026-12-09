// Dragon eggs: the story of the first one (the chief, the hermit, the lava), picking eggs up and setting them down,
// and hatching.

import {
  DIR_VEC,
  DRAGON_SPECIES,
  ROOMS,
  SPR,
  Sfx,
  TILE,
  askName,
  blocked,
  boxDist,
  bringAlong,
  burst,
  carrying,
  dragons,
  earshot,
  eggs,
  faceToward,
  fadeTo,
  grottoEgg,
  muse,
  nearPool,
  npcs,
  particles,
  placeCollider,
  player,
  poolHatchSpot,
  rand,
  schedule,
  setFollower,
  setStoryFlag,
  state,
  story,
  throwEgg,
  toggleTorch,
  torchLit,
  wakeJet,
} from '../game.js';

export const HATCH_TIME = 6;
const STORY_LINES = {
  carried: {},
  warming: { kid: "It's hatching! It's hatching!" },
  hatched: {
    hermit: 'A dragon of your very own. Young dragons grow strong on fish from the open sea.',
    chief: 'A new dragon in our village! This is a great day.',
    kid: 'Your baby dragon is SO cute!',
    fisher:
      "That little dragon keeps eyeing my fish! Take it out in the longship and fish off the side. Whatever you reel in, it'll dive right in after.",
  },
  grown: {
    hermit: 'It has grown into a true dragon. Grown dragons want a roost, and two that roost together may lay an egg.',
    chief: 'A full-grown dragon! Our people will ride the skies again.',
    kid: '{dragon} is HUGE now! Can I ride too?!',
    fisher: 'Ha! It ate its fill out there. Mighty beast now!',
  },
};

export const STAGES = ['ruin', 'carried', 'warming', 'hatched', 'grown'];

// With the first egg in hand the villagers send the player to the chief, the chief sends them on to the old
// adventurer living as a hermit on the north-east isle, and he tells them about the lava. Talking to the next
// one in line moves it on; until then everyone points the way, every other word.
const EGG_TRAIL = {
  chief: {
    default: 'A dragon egg?! You must show the chief, {name}. If anyone knows what to do with it, he does.',
    kid: 'Is that a DRAGON EGG?! Show the chief! Show the chief!',
    mom: "Is that... a DRAGON egg? Go and show the chief this minute, {name}! He'll know what to do.",
    fisher: "Forty winters at sea and I've never seen an egg like that. Take it to the chief, {name}.",
    smith: "That's no hen's egg, {lad}. Take it to the chief.",
    merchant: "I'd pay a fortune for that egg! ...But your chief would never forgive me. Show it to him first.",
  },
  hermit: {
    default: 'The chief sent you to the old hermit? Sail north-east, {name}. His isle is the one with the lone hut.',
    chief: 'The hermit on the north-east isle, {name}. He knows the ways of dragons better than anyone alive.',
    kid: 'The hermit used to be a real adventurer! He fought a sea serpent! ...Probably.',
    fisher:
      'The old hermit? Sail north-east from the harbour till you see his hut on the shore. Quite the adventurer in his day, they say.',
    mom: "All the way out to the hermit's isle? Then wrap up warm, and be home before dark!",
  },
};
const CHIEF_EGG =
  'A dragon egg... I never thought I would see one again. When I was young, a great adventurer sailed every sea, and they say he flew with dragons. He is old now, and lives as a hermit on the isle to the north-east. Take the egg to him, {name}. He will know how to wake it.';
const HERMIT_EGG =
  'A dragon egg! So the old stories were true. No hearth is hot enough to wake it. A cave at the foot of the fire mountain climbs to a pool of lava at its heart: throw the egg in. And wear something fireproof, or the heat will drive you back.';
const eggTrail = () => (state.eggStage !== 'carried' || story.hermitEgg ? null : story.chiefEgg ? 'hermit' : 'chief');

// `asked`: the player brought the egg up, so the answer comes every time.
export function eggLine(n, asked) {
  const step = eggTrail();
  if (!step) return null;
  const id = n.look.id;
  if (id === 'hermit') {
    setStoryFlag('hermitEgg');
    return HERMIT_EGG;
  }
  if (id === 'chief' && step === 'chief') {
    setStoryFlag('chiefEgg');
    return CHIEF_EGG;
  }
  if (!asked && (n.eggTold = (n.eggTold || 0) + 1) % 2 === 0) return null;
  return EGG_TRAIL[step][id] || EGG_TRAIL[step].default;
}

export function setStage(stage) {
  if (STAGES.indexOf(stage) <= STAGES.indexOf(state.eggStage)) return;
  state.eggStage = stage;
  const lines = STORY_LINES[stage];
  for (const n of npcs) if (lines[n.look.id]) n.line = lines[n.look.id];
}

export const grounded = () => !player.flying && !player.swimming;

export function nearEgg() {
  if (carrying() || !grounded()) return null;
  return (
    eggs.find((e) => (e.state === 'wild' || e.state === 'down') && !e.hidden && !e.storm && boxDist(e.col) < 14) || null
  );
}

// F with the egg in hand sets it on the ground just in front, clear of the player's own feet.
export function setDownEgg() {
  if (!state.carried || state.flight || state.sail || state.hop || state.fade || !grounded()) return;
  if (nearPool()) return throwEgg();
  const e = state.carried;
  const f = SPR[e.key].foot;
  const [vx, vy] = DIR_VEC[player.dir];
  const x = Math.round(player.x + vx * (5 + f.w / 2 + 2));
  const y = Math.round(player.y + (vy > 0 ? f.h + 3 : vy < 0 ? -6 : 0));
  if (blocked(x - f.w / 2, y - f.h, x + f.w / 2, y, player)) return muse('No room to set it down here.');
  state.carried = null;
  Object.assign(e, { x, y, hidden: false, state: 'down' });
  placeCollider(e);
  e.col.off = false;
  Sfx.drop();
}

export function pickUpEgg(e) {
  if (e === grottoEgg() && e.state === 'wild') wakeJet();
  if (torchLit()) toggleTorch();
  e.hidden = true;
  e.col.off = true;
  e.state = 'carried';
  state.carried = e;
  faceToward(player, e.x - player.x, e.y - player.y);
  burst(e.x, e.y - 10, ['#ffffff', '#fff27a', DRAGON_SPECIES[e.species].egg.shine], 14, 40);
  Sfx.pickup();
  setStage('carried');
  if (state.indoors === ROOMS.cave) returnToCaveMouth();
}

// With the egg in hand there's no walking the maze back: a fade, and the player stands just inside the mouth.
function returnToCaveMouth() {
  const r = state.indoors;
  fadeTo(() => {
    Object.assign(player, {
      x: (r.door + 0.5) * TILE,
      y: r.doorY * TILE - 2,
      dir: 'down',
      fishing: null,
      chop: null,
      nock: null,
      windup: null,
    });
    bringAlong();
    schedule(0.7, () => muse('Back at the mouth of the cave. Now to get this egg somewhere hot... the volcano!'));
  });
}

export function updateEggs(dt) {
  for (const e of eggs) {
    if (e.state !== 'warming') continue;
    e.hatchT += dt;
    const crack = Math.min(3, Math.floor((e.hatchT / HATCH_TIME) * 4));
    if (crack !== e.crack) {
      e.crack = crack;
      burst(e.x, e.y - 10, ['#ffe9a8', '#ffffff'], 6, 24);
      Sfx.crack(earshot(e.x, e.y));
    }
    if (e.hatchT >= HATCH_TIME) hatch(e);
  }
}

export function hatch(e) {
  const { x, y } = e;
  const ep = DRAGON_SPECIES[e.species].egg;
  e.hidden = true;
  e.col.off = true;
  e.state = 'hatched';
  particles.push({ type: 'flash', layer: 'sky', x, y: y - 10, vx: 0, vy: 0, c: ep.glow, life: 0, max: 0.5 });
  burst(x, y - 10, [ep.base, ep.speck, '#ffe9a8'], 18, 60);
  for (let i = 0; i < 12; i++) {
    particles.push({
      type: 'sparkle',
      layer: 'sky',
      x: x + (rand() - 0.5) * 30,
      y: y - 6 - rand() * 26,
      vx: 0,
      vy: -10,
      life: 0,
      max: 0.6 + rand() * 0.6,
    });
  }
  const d = {
    species: e.species,
    x,
    y,
    alt: 0,
    dir: 'down',
    anim: 0,
    frame: 0,
    flying: false,
    stuck: 0,
    jumpT: 0,
    jumpDelay: 0,
    emote: 'heart',
    emoteT: 1.8,
    chirpT: 4,
    stage: 0,
    swoop: null,
    catchT: 0,
    home: { x, y },
    wanderT: 3,
    name: DRAGON_SPECIES[e.species].defaultName,
  };
  if (e.pool) Object.assign(d, poolHatchSpot(d));
  if (e.crater) Object.assign(d, { flying: true, alt: 30 });
  e.pool = e.crater = false;
  dragons.push(d);
  setFollower(d);
  for (const n of npcs) {
    if (Math.hypot(n.x - x, n.y - y) > 90) continue;
    n.emote = rand() < 0.5 ? 'heart' : 'exclaim';
    n.emoteT = 1.8;
    faceToward(n, x - n.x, y - n.y);
  }
  Sfx.hatch();
  setStage('hatched');
  askName(d);
}
