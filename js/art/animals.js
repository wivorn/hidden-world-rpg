// Wild animals: deer, boar, rabbits, foxes, goats, frogs, snakes, crocodiles and gharials, javelinas,
// scorpions and penguins.

import { ellipse, line, mirror, poly, px, rect, sprite } from '../game.js';

// All face right with the ground point at the bottom middle; `left` is the mirror image.

export const sides = (right) => ({ right, left: right.map(mirror) });

// Frames: standing, mid-step, grazing, galloping. Stags carry antlers.
export function buildDeer(stag) {
  const FUR = '#a8703c';
  const DARK = '#7a4e28';
  const BELLY = '#d8b080';
  const RUMP = '#f4ead8';
  const HOOF = '#3a2414';
  const frame = (pose) =>
    sprite(28, 26, (g) => {
      g.translate(1, 4);
      const legs = {
        stand: [
          [6, 13, 6, 20],
          [8, 13, 8, 20],
          [16, 13, 16, 20],
          [18, 13, 18, 20],
        ],
        step: [
          [6, 13, 4, 20],
          [8, 13, 9, 20],
          [16, 13, 15, 20],
          [18, 13, 20, 20],
        ],
        graze: [
          [6, 13, 6, 20],
          [8, 13, 8, 20],
          [16, 13, 17, 20],
          [18, 13, 19, 20],
        ],
        run: [
          [6, 12, 1, 17],
          [8, 13, 4, 19],
          [16, 12, 21, 16],
          [18, 13, 23, 18],
        ],
      }[pose];
      for (const [x0, y0, x1, y1] of legs) {
        line(g, x0, y0, x1, y1, DARK);
        px(g, x1, y1, HOOF);
      }
      const lift = pose === 'run' ? -1 : 0;
      ellipse(g, 12, 10 + lift, 7.5, 3.5, FUR);
      ellipse(g, 12, 12 + lift, 5.5, 1.5, BELLY);
      ellipse(g, 5, 9 + lift, 1.5, 2, RUMP);
      px(g, 3, 8 + lift, FUR);
      const [hx, hy] = pose === 'graze' ? [21, 16] : [21, 3 + lift];
      poly(
        g,
        pose === 'graze'
          ? [
              [16, 8],
              [19, 8],
              [22, 15],
              [19, 16],
            ]
          : [
              [16, 9 + lift],
              [19, 3 + lift],
              [22, 4 + lift],
              [20, 11 + lift],
            ],
        FUR,
      );
      ellipse(g, hx, hy, 2.5, 2, FUR);
      rect(g, hx + 1, hy, 3, 2, FUR);
      px(g, hx + 4, hy, HOOF);
      px(g, hx + 1, hy - 1, '#10141c');
      poly(
        g,
        [
          [hx - 3, hy - 4],
          [hx - 1, hy - 2],
          [hx - 2, hy - 1],
        ],
        DARK,
      );
      if (!stag) return;
      const ax = hx - 1;
      const ay = hy - 2;
      const up = pose === 'graze' ? 1 : -1;
      line(g, ax, ay, ax - 2, ay + up * 5, BELLY);
      line(g, ax - 1, ay + up * 3, ax + 1, ay + up * 5, BELLY);
      line(g, ax - 2, ay + up * 5, ax - 4, ay + up * 6, BELLY);
    });
  return sides(['stand', 'step', 'graze', 'run'].map(frame));
}

// Frames: standing, mid-step, rooting about with the snout, charging.
export function buildBoar() {
  const HIDE = '#74482e';
  const BRISTLE = '#43291b';
  const BELLY = '#946244';
  const frame = (pose) =>
    sprite(24, 16, (g) => {
      g.translate(1, 1);
      const legs = {
        stand: [
          [4, 4],
          [7, 7],
          [13, 13],
          [15, 15],
        ],
        step: [
          [3, 5],
          [8, 7],
          [12, 14],
          [16, 15],
        ],
        root: [
          [4, 4],
          [7, 7],
          [13, 13],
          [15, 15],
        ],
        run: [
          [2, 0],
          [6, 4],
          [14, 17],
          [16, 19],
        ],
      }[pose];
      for (const [top, foot] of legs) {
        line(g, top, 10, foot, 13, BRISTLE, 2);
        rect(g, foot, 13, 2, 1, '#22160f');
      }
      ellipse(g, 10, 7, 8, 4.5, HIDE);
      ellipse(g, 10, 9.5, 6, 1.5, BELLY);
      for (let x = 4; x <= 15; x += 2) rect(g, x, 2 + (x % 4 ? 0 : 1), 1, 2, BRISTLE);
      px(g, 1, 6, HIDE);
      px(g, 2, 5, HIDE);
      const dy = pose === 'root' ? 3 : pose === 'run' ? 1 : 0;
      poly(
        g,
        [
          [15, 3 + dy],
          [20, 6 + dy],
          [21, 10 + dy],
          [15, 11],
        ],
        HIDE,
      );
      rect(g, 20, 7 + dy, 2, 3, '#b08070');
      px(g, 21, 8 + dy, '#5a2a20');
      px(g, 19, 10 + dy, '#f4ead8');
      px(g, 19, 9 + dy, '#f4ead8');
      px(g, 17, 6 + dy, '#10141c');
      poly(
        g,
        [
          [14, 4 + dy],
          [16, 1 + dy],
          [17, 4 + dy],
        ],
        BRISTLE,
      );
    });
  return sides(['stand', 'step', 'root', 'run'].map(frame));
}

// Frames: sitting up, mid-hop, nibbling.
export function buildRabbit() {
  const FUR = '#9a8470';
  const LIGHT = '#c8b8a4';
  const EAR = '#e8a8a8';
  const frame = (pose) =>
    sprite(14, 13, (g) => {
      g.translate(1, 1);
      if (pose === 'hop') {
        line(g, 3, 8, 0, 10, FUR);
        ellipse(g, 6, 6, 4.5, 2.5, FUR);
        ellipse(g, 6, 7.5, 3, 1, LIGHT);
        ellipse(g, 1.5, 5, 1.3, 1.3, '#ffffff');
        ellipse(g, 10, 4.5, 2, 1.8, FUR);
        line(g, 9, 3, 6, 1, FUR);
        line(g, 9, 2, 7, 0, FUR);
        px(g, 7, 1, EAR);
        px(g, 11, 4, '#10141c');
        rect(g, 10, 7, 1, 3, FUR);
        return;
      }
      const nib = pose === 'nibble';
      rect(g, 2, 10, 4, 1, FUR);
      ellipse(g, 5, 7, 4, 3, FUR);
      ellipse(g, 5, 9, 2.5, 1, LIGHT);
      ellipse(g, 1, 6, 1.3, 1.3, '#ffffff');
      const [hx, hy] = nib ? [9, 7] : [8.5, 4];
      ellipse(g, hx, hy, 2.2, 2, FUR);
      rect(g, hx - 2, hy - 6, 1, 5, FUR);
      rect(g, hx - 1, hy - 6, 1, 5, FUR);
      rect(g, hx - 1, hy - 5, 1, 3, EAR);
      px(g, hx + 1, hy - 1, '#10141c');
      px(g, hx + 2, hy, EAR);
      px(g, 8, 10, FUR);
    });
  return sides(['sit', 'hop', 'nibble'].map(frame));
}

// Frames: standing, mid-step, sitting, mid-leap. `c` is the coat: fur, light chest and tail tip, legs.
export function buildFox(c) {
  const frame = (pose) =>
    sprite(22, 15, (g) => {
      g.translate(1, 2);
      const sit = pose === 'sit';
      const run = pose === 'run';
      const legs = {
        stand: [
          [6, 9, 6, 12],
          [8, 9, 8, 12],
          [13, 9, 13, 12],
          [15, 9, 15, 12],
        ],
        step: [
          [6, 9, 5, 12],
          [8, 9, 9, 12],
          [13, 9, 12, 12],
          [15, 9, 16, 12],
        ],
        sit: [
          [13, 7, 13, 12],
          [14, 7, 14, 12],
        ],
        run: [
          [6, 8, 2, 10],
          [8, 9, 5, 11],
          [13, 8, 17, 10],
          [15, 9, 19, 11],
        ],
      }[pose];
      for (const [x0, y0, x1, y1] of legs) line(g, x0, y0, x1, y1, c.legs);
      if (sit) {
        poly(
          g,
          [
            [6, 12],
            [2, 10],
            [1, 12],
            [8, 12],
          ],
          c.fur,
        );
        px(g, 1, 11, c.light);
        px(g, 2, 11, c.light);
        ellipse(g, 9, 9, 3.5, 3, c.fur);
        poly(
          g,
          [
            [10, 6],
            [13, 2],
            [15, 4],
            [14, 10],
          ],
          c.fur,
        );
        ellipse(g, 13.5, 7, 1.5, 2, c.light);
      } else {
        poly(
          g,
          [
            [5, 6],
            [1, run ? 5 : 3],
            [0, run ? 7 : 6],
            [2, 8],
          ],
          c.fur,
        );
        px(g, 0, run ? 6 : 4, c.light);
        px(g, 1, run ? 6 : 4, c.light);
        ellipse(g, 10, 7, 5.5, 2.5, c.fur);
        ellipse(g, 14, 8, 1.5, 1.5, c.light);
      }
      const [hx, hy] = sit ? [15, 2] : [16, run ? 5 : 4];
      ellipse(g, hx, hy, 2.5, 2, c.fur);
      poly(
        g,
        [
          [hx, hy],
          [hx + 4, hy + 1],
          [hx, hy + 2],
        ],
        c.fur,
      );
      px(g, hx + 1, hy + 1, c.light);
      px(g, hx + 4, hy + 1, '#10141c');
      poly(
        g,
        [
          [hx - 2, hy - 1],
          [hx - 1.5, hy - 4],
          [hx, hy - 1],
        ],
        c.fur,
      );
      poly(
        g,
        [
          [hx, hy - 1],
          [hx + 1, hy - 4],
          [hx + 1.5, hy - 1],
        ],
        c.fur,
      );
      px(g, hx + 1, hy - 1, '#10141c');
    });
  return sides(['stand', 'step', 'sit', 'run'].map(frame));
}

// Frames: standing, mid-step, grazing.
export function buildGoat() {
  const COAT = '#e8e2d6';
  const SHADE = '#c8c0b0';
  const HORN = '#8a7a64';
  const frame = (pose) =>
    sprite(20, 18, (g) => {
      g.translate(1, 2);
      const legs =
        pose === 'step'
          ? [
              [4, 3],
              [6, 7],
              [11, 10],
              [13, 14],
            ]
          : [
              [4, 4],
              [6, 6],
              [11, 11],
              [13, 13],
            ];
      for (const [top, foot] of legs) {
        line(g, top, 11, foot, 14, SHADE);
        px(g, foot, 14, '#3a3030');
      }
      ellipse(g, 8, 9, 6, 3.5, COAT);
      ellipse(g, 8, 11, 4.5, 1.2, SHADE);
      px(g, 2, 6, COAT);
      px(g, 2, 5, COAT);
      const graze = pose === 'graze';
      const [hx, hy] = graze ? [16, 11] : [15, 3];
      poly(
        g,
        graze
          ? [
              [12, 7],
              [14, 7],
              [17, 11],
              [15, 12],
            ]
          : [
              [12, 8],
              [13, 3],
              [16, 3],
              [15, 9],
            ],
        COAT,
      );
      ellipse(g, hx, hy, 2, 2, COAT);
      rect(g, hx + 1, hy, 2, 2, COAT);
      poly(
        g,
        [
          [hx, hy + 2],
          [hx + 1, hy + 5],
          [hx + 2, hy + 2],
        ],
        SHADE,
      );
      line(g, hx - 1, hy - 2, hx - 3, hy - 4, HORN);
      line(g, hx - 3, hy - 4, hx - 4, hy - 2, HORN);
      px(g, hx - 2, hy, SHADE);
      px(g, hx, hy - 1, '#10141c');
    });
  return sides(['stand', 'step', 'graze'].map(frame));
}

// Frames: sitting, mid-hop, croaking with the throat puffed out.
export function buildFrog() {
  const GREEN = '#5aa83a';
  const LIGHT = '#a8d860';
  const DARK = '#2e6a24';
  const frame = (pose) =>
    sprite(12, 9, (g) => {
      g.translate(1, 1);
      if (pose === 'hop') {
        line(g, 3, 5, 0, 7, DARK);
        ellipse(g, 5, 4, 4, 1.6, GREEN);
        rect(g, 3, 3, 3, 1, LIGHT);
        px(g, 7, 2, '#ffe040');
        px(g, 8, 6, DARK);
        return;
      }
      ellipse(g, 3, 5.5, 2, 1.2, DARK);
      ellipse(g, 5, 4.5, 3.5, 2.2, GREEN);
      rect(g, 3, 3, 3, 1, LIGHT);
      px(g, 6, 2, GREEN);
      px(g, 8, 2, GREEN);
      px(g, 6, 2, '#ffe040');
      px(g, 8, 2, '#ffe040');
      px(g, 7, 6, DARK);
      if (pose === 'croak') ellipse(g, 7.5, 5.5, 1.5, 1.2, '#f4f0c0');
    });
  return sides(['sit', 'hop', 'croak'].map(frame));
}

// A jungle snake facing right: two slithering frames, coiled to strike, and the strike itself.
export function buildSnake() {
  const BODY = '#4f8f2c';
  const DARK = '#2a4f18';
  const BAND = '#e2c040';
  const frame = (pose) =>
    sprite(26, 12, (g) => {
      g.translate(1, 1);
      const seg = (x, y, i) => {
        rect(g, x, y, 2, 2, BODY);
        px(g, x, y + 1, DARK);
        if (i % 3 === 1) px(g, x + 1, y, BAND);
      };
      let head;
      if (pose === 'coil') {
        ellipse(g, 7, 7, 6, 2.5, DARK);
        ellipse(g, 7, 6.5, 5, 2, BODY);
        ellipse(g, 7, 6.5, 2.5, 1, DARK);
        for (const x of [3, 7, 11]) px(g, x, 5, BAND);
        for (let i = 0; i < 4; i++) seg(11 + i * 0.7, 5 - i * 1.2, i);
        head = [13, 0];
      } else if (pose === 'strike') {
        for (let i = 0; i < 10; i++) seg(i * 2, 5 + Math.round(Math.sin(i * 0.7) * 0.6), i);
        head = [20, 4];
      } else {
        const ph = pose === 'b' ? Math.PI : 0;
        for (let i = 0; i < 8; i++) seg(i * 2, 6 + Math.round(Math.sin(i * 0.9 + ph) * 1.5), i);
        head = [16, 5 + Math.round(Math.sin(8 * 0.9 + ph) * 1.5)];
      }
      const [hx, hy] = head;
      rect(g, hx, hy, 4, 3, BODY);
      rect(g, hx, hy + 2, 4, 1, DARK);
      px(g, hx + 2, hy, '#101010');
      if (pose !== 'a' && pose !== 'b') {
        px(g, hx + 4, hy + 1, '#e0303a');
        px(g, hx + 5, hy + (pose === 'strike' ? 0 : 2), '#e0303a');
      }
    });
  return sides(['a', 'b', 'coil', 'strike'].map(frame));
}

// A crocodile or gharial side-on, facing right, all drawn from one plan: `len` from tail to snout, `thick` the body's
// half-height, `snout` how far the snout runs on past the eyes, `slim` its depth at the tip, `abrupt` for a gharial's
// skull that drops straight down to a thin snout, and `knob` for the bulb on an old male gharial's nose. Frames: lying
// still, mid-crawl, basking with the jaws agape, lunging with them wide, swimming with just the back and head above
// the water, and lurking with only the eyes and nostrils showing.
export function buildCrocodilian(o) {
  const { len, thick, snout, slim, skin, dark, belly, light } = o;
  const W = len + 4;
  const H = thick * 2 + 11;
  const ground = H - 4;
  const frame = (pose) =>
    sprite(W, H, (g) => {
      g.translate(1, 1);
      const low = pose === 'step' || pose === 'snap' ? 0 : 1;
      const cy = ground - thick - 2 + low;
      const hx = len - snout - 6;
      const tx = Math.round(len * 0.38);
      const bx = (tx + hx) / 2;
      // legs splayed out to the sides: hind pair under the hips, fore pair under the shoulders
      const reach = { lie: [0, 0, 0, 0], step: [-2, 1, 1, -2], gape: [0, 0, 0, 0], snap: [-3, -2, -3, -2] }[pose] || [
        0, 0, 0, 0,
      ];
      [tx + 1, tx + 4, hx - 6, hx - 3].forEach((x, i) => {
        const fx = x + reach[i];
        line(g, x, cy + thick - 1, fx, ground, i % 2 ? skin : dark, 2);
        px(g, fx - 1, ground, dark);
        px(g, fx + 2, ground, dark);
      });
      // the tail tapers to a point, banded, with a double crest of scutes along the top
      poly(
        g,
        [
          [0, cy],
          [tx + 1, cy - thick],
          [tx + 1, cy + thick],
          [0, cy + 1],
        ],
        skin,
      );
      line(g, 1, cy + 1, tx, cy + thick - 1, belly);
      for (let x = 3; x < tx; x += 4) line(g, x, cy - Math.round((thick * x) / tx), x, cy, dark);
      for (let x = 2; x < tx; x += 2) px(g, x, cy - Math.round((thick * x) / tx) - 1, dark);
      // the body, its pale belly and the rows of scutes down the back
      ellipse(g, bx, cy, (hx - tx) / 2 + 3, thick, skin);
      ellipse(g, bx, cy + thick - 1, (hx - tx) / 2, 1, belly);
      ellipse(g, bx - 1, cy - thick + 1, (hx - tx) / 2 - 1, 1, light);
      for (let x = tx; x < hx - 1; x += 2) px(g, x, cy - thick - ((x - tx) % 4 ? 0 : 1), dark);
      // the head: a raised eye, then the snout running on to the nostrils at its tip
      const top = cy - thick + 1;
      const jaw = cy + 1;
      const tip = cy - slim;
      const skull = o.abrupt
        ? [
            [hx + 6, top + 1],
            [hx + 7, tip],
          ]
        : [[hx + 6, top + 1]];
      const open = pose === 'gape' ? 0.25 : pose === 'snap' ? 0.45 : 0;
      if (open) {
        const up = Math.round(snout * open);
        const drop = Math.round(snout * open * 0.35);
        poly(
          g,
          [
            [hx + 3, jaw],
            [len - 1, jaw + drop],
            [len - 1, jaw + drop + 1],
            [hx - 2, cy + thick - 1],
          ],
          skin,
        );
        poly(
          g,
          [
            [hx + 3, jaw - 1],
            [len - 2, tip - up + 1],
            [len - 3, jaw - 1 + drop],
          ],
          '#e4a090',
        );
        poly(
          g,
          [
            [hx - 2, top],
            [hx + 2, top - 1],
            ...skull,
            [len - 1, tip - up],
            [len - 1, tip - up + 1],
            [hx + 3, jaw - 1],
            [hx - 2, cy + 1],
          ],
          skin,
        );
        for (let k = 0.2; k < 1; k += 0.2) {
          px(g, Math.round(hx + 3 + (len - 5 - hx) * k), Math.round(jaw - 1 + (tip - up + 2 - jaw) * k), '#f4f0e0');
          px(g, Math.round(hx + 3 + (len - 4 - hx) * k), Math.round(jaw + drop * k - 1), '#f4f0e0');
        }
      } else {
        poly(
          g,
          [
            [hx - 2, top],
            [hx + 2, top - 1],
            ...skull,
            [len, tip],
            [len, jaw],
            [hx + 5, jaw + (o.abrupt ? 0 : 1)],
            [hx - 2, cy + thick - 1],
          ],
          skin,
        );
        line(g, hx + 3, jaw, len - 1, jaw, dark);
        for (let x = hx + 5; x < len - 1; x += 3) px(g, x, jaw - 1, '#f4f0e0');
      }
      const lift = open ? Math.round(snout * open) : 0;
      px(g, len - 1 - (open ? 1 : 0), tip - 1 - lift, dark);
      if (o.knob) ellipse(g, len - 2 - (open ? 1 : 0), tip - 1 - lift, 1.5, 1, dark);
      px(g, hx + 1, top - 1, dark);
      px(g, hx + 2, top - 1, o.eye || '#e2c23a');
      px(g, hx + 3, top - 1, '#101010');
      if (pose === 'swim') g.clearRect(-1, cy, W, H);
      if (pose === 'eyes') {
        g.clearRect(-1, top + 1, W, H);
        g.clearRect(-1, -1, hx, H);
        g.clearRect(hx + 5, -1, len - hx - 7, H);
      }
    });
  return Object.assign(sides(['lie', 'step', 'gape', 'snap', 'swim', 'eyes'].map(frame)), { sink: thick + 3 });
}

// A javelina: a small, bristly brown desert pig with a pale collar, in the boar's frames.
export function buildJavelina() {
  const HIDE = '#6e4a32';
  const BRISTLE = '#3e2a1c';
  const BELLY = '#8a6448';
  const COLLAR = '#d8c8a8';
  const frame = (pose) =>
    sprite(19, 12, (g) => {
      g.translate(1, 1);
      const legs = {
        stand: [
          [3, 3],
          [5, 5],
          [10, 10],
          [12, 12],
        ],
        step: [
          [2, 4],
          [6, 5],
          [9, 11],
          [13, 12],
        ],
        root: [
          [3, 3],
          [5, 5],
          [10, 10],
          [12, 12],
        ],
        run: [
          [2, 0],
          [5, 3],
          [10, 13],
          [12, 15],
        ],
      }[pose];
      for (const [top, foot] of legs) {
        line(g, top, 7, foot, 9, BRISTLE);
        px(g, foot, 10, '#22160f');
      }
      ellipse(g, 7.5, 5, 6, 3.5, HIDE);
      ellipse(g, 7.5, 7, 4.5, 1, BELLY);
      for (let x = 3; x <= 11; x += 2) rect(g, x, 1 + (x % 4 === 1 ? 0 : 1), 1, 2, BRISTLE);
      px(g, 1, 4, HIDE);
      const dy = pose === 'root' ? 2 : pose === 'run' ? 1 : 0;
      poly(
        g,
        [
          [10, 2],
          [12, 2 + dy],
          [12, 8],
          [10, 8],
        ],
        COLLAR,
      );
      poly(
        g,
        [
          [12, 2 + dy],
          [15, 4 + dy],
          [16, 7 + dy],
          [12, 8],
        ],
        HIDE,
      );
      rect(g, 15, 5 + dy, 2, 2, '#9a7262');
      px(g, 16, 5 + dy, '#4a2418');
      px(g, 14, 7 + dy, '#f4ead8');
      px(g, 13, 4 + dy, '#10141c');
      poly(
        g,
        [
          [11, 3 + dy],
          [12, 0 + dy],
          [13, 3 + dy],
        ],
        BRISTLE,
      );
    });
  return sides(['stand', 'step', 'root', 'run'].map(frame));
}

// A desert scorpion facing right, in the snake's frames: two scuttling, tail reared to sting, and the sting.
export function buildScorpion() {
  const SHELL = '#b0702e';
  const DARK = '#6e3e18';
  const LIGHT = '#dca05a';
  const TAILS = {
    a: [
      [4, 7],
      [3, 5],
      [3, 3],
      [4, 1],
      [6, 1],
    ],
    b: [
      [4, 7],
      [3, 5],
      [3, 3],
      [4, 1],
      [6, 1],
    ],
    coil: [
      [4, 7],
      [3, 4],
      [4, 1],
      [6, -1],
      [8, -1],
    ],
    strike: [
      [4, 7],
      [5, 4],
      [8, 2],
      [11, 2],
      [13, 3],
    ],
  };
  const frame = (pose) =>
    sprite(20, 15, (g) => {
      g.translate(1, 3);
      for (let i = 0; i < 4; i++) {
        const x = 6 + i * 2;
        const kick = pose === 'b' ? (i % 2 ? 1 : -1) : pose === 'a' ? (i % 2 ? -1 : 1) : 0;
        line(g, x, 9, x - 1 + kick, 11, DARK);
      }
      ellipse(g, 9, 8.5, 4.5, 2, SHELL);
      for (const x of [6, 8, 10, 12]) px(g, x, 7, LIGHT);
      const up = pose === 'coil' || pose === 'strike' ? -2 : 0;
      line(g, 13, 9, 15, 8 + up, SHELL);
      rect(g, 15, 7 + up, 3, 1, SHELL);
      rect(g, 15, 9 + up, 2, 1, SHELL);
      px(g, 17, 9 + up, DARK);
      const tail = TAILS[pose];
      tail.forEach(([x, y], i) => {
        rect(g, x, y, 2, 2, SHELL);
        px(g, x, y + 1, DARK);
        if (i % 2) px(g, x + 1, y, LIGHT);
      });
      const [sx, sy] = tail[tail.length - 1];
      px(g, sx + 2, sy + 1, DARK);
      px(g, sx + 2, sy + 2, '#2a1a10');
      px(g, 13, 7, '#101010');
    });
  return sides(['a', 'b', 'coil', 'strike'].map(frame));
}

// Frames: standing, mid-waddle, and flat on its belly for sliding over the ice.
export function buildPenguin() {
  const BACK = '#1d2230';
  const BELLY = '#f4f6fa';
  const BEAK = '#f0a030';
  const stand = (step) =>
    sprite(12, 15, (g) => {
      g.translate(1, 0);
      rect(g, step ? 3 : 4, 13, 2, 1, BEAK);
      rect(g, step ? 7 : 6, 13, 2, 1, BEAK);
      ellipse(g, 5, 8.5, 4, 4.8, BACK);
      ellipse(g, 6.5, 9.5, 2.4, 3.6, BELLY);
      ellipse(g, 6, 3.5, 2.5, 2.4, BACK);
      px(g, 7, 3, '#ffffff');
      rect(g, 8, 4, 2, 1, BEAK);
      poly(
        g,
        step
          ? [
              [3, 6],
              [0, 9],
              [2, 10],
            ]
          : [
              [3, 6],
              [1, 10],
              [3, 11],
            ],
        BACK,
      );
    });
  const slide = sprite(19, 9, (g) => {
    g.translate(0, 1);
    rect(g, 0, 5, 2, 1, BEAK);
    rect(g, 1, 6, 2, 1, BEAK);
    ellipse(g, 9, 4.5, 6.5, 2.6, BACK);
    ellipse(g, 9.5, 6, 5.5, 1.2, BELLY);
    poly(
      g,
      [
        [8, 4],
        [5, 1],
        [7, 4],
      ],
      BACK,
    );
    ellipse(g, 15, 4, 2.3, 2.2, BACK);
    px(g, 16, 3, '#ffffff');
    rect(g, 17, 4, 2, 1, BEAK);
  });
  return sides([stand(false), stand(true), slide]);
}
