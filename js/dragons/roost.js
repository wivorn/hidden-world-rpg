// The dragon roost on the hermit's isle. Once the player has a grown dragon the hermit asks for one: fell the stand
// of pines between his stakes, bring ROOST_WOOD wood and raise it there. Up to two grown dragons told to stay by it
// land inside its fence and wander about in there. Once a pair has spent ROOST_DAYS days in there an egg turns up in
// the nest, and every one hatches a kind of dragon nobody has seen before, bred from that pair (see genes.js).
// Plates of fish and a drinking pool stand in the pen here and at the nursery; now and then a dragon wanders over
// for a bite or a drink.

import {
  BREATH_TONE,
  DRAGON_SPECIES,
  GROWN,
  PAL,
  SPECIES_NAMES,
  SPR,
  Sfx,
  TILE,
  TREES,
  addObject,
  bag,
  bodyOf,
  breathHue,
  bredTastes,
  buildSpecies,
  burst,
  canUseTool,
  cheer,
  colliders,
  dragonFits,
  dragons,
  dust,
  earshot,
  eggs,
  fadeTo,
  genesOf,
  hexToRgb,
  inRoostSite,
  inheritGenes,
  mulberry32,
  muse,
  npcSay,
  objects,
  placeCollider,
  player,
  rand,
  renderInventory,
  schedule,
  setFollower,
  state,
  stats,
  toast,
  toolHint,
  traitsOf,
} from '../game.js';

export const ROOST_WOOD = 12;
export const ROOST_DAYS = 3;
const ROOST_NEAR = 130;
// The two perches in front of the roost and the nest between them, from its ground point.
export const ROOST_SLOTS = [
  [-50, 34],
  [50, 34],
];
const ROOST_NEST = [0, 30];
// The fence's lines from the roost's ground point, in tiles, and how fast dragons amble about inside it.
const ROOST_PEN = { x: 6.2, top: -2.6, bottom: 5.6 };
export const PEN_PACE = 14;
// `days` is how long a pair of dragons has spent in the pen since the last egg; `lastDay` the game time last seen.
export const roost = { asked: false, built: false, bred: [], days: 0, lastDay: null };
let roostObj = null;
let roostNest = null;
export let siteTrees = [];
let stakes = [];
// The fences, plates and pool, shown once the roost is built.
let roostFences = [];
let dragonPlates = [];
let dragonPools = [];

export function initRoost() {
  roostObj = objects.find((o) => o.key === 'roost');
  roostNest = objects.find((o) => o.roostNest);
  siteTrees = objects.filter((o) => o.site === 'roost');
  stakes = objects.filter((o) => o.key === 'stake' && !o.nursery);
  roostFences = objects.filter((o) => o.roostFence || o.dragonPen === 'roost');
  dragonPlates = objects.filter((o) => o.key === 'fishPlate');
  dragonPools = objects.filter((o) => o.key === 'dragonPool');
  for (const o of dragonPlates) o.fish = [0, 1, 2].map(plateFish);
  for (const o of dragonPools) o.ripples = [];
  showRoost();
}

// The stakes go in when the hermit asks for the roost; the roost, its nest and the fences once it's built.
function showRoost() {
  for (const o of stakes) {
    o.hidden = !roost.asked;
    if (o.col) o.col.off = !roost.asked;
  }
  roostObj.hidden = !roost.built;
  roostObj.col.off = !roost.built;
  roostNest.hidden = !roost.built;
  for (const o of roostFences) {
    o.hidden = !roost.built;
    if (o.col) o.col.off = !roost.built;
  }
  if (!roost.built) return;
  for (const o of siteTrees) {
    Object.assign(o, { key: TREES[o.tree].stump, hidden: true, fall: null, regrowT: 0 });
    if (o.col) o.col.off = true;
  }
}

const hasGrown = () => dragons.some((d) => d.stage === GROWN);
export const treesLeft = () => siteTrees.filter((o) => o.key === o.tree).length;
const roostCentre = () => ({ x: roostObj.x, y: roostObj.y + 44 });
const nearRoost = (x, y, r = ROOST_NEAR) => roost.built && Math.hypot(x - roostCentre().x, y - roostCentre().y) < r;

// On foot between the stakes, with the roost still to build.
export function roostSite() {
  if (!roost.asked || roost.built || state.indoors || state.flight || state.sail || state.hop) return false;
  return inRoostSite(player.x / TILE, player.y / TILE);
}

export function roostPrompt() {
  const left = treesLeft();
  const wood = bag.wood || 0;
  const text = left
    ? `Fell the trees between the stakes: ${left} still standing`
    : wood < ROOST_WOOD
      ? `Cleared! Bring ${ROOST_WOOD} wood to build the roost (you have ${wood})`
      : 'SPACE  Build the dragon roost';
  const tool = toolHint();
  return tool ? `${text}   ·   ${tool}` : text;
}

export const roostBuildable = () => roostSite() && !treesLeft() && (bag.wood || 0) >= ROOST_WOOD && canUseTool();

export function raiseRoost() {
  bag.wood -= ROOST_WOOD;
  renderInventory();
  Sfx.chop();
  fadeTo(() => {
    roost.built = true;
    showRoost();
    const c = roostCentre();
    Object.assign(player, { x: c.x, y: c.y + 46, dir: 'up' });
    for (let i = 0; i < 8; i++) dust(roostObj.x + (i - 3.5) * 14, roostObj.y + 4);
    Sfx.timber();
    schedule(0.4, () => Sfx.reward());
    toast('DRAGON ROOST', 'Bring your grown dragons here and tell them to stay');
    muse('Done! A roost fit for dragons. Now to bring some here and tell them to stay.');
  });
}

// ---------- roosting ----------

export const roostSpot = (i) => ({ x: roostObj.x + ROOST_SLOTS[i][0], y: roostObj.y + ROOST_SLOTS[i][1] });

// The free perch a grown dragon told to stay here takes, or null when it's not by the roost or all are taken.
export function roostSlotFor(d) {
  if (d.stage !== GROWN || !nearRoost(d.x, d.y, ROOST_NEAR + 60)) return null;
  const taken = new Set(dragons.filter((o) => o !== d && o.roost != null).map((o) => o.roost));
  const i = ROOST_SLOTS.findIndex((_, k) => !taken.has(k));
  return i < 0 ? null : i;
}

// The grown dragon following the player, if it could be left at the roost from here.
export function roostLeave() {
  const d = state.follower;
  if (
    !d ||
    d.stage !== GROWN ||
    state.flight ||
    state.sail ||
    state.hop ||
    state.indoors ||
    !nearRoost(player.x, player.y)
  )
    return null;
  return roostSlotFor(d) === null ? null : d;
}

// By the roost with a grown dragon following, and both perches already taken.
export function roostFull() {
  const d = state.follower;
  if (
    !d ||
    d.stage !== GROWN ||
    state.flight ||
    state.sail ||
    state.hop ||
    state.indoors ||
    !nearRoost(player.x, player.y)
  )
    return false;
  return dragons.filter((o) => o !== d && o.roost != null).length >= ROOST_SLOTS.length;
}

export function leaveAtRoost(d) {
  setFollower(null);
  Object.assign(d, { emote: 'heart', emoteT: 1.8 });
  muse(`Stay here, ${d.name}. This is your roost now.`);
}

// ---------- the pen inside the fence ----------

export function inRoostPen(x, y) {
  if (!roost.built) return false;
  const dx = x - roostObj.x;
  const dy = y - roostObj.y;
  return Math.abs(dx) < ROOST_PEN.x * TILE && dy > ROOST_PEN.top * TILE && dy < ROOST_PEN.bottom * TILE;
}

// Room for dragon `b` to stand at (x, y) inside the pen, not counting its own body.
function penFits(b, x, y) {
  const c = b.obj.col;
  const off = c.off;
  c.off = true;
  const ok = inRoostPen(x - 23, y) && inRoostPen(x + 23, y) && dragonFits(x, y);
  c.off = off;
  return ok;
}

// A free spot somewhere in the pen, near (x, y) if `near` is given.
function penSpot(b, near = null) {
  for (let i = 0; i < 24; i++) {
    const x = Math.round(
      near ? near.x + (rand() - 0.5) * 140 : roostObj.x + (rand() - 0.5) * 2 * (ROOST_PEN.x * TILE - 26),
    );
    const y = Math.round(
      near ? near.y + (rand() - 0.5) * 80 : roostObj.y + 16 + rand() * (ROOST_PEN.bottom * TILE - 22),
    );
    if (penFits(b, x, y)) return { x, y };
  }
  return null;
}

// Where a dragon told to stay flies in to land: its own perch if that's clear, else any free spot in the pen.
export function roostLanding(b) {
  const own = roostSpot(b.roost);
  return dragonFits(own.x, own.y) ? own : penSpot(b) || own;
}

// A dragon standing in the pen strolls to a free spot nearby, stands about a while, and goes again.
export function roam(b, dt) {
  const d = b.obj;
  const w = (b.roam ||= { wait: 1 + rand() * 3, fx: d.x, fy: d.y, to: null });
  if (Math.abs(w.fx - d.x) > 1 || Math.abs(w.fy - d.y) > 1)
    Object.assign(w, { fx: d.x, fy: d.y, to: null, snack: null });
  if (!w.to) {
    d.walking = false;
    if (w.snack && tickSnack(w.snack, d.x, dt)) {
      d.faceRight = w.snack.at.x > d.x;
      return;
    }
    w.snack = null;
    if ((w.wait -= dt) > 0) return;
    if (rand() < SNACK_CHANCE) w.snack = snackSpot('roost', GROWN_REACH, (x, y) => penFits(b, x, y), d);
    w.to = w.snack ? w.snack.to : penSpot(b, d);
    w.wait = 1;
    return;
  }
  const dx = w.to.x - w.fx;
  const dy = w.to.y - w.fy;
  const dist = Math.hypot(dx, dy);
  const s = Math.min(dist, PEN_PACE * dt);
  const nx = w.fx + (dx / dist) * s;
  const ny = w.fy + (dy / dist) * s;
  if (dist < 0.5 || !penFits(b, Math.round(nx), Math.round(ny))) {
    if (w.snack && dist < 0.5) startSnack(w.snack, b);
    else w.snack = null;
    Object.assign(w, { to: null, wait: dist < 0.5 ? 2 + rand() * 5 : 0.5 + rand() });
    d.walking = false;
    return;
  }
  Object.assign(w, { fx: nx, fy: ny });
  if (Math.abs(dx) > 2) d.faceRight = dx > 0;
  if (d.x !== Math.round(nx) || d.y !== Math.round(ny)) {
    Object.assign(d, { x: Math.round(nx), y: Math.round(ny) });
    placeCollider(d);
  }
  d.walking = true;
}

// The grown dragons on the roost's perches and standing inside the fence, in perch order.
export const roosting = () =>
  dragons
    .filter((d) => d.stage === GROWN && d.roost != null && d.perched && inRoostPen(d.obj.x, d.obj.y))
    .sort((a, b) => a.roost - b.roost);
export const gameDays = () => state.dayCount + state.clock;
const nestFull = () => eggs.some((e) => e.roostEgg && e.state === 'wild');

// Game time counts, nights slept through included, while a pair is in the pen and the nest is empty; it only pauses
// otherwise.
export function updateRoost(dt) {
  if (!roost.built) return;
  const now = gameDays();
  const passed = Math.max(0, now - (roost.lastDay ?? now));
  roost.lastDay = now;
  const here = roosting();
  if (here.length < 2 || nestFull()) return;
  roost.days += passed;
  for (const d of here) {
    if (d.emoteT > 0 || rand() > dt * 0.05) continue;
    Object.assign(d, { emote: 'heart', emoteT: 1.6 });
  }
  if (roost.days >= ROOST_DAYS) layEgg(here[0], here[1]);
}

function layEgg(d1, d2) {
  roost.days = 0;
  const n = roost.bred.length;
  const id = `bred${n + 1}`;
  const pal = breedSpecies(d1, d2, Math.floor(rand() * 1e9));
  roost.bred.push({ id, pal });
  registerSpecies(id, pal);
  const e = placeRoostEgg(id);
  stats.laid++;
  burst(e.x, e.y - 8, [pal.egg.base, pal.egg.speck, '#ffe9a8'], 14, 40);
  Sfx.chirp(earshot(e.x, e.y));
  toast('A NEW EGG', `${d1.name} and ${d2.name} have a ${pal.name} egg in the roost's nest`);
}

function placeRoostEgg(id) {
  const o = {
    key: `egg_${id}`,
    x: roostObj.x + ROOST_NEST[0],
    y: roostObj.y + ROOST_NEST[1],
    phase: 0,
    species: id,
    roostEgg: true,
    state: 'wild',
    crack: 0,
    hatchT: 0,
    hidden: false,
    col: { off: false },
  };
  placeCollider(o);
  addObject(o);
  colliders.push(o.col);
  eggs.push(o);
  return o;
}

// ---------- plates of fish and drinking pools ----------

// Each plate holds up to PLATE_FISH fish and gets one more every PLATE_REFILL seconds.
const PLATE_FISH = 3;
const PLATE_REFILL = 40;
export const SNACK_CHANCE = 0.3;
const SNACK_TIME = { eat: 2.4, drink: 3.2 };
const GROWN_REACH = { reach: 38, sip: 42, sipY: 8 };
export const BABY_REACH = { reach: 20, sip: 26, sipY: -6 };
const PLATE_KINDS = ['fish', 'fish', 'cod', 'cod', 'trout', 'trout', 'eel', 'cavefish'];
const plateFish = () => (rand() < 0.05 ? 'goldenFish' : PLATE_KINDS[Math.floor(rand() * PLATE_KINDS.length)]);

// Somewhere for a dragon to stand with its head at a plate with fish on it, or at the pool's edge: `reach` across
// from a plate's middle, `sip` across and `sipY` down from the pool's. Null when nothing in `pen` is free to get at.
export function snackSpot(pen, { reach, sip, sipY }, fits, from) {
  const plates = dragonPlates.filter((o) => o.dragonPen === pen && o.fish.length);
  const pools = dragonPools.filter((o) => o.dragonPen === pen);
  const options = [...plates.map((at) => ({ at, kind: 'eat' })), ...pools.map((at) => ({ at, kind: 'drink' }))];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  for (const s of options) {
    const off = s.kind === 'eat' ? reach : sip;
    const y = s.kind === 'eat' ? s.at.y + 1 : s.at.y + sipY;
    const sides = from.x < s.at.x ? [-1, 1] : [1, -1];
    for (const side of sides) {
      const x = Math.round(s.at.x + side * off);
      if (fits(x, y)) return { ...s, to: { x, y } };
    }
  }
  return null;
}

// Arrived: a fish comes off the plate (unless another dragon got the last one), or the head goes down to the water.
export function startSnack(s, who) {
  if (s.kind === 'eat') {
    const id = s.at.fish.pop();
    if (!id) {
      Object.assign(who, { emote: 'question', emoteT: 1.4 });
      s.t = 0;
      return;
    }
    if (s.at.fish.length === PLATE_FISH - 1) s.at.refillT = PLATE_REFILL;
    burst(s.at.x, s.at.y - 6, ['#e8f0f4', '#cfdceb', PAL.wood], 6, 24);
    Sfx.gulp(0.6 * earshot(s.at.x, s.at.y));
    Object.assign(who, { emote: 'heart', emoteT: 1.6, fedAt: gameDays() });
    cheer(who, 3);
  }
  s.t = SNACK_TIME[s.kind];
  s.sipT = 0;
}

// Still eating or drinking, standing at `x`; at the pool, a sip every so often rings out across the water.
export function tickSnack(s, x, dt) {
  if (s.t === undefined) return false;
  s.t -= dt;
  if (s.kind === 'drink' && s.t > 0 && (s.sipT -= dt) <= 0) {
    s.sipT = 0.7;
    const side = x < s.at.x ? -1 : 1;
    s.at.ripples.push({ dx: side * 9, t: 0 });
    Sfx.plip(0.25 * earshot(s.at.x, s.at.y), 1);
  }
  return s.t > 0;
}

export function updatePens(dt) {
  for (const o of dragonPlates) {
    if (o.fish.length >= PLATE_FISH || (o.refillT -= dt) > 0) continue;
    o.fish.push(plateFish());
    o.refillT = PLATE_REFILL;
  }
  for (const o of dragonPools) {
    for (const r of o.ripples) r.t += dt;
    o.ripples = o.ripples.filter((r) => r.t < 1.2);
  }
}

const PLATE_SPOTS = [
  [-6, -6],
  [5, -5],
  [-1, -8],
];
export function drawPlateFish(g, x, y, o) {
  o.fish.forEach((id, i) => {
    const img = SPR.icon[id];
    const [dx, dy] = PLATE_SPOTS[i];
    const px0 = Math.round(x + dx - img.width / 2);
    const py0 = Math.round(y + dy - img.height / 2);
    if (i !== 1) {
      g.drawImage(img, px0, py0);
      return;
    }
    g.save();
    g.translate(px0 + img.width, py0);
    g.scale(-1, 1);
    g.drawImage(img, 0, 0);
    g.restore();
  });
}

export function drawPoolRipples(g, x, y, o) {
  g.strokeStyle = '#e6f6ff';
  g.lineWidth = 1;
  for (const r of o.ripples) {
    g.globalAlpha = 0.8 * (1 - r.t / 1.2);
    g.beginPath();
    g.ellipse(Math.round(x + r.dx) + 0.5, Math.round(y - 8) + 0.5, 1 + r.t * 7, 0.5 + r.t * 2.5, 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.globalAlpha = 1;
}

// ---------- new kinds of dragon ----------

const DRAGON_LOOKS = {
  horns: ['fins', 'horns', 'crest', 'none', 'fury', 'frill', 'antlers'],
  spines: [undefined, 'spikes', 'plates', 'nubs', 'mane'],
  tail: ['fins', 'club', 'spade', 'fan', 'plume'],
  marks: [undefined, 'stripes', 'spots', 'bubbles', 'swirls'],
  tips: [false, true],
};
const BRED_FIRST = [
  'Storm',
  'Ember',
  'Frost',
  'Moss',
  'Dusk',
  'Sun',
  'Tide',
  'Ash',
  'Thorn',
  'Gale',
  'Shadow',
  'Cinder',
  'Mist',
  'Rune',
  'Copper',
  'Amber',
  'Fern',
  'Hail',
  'Glimmer',
  'Bramble',
];
const BRED_LAST = ['wing', 'fang', 'tail', 'claw', 'scale', 'horn', 'spark', 'back', 'snout', 'whip', 'flare', 'crest'];
const BRED_PETS = [
  'Pip',
  'Skye',
  'Nyx',
  'Sprout',
  'Flint',
  'Juniper',
  'Wisp',
  'Pebble',
  'Saga',
  'Bolt',
  'Tansy',
  'Rook',
  'Ziggy',
  'Freya',
  'Moth',
  'Brisk',
];

const lookOf = (p) => Object.fromEntries(Object.keys(DRAGON_LOOKS).map((k) => [k, p.look?.[k] ?? DRAGON_LOOKS[k][0]]));
// Two kinds look alike if they share a look and roughly a colour: the same hue, or both grey, at about the same lightness.
const lookSign = (look, hex) => {
  const { h, s, l } = hslOf(hex);
  return `${Object.values(look).join('|')}|${s < 0.15 ? 'grey' : Math.floor(h / 40)}|${Math.floor(l * 4)}`;
};

export function hslOf(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const hi = Math.max(r, g, b);
  const lo = Math.min(r, g, b);
  const l = (hi + lo) / 2;
  const d = hi - lo;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = hi === r ? ((g - b) / d) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}

function hsl(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  return (
    '#' +
    [r, g, b]
      .map((v) =>
        Math.round((v + m) * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

// Colours mix in OKLab, where halfway between two colours looks halfway: black and white make a mid grey.
function toLab(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromLab([L, A, B]) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return (
    '#' +
    rgb
      .map((v) => {
        v = Math.max(0, Math.min(1, v));
        return Math.round((v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255)
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}

// `t` of the way from colour `a` to `b`, nudged by `shift` (in OKLab's lightness and two colour axes).
function mixColour(a, b, t, shift = [0, 0, 0]) {
  const [x, y] = [toLab(a), toLab(b)];
  return fromLab(x.map((v, i) => v + (y[i] - v) * t + shift[i]));
}

// A kind of dragon bred from the two dragons `d1` and `d2`: one copy of every gene from each (see genes.js), and
// every colour somewhere between the two parents' (black and white make a grey), until it looks unlike any kind
// already about.
export function breedSpecies(d1, d2, seed) {
  const r = mulberry32(seed);
  const pickOf = (opts) => opts[Math.floor(r() * opts.length)];
  const [p1, p2] = [DRAGON_SPECIES[d1.species], DRAGON_SPECIES[d2.species]];
  const [g1, g2] = [genesOf(d1.species), genesOf(d2.species)];
  const signs = new Set(Object.values(DRAGON_SPECIES).map((p) => lookSign(lookOf(p), p.body)));
  let genes;
  let body;
  let t;
  let shift;
  for (let tries = 0; tries < 40; tries++) {
    genes = inheritGenes(g1, g2, r);
    body = bodyOf(traitsOf(genes));
    t = 0.15 + r() * 0.7;
    shift = [(r() - 0.5) * 0.06, (r() - 0.5) * 0.04, (r() - 0.5) * 0.04];
    if (!signs.has(lookSign(lookOf(body), mixColour(p1.body, p2.body, t, shift)))) break;
  }
  // each part leans a little its own way from the rest, so the young aren't all one even blend
  const mix = (a, b) => mixColour(a, b, Math.max(0, Math.min(1, t + (r() - 0.5) * 0.2)), shift);
  const part = (key, fallback = (p) => p.body) => mix(p1[key] ?? fallback(p1), p2[key] ?? fallback(p2));
  const belly = pickOf([p1, p2]).belly && part('belly', (p) => p.light);
  const ridge = (p1.ridge || p2.ridge) && part('ridge', (p) => p.dark);
  const breathEl = traitsOf(genes).breath;
  const breathH = breathHue(breathEl, [p1, p2], r);
  const [bs, bl] = BREATH_TONE[breathEl] || [0.9, 0.58];
  const egg = (key) => mix(p1.egg[key], p2.egg[key]);
  // told apart without spaces or capitals, so no "Shadowfang" is bred beside the Shadow Fang
  const plain = (n) => n.replace(/ /g, '').toLowerCase();
  const names = new Set(Object.values(DRAGON_SPECIES).map((p) => plain(p.name)));
  let name = '';
  for (let i = 0; !name || (names.has(plain(name)) && i < 40); i++) name = pickOf(BRED_FIRST) + pickOf(BRED_LAST);
  const pets = new Set([...dragons.map((d) => d.name), ...Object.values(DRAGON_SPECIES).map((p) => p.defaultName)]);
  const defaultName = BRED_PETS.find((n, i) => !pets.has(n) && r() < 0.5 + i / BRED_PETS.length) || pickOf(BRED_PETS);
  return {
    name,
    defaultName,
    parents: [p1.name, p2.name],
    parentIds: [d1.species, d2.species],
    parentNames: [d1.name, d2.name],
    genes,
    ...(Object.keys(body.shape).length ? { shape: body.shape } : {}),
    body: mixColour(p1.body, p2.body, t, shift),
    dark: part('dark'),
    light: part('light'),
    wing: part('wing'),
    eye: part('eye'),
    fin: part('fin'),
    glint: part('glint'),
    spot: part('spot', (p) => p.light),
    horn: part('horn', () => '#ece0c4'),
    ...(belly ? { belly } : {}),
    ...(ridge ? { ridge } : {}),
    look: body.look,
    egg: {
      base: egg('base'),
      light: egg('light'),
      speck: egg('speck'),
      speckDark: egg('speckDark'),
      shine: egg('shine'),
      gloss: egg('gloss'),
      glow: hsl(breathH, 0.8, 0.7),
    },
    breath: [
      hsl(breathH, bs, bl),
      hsl(breathH, bs, Math.max(0.9, bl + 0.15)),
      hsl(breathH, Math.max(0.1, bs - 0.1), bl - 0.18),
    ],
    ...bredTastes(d1.species, d2.species, r),
  };
}

export function registerSpecies(id, pal) {
  DRAGON_SPECIES[id] = pal;
  buildSpecies(id, pal);
  SPECIES_NAMES[id] = new RegExp(`\\b${pal.name.toLowerCase()}s?\\b`);
}

// ---------- the hermit ----------

// The hermit asks for the roost once there's a grown dragon about, then has a word on it every other time.
export function roostTalk(n) {
  if (n.look.id !== 'hermit' || !hasGrown()) return false;
  if (!roost.asked) {
    roost.asked = true;
    showRoost();
    n.roostTold = 0;
    npcSay(
      n,
      `A grown dragon, {name}! It needs a roost of its own, and it's not sleeping in my hut. I've put stakes in east of here. Fell the pines between them, bring ${ROOST_WOOD} wood and build one there.`,
    );
    return true;
  }
  if ((n.roostTold = (n.roostTold || 0) + 1) % 2 === 0) return false;
  npcSay(n, roostLine());
  return true;
}

// Asked about roosts or breeding in chat; anyone else sends the player to the hermit.
export function roostChat(n) {
  if (n.look.id !== 'hermit' || !hasGrown()) return false;
  if (!roost.asked) return roostTalk(n);
  npcSay(n, roostLine());
  return true;
}

function roostLine() {
  if (!roost.built) {
    const left = treesLeft();
    if (left) return `The pines between my stakes, east of here. ${left === 1 ? 'Just one' : left} still standing.`;
    return (bag.wood || 0) < ROOST_WOOD
      ? `The ground's clear. Now ${ROOST_WOOD} wood, and you can build the roost.`
      : "You've the wood. Stand between the stakes and build it!";
  }
  const here = roosting().length;
  if (eggs.some((e) => e.roostEgg && e.state === 'wild'))
    return 'An egg in the roost! Nothing like it ever hatched before. Take it up the fire mountain to warm.';
  if (here < 2)
    return 'A dragon on its own just sleeps. Leave two at the roost and tell them to stay. The egg takes after them both.';
  return `Dragons roosting together. Give them ${ROOST_DAYS} days, and there'll be an egg in the nest.`;
}

// ---------- saving ----------

export function saveRoost() {
  return {
    asked: roost.asked,
    built: roost.built,
    bred: roost.bred,
    days: +roost.days.toFixed(3),
    felled: siteTrees.map((o, i) => (o.key !== o.tree ? i : -1)).filter((i) => i >= 0),
  };
}

// Before the eggs: the eggs laid at the roost are made again, in order, so they line up with the saved ones.
export function restoreRoost(s) {
  if (!s) return;
  Object.assign(roost, { asked: s.asked, built: s.built, bred: s.bred || [], days: s.days || 0, lastDay: null });
  for (const b of roost.bred) {
    registerSpecies(b.id, b.pal);
    placeRoostEgg(b.id);
  }
  for (const i of s.felled || []) {
    const o = siteTrees[i];
    if (!o) continue;
    Object.assign(o, { key: TREES[o.tree].stump, regrowT: 0 });
    placeCollider(o);
  }
  showRoost();
}
