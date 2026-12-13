// Inland channels carry a moving layer over a permanent bed of water. Banks keep enough to wade in
// when an ice plug cuts off the supply. Falls have no standing water, so they can dry up completely.
// The ocean is a fixed outlet. No ocean or still lake tiles are visited by the simulation tick.

import {
  ITEMS,
  MAP_H,
  MAP_W,
  T,
  TILE,
  cam,
  defineFeature,
  drops,
  flowAt,
  inBounds,
  inland,
  isReef,
  map,
  onScreen,
  particles,
  rand,
  rapids,
  retile,
  river,
  seaDist,
  setTileAt,
  started,
  state,
  terrainAt,
  tileHeight,
  tilePuddle,
  wetAt,
  whirlVelocity,
} from '../game.js';

const FLOW_TICK = 0.1;
const CAPACITY = 2; // depth above the permanent channel bed
const STILL = [0, 0];
const channels = new Map();
const falls = [];
let elapsed = 0;
let unsettled = true;

function neighbours(i) {
  const x = i % MAP_W;
  const out = [];
  if (x) out.push(i - 1);
  if (x < MAP_W - 1) out.push(i + 1);
  if (i >= MAP_W) out.push(i - MAP_W);
  if (i < MAP_W * (MAP_H - 1)) out.push(i + MAP_W);
  return out;
}

// A bridge covers the stream without interrupting it. Ice and stepping stones block the channel.
const openChannel = (c) => c.fall || map[c.i] === T.WATER || map[c.i] === T.WOOD;

// Work back from river mouths to resolve the downhill direction on level stretches.
// Only a channel at least as high as its outlet can feed it. Each waterfall runs down its
// own face, including the east-facing falls at the end of the rapids.
export function initWater() {
  channels.clear();
  falls.length = 0;
  elapsed = 0;
  unsettled = true;
  if (state.level) return;
  const queue = [];
  const upstream = new Map();
  for (let i = 0; i < inland.length; i++) {
    const fall = map[i] === T.FALL;
    if (!fall && !(inland[i] && (map[i] === T.WATER || map[i] === T.WOOD))) continue;
    const east = fall && rapids[i - 1];
    const c = {
      i,
      fall,
      east,
      supply: 0,
      distance: Infinity,
      next: [],
      inputs: 0,
      amount: 0,
      delta: 0,
      vx: 0,
      vy: 0,
      initial: 0,
    };
    channels.set(i, c);
    if (fall) falls.push(c);
  }
  for (const c of channels.values()) {
    const i = c.i;
    if (rapids[i]) c.supply = rapids[i - 1] ? 0 : 0.375;
    else if (!c.fall && tileHeight[i] > 1 && !channels.has(i - MAP_W)) c.supply = 0.0625;
    let outlets = neighbours(i);
    if (rapids[i] || c.east) outlets = [i + 1];
    else if (c.fall || (tileHeight[i] > 1 && channels.has(i + MAP_W))) outlets = [i + MAP_W];
    for (const j of outlets) {
      if (tileHeight[j] > tileHeight[i]) continue;
      if (channels.has(j)) {
        if (!upstream.has(j)) upstream.set(j, []);
        upstream.get(j).push(c);
      }
      if (!inland[j] && map[j] === T.WATER && tileHeight[j] < tileHeight[i]) {
        c.next.push({ j, to: null });
      }
    }
    if (c.next.length) {
      c.distance = 0;
      queue.push(c);
    }
  }
  for (const to of queue) {
    for (const c of upstream.get(to.i) || []) {
      if (c.distance < to.distance + 1) continue;
      if (c.distance === Infinity) {
        c.distance = to.distance + 1;
        queue.push(c);
      }
      c.next.push({ j: to.i, to });
      to.inputs++;
    }
  }
  for (const [i, c] of channels) if (!c.next.length) channels.delete(i);
  // Start at steady flow. Each channel releases half its moving water per tick,
  // so its normal volume is twice the incoming flow from springs and upstream tiles.
  for (const c of queue.reverse()) {
    c.amount = Math.min(CAPACITY, c.amount + 2 * c.supply);
    for (const { to } of c.next) if (to) to.amount += c.amount / c.next.length;
  }
  unsettled = stepWater();
  for (const c of channels.values()) c.initial = c.amount;
}

// Budget both the sender's water and the receiver's free space before committing transfers.
// Splitting capacity among inlets prevents overfilling even at a confluence.
function planFlow() {
  for (const c of channels.values()) c.delta = 0;
  for (const c of channels.values()) {
    c.vx = c.vy = 0;
    if (!openChannel(c)) continue;
    const share = c.amount / (2 * c.next.length);
    for (const { j, to } of c.next) {
      if (c.fall) {
        // Falling water cannot hang suspended on a cliff face even if the pool below is frozen or full.
        c.delta -= share;
        if (to && openChannel(to)) to.delta += Math.min(share, (CAPACITY - to.amount) / (2 * to.inputs));
        continue;
      }
      if (to && !openChannel(to)) continue;
      const sent = to ? Math.min(share, (CAPACITY - to.amount) / (2 * to.inputs)) : share;
      if (!sent) continue;
      c.delta -= sent;
      if (to) to.delta += sent;
      c.vx += sent * ((j % MAP_W) - (c.i % MAP_W));
      c.vy += sent * (Math.floor(j / MAP_W) - Math.floor(c.i / MAP_W));
    }
    const speed = Math.hypot(c.vx, c.vy);
    if (speed) {
      const scale = (rapids[c.i] ? 120 : 24) / Math.max(speed, 0.05);
      c.vx *= scale;
      c.vy *= scale;
    }
  }
}

function stepWater() {
  planFlow();
  let changed = false;
  for (const c of channels.values()) {
    const before = c.amount;
    c.amount += c.delta;
    if (c.supply && openChannel(c)) c.amount = Math.min(CAPACITY, c.amount + c.supply);
    changed ||= Math.abs(before - c.amount) > 1e-8;
  }
  return changed;
}

// Follow the channel under a bridge or down a live face to open water.
export function bridgeExit(x, y) {
  return channelExit(x, y, T.WOOD);
}

export function waterfallLanding(x, y) {
  return channelExit(x, y, T.FALL);
}

function channelExit(x, y, cover) {
  const i = Math.floor(y / TILE) * MAP_W + Math.floor(x / TILE);
  const c = channels.get(i);
  if (!c || map[i] !== T.WATER) return null;
  const edge = c.next.find((e) => e.to && map[e.j] === cover);
  if (!edge) return null;
  let j = edge.j;
  while (map[j] === cover) {
    const out = channels.get(j)?.next[0];
    if (!out) return null;
    j = out.j;
  }
  if (map[j] !== T.WATER || isReef(j % MAP_W, Math.floor(j / MAP_W))) return null;
  return { x: ((j % MAP_W) + 0.5) * TILE, y: (Math.floor(j / MAP_W) + 0.65) * TILE };
}

function updateFalls() {
  const dirty = [];
  for (const c of falls) {
    const t = c.amount > 0.001 ? T.FALL : T.CLIFF;
    if (map[c.i] === t) continue;
    setTileAt(c.i, t);
    dirty.push([c.i % MAP_W, Math.floor(c.i / MAP_W)]);
  }
  if (dirty.length) retile(dirty);
}

function emitMist() {
  for (const c of falls) {
    if (map[c.i] !== T.FALL || map[c.i + (c.east ? 1 : MAP_W)] === T.FALL) continue;
    const x = ((c.i % MAP_W) + (c.east ? 1 : 0.5)) * TILE;
    const y = (Math.floor(c.i / MAP_W) + (c.east ? 0.5 : 1)) * TILE;
    if (!onScreen(x, y, cam.x, cam.y, 32)) continue;
    particles.push({
      type: 'mist',
      x: x + (rand() - 0.5) * TILE,
      y,
      vx: (rand() - 0.5) * 8,
      vy: -6 - rand() * 6,
      life: 0,
      max: 1 + rand(),
    });
  }
}

export function fallInfo(i) {
  const c = channels.get(i);
  if (!c) return { east: !!rapids[i - 1], flow: 1 };
  const flow = c.initial > 0 ? Math.min(1.2, Math.max(0, c.amount / c.initial)) : 1;
  return { east: !!c.east, flow };
}

export function waterDepth(i) {
  if (map[i] !== T.WATER) return map[i] === T.SPRING ? 6 : tilePuddle[i] ? 1 : 0;
  if (!inland[i] || rapids[i]) return 8;
  // Backed-up water affects the current, while the entire village river stays at swimming depth.
  if (river[i]) return 6;
  const base = Math.min(6, Math.max(1, seaDist[i]) * 2);
  return base + Math.round(channels.get(i)?.amount ?? 1);
}

export function waterDepthAt(x, y) {
  const g = terrainAt(x, y);
  return inBounds(g.tx, g.ty) ? waterDepth(g.ty * MAP_W + g.tx) : 0;
}

// Pixel velocity shared by swimmers, ships and floating objects. Grip and steering stay with the actor.
export function currentAt(x, y) {
  const g = terrainAt(x, y);
  if (g.tile !== T.WATER || !inBounds(g.tx, g.ty)) return STILL;
  const i = g.ty * MAP_W + g.tx;
  const c = channels.get(i);
  if (c) return [c.vx, c.vy];
  if (state.level || inland[i]) return STILL;
  if (g.ty >= MAP_H) return flowAt(x, y) || STILL;
  return whirlVelocity(x, y);
}

defineFeature({
  id: 'water',
  on: {
    groundChanged(tiles) {
      if (tiles.some(([x, y]) => channels.has(y * MAP_W + x))) unsettled = true;
      // A drop stranded on ice can float again when the tile beneath it thaws.
      for (const d of drops) {
        if (d.floating || d.z > 0 || d.vz > 0 || ITEMS[d.item].sinks || !wetAt(d.x, d.y)) continue;
        if (tiles.some(([x, y]) => x === Math.floor(d.x / TILE) && y === Math.floor(d.y / TILE))) d.floating = true;
      }
    },
  },
  update(dt) {
    if (!channels.size || !started) return;
    elapsed += dt;
    while (elapsed >= FLOW_TICK) {
      elapsed -= FLOW_TICK;
      if (unsettled) {
        unsettled = stepWater();
        updateFalls();
      }
      emitMist();
    }
  },
  save: () => [...channels.values()].filter((c) => Math.abs(c.amount - c.initial) > 1e-6).map((c) => [c.i, c.amount]),
  load(saved = []) {
    elapsed = 0;
    unsettled = true;
    for (const c of channels.values()) c.amount = c.initial;
    for (const [i, amount] of saved) {
      const c = channels.get(i);
      if (c && Number.isFinite(amount)) c.amount = Math.min(CAPACITY, Math.max(0, amount));
    }
    planFlow();
    updateFalls();
  },
});
