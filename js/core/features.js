// Features: each part of the game registers itself once with defineFeature, and the game's loop, drawing and saving
// call it through the hooks it gives, instead of every part being wired into main.js and save.js by hand. And the
// event bus, which features use to hear about things without the code that does them knowing they exist. First in
// js/game.js, so any file can register as it loads.
//
//   defineFeature({
//     id: 'stew',                          // unique, and its key in the save
//     update(dt) {},                       // every frame, features in the order they're defined (js/game.js's)
//     worldShadows(cx, cy) {},             // shadows on the ground, under everything standing
//     worldItems(cx, cy) { return []; },   // things to draw in the world, sorted by y with everything else
//     worldOver(cx, cy) {},                // over the world: emotes (in the view's coordinates)
//     save() { return data; },             // what to keep in the save, in its world part (js/save.js)
//     load(data) {},                       // given back on Continue; undefined if the save has none
//     on: { morning({ atHome }) {} },      // events it listens for (see the list below)
//   });

/** @typedef {{ id: string, update?: (dt: number) => void, worldItems?: (cx: number, cy: number) => any[],
 *   worldShadows?: (cx: number, cy: number) => void, worldOver?: (cx: number, cy: number) => void,
 *   save?: () => any, load?: (data: any) => void, on?: Record<string, (detail?: any) => void> }} Feature */

/** @type {Feature[]} */
const FEATURES = [];

/** @param {Feature} f */
export function defineFeature(f) {
  if (FEATURES.some((g) => g.id === f.id)) throw new Error(`The feature "${f.id}" is defined twice`);
  FEATURES.push(f);
  for (const [name, fn] of Object.entries(f.on || {})) onEvent(name, fn);
  return f;
}

export function updateFeatures(dt) {
  for (const f of FEATURES) f.update?.(dt);
}

export function featureWorldItems(cx, cy) {
  return FEATURES.flatMap((f) => f.worldItems?.(cx, cy) || []);
}

export function drawFeatureShadows(cx, cy) {
  for (const f of FEATURES) f.worldShadows?.(cx, cy);
}

export function drawFeaturesOver(cx, cy) {
  for (const f of FEATURES) f.worldOver?.(cx, cy);
}

// Each feature's save data, by its id, for the save file.
export function saveFeatures() {
  return Object.fromEntries(FEATURES.filter((f) => f.save).map((f) => [f.id, f.save()]));
}

export function loadFeatures(saved = {}) {
  for (const f of FEATURES) f.load?.(saved[f.id]);
}

// ---------- events ----------

// The events, who sends them, and what they carry:
//   newGame   a new game has started, at home in the morning                     the start screen, dev.start
//   morning   { atHome }: woken after a night's sleep, at home or the hermit's     sleep(), dev.nextDay
//   storyFlag the flag's name: a story flag was just set                         setStoryFlag (js/story/flags.js)
//   spilled   { x, y }: water has been tipped out on a floor indoors              js/world/puddles.js
//   moment    { kind, x, y, thing?, animal? }: something worth noticing happened  moment() (js/npcs/witness.js)
//   witnessed { npc, kind, tone, theirs }: a villager saw a moment; `theirs` if it was
//             done to their things, `tone` how it struck them               js/npcs/witness.js
//   friendship { npc, hearts }: a villager likes the player a heart more          js/npcs/friendship.js
//   questStep { quest, step }: a step of a quest in the journal has just been done  js/story/journal.js
//   groundChanged  [[x, y], ...]: tiles that have just changed kind              js/world/ground.js
const EVENT_LISTENERS = new Map();

export function onEvent(name, fn) {
  if (!EVENT_LISTENERS.has(name)) EVENT_LISTENERS.set(name, []);
  EVENT_LISTENERS.get(name).push(fn);
}

// Tells every listener, in the order they started listening.
export function emitEvent(name, detail) {
  for (const fn of EVENT_LISTENERS.get(name) || []) fn(detail);
}
