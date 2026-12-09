// The prompt along the bottom: what the player can do here (hints on or off), worded for a touch screen when there's
// no keyboard ("SPACE" becomes a tap), with the pat hint added when a dragon or the dog is close.

import { WILD, cap, chatInput, nearCritter, nearPet, patDragon, petCritter, promptEl, viewer } from '../game.js';

// With no keyboard, a tap on the world does what SPACE does, a press on a tool's slot what F does, and the buttons
// stand in for their letter keys. Hints that name a key are reworded to match. Prompts for SHIFT, G, R and X go, as
// the action buttons at the bottom right come and go with them and say the same.
export const touchScreen = matchMedia('(hover: none) and (pointer: coarse)');
const KEY_BUTTONS = {
  B: 'backpack',
  C: 'craft',
  E: 'equipments',
  H: 'hints',
  J: 'journal',
  L: 'fish log',
  M: 'map',
  P: 'sound',
};
export const PROMPT_KEY = /^((?:SPACE|SHIFT|ENTER|[A-Z]|\d+)(?:\s*(?:\+|or)\s*(?:SPACE|SHIFT|ENTER|[A-Z]))*) {2,}(.+)$/;
const NO_TOUCH_KEY = /SHIFT|^[GRX]$/;
// `word` capitalised if the `p` of the "Press" it replaces was.
const likeCase = (p, word) => (p === p.toUpperCase() ? cap(word) : word);
const TOUCH_WORDS = [
  [/\b([Hh])old Shift for full sail\b/g, '$1old FULL SAIL'],
  [/\b([Ll])et go of F\b/g, '$1et go'],
  [/\b([Hh]old|[Tt]ap) F\b/g, '$1 the tool'],
  [/\b([Pp])ress F\b/g, (m, p) => likeCase(p, 'tap the tool')],
  [/\bthen F to\b/g, 'then tap it to'],
  [/,? and F again\b/g, ' and again'],
  [/\b([Pp])ress SPACE\b/g, (m, p) => likeCase(p, 'tap')],
  [/\bwith SPACE\b/g, 'with a tap'],
  [/\b([Pp])ress ENTER\b/g, (m, p) => likeCase(p, 'use the chat')],
  [/\b([Pp])ress ([A-Z])\b/g, (m, p, k) => (KEY_BUTTONS[k] ? likeCase(p, `tap the ${KEY_BUTTONS[k]} button`) : m)],
  [/(^|[.!?] )([A-Z]) opens\b/g, (m, s, k) => (KEY_BUTTONS[k] ? `${s}The ${KEY_BUTTONS[k]} button opens` : m)],
  [/ \([A-Z/]\)/g, ''],
];

// Text for the player to read, as it should read on a touch screen.
export function touchWords(text) {
  if (!touchScreen.matches) return text;
  const worded = TOUCH_WORDS.reduce((t, [re, to]) => t.replace(re, to), text);
  return worded
    .split(/(?<=[.!?])\s+/)
    .filter((s) => !/\bshift\b/i.test(s))
    .join(' ');
}

// A prompt is `KEY  action` parts strung together with dots; each loses its key, or goes if it has no stand-in.
export function touchPrompt(text) {
  if (!touchScreen.matches) return text;
  return text
    .split(/\s+·\s+/)
    .flatMap((part) => {
      const m = part.match(PROMPT_KEY);
      if (m && m[1] === 'SHIFT + SPACE') return [`Hold RUN, then tap, to ${m[2][0].toLowerCase()}${m[2].slice(1)}`];
      if (m && NO_TOUCH_KEY.test(m[1])) return [];
      const words = touchWords(m ? m[2] : part);
      return words ? [words] : [];
    })
    .join('   ·   ');
}

if (touchScreen.matches) chatInput.placeholder = 'Tap here to chat';

export let promptText = null;
// On by default, but not on a touch screen, where the action buttons already show what can be done.
viewer.hintsOn = !touchScreen.matches;

// `text`, and T to pat the dragon beside the player, or else pet a small critter, if there is one.
export function withPat(text) {
  const d = nearPet();
  const c = !d && nearCritter();
  return [text, d ? `T  Pat ${d.name}` : c && `T  Pet the ${WILD[c.kind].name}`].filter(Boolean).join('   ·   ');
}

export function patNear() {
  const d = nearPet();
  if (d) return patDragon(d);
  const c = nearCritter();
  if (c) petCritter(c);
}

// A new hint swaps straight in; a hint going away keeps its words while it fades out, rather than emptying first.
export function setPrompt(text) {
  if (text === promptText) return;
  promptText = text;
  const words = touchPrompt(text);
  if (words) promptEl.textContent = words;
  promptEl.classList.toggle('show', !!words && viewer.hintsOn);
}
