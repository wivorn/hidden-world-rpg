# Improvement roadmap

Written 9 Dec 2026.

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
3. Then restructure in small, tested steps.
4. Then add co-op on top of the new structure.
5. Then grow the content and the world.

Each phase depends on the ones before it. The art track (Phase 6) can run alongside any phase from Phase 2 onwards.

**Saves aren't kept compatible during the rework.** The registry (#11), one game state and stable ids will reshape
the save, so the format can change freely and an old save may simply be reset. Save migrations, backups,
export/import and persistent storage wait until the format settles (see [Deferred](#deferred)).

**Multiplayer model:** co-op follows the host-and-join model chosen in MP, where the host's browser runs the world. It
replaces the dedicated game server in [PR#19](production-readiness.md#19-a-game-server), which is only worth revisiting
for large public worlds.

---

## Phase 1: don't freeze (a day)

- [x] **Error screen.** Wrap `frame()` in try/catch, add `window.onerror` and `unhandledrejection` handlers, and show
  a "reload" screen instead of a frozen game. [PR#1](production-readiness.md#1-any-error-freezes-the-game-for-good)
- [x] **Error reporting.** Send errors to Sentry, tagged with the commit hash. Every later phase moves
  code around, so this shows what broke for players. [PR#1](production-readiness.md#1-any-error-freezes-the-game-for-good)

## Phase 2: safety net and dev speed (1–2 weeks)

Every later phase moves code around, so first make breakage show up in seconds, not in play.

- [x] **Dev console.** `?dev` loads `js/dev.js`: `dev.give`, `tp`, `time`, `nextDay`, `flag`, `skip`, `start`, `state` and `help`. [EN#1](engineering.md#1-a-dev-console-behind-dev)
- [x] **Story points instead of save fixtures.** `?dev&at=leftHome` starts a new game at a story point (`newGame`,
  `leftHome`, `firstDragon`), set up by the game's own code, so they stay current while the save format changes.
  The browser tests use them (`game.at()`). Add points as the story needs them. [EN#2](engineering.md#2-save-fixtures)
- [x] **Browser tests in the repo.** Playwright in `test/e2e/`, on desktop Chromium and iPhone WebKit, run by CI before the
  deploy, with:
  - a smoke test: a new game starts, Mom speaks, the hero walks, no errors;
  - the crash screen;
  - scenario tests for recent bugs: trees falling, chest transfers, the stew gate, hints and action buttons on touch
    screens.
  [EN#3](engineering.md#3-browser-tests-in-the-repo), [PR#5](production-readiness.md#5-a-safety-net-of-automated-checks)
- [x] **Type check.** `jsconfig.json` with `checkJs` (non-strict), run by `npm test`. The 251 problems found on the
  first run (none real bugs: DOM lookups and arrays it can't type) are a baseline in `test/typecheck-baseline.json`;
  only new problems fail. The baseline shrinks as code is fixed or moved to `.ts` in Phase 5. It doesn't catch a
  `function` declared in two scripts, so the name-clash test stays. [PR#6](production-readiness.md#6-type-check-the-javascript-as-it-is-typescript-step-1)
- [x] **Lint.** ESLint (`eslint.config.mjs`), run first by `npm test`. Set up for scripts sharing one global scope:
  undefined and unused top-level names are left to the type check and the name-clash test. Its first run found a dead
  `else if` in the prompt chain and three unused variables, now removed. [PR#7](production-readiness.md#7-linting-and-formatting)
- [x] **Format.** Prettier (`.prettierrc.json`: 120 columns, single quotes) over all the code, checked by `npm test`;
  `npm run format` formats. Markdown, the lockfile and generated files are left alone (`.prettierignore`). [PR#7](production-readiness.md#7-linting-and-formatting)
- [x] **Debug overlay.** With `?dev`, the backquote key (or `dev.overlay()`) draws collision boxes, reaches (green when in
  reach), the room's bounds and the player's standing point, with frame time and position in a corner. [EN#4](engineering.md#4-debug-overlays-under-dev)
- [x] **Art gallery and art test.** `?gallery` shows every sprite the game builds (about 3,900 pictures: characters in
  every direction and pose, every `SPR` entry, the ground round each place on the map, seeded sprites over 40 seeds).
  `test/e2e/art.spec.mjs` compares one sheet per group with saved pictures in `test/e2e/art/`, so any change to the
  art shows as before/after/diff in the report, and refactors can't change it unnoticed. [AR#1](procedural-art.md#1-make-quality-visible)

## Phase 3: structure, part 1 (2–3 weeks)

The registry and events that the co-op work builds on. Move stew, seat and chest first, as the template.

- [ ] **Feature registry.** `defineFeature` with update, draw, save and load hooks, run by the main loop and `save.js`. [EN#11](engineering.md#11-every-feature-registers-itself-with-the-same-hooks)
- [ ] **Interaction list.** One list drives SPACE, the prompt and the touch buttons, with a `guestOk` flag on each entry. [EN#11](engineering.md#11-every-feature-registers-itself-with-the-same-hooks)
- [ ] **Event bus.** `emit('morning')`, `emit('itemTaken')` and the like. `sleep()` stops calling the stew directly, and the journal listens instead of polling. [EN#12](engineering.md#12-features-talk-through-events)
- [ ] **Story flags.** One table of story flags, set by tagged dialogue lines instead of matching words in the text. [EN#12](engineering.md#12-features-talk-through-events), [EN#15](engineering.md#15-story-progress-as-named-state)
- [ ] **Game-time timers.** Replace the 18 `setTimeout` story beats with timers on game time. [EN#15](engineering.md#15-story-progress-as-named-state), [PR#9](production-readiness.md#9-one-game-state-systems-in-a-list-and-a-fixed-time-step)
- [ ] **Play analytics.** Track quests, the first dragon, the day reached and errors. [EN#7](engineering.md#7-analytics-for-play-not-just-usage)
- [ ] **Bug report button.** "Copy bug report" with the save, version, recent errors and position. [EN#8](engineering.md#8-a-copy-bug-report-button)

## Phase 4: co-op Stage 1 (1–2 weeks)

Friends join the host's world, explore it, and see each other. It builds on the browser tests (two pages) and the
interaction list (`guestOk`).

- [ ] **WebSocket relay.** `/api/play` in `server.mjs` with rooms in memory, the `ws` dependency, and `--timeout 3600` on deploy. [MP](multiplayer-coop.md#server--servermjs-viteconfigmjs-packagejson)
- [ ] **Client connection.** `js/coop.js`: connect, reconnect, and connect straight to Cloud Run when the page comes from Firebase Hosting. [MP](multiplayer-coop.md#client--new-jscoopjs-load-after-savejs-in-indexhtml)
- [ ] **Hosting and joining.** A "Play together" panel with the room code and link, and a join start screen for `?join=CODE`. [MP](multiplayer-coop.md#hosting-and-joining-ui--indexhtml-stylecss-jscoopjs)
- [ ] **Avatars and chat.** Other players' avatars, name tags and chat bubbles, plus the world updates the host sends (time, objects, drops). [MP](multiplayer-coop.md#draw--jsmainjs)
- [ ] **Guest limits.** Guests never save and can only use interactions marked `guestOk`. [MP](multiplayer-coop.md#guest-mode-guards)
- [ ] **Co-op tests.** Relay tests and a two-page browser test. [MP](multiplayer-coop.md#verification)

## Phase 5: structure, part 2 (3–4 weeks)

Pure moves, one feature per commit, each checked by the browser tests.

- [ ] **Split `main.js`.** Split along its section headers into feature files under `js/features/` (sheep, dog, sailing, dragons/…). [EN#10](engineering.md#10-group-code-by-feature-not-by-layer)
- [ ] **Split `sprites.js`.** Characters, dragons, buildings, items and tiles. [EN#10](engineering.md#10-group-code-by-feature-not-by-layer)
- [ ] **`CLAUDE.md` recipes.** Checklists for adding an item, interaction, quest, NPC line, building or island, written for the new structure once the subsystems have settled. [EN#9](engineering.md#9-recipes-in-claudemd)
- [ ] **Namespaces.** One object per feature (`Stew.take()`), applied as files are moved. [EN#17](engineering.md#17-namespace-each-feature-now)
- [ ] **Pass the actor in.** Functions take an `actor` parameter instead of reading `player`, and drawing never checks `e === player`. [EN#13](engineering.md#13-pass-the-player-in)
- [ ] **Player modes.** `actor.mode` objects replace the `hop/sail/flight/deep/seat` chain. [EN#14](engineering.md#14-the-players-mode-as-one-value)
- [ ] **Update and render apart.** Update changes state, render only reads, and the page UI moves to `js/ui/`. [EN#16](engineering.md#16-keep-updating-drawing-and-the-page-separate)
- [ ] **One game state.** Gather the loose globals into one `GameState`. [PR#9](production-readiness.md#9-one-game-state-systems-in-a-list-and-a-fixed-time-step)
- [ ] **Fixed time step and seeded random.** A fixed 60 Hz update, and a seedable random number generator replacing `Math.random`. [PR#9](production-readiness.md#9-one-game-state-systems-in-a-list-and-a-fixed-time-step)
- [ ] **ES modules.** Convert to modules and rename each file to `.ts` as it converts. [PR#8](production-readiness.md#8-move-to-es-modules-renaming-files-to-typescript-as-they-go-typescript-step-3)
- [ ] **Vite build.** Hashed bundles, so a deploy can't mix old and new scripts in a player's cache. [PR#3](production-readiness.md#3-deploys-can-break-running-games), [PR#8](production-readiness.md#8-move-to-es-modules-renaming-files-to-typescript-as-they-go-typescript-step-3)
- [ ] **Offline play.** A service worker with a versioned cache. It comes after hashed bundles so it caches one consistent build. [PR#4](production-readiness.md#4-the-game-doesnt-work-offline)
- [ ] **Retire the name-clash test.** Once modules make it unnecessary (the type check alone misses a duplicate `function`). [PR#6](production-readiness.md#6-type-check-the-javascript-as-it-is-typescript-step-1)

## Phase 6: art quality (parallel track, from Phase 2 on)

- [ ] **Colour ramps and textures.** Hue-shifted colour ramps instead of `shade()`, and clustered texture instead of single-pixel speckle. [AR#2](procedural-art.md#2-upgrade-the-shared-building-blocks)
- [ ] **Shared drawing helpers.** Shaded shapes and selective outlines. [AR#2](procedural-art.md#2-upgrade-the-shared-building-blocks)
- [ ] **Cleanup pass.** Remove orphan pixels and snap colours to the palette when each sprite is made, plus contact shadows. [AR#3](procedural-art.md#3-clean-up-sprites-as-theyre-baked)
- [ ] **Hand-drawn parts.** Small `pixmap()` pieces for flowers, rocks, eyes, hands and horns. [AR#4](procedural-art.md#4-mix-in-small-hand-made-parts)
- [ ] **Player walk test.** Try a hand-animated, layered walk cycle for the player, and compare it in game. [AR, "Where hand-drawn sprites could be worth it"](procedural-art.md#where-hand-drawn-sprites-could-be-worth-it)
- [ ] **Animation.** Key poses, trailing motion (tails, capes, wings), and grass and trees swaying. [AR#5](procedural-art.md#5-animation-and-motion)
- [ ] **World-wide layers.** Lighting by time of day, shadows, fog and reflections. [AR#6](procedural-art.md#6-world-wide-layers)

## Phase 7: content as data (ongoing, as content is added)

- [ ] **Typed ids.** Types for item, animal and tile ids, and dev-build warnings for unknown ids. [PR#10](production-readiness.md#10-typed-content-tables-typescript-step-2)
- [ ] **One entry per item.** Each `ITEMS` entry holds its icon, price, cooking, food group and slots. [PR#11](production-readiness.md#11-items-one-entry-per-item)
- [ ] **Text tables.** Dialogue and text in string tables. [PR#15](production-readiness.md#15-text-out-of-code)
- [ ] **Creature pieces.** Creatures built from shared behaviour pieces, in one list on a position grid. [PR#12](production-readiness.md#12-creatures-shared-behaviour-pieces)
- [ ] **Island modules.** Islands as self-contained modules, with named markers instead of hard-coded coordinates. [PR#13](production-readiness.md#13-islands-as-self-contained-modules)
- [ ] **Tile reactions.** One table of tile properties, one table of reactions, and one map of changed tiles. [PR#14](production-readiness.md#14-tiles-that-react-to-effects)

## Phase 8: co-op Stage 2 and beyond

- [ ] **Shared actions.** Guests chop, pick up, drop and use chests through the host, with their own backpack kept in the host's save. [MP](multiplayer-coop.md#context), [PR#18](production-readiness.md#18-from-one-player-to-several)
- [ ] **Stable ids.** Give objects stable ids, and have each system describe its state once, for both saving and sending. [PR#17](production-readiness.md#17-state-every-system-can-save-and-send-typescript-step-4)
- [ ] **Several players.** `players[]`; creatures target the nearest player; per-player quests and stats. [PR#18](production-readiness.md#18-from-one-player-to-several)
- [ ] **Stage 3.** Dragons, sailing and diving together, and sleeping when every player is in bed.
- [ ] **Shared message types.** Network messages in a shared strict TypeScript module. [PR#17](production-readiness.md#17-state-every-system-can-save-and-send-typescript-step-4)

## Phase 9: a bigger world (when the map needs to grow)

- [ ] **Chunked world.** A world in chunks generated when first needed. [PR#16](production-readiness.md#16-world-storage-and-culling)
- [ ] **Separate interiors.** Interiors in spaces of their own instead of rows below the map. [PR#16](production-readiness.md#16-world-storage-and-culling)
- [ ] **Smaller saves.** Save only the tiles that changed. [PR#16](production-readiness.md#16-world-storage-and-culling)
- [ ] **Faster drawing.** Find visible objects through the grid, and reuse the draw list between frames. [PR#16](production-readiness.md#16-world-storage-and-culling)
- [ ] **Phone profiling.** Profile on a cheap Android phone; if startup is slow, export the sprites to an image atlas at build time. [PR#16](production-readiness.md#16-world-storage-and-culling), [AR](procedural-art.md#watch-startup-time-instead)

## Settings and input (fit in between phases)

- [ ] **Volume.** Separate music and sound-effect volume. [PR#20](production-readiness.md#20-settings-and-input)
- [ ] **Controls.** Key rebinding and gamepad support. [PR#20](production-readiness.md#20-settings-and-input)
- [ ] **In-game dialog.** An in-game dialog instead of `confirm()` for "Start a new game?". [PR#20](production-readiness.md#20-settings-and-input)

## Deferred

Not now. Revisit once the rework has settled the save format and the build.

- **Save safety.** v1→v2 upgrades, rolling backups, a storage-full warning, `navigator.storage.persist()`, and export and import. [PR#2](production-readiness.md#2-saves-can-be-lost-in-several-ways-jssavejs)
- **Versioned script URLs.** The Vite build with hashed bundles in Phase 5 covers this anyway. [PR#3](production-readiness.md#3-deploys-can-break-running-games)
- **Self-hosted font.** [PR#4](production-readiness.md#4-the-game-doesnt-work-offline)
- **Dialogue rate limit.** [PR#22](production-readiness.md#22-moms-dialogue-server)
- **Data and world checks.** Every item in the content tables exists, and the maze, island reachability and animal spawns are valid. [PR#5](production-readiness.md#5-a-safety-net-of-automated-checks)
- **Save round-trip test.** Save, load, save again, and check the two saves match, using the fixtures. [PR#5](production-readiness.md#5-a-safety-net-of-automated-checks)
- **Release process.** Pull requests with CI on each, and preview deploys (`--tag preview --no-traffic`) to try on a phone before release. [EN#6](engineering.md#6-preview-deploys), [PR#21](production-readiness.md#21-release-process)

## Every phase

- [ ] **A test with every fix.** Every fixed bug gets a test that would have caught it.
- [ ] **Separate commits.** Refactors and behaviour changes in separate commits.
- [ ] **New code follows the new rules.** Registry, events, actor parameter, namespace.
- [ ] **Keep this list current.** Tick items here and in the source doc together.
