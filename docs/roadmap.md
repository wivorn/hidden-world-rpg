# Improvement roadmap

Written 9 Dec 2026; Phase 3 rewritten the same day as one sequenced restructure before co-op.

One ordered checklist that merges the four planning docs. Each item links to the doc with the details:

| Tag | Doc |
|---|---|
| **PR** | [production-readiness.md](production-readiness.md) — player safety, TypeScript, modules, content as data, scale |
| **EN** | [engineering.md](engineering.md) — dev workflow, code structure, habits |
| **MP** | [multiplayer-coop.md](multiplayer-coop.md) — host-and-join co-op, Stage 1 |
| **AR** | [procedural-art.md](procedural-art.md) — improving the code-drawn art |

**How the order was chosen:**

1. Protect players first.
2. Then build the safety net that makes every later change cheap to check.
3. Then restructure, all of it, in small tested steps: shared systems, features in modules, one game state, ES
   modules and a build.
4. Then add co-op on top of the new structure.
5. Then grow the art, the content and the world.

Each phase depends on the ones before it, except the art track (Phase 5), which can run alongside any of them.

**Saves aren't kept compatible during the rework.** The feature registry, one game state and stable ids will reshape
the save, so the format can change freely and an old save may simply be reset. Save migrations, backups,
export/import and persistent storage wait until the format settles (see [Deferred](#deferred)).

**Multiplayer model:** co-op follows the host-and-join model chosen in MP, where the host's browser runs the world. It
replaces the dedicated game server in [PR F4](production-readiness.md#f4-game-server-prototype), which is only worth revisiting
for large public worlds.

---

## Phase 1: don't freeze (a day)

- [x] **Error screen.** Wrap `frame()` in try/catch, add `window.onerror` and `unhandledrejection` handlers, and show
  a "reload" screen instead of a frozen game. [PR A4](production-readiness.md#a4-crash-handling)
- [x] **Error reporting.** Send errors to Sentry, tagged with the commit hash. Every later phase moves
  code around, so this shows what broke for players. [PR A4](production-readiness.md#a4-crash-handling)

## Phase 2: safety net and dev speed (1–2 weeks)

Every later phase moves code around, so first make breakage show up in seconds, not in play.

- [x] **Dev console.** `?dev` loads `js/dev/dev.js`: `dev.give`, `tp`, `time`, `nextDay`, `flag`, `skip`, `start`, `state` and `help`. [EN#1](engineering.md#1-a-dev-console-behind-dev)
- [x] **Story points instead of save fixtures.** `?dev&at=leftHome` starts a new game at a story point (`newGame`,
  `leftHome`, `firstDragon`), set up by the game's own code, so they stay current while the save format changes.
  The browser tests use them (`game.at()`). Add points as the story needs them. [EN#2](engineering.md#2-save-fixtures)
- [x] **Browser tests in the repo.** Playwright in `test/e2e/`, on desktop Chromium and iPhone WebKit, run by CI before the
  deploy, with:
  - a smoke test: a new game starts, Mom speaks, the hero walks, no errors;
  - the crash screen;
  - scenario tests for recent bugs: trees falling, chest transfers, the stew gate, hints and action buttons on touch
    screens.
  [EN#3](engineering.md#3-browser-tests-in-the-repo), [PR A1](production-readiness.md#a1-smoke-test-in-ci)
- [x] **Type check.** `jsconfig.json` with `checkJs` (non-strict), run by `npm test`. The 251 problems found on the
  first run (none real bugs: DOM lookups and arrays it can't type) are a baseline in `test/typecheck-baseline.json`;
  only new problems fail. The baseline shrinks as code is fixed or moved to `.ts` in Phase 3. It doesn't catch a
  `function` declared in two scripts, so the name-clash test stays. [PR B1](production-readiness.md#b1-type-check-part-1)
- [x] **Lint.** ESLint (`eslint.config.mjs`), run first by `npm test`. Set up for scripts sharing one global scope:
  undefined and unused top-level names are left to the type check and the name-clash test. Its first run found a dead
  `else if` in the prompt chain and three unused variables, now removed. [PR B3](production-readiness.md#b3-linting-and-formatting)
- [x] **Format.** Prettier (`.prettierrc.json`: 120 columns, single quotes) over all the code, checked by `npm test`;
  `npm run format` formats. Markdown, the lockfile and generated files are left alone (`.prettierignore`). [PR B3](production-readiness.md#b3-linting-and-formatting)
- [x] **Debug overlay.** With `?dev`, the backquote key (or `dev.overlay()`) draws collision boxes, reaches (green when in
  reach), the room's bounds and the player's standing point, with frame time and position in a corner. [EN#4](engineering.md#4-debug-overlays-under-dev)
- [x] **Art gallery and art test.** `?gallery` shows every sprite the game builds (about 3,900 pictures: characters in
  every direction and pose, every `SPR` entry, the ground round each place on the map, seeded sprites over 40 seeds).
  `test/e2e/art.spec.mjs` compares one sheet per group with saved pictures in `test/e2e/art/`, so any change to the
  art shows as before/after/diff in the report, and refactors can't change it unnoticed. [AR#1](procedural-art.md#1-make-quality-visible)

## Phase 3: structure (6–8 weeks)

Everything co-op and later content build on: shared systems, features in modules of their own, one game state, then
ES modules and a real build. Pure moves and behaviour changes go in separate commits, and every step is checked by
the browser tests and the art test (which must not change). The steps are in order: each one makes the next cheaper.

### 3a. Carve out the core

Pure moves out of `js/main.js` of the code everything else calls (it uses names from 43 scripts, and 44 use its).

- [x] **`defer` on every script tag** but `crash.js`, which has to be listening first. Same order, but the page parses
  first, and deferred classic scripts and module scripts then run in one document order, which lets files become
  modules one at a time later. The `?editor`, `?dev` and `?gallery` loaders wait for `DOMContentLoaded`. [PR A6](production-readiness.md#a6-faster-loading)
- [x] **Core files** in `js/core/`, `main.js` down from 6,660 to 6,233 lines:
  - `collision.js`: the collider grid (from `world.js`), `blocked`, `canStand`, `move`, `faceToward`, `boxDist`,
    `standSpotNear`;
  - `view.js`: the canvases, zoom, the camera and `resize`;
  - `particles.js`: the particle list, `updateParticles`, `drawParticles`, `dust` and `burst`;
  - `input.js`: keys and pointer held, `readInput`, and the touch joystick (with a new browser test driving real
    touches).

  The key and pointer listeners stay in `main.js`, since what a key or tap does is game logic; they follow the
  interaction list (3b). The frame loop and the render pipeline come apart in 3b and 3d. [EN#10](engineering.md#10-group-code-by-feature-not-by-layer), [PR D2](production-readiness.md#d2-split-jsmainjs)

### 3b. Shared systems

Built first with `stew.js` and `chest.js` as their first users, which then serve as the template. (The stool is a
player mode, so it joins in 3d.)

- [x] **Feature registry.** `defineFeature({ id, update, worldItems, save, load, on })` in `js/core/features.js`, run
  by the main loop, `drawWorld` and the save code. The stew and the chest use it, and the chest's and the stew's save
  data now live under the feature's id. The other ~60 calls in `update()` and the rest of `save.js` move over as their
  features do (3c). [EN#11](engineering.md#11-every-feature-registers-itself-with-the-same-hooks), [PR D4](production-readiness.md#d4-systems-in-a-list)
- [x] **Interaction list.** `js/interactions.js`: one ordered list of `{ id, when, prompt, act, can }` gives both the
  prompt and what SPACE does, replacing the ~55-branch `action()` chain and the matching prompt chain in `render()`.
  Checked against the old chains at about 79,000 spots in six story states. Still to come: `guestOk` (with co-op, in
  Phase 4), and touch labels instead of the touch buttons parsing the prompt text. [EN#11](engineering.md#11-every-feature-registers-itself-with-the-same-hooks)
- [x] **Event bus.** `emitEvent` / `onEvent`: `newGame` (the stew serves breakfast), `morning` (`sleep()` no longer
  calls the stew) and `storyFlag` (the journal checks at once). The journal still works its quests out from the game
  every half second, on purpose: its conditions read the backpack, the dragons, the egg stage and more, which aren't
  all events. [EN#12](engineering.md#12-features-talk-through-events)
- [x] **Story state.** `js/story/flags.js`: eleven one-time flags moved out of `stats` (which keeps the counters) into
  `story`, each listed with what sets it and what it opens up, and set with `setStoryFlag`. Scripted lines that set one
  end with a tag (`{set:momBag}`), which `npcSay` takes out; only Mom's live replies, which can't carry tags, are still
  matched by topic. The stew keeps its own state. The story moments that ran on `setTimeout` (Mom's greeting and
  morning lines, the ruin egg rising, the whirlpool, reward sounds) run on game time with `schedule` (`js/core/timers.js`).
  [EN#15](engineering.md#15-story-progress-as-named-state)

### 3c. Features into modules

Out of `js/main.js` one feature per commit, smallest and least tangled first, grouped by what the code does (the
section headers in `main.js` didn't match their contents). `main.js` went from 6,660 lines to 137: it only sets the
world up as the page loads, and `js/boot.js` starts the game once every script has loaded. [EN#10](engineering.md#10-group-code-by-feature-not-by-layer)

- [x] **Small ones.** Sheep and the dog (`js/creatures/`, registered as features with their own saves), the start
  screen and naming a hatchling (`js/ui/`).
- [x] **Middle ones.** Sailing (`js/player/`); `world.js` split into `js/world/` in its own load order, plus
  `buildings.js`; the first morning at home (`js/story/home.js`); NPC routines, speech and Mom's live dialogue
  (`js/npcs/`).
- [x] **Dragons** into `js/dragons/`: `riding`, `tricks`, `eggs`, `fire`, `baby`, `fetch` and `grown` out of `main.js`,
  with `breath`, `roost`, `nursery`, `genes`, `dragonfood` and `dragonlog`.
- [x] **The rest into place.** `js/core/` (features, timers, collision, view, particles, input, loop, audio, pixel,
  crash), `js/world/` (terrain, rooms, tiles, chunks, objects, buildings, sky, seasons, emitters, ambience, one file per
  island), `js/player/`, `js/creatures/`, `js/story/` (flags, home, stew, journal, trade), `js/npcs/`, `js/ui/`
  (prompt, menu, keys, touch, icons, start, naming, title, map), `js/art/` and `js/dev/` (the dev console,
  gallery and level editor). At the top of `js/` only `main.js`, `interactions.js`, `render.js`, `save.js`, `boot.js`
  and `analytics.js` are left.
- [ ] **Content tables** (`js/content/`: items, recipes, prices, lines, looks, species): Phase 6, content as data.
- Not done, on purpose: a namespace object per feature (`Sheep.update()`). The ES modules in 3e give every file its own
  scope, which ends name clashes anyway, so renaming every call site now would be undone there. The actor parameter
  goes with the player modes in 3d.

### 3d. State, modes and rendering

- [x] **One game state.** The 44 top-level `let`s that other scripts assign (`fade`, `sail`, `indoors`, `zoom`, the
  clock, the time...) are fields of `state` (`js/core/state.js`, listed by owner), done by a scope-aware codemod over
  1,907 references. ES module imports are read-only, so this had to come before 3e. [PR D3](production-readiness.md#d3-one-game-state)
- [x] **Player modes.** `js/player/modes.js`: diving, flying, sitting, plundering, sailing and on foot, each with its
  update, SPACE and prompt, replacing the three chains in `update()`, `action()` and `render()`. Not done: the
  guards in the `near…()` checks, which differ check by check (some allow swimming, some don't), so a shared
  `canInteract` would change what's possible where; they go as each check is next touched.
  [EN#14](engineering.md#14-the-players-mode-as-one-value)
- [x] **Render layers.** Features draw through `worldShadows`, `worldItems` and `worldOver`; the sheep and the dog do.
  The prompt is worked out at the end of `update()`, so `render()` only draws. The speech bubbles are still placed
  there: they follow the camera, which is drawing. The other lists in `drawWorld` (drops, hens, wildlife, crops, sea
  life, pirates, dragons) move over when those systems register as features.
  [EN#16](engineering.md#16-keep-updating-drawing-and-the-page-separate)
- [x] **Seeded random.** `rand()` (`js/core/random.js`) replaces `Math.random()` in the game; `?seed=n` replays a run
  from the start and `dev.seed(n)` restarts the numbers. [PR D5](production-readiness.md#d5-fixed-time-step)
- [x] **A cap on the step.** A slow frame runs as several steps of at most 1/60 s, so the game plays the same at 30
  frames a second as at 60. [PR D5](production-readiness.md#d5-fixed-time-step)
- [ ] **A fixed step with interpolated drawing.** Without interpolation a fixed 60 Hz update would halve how smooth the
  game looks on 120 Hz screens; interpolation needs a previous position for everything that moves, which is easier
  once the code is in modules.
- [x] **Split `sprites.js`** into `js/art/`: palette, buildings, food, furniture, nature, regions, stormcrown, props,
  tinkering, animals, night-animals, farming, characters and registry, in the same load order.
  [EN#10](engineering.md#10-group-code-by-feature-not-by-layer)
- [ ] **Actor parameter.** Functions taking the player as a parameter: for co-op Stage 2 (Phase 7), where guests act
  in the world; Stage 1 guests only walk and look. [EN#13](engineering.md#13-pass-the-player-in)

### 3e. Modules and the build

- [x] **ES modules.** Every game file is a module. Modules run in the order of their imports, not `index.html`'s,
  and 145 statements in 50 files read another file's `const`/`let` as they load, so the plan was to move that setup
  into `init()` functions first. Not needed: no file imports another directly. Each imports what it uses from
  `js/game.js`, which re-exports every file in the old order, so the files run in exactly that order (the browser
  skips an import of a module still running). `scripts/imports.mjs` writes every import and export line from scope
  analysis (`npm run imports`; `npm test` checks they're current), exporting only what other files and the tests use,
  so the rest is private to its file. Before it: the level editor stopped replacing game functions on `window`
  (`state.level`, `loop.update`). Checked against the classic scripts with the same seed and hand-stepped frames: the
  same prompt at 6,724 spots across four story points, and the same world after a scripted walk, down to the next
  random number, from both the source and the build. [PR D6](production-readiness.md#d6-es-modules-and-typescript-files-several-sessions)
- [x] **Retire the stopgaps.** The name-clash test is gone (a name exported from two files fails the import check),
  ESLint's `no-undef` and unused-variable checks are on for the game (they found one dead constant), and the
  exceptions for shared globals are gone. `js/globals.d.ts` stays, for what the page adds to `window` (Sentry,
  analytics). [PR B1](production-readiness.md#b1-type-check-part-1)
- [ ] **TypeScript files.** Files become `.ts` as they're next worked on, `strict` per file once clean, and the
  type-check baseline (216) empties. [PR D6](production-readiness.md#d6-es-modules-and-typescript-files-several-sessions)
- [ ] **Direct imports, where they help.** Importing straight from the declaring file would show each file's real
  dependencies, but a file imported directly runs before the file importing it, so only files whose load-time code
  reads nothing from other files (`core/state.js`, the art palette) are safe to import that way; the `init()` move
  above would make the rest safe. Not needed for anything yet.
- [x] **Compression.** The server sends the game's files brotli- or gzip-compressed (1.8 MB of scripts down to about
  0.55 MB), checked on the live site through Firebase Hosting. `test/static.test.mjs`.
- [x] **The build.** `npm run build` (`scripts/build.mjs`) bundles the game's modules with rolldown (Vite's bundler)
  into one minified `js/game-<hash>.js` (1.7 MB of source to 0.9 MB, about 0.3 MB compressed), the dev tools into
  files of their own, and hashes `style.css`; Cloud Run serves
  the build (`SERVE_DIST=dist`), with hashed files kept for a year (`immutable`) and only `index.html` checked each
  time, so a returning player downloads nothing new and a deploy can't mix old and new scripts. The
  browser tests also run on the built game (`built-chrome`), and `test/build.test.mjs` checks the build.
  [PR A6](production-readiness.md#a6-faster-loading)
- [x] **Offline play.** The build's service worker (`scripts/sw.js`) keeps that build's files: the game loads with no
  network once it has loaded with one, and a new deploy is picked up on the next load. Checked by a browser test on the
  built game. [PR A7](production-readiness.md#a7-offline-play)
- [ ] **`CLAUDE.md` recipes.** Checklists for adding an item, interaction, quest, NPC line, building or island, written
  for the finished structure. [EN#9](engineering.md#9-recipes-in-claudemd)

### 3f. Ready for co-op

What Stage 1 needs from the code, found by measuring it on 9 Dec. Guests only walk and look in Stage 1, so most of the
co-op refactoring waits for Stage 2 (Phase 7); these three can't, and are safe to do now.

- [x] **Stable ids for objects.** The Stage 1 plan named a changed object by its place in `objects`, but places
  shift: taking a building down (`player/build.js`) removes one, and seasonal objects (`world/season.js`) and dragon
  roosts are added while the game runs, in an order host and guest needn't share. Every object now has an `id` from
  its kind and the place it was made (`pine@4532,2896`), and `objectById` finds it; objects go in and out only through
  `addObject` / `removeObject`. The world is built the same whatever the seed (2,634 objects), and objects a save puts
  back come back in their places, so no ids need saving; a grown dragon, which moves, is `dragon#<n>`.
  `test/e2e/world.spec.mjs` checks both. [PR F1](production-readiness.md#f1-ids-and-per-system-save-code)
- [x] **The save split into world and player.** The save mixed the world (clock, weather, drops, dragons) with the
  host's own player (position, backpack, belt, hand, outfit, dye, lure, journal), so sending a guest the world meant
  stripping the player parts by hand, which a new field would silently break. Now it's `{ world, player }`, loaded
  world first, and the world part loads on its own. Some world facts used to be worked out from the player as the
  game loaded, and are saved now: the backpack, belt and wall map taken from home, and the ship's silk sail and bell
  (the bow and tool upgrades are the player's). Which dragon follows them and the egg in their arms moved to the
  player; so did what each villager has given or told them, and the map they've explored. `stats` and the story flags
  stay with the world until Phase 7 sorts them. Saves from before (version 1) are sorted into the two as they load.
  `test/e2e/save.spec.mjs`: a save comes back exactly at three story points, an old save continues, and the world
  part alone makes the same world with nothing of the player in it. [PR F1](production-readiness.md#f1-ids-and-per-system-save-code)
- [x] **`state` split three ways.** This screen's own values (`zoom`, the view's size as `w`/`h`, the pointer and
  touch stick, `hintsOn`, the map's drawing, `musicHere`, `naming`, the HUD's art) moved to `viewer`, 386 references
  renamed by scope analysis. What's left on `state` is listed in `js/core/state.js` as the world's (`time`, `clock`,
  `dayCount`, `ruinNight`, `eggStage`) or the player's (`flight`, `indoors`, `sail`, `hop`, `fade`, `follower`,
  `carried`, `hand`, `outfit`, `coins`...), which become fields of each player in Stage 2. Checked step for step
  against the game before: the same prompts and the same world.

## Phase 4: co-op Stage 1 (1–2 weeks)

Friends join the host's world, explore it, and see each other. It builds on Phase 3: the interaction list (`guestOk`),
stable ids and the world part of the save to send, and the browser tests (two pages).

- [ ] **WebSocket relay.** `/api/play` in `server.mjs` with rooms in memory, the `ws` dependency, and `--timeout 3600` on deploy. [MP](multiplayer-coop.md#server--servermjs-viteconfigmjs-packagejson)
- [ ] **Client connection.** Connect, reconnect, and connect straight to Cloud Run when the page comes from Firebase Hosting. [MP](multiplayer-coop.md#client--new-jscoopjs-load-after-savejs-in-indexhtml)
- [ ] **Hosting and joining.** A "Play together" panel with the room code and link, and a join start screen for `?join=CODE`. [MP](multiplayer-coop.md#hosting-and-joining-ui--indexhtml-stylecss-jscoopjs)
- [ ] **Avatars and chat.** Other players' avatars, name tags and chat bubbles, plus the world updates the host sends (time, objects, drops). [MP](multiplayer-coop.md#draw--jsmainjs)
- [ ] **Guest limits.** Guests never save and can only use interactions marked `guestOk`. [MP](multiplayer-coop.md#guest-mode-guards)
- [ ] **Co-op tests.** Relay tests and a two-page browser test. [MP](multiplayer-coop.md#verification)

## Phase 5: art quality (parallel track, any time from now)

- [ ] **Colour ramps and textures.** Hue-shifted colour ramps instead of `shade()`, and clustered texture instead of single-pixel speckle. [AR#2](procedural-art.md#2-upgrade-the-shared-building-blocks)
- [ ] **Shared drawing helpers.** Shaded shapes and selective outlines. [AR#2](procedural-art.md#2-upgrade-the-shared-building-blocks)
- [ ] **Cleanup pass.** Remove orphan pixels and snap colours to the palette when each sprite is made, plus contact shadows. [AR#3](procedural-art.md#3-clean-up-sprites-as-theyre-baked)
- [ ] **Hand-drawn parts.** Small `pixmap()` pieces for flowers, rocks, eyes, hands and horns. [AR#4](procedural-art.md#4-mix-in-small-hand-made-parts)
- [ ] **Player walk test.** Try a hand-animated, layered walk cycle for the player, and compare it in game. [AR, "Where hand-drawn sprites could be worth it"](procedural-art.md#where-hand-drawn-sprites-could-be-worth-it)
- [ ] **Animation.** Key poses, trailing motion (tails, capes, wings), and grass and trees swaying. [AR#5](procedural-art.md#5-animation-and-motion)
- [ ] **World-wide layers.** Lighting by time of day, shadows, fog and reflections. [AR#6](procedural-art.md#6-world-wide-layers)

## Phase 6: content as data (ongoing, as content is added)

- [ ] **Typed ids.** Types for item, animal and tile ids, and dev-build warnings for unknown ids. [PR B5](production-readiness.md#b5-typed-content-ids)
- [ ] **One entry per item.** Each `ITEMS` entry holds its icon, price, cooking, food group and slots. [PR C1](production-readiness.md#c1-one-entry-per-item)
- [ ] **Text tables.** Dialogue and text in string tables. [PR C9](production-readiness.md#c9-text-out-of-code)
- [ ] **Creature pieces.** Creatures built from shared behaviour pieces, in one list on a position grid. [PR C5](production-readiness.md#c5-creature-behaviours-part-1)
- [ ] **Island modules.** Islands as self-contained modules, with named markers instead of hard-coded coordinates. [PR C7](production-readiness.md#c7-island-modules-part-1)
- [ ] **Tile reactions.** One table of tile properties, one table of reactions, and one map of changed tiles. [PR C4](production-readiness.md#c4-tiles-that-react-to-effects)

## Phase 7: co-op Stage 2 and beyond

- [ ] **Shared actions.** Guests chop, pick up, drop and use chests through the host, with their own backpack kept in the host's save. [MP](multiplayer-coop.md#context), [PR F2](production-readiness.md#f2-several-players)
- [ ] **Ids for everything.** Objects have ids from 3f; links between things (`o.col`, `a.target`, `a.home`, `a.tree`, `f.dragon`) become ids too, so they can be sent. [PR F1](production-readiness.md#f1-ids-and-per-system-save-code)
- [ ] **World changes through actions.** What changes the world (89 `.hidden =` in 37 files, `spawnDrop`, `give`, 64 writes to `stats`) goes through actions that take the player doing them, so the host can run a guest's; the 54 `INTERACTIONS` entries get `act(player)`. [PR F2](production-readiness.md#f2-several-players)
- [ ] **Code that assumes the player is the viewer.** `earshot` (135 calls) and `onScreen` measure from the camera; creatures and villagers react to `player` by distance in 86 places, and should react to the nearest player. [PR F2](production-readiness.md#f2-several-players)
- [ ] **Several players.** `players[]` (1,337 `player.` references in 67 files), each with its own backpack, hand, coins and outfit and the player part of `state`; per-player quests and stats, with the 62 `stats` counters and 13 story flags sorted into the world's and each player's. [PR F2](production-readiness.md#f2-several-players)
- [ ] **Stage 3.** Dragons, sailing and diving together, and sleeping when every player is in bed.
- [ ] **Shared message types.** Network messages in a shared strict TypeScript module. [PR F1](production-readiness.md#f1-ids-and-per-system-save-code)

## Phase 8: a bigger world (when the map needs to grow)

- [ ] **Chunked world.** A world in chunks generated when first needed. [PR E4](production-readiness.md#e4-world-chunks)
- [ ] **Separate interiors.** Interiors in spaces of their own instead of rows below the map. [PR E3](production-readiness.md#e3-interiors-as-separate-spaces)
- [ ] **Smaller saves.** Save only the tiles that changed. [PR C3](production-readiness.md#c3-changed-tiles-in-one-place)
- [ ] **Faster drawing.** Find visible objects through the grid, and reuse the draw list between frames. [PR E2](production-readiness.md#e2-draw-only-whats-on-screen)
- [ ] **Phone profiling.** Profile on a cheap Android phone; if startup is slow, export the sprites to an image atlas at build time. [PR E1](production-readiness.md#e1-performance-baseline), [AR](procedural-art.md#watch-startup-time-instead)

## Any time

Small and independent; fit them in between steps.

- [ ] **Play analytics.** Track quests, the first dragon, the day reached and errors. [EN#7](engineering.md#7-analytics-for-play-not-just-usage)
- [ ] **Bug report button.** "Copy bug report" with the save, version, recent errors and position. [EN#8](engineering.md#8-a-copy-bug-report-button)
- [ ] **Volume.** Separate music and sound-effect volume. [PR alongside](production-readiness.md#alongside-any-stage)
- [ ] **Controls.** Key rebinding and gamepad support. [PR alongside](production-readiness.md#alongside-any-stage)
- [ ] **In-game dialog.** An in-game dialog instead of `confirm()` for "Start a new game?". [PR alongside](production-readiness.md#alongside-any-stage)

## Deferred

Not now. Revisit once the rework has settled the save format and the build.

- **Save safety.** v1→v2 upgrades, rolling backups, a storage-full warning, `navigator.storage.persist()`, and export and import. [PR A2](production-readiness.md#a2-save-backups)
- **Versioned script URLs.** The Vite build with hashed bundles in Phase 3 covers this anyway. [PR A6](production-readiness.md#a6-faster-loading)
- **Self-hosted font.** [PR A7](production-readiness.md#a7-offline-play)
- **Dialogue rate limit.** [PR A8](production-readiness.md#a8-limit-moms-dialogue-calls)
- **Data and world checks.** Every item in the content tables exists, and the maze, island reachability and animal spawns are valid. [PR A1](production-readiness.md#a1-smoke-test-in-ci)
- **Save round-trip test.** Save, load, save again, and check the two saves match, using the fixtures. [PR A1](production-readiness.md#a1-smoke-test-in-ci)
- **Release process.** Pull requests with CI on each, and preview deploys (`--tag preview --no-traffic`) to try on a phone before release. [EN#6](engineering.md#6-preview-deploys), [PR B6](production-readiness.md#b6-release-process)

## Every phase

- [ ] **A test with every fix.** Every fixed bug gets a test that would have caught it.
- [ ] **Separate commits.** Refactors and behaviour changes in separate commits.
- [ ] **New code follows the new rules.** Registry, events, actor parameter, namespace.
- [ ] **Keep this list current.** Tick items here and in the source doc together.
