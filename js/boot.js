// The page's script: runs the game's files (js/game.js lists them, in order), then starts the game, sizing the screen
// and running the first frame, and loads the dev tools when the address asks for them.

import { resize, startLoop } from './game.js';

import * as game from './game.js';

// The game's names on window too, for the browser tests and the browser console (`player`, `state`, `dev.help()`);
// the game's own code imports them instead. Getters, so a value its file changes (`promptText`) is always current.
function expose(names) {
  for (const name of Object.keys(names)) {
    // never in place of the browser's own; an element's id (window.bag for <div id="bag">) gives way, as it did to
    // the game's names before they were modules
    if (Object.hasOwn(window, name)) continue;
    Object.defineProperty(window, name, { get: () => names[name], configurable: true });
  }
}
expose(game);

resize();
startLoop();

// index.html?editor opens the level editor over the game; ?dev adds the dev console (dev.help() in the browser
// console), and ?dev&at=firstDragon starts there; ?gallery shows every sprite the game has built.
const ask = new URLSearchParams(location.search);
(async () => {
  if (ask.has('editor')) {
    document.documentElement.classList.add('editor');
    document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'editor.css' }));
    expose(await import('./dev/level.js'));
    expose(await import('./dev/editor.js'));
    expose(await import('./dev/sandbox.js'));
  }
  if (ask.has('dev')) expose(await import('./dev/dev.js'));
  if (ask.has('gallery')) expose(await import('./dev/gallery.js'));
  if (ask.has('tools')) expose(await import('./dev/tools.js'));
})().catch((e) => crashGame(e, 'load'));
