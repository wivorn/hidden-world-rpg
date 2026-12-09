// Clothes: one outfit at a time over the tunic. The frozen isle is too cold to stay on without the fur coat, and the
// volcano too hot without the fireproof jacket: a few seconds ashore and the player has to turn back.

import {
  FURS,
  GROWN,
  ITEMS,
  OUTFIT_IDS,
  RECIPES,
  ROOMS,
  Sfx,
  TILE,
  askCraft,
  bag,
  coatOf,
  deckPos,
  dragons,
  dust,
  fadeTo,
  has,
  heroLook,
  isle,
  listNeeds,
  mount,
  muse,
  npcSay,
  outsideDoor,
  particles,
  player,
  rand,
  renderInventory,
  setStoryFlag,
  shipObj,
  standSpotNear,
  state,
  stowPack,
} from '../game.js';

// The worn outfit's item id, or null for the plain tunic.
state.outfit = null;
export const OUTFIT_NOTE = {
  furCoat: 'Warm enough for the frozen isle and the ice cave.',
  fireJacket: "Fire eel skin: the volcano's heat can't get through it.",
  woolCloak: 'Snug on a chilly night. No match for the frozen isle, mind.',
  veilCloak: 'Veilfish skin: nobody can see you in it. Press I to slip it on or off. Not warm, and not fireproof.',
  ...Object.fromEntries(Object.values(FURS).map((f) => [f.cloak, f.note])),
};
// The outfit worn, or else one in the bag, that keeps out the cold or the heat.
export const keeper = (kind) =>
  ITEMS[state.outfit]?.keeps === kind ? state.outfit : OUTFIT_IDS.find((id) => ITEMS[id].keeps === kind && has(id));

// In the invisible cloak no wild beast takes any notice of the player: none bolts, stares, strikes or charges.
export const unseen = () => state.outfit === 'veilCloak';

export function dress() {
  player.look = { ...player.look, coat: state.outfit ? coatOf(state.outfit) : undefined };
  if (state.sail) shipObj.rider = player.look;
}

// A new look from the customiser (js/ui/customise.js): the backpack and any outfit they have on stay on.
export function setLook(parts) {
  player.look = { ...heroLook(parts), pack: player.look.pack };
  dress();
}

export function wear(id) {
  if (id && !has(id)) return;
  state.outfit = id;
  dress();
  renderInventory();
  Sfx.pickup();
  dust(player.x, player.y);
  if (id === 'veilCloak') muse('I can hardly see my own hands! Nobody will see me coming.');
}

// I slips the veil cloak on, and off again back into whatever was worn under it.
let underVeil = null;
export function toggleVeil() {
  if (!has('veilCloak')) return muse('If only I had a cloak to vanish in. The seamstress might know how.');
  if (unseen()) {
    wear(underVeil && has(underVeil) ? underVeil : null);
    return muse('There. Everyone can see me again.');
  }
  underVeil = state.outfit;
  wear('veilCloak');
}

// ---------- the seamstress ----------

// She listens for where the player is going, not just what they want sewn: fire or the volcano gets her talking
// about the fireproof jacket, cold or the frozen isle the fur coat. Asked to make one, she does (see `askCraft`).
const HEAT_WORDS = /\b(fire\w*|flames?|volcan\w*|lava|magma|craters?|heat|hot|burn\w*|scald\w*|scorch\w*|blaz\w*)\b/i;
const COLD_WORDS = /\b(cold|freez\w*|frozen|ice|icy|snow\w*|frost\w*|chill\w*|winter|blizzards?)\b/i;
const MAKE_WORDS = /\b(make|sew|stitch|craft|need|want|get|give|buy|have|can i|could i|please)\b/i;

export function seamstressHears(n, text) {
  if (n.look.id !== 'seamstress') return false;
  const id = HEAT_WORDS.test(text) ? 'fireJacket' : COLD_WORDS.test(text) ? 'furCoat' : null;
  if (!id) return false;
  if (
    !keeper(ITEMS[id].keeps) &&
    MAKE_WORDS.test(text) &&
    askCraft(n, id === 'fireJacket' ? 'fireproof jacket' : 'fur coat')
  )
    return true;
  if (id === 'fireJacket') setStoryFlag('jacketAsked');
  npcSay(
    n,
    id === 'fireJacket'
      ? state.outfit === id
        ? 'That fireproof jacket will see you right, dear. Fire eel skin: nothing burns it.'
        : has(id)
          ? 'Off to the fire mountain? Put on the fireproof jacket I made you first, dear. Open your equipments (E) and wear it.'
          : `Fire? The volcano?! Not in that tunic, dear. You'll want a fireproof jacket: fire eel skin outside, wool underneath. Bring me 2 fire eels and 2 wool and ask me to make one.${(bag.eel || 0) < 2 ? ' The fisher knows where the eels bite.' : ''}`
      : ITEMS[state.outfit]?.keeps === 'cold'
        ? `Snug in that ${ITEMS[state.outfit].name.toLowerCase()}? The cold won't touch you.`
        : keeper('cold')
          ? `Somewhere cold? Put on the ${ITEMS[keeper('cold')].name.toLowerCase()} I made you, dear. Open your equipments (E) and wear it.`
          : `Cold? The frozen isle?! You'd freeze solid in that tunic, dear. Bring me 4 hides and 2 wool and ask me for a thick fur coat.${(bag.hide || 0) < 4 ? ' Deer and boar in the south woods give hides.' : ''}`,
  );
  return true;
}

// ---------- too cold, too hot ----------

// Seconds ashore before the player has to turn back.
const EXPOSE_T = 6;
export const EXPOSE = {
  cold: { outfit: 'furCoat', isle: 'frozen', label: 'FREEZING', back: 'Brrr! Too cold! Back I go to warm up.' },
  heat: {
    outfit: 'fireJacket',
    isle: 'volcano',
    label: 'SCORCHING',
    back: "Too hot! I can't breathe in this heat. Back I go!",
  },
};
export const exposure = { kind: null, v: 0, warned: false, puffT: 0 };
const exposureEl = document.getElementById('exposure');

// The islands' coasts wander a little past their ellipses.
function onIsle(id) {
  const i = isle(id);
  return Math.hypot((player.x / TILE - i.x) / (i.rx + 4), (player.y / TILE - i.y) / (i.ry + 4)) < 1;
}

// Which weather the player is out in on foot, if any.
export function exposedTo() {
  if (state.level) return state.level.exposure(); // the level editor (js/dev/level.js)
  if (state.sail || state.flight || state.hop || state.fade || player.swimming || player.flying) return null;
  if (state.indoors) return state.indoors === ROOMS.cave ? 'cold' : state.indoors === ROOMS.fireCave ? 'heat' : null;
  if (onIsle('frozen')) return 'cold';
  if (onIsle('volcano')) return 'heat';
  return null;
}

// Once the player has a dragon of their own, they change into the right outfit from their bag as they land in the
// cold or the heat, and back into what they had on when they set off again by ship or dragon.
let landedIn = null;
let dressedFrom;
function autoDress(kind) {
  if (kind !== landedIn) {
    landedIn = kind;
    const own = kind && dragons.length && ITEMS[state.outfit]?.keeps !== kind && keeper(kind);
    if (own) {
      if (dressedFrom === undefined) dressedFrom = state.outfit;
      wear(own);
      const name = ITEMS[own].name.toLowerCase();
      muse(
        kind === 'cold'
          ? `Brrr, it's bitter out here! Good thing I packed my ${name}.`
          : `Phew, the ground's baking! On goes my ${name}.`,
      );
    }
  }
  if (!kind && dressedFrom !== undefined && (state.sail || state.flight)) {
    wear(dressedFrom && has(dressedFrom) ? dressedFrom : null);
    dressedFrom = undefined;
  }
}

export function updateExposure(dt) {
  const kind = exposedTo();
  autoDress(kind);
  const e = EXPOSE[kind];
  const bare = e && ITEMS[state.outfit]?.keeps !== kind;
  if (bare) {
    if (exposure.kind !== kind) Object.assign(exposure, { kind, v: 0, warned: false });
    exposure.v = Math.min(1, exposure.v + dt / EXPOSE_T);
    if (!exposure.warned) {
      exposure.warned = true;
      warnExposure(e, kind);
    }
    exposure.puffT -= dt;
    if (exposure.puffT <= 0) {
      exposure.puffT = 0.45 - exposure.v * 0.25;
      puff(kind);
    }
    if (exposure.v >= 1) turnBack(e);
  } else {
    exposure.v = Math.max(0, exposure.v - dt / 2);
    if (!e) exposure.warned = false;
  }
  showExposure();
}

function warnExposure(e, kind) {
  const own = keeper(kind);
  const name = ITEMS[own || e.outfit].name.toLowerCase();
  const r = RECIPES.find((x) => x.item === e.outfit);
  const start = kind === 'cold' ? "Brrr! It's bitter cold here." : "Phew! The ground's hot enough to cook on.";
  muse(
    own
      ? `${start} My ${name} is in my bag. I should put it on (E)!`
      : `${start} I need a ${name}. The ${r.maker} could sew one from ${listNeeds(r.needs)}.`,
  );
}

// Frosty breath and shivers in the cold; sweat and smoke in the heat.
function puff(kind) {
  const x = player.x + (player.dir === 'left' ? -4 : player.dir === 'right' ? 4 : 0);
  if (kind === 'cold') {
    particles.push({ type: 'steam', x, y: player.y - 17, vx: (rand() - 0.5) * 8, vy: -8, life: 0, max: 0.9 });
  } else {
    particles.push({
      type: 'smoke',
      x: player.x + (rand() - 0.5) * 10,
      y: player.y - 8 - rand() * 10,
      vx: (rand() - 0.5) * 6,
      vy: -14,
      life: 0,
      max: 0.9,
    });
    if (rand() < 0.5)
      particles.push({
        type: 'spark',
        x,
        y: player.y - 18,
        vx: (rand() - 0.5) * 20,
        vy: 10,
        c: '#bfe6ff',
        c2: '#7ab8e0',
        life: 0,
        max: 0.4,
      });
  }
}

// Back aboard: onto a saddled dragon waiting close by if there is one, or else the longship.
function turnBack(e) {
  if (state.fade) return;
  muse(e.back);
  fadeTo(() => {
    const out = state.indoors ? outsideDoor(state.indoors) : player;
    state.indoors = null;
    Object.assign(player, { x: out.x, y: out.y, fishing: null, chop: null, nock: null, swimming: false });
    Object.assign(exposure, { v: 0, warned: false });
    const d = dragons.find(
      (b) => b.stage === GROWN && b.perched && b.saddled && Math.hypot(b.x - player.x, b.y - player.y) < 360,
    );
    if (d) {
      Object.assign(player, standSpotNear(player, d.x, d.y + 12));
      return mount(d);
    }
    const deck = deckPos();
    stowPack();
    state.sail = { vx: 0, vy: 0, wakeT: 0, shoreT: 0, shore: null };
    shipObj.rider = player.look;
    Object.assign(player, { x: deck.x, y: shipObj.y, flying: true });
  });
}

function showExposure() {
  const v = exposure.v;
  exposureEl.hidden = v <= 0;
  document.body.classList.toggle('cold', v > 0 && exposure.kind === 'cold');
  document.body.classList.toggle('hot', v > 0 && exposure.kind === 'heat');
  document.body.style.setProperty('--exposure', v.toFixed(3));
  if (v <= 0) return;
  exposureEl.querySelector('span').textContent = EXPOSE[exposure.kind].label;
  exposureEl.setAttribute('aria-label', EXPOSE[exposure.kind].label.toLowerCase());
  exposureEl.setAttribute('aria-valuenow', Math.round(v * 100));
}
