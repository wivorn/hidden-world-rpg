// String colours: the weaver dyes the string she spins whichever colour the player picks. Any colour does wherever a
// recipe wants string, but each takes its own backpack slot. Clothes sewn with dyed string are stitched in its colour:
// the collar, toggles and hem take it on.

import {
  COATS,
  ITEMS,
  SPR,
  Sfx,
  bag,
  buildCoatIcon,
  dress,
  faceToward,
  give,
  has,
  iconImg,
  iconUrls,
  inNightHome,
  keys,
  npcSay,
  player,
  popIcon,
  state,
} from '../game.js';

// Plain string is the undyed `string` every recipe asks for; the rest are dyed. `words` are what the player can say to
// ask for it, as in "a red fox cloak with blue string".
export const DYES = {
  string: { name: 'Plain', words: 'plain|natural|undyed|white', yarn: '#e8dcc0' },
  redString: { name: 'Red', words: 'red', yarn: '#d0402e' },
  orangeString: { name: 'Orange', words: 'orange', yarn: '#e8802a' },
  yellowString: { name: 'Yellow', words: 'yellow|gold(en)?', yarn: '#ecc634' },
  greenString: { name: 'Green', words: 'green', yarn: '#46a04a' },
  blueString: { name: 'Blue', words: 'blue', yarn: '#3a6ad0' },
  purpleString: { name: 'Purple', words: 'purple|violet', yarn: '#8a4ab8' },
  pinkString: { name: 'Pink', words: 'pink', yarn: '#ec82b0' },
  blackString: { name: 'Black', words: 'black', yarn: '#2e2a2a' },
};
export const STRINGS = Object.keys(DYES);
for (const id of STRINGS.slice(1)) {
  const name = DYES[id].name.toLowerCase();
  ITEMS[id] = { name: `${DYES[id].name} string`, stack: true, plural: `lengths of ${name} string` };
}

// ---------- counting string of every colour as string ----------

export const isString = (id) => id in DYES;
// How many of `id` the bag holds towards a recipe.
export const haveOf = (id) => (id === 'string' ? STRINGS.reduce((n, s) => n + (bag[s] || 0), 0) : bag[id] || 0);

// The last colour picked at the dye pots, which they open on next time and recipes reach for first.
export const dyes = { last: 'string' };

// What handing over `needs` takes out of the bag, { bag id: how many }: string of colour `dye` first if there's any
// (or else of the last colour picked), then plain, then the other colours in turn.
function takings(needs, dye) {
  const first = dye || dyes.last;
  const out = {};
  for (const [id, k] of Object.entries(needs || {})) {
    if (id !== 'string') {
      out[id] = k;
      continue;
    }
    let left = k;
    for (const s of [first, ...STRINGS.filter((x) => x !== first)]) {
      const t = Math.min(bag[s] || 0, left);
      if (t) out[s] = t;
      left -= t;
    }
  }
  return out;
}

// How many backpack slots handing over `needs` would empty.
export const freedBy = (needs, dye) => Object.entries(takings(needs, dye)).filter(([id, k]) => bag[id] === k).length;

// Hands `needs` over; returns the colour of the first string spent, if any was.
export function spend(needs, dye) {
  const t = takings(needs, dye);
  for (const [id, k] of Object.entries(t)) bag[id] -= k;
  return STRINGS.find((s) => t[s]);
}

// The string colour named in what the player said, as in "with blue string" or "stitched in red".
export function dyeIn(text) {
  const words = text.toLowerCase();
  const near =
    /\b(\w+) (?:string|thread|twine|stitch\w*)\b|\b(?:string|thread|twine|stitch\w*|sewn) (?:in |with |of )?(\w+)/g;
  for (const m of words.matchAll(near)) {
    const said = m[1] || m[2];
    const id = STRINGS.find((s) => new RegExp(`^(${DYES[s].words})$`).test(said));
    if (id) return id;
  }
  return null;
}

// ---------- stitching ----------

// The colour each outfit was stitched in, by its id; outfits not in here keep their own trim.
export const stitches = {};

// The coat as it's drawn: in its stitching colour, if it was sewn with dyed string.
export function coatOf(id) {
  const c = COATS[id];
  const yarn = stitches[id];
  return yarn ? { ...c, id: `${c.id}-${yarn}`, trim: yarn } : c;
}

// Sewn with string of colour `dye`; plain string leaves the outfit its own trim. Its bag icon follows suit.
export function stitch(id, dye) {
  if (!ITEMS[id]?.outfit || !COATS[id]) return;
  if (dye && dye !== 'string') stitches[id] = DYES[dye].yarn;
  else delete stitches[id];
  restitch(id);
}

export function restitch(id) {
  SPR.icon[id] = buildCoatIcon(coatOf(id));
  delete iconUrls[id];
  if (id === state.outfit) dress();
}

// ---------- the weaver's dye pots ----------

// Brought wool, the weaver asks which colour to dye it before she spins.
const dyePickEl = document.getElementById('dyepick');
const dyePickList = document.getElementById('dyepick-list');
export let dyePickOpen = false;
state.dyeFor = null;

export function askDye(n) {
  state.dyeFor = n;
  dyePickOpen = true;
  keys.clear();
  dyePickList.replaceChildren(
    ...STRINGS.map((id, i) => {
      const li = document.createElement('li');
      const b = Object.assign(document.createElement('button'), { type: 'button' });
      b.dataset.dye = id;
      const key = Object.assign(document.createElement('b'), { textContent: i + 1 });
      key.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span');
      text.append(Object.assign(document.createElement('strong'), { textContent: DYES[id].name }));
      if (bag[id]) text.append(Object.assign(document.createElement('small'), { textContent: `You have ${bag[id]}` }));
      b.append(key, iconImg(id, 2), text);
      b.setAttribute('aria-label', `${DYES[id].name} string`);
      li.append(b);
      return li;
    }),
  );
  dyePickEl.hidden = false;
  Sfx.drop();
  (dyePickList.querySelector(`[data-dye="${dyes.last}"]`) || dyePickList.querySelector('button')).focus();
}

export function closeDyePick() {
  dyePickOpen = false;
  dyePickEl.hidden = true;
  state.dyeFor = null;
  keys.clear();
}

export function spinIn(id) {
  const n = state.dyeFor;
  closeDyePick();
  if (!n || !has('wool') || inNightHome(n)) return;
  const k = bag.wool;
  bag.wool = 0;
  dyes.last = id;
  give(id, k);
  const colour = id === 'string' ? '' : `${DYES[id].name.toLowerCase()} `;
  const lengths = k === 1 ? `One length of ${colour}string` : `${k} lengths of ${colour}string`;
  npcSay(
    n,
    id === 'string'
      ? `Ooh, lovely wool! A twist here, a twist there... ${lengths} for you. Just right for ${k === 1 ? 'a bowstring' : 'bowstrings'}!`
      : `Into the ${DYES[id].name.toLowerCase()} pot it goes! A dip, a dry, a twist... ${lengths} for you. Sew with it and the stitches come out ${DYES[id].name.toLowerCase()}!`,
  );
  faceToward(n, player.x - n.x, player.y - n.y);
  popIcon(id, player.x, player.y - 30);
  Sfx.reward();
}

dyePickList.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) spinIn(b.dataset.dye);
});
dyePickEl.addEventListener('pointerdown', (e) => {
  if (e.target === dyePickEl) closeDyePick();
});
// Registered before the game's own keys, so while the pots are open they never reach it.
window.addEventListener('keydown', (e) => {
  if (!dyePickOpen) return;
  e.stopImmediatePropagation();
  const btns = [...dyePickList.querySelectorAll('button')];
  if (e.code === 'Escape') {
    e.preventDefault();
    closeDyePick();
  } else if (/^Digit[1-9]$/.test(e.code) && btns[+e.code[5] - 1]) {
    e.preventDefault();
    btns[+e.code[5] - 1].click();
  } else if (/^(ArrowUp|ArrowDown|KeyW|KeyS)$/.test(e.code)) {
    e.preventDefault();
    const i = btns.indexOf(document.activeElement);
    const step = /Up|W/.test(e.code) ? -1 : 1;
    btns[(i + step + btns.length) % btns.length].focus();
  } else if (e.code === 'KeyF' && !e.repeat) {
    e.preventDefault();
    document.activeElement?.closest('#dyepick-list button')?.click();
  }
});
