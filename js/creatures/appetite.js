// Animals and food: one that smells something it likes lying on the ground comes over, noses at it, and if it's left
// there long enough, eats it. Every food has a `taste` on its row of ITEMS; what each animal `eats` is tastes, on its
// row of WILD (js/creatures/wildlife.js), or here for the farm's.

import {
  FISH_IDS,
  FOOD_KIND,
  ITEMS,
  MAP_H,
  SEED_CROP,
  Sfx,
  TILE,
  dragons,
  drops,
  earshot,
  moment,
  onFire,
  particles,
  rand,
} from '../game.js';

const TASTES = {
  greens: ['carrot', 'potato', 'turnip', 'cabbage', 'wheat'],
  seeds: Object.keys(SEED_CROP),
  fruit: [...Object.keys(FOOD_KIND).filter((id) => FOOD_KIND[id] === 'fruit'), 'bakedApple'],
  mushroom: ['mushroom'],
  meat: ['meat', 'roast'],
  fish: [...FISH_IDS, 'grilledFish'],
  baked: [
    'bread',
    'honeyCake',
    'applePie',
    'berryPie',
    'cherryTart',
    'lemonTart',
    'plumCake',
    'cinnamonBun',
    'creamPuff',
  ],
};
for (const [taste, ids] of Object.entries(TASTES)) for (const id of ids) ITEMS[id].taste = taste;

export const SHEEP_EATS = ['greens'];
export const HEN_EATS = ['greens', 'seeds', 'baked'];
export const DOG_EATS = ['meat', 'fish', 'baked'];

// How far off food's smelt, how often they sniff the air for it, how close they stand to eat it, and how long it lies
// there under their nose before it's gone.
const SMELL = 150;
const SNIFF_EVERY = 0.8;
const BITE = 11;
const EAT_TIME = 6;
// An animal getting no nearer gives up after GIVE_UP seconds, and doesn't try again for SULK.
const GIVE_UP = 3;
const SULK = 10;

// Whether item `d` is there to be eaten by animal `a`, which eats those tastes. Each is one animal's at a time, but one
// that's nearer can take it from another, so one that can't get to it doesn't keep it from the rest.
const away = (a, d) => Math.hypot(d.x - a.x, d.y - a.y);
const yours = (a, d) => !d.eater || d.eater === a || d.eater.meal !== d || away(a, d) < away(d.eater, d);
const wanted = (a, d, eats) =>
  eats.includes(ITEMS[d.item].taste) &&
  d.z <= 0 &&
  !d.floating &&
  d.y < MAP_H * TILE &&
  !onFire(d) &&
  yours(a, d) &&
  !dragons.some((b) => b.meal === d || b.fetch?.drop === d);

function smellOut(a, eats) {
  let best = null;
  let bd = SMELL;
  for (const d of drops) {
    const far = Math.hypot(d.x - a.x, d.y - a.y);
    if (far >= bd || !wanted(a, d, eats)) continue;
    best = d;
    bd = far;
  }
  return best;
}

function leaveFood(a, wait = SNIFF_EVERY) {
  a.meal = null;
  a.sniffT = wait;
}

// One frame of an animal after food: `walk(ux, uy)` takes it a step that way, and `busy` is when it has something
// better to do. Says what it's up to: 'going' to some food, 'eating' it, or null for neither.
export function afterFood(a, dt, eats, busy, walk) {
  if (busy) {
    if (a.meal) leaveFood(a);
    return null;
  }
  if (a.meal && !(drops.includes(a.meal) && wanted(a, a.meal, eats))) leaveFood(a);
  if (!a.meal) {
    a.sniffT = (a.sniffT ?? rand() * SNIFF_EVERY) - dt;
    if (a.sniffT > 0) return null;
    a.sniffT = SNIFF_EVERY;
    const found = smellOut(a, eats);
    if (!found) return null;
    found.eater = a;
    moment('lured', a.x, a.y, { animal: a });
    Object.assign(a, { meal: found, nearest: Infinity, lostT: 0, eatT: 0, emote: 'exclaim', emoteT: 1.2 });
  }
  const d = a.meal;
  const [dx, dy] = [d.x - a.x, d.y - a.y];
  const far = Math.hypot(dx, dy);
  if (far > BITE) {
    if (far < a.nearest - 1) Object.assign(a, { nearest: far, lostT: 0 });
    if ((a.lostT += dt) > GIVE_UP) {
      leaveFood(a, SULK);
      return null;
    }
    walk(dx / far, dy / far);
    return 'going';
  }
  if (Math.abs(dx) > 1) a.dir = dx > 0 ? 'right' : 'left';
  if ((a.eatT += dt) > EAT_TIME * 0.4 && rand() < dt * 4) crumb(d);
  if (a.eatT < EAT_TIME) return 'eating';
  drops.splice(drops.indexOf(d), 1);
  moment('ate', a.x, a.y, { animal: a, item: d.item });
  leaveFood(a);
  Object.assign(a, { emote: 'heart', emoteT: 1.8 });
  if (earshot(a.x, a.y) > 0.3) Sfx.munch();
  return 'eating';
}

function crumb(d) {
  particles.push({
    type: 'chip',
    x: d.x + (rand() - 0.5) * 6,
    y: d.y - 4,
    vx: (rand() - 0.5) * 24,
    vy: -18 - rand() * 14,
    c: ['#e8d2a0', '#c8a060'][rand() < 0.5 ? 0 : 1],
    life: 0,
    max: 0.35,
  });
}
