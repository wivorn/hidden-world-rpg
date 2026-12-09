// The game's shared state: the values that more than one script changes (which room the player is in, whether
// they're sailing or flying, the zoom, the time of day...). Each starts out, and is mostly looked after, in the
// script listed beside it, which sets it as it loads. Keeping them here, rather than as `let`s in that script, is
// what lets other scripts change them once the scripts are ES modules, whose imports can only be read.
//
//   core/input.js          pointer, pointerId, pointerDownAt, touchBoost, stickOn
//   core/view.js           zoom, viewW, viewH
//   creatures/pirates.js   plunder
//   dragons/tricks.js      PLASMA, BREATH
//   dev/editor.js          bareSea (the sea without its waves, for the editor's pictures of sea creatures)
//   dev/level.js           level (what the level editor puts in place of the story; unset in the game)
//   main.js                time, flight, passenger, sail, hop, eggStage, carried, follower
//   npcs/mom-dialogue.js   momSession
//   player/bag.js          hand, hudArt, hudPixel
//   player/craft.js        autoPick, hittables, ores
//   player/dye.js          dyeFor
//   player/fishing.js      lureChoice
//   player/speech.js       playerSayT
//   player/wear.js         outfit
//   save.js                conversationId
//   story/home.js          momNagT
//   story/trade.js         coins
//   ui/map.js              lastReveal, fogDirty, mapBase
//   ui/naming.js           naming
//   ui/prompt.js           hintsOn
//   world/ambience.js      musicHere
//   world/buildings.js     indoors, fade
//   world/ruin.js          ruinNight
//   world/sky.js           clock, dayCount

/** @type {Record<string, any>} */
export const state = {};
