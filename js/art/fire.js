// Cellular pixel-art fire renderer and material-specific burning profiles: each kind of ground, prop or item burns
// with its own palette, flame height, cooling speed, smoke colour and glow, driven by crisp integer-pixel heat buffers
// that step with their own PRNG so they never perturb gameplay randomness.

import { COOKS, T, defineFeature, isString, kindOf, makeCanvas, state, usualGround } from '../game.js';

/**
 * Material burning profiles:
 *   pal       4-stop colour ramp from outer ember edge to brightest core
 *   w, h      base flame footprint in logical pixels (scaled by intensity & caller scale)
 *   cool      cellular cooling rate per tick (lower = taller, livelier tongues)
 *   smoke     tint for rising smoke particles
 *   sparkCol  tint for rising embers
 *   glow      RGB triplet for additive warm bounce light
 *   metal     true for incandescent heat-glow without flames (iron, gold, silver)
 */
export const FIRE_STYLES = {
  grass: {
    pal: ['#a82c12', '#e85b18', '#ff9e2c', '#ffe46a'],
    w: 11,
    h: 17,
    cool: 0.082,
    smoke: '#8c9096',
    sparkCol: '#ffb840',
    glow: '255,130,38',
  },
  hay: {
    pal: ['#cc3e12', '#ff821e', '#ffd44a', '#fff9c4'],
    w: 13,
    h: 24,
    cool: 0.058,
    smoke: '#cfc2a6',
    sparkCol: '#ffe878',
    glow: '255,175,55',
  },
  jungle: {
    pal: ['#7e1c0e', '#c94316', '#f28222', '#ffcb52'],
    w: 12,
    h: 19,
    cool: 0.075,
    smoke: '#485046',
    sparkCol: '#ff8a2a',
    glow: '235,96,30',
  },
  field: {
    pal: ['#c83c12', '#ff8420', '#ffd44a', '#fff4a8'],
    w: 12,
    h: 20,
    cool: 0.068,
    smoke: '#c0b296',
    sparkCol: '#ffe066',
    glow: '255,160,48',
  },
  wood: {
    pal: ['#7d1b0e', '#d94516', '#ff8e24', '#ffd858'],
    w: 12,
    h: 20,
    cool: 0.07,
    smoke: '#585450',
    sparkCol: '#ff9630',
    glow: '255,112,32',
  },
  foliage: {
    pal: ['#9a2410', '#e85218', '#ffa22a', '#ffe870'],
    w: 13,
    h: 22,
    cool: 0.064,
    smoke: '#4a4d46',
    sparkCol: '#ffa836',
    glow: '255,126,38',
  },
  wool: {
    pal: ['#d84814', '#ff9624', '#ffe46a', '#fff9d4'],
    w: 12,
    h: 21,
    cool: 0.062,
    smoke: '#c8c4bc',
    sparkCol: '#ffe878',
    glow: '255,170,60',
  },
  roast: {
    pal: ['#c84618', '#ff8a28', '#ffda66', '#fff2b0'],
    w: 8,
    h: 11,
    cool: 0.095,
    smoke: '#eceae4',
    sparkCol: '#ffb84a',
    glow: '255,150,55',
  },
  hotMetal: {
    pal: ['#8a1408', '#e63c10', '#ff9824', '#fff0a0'],
    w: 0,
    h: 0,
    cool: 0.1,
    smoke: '#bbb',
    sparkCol: '#ffd866',
    glow: '255,95,28',
    metal: true,
  },
  magic: {
    pal: ['#4e1ea8', '#9838e8', '#42d8ff', '#eefcff'],
    w: 12,
    h: 22,
    cool: 0.064,
    smoke: '#765aa6',
    sparkCol: '#8ef0ff',
    glow: '160,92,255',
  },
};

const METAL_ITEMS = new Set(['iron', 'gold', 'silver', 'goldCoin']);
export const isMetalItem = (id) => METAL_ITEMS.has(id);

export function terrainFireStyle(tileIdx) {
  if (tileIdx === undefined || tileIdx < 0) return 'grass';
  const t = usualGround(tileIdx);
  if (t === T.HAY) return 'hay';
  if (t === T.JUNGLE) return 'jungle';
  if (t === T.FIELD) return 'field';
  if (t === T.WOOD) return 'wood';
  return 'grass';
}

export function thingFireStyle(o) {
  const k = kindOf(o);
  if (k === 'log' || k === 'deadwood' || k === 'fence' || k === 'barrel') return 'wood';
  if (k === 'reeds' || k === 'scarecrow') return 'wool';
  if (k === 'bramble') return 'grass';
  return 'foliage';
}

export function itemFireStyle(id) {
  if (isMetalItem(id)) return 'hotMetal';
  if (id === 'wool' || id === 'rope' || isString(id)) return 'wool';
  if (COOKS[id]) return 'roast';
  return 'wood';
}

// ---------- cellular pixel-fire heat buffers ----------

const CELL_W = 18;
const CELL_H = 22;
const CELL_RATE = 1 / 24;

function parseHex(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

class CellularFire {
  constructor(palHex, cool, seed) {
    this.stops = palHex.map(parseHex);
    this.cool = cool;
    this.rng = seed >>> 0 || 1;
    this.heat = new Float32Array(CELL_W * CELL_H);
    this.canvas = makeCanvas(CELL_W, CELL_H);
    this.ctx = this.canvas.getContext('2d');
    this.img = this.ctx.createImageData(CELL_W, CELL_H);
    // warm up so the very first drawn frame already has a full flame silhouette
    for (let i = 0; i < 18; i++) this.step(0.15);
  }

  next() {
    this.rng = (Math.imul(this.rng, 1664525) + 1013904223) >>> 0;
    return this.rng / 4294967296;
  }

  step(wind) {
    const { heat, cool } = this;
    const x0 = Math.floor(CELL_W * 0.14);
    const x1 = Math.ceil(CELL_W * 0.86);
    const mid = CELL_W * 0.5;
    const half = (x1 - x0) * 0.5;
    for (let x = x0; x < x1; x++) {
      const edge = 1 - Math.abs((x - mid) / half);
      const v = (0.55 + 0.45 * edge) * (0.65 + 0.5 * this.next());
      heat[(CELL_H - 1) * CELL_W + x] = v > 1.2 ? 1.2 : v;
    }
    for (let y = 0; y < CELL_H - 1; y++) {
      for (let x = 0; x < CELL_W; x++) {
        const drift = Math.round(-wind * 0.8 + (this.next() - 0.5) * 1.4);
        const sx = x + drift < 0 ? 0 : x + drift >= CELL_W ? CELL_W - 1 : x + drift;
        const below = heat[(y + 1) * CELL_W + sx];
        const next = below - cool * (0.6 + this.next() * 0.9);
        heat[y * CELL_W + x] = next > 0 ? next : 0;
      }
    }
    for (let x = 0; x < CELL_W; x++) heat[(CELL_H - 1) * CELL_W + x] *= 0.72;

    const data = this.img.data;
    const stops = this.stops;
    for (let i = 0; i < CELL_W * CELL_H; i++) {
      const v = heat[i];
      const o = i * 4;
      if (v < 0.14) {
        data[o + 3] = 0;
        continue;
      }
      const idx = Math.min(stops.length - 1, Math.floor(((v - 0.14) / 0.82) * stops.length));
      const [r, g, b] = stops[idx];
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = b;
      data[o + 3] = v < 0.22 ? 185 : 255;
    }
    this.ctx.putImageData(this.img, 0, 0);
  }
}

// Two independent cellular stamps per fire profile, stepped lazily only while visible/used.
const stamps = new Map();
const usedRecently = new Set();
let stepAccum = 0;

function getStamp(styleKey, variant) {
  let pair = stamps.get(styleKey);
  if (!pair) {
    const st = FIRE_STYLES[styleKey] || FIRE_STYLES.grass;
    let h = 2166136261;
    for (let i = 0; i < styleKey.length; i++) h = Math.imul(h ^ styleKey.charCodeAt(i), 16777619);
    pair = [new CellularFire(st.pal, st.cool, h ^ 0x51a7), new CellularFire(st.pal, st.cool, h ^ 0x9e3779b9)];
    stamps.set(styleKey, pair);
  }
  usedRecently.add(styleKey);
  return pair[variant & 1];
}

// Draws a crisp integer-snapped cellular pixel flame standing on (x, y) in screen coordinates.
export function drawCellularFlame(g, x, y, k, seed = 0, styleKey = 'grass', scale = 1) {
  const st = FIRE_STYLES[styleKey] || FIRE_STYLES.grass;
  if (st.metal || k <= 0.04) return;
  const clamped = Math.min(1.4, k);
  const variant = Math.floor(Math.abs(seed * 7.3)) & 1;
  const flip = (Math.floor(Math.abs(seed * 13.7)) & 1) === 1;
  const cf = getStamp(styleKey, variant);
  const cw = Math.max(5, Math.round(st.w * scale * (0.68 + 0.36 * clamped)));
  const ch = Math.max(6, Math.round(st.h * scale * (0.55 + 0.55 * clamped)));
  const ox = Math.round(Math.sin(state.time * 6 + seed) * 0.7);
  const dx = Math.round(x - cw / 2) + ox;
  const dy = Math.round(y - ch + 2);
  const prevSmooth = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = false;
  if (flip) {
    g.save();
    g.translate(dx + cw, dy);
    g.scale(-1, 1);
    g.drawImage(cf.canvas, 0, 0, cw, ch);
    g.restore();
  } else {
    g.drawImage(cf.canvas, dx, dy, cw, ch);
  }
  g.imageSmoothingEnabled = prevSmooth;
}

// Cached incandescent orange-red silhouette for glowing hot metal and freshly roasted food.
const hotTintImgs = new WeakMap();
function hotTintImg(img) {
  let c = hotTintImgs.get(img);
  if (c) return c;
  c = makeCanvas(img.width, img.height);
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = '#ff6818';
  g.fillRect(0, 0, c.width, c.height);
  hotTintImgs.set(img, c);
  return c;
}

// Draws an incandescent heat-glow overlay over an item sprite (iron, gold, silver, or warm roast).
export function drawHotTint(g, img, sx, sy, heat, seed = 0) {
  if (heat <= 0.03) return;
  const tint = hotTintImg(img);
  const pulse = 0.84 + 0.16 * Math.sin(state.time * 7 + seed);
  const a = g.globalAlpha;
  g.globalAlpha = a * Math.min(0.88, heat * 0.85 * pulse);
  g.drawImage(tint, sx, sy);
  if (heat > 0.55) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = a * (heat - 0.55) * 1.1 * pulse;
    g.drawImage(tint, sx, sy);
    g.globalCompositeOperation = 'source-over';
  }
  g.globalAlpha = a;
}

defineFeature({
  id: 'cellularFire',
  update(dt) {
    stepAccum += dt;
    if (stepAccum < CELL_RATE) return;
    const steps = Math.min(3, Math.floor(stepAccum / CELL_RATE));
    stepAccum -= steps * CELL_RATE;
    const wind = 0.22 + Math.sin(state.time * 0.7) * 0.18;
    for (const key of usedRecently) {
      const pair = stamps.get(key);
      if (!pair) continue;
      for (let s = 0; s < steps; s++) {
        pair[0].step(wind);
        pair[1].step(wind);
      }
    }
    usedRecently.clear();
  },
});
