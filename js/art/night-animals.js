// Night animals (hedgehogs, badgers, wolves, owls, bats), and the vine tree, meat, the pickaxe, string and iron,
// ores, the dog, and tools held out in front.

import { PAL, ellipse, hash, line, mirror, poly, px, rect, shade, sides, sprite } from '../game.js';

// Frames: snuffling along, mid-step, curled up in a ball of spines.
export function buildHedgehog() {
  const SPINE = '#6a5440';
  const TIP = '#cbb89a';
  const FACE = '#c9a47a';
  const DARK = '#2e2018';
  const frame = (pose) =>
    sprite(16, 11, (g) => {
      g.translate(1, 1);
      if (pose === 'curl') {
        ellipse(g, 7, 5, 5, 4, SPINE);
        for (let i = 0; i < 14; i++) px(g, 3 + hash(i, 1, 31) * 9, 1 + hash(i, 2, 31) * 7, TIP);
        px(g, 11, 6, FACE);
        return;
      }
      const st = pose === 'step' ? 1 : 0;
      rect(g, 3 + st, 8, 1, 1, DARK);
      rect(g, 9 - st, 8, 1, 1, DARK);
      ellipse(g, 6, 5, 5.5, 3.5, SPINE);
      for (let x = 1; x <= 10; x++) px(g, x, 2 - (x % 2) + (x < 3 || x > 9 ? 1 : 0), SPINE);
      for (let i = 0; i < 10; i++) px(g, 2 + hash(i, 1, 37) * 8, 2 + hash(i, 2, 37) * 4, TIP);
      poly(
        g,
        [
          [10, 4],
          [14, 6.5],
          [10, 8],
        ],
        FACE,
      );
      px(g, 14, 6, DARK);
      px(g, 11, 5, DARK);
    });
  return sides(['stand', 'step', 'curl'].map(frame));
}

// Frames: standing, mid-step, digging nose-down, running.
export function buildBadger() {
  const COAT = '#8b8b90';
  const BACK = '#a6a6ac';
  const DARK = '#34343a';
  const WHITE = '#f2f2f2';
  const frame = (pose) =>
    sprite(23, 13, (g) => {
      g.translate(1, 1);
      const feet = { stand: [3, 6, 13, 15], step: [2, 7, 14, 14], dig: [3, 6, 13, 15], run: [0, 4, 16, 19] }[pose];
      [3, 6, 13, 15].forEach((x, i) => line(g, x, 7, feet[i], 10, DARK, 2));
      ellipse(g, 9, 6, 8, 3.5, COAT);
      rect(g, 3, 3, 11, 1, BACK);
      ellipse(g, 9, 8.5, 6, 1, DARK);
      px(g, 0, 5, COAT);
      const dy = pose === 'dig' ? 3 : 0;
      poly(
        g,
        [
          [15, 3 + dy],
          [21, 6 + dy],
          [20, 8 + dy],
          [15, 9],
        ],
        WHITE,
      );
      line(g, 16, 4 + dy, 20, 7 + dy, DARK);
      px(g, 21, 7 + dy, DARK);
      px(g, 15, 3 + dy, DARK);
      if (pose === 'dig')
        for (const [x, y] of [
          [20, 11],
          [22, 10],
        ])
          px(g, x, y, '#7a5a3a');
    });
  return sides(['stand', 'step', 'dig', 'run'].map(frame));
}

// Frames: standing, mid-step, sitting, running, and sitting with its muzzle raised in a howl.
export function buildWolf() {
  const FUR = '#7c8088';
  const LIGHT = '#c8ccd2';
  const DARK = '#474b53';
  const frame = (pose) =>
    sprite(29, 23, (g) => {
      g.translate(1, 5);
      const sit = pose === 'sit' || pose === 'howl';
      const run = pose === 'run';
      const legs = {
        stand: [
          [7, 11, 7, 16],
          [10, 11, 10, 16],
          [17, 11, 17, 16],
          [20, 11, 20, 16],
        ],
        step: [
          [7, 11, 5, 16],
          [10, 11, 11, 16],
          [17, 11, 15, 16],
          [20, 11, 22, 16],
        ],
        sit: [
          [17, 9, 17, 16],
          [19, 9, 19, 16],
        ],
        run: [
          [7, 10, 2, 13],
          [10, 11, 6, 14],
          [17, 10, 22, 13],
          [20, 11, 25, 14],
        ],
      }[sit ? 'sit' : pose];
      for (const [x0, y0, x1, y1] of legs) line(g, x0, y0, x1, y1, DARK, 2);
      if (sit) {
        poly(
          g,
          [
            [8, 16],
            [2, 14],
            [1, 16],
            [10, 16],
          ],
          FUR,
        );
        ellipse(g, 12, 12, 5, 4, FUR);
        poly(
          g,
          [
            [13, 8],
            [17, 2],
            [21, 4],
            [20, 13],
          ],
          FUR,
        );
        ellipse(g, 18.5, 9, 1.5, 2.5, LIGHT);
      } else {
        poly(
          g,
          [
            [7, 8],
            [1, run ? 7 : 4],
            [0, run ? 9 : 7],
            [4, 10],
          ],
          FUR,
        );
        px(g, 1, run ? 8 : 5, LIGHT);
        ellipse(g, 13, 9, 7.5, 3.5, FUR);
        ellipse(g, 13, 11.5, 5, 1, LIGHT);
        rect(g, 8, 6, 9, 1, DARK);
      }
      if (pose === 'howl') {
        const [hx, hy] = [19, 1];
        ellipse(g, hx, hy, 3, 2.5, FUR);
        poly(
          g,
          [
            [hx, hy - 1],
            [hx + 3, hy - 6],
            [hx + 5, hy - 5],
            [hx + 3, hy + 1],
          ],
          FUR,
        );
        px(g, hx + 4, hy - 6, '#10141c');
        poly(
          g,
          [
            [hx - 3, hy],
            [hx - 3, hy - 4],
            [hx - 1, hy - 1],
          ],
          FUR,
        );
        px(g, hx, hy - 1, '#10141c');
        return;
      }
      const [hx, hy] = sit ? [19, 2] : [21, run ? 7 : 6];
      ellipse(g, hx, hy, 3, 2.5, FUR);
      poly(
        g,
        [
          [hx + 1, hy - 1],
          [hx + 6, hy + 1],
          [hx + 5, hy + 2],
          [hx + 1, hy + 2.5],
        ],
        FUR,
      );
      px(g, hx + 6, hy + 1, '#10141c');
      px(g, hx + 1, hy, '#f0d040');
      px(g, hx - 1, hy + 1.5, LIGHT);
      poly(
        g,
        [
          [hx - 2, hy - 1],
          [hx - 1.5, hy - 5],
          [hx, hy - 1],
        ],
        FUR,
      );
      poly(
        g,
        [
          [hx, hy - 1],
          [hx + 1, hy - 5],
          [hx + 1.5, hy - 1],
        ],
        FUR,
      );
    });
  return sides(['stand', 'step', 'sit', 'run', 'howl'].map(frame));
}

// Frames: perched, blinking, and two wingbeats in flight.
export function buildOwl() {
  const FEATHER = '#8a6a44';
  const LIGHT = '#dccaa6';
  const DARK = '#4a3624';
  const EYE = '#f4c430';
  const BEAK = '#c8a040';
  const perched = (blink) =>
    sprite(12, 15, (g) => {
      g.translate(1, 1);
      ellipse(g, 5, 8, 4, 5, FEATHER);
      ellipse(g, 5, 9, 2.5, 3.5, LIGHT);
      for (const [x, y] of [
        [4, 8],
        [6, 10],
        [4, 11],
      ])
        px(g, x, y, DARK);
      ellipse(g, 5, 3, 3.5, 3, FEATHER);
      px(g, 2, 0, DARK);
      px(g, 8, 0, DARK);
      rect(g, 3, 2, 5, 2, LIGHT);
      if (blink) rect(g, 3, 3, 5, 1, DARK);
      else
        for (const x of [3.5, 6.5]) {
          px(g, x, 2, EYE);
          px(g, x, 3, DARK);
        }
      px(g, 5, 4, BEAK);
      px(g, 4, 13, BEAK);
      px(g, 6, 13, BEAK);
    });
  const flying = (up) =>
    sprite(22, 13, (g) => {
      g.translate(1, 1);
      const wing = up
        ? [
            [9, 5],
            [0, 0],
            [2, 4],
            [1, 6],
            [9, 8],
          ]
        : [
            [9, 5],
            [0, 9],
            [3, 9],
            [2, 11],
            [9, 8],
          ];
      poly(g, wing, DARK);
      poly(
        g,
        wing.map(([x, y]) => [20 - x, y]),
        DARK,
      );
      ellipse(g, 10, 6, 3, 4, FEATHER);
      ellipse(g, 10, 7, 2, 2.5, LIGHT);
      ellipse(g, 12, 3, 2.5, 2.2, FEATHER);
      px(g, 13, 3, EYE);
      px(g, 14, 4, BEAK);
    });
  return sides([perched(false), perched(true), flying(true), flying(false)]);
}

// Frames: wings up, wings down.
export function buildBat() {
  const WING = '#3a2e40';
  const BODY = '#5c4858';
  const frame = (up) =>
    sprite(16, 10, (g) => {
      g.translate(1, 1);
      const wing = up
        ? [
            [6, 4],
            [0, 0],
            [2, 3],
            [1, 5],
            [6, 6],
          ]
        : [
            [6, 4],
            [0, 7],
            [3, 6],
            [2, 8],
            [6, 6],
          ];
      poly(g, wing, WING);
      poly(
        g,
        wing.map(([x, y]) => [13 - x, y]),
        WING,
      );
      ellipse(g, 7, 4, 2, 2.5, BODY);
      px(g, 6, 1, BODY);
      px(g, 8, 1, BODY);
      px(g, 8, 3, '#ff8a8a');
    });
  return sides([frame(true), frame(false)]);
}

// A squat, vine-hung jungle tree, too tangled to chop; packed in rows they make the walls of the jungle maze.
export function buildVineTree(seed) {
  return sprite(30, 40, (g) => {
    rect(g, 12, 22, 6, 17, '#5a4026');
    rect(g, 13, 22, 2, 17, '#7a5a34');
    for (const [x, y, rx, ry] of [
      [15, 12, 13, 9],
      [7, 18, 7, 6],
      [23, 18, 7, 6],
      [15, 22, 10, 5],
    ])
      ellipse(g, x, y + 1, rx, ry, PAL.jungleDark);
    for (const [x, y, rx, ry] of [
      [15, 12, 13, 9],
      [7, 18, 7, 6],
      [23, 18, 7, 6],
      [15, 22, 10, 5],
    ])
      ellipse(g, x, y, rx, ry - 1, PAL.jungle);
    ellipse(g, 11, 8, 6, 3, PAL.jungleLight);
    for (let i = 0; i < 6; i++) {
      const x = 4 + Math.floor(hash(i, seed, 71) * 22);
      const len = 5 + Math.floor(hash(i, seed, 72) * 9);
      for (let y = 20; y < 20 + len; y++) px(g, x + (y % 4 === 0 ? 1 : 0), y, '#3f8f3a');
    }
    if (seed % 3 === 0)
      for (const [x, y] of [
        [9, 14],
        [21, 10],
      ]) {
        px(g, x, y, '#ff5a6a');
        px(g, x + 1, y, '#ffd0d6');
      }
  });
}

export function buildMeat(cooked) {
  const [flesh, light, dark] = cooked ? ['#9a4a1e', '#d8823a', '#6a2e12'] : ['#c84a3a', '#f4c8b8', '#8a2a22'];
  return sprite(14, 11, (g) => {
    ellipse(g, 5, 5, 4.5, 3.5, flesh);
    ellipse(g, 4, 4, 2.5, 1.5, light);
    rect(g, 2, 7, 5, 1, dark);
    rect(g, 9, 5, 3, 2, '#f4ead8');
    ellipse(g, 12, 4.5, 1.2, 1.2, '#f4ead8');
    ellipse(g, 12, 7, 1.2, 1.2, '#f4ead8');
    if (cooked)
      for (const [x, y] of [
        [3, 3],
        [6, 5],
        [4, 6],
      ])
        px(g, x, y, '#fff0c0');
  });
}

export function buildPickaxe() {
  return sprite(15, 15, (g) => {
    line(g, 2, 13, 10, 5, PAL.woodLight, 2);
    line(g, 3, 13, 10, 6, PAL.wood);
    line(g, 4, 2, 9, 4, '#8b8b94', 2);
    line(g, 10, 4, 13, 10, '#8b8b94', 2);
    px(g, 4, 2, '#c9ccd4');
    px(g, 13, 11, '#c9ccd4');
    rect(g, 9, 4, 2, 2, '#56565e');
  });
}

// A spool wound with string, plain or dyed `yarn`.
export function buildString(yarn = '#e8dcc0') {
  const plain = yarn === '#e8dcc0';
  return sprite(14, 14, (g) => {
    rect(g, 2, 1, 9, 2, PAL.wood);
    rect(g, 2, 11, 9, 2, PAL.wood);
    rect(g, 2, 1, 9, 1, PAL.woodLight);
    rect(g, 3, 3, 7, 8, yarn);
    for (let y = 4; y <= 10; y += 2) line(g, 3, y, 9, y - 1, plain ? '#b8a888' : shade(yarn, -0.25));
    rect(g, 4, 3, 1, 8, plain ? '#fff8e8' : shade(yarn, 0.35));
    line(g, 10, 6, 12, 9, yarn);
    line(g, 12, 9, 11, 12, yarn);
  });
}

export function buildIron() {
  return sprite(13, 9, (g) => {
    poly(
      g,
      [
        [3, 1],
        [10, 1],
        [12, 7],
        [1, 7],
      ],
      '#7a7f8c',
    );
    rect(g, 3, 1, 7, 1, '#c9ccd4');
    rect(g, 2, 3, 9, 1, '#9aa0ac');
    rect(g, 1, 7, 12, 1, '#4a4d58');
    px(g, 5, 2, '#e8eaf0');
  });
}

// Rock colours (base, light, shade, edge, rubble) and vein colours (vein, glint, nugget) for each kind of ore.
const ORE_KINDS = {
  iron: {
    rock: ['#4e444a', '#6a5e64', '#5a4e54', '#84767c', '#2e282c', '#3e3a40', '#5e5860'],
    vein: ['#b0603a', '#e8964e', '#f4c890', '#8a4a2e'],
  },
  gold: {
    rock: ['#3a4252', '#525c70', '#454e60', '#6e7a90', '#232a36', '#323a48', '#4a5468'],
    vein: ['#c8922a', '#f2c94a', '#fff0a0', '#a87a1a'],
  },
};

// A lump of rock shot through with veins of ore.
export function buildOre(spent, kind = 'iron') {
  const [base, light, mid, top, edge, rubble, rubbleLight] = ORE_KINDS[kind].rock;
  const [vein, glint, nugget, dull] = ORE_KINDS[kind].vein;
  return sprite(24, 16, (g) => {
    if (spent) {
      for (const [x, y, r] of [
        [6, 12, 3],
        [12, 13, 4],
        [18, 12, 3],
        [9, 10, 2],
        [15, 10, 2],
      ])
        ellipse(g, x, y, r, r * 0.6, rubble);
      for (const [x, y] of [
        [6, 11],
        [12, 12],
        [17, 11],
      ])
        px(g, x, y, rubbleLight);
      px(g, 10, 13, dull);
      return;
    }
    ellipse(g, 12, 9.5, 10.5, 6, base);
    ellipse(g, 10, 7.5, 7.5, 4.5, light);
    ellipse(g, 15, 10, 6, 3.5, mid);
    rect(g, 6, 3, 6, 1, top);
    rect(g, 3, 14, 18, 1, edge);
    line(g, 4, 10, 9, 5, vein, 2);
    line(g, 9, 5, 13, 8, vein, 2);
    line(g, 12, 12, 19, 8, vein, 2);
    for (const [x, y] of [
      [5, 9],
      [10, 5],
      [13, 7],
      [16, 9],
      [18, 8],
      [13, 11],
    ])
      px(g, x, y, glint);
    for (const [x, y] of [
      [7, 7],
      [12, 6],
      [15, 10],
    ])
      rect(g, x, y, 2, 2, nugget);
    for (const [x, y] of [
      [7, 7],
      [12, 6],
      [17, 9],
    ])
      px(g, x, y, '#ffffff');
  });
}

const DOG = { fur: '#c8955a', dark: '#9a6a3a', light: '#ecd2a4', ear: '#7a4a28', nose: '#22160f' };

// Facing right: two trotting frames, then two sitting frames with the tail swishing.
export function buildDog() {
  const head = (g, x, y) => {
    rect(g, x, y, 5, 5, DOG.fur);
    rect(g, x + 4, y + 2, 3, 3, DOG.light);
    px(g, x + 6, y + 2, DOG.nose);
    px(g, x + 2, y + 1, DOG.nose);
    rect(g, x, y, 2, 4, DOG.ear);
    rect(g, x, y + 5, 3, 1, PAL.red);
  };
  const walk = (f) =>
    sprite(18, 13, (g) => {
      line(g, f ? 1 : 2, f ? 4 : 2, 4, 5, DOG.fur);
      rect(g, f ? 7 : 6, 9, 1, 2, DOG.dark);
      rect(g, f ? 10 : 12, 9, 1, 2, DOG.dark);
      rect(g, 4, 5, 9, 4, DOG.fur);
      rect(g, 5, 8, 7, 1, DOG.light);
      rect(g, f ? 4 : 5, 9, 2, 3, DOG.fur);
      rect(g, f ? 12 : 11, 9, 2, 3, DOG.fur);
      head(g, 11, 1);
    });
  const sit = (f) =>
    sprite(18, 13, (g) => {
      line(g, 1, f ? 12 : 9, 4, 11, DOG.fur);
      ellipse(g, 7, 9.5, 3.5, 2.5, DOG.fur);
      rect(g, 9, 5, 4, 6, DOG.fur);
      rect(g, 10, 6, 2, 4, DOG.light);
      rect(g, 4, 11, 4, 1, DOG.dark);
      rect(g, 11, 9, 2, 3, DOG.fur);
      head(g, 10, 0);
    });
  const right = [walk(0), walk(1), sit(0), sit(1)];
  return { right, left: right.map(mirror) };
}

// Front view, paws dangling, for carrying overhead.
export function buildDogHeld() {
  return sprite(12, 13, (g) => {
    rect(g, 1, 1, 2, 5, DOG.ear);
    rect(g, 9, 1, 2, 5, DOG.ear);
    rect(g, 3, 0, 6, 6, DOG.fur);
    rect(g, 4, 3, 4, 3, DOG.light);
    rect(g, 5, 3, 2, 1, DOG.nose);
    px(g, 4, 2, DOG.nose);
    px(g, 7, 2, DOG.nose);
    rect(g, 3, 6, 6, 1, PAL.red);
    rect(g, 3, 7, 6, 4, DOG.fur);
    rect(g, 5, 7, 2, 3, DOG.light);
    rect(g, 3, 11, 2, 2, DOG.fur);
    rect(g, 7, 11, 2, 2, DOG.fur);
  });
}

// Upright versions of the tools for swinging; the grip sits 2px above the bottom.
export function buildHeldPickaxe() {
  const c = sprite(14, 15, (g) => {
    rect(g, 6, 3, 2, 11, PAL.woodLight);
    rect(g, 7, 3, 1, 11, PAL.wood);
    line(g, 1, 4, 4, 1, '#8b8b94', 2);
    rect(g, 4, 1, 6, 2, '#8b8b94');
    line(g, 10, 1, 13, 4, '#8b8b94', 2);
    px(g, 1, 5, '#c9ccd4');
    px(g, 13, 5, '#c9ccd4');
    rect(g, 6, 1, 2, 3, '#56565e');
  });
  c.hx = 7;
  return c;
}

// Swung toward or away from the camera the pickaxe head is seen end-on: its two points stand in line with the
// handle, one above where it meets the head and one below.
export function buildPickaxeFront() {
  return sprite(8, 17, (g) => {
    rect(g, 3, 6, 2, 10, PAL.woodLight);
    rect(g, 4, 6, 1, 10, PAL.wood);
    rect(g, 3, 1, 2, 9, '#8b8b94');
    rect(g, 4, 1, 1, 9, '#56565e');
    rect(g, 2, 4, 4, 3, '#8b8b94');
    rect(g, 5, 4, 1, 3, '#56565e');
    rect(g, 2, 4, 4, 1, '#a4a6ae');
    px(g, 3, 0, '#c9ccd4');
    px(g, 3, 10, '#c9ccd4');
  });
}

// Swung toward or away from the camera the axe head is seen edge-on, its edge in line with the handle.
export function buildAxeFront() {
  return sprite(8, 15, (g) => {
    rect(g, 3, 4, 2, 10, PAL.woodLight);
    rect(g, 4, 4, 1, 10, PAL.wood);
    rect(g, 2, 2, 4, 3, '#8b8b94');
    rect(g, 5, 2, 1, 3, '#56565e');
    rect(g, 2, 4, 4, 1, '#56565e');
    rect(g, 3, 0, 2, 2, '#c9ccd4');
    px(g, 3, 0, '#e8eaf0');
  });
}
