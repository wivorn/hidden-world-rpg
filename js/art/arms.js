// Arms, drawn apart from the body: each is a sleeve running from the shoulder through the elbow to the hand, in the
// sprite's own 16x24 pixels (facing right side on; left is mirrored). The body is drawn without them, and an arm is
// laid on in three goes so it sits right with it: its outline first, under the body, then the body, then the sleeve
// and hand on top (an arm behind the body goes in whole before it). So an arm beside the body or across it has no
// dark seam against it, only against the background, just as if it had been drawn into the sprite.
//
// Walking and running swing the arms from a phase that runs smoothly between the leg frames (walkArms); a tool or
// action draws its own arms where it needs the hands (layArmPath), bending at the elbow, and the others go on swinging.

import { PAL, ctx, px, rect, shade } from '../game.js';

/** @typedef {{ path: number[][], hand: number[], w?: number, back?: boolean, dim?: boolean, side?: string }} Arm */
// path: the sleeve, through these points with every pixel between; w: its width, 1 from in front or behind, 2 side
// on (the pixel to the right of each); hand: [x, y, w, h] in skin; back: behind the body; dim: the far arm, shaded;
// side: which arm it is ('left' or 'right' from in front or behind, as seen; 'near' or 'far' side on).

const OUTLINE = '#22160f';

// The sleeve's and hand's pixels of `arm`, mirrored for facing left.
function armPixels(arm, mirrored = false) {
  const w = arm.w || 1;
  const sleeve = [];
  const seen = new Set();
  const add = (list, x, y) => {
    const k = `${x},${y}`;
    if (seen.has(k)) return;
    seen.add(k);
    list.push([mirrored ? 15 - x : x, y]);
  };
  const pts = arm.path.map(([x, y]) => [Math.round(x), Math.round(y)]);
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1] || pts[i];
    // every pixel along the straight run to the next point
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(x0 + ((x1 - x0) * k) / (n || 1));
      const y = Math.round(y0 + ((y1 - y0) * k) / (n || 1));
      for (let j = 0; j < w; j++) add(sleeve, x + j, y);
    }
  }
  const hand = [];
  const [hx, hy, hw = w, hh = 1] = arm.hand.map(Math.round);
  for (let y = hy; y < hy + hh; y++) for (let x = hx; x < hx + hw; x++) hand.push([mirrored ? 15 - x : x, y]);
  return { sleeve, hand };
}

// Paints `arm` into `g` at (ox, oy), its sleeve in `sleeve` and the hand in `skin`.
export function paintArm(g, arm, sleeve, skin, ox = 0, oy = 0, mirrored = false) {
  const { sleeve: s, hand } = armPixels(arm, mirrored);
  const c = arm.dim ? shade(sleeve, -0.2) : sleeve;
  for (const [x, y] of s) px(g, ox + x, oy + y, c);
  for (const [x, y] of hand) px(g, ox + x, oy + y, skin);
}

// The outline round `arm`: the pixel each side of every one of its pixels, as the sprite's own outline goes.
export function outlineArm(g, arm, ox = 0, oy = 0, mirrored = false) {
  const { sleeve, hand } = armPixels(arm, mirrored);
  for (const [x, y] of [...sleeve, ...hand]) {
    rect(g, ox + x - 1, oy + y, 3, 1, OUTLINE);
    rect(g, ox + x, oy + y - 1, 1, 3, OUTLINE);
  }
}

// How far the body bobs in this frame: down a pixel on a walking stride, up one between running strides.
function bobOf(frame, run, carry) {
  const stride = frame === 1 || frame === 3;
  return run ? (stride || carry ? 0 : -1) : stride ? 1 : 0;
}

// The sleeve's colour: a coat's shadow, else the tunic's.
export const sleeveColour = (look) => (look.coat ? look.coat.dark : shade(look.tunic, -0.25));

// ---------- walking and standing ----------

// Where each arm's shoulder is, by facing: from in front or behind the two beside the body; side on the near one and
// the far one just behind it.
const SHOULDER_Y = 11;
// side on, the arm's two halves: the hand hangs at the belt
const SIDE_UPPER = 1.5;
const SIDE_FORE = 1.5;

// The arms swinging as the character walks or runs, from `phase` (0 to 1 over the four leg frames: the left leg
// steps up at a quarter, the right at three quarters). Standing still, phase 0, they hang at the sides.
/** @returns {Arm[]} */
export function walkArms(dir, phase, { run = false, moving = false, bw = 0, frame = 0, carry = false } = {}) {
  const b = bobOf(frame, run, carry);
  const s = moving ? Math.sin(phase * Math.PI * 2) : 0;
  if (dir === 'down' || dir === 'up') {
    // from in front the swing shows as the hand coming toward you (lower) or going back (higher), and a run pumps the
    // forward fist up across the chest
    const away = dir === 'up' ? -1 : 1;
    return [
      [3 - bw, 1, s],
      [12 + bw, -1, -s],
    ].map(([x, inward, swing]) => {
      const y = SHOULDER_Y + b;
      const side = inward > 0 ? 'left' : 'right';
      if (run && swing * away > 0.4)
        return {
          side,
          path: [
            [x, y - 1],
            [x, y],
            [x + inward, y],
          ],
          hand: [x + 2 * inward, y],
        };
      // swung back, the hand goes out behind the hip
      if (run && swing * away < -0.4)
        return {
          side,
          path: [
            [x, y],
            [x, y + 2],
            [x - inward, y + 3],
          ],
          hand: [x - inward, y + 4],
        };
      const reach = 3 + Math.round(swing * away);
      return {
        side,
        path: [
          [x, y],
          [x, y + reach - 1],
        ],
        hand: [x, y + reach],
      };
    });
  }
  // side on: the near arm swings ahead of the body as the far leg steps, bending at the elbow going forward; the far
  // arm swings the other way behind the body, shaded
  const lx = run ? 1 : 0;
  const swingArm = (sx, sw, back) => {
    const reach = run ? 1.1 : 0.6;
    const t = sw * reach;
    const sy = SHOULDER_Y + b;
    const ex = sx + Math.sin(t) * SIDE_UPPER;
    const ey = sy + Math.cos(t) * SIDE_UPPER;
    // the forearm lifts going forward, more running
    const tf = t + Math.max(0, t) * (run ? 1.6 : 0.8);
    const hx = ex + Math.sin(tf) * SIDE_FORE;
    const hy = ey + Math.cos(tf) * SIDE_FORE;
    return {
      side: back ? 'far' : 'near',
      path: [
        [sx, sy],
        [ex, ey],
        [hx, hy],
      ],
      hand: [hx, hy],
      w: back ? 1 : 2,
      back,
      dim: back,
    };
  };
  return [swingArm(6.5 + lx, -s, true), swingArm(7 + lx, s, false)];
}

// The arms drawn into a sprite as it's cached (js/art/characters.js): standing, a walking frame, running or
// carrying overhead; `pat` leaves off the near arm (the right from in front or behind), and `climb` both from behind.
/** @returns {Arm[]} */
export function spriteArms(dir, frame, { run = false, carry = false, climb = false, pat = false, bw = 0 } = {}) {
  const b = bobOf(frame, run, carry);
  const side = dir === 'left' || dir === 'right';
  if (carry) {
    // up past the head, so a slim build's arms stay out beside it
    if (side) {
      const lx = run ? 1 : 0;
      return [
        {
          path: [
            [7 + lx, 10 + b],
            [10 + lx, 10 + b],
            [10 + lx, 2 + b],
          ],
          hand: [10 + lx, 1 + b, 2, 1],
          w: 2,
        },
      ];
    }
    const cw = Math.max(0, bw);
    return [
      {
        path: [
          [3 - cw, 2 + b],
          [3 - cw, 11 + b],
        ],
        hand: [3 - cw, 1 + b, 2, 1],
      },
      {
        path: [
          [12 + cw, 2 + b],
          [12 + cw, 11 + b],
        ],
        hand: [11 + cw, 1 + b, 2, 1],
      },
    ];
  }
  if (climb && !side) return [];
  // the phase each leg frame stands for
  const phase = [0, 0.25, 0.5, 0.75][frame] ?? 0;
  const arms = walkArms(dir, phase, { run, moving: run || frame === 1 || frame === 3, bw, frame });
  if (!pat) return arms;
  // patting: the near arm is drawn reaching out instead
  return side ? arms.filter((a) => a.back) : arms.slice(0, 1);
}

// ---------- arms a tool or action puts somewhere ----------

// The body the arms are being laid on while it's drawn (drawBody in js/render.js): its picture, where it went and the
// transform it went with, so an arm drawn after it, however the tool has turned the canvas, keeps its outline off it.
/** @type {{ spr: HTMLCanvasElement, x: number, y: number, inv: DOMMatrix, mask: Uint8Array } | null} */
let body = null;
const masks = new WeakMap();
function maskOf(spr) {
  let m = masks.get(spr);
  if (m) return m;
  const d = spr.getContext('2d').getImageData(0, 0, spr.width, spr.height).data;
  m = new Uint8Array(spr.width * spr.height);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 0 ? 1 : 0;
  masks.set(spr, m);
  return m;
}

export function onBody(spr, x, y) {
  body = { spr, x, y, inv: ctx.getTransform().invertSelf(), mask: maskOf(spr) };
}

export function offBody() {
  body = null;
}

// Whether the pixel at (x, y), as the canvas is turned now, lies on the body.
function onTheBody(x, y) {
  if (!body) return false;
  const p = body.inv.multiply(ctx.getTransform()).transformPoint(new DOMPoint(x + 0.5, y + 0.5));
  const qx = Math.floor(p.x - body.x);
  const qy = Math.floor(p.y - body.y);
  const { width: w, height: h } = body.spr;
  return qx >= 0 && qy >= 0 && qx < w && qy < h && !!body.mask[qy * w + qx];
}

// An arm through `points` (shoulder, maybe elbow, hand), drawn on the canvas as a tool has it: two pixels thick side
// on and one from in front or behind, like the arms on the body. Given only the shoulder and the hand, and the hand
// nearer than the arm is long, it bends at the elbow, which drops below the straight way. The outline goes round it
// except where it lies on the body, so it sits on the body like the body's own arms.
export function layArmPath(e, points, sleeve = sleeveColour(e.look), hand = true) {
  const side = e.dir === 'left' || e.dir === 'right';
  const t = side ? 2 : 1;
  let pts = points.map(([x, y]) => [Math.round(x), Math.round(y)]);
  if (pts.length === 2) pts = withElbow(pts, side ? 4 : 3.5);
  /** @type {Map<string, string>} */
  const cells = new Map();
  const o = Math.floor(t / 2);
  const stamp = (x, y, c, n = t) => {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) cells.set(`${x - o + i},${y - o + j}`, c);
  };
  for (let k = 0; k + 1 < pts.length; k++) {
    const [[x0, y0], [x1, y1]] = [pts[k], pts[k + 1]];
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= n; s++)
      stamp(Math.round(x0 + ((x1 - x0) * s) / n), Math.round(y0 + ((y1 - y0) * s) / n), sleeve);
  }
  if (hand) {
    const [hx, hy] = pts[pts.length - 1];
    const skin = e.look?.skin || PAL.skin;
    for (let j = -1; j < 1; j++) for (let i = -1; i < (side ? 1 : 0); i++) cells.set(`${hx + i},${hy + j}`, skin);
  }
  const ring = new Set();
  for (const k of cells.keys()) {
    const [x, y] = k.split(',').map(Number);
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const n = `${x + dx},${y + dy}`;
      if (!cells.has(n) && !onTheBody(x + dx, y + dy)) ring.add(n);
    }
  }
  for (const k of ring) {
    const [x, y] = k.split(',').map(Number);
    px(ctx, x, y, OUTLINE);
  }
  for (const [k, c] of cells) {
    const [x, y] = k.split(',').map(Number);
    px(ctx, x, y, c);
  }
}

// Shoulder to hand with an elbow put in, when the hand is nearer than an arm `length` long would reach: the elbow
// drops, so the arm folds down rather than up.
function withElbow([[sx, sy], [hx, hy]], length) {
  const d = Math.hypot(hx - sx, hy - sy);
  if (d >= length - 0.5)
    return [
      [sx, sy],
      [hx, hy],
    ];
  const half = length / 2;
  const [ux, uy] = [(hx - sx) / (d || 1), (hy - sy) / (d || 1)];
  const out = Math.sqrt(Math.max(0, half * half - (d / 2) * (d / 2)));
  const [mx, my] = [(sx + hx) / 2, (sy + hy) / 2];
  // of the two ways the elbow could go, the lower
  const [a, b] = [
    [mx - uy * out, my + ux * out],
    [mx + uy * out, my - ux * out],
  ];
  return [[sx, sy], a[1] >= b[1] ? a : b, [hx, hy]];
}

// Which of the body's arms a tool or action has, so the rest go on swinging: side on the near one; from in front or
// behind the right, or both for a two-handed hold.
export function armsTaken(e, both) {
  if (e.dir === 'left' || e.dir === 'right') return ['near'];
  return both ? ['left', 'right'] : ['right'];
}
