# Numina (hidden-world-rpg)

## The game's files are ES modules

Every file in `js/` is an ES module with a scope of its own. None imports another directly: each takes what it uses
from the others from `js/game.js` (`import { player, state } from '../game.js'`), which re-exports every game file in
the order they run. The page loads `js/boot.js`, which imports `game.js` (so runs the whole list) and starts the game;
it also loads the dev tools in `js/dev/` when the address asks (`?dev`, `?editor`, `?gallery`). `js/core/crash.js` is
the one plain script, loaded first so it can catch the game failing to load; its names (`crashGame`, `gameRunning`)
are globals.

**Never write import or export lines by hand: run `npm run imports`** after adding a file, moving code, or using a
name from another file. `scripts/imports.mjs` works out what each file uses from the others, gives it exactly those
imports, and exports what other files and the browser tests use. `npm test` fails if any file is out of date. A name
only its own file uses stays private, so two files can each have their own `drawRow`; a name exported from two files,
or assigned in a file that only imports it, is an error the script names.

An import can only be read, so a value more than one file changes lives on `state` or `viewer` (see below).

**The order in `js/game.js` matters for code that runs as a file loads** (building a table, `defineFeature`, whose
order is the order features update in): it can only use files above it. Functions called later, while the game runs,
can come from anywhere. A new file goes into that list, then `npm run imports`; put new core files just before
`main.js` unless something above needs them while loading.

The browser tests and the browser console reach the game's names on `window` (`player`, `state`, `dev.help()`), put
there by `js/boot.js`. The game's own code never does.

## Where things are

`js/core/` is the engine (features and events, timers, collision, view and camera, particles, input, the frame loop,
audio, canvas helpers, the crash screen); `js/world/` the map, rooms, sky and islands; `js/player/` the player's
movement, tools and inventory; `js/dragons/`, `js/creatures/` and `js/npcs/`; `js/story/` story flags, quests and
shops; `js/ui/` the HUD, prompt, keys and touch controls and the panels; `js/art/` the art; `js/dev/` the
dev console, gallery and level editor. `js/game.js` lists every file in order, `js/main.js` only sets the world up as
the page loads, `js/render.js` draws a frame, `js/interactions.js` is what SPACE does, `js/save.js` saves, and
`js/boot.js` starts the game.

## Moving code between files

Move code in commits of its own, with no other change, so the move is easy to review, and run `npm run imports`
after it. The type-check baseline is kept per file, so moved code brings its known problems with it as "new" ones:
fix them (usually one JSDoc type), then run `npm run typecheck:baseline` in the same commit.

## How the game is wired

- **A part of the game registers itself** with `defineFeature` (`js/core/features.js`): its `update`, what it draws
  in the world (`worldItems`), its own `save`/`load` (kept under its id in the world part of the save), and the events
  it listens for. New parts should use it rather than adding calls to `update()` in `main.js` or fields to the save in
  `save.js`.
- **The save is in two parts** (`js/save.js`): the world, the same for every player, which co-op sends a guest, and
  the player's own (where they are, what they carry and know, which dragon follows them). A new saved field goes in
  the part it belongs to: would a guest in the host's world see it? The world part must load on its own, so nothing in
  `loadWorld` may read the player. `test/e2e/save.spec.mjs` checks a save comes back exactly, and the world alone.
- **Features talk through events** (`emitEvent` / `onEvent`); the list of events and who sends them is in
  `js/core/features.js`. Add to it when adding one.
- **Something worth noticing** (a thing burnt, a puddle frozen, an animal lured) says so with `moment(kind, x, y)`
  (`js/npcs/witness.js`), a kind with a row in `MOMENTS`: villagers who see it react, remember it and like the player
  more or less for it (`js/npcs/friendship.js`), and its `discovery` goes in the journal. Their lines are in
  `js/npcs/witness-lines.js`.
- **What SPACE does and the prompt** come from one ordered list, `INTERACTIONS` in `js/interactions.js`. Add an entry
  at the right priority rather than a branch in `action()` or `render()`.
- **Story progress** is one-time flags in `story` (`js/story/flags.js`, each listed with what sets it and what it opens), set
  with `setStoryFlag`. `stats` is for counters. A scripted line that should set a flag ends with a tag, like
  `"Don't forget your backpack!{set:momBag}"`; `npcSay` takes it out.
- **A value more than one file changes** lives on `state` or `viewer` (`js/core/state.js`, which lists each by the
  file that owns it). `state` is the game's, the world's (`state.clock`) or the player's (`state.indoors`,
  `state.sail`), listed apart because co-op treats them differently; `viewer` is this screen's own and never shared
  (`viewer.zoom`, `viewer.w`, `viewer.hintsOn`). A top-level `let` is only for what its own file changes: other files
  can read it but not assign to it.
- **Things in the world** (`objects`: trees, buildings, props) go in and out with `addObject` / `removeObject`
  (`js/world/objects.js`), never `objects.push`: that gives each one an id from its kind and place (`pine@4532,2896`),
  the same in every copy of the world, which co-op names changed objects by. Something that moves and is made again
  where it ended up brings its own `id`, as a grown dragon's does (`dragon#0`).
- **The ground**: what each kind of tile is like is its row of `TILE_KINDS` (`js/world/layers.js`): whether it's land,
  what it does when wet, frozen or burnt, its temperature, how it slows you and sounds underfoot. Ask a property, never
  name a kind. Change a tile with `setTile` / `setTileAt`, never by writing to `map`; for a change that wears off (ice,
  burnt grass, crusted lava), use `changeGround` (`js/world/ground.js`), which changes it back, repaints it and saves
  it. A puddle lies over a tile without changing its kind (`addPuddle`, `js/world/puddles.js`). What's happening on a
  tile (wet, frozen over, burning, burnt, charged) and what it's like underfoot (`footing`) are answered in
  `js/world/conditions.js`. What an effect does to the ground is a row of `GROUND` in `js/world/reactions.js`. Each
  tile also has a height (`heightAt`); cliff faces are cast from heights (`castFaces` in `js/world/terrain.js`).
- **Things** (trees, bushes, boulders, brambles): what each kind is like (what it burns in, which tool works it, what a
  roar does to it) is a row of `THING_KINDS` in `js/world/things.js`. Ask `likeOf(o).burns` rather than naming kinds,
  and give a new kind a row. An item's own ways (`sinks`, `burns`, `melts`) are on its row of `ITEMS`. What effects do
  to either is a row in `js/world/reactions.js`.
- **Game moments a little later** use `schedule(seconds, fn)` (`js/core/timers.js`), on game time. `setTimeout` is
  only for page timing, like toasts.

## Tests

`npm test` runs ESLint (`eslint.config.mjs`) and the Prettier check (run `npm run format` to format), then the Node tests (`test/*.test.mjs`), including the import check (above) and the type check (`jsconfig.json`): it fails on any type-check
problem not already in `test/typecheck-baseline.json`. Fix a new one, or for a false alarm add a JSDoc type
(`/** @type {HTMLInputElement} */`); never add to the baseline by hand. After fixing known ones, run
`npm run typecheck:baseline`. `npm run test:e2e` runs the browser tests in `test/e2e/` (Playwright, desktop
Chromium and iPhone WebKit) against the real game. **On this computer, run only the ones that cover the change**, on
desktop (`npx playwright test ground --project desktop-chrome`), never the whole lot: a full run takes over the
computer, and the game being played on it stutters. The deploy runs them all. Add one when fixing a bug.
`test/e2e/game.mjs` has the helpers. To wait for something timed in the game (a line Mom says a few seconds on, a
landing), play game time forward with `game.play(seconds)` or `game.playUntil(() => ...)` rather than waiting real
seconds: on a slow machine (the CI runner's WebKit) the game falls behind the clock. The first time, install the browsers with `npx playwright install chromium webkit`.

**Leave nothing running when you're done.** Headless browsers and game servers left behind slow the computer down.
A script that drives the game with Playwright closes its browser in a `finally`, so an error can't leave it open; a
server you start yourself (`node server.mjs` on a spare port, for looking at something) is stopped as soon as you've
looked. After a test run or a script, check with `pgrep -fl 'chrome-headless|headless_shell|server.mjs'` and stop
anything of yours that's still there.
The deploy workflow runs the quick checks (`npm test`) and every browser test (split four ways, side by side), so a
failing one blocks the deploy. The browser tests also run on the built game
(`built-chrome`, built by `scripts/build.mjs` into `.dist-test/`), since that's what players get: the modules bundled
into one minified file (rolldown), which the build checks still runs the files in `js/game.js`'s order.

To look over the art after changing it, open the gallery (`?gallery`): every sprite, character and the ground round
each place on the map.

To reach a point in the game quickly, in a test or by hand, use the dev console (`?dev`, `js/dev/dev.js`): `game.at('leftHome')`
in a test, `?dev&at=firstDragon` in the address, `dev.help()` in the browser console. Add a story point to
`DEV_SCENARIOS` rather than setting up the same state by hand in several tests.

## Commits

Commit as the repo's configured git user, with no `Co-Authored-By` trailer and no "Generated with Claude Code" line.
Pushing to `master` deploys (see `.github/workflows/deploy.yml`).
