// Characters: the player and every villager, in every direction and pose. The player's look is made in js/art/hero.js.

import { PAL, hexToRgb, mirror, px, rect, shade, sprite } from '../game.js';

export const LOOKS = {
  chief: { id: 'chief', hair: '#e9e5dc', hairStyle: 'short', beard: '#e9e5dc', tunic: '#7a4f2e', collar: '#d0b48a' },
  smith: { id: 'smith', hair: '#d8a13c', hairStyle: 'bald', beard: '#d8a13c', tunic: '#5c4636', pants: '#3a2c22' },
  baker: { id: 'baker', hair: '#b8452a', hairStyle: 'long', tunic: '#3f7a4a', apron: '#f4efe4', kerchief: '#f4efe4' },
  weaver: { id: 'weaver', hair: '#a59c92', hairStyle: 'braids', tunic: '#3d7d78', kerchief: '#d8a83a' },
  seamstress: { id: 'seamstress', hair: '#2b1a12', hairStyle: 'long', tunic: '#b04a6e', collar: '#f0d6a0' },
  tanner: {
    id: 'tanner',
    hair: '#4a2c18',
    hairStyle: 'short',
    beard: '#4a2c18',
    tunic: '#6e6a3a',
    pants: '#3a2c22',
    apron: '#8a5530',
  },
  carpenter: {
    id: 'carpenter',
    hair: '#c46a2a',
    hairStyle: 'short',
    beard: '#c46a2a',
    tunic: '#4f6a8a',
    pants: '#3a2c22',
    apron: '#c49a62',
  },
  gardener: {
    id: 'gardener',
    hair: '#d8b070',
    hairStyle: 'braids',
    tunic: '#5a8a32',
    apron: '#c8a878',
    kerchief: '#e8c860',
  },
  kid: { id: 'kid', hair: '#5a3418', hairStyle: 'short', tunic: '#8a7550' },
  girl: { id: 'girl', hair: '#f2d064', hairStyle: 'long', tunic: '#3c6ca3', pants: '#3d4f6e' },
  archer: { id: 'archer', hair: '#3d2414', hairStyle: 'short', tunic: '#55703c' },
  guard: { id: 'guard', hair: '#8a5a2e', hairStyle: 'helmet', beard: '#8a5a2e', tunic: '#6b4a2e', collar: '#c9ae84' },
  villager: { id: 'villager', hair: '#2e1e12', hairStyle: 'short', tunic: '#8f3b2e' },
  fisher: { id: 'fisher', hair: '#8a7b6a', hairStyle: 'short', beard: '#8a7b6a', tunic: '#3b5c6c' },
  hermit: { id: 'hermit', hair: '#b9b4ab', hairStyle: 'long', beard: '#b9b4ab', tunic: '#5b5a3a', collar: '#8a7a5a' },
  mom: { id: 'mom', hair: '#7a4320', hairStyle: 'long', tunic: '#7b5a8f', apron: '#e9dcc0', collar: '#c9ae84' },
  merchant: {
    id: 'merchant',
    hair: '#1e1410',
    hairStyle: 'short',
    beard: '#1e1410',
    tunic: '#2f7d5a',
    pants: '#3a2c22',
    collar: '#e8c860',
  },
};

export const EYE = '#2a1a10';
const METAL = '#8f9098';
export const METAL_D = '#66676e';
export const BONE = '#efe3c4';
export const PACK = '#8a5530';
export const PACK_D = '#5a3418';
const PACK_ROLL = '#c9ae84';

function drawBraid(g, x, y, len, hair, w = 1) {
  rect(g, x, y, w, len, hair);
  for (let i = 1; i < len; i += 2) px(g, x, y + i, shade(hair, -0.3));
  rect(g, x, y + len, w, 1, PAL.gold);
}

// ---------- the player's own parts (js/art/hero.js): villagers' looks have none of these ----------

const TIE = '#c94f3f';
const blend = (a, b, t) => {
  const [x, y] = [hexToRgb(a), hexToRgb(b)];
  return `#${x
    .map((v, i) =>
      Math.round(v + (y[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};
// shaved hair: skin with the hair showing through
const stubbleOf = (sk, hair) => blend(sk, hair, 0.55);

// Eyes at each x on row y. From the front the first is the left eye and looks outward to the left; from the side the
// one eye looks forward, to the right.
function drawEyes(g, look, xs, y, side = false) {
  const c = look.eyeColour || EYE;
  xs.forEach((x, i) => {
    const out = side || i ? 1 : -1;
    if (look.eyes === 'wide') rect(g, x, y - 1, 1, 2, c);
    else if (look.eyes === 'narrow') rect(g, out < 0 ? x - 1 : x, y, 2, 1, c);
    else px(g, x, y, c);
    if (look.eyes === 'lashes') px(g, x + out, y - 1, EYE);
  });
}

// The plain crop most styles start from, from the front, behind and the side.
function capFront(g, hair, b) {
  rect(g, 5, 2 + b, 6, 1, hair);
  rect(g, 4, 3 + b, 8, 2, hair);
  rect(g, 4, 5 + b, 1, 2, hair);
  rect(g, 11, 5 + b, 1, 2, hair);
  px(g, 5, 5 + b, hair);
  px(g, 9, 5 + b, hair);
}
function capBack(g, hair, b) {
  rect(g, 5, 2 + b, 6, 1, hair);
  rect(g, 4, 3 + b, 8, 6, hair);
}
function capSide(g, hair, b, lx) {
  rect(g, 5 + lx, 2 + b, 6, 1, hair);
  rect(g, 4 + lx, 3 + b, 8, 2, hair);
  rect(g, 4 + lx, 5 + b, 3, 3, hair);
}
// Long hair, as drawCharacter draws it for villagers: down past the shoulders.
function longFront(g, hair, b) {
  capFront(g, hair, b);
  rect(g, 3, 4 + b, 1, 8, hair);
  rect(g, 12, 4 + b, 1, 8, hair);
  rect(g, 4, 5 + b, 1, 6, hair);
  rect(g, 11, 5 + b, 1, 6, hair);
}
function longBack(g, hair, b) {
  capBack(g, hair, b);
  rect(g, 4, 9 + b, 8, 3, hair);
}
function longSide(g, hair, b, lx) {
  capSide(g, hair, b, lx);
  rect(g, 3 + lx, 4 + b, 3, 8, hair);
}
// close-cropped: the hair as a shadow on the scalp
const cropOf = (sk, hair) => blend(sk, hair, 0.7);
// a braid wound round the head, its strands crossing
function crownBand(g, hair, b, lx = 0) {
  rect(g, 4 + lx, 2 + b, 8, 2, hair);
  for (let x = 4; x < 12; x += 2) {
    px(g, x + lx, 2 + b, shade(hair, -0.3));
    px(g, x + 1 + lx, 3 + b, shade(hair, -0.3));
  }
}

const dots = (g, list, c, b, lx = 0) => {
  for (const [x, y] of list) px(g, x + lx, y + b, c);
};

// The styles beyond short, long, braids and bald, which drawCharacter draws itself as it always has.
const HAIR_FRONT = {
  ponytail(g, hair, sk, b) {
    capFront(g, hair, b);
    rect(g, 12, 6 + b, 1, 4, hair);
    px(g, 12, 5 + b, TIE);
  },
  bun(g, hair, sk, b) {
    capFront(g, hair, b);
    rect(g, 6, b, 4, 2, hair);
    rect(g, 6, 1 + b, 4, 1, shade(hair, -0.25));
  },
  pigtails(g, hair, sk, b) {
    capFront(g, hair, b);
    for (const x of [2, 12]) rect(g, x, 6 + b, 2, 3, hair);
    dots(
      g,
      [
        [3, 5],
        [12, 5],
      ],
      TIE,
      b,
    );
  },
  curly(g, hair, sk, b) {
    rect(g, 4, 2 + b, 8, 3, hair);
    dots(
      g,
      [
        [5, 1],
        [7, 1],
        [9, 1],
        [5, 5],
        [10, 5],
      ],
      hair,
      b,
    );
    for (const x of [3, 12]) rect(g, x, 4 + b, 1, 4, hair);
    for (const x of [4, 11]) rect(g, x, 5 + b, 1, 2, hair);
    dots(
      g,
      [
        [5, 3],
        [8, 2],
        [10, 4],
        [3, 6],
        [12, 5],
      ],
      shade(hair, -0.3),
      b,
    );
  },
  afro(g, hair, sk, b) {
    rect(g, 4, b, 8, 1, hair);
    rect(g, 3, 1 + b, 10, 4, hair);
    rect(g, 2, 2 + b, 12, 3, hair);
    for (const x of [2, 3, 12, 13]) rect(g, x, 5 + b, 1, x === 2 || x === 13 ? 2 : 3, hair);
    dots(
      g,
      [
        [4, 1],
        [7, 2],
        [10, 1],
        [12, 3],
        [3, 4],
        [6, 4],
        [9, 3],
      ],
      shade(hair, -0.3),
      b,
    );
  },
  spiky(g, hair, sk, b) {
    capFront(g, hair, b);
    dots(
      g,
      [
        [4, 2],
        [5, 1],
        [7, 0],
        [7, 1],
        [9, 1],
        [10, 0],
        [11, 2],
        [7, 5],
      ],
      hair,
      b,
    );
  },
  shaggy(g, hair, sk, b) {
    capFront(g, hair, b);
    dots(
      g,
      [
        [6, 5],
        [10, 5],
        [4, 7],
        [11, 7],
        [3, 6],
        [12, 6],
      ],
      hair,
      b,
    );
  },
  sweep(g, hair, sk, b) {
    capFront(g, hair, b);
    rect(g, 5, 5 + b, 3, 1, hair);
    px(g, 4, 7 + b, hair);
  },
  sidecut(g, hair, sk, b) {
    rect(g, 5, 2 + b, 4, 1, hair);
    rect(g, 4, 3 + b, 5, 2, hair);
    rect(g, 4, 5 + b, 1, 3, hair);
    dots(
      g,
      [
        [5, 5],
        [6, 5],
      ],
      hair,
      b,
    );
    rect(g, 9, 2 + b, 2, 1, stubbleOf(sk, hair));
    rect(g, 9, 3 + b, 3, 2, stubbleOf(sk, hair));
  },
  mohawk(g, hair, sk, b) {
    for (const x of [5, 9]) rect(g, x, 3 + b, 2, 2, stubbleOf(sk, hair));
    rect(g, 7, b, 2, 5, hair);
    rect(g, 8, b, 1, 5, shade(hair, -0.2));
  },
  buzz(g, hair, sk, b) {
    const c = cropOf(sk, hair);
    rect(g, 5, 2 + b, 6, 1, c);
    rect(g, 4, 3 + b, 8, 2, c);
    for (const x of [4, 11]) px(g, x, 5 + b, c);
  },
  quiff(g, hair, sk, b) {
    capFront(g, hair, b);
    rect(g, 5, 1 + b, 6, 1, hair);
    rect(g, 6, b, 4, 1, hair);
    dots(
      g,
      [
        [7, 1],
        [8, 0],
      ],
      shade(hair, 0.25),
      b,
    );
  },
  slick(g, hair, sk, b) {
    // combed straight back, with a shine along it
    rect(g, 5, 2 + b, 6, 1, hair);
    rect(g, 4, 3 + b, 8, 2, hair);
    for (const x of [4, 11]) px(g, x, 5 + b, hair);
    rect(g, 6, 3 + b, 4, 1, shade(hair, 0.3));
  },

  topknot(g, hair, sk, b) {
    capFront(g, hair, b);
    rect(g, 6, b, 4, 1, hair);
    rect(g, 7, 1 + b, 2, 1, TIE);
  },
  warrior(g, hair, sk, b) {
    const st = stubbleOf(sk, hair);
    for (const x of [4, 10]) rect(g, x, 3 + b, 2, 2, st);
    dots(
      g,
      [
        [5, 2],
        [10, 2],
      ],
      st,
      b,
    );
    rect(g, 6, 1 + b, 4, 4, hair);
    rect(g, 9, 1 + b, 1, 4, shade(hair, -0.2));
  },
  bob(g, hair, sk, b) {
    capFront(g, hair, b);
    for (const x of [3, 12]) rect(g, x, 4 + b, 1, 6, hair);
    for (const x of [4, 11]) rect(g, x, 5 + b, 1, 4, hair);
  },
  sidebraid(g, hair, sk, b) {
    capFront(g, hair, b);
    rect(g, 3, 4 + b, 1, 4, hair);
    drawBraid(g, 11, 7 + b, 7, hair, 2);
  },
  crown(g, hair, sk, b) {
    capFront(g, hair, b);
    crownBand(g, hair, b);
  },
  wavy(g, hair, sk, b) {
    longFront(g, hair, b);
    dots(
      g,
      [
        [2, 6],
        [2, 9],
        [13, 7],
        [13, 10],
      ],
      hair,
      b,
    );
    dots(
      g,
      [
        [3, 5],
        [3, 8],
        [12, 6],
        [12, 9],
      ],
      shade(hair, -0.3),
      b,
    );
  },
  bangs(g, hair, sk, b) {
    longFront(g, hair, b);
    rect(g, 4, 5 + b, 8, 1, hair);
  },
  spacebuns(g, hair, sk, b) {
    capFront(g, hair, b);
    for (const x of [3, 10]) {
      rect(g, x, b, 3, 3, hair);
      px(g, x + 1, 2 + b, shade(hair, -0.3));
    }
  },
  shieldmaiden(g, hair, sk, b) {
    longFront(g, hair, b);
    for (const x of [3, 12]) drawBraid(g, x, 4 + b, 7, hair);
  },
};
function drawHairFront(g, style, hair, sk, b) {
  HAIR_FRONT[style]?.(g, hair, sk, b);
}

const HAIR_BACK = {
  ponytail(g, hair, sk, b) {
    capBack(g, hair, b);
    rect(g, 7, 9 + b, 2, 4, hair);
    rect(g, 7, 8 + b, 2, 1, TIE);
  },
  bun(g, hair, sk, b) {
    capBack(g, hair, b);
    rect(g, 6, 1 + b, 4, 3, hair);
    rect(g, 7, b, 2, 1, hair);
    dots(
      g,
      [
        [6, 3],
        [9, 3],
      ],
      shade(hair, -0.25),
      b,
    );
  },
  pigtails(g, hair, sk, b) {
    capBack(g, hair, b);
    for (const x of [2, 12]) rect(g, x, 6 + b, 2, 3, hair);
    dots(
      g,
      [
        [3, 5],
        [12, 5],
      ],
      TIE,
      b,
    );
  },
  curly(g, hair, sk, b) {
    capBack(g, hair, b);
    dots(
      g,
      [
        [5, 1],
        [7, 1],
        [9, 1],
        [4, 9],
        [7, 9],
        [10, 9],
      ],
      hair,
      b,
    );
    for (const x of [3, 12]) rect(g, x, 4 + b, 1, 5, hair);
    dots(
      g,
      [
        [5, 3],
        [8, 4],
        [10, 6],
        [6, 7],
        [9, 2],
      ],
      shade(hair, -0.3),
      b,
    );
  },
  afro(g, hair, sk, b) {
    rect(g, 4, b, 8, 1, hair);
    rect(g, 3, 1 + b, 10, 9, hair);
    rect(g, 2, 2 + b, 12, 6, hair);
    dots(
      g,
      [
        [4, 2],
        [7, 1],
        [10, 3],
        [5, 5],
        [9, 6],
        [12, 4],
        [3, 7],
        [7, 8],
      ],
      shade(hair, -0.3),
      b,
    );
  },
  spiky(g, hair, sk, b) {
    capBack(g, hair, b);
    dots(
      g,
      [
        [4, 2],
        [5, 1],
        [7, 0],
        [7, 1],
        [9, 1],
        [10, 0],
        [11, 2],
      ],
      hair,
      b,
    );
  },
  shaggy(g, hair, sk, b) {
    capBack(g, hair, b);
    dots(
      g,
      [
        [4, 9],
        [6, 9],
        [9, 9],
        [11, 9],
        [3, 6],
        [12, 6],
      ],
      hair,
      b,
    );
  },
  sweep(g, hair, sk, b) {
    capBack(g, hair, b);
  },
  sidecut(g, hair, sk, b) {
    // from behind, the long side is on the right
    rect(g, 7, 2 + b, 4, 1, hair);
    rect(g, 7, 3 + b, 5, 6, hair);
    rect(g, 4, 3 + b, 3, 5, stubbleOf(sk, hair));
  },
  mohawk(g, hair, sk, b) {
    rect(g, 4, 3 + b, 8, 5, stubbleOf(sk, hair));
    rect(g, 7, b, 2, 10, hair);
    rect(g, 8, b, 1, 10, shade(hair, -0.2));
  },
  buzz(g, hair, sk, b) {
    const c = cropOf(sk, hair);
    rect(g, 5, 2 + b, 6, 1, c);
    rect(g, 4, 3 + b, 8, 5, c);
  },
  quiff(g, hair, sk, b) {
    capBack(g, hair, b);
    rect(g, 6, 1 + b, 4, 1, hair);
  },
  slick(g, hair, sk, b) {
    capBack(g, hair, b);
    rect(g, 6, 3 + b, 4, 1, shade(hair, 0.3));
  },

  topknot(g, hair, sk, b) {
    capBack(g, hair, b);
    rect(g, 6, b, 4, 1, hair);
    rect(g, 7, 1 + b, 2, 1, TIE);
  },
  warrior(g, hair, sk, b) {
    rect(g, 4, 3 + b, 8, 5, stubbleOf(sk, hair));
    rect(g, 6, 1 + b, 4, 7, hair);
    drawBraid(g, 7, 8 + b, 6, hair, 2);
  },
  bob(g, hair, sk, b) {
    capBack(g, hair, b);
    rect(g, 4, 9 + b, 8, 1, hair);
    for (const x of [3, 12]) rect(g, x, 4 + b, 1, 6, hair);
  },
  sidebraid(g, hair, sk, b) {
    capBack(g, hair, b);
    drawBraid(g, 10, 9 + b, 4, hair, 2);
  },
  crown(g, hair, sk, b) {
    capBack(g, hair, b);
    crownBand(g, hair, b);
  },
  wavy(g, hair, sk, b) {
    longBack(g, hair, b);
    dots(
      g,
      [
        [4, 12],
        [7, 12],
        [10, 12],
      ],
      hair,
      b,
    );
    dots(
      g,
      [
        [5, 10],
        [8, 11],
        [10, 10],
      ],
      shade(hair, -0.3),
      b,
    );
  },
  bangs(g, hair, sk, b) {
    longBack(g, hair, b);
  },
  spacebuns(g, hair, sk, b) {
    capBack(g, hair, b);
    for (const x of [3, 10]) {
      rect(g, x, b, 3, 3, hair);
      px(g, x + 1, 2 + b, shade(hair, -0.3));
    }
  },
  shieldmaiden(g, hair, sk, b) {
    longBack(g, hair, b);
    for (const x of [4, 11]) drawBraid(g, x, 9 + b, 3, hair);
  },
};

// Facing right (left is mirrored).
const HAIR_SIDE = {
  ponytail(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    px(g, 3 + lx, 4 + b, TIE);
    rect(g, 2 + lx, 5 + b, 2, 4, hair);
  },
  bun(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    rect(g, 3 + lx, 1 + b, 3, 3, hair);
    px(g, 3 + lx, 3 + b, shade(hair, -0.25));
  },
  pigtails(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    rect(g, 3 + lx, 6 + b, 2, 4, hair);
    rect(g, 3 + lx, 5 + b, 2, 1, TIE);
  },
  curly(g, hair, sk, b, lx) {
    rect(g, 4 + lx, 2 + b, 8, 3, hair);
    rect(g, 3 + lx, 4 + b, 4, 4, hair);
    dots(
      g,
      [
        [5, 1],
        [7, 1],
        [9, 1],
        [11, 5],
        [3, 8],
        [5, 8],
      ],
      hair,
      b,
      lx,
    );
    dots(
      g,
      [
        [5, 3],
        [8, 2],
        [4, 5],
        [6, 6],
        [10, 3],
      ],
      shade(hair, -0.3),
      b,
      lx,
    );
  },
  afro(g, hair, sk, b, lx) {
    rect(g, 4 + lx, b, 7, 1, hair);
    rect(g, 3 + lx, 1 + b, 9, 4, hair);
    rect(g, 2 + lx, 3 + b, 6, 5, hair);
    dots(
      g,
      [
        [4, 1],
        [7, 2],
        [10, 1],
        [3, 5],
        [6, 4],
        [5, 7],
      ],
      shade(hair, -0.3),
      b,
      lx,
    );
  },
  spiky(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    dots(
      g,
      [
        [3, 3],
        [4, 2],
        [5, 1],
        [6, 0],
        [8, 1],
        [9, 0],
        [11, 2],
        [3, 5],
      ],
      hair,
      b,
      lx,
    );
  },
  shaggy(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    rect(g, 3 + lx, 5 + b, 1, 3, hair);
    dots(
      g,
      [
        [4, 8],
        [6, 8],
        [10, 5],
      ],
      hair,
      b,
      lx,
    );
  },
  sweep(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    rect(g, 10 + lx, 5 + b, 2, 1, hair);
  },
  sidecut(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    rect(g, 4 + lx, 5 + b, 3, 2, stubbleOf(sk, hair));
    px(g, 11 + lx, 5 + b, hair);
  },
  mohawk(g, hair, sk, b, lx) {
    rect(g, 4 + lx, 3 + b, 7, 3, stubbleOf(sk, hair));
    rect(g, 4 + lx, 1 + b, 7, 2, hair);
    dots(
      g,
      [
        [5, 0],
        [7, 0],
        [9, 0],
        [3, 2],
      ],
      hair,
      b,
      lx,
    );
  },
  buzz(g, hair, sk, b, lx) {
    const c = cropOf(sk, hair);
    rect(g, 5 + lx, 2 + b, 6, 1, c);
    rect(g, 4 + lx, 3 + b, 8, 2, c);
    rect(g, 4 + lx, 5 + b, 3, 2, c);
  },
  quiff(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    rect(g, 8 + lx, 1 + b, 4, 1, hair);
    rect(g, 9 + lx, b, 3, 1, hair);
    px(g, 10 + lx, b, shade(hair, 0.25));
  },
  slick(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    rect(g, 3 + lx, 5 + b, 1, 2, hair);
    rect(g, 6 + lx, 2 + b, 4, 1, shade(hair, 0.3));
  },

  topknot(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    rect(g, 6 + lx, b, 3, 1, hair);
    px(g, 7 + lx, 1 + b, TIE);
  },
  warrior(g, hair, sk, b, lx) {
    rect(g, 4 + lx, 3 + b, 6, 3, stubbleOf(sk, hair));
    rect(g, 5 + lx, 1 + b, 6, 2, hair);
    drawBraid(g, 3 + lx, 4 + b, 7, hair);
  },
  bob(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    rect(g, 3 + lx, 4 + b, 4, 6, hair);
  },
  sidebraid(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    drawBraid(g, 8 + lx, 8 + b, 6, hair);
  },
  crown(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    crownBand(g, hair, b, lx);
  },
  wavy(g, hair, sk, b, lx) {
    longSide(g, hair, b, lx);
    dots(
      g,
      [
        [2, 6],
        [2, 9],
      ],
      hair,
      b,
      lx,
    );
    dots(
      g,
      [
        [4, 6],
        [3, 9],
      ],
      shade(hair, -0.3),
      b,
      lx,
    );
  },
  bangs(g, hair, sk, b, lx) {
    longSide(g, hair, b, lx);
    rect(g, 9 + lx, 5 + b, 3, 1, hair);
  },
  spacebuns(g, hair, sk, b, lx) {
    capSide(g, hair, b, lx);
    rect(g, 4 + lx, b, 3, 3, hair);
    px(g, 5 + lx, 2 + b, shade(hair, -0.3));
  },
  shieldmaiden(g, hair, sk, b, lx) {
    longSide(g, hair, b, lx);
    drawBraid(g, 6 + lx, 5 + b, 6, hair);
  },
};

const MAIL = '#7d8088';
const WING = '#f2efe6';
const WING_D = '#c9c4b6';
const RIVET = '#c8c9cf';

// Iron helmets, over the hair: `horned` (the guards'), `plain`, `spectacle` (rings round the eyes, as at
// Gjermundbu), `conical` (a pointed spangenhelm of riveted plates), `winged` and `mail` (with a mail curtain over the
// neck). All but the side view have a nose guard.
function drawHelmet(g, kind, dir, b, lx, metal) {
  // the hero's metal (js/art/hero.js), or iron
  const [M, MD, ML] = metal || [METAL, METAL_D, MAIL];
  const side = dir !== 'down' && dir !== 'up';
  if (kind === 'mail') drawMail(g, dir, b, lx, ML, MD);
  if (kind === 'conical') {
    rect(g, 7 + lx, b, 2, 1, M);
    rect(g, 6 + lx, 1 + b, 4, 1, M);
    rect(g, 5 + lx, 2 + b, 6, 1, M);
    rect(g, 4 + lx, 3 + b, 8, 2, M);
    rect(g, (side ? 8 : 7) + lx, b, 1, 5, MD);
    dots(
      g,
      [
        [5, 4],
        [10, 4],
      ],
      RIVET,
      b,
      lx,
    );
  } else {
    rect(g, 5 + lx, 1 + b, 6, 1, M);
    rect(g, 4 + lx, 2 + b, 8, 3, M);
  }
  // light on the dome from the top left, shadow down the far side
  const lit = shade(M, 0.35);
  const dim = shade(M, -0.18);
  if (kind === 'conical') {
    dots(
      g,
      [
        [6, 1],
        [5, 2],
        [4, 3],
      ],
      lit,
      b,
      lx,
    );
    dots(
      g,
      [
        [9, 1],
        [10, 2],
        [11, 3],
        [11, 4],
      ],
      dim,
      b,
      lx,
    );
  } else {
    dots(
      g,
      [
        [6, 1],
        [5, 2],
        [6, 2],
        [5, 3],
      ],
      lit,
      b,
      lx,
    );
    dots(
      g,
      [
        [10, 1],
        [11, 2],
        [11, 3],
        [11, 4],
      ],
      dim,
      b,
      lx,
    );
  }
  rect(g, 3 + lx, 5 + b, 10, 1, MD);
  if (dir === 'down') rect(g, 7, 6 + b, 2, 2, M);
  if (kind === 'horned') {
    const horns = side
      ? [
          [3, 3],
          [2, 2],
          [2, 1],
          [12, 3],
          [13, 2],
          [13, 1],
        ]
      : [
          [2, 3],
          [2, 2],
          [1, 1],
          [13, 3],
          [13, 2],
          [14, 1],
        ];
    dots(g, horns, BONE, b, lx);
  }
  if (kind === 'spectacle') {
    if (dir === 'down')
      dots(
        g,
        [
          [5, 6],
          [5, 7],
          [6, 7],
          [10, 6],
          [10, 7],
          [9, 7],
        ],
        MD,
        b,
      );
    else if (side)
      dots(
        g,
        [
          [10, 6],
          [10, 7],
          [9, 7],
          [8, 7],
        ],
        MD,
        b,
        lx,
      );
  }
  if (kind === 'winged') {
    // a fan of feathers each side, the lower edge of each in shadow; from the side, one wing sweeping back
    const wing = side
      ? [
          [2, 0],
          [3, 0],
          [4, 0],
          [3, 1],
          [4, 1],
          [5, 1],
          [6, 1],
          [4, 2],
          [5, 2],
          [6, 2],
          [7, 2],
        ]
      : [
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
          [0, 2],
          [1, 2],
          [2, 2],
          [3, 2],
          [1, 3],
          [2, 3],
          [3, 3],
          [2, 4],
          [3, 4],
        ];
    const shadow = side
      ? [
          [4, 2],
          [5, 2],
          [6, 2],
        ]
      : [
          [1, 2],
          [2, 3],
          [3, 4],
        ];
    for (const [x, y] of wing) {
      const d = shadow.some(([sx, sy]) => sx === x && sy === y) ? WING_D : WING;
      if (side) px(g, x + lx, y + b, d);
      else {
        // a pixel in from each edge, leaving room for the outline
        px(g, x + 1, y + b, d);
        px(g, 14 - x, y + b, d);
      }
    }
  }
}

// A curtain of mail from the helmet's rim: down each side of the face from in front, over the head and neck behind,
// and onto the shoulders.
function drawMail(g, dir, b, lx, light, dark) {
  const areas =
    dir === 'down'
      ? [
          [3, 6, 2, 4],
          [11, 6, 2, 4],
          [3, 10, 10, 1],
        ]
      : dir === 'up'
        ? [[3, 6, 10, 5]]
        : [[3, 6, 5, 5]];
  for (const [x, y, w, h] of areas)
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) px(g, x + i + lx, y + j + b, (x + i + y + j) % 2 ? light : dark);
}

// A kerchief catches the light at the top left, as the helmets do, and folds into shadow down the far side.
function shadeKerchief(g, c, b, lx) {
  dots(
    g,
    [
      [6, 1],
      [5, 2],
    ],
    shade(c, 0.3),
    b,
    lx,
  );
  dots(
    g,
    [
      [10, 1],
      [11, 2],
      [11, 3],
      [9, 3],
    ],
    shade(c, -0.18),
    b,
    lx,
  );
}

// A woven band across the brow, two pixels deep, with a zigzag of thread through it (a row of little x's at this
// size), knotted at the back with its ends hanging. The thread is light on dark cloth and dark on light.
function drawHeadband(g, c, dir, b, lx) {
  const [r, gr, bl] = hexToRgb(c);
  const thread = r * 0.3 + gr * 0.59 + bl * 0.11 > 150 ? shade(c, -0.35) : shade(c, 0.45);
  rect(g, 4 + lx, 3 + b, 8, 3, c);
  // x's three pixels wide with a gap after each: arms on the top and bottom rows, crossing in the middle
  for (let x = 4; x < 12; x++) {
    const k = (x - 4) % 4;
    if (k === 1) px(g, x + lx, 4 + b, thread);
    else if (k !== 3) {
      px(g, x + lx, 3 + b, thread);
      px(g, x + lx, 5 + b, thread);
    }
  }
  if (dir === 'up') {
    rect(g, 7, 5 + b, 1, 2, c);
    px(g, 8, 6 + b, c);
  } else if (dir !== 'down')
    dots(
      g,
      [
        [3, 4],
        [3, 5],
        [2, 6],
      ],
      c,
      b,
      lx,
    );
}

// `carry` raises both arms overhead with the hands at row 1, to hold something above the head.
// `run` swaps in running frames: 1 and 3 are long strides, 0 and 2 are airborne between them.
// A `coat` (see OUTFITS) goes on over the tunic: its colours, a trim at the collar and hem, and maybe scales.
// `climb` leaves the arms off the back view: drawClimbArms puts them in, reaching overhead.
// With `pat` the near arm (the right one from in front or behind) is left off, for drawPatArm to reach out.
function drawCharacter(g, look, dir, frame, carry = false, run = false, climb = false, pat = false) {
  const sk = look.skin || PAL.skin;
  const hair = look.hair;
  const coat = look.coat;
  const tun = coat ? coat.body : look.tunic;
  const tunD = coat ? coat.dark : shade(tun, -0.25);
  const collar = coat ? coat.trim : look.collar;
  const pants = look.pants || '#4b3a2a';
  const boots = '#33241a';
  const belt = '#5a3a1e';
  const stride = frame === 1 || frame === 3;
  const walking = !run && stride;
  const b = run ? (stride || carry ? 0 : -1) : walking ? 1 : 0;
  const style = look.hairStyle;
  // a slim build is a pixel narrower each side, a broad one a pixel wider (the player's choice; villagers are regular)
  const bw = look.build === 'slim' ? -1 : look.build === 'broad' ? 1 : 0;
  const helmet = look.helmet || (style === 'helmet' ? 'horned' : null);

  if (dir === 'down' || dir === 'up') {
    if (run && stride) {
      // one knee lifted high (foreshortened), the other foot planted wide
      const [up, down, out] = frame === 1 ? [5, 9, 1] : [9, 5, -1];
      rect(g, up, 16, 2, 1, pants);
      rect(g, up - out, 17, 3, 1, boots);
      rect(g, down, 16, 2, 2, pants);
      rect(g, down + out, 18, 2, 2, boots);
    } else if (run) {
      rect(g, 5, 15, 2, 1, pants);
      rect(g, 5, 16, 2, 2, boots);
      rect(g, 9, 15, 2, 1, pants);
      rect(g, 9, 16, 2, 2, boots);
    } else {
      const lUp = frame === 1;
      const rUp = frame === 3;
      rect(g, 5, 16, 2, 2, pants);
      rect(g, 5, lUp ? 17 : 18, 2, 2, boots);
      rect(g, 9, 16, 2, 2, pants);
      rect(g, 9, rUp ? 17 : 18, 2, 2, boots);
    }
    rect(g, 4 - bw, 10 + b, 8 + 2 * bw, 6, tun);
    rect(g, 11 + bw, 10 + b, 1, 6, tunD);
    if (coat) {
      // down over the knees and trimmed at the hem; the fur coat does up down the front with toggles
      rect(g, 4 - bw, 16 + b, 8 + 2 * bw, 1, tun);
      rect(g, 4 - bw, 17 + b, 8 + 2 * bw, 1, coat.trim);
      if (coat.scales)
        for (const [x, y] of [
          [5, 12],
          [8, 11],
          [10, 13],
          [6, 16],
          [9, 16],
        ])
          px(g, x, y + b, coat.scales);
      if (coat.fur && dir === 'down') {
        rect(g, 7, 11 + b, 1, 6, coat.trim);
        for (const y of [12, 16]) px(g, 8, y + b, coat.dark);
      }
      if (coat.fur) for (const x of [4 - bw, 11 + bw]) px(g, x, 11 + b, coat.trim);
    }
    if (collar) rect(g, 4 - bw, 10 + b, 8 + 2 * bw, 1, collar);
    rect(g, 4 - bw, 14 + b, 8 + 2 * bw, 1, belt);
    if (dir === 'down') px(g, 7, 14 + b, PAL.gold);
    if (look.pack && dir === 'down') for (const x of [5, 10]) rect(g, x, 10 + b, 1, 4, PACK_D);
    if (look.apron && dir === 'down') {
      rect(g, 5, 11 + b, 6, 6, look.apron);
      rect(g, 5, 16 + b, 6, 1, shade(look.apron, -0.2));
    }
    if (carry) {
      // up past the head, so a slim build's arms stay out beside it
      const cw = Math.max(0, bw);
      rect(g, 3 - cw, 2 + b, 1, 10, tunD);
      rect(g, 12 + cw, 2 + b, 1, 10, tunD);
      rect(g, 3 - cw, 1 + b, 2, 1, sk);
      rect(g, 11 + cw, 1 + b, 2, 1, sk);
    } else if (run) {
      // Each arm pumps opposite its leg: forward puts the fist up in front of the chest.
      for (const [x, inward, swing] of [
        [3 - bw, 1, frame === 3 ? 1 : frame === 1 ? -1 : 0],
        [12 + bw, -1, frame === 1 ? 1 : frame === 3 ? -1 : 0],
      ]) {
        if (swing > 0) {
          rect(g, x, 10 + b, 1, 2, tunD);
          rect(g, x + inward, 11 + b, 1, 1, tunD);
          px(g, x + inward * 2, 11 + b, sk);
        } else if (swing < 0) {
          rect(g, x, 11 + b, 1, 4, tunD);
          px(g, x - inward, 15 + b, tunD);
          px(g, x - inward, 16 + b, sk);
        } else {
          rect(g, x, 11 + b, 1, 2, tunD);
          px(g, x, 13 + b, sk);
        }
      }
    } else if (!climb) {
      const la = frame === 1 ? 1 : 0;
      const ra = frame === 3 ? 1 : 0;
      rect(g, 3 - bw, 11 + b, 1, 3 + la, tunD);
      px(g, 3 - bw, 14 + b + la, sk);
      if (!pat) {
        rect(g, 12 + bw, 11 + b, 1, 3 + ra, tunD);
        px(g, 12 + bw, 14 + b + ra, sk);
      }
    }

    rect(g, 5, 3 + b, 6, 7, sk);
    rect(g, 4, 4 + b, 8, 5, sk);

    if (dir === 'down') {
      if (!look.eyes) {
        px(g, 6, 6 + b, EYE);
        px(g, 9, 6 + b, EYE);
      }
      if (style === 'short' || style === 'long' || style === 'braids') {
        rect(g, 5, 2 + b, 6, 1, hair);
        rect(g, 4, 3 + b, 8, 2, hair);
        rect(g, 4, 5 + b, 1, 2, hair);
        rect(g, 11, 5 + b, 1, 2, hair);
        px(g, 5, 5 + b, hair);
        px(g, 9, 5 + b, hair);
      }
      if (style === 'braids') {
        for (const x of [3, 12]) drawBraid(g, x, 5 + b, 6, hair);
      }
      if (style === 'long') {
        rect(g, 3, 4 + b, 1, 8, hair);
        rect(g, 12, 4 + b, 1, 8, hair);
        rect(g, 4, 5 + b, 1, 6, hair);
        rect(g, 11, 5 + b, 1, 6, hair);
      }
      if (style === 'bald') {
        rect(g, 4, 5 + b, 1, 2, hair);
        rect(g, 11, 5 + b, 1, 2, hair);
      }
      drawHairFront(g, style, hair, sk, b);
      if (look.beard) {
        rect(g, 5, 7 + b, 6, 3, look.beard);
        rect(g, 6, 10 + b, 4, 2, look.beard);
        px(g, 6, 6 + b, EYE);
        px(g, 9, 6 + b, EYE);
      }
      if (look.eyes) drawEyes(g, look, [6, 9], 6 + b);
    } else {
      if (style === 'bald') {
        rect(g, 4, 6 + b, 8, 2, hair);
      } else if (!HAIR_BACK[style]) {
        rect(g, 5, 2 + b, 6, 1, hair);
        rect(g, 4, 3 + b, 8, 6, hair);
        if (style === 'long') rect(g, 4, 9 + b, 8, 3, hair);
        if (style === 'braids') for (const x of [4, 11]) drawBraid(g, x, 9 + b, 3, hair);
      } else HAIR_BACK[style](g, hair, sk, b);
    }
    if (look.kerchief) {
      rect(g, 5, 1 + b, 6, 1, look.kerchief);
      rect(g, 4, 2 + b, 8, 2, look.kerchief);
      shadeKerchief(g, look.kerchief, b, 0);
      if (dir === 'up') rect(g, 7, 4 + b, 2, 2, shade(look.kerchief, -0.2));
    }
    if (look.headband) drawHeadband(g, look.headband, dir, b, 0);
    if (helmet) drawHelmet(g, helmet, dir, b, 0, look.metal);
    if (look.pack && dir === 'up') {
      rect(g, 4, 10 + b, 8, 2, PACK_ROLL);
      for (const x of [4, 11]) px(g, x, 10 + b, shade(PACK_ROLL, -0.25));
      rect(g, 5, 12 + b, 6, 4, PACK);
      rect(g, 5, 12 + b, 6, 1, PACK_D);
      px(g, 7, 13 + b, PAL.gold);
      px(g, 8, 13 + b, PAL.gold);
    }
    return;
  }

  // facing right (left is mirrored)
  const farPants = shade(pants, -0.2);
  if (run && stride) {
    // front leg reaching forward, back leg kicked up behind; frame 3 swaps which one is near
    const [front, back] = frame === 1 ? [pants, farPants] : [farPants, pants];
    rect(g, 3, 16, 4, 1, back);
    rect(g, 2, 15, 2, 1, back);
    rect(g, 1, 13, 2, 2, boots);
    rect(g, 8, 16, 3, 1, front);
    rect(g, 10, 17, 2, 1, front);
    rect(g, 11, 18, 3, 2, boots);
  } else if (run) {
    rect(g, 5, 15, 2, 1, farPants);
    rect(g, 4, 16, 2, 1, farPants);
    rect(g, 3, 16, 2, 2, boots);
    rect(g, 7, 15, 3, 1, pants);
    rect(g, 9, 16, 2, 1, pants);
    rect(g, 8, 17, 3, 2, boots);
  } else if (walking) {
    rect(g, 5, 16, 2, 2, farPants);
    rect(g, 4, 18, 2, 2, boots);
    rect(g, 9, 16, 2, 2, pants);
    rect(g, 9, 18, 3, 2, boots);
  } else {
    rect(g, 6, 16, 4, 2, pants);
    rect(g, 6, 18, 5, 2, boots);
  }
  // lean the upper body forward when running
  const lx = run ? 1 : 0;
  // the build widens or narrows the back; the chest stays where it is
  const bx = 5 - bw + lx;
  const bwid = 6 + bw;
  rect(g, bx, 10 + b, bwid, 6, tun);
  rect(g, bx, 10 + b, 1, 6, tunD);
  if (coat) {
    rect(g, bx, 16 + b, bwid, 1, tun);
    rect(g, bx, 17 + b, bwid, 1, coat.trim);
    if (coat.scales)
      for (const [x, y] of [
        [7, 12],
        [9, 11],
        [8, 16],
      ])
        px(g, x + lx, y + b, coat.scales);
    if (coat.fur) rect(g, 10 + lx, 11 + b, 1, 6, coat.trim);
  }
  if (collar) rect(g, bx, 10 + b, bwid, 1, collar);
  rect(g, bx, 14 + b, bwid, 1, belt);
  if (look.apron) {
    rect(g, 8 + lx, 11 + b, 3, 6, look.apron);
    rect(g, 8 + lx, 16 + b, 3, 1, shade(look.apron, -0.2));
  }
  if (run && !carry) {
    if (frame === 1) {
      rect(g, 8 + lx, 11 + b, 2, 2, tunD);
      rect(g, 10 + lx, 11 + b, 2, 1, sk);
    } else if (frame === 3) {
      rect(g, 5 + lx, 11 + b, 2, 2, tunD);
      rect(g, 3 + lx, 13 + b, 2, 1, sk);
      px(g, 4 + lx, 12 + b, tunD);
    } else {
      rect(g, 7 + lx, 11 + b, 2, 2, tunD);
      rect(g, 8 + lx, 13 + b, 2, 1, sk);
    }
  } else if (!carry && !pat) {
    const s = walking ? (frame === 1 ? 1 : -1) : 0;
    rect(g, 7 + s, 11 + b, 2, 3, tunD);
    rect(g, 7 + s, 14 + b, 2, 1, sk);
  }

  rect(g, 5 + lx, 3 + b, 6, 7, sk);
  rect(g, 4 + lx, 4 + b, 8, 5, sk);
  px(g, 12 + lx, 6 + b, sk);
  if (!look.eyes) px(g, 9 + lx, 6 + b, EYE);
  if (style === 'short' || style === 'long' || style === 'braids') {
    rect(g, 5 + lx, 2 + b, 6, 1, hair);
    rect(g, 4 + lx, 3 + b, 8, 2, hair);
    rect(g, 4 + lx, 5 + b, 3, 3, hair);
  }
  if (style === 'long') rect(g, 3 + lx, 4 + b, 3, 8, hair);
  if (style === 'braids') drawBraid(g, 4 + lx, 8 + b, 4, hair, 2);
  if (style === 'bald' || style === 'helmet') rect(g, 4 + lx, 6 + b, 2, 2, hair);
  HAIR_SIDE[style]?.(g, hair, sk, b, lx);
  if (look.beard) {
    rect(g, 8 + lx, 7 + b, 4, 3, look.beard);
    rect(g, 8 + lx, 10 + b, 3, 2, look.beard);
  }
  if (look.eyes) drawEyes(g, look, [9 + lx], 6 + b, true);
  if (look.kerchief) {
    rect(g, 5 + lx, 1 + b, 6, 1, look.kerchief);
    rect(g, 4 + lx, 2 + b, 8, 2, look.kerchief);
    shadeKerchief(g, look.kerchief, b, lx);
    rect(g, 3 + lx, 4 + b, 2, 2, shade(look.kerchief, -0.2));
  }
  if (look.headband) drawHeadband(g, look.headband, dir, b, lx);
  if (helmet) drawHelmet(g, helmet, dir, b, lx, look.metal);
  if (look.pack) {
    rect(g, 2 + lx, 10 + b, 3, 6, PACK);
    rect(g, 2 + lx, 10 + b, 3, 2, PACK_D);
    rect(g, 2 + lx, 9 + b, 3, 1, PACK_ROLL);
    px(g, 2 + lx, 13 + b, PAL.gold);
    rect(g, 6 + lx, 10 + b, 2, 1, PACK_D);
  }
  if (carry) {
    rect(g, 7 + lx, 10 + b, 4, 1, tunD);
    rect(g, 10 + lx, 2 + b, 2, 9, tunD);
    rect(g, 10 + lx, 1 + b, 2, 1, sk);
  }
}

// Every character is drawn this many rows down its 16x24 sprite, so tall hair and helmets have room above the head
// (and its outline, and the bob of a running step), where they'd be cut off at the top edge. Whoever draws a sprite
// lifts it by as much, so the feet stand where they did.
export const CHAR_LIFT = 2;

const charCache = new Map();

export function charSprite(look, dir, frame, carry = false, run = false, climb = false, pat = false) {
  const key = `${look.key || look.id}|${look.coat?.id || ''}|${!!look.pack}|${dir}|${frame}|${carry}|${run}|${climb}|${pat}`;
  let c = charCache.get(key);
  if (!c) {
    const d = dir === 'left' ? 'right' : dir;
    c = sprite(
      16,
      24,
      (g) => {
        g.translate(0, CHAR_LIFT);
        drawCharacter(g, look, d, frame, carry, run, climb, pat);
      },
      true,
    );
    if (dir === 'left') c = mirror(c);
    charCache.set(key, c);
  }
  return c;
}
