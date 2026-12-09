# Engineering practices: workflow, structure and maintainability

Written 9 Dec 2026.

How to make the game easier to work on: faster ways to test and debug, a code structure that keeps each feature in
one place, and habits that keep changes safe. It complements [production-readiness.md](production-readiness.md), which
covers error handling, save safety, TypeScript, linting, modules and content as data. Where the two overlap, this doc
says *how* and links to the item there.

Maintainable code is code you can change without fear: you can **find** where something lives, **understand** it once
you're there, and **know right away** when a change broke something else.

## Where things stand

**Already good, keep doing it:**
- Functions are short: 24 of 1,814 are over 100 lines, and most of those are big drawing routines (`drawDragon` is
  600) or world generation, where long is reasonable.
- No dead code (every top-level function is referenced) and no TODO piles (one TODO/FIXME/HACK in `js/`).
- Comments explain *why*, not *what* ("just in front of the stool in the drawing order, so they're drawn over it").
- Constants are named (`STOOL_REACH`, `SEAT_HOP`) instead of bare numbers.
- The newest features each live in their own file: `stew.js`, `seat.js`, `chest.js`, `tor.js`, `ruin.js`, `dunes.js`.

**What hurts:**

| Problem | Evidence |
|---|---|
| Breakage is found by playing | trees stopped falling (`pirates.js` redeclared `fell`) and nobody noticed until playing; the tests don't load the game |
| The same fact is kept in several places | what SPACE does is a chain of about 55 branches in `action()` (`js/main.js:3805`), mirrored in the prompt chain (around `js/main.js:4873`), and the touch buttons parse the prompt text with a regex (`touchActions()`, `js/main.js:5242`) |
| Features are spread across files by layer | adding the stew touched nine files: `stew.js`, `main.js` (action, prompt, leave gate), `sprites.js`, `craft.js`, `save.js`, `sky.js`, `world.js`, `chat.js`, `server.mjs` |
| `main.js` holds about 15 features | 5,648 lines; its section headers list dragon riding, eggs, feeding, fetch, dragon idling/fishing/hunting, sheep, the lost dog, sailing, interiors, camera, particles, render, touch controls, start screen |
| Hidden links between features | `sleep()` calls `serveMorningStew()` directly; the journal polls `stats` every frame |
| Story progress depends on dialogue wording | `npcSay` sets `stats.momBag`, `momAxe` and `craftTold` by matching words in the line (`js/main.js:958-962`); rewording a line silently breaks a quest |
| Loose flags | 74 different `stats.*` fields (167 references) are counters, quest progress and one-off story flags at once |
| One global player | `drawBody` checks `e === player` seven times; `near…()` checks repeat `!flight && !sail && !hop && !fade && !player.seat` (`nearStool` has seven such conditions) |
| Tuning by trial and error | 43 separate `*_REACH` / `*_RANGE` / `*_DIST` constants; the chest's 12px and the stool's 8px were found by guessing |
| Testing late content is slow | reaching a story point means a playthrough or poking raw globals (`Object.assign(player, …)`, `beginGame()`) |

## Part 1: development workflow

### 1. A dev console behind `?dev`

Done: `js/dev.js`, loaded only with `?dev`. Type `dev.help()` in the browser console.

- [x] A `dev` object for the browser console:
  - `dev.give('axe', 5)`;
  - `dev.tp('home')` (outside the front door), `dev.tp('room:home')`, `dev.tp('falls')`, `dev.tp(80, 60)`;
  - `dev.time(20)`;
  - `dev.nextDay()`;
  - `dev.flag('momBag')`.
- [x] Story jumps such as `dev.skip('firstDragon')` that set up everything a later point needs, and
  `?dev&at=firstDragon` to start a new game there.
- [ ] More story points as the story needs them (a grown, saddled dragon; late game).

### 2. Save fixtures

Done another way: the story points in the dev console (#1). A checked-in save would go stale every time the save format
changes, which it will during the rework; a story point is set up by the game's own code, so it stays current.
`?dev&at=leftHome` starts there, and the browser tests use them through `game.at('leftHome')`.

- [ ] Once the save format settles, checked-in saves for save migration tests
  ([production-readiness #2](production-readiness.md#2-saves-can-be-lost-in-several-ways-jssavejs)).

### 3. Browser tests in the repo

Done with Playwright (`test/e2e/`, `playwright.config.mjs`), on desktop Chromium and iPhone WebKit. `test/e2e/game.mjs` has the
helpers: start a new game through the start screen, run code in the page, click or tap, and fail on any page error.

- [x] Scenario tests for recent bugs:
  - trees falling;
  - moving items in and out of the chest;
  - the stew gate on leaving home;
  - hints and action buttons on touch screens;
  - the crash screen.
- [x] Run them in CI before the deploy.
- [ ] Two-page tests for co-op, with a browser context each for host and guest.

### 4. Debug overlays (under `?dev`)

Done in `js/dev.js`: with `?dev`, the backquote key or `dev.overlay()`.

- [x] Collision boxes (red).
- [x] Reaches, as the game measures them (blue, green when the player is in reach): from a collision box's edge for
  stools, chests and tool targets, from a point for the backpack, the stew and dropped things. Add more in
  `DEV_BOX_REACHES` and `devPointReaches`.
- [x] The room's bounds, and the point the player stands on.
- [x] Frame time (average and worst), position, tile and room, in a corner.
- [ ] Object indexes, if they turn out to be useful.

### 5. Tuning values in one place, with live sliders

- [ ] Gather reach distances, speeds and timers into one `TUNING` table.
- [ ] A dev panel to adjust them while playing; copy the final numbers back into the code.

### 6. Preview deploys

Every push to `master` goes straight to players.

- [ ] Deploy other branches to a Cloud Run revision with no traffic (`--tag preview --no-traffic`). It gets its own URL
  to try on a phone before release. Fits with the pull requests in
  [production-readiness #21](production-readiness.md#21-release-process).

### 7. Analytics for play, not just usage

Only `game_start` and `mom_chat` are tracked.

- [ ] Add these events, to see where players get stuck or quit:
  - quest started and finished;
  - first dragon;
  - day reached;
  - errors.

### 8. A "copy bug report" button

- [ ] Copy the save, build version, recent errors and position, so a report can be loaded and reproduced in one step.
  With the seedable random numbers in [production-readiness #9](production-readiness.md#9-one-game-state-systems-in-a-list-and-a-fixed-time-step)
  it could later replay a session exactly.

### 9. Recipes in `CLAUDE.md`

Most changes are made with an AI assistant, so `CLAUDE.md` is the cheapest place to make work consistent.

- [ ] Short checklists, each listing every file to touch, for:
  - a new item;
  - an interaction;
  - a quest;
  - an NPC line;
  - a building or room;
  - an island.

  Write them after the Part 2 refactor, for the new structure; written now, they'd describe subsystems that are about
  to change.

## Part 2: code structure

### 10. Group code by feature, not by layer

```
js/core/      loop, input, camera, collision, pixel, audio, registry, events, save framework
js/world/     map generation, terrain, tiles, islands
js/features/  stew.js, seat.js, chest.js, sheep.js, dog.js, sailing/, dragons/{eggs,riding,feeding,ai,draw}.js …
js/ui/        HUD, bag, journal, chest panel, map, touch buttons, start screen
js/content/   items, recipes, prices, NPC lines (production-readiness Phase 2)
```

A feature's state, update, drawing, interactions, save data and lines live together. **Test:** deleting a feature
should mean deleting its file and nothing else. `sprites.js` splits the same way (characters, dragons, buildings, items,
tiles).

### 11. Every feature registers itself with the same hooks

One registry replaces three hand-maintained lists:

- the 60-call `update()` (`js/main.js:4036`);
- the matching `action()` and prompt chains;
- the hand-written mapping in `save.js`.

It works today with plain scripts, since the registry is just a global array.

```js
defineFeature({
  id: 'stew', order: 40,
  update(dt) { … },
  draw: { world: stewItems },
  interactions: [{ near: nearStew, prompt: 'SPACE  Take the stew', act: takeStew, guestOk: false }],
  save: () => ({ onTable: stew.onTable, day: stew.day }),
  load(s) { … },
  on: { morning: serveMorningStew },
});
```

- [ ] `defineFeature` and the loop, prompt, action, touch and save code reading from it.
- [ ] The interaction list drives SPACE, the prompt and the touch buttons together. `guestOk` is the flag co-op
  needs ([multiplayer-coop.md](multiplayer-coop.md)).

### 12. Features talk through events

- [ ] A small event bus: `emit('morning')`, `emit('itemTaken', id)`, `emit('npcLine', { npc, tag })`.
- [ ] Story flags come from tagged lines (`{ text: '…', sets: 'momBag' }`), not from matching words in the text.
- [ ] The journal listens for events instead of polling `stats`.

New features then plug in without editing old ones, and events are what co-op will send over the network.

### 13. Pass the player in

- [ ] New code takes the actor as a parameter: `sitOnStool(actor, stool)` and `actor.seat`, not `player.seat`.
- [ ] Drawing functions take the entity to draw and never ask `e === player`.

This works today while `player` stays a global, and it's what makes guests able to act in co-op (Stage 2), and later
`players[]` ([production-readiness #18](production-readiness.md#18-from-one-player-to-several)).

### 14. The player's mode as one value

- [ ] Replace the `if hop / plunder / sail / flight / fade / deep / seat / else walk` chain with `actor.mode`.
- [ ] Each mode is an object: `{ update, act, prompt, draw, canSave, canInteract }`.

"Can they interact right now?" becomes `mode.canInteract`, not seven repeated flags.

### 15. Story progress as named state

- [ ] Split the 74 `stats` fields into counters (`stats`) and story progress (one table listing every flag, what sets
  it and what reads it).
- [ ] Move the 18 `setTimeout` story beats onto game time, so pausing pauses them.

### 16. Keep updating, drawing and the page separate

- [ ] Update changes state, drawing only reads it, and anything that touches the page (DOM) lives in `ui/`. Today
  `render()` also sets prompts and positions the speech bubbles.

### 17. Namespace each feature now

- [ ] Put a feature's functions under one object, like the existing `Sfx`: `Stew.take()`, `Seat.sit()`.

This ends name clashes (`fell`, `updateIce`, `letGo` and `tooDeep` were each declared twice) and maps one-to-one onto ES
modules later ([production-readiness #8](production-readiness.md#8-move-to-es-modules-renaming-files-to-typescript-as-they-go-typescript-step-3)).

### 18. Dependencies point one way, and files stay small

- **One direction:** core ← world ← features ← ui. Features don't call each other directly; they use events or the
  registry. Enforce it with an ESLint rule once the code is in modules.
- **About 500 lines per file:** a soft limit. Bigger usually means two features in one file.

## Part 3: habits

- **Every fact in one place.** When you notice yourself editing the same thing in two places, merge them into a table
  or a shared function.
- **A test for every fixed bug.** Every fixed bug gets a test that would have caught it, as the name-clash test did for
  the trees.
- **Refactors and behaviour changes in separate commits.** A pure move is safe to review and easy to undo; a move mixed
  with fixes is neither.
- **Leave code a little tidier than you found it.** Small, frequent cleanups of whatever you touch, not a big rewrite.
- **Rules enforced by tools, not memory.** Type check, ESLint and Prettier ([production-readiness #6 and
  #7](production-readiness.md#6-type-check-the-javascript-as-it-is-typescript-step-1)), with `npm test` blocking the
  deploy as it does today.
- **Decisions written down, briefly.** Rules and recipes go in `CLAUDE.md`. For a choice that will look odd later (why
  `bareTable`, why the stew bounces off walls, why guests never save), add a one-line comment at the spot, as the code
  already does.
- **One feature template.** Every feature has the same parts in the same order (state, update, draw, interactions,
  save, lines). Once you know one feature, you know where everything is in all of them.

## Getting there without a rewrite

1. **Safety net:**
   - the browser tests (#3);
   - save fixtures (#2);
   - the dev console (#1);
   - the type check ([production-readiness #6](production-readiness.md#6-type-check-the-javascript-as-it-is-typescript-step-1)).
2. **Registry and events:** add `defineFeature` and the event bus (#11, #12), then move stew, seat and chest onto them
   as the template.
3. **Split `main.js`** along its section headers into feature files (#10):
   - pure moves, one feature per commit;
   - each new file registers itself;
   - the browser tests check each move.
4. **Apply the rules as files are touched:** actor parameters (#13), namespaces (#17), the story flag table (#15).
   New features follow them from day one.
5. **Modes** (#14) once the player-facing features are registered.
6. **ES modules** ([production-readiness #8](production-readiness.md#8-move-to-es-modules-renaming-files-to-typescript-as-they-go-typescript-step-3)),
   which by then is mechanical, because every file already has a clear interface.

Do #4–#8 in Part 1 whenever they would help the work at hand. #9 (`CLAUDE.md` recipes) waits until the refactor has
settled the subsystems.
