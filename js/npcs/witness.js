// Moments: something worth noticing has happened in the world, where anyone about could see it. Whatever makes it
// happen says so with moment(kind, x, y), and the `moment` event carries it to whoever's watching.
//
// Villagers only know what they see: those near enough, in the same place, look round and show how they feel; the
// nearest says something (now and then: each at most every SAY_EVERY seconds). Anything near a villager's home or
// work is theirs, so mischief there gets a grumble from them. They remember what they saw for a few days, and bring
// it up when the player next talks to them. What they say is in js/npcs/witness-lines.js.

import {
  MAP_H,
  RECALLS,
  ROOMS,
  TILE,
  VILLAGER_LINES,
  WITNESS_LINES,
  defineFeature,
  emitEvent,
  faceToward,
  inRoom,
  npcSay,
  npcs,
  player,
  riding,
  sheep,
  started,
  state,
} from '../game.js';

// What each kind of moment is, to anyone who sees it: `tone` is how it strikes them (wonder, help, worry, kind,
// neutral), `owned` how it strikes the villager it happened to, if it's mischief or a kindness to them, and `emote`
// what shows over their heads. `discovery` names what the player finds out the first time it happens.
export const MOMENTS = {
  burn: { tone: 'wonder', owned: 'mischief', emote: 'exclaim' },
  grassBurnt: { tone: 'wonder', owned: 'mischief', emote: 'exclaim' },
  frozen: { tone: 'wonder', owned: 'mischief', emote: 'exclaim' },
  puddleFrozen: { tone: 'wonder', emote: 'exclaim', discovery: 'frostPuddle' },
  melt: { tone: 'neutral', emote: 'question', discovery: 'melt' },
  mud: { tone: 'neutral', owned: 'mischief', emote: 'question', discovery: 'mud' },
  crusted: { tone: 'wonder', emote: 'exclaim', discovery: 'crust' },
  puddle: { tone: 'neutral', emote: 'question' },
  putOut: { tone: 'help', emote: 'heart', discovery: 'putOut' },
  animalFrozen: { tone: 'wonder', owned: 'mischief', emote: 'exclaim', discovery: 'freezeAnimal' },
  zapped: { tone: 'wonder', owned: 'mischief', emote: 'exclaim' },
  playerZapped: { tone: 'worry', emote: 'exclaim', discovery: 'struck' },
  metalArc: { tone: 'wonder', emote: 'exclaim', discovery: 'metalArc' },
  rainbow: { tone: 'wonder', emote: 'heart', discovery: 'rainbow' },
  breath: { tone: 'wonder', emote: 'exclaim' },
  push: { tone: 'neutral', emote: 'question' },
  floatOff: { tone: 'wonder', owned: 'mischief', emote: 'exclaim', discovery: 'floats' },
  steppingStone: { tone: 'help', emote: 'exclaim', discovery: 'steppingStone' },
  sank: { tone: 'neutral', emote: 'question', discovery: 'sinks' },
  lured: { tone: 'wonder', emote: 'smile', discovery: 'lure' },
  ate: { tone: 'neutral', emote: 'smile' },
  pet: { tone: 'kind', owned: 'help', emote: 'smile' },
  hunted: { tone: 'neutral', emote: 'question' },
  watered: { tone: 'kind', owned: 'help', emote: 'smile' },
  mended: { tone: 'help', owned: 'help', emote: 'heart' },
  wetWontBurn: { tone: 'neutral', emote: 'question', discovery: 'wetWontBurn' },
};

// how far a villager can see something happen
const SIGHT = 170;
// a moment further than this from the player isn't their doing, and nobody holds it against them
const NEAR_PLAYER = 260;
// how near a villager's home or work something must be to be theirs
const OWN_REACH = 5 * TILE;
const SAY_EVERY = 30;
const REMEMBER_DAYS = 3;
const REMEMBER_MOST = 4;

// While above 0, moments go unsaid: the weather wetting the ground isn't anyone's doing.
let hushed = 0;
export function hushMoments(fn) {
  hushed++;
  try {
    fn();
  } finally {
    hushed--;
  }
}

// Something of `kind` happened at (x, y): `thing` is the thing in the world it happened to, `animal` the animal.
export function moment(kind, x, y, about = {}) {
  if (hushed || !started || state.level) return;
  emitEvent('moment', { kind, x, y, ...about });
}

// The room the point is in; null outdoors.
const roomAt = (x, y) => (y < MAP_H * TILE ? null : Object.values(ROOMS).find((r) => inRoom(r, { x, y })) || 'nowhere');
const inSpace = (e, room) => (room ? room !== 'nowhere' && inRoom(room, e) : e.y < MAP_H * TILE);
const near = (e, x, y, reach) => Math.hypot(e.x - x, e.y - y) < reach;

// The villager whose things these are: the shepherd's sheep, or whatever is by someone's home or work.
function ownerOf({ x, y, animal }) {
  if (animal && sheep.includes(animal)) return npcs.find((n) => n.look.id === 'villager');
  return npcs.find((n) => near(n.home, x, y, OWN_REACH) || (n.job && near(n.job.station, x, y, OWN_REACH)));
}

// Whether the player was about to see moment `m` happen, and so most likely did it.
export function playerSaw({ x, y }) {
  return inSpace(player, roomAt(x, y)) && near(player, x, y, NEAR_PLAYER);
}

function onMoment(m) {
  const row = MOMENTS[m.kind];
  if (!row) return;
  if (!playerSaw(m)) return;
  const room = roomAt(m.x, m.y);
  const seers = npcs.filter((n) => inSpace(n, room) && near(n, m.x, m.y, SIGHT) && !riding(n));
  if (!seers.length) return;
  const owner = row.owned && ownerOf(m);
  for (const n of seers) {
    const theirs = n === owner;
    const tone = theirs ? row.owned : row.tone;
    Object.assign(n, { emote: tone === 'mischief' ? 'angry' : row.emote, emoteT: 1.8 });
    if (!n.fixed && !n.craft) faceToward(n, m.x - n.x, m.y - n.y);
    remember(n, m.kind, tone);
    emitEvent('witnessed', { npc: n, kind: m.kind, tone, theirs });
  }
  const speaker = seers.includes(owner) ? owner : nearest(seers, m.x, m.y);
  remark(speaker, m.kind, speaker === owner);
}

function nearest(list, x, y) {
  let best = list[0];
  for (const n of list) if (Math.hypot(n.x - x, n.y - y) < Math.hypot(best.x - x, best.y - y)) best = n;
  return best;
}

// What `n` says on seeing a moment of `kind`, if they've not said something lately.
function remark(n, kind, theirs) {
  if (n.talkT > 0 || state.time - (n.remarkedAt ?? -SAY_EVERY) < SAY_EVERY) return;
  const said = WITNESS_LINES[kind];
  const lines = VILLAGER_LINES[n.look.id]?.[kind] || (theirs && said?.mine) || said?.seen;
  if (!lines) return;
  n.remarkedAt = state.time;
  n.witnessI = ((n.witnessI ?? -1) + 1) % lines.length;
  npcSay(n, lines[n.witnessI]);
}

// ---------- remembering ----------

/** @typedef {{ kind: string, day: number, tone: string, told?: boolean }} Sighting */

// What `n` still remembers seeing, latest last.
/** @returns {Sighting[]} */
function sightings(n) {
  n.saw = (n.saw || []).filter((s) => state.dayCount - s.day < REMEMBER_DAYS);
  return n.saw;
}

function remember(n, kind, tone) {
  const saw = sightings(n);
  const same = saw.find((s) => s.kind === kind && s.day === state.dayCount);
  if (same) {
    if (TONE_RANK[tone] > TONE_RANK[same.tone]) same.tone = tone;
    return;
  }
  saw.push({ kind, day: state.dayCount, tone });
  if (saw.length > REMEMBER_MOST) saw.splice(0, saw.length - REMEMBER_MOST);
}

// which sighting comes up first: what was done to them, then a kindness, then a fright, then a wonder
const TONE_RANK = { neutral: 0, kind: 1, wonder: 2, worry: 3, help: 4, mischief: 5 };

const whenSeen = (s) =>
  s.day === state.dayCount ? 'earlier' : state.dayCount - s.day === 1 ? 'yesterday' : 'the other day';

// The line `n` leads with when the player talks to them, about something they saw and haven't brought up; or null.
export function recallLine(n) {
  const untold = sightings(n).filter((s) => !s.told && s.tone !== 'neutral');
  if (!untold.length) return null;
  const s = untold.reduce((a, b) => (TONE_RANK[b.tone] >= TONE_RANK[a.tone] ? b : a));
  s.told = true;
  const what = `${RECALLS[s.kind]} ${whenSeen(s)}`;
  if (s.tone === 'mischief') return `Somebody was ${what}, right by my place. You wouldn't know anything about that?`;
  if (s.tone === 'help') return `I saw you ${what}. Good on you, {name}!`;
  if (s.tone === 'worry') return `I saw you ${what}! Are you all right now?`;
  return `Was that you ${what}? I saw it all!`;
}

// What `n` has seen the player do lately, put in a few words each: for Mom's replies (js/npcs/mom-dialogue.js).
export const seenLately = (n) =>
  sightings(n)
    .filter((s) => s.tone !== 'neutral')
    .map((s) => `${RECALLS[s.kind]} ${whenSeen(s)}`);

defineFeature({
  id: 'witness',
  on: {
    moment: onMoment,
    newGame: () => npcs.forEach((n) => (n.saw = [])),
  },
  // what each villager remembers seeing, by their place in `npcs`
  save: () => npcs.map((n) => sightings(n).map((s) => [s.kind, s.day, s.tone, s.told ? 1 : 0])),
  load(saved = []) {
    npcs.forEach((n, i) => {
      n.saw = (saved[i] || []).map(([kind, day, tone, told]) => ({ kind, day, tone, told: !!told }));
    });
  },
});
