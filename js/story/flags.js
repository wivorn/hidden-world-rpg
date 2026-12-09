// How far the story has got: one-time flags, each set once by something the player sees or hears, and read by the
// quests and whatever opens up. Kept apart from `stats`, which counts things (fish caught, ore mined). Every flag is
// listed here with what sets it and what it opens up; set one with setStoryFlag, which also tells the journal.
//
// A scripted line can set a flag when the player hears it: end it with {set:flagName}, and npcSay takes the tag out
// and sets the flag (so rewording the line can't break the quest). Mom's live replies, written by the model, can't
// carry tags, so for those storyHeard matches the topic instead.

import { defineFeature, emitEvent, mom, player, sameSpace, withinMomEarshot } from '../game.js';

export const STORY_FLAGS = {
  momBag: 'Mom told them to take their backpack. Starts "Off You Go" (journal.js)',
  momAxe: 'Mom sent them to the smith for an axe. Starts "Every Viking Needs an Axe" (journal.js)',
  craftTold: 'The smith told them they can craft things themselves. Opens the craft menu (tinker.js)',
  ottarSeen: 'They saw Ottar or his ship in the bay. Starts "The Merchant in the Bay" (journal.js, trade.js)',
  jacketAsked: 'The seamstress said a fireproof jacket needs eels. Eels are wanted (wear.js)',
  chiefEgg: 'The chief sent them to the hermit with the egg (main.js eggLine, journal.js)',
  hermitEgg: 'The hermit told them to throw the egg into the lava (main.js eggLine, journal.js, wear.js)',
  torLanded: 'They set foot on Stormcrown Tor (tor.js, journal.js)',
  torSeen: 'They saw the egg on the Tor barrow in the storm (tor.js, journal.js, dragonlog.js)',
  crocSeen: 'They saw their first crocodile, and said so (wildlife.js)',
  gharialSeen: 'They saw their first gharial, and said so (wildlife.js)',
};

/** @type {Record<string, number>} */
export const story = Object.fromEntries(Object.keys(STORY_FLAGS).map((f) => [f, 0]));

export function setStoryFlag(name) {
  if (!(name in STORY_FLAGS)) throw new Error(`No story flag "${name}". Add it to STORY_FLAGS in js/story/flags.js`);
  if (story[name]) return;
  story[name] = 1;
  emitEvent('storyFlag', name);
}

// Mom's live replies can't carry tags: a reply mentioning the backpack or the axe, said where the player hears it,
// starts that quest just as the scripted lines do.
export function storyHeard(n, text, generated) {
  if (!generated || n !== mom || !withinMomEarshot()) return;
  if (/\bback ?pack\b/i.test(text)) setStoryFlag('momBag');
  if (/\baxe\b/i.test(text)) setStoryFlag('momAxe');
}

// Whether the player hears what an NPC says: Mom from anywhere in the house, anyone else close by.
export const hearsNpc = (n) =>
  n === mom ? withinMomEarshot() : sameSpace(n) && Math.hypot(player.x - n.x, player.y - n.y) < 80;

defineFeature({
  id: 'story',
  save: () => ({ ...story }),
  load(saved) {
    for (const f of Object.keys(STORY_FLAGS)) story[f] = saved?.[f] ? 1 : 0;
  },
});
