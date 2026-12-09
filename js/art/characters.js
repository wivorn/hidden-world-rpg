// Characters: the player and every villager, in every direction and pose.

import { PAL, mirror, px, rect, shade, sprite } from '../game.js';

export const PLAYER_LOOKS = {
  male: { id: 'male', hair: '#6b3e1e', hairStyle: 'short', tunic: '#3e6c99', pants: '#55402c', collar: '#c9ae84' },
  female: { id: 'female', hair: '#b5541f', hairStyle: 'braids', tunic: '#7a4a8c', pants: '#55402c', collar: '#c9ae84' },
};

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
    rect(g, 4, 10 + b, 8, 6, tun);
    rect(g, 11, 10 + b, 1, 6, tunD);
    if (coat) {
      // down over the knees and trimmed at the hem; the fur coat does up down the front with toggles
      rect(g, 4, 16 + b, 8, 1, tun);
      rect(g, 4, 17 + b, 8, 1, coat.trim);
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
      if (coat.fur) for (const x of [4, 11]) px(g, x, 11 + b, coat.trim);
    }
    if (collar) rect(g, 4, 10 + b, 8, 1, collar);
    rect(g, 4, 14 + b, 8, 1, belt);
    if (dir === 'down') px(g, 7, 14 + b, PAL.gold);
    if (look.pack && dir === 'down') for (const x of [5, 10]) rect(g, x, 10 + b, 1, 4, PACK_D);
    if (look.apron && dir === 'down') {
      rect(g, 5, 11 + b, 6, 6, look.apron);
      rect(g, 5, 16 + b, 6, 1, shade(look.apron, -0.2));
    }
    if (carry) {
      rect(g, 3, 2 + b, 1, 10, tunD);
      rect(g, 12, 2 + b, 1, 10, tunD);
      rect(g, 3, 1 + b, 2, 1, sk);
      rect(g, 11, 1 + b, 2, 1, sk);
    } else if (run) {
      // Each arm pumps opposite its leg: forward puts the fist up in front of the chest.
      for (const [x, inward, swing] of [
        [3, 1, frame === 3 ? 1 : frame === 1 ? -1 : 0],
        [12, -1, frame === 1 ? 1 : frame === 3 ? -1 : 0],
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
      rect(g, 3, 11 + b, 1, 3 + la, tunD);
      px(g, 3, 14 + b + la, sk);
      if (!pat) {
        rect(g, 12, 11 + b, 1, 3 + ra, tunD);
        px(g, 12, 14 + b + ra, sk);
      }
    }

    rect(g, 5, 3 + b, 6, 7, sk);
    rect(g, 4, 4 + b, 8, 5, sk);

    if (dir === 'down') {
      px(g, 6, 6 + b, EYE);
      px(g, 9, 6 + b, EYE);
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
      if (look.beard) {
        rect(g, 5, 7 + b, 6, 3, look.beard);
        rect(g, 6, 10 + b, 4, 2, look.beard);
        px(g, 6, 6 + b, EYE);
        px(g, 9, 6 + b, EYE);
      }
    } else {
      if (style === 'bald') {
        rect(g, 4, 6 + b, 8, 2, hair);
      } else {
        rect(g, 5, 2 + b, 6, 1, hair);
        rect(g, 4, 3 + b, 8, 6, hair);
        if (style === 'long') rect(g, 4, 9 + b, 8, 3, hair);
        if (style === 'braids') for (const x of [4, 11]) drawBraid(g, x, 9 + b, 3, hair);
      }
    }
    if (look.kerchief) {
      rect(g, 5, 1 + b, 6, 1, look.kerchief);
      rect(g, 4, 2 + b, 8, 2, look.kerchief);
      if (dir === 'up') rect(g, 7, 4 + b, 2, 2, shade(look.kerchief, -0.2));
    }
    if (style === 'helmet') {
      rect(g, 5, 1 + b, 6, 1, METAL);
      rect(g, 4, 2 + b, 8, 3, METAL);
      rect(g, 3, 5 + b, 10, 1, METAL_D);
      if (dir === 'down') rect(g, 7, 6 + b, 2, 2, METAL);
      px(g, 2, 3 + b, BONE);
      px(g, 2, 2 + b, BONE);
      px(g, 1, 1 + b, BONE);
      px(g, 13, 3 + b, BONE);
      px(g, 13, 2 + b, BONE);
      px(g, 14, 1 + b, BONE);
    }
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
  rect(g, 5 + lx, 10 + b, 6, 6, tun);
  rect(g, 5 + lx, 10 + b, 1, 6, tunD);
  if (coat) {
    rect(g, 5 + lx, 16 + b, 6, 1, tun);
    rect(g, 5 + lx, 17 + b, 6, 1, coat.trim);
    if (coat.scales)
      for (const [x, y] of [
        [7, 12],
        [9, 11],
        [8, 16],
      ])
        px(g, x + lx, y + b, coat.scales);
    if (coat.fur) rect(g, 10 + lx, 11 + b, 1, 6, coat.trim);
  }
  if (collar) rect(g, 5 + lx, 10 + b, 6, 1, collar);
  rect(g, 5 + lx, 14 + b, 6, 1, belt);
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
  px(g, 9 + lx, 6 + b, EYE);
  if (style === 'short' || style === 'long' || style === 'braids') {
    rect(g, 5 + lx, 2 + b, 6, 1, hair);
    rect(g, 4 + lx, 3 + b, 8, 2, hair);
    rect(g, 4 + lx, 5 + b, 3, 3, hair);
  }
  if (style === 'long') rect(g, 3 + lx, 4 + b, 3, 8, hair);
  if (style === 'braids') drawBraid(g, 4 + lx, 8 + b, 4, hair, 2);
  if (style === 'bald' || style === 'helmet') rect(g, 4 + lx, 6 + b, 2, 2, hair);
  if (look.beard) {
    rect(g, 8 + lx, 7 + b, 4, 3, look.beard);
    rect(g, 8 + lx, 10 + b, 3, 2, look.beard);
  }
  if (look.kerchief) {
    rect(g, 5 + lx, 1 + b, 6, 1, look.kerchief);
    rect(g, 4 + lx, 2 + b, 8, 2, look.kerchief);
    rect(g, 3 + lx, 4 + b, 2, 2, shade(look.kerchief, -0.2));
  }
  if (style === 'helmet') {
    rect(g, 5 + lx, 1 + b, 6, 1, METAL);
    rect(g, 4 + lx, 2 + b, 8, 3, METAL);
    rect(g, 3 + lx, 5 + b, 10, 1, METAL_D);
    px(g, 3 + lx, 3 + b, BONE);
    px(g, 2 + lx, 2 + b, BONE);
    px(g, 2 + lx, 1 + b, BONE);
    px(g, 12 + lx, 3 + b, BONE);
    px(g, 13 + lx, 2 + b, BONE);
    px(g, 13 + lx, 1 + b, BONE);
  }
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

const charCache = new Map();

export function charSprite(look, dir, frame, carry = false, run = false, climb = false, pat = false) {
  const key = `${look.id}|${look.coat?.id || ''}|${!!look.pack}|${dir}|${frame}|${carry}|${run}|${climb}|${pat}`;
  let c = charCache.get(key);
  if (!c) {
    const d = dir === 'left' ? 'right' : dir;
    c = sprite(16, 24, (g) => drawCharacter(g, look, d, frame, carry, run, climb, pat), true);
    if (dir === 'left') c = mirror(c);
    charCache.set(key, c);
  }
  return c;
}
