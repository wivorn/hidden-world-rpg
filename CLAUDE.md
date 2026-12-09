# Numina (hidden-world-rpg)

## The game scripts share one global scope

The game in `js/` has no modules and no build step: `index.html` loads each file as a plain deferred `<script>`, in
order (only `js/analytics.js` is a module, and `js/core/crash.js` isn't deferred), and `?editor` adds `js/dev/level.js` and `js/dev/editor.js` the same way. Every top-level
`function`, `const`, `let` and `class` in all of them, and in the inline scripts in `index.html`, lands in one global
scope.

So a name declared at the top level of two files collides:

- A second `function` with the same name silently replaces the first, for every caller, in whichever file loads later.
  That is how trees stopped falling: `pirates.js` declared its own `fell(c, asleep)`, which replaced `craft.js`'s
  `fell(o)`.
- A second `const` or `let` stops the whole page from loading.

**Before adding or renaming any top-level name in these files, search all of `js/` and `index.html` for it**
(`grep -rnw NAME js/ index.html`). If the name is already taken, choose a more specific one (`knockDown`, `thawIce`,
`letGoOfFin`, `warnTooDeep` are the renames that fixed the last clashes). The same goes for a second declaration of a
name inside one file.

`npm test` checks this (`test/global-names.test.mjs`) and fails on any name declared twice. Run it after changing the
game scripts. The deploy workflow runs it too, so a clash blocks the deploy.

## Where things are

`js/core/` is the engine (features and events, timers, collision, view and camera, particles, input, the frame loop,
audio, canvas helpers, the crash screen); `js/world/` the map, rooms, sky and islands; `js/player/` the player's
movement, tools and inventory; `js/dragons/`, `js/creatures/` and `js/npcs/`; `js/story/` story flags, quests and
shops; `js/ui/` the HUD, prompt, keys and touch controls and the panels; `js/art/` the art; `js/dev/` the
dev console, gallery and level editor. `js/main.js` only sets the world up as the page loads, `js/render.js` draws a
frame, `js/interactions.js` is what SPACE does, `js/save.js` saves, and `js/boot.js` (loaded last) starts the game.

## Moving code between files

The code is being split into folders (`js/core/` first; see Phase 3 of `docs/roadmap.md`). A new script needs a
`<script defer>` tag in `index.html`, and the order matters for code that runs as the file loads: it can only use
names from files above it. Functions called later, while the game runs, can live anywhere. Put new core files just
before `main.js` unless something above needs them while loading.

Move code in commits of its own, with no other change, so the move is easy to review. The type-check baseline is kept
per file, so moved code brings its known problems with it as "new" ones: fix them (usually one JSDoc type), then run
`npm run typecheck:baseline` in the same commit.

## How the game is wired

- **A part of the game registers itself** with `defineFeature` (`js/core/features.js`): its `update`, what it draws
  in the world (`worldItems`), its own `save`/`load` (kept under its id in the save), and the events it listens for.
  New parts should use it rather than adding calls to `update()` in `main.js` or fields to `snapshot()` in `save.js`.
- **Features talk through events** (`emitEvent` / `onEvent`); the list of events and who sends them is in
  `js/core/features.js`. Add to it when adding one.
- **What SPACE does and the prompt** come from one ordered list, `INTERACTIONS` in `js/interactions.js`. Add an entry
  at the right priority rather than a branch in `action()` or `render()`.
- **Story progress** is one-time flags in `story` (`js/story/flags.js`, each listed with what sets it and what it opens), set
  with `setStoryFlag`. `stats` is for counters. A scripted line that should set a flag ends with a tag, like
  `"Don't forget your backpack!{set:momBag}"`; `npcSay` takes it out.
- **A value more than one script changes** lives on `state` (`js/core/state.js`, which lists them by the script that
  owns each): `state.indoors`, `state.sail`, `state.zoom`. A top-level `let` is only for what its own file changes;
  other files can read it, but once the scripts are ES modules they won't be able to assign to it.
- **Game moments a little later** use `schedule(seconds, fn)` (`js/core/timers.js`), on game time. `setTimeout` is
  only for page timing, like toasts.

## Tests

`npm test` runs ESLint (`eslint.config.mjs`) and the Prettier check (run `npm run format` to format), then the Node tests (`test/*.test.mjs`), including the type check (`jsconfig.json`): it fails on any type-check
problem not already in `test/typecheck-baseline.json`. Fix a new one, or for a false alarm add a JSDoc type
(`/** @type {HTMLInputElement} */`); never add to the baseline by hand. After fixing known ones, run
`npm run typecheck:baseline`. `npm run test:e2e` runs the browser tests in `test/e2e/` (Playwright, desktop
Chromium and iPhone WebKit) against the real game; run them after changing the game, and add one when fixing a bug.
`test/e2e/game.mjs` has the helpers. The first time, install the browsers with `npx playwright install chromium webkit`.
The deploy workflow runs both, so a failing test blocks the deploy. The browser tests also run on the built game
(`built-chrome`, built by `scripts/build.mjs` into `.dist-test/`), since that's what players get: the scripts joined in
`index.html`'s order into one minified file.

The art test (`test/e2e/art.spec.mjs`) compares every gallery group (`?gallery`) with the pictures in `test/e2e/art/`.
A refactor must leave them all unchanged. After changing the art on purpose, check the before/after/diff pictures in
the report (`npx playwright show-report`), then record them with `npm run test:art:update` and commit the new PNGs.

To reach a point in the game quickly, in a test or by hand, use the dev console (`?dev`, `js/dev/dev.js`): `game.at('leftHome')`
in a test, `?dev&at=firstDragon` in the address, `dev.help()` in the browser console. Add a story point to
`DEV_SCENARIOS` rather than setting up the same state by hand in several tests.

## Commits

Commit as the repo's configured git user, with no `Co-Authored-By` trailer and no "Generated with Claude Code" line.
Pushing to `master` deploys (see `.github/workflows/deploy.yml`).
