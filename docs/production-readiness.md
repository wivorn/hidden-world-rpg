# Production readiness audit

Audited 29 Nov 2026. Items are ordered by how much they would hurt players.

The gameplay is well developed, but the code around it is not production ready. The biggest risks are crashes, lost saves, and deploys breaking players' sessions, not the gameplay code itself.

**Already good:** the ground is drawn once into 16×16 tile chunks and cached (`paintChunk`, `MAX_CHUNKS`), collisions are looked up through a spatial grid (`colGrid`), saves are compact (run-length encoded), the HUD has ARIA labels, scaling stays pixel-sharp on high-DPI screens, and the level editor reuses the game's own code.

## Fix before release: these would hurt players

### 1. Any error freezes the game for good

`frame()` in `js/main.js` calls `update()` and `render()` with no error handling. One thrown exception means `requestAnimationFrame` is never called again, so the screen freezes with no message.

- [ ] Wrap the frame in try/catch and show an error screen with "save and reload".
- [ ] Add `window.onerror` and `unhandledrejection` handlers.
- [ ] Send errors to a reporting service (e.g. Sentry), tagged with a build version.

### 2. Saves can be lost in several ways (`js/save.js`)

- [ ] `readSave()` returns `null` when `s.v !== SAVE_VERSION`, so bumping the save version silently deletes every player's progress. `movedRooms()` is a one-off migration; replace it with a chain of v1→v2→v3 upgrade functions.
- [ ] There's a single `localStorage` slot (`hw-save`), overwritten every 20 seconds. One bad snapshot replaces the only copy. Keep two or three rolling backups and check a snapshot before writing it.
- [ ] When storage is full, `saveGame()` swallows the error and the player is never told. Show a warning.
- [ ] Safari can delete `localStorage` for sites that haven't been used for a while. Call `navigator.storage.persist()`.
- [ ] Let players export and import a save file.

### 3. Deploys can break running games

`index.html` loads 45 separate scripts with no versioning in their file names, so after an update the browser cache can mix old and new files. Because the files depend on each other's globals, that crashes.

- [ ] Add a build step that outputs bundles with hashed file names.

### 4. The game doesn't work offline

`manifest.webmanifest` sets the game up as a fullscreen installable app, but there's no service worker, so nothing is cached. The pixel font (Press Start 2P) loads from Google Fonts: offline it falls back to the browser's monospace font, and embedding Google Fonts has caused GDPR problems in the EU.

- [ ] Host the font yourself.
- [ ] Add a service worker with a versioned cache.

## Engineering foundation

### 5. There's no tooling at all

There's no `package.json`, linter, formatter, type checking, tests or CI. In 39,000 lines that share one global scope, a typo only shows up when a player reaches that code path.

- [ ] ESLint with `no-undef` (cheapest big win).
- [ ] Prettier.
- [ ] Vite for a dev server and bundling (also fixes item 3).
- [ ] `// @ts-check` with JSDoc comments, or a gradual move to TypeScript.
- [ ] CI that runs lint and tests on every pull request.

### 6. Everything is global and load order matters

- `js/main.js` alone has 45 top-level `let` variables.
- The order of the `<script>` tags in `index.html` is load-bearing.
- `js/level.js` turns systems off by overwriting globals: `window[name] = () => {}`.

- [ ] Move to ES modules step by step, with an explicit game-state object.
- [ ] Have the editor switch systems off with flags, not by replacing functions.

### 7. `js/main.js` is 5,400 lines and mixes concerns

It handles input, flight, dragon AI, rendering and HUD updates. `render()` also does game work: it positions speech bubbles in the DOM and calls `setPrompt()`.

- [ ] Split it into systems, where update changes state and render only reads it.

### 8. Content lives in code

The world layout (`generateMap()`, `placeObjects()` in `js/world.js`), NPC dialogue, items and quests are all hard-coded, with English text inline. That blocks translation, balancing without touching code, and level editing of the real world.

- [ ] Move the world into level data files. Store only the base terrain and work out cliffs, beaches, depth and elevation from rules at load time.
- [ ] Turn hard-coded story coordinates (`PLAZA`, `PEN`, `MERCHANT_DOCK`, `ROOST_AT`, NPC routes, points of interest) into named markers in the level.
- [ ] Move dialogue and other text into string tables.

### 9. There are no automated tests

- [ ] Playwright smoke test: load the game, start it, run for 30 seconds, fail on any console error.
- [ ] Save round-trip test: save, load, save again, check the two saves match.
- [ ] Unit tests for pure logic: breeding (`js/genes.js`), recipes (`js/craft.js`), seasons (`js/season.js`).
- [ ] Replace the 464 `Math.random` calls with a seedable random number generator so bugs are reproducible.

## Runtime quality

### 10. The game loop uses a variable time step

`frame()` caps each step at 50 ms but otherwise runs at whatever the frame rate is. Flight, AI and physics behave slightly differently at 30, 60 and 144 frames per second, and below 20 fps game time slows down.

- [ ] Use a fixed 60 Hz update with interpolated rendering.
- [ ] Replace `setTimeout`-driven story events (e.g. Mom's greeting after starting a new game) with timers driven by game time, so they respect pause.

### 11. Memory churn every frame could cause stutter on phones

- Every frame runs `objects.filter(...)` over every object in the world to find what's on screen (`js/main.js`, `const visible = ...`).
- It then builds a draw list from about ten `concat` calls, wraps items in new closures, and sorts the whole list.
- There are 48 more full scans of `objects` elsewhere in the code.

- [ ] Reuse the collision grid's buckets for culling, and reuse arrays between frames.
- [ ] Profile on a cheap Android phone.
- [ ] Measure how long startup takes. `js/sprites.js` draws about 5,900 lines' worth of sprites in code at boot; if it's slow, export them once to a sprite sheet image.

### 12. Settings and input are thin

- [ ] Separate music and sound-effect volume (only a mute toggle exists).
- [ ] Key rebinding.
- [ ] Gamepad support (none today).
- [ ] Replace the browser's built-in `confirm()` dialog for "Start a new game?" with an in-game dialog.

## Release process

### 13. No release process

Work goes straight to `master`, with no README, version tags or changelog.

- [ ] Use pull requests with CI checks.
- [ ] Add a README.
- [ ] Tag releases and keep a changelog.
- [ ] Put a version number into saves and error reports so bug reports can be traced to a build.

## Suggested order

1. Error screen and error reporting (item 1).
2. Save safety (item 2).
3. ESLint and a Vite build with hashed bundles (items 5 and 3).
4. Service worker and self-hosted font (item 4).
5. Smoke test and save round-trip test (item 9).
