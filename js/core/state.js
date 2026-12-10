// The game's shared state: the values that more than one file changes (which room the player is in, whether they're
// sailing or flying, the time of day, the zoom...). Each starts out, and is mostly looked after, in the file listed
// beside it, which sets it as it loads. Keeping them here, rather than as `let`s in that file, is what lets other
// files change them: an import can only be read.
//
// `state` is the game's, in two kinds. Co-op cares which: the world's is the same for every player, and the player's
// becomes each player's own in Stage 2 (docs/roadmap.md, Phase 7).
//
//   the world's
//     main.js                time, eggStage
//     world/sky.js           clock, dayCount
//     world/ruin.js          ruinNight
//     dev/level.js           level (what the level editor puts in place of the story; unset in the game)
//   the player's
//     main.js                flight, passenger, sail, hop, carried, follower
//     world/buildings.js     indoors, fade
//     creatures/pirates.js   plunder
//     dragons/tricks.js      PLASMA, BREATH
//     player/bag.js          hand
//     player/craft.js        autoPick, hittables, ores
//     player/dye.js          dyeFor
//     player/fishing.js      lureChoice
//     player/speech.js       playerSayT
//     player/wear.js         outfit
//     story/trade.js         coins
//     story/home.js          momNagT
//     npcs/mom-dialogue.js   momSession
//     save.js                conversationId

/** @type {Record<string, any>} */
export const state = {};

// `viewer` is this screen's own: how it shows the game and what its player is doing with the controls, never sent to
// or shared with anyone.
//
//   core/view.js           zoom, w, h (how many world pixels the view spans)
//   core/input.js          pointer, pointerId, pointerDownAt, touchBoost, stickOn
//   player/bag.js          hudArt, hudPixel
//   ui/map.js              lastReveal, fogDirty, mapBase
//   ui/naming.js           naming
//   ui/prompt.js           hintsOn
//   world/ambience.js      musicHere
//   dev/editor.js          bareSea (the sea without its waves, for the editor's pictures of sea creatures)

/** @type {Record<string, any>} */
export const viewer = {};

// Safe browser storage helpers: private browsing or blocked cookies throw SecurityError / QuotaExceededError.
export function storageGet(key, fallback = null) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}

export function storageSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    return false;
  }
}
