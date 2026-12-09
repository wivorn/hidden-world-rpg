# Production readiness and scaling plan

First audited 29 Nov 2026. Updated 9 Dec 2026 with a scaling audit (more items, animals and islands, a bigger map,
multiplayer), a plan for adopting TypeScript, and a check of the plan itself against the code. The work is broken into
sessions: each one is small enough to finish, test and deploy in a single sitting, and leaves the game working.

## Where things stand

**Already good:** the ground is drawn once into cached 16×16 tile chunks (`paintChunk`, `MAX_CHUNKS`), collisions
are looked up through a spatial grid (`colGrid`), the world is generated from seeds (`mulberry32`, `hash`) so it comes
out the same every time, saves are compact (run-length encoded), the HUD has ARIA labels, scaling stays pixel-sharp on
high-DPI screens, and the level editor reuses the game's own code. The island set-pieces (`tor.js`, `ruin.js`,
`dunes.js`, `skyisle.js`, `whirlpool.js`) live in their own files and switch themselves off when not needed. All 139
items have an icon, and every price, recipe, cooking, fish, fur, dragon-food and shop entry names a real item.

**Done since 29 Nov:** `package.json`, a Vite dev server, `node --test` tests, a test step that blocks the deploy
when it fails, a README, and a test that fails when two scripts declare the same top-level name
(`test/global-names.test.mjs`).

### Three root causes

Almost every scaling problem comes back to one of these.

| Root cause | Evidence |
|---|---|
| One shared global scope, with load order that matters | 3,437 top-level names across 46 `<script>` tags; adding the crocodiles nearly overwrote the existing `Sfx.rumble` sound |
| Content is written as code, spread across files | an item lives in up to five tables in different files; an island in six places (adding the swamp touched 11 files); creatures in about nine separate systems |
| Game state assumes one player and lives in loose variables | 1,323 `player.` references in 37 files; 74 `stats` counters double as quest progress; `save.js` hand-saves more than ten systems; `update()` calls about 60 update functions in a fixed order |

## What checking the plan changed

The earlier version of this plan had six problems, found by checking it against the code and the live site:

1. **The deploy problem was misdiagnosed.** It warned that cached old scripts could mix with new ones. The live site
   sends `cache-control: private` with no compression and no `ETag`, so nothing is reused: every visit downloads all
   46 files again, about 1.75 MB (535 KB if compressed). Slow loads are the real problem. Joining the scripts into one
   file with a hashed name fixes it without waiting for ES modules (session A6).
2. **A crash can wreck the only save.** When `frame()` throws, the game stops, but autosave runs on its own
   `setInterval` and keeps writing the half-updated state over the single save slot. Backups have to come before the
   error screen, and a crash has to stop autosave (sessions A2 and A4).
3. **TypeScript doesn't replace the name-clash test.** Checked as plain JavaScript, it catches a `const` declared in
   two scripts but not a `function` declared in two, which is exactly the clash (`fell`) that stopped trees falling.
   `test/global-names.test.mjs` stays.
4. **Modules were blocking content work for no reason.** Typed ids, the item schema, tile tables, creature behaviours
   and island modules all work in the shared global scope. They now come before modules, which is the biggest and
   riskiest refactor (circular imports, and constants used before they're defined at load time).
5. **Replacing all 771 `Math.random` calls isn't worth it.** World generation and spawning are already seeded, and a
   multiplayer server that runs the game itself doesn't need every client to roll the same numbers. Dropped, except
   where a specific bug needs replaying.
6. **Multiplayer was decided too late.** How the game state and ids are designed depends on it, so a short design
   decision now comes before the game-state work (session D1), not after it.

It also needed: a performance baseline before any optimising (E1), a choice about where error reports go (a third-party
service, or the game's own server, for a game children play), and the service worker moved after hashed file names, so
it can't strand players on an old version.

## Decisions needed

- **Error reports:** a service like Sentry, or a small `/api/errors` endpoint on the game's own server (session A5).
- **Multiplayer:** whether it's going ahead, and how many players; decided in session D1.
- **Pull requests:** whether work moves to pull requests with checks, or keeps going straight to `master` (session B6).

## Stage A: protect players

### A1. Smoke test in CI
- [ ] A test that starts the server, loads the game in headless Chrome, starts a new game, runs for 30 seconds, and
  fails on any console error or warning. GitHub's Ubuntu runners have Chrome.
- [ ] Run it in `npm test`, so CI runs it before the deploy.

**Done when** a deliberately thrown error fails CI. Every later session leans on this.

### A2. Save backups
- [ ] Keep the last three saves in rolling slots; check a snapshot reads back before writing it.
- [ ] On load, fall back to the newest backup that reads.
- [ ] Warn the player when storage is full, instead of swallowing the error in `saveGame()`.
- [ ] Call `navigator.storage.persist()`.

**Done when** a test corrupts the main slot and the game loads the backup.

### A3. Save versions and round-trip test
- [ ] Replace `readSave()`'s `s.v !== SAVE_VERSION` → `null` with a chain of upgrade functions (v1 → v2 → …); fold
  `movedRooms()` into it.
- [ ] Round-trip test: save, load, save again, compare. Keep a v1 save as a test file.

**Done when** the round-trip test passes and the v1 file loads through the upgrade chain.

### A4. Crash handling
Needs A2.
- [ ] Wrap the frame in try/catch; add `window.onerror` and `unhandledrejection` handlers.
- [ ] On a crash, stop autosave and the frame loop, write the state to a separate crash slot, and show an error screen
  with a reload button.

**Done when** an injected error shows the screen and the main save is untouched.

### A5. Error reports and build version
Needs A4 and the error-report decision.
- [ ] Stamp the commit hash into the build, and into saves and error reports.
- [ ] Send crash reports to the chosen place.

**Done when** a test crash on the live site arrives, tagged with its commit.

### A6. Faster loading
- [ ] A build step that joins the 46 scripts, in load order, into one file with a hashed name (the shared global scope
  still works), and points `index.html` at it.
- [ ] In `server.mjs`: compress responses, cache the hashed file for a year, and make `index.html` always revalidate.
- [ ] Host the Press Start 2P font with the game instead of loading it from Google Fonts.
- [ ] Keep the name-clash test running on the source files.

**Done when** the live site serves compressed, cached files and a repeat visit downloads only `index.html`.

### A7. Offline play
Needs A6.
- [ ] A service worker that caches the build under its hash and switches to a new build on the next load.

**Done when** the game loads with the network off, and a new deploy is picked up after one reload.

### A8. Limit Mom's dialogue calls
- [ ] Rate-limit the dialogue endpoints per visitor in `server.mjs`.

**Done when** a burst of requests gets `429` and normal chat is unaffected.

## Stage B: checks that catch mistakes early

### B1. Type check, part 1
- [ ] Add a `jsconfig.json` with `checkJs` over the game scripts, and run `tsc --noEmit` in `npm test`.
- [ ] Clear the problems in the smaller files. Mark the largest ones `// @ts-nocheck` for now so CI is green.

**Done when** CI runs the type check and passes. (Today there are 233 problems, none of them real bugs: mostly element
lookups that need a hint like `/** @type {HTMLInputElement} */`, objects that gain properties after they're made, and
calls with extra arguments.)

### B2. Type check, part 2
- [ ] Remove `// @ts-nocheck` from the remaining files one by one and clear their problems. `js/art/sprites.js` can stay
  unchecked; its drawing code gains little.

**Done when** only `js/art/sprites.js` is unchecked.

### B3. Linting and formatting
- [ ] ESLint for what the type checker misses (unused variables, unreachable code, assignment inside conditions).
- [ ] Prettier, applied in one commit on its own so it doesn't hide other changes.

**Done when** both run in CI and pass.

### B4. Content consistency tests
- [ ] Every key in `PRICES`, `COOKS`, `RECIPES`, `FISH`, `FURS`, `DRAGON_FOODS` and `SHOPS` names an item in
  `ITEMS`, and every item has an icon.
- [ ] World checks: the jungle maze's walls are whole, every island can be reached, and no animal starts inside a wall.

**Done when** both tests run in CI, and breaking either rule fails them.

### B5. Typed content ids
Needs B1.
- [ ] Name the types of item, animal and tile ids (e.g. `/** @typedef {keyof typeof ITEMS} ItemId */`) and use them in
  `has()`, `give()`, `RECIPES`, `PRICES`, `SHOPS`, `WILD` and `T`.
- [ ] In development, have `has()` and `give()` complain about unknown ids built at runtime.

**Done when** `has('sheild')` fails the type check. There are 166 `has('…')` calls today.

### B6. Release process
Needs the pull-request decision.
- [ ] If moving to pull requests: a workflow that runs the checks on each one, with `master` protected.
- [ ] Tag releases and keep a changelog.

**Done when** a release has a tag and a changelog entry.

## Stage C: content as data

These work in the shared global scope, with no modules needed.

### C1. One entry per item
Needs B4 and B5.
- [ ] Move each item's price, what it cooks into, food group, stacking and wear slots into its `ITEMS` entry, and
  build `PRICES`, `COOKS` and `DRAGON_FOODS` from it.

**Done when** adding an item touches `ITEMS` and its icon only, and the B4 test passes.

### C2. Tile properties table
- [ ] One `TILE_INFO` entry per tile type. `WALKABLE`, `isSolidTile`, `isWet`, `FREEZES`, `GRASSY`, `SHORE_FILL`,
  `SPLIT_RANK`, the map colours and the editor's terrain names become lookups in it.

**Done when** adding a tile type is one entry, and screenshots of each island are unchanged.

### C3. Changed tiles in one place
Needs C2.
- [ ] One sparse map of changed tiles, with timers and revert rules. Move frost (`iced`) and ice-fishing holes
  (`holes`) onto it.
- [ ] Repaint only the changed tiles, instead of `retile()` throwing away nine whole chunks per tile.

**Done when** frost and holes behave as before, through the shared map.

### C4. Tiles that react to effects
Needs C3.
- [ ] A table of reactions (element × tile → result), applied through one `hitTiles(x, y, r, element)` that breath and
  weather call.
- [ ] One new reaction end to end: rain soaks dirt into mud, or fire burns grass to dirt that grows back.

**Done when** the new reaction works, and adding another is one row.

### C5. Creature behaviours, part 1
- [ ] A behaviour interface for land animals: update, frame, startled, hurt, hit by breath, drawing.
- [ ] Move crocodiles, snakes and scorpions onto it.

**Done when** those kinds have no `kind === '…'` checks left in `js/creatures/wildlife.js` and behave as before.

### C6. Creature behaviours, part 2
Needs C5.
- [ ] Move the remaining `WILD` kinds.

**Done when** `js/creatures/wildlife.js` has none of its 34 `kind === '…'` checks left. Sea creatures, birds and the farm animals
follow later sessions the same way.

### C7. Island modules, part 1
- [ ] An island record: shape, terrain, what's placed on it, its animals, map entries and NPC lines. `generateMap`,
  placement, `HERDS` and `POIS` read from the registry.
- [ ] Move the jungle isle and the swamp onto it.

**Done when** the jungle and swamp are each one file, and the B4 world checks pass.

### C8. Island modules, part 2
Needs C7.
- [ ] Move the other islands.
- [ ] Turn hard-coded story coordinates (`ROOST_AT`, `PLAZA`, `PEN`, `MERCHANT_DOCK`, NPC routes) into named markers.

**Done when** a new island can be added as one file.

### C9. Text out of code
- [ ] Move NPC dialogue into string tables, one NPC per session if needed.

**Done when** an NPC's lines can be edited without touching game logic.

## Stage D: structure

### D1. Multiplayer design decision
- [ ] A short design note: whether multiplayer goes ahead, how many players, what's shared and what's per player (bag,
  stats, journal and dragons per player; trees, eggs, animals, changed tiles and pirates shared), and where a game
  server would run.

**Done when** the note is agreed. D3 follows it.

### D2. Split `js/main.js`
- [ ] Move its parts (input, flight, dragon AI, HUD, rendering) into their own files, still as plain scripts. A pure
  move, guarded by the smoke test.

**Done when** `js/main.js` is under 1,500 lines and every test passes.

### D3. One game state
Needs D1 and D2.
- [ ] Gather the loose state (48 top-level `let`s in `js/main.js`: `sail`, `flight`, `hop`, `deep`, …) into a
  `GameState` object, shaped by the D1 decision.

**Done when** the movement modes live in `GameState`, and the round-trip save test passes.

### D4. Systems in a list
Needs D3.
- [ ] Systems register themselves with an update order, replacing the 60 hand-written calls in `update()`.
- [ ] `render()` only reads state; moving speech bubbles in the page and `setPrompt()` go to a separate UI step.

**Done when** `update()` is a loop over registered systems.

### D5. Fixed time step
Needs D4.
- [ ] A fixed 60 Hz update with interpolated rendering.
- [ ] Replace the 18 `setTimeout` story events with timers driven by game time.

**Done when** flight and animals behave the same at 30 and 144 frames per second.

### D6. ES modules and TypeScript files (several sessions)
Needs B2 and D2.
- [ ] Convert a few files per session, starting with ones nothing else depends on at load time (`pixel.js`,
  `audio.js`). While their users are still plain scripts, they also put their names on `window`.
- [ ] Rename each converted file to `.ts`, and turn on `strict` once it's clean.
- [ ] When all are modules: Vite's hashed bundles replace the A6 join step, and the editor switches systems off with
  flags instead of overwriting globals (`window[name] = () => {}` in `js/dev/level.js`).

**Done when** every game script except `js/art/sprites.js` is a `.ts` module.

## Stage E: a bigger world

### E1. Performance baseline
- [ ] A benchmark that loads the game in headless Chrome with a slowed CPU, and records startup time and frame time on
  the busiest islands.

**Done when** the numbers are recorded in this doc. E2 and E3 are measured against them.

### E2. Draw only what's on screen
Needs E1.
- [ ] Find visible objects through the collision grid, instead of filtering all 2,634 objects each frame; reuse arrays
  between frames instead of building and sorting a new draw list.

**Done when** frame time improves on the E1 benchmark.

### E3. Interiors as separate spaces
- [ ] Move building interiors out of the rows tacked onto the bottom of the map (`ROOM_Y = MAP_H + 2`).

**Done when** every room works, with the round-trip save test passing.

### E4. World chunks
Needs C3 and E3.
- [ ] Store the world in chunks generated when first needed, instead of about 12 fixed 640×480 arrays.
- [ ] Save only the changed tiles (the C3 map), not a "seen" mark for every tile.

**Done when** the map size can be changed in one place.

## Stage F: multiplayer

### F1. Ids and per-system save code
Needs D3.
- [ ] Give everything a stable id, and replace direct links between objects (`a.tree`, `a.herd`, `o.col`) with ids.
- [ ] Each system describes its own state for saving and loading; `js/save.js` uses those descriptions instead of
  mapping each system by hand.

**Done when** the round-trip save test passes through the new code.

### F2. Several players
Needs F1.
- [ ] `player` → `players[]`. Creature AI targets the nearest player (`crocPrey`, `playerAbout`, `startle` and the like
  assume one today).
- [ ] Camera, `earshot`, `muse`, toasts and the HUD become per-viewer.

**Done when** a second, scripted player can walk around and animals react to whichever is closer.

### F3. Quests per player
- [ ] Replace the 74 `stats` counters used as quest flags with a quest system that tracks each player's progress.

**Done when** the journal reads from the quest system.

### F4. Game server prototype
Needs D6 and F2.
- [ ] A shared, strict TypeScript `types` module for the network messages and synced state.
- [ ] A WebSocket server with rooms, separate from Mom's dialogue server. Clients send key presses; each client builds
  the terrain from the seed.

**Done when** two browser tabs in one room see each other move.

### F5. Shared world
Needs F4.
- [ ] The server runs animals, trees and changed tiles for the room and sends changes; clients predict their own
  movement.

**Done when** two players can chop the same tree and see the same animals.

## Alongside any stage

Each is a session on its own, whenever it fits:

- [ ] Separate music and sound-effect volume (only a mute toggle exists).
- [ ] Key rebinding.
- [ ] Gamepad support (none today).
- [ ] An in-game dialog for "Start a new game?" instead of the browser's `confirm()`.

## TypeScript across the sessions

| Step | Sessions | What |
|---|---|---|
| Check the JavaScript as it is | B1, B2 | `checkJs` and `tsc --noEmit` in CI; clear the 233 problems |
| Typed content ids | B5, then C1–C8 | item, animal and tile ids as types, so a misspelt id fails the check |
| `.ts` files | D6 | rename each file as it becomes a module; `strict` per file once clean |
| Shared types for multiplayer | F4 | one strict module for network messages and synced state, used by server and client |

## Order

The stages run A → B → C → D → E → F; within a stage, each session lists what it needs. A1 comes first: every other
session relies on the smoke test. Stages C and E are independent of the module work in D6, so new content and a bigger
map don't have to wait for it. Stage F needs D3 and D6 first.
