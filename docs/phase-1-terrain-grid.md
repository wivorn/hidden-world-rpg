# Phase 1 Technical Spec — Ground & Surface Grid + Unified Registry + Fast Repaint

**Goal:** Untangle Numina's overloaded single `map` `Uint8Array` into orthogonal **`ground` + `surface` + sparse `tileState`** layers behind a chunk-ready `WorldGrid` API, unify all scattered tile metadata tables into one declarative registry, and replace 9-chunk eviction in `retile()` with fast in-place dirty-tile repainting.

**Strict Phase 1 invariant:** **Zero unintentional visual or gameplay regressions.** Every existing Playwright test—including `test/e2e/art.spec.mjs`, `test/e2e/save.spec.mjs`, and `test/e2e/reactions.spec.mjs`—must stay green. Elevation (`tier` / `T.CLIFF` / `T.MOUNT`) remains compatible in Phase 1 and is cleanly refactored in Phase 3.

---

## 1. Current Pain Points Addressed

| Today's Problem | Location | Phase 1 Fix |
|---|---|---|
| Single `map[i]` mixes terrain, surface cover, and transient states (`T.ICE`, `T.HOLE`, `T.FIELD`) | [js/world/terrain.js](file:///Users/will/Projects/hidden-world-rpg/js/world/terrain.js#L10-L48) | Separate `ground: Uint8Array`, `surface: Uint8Array`, and sparse `tileState: Map` |
| Tile rules duplicated across ~10 files (`WALKABLE`, `isSolidTile`, `FREEZES`, `GRASSY`, `SHORE_FILL`, `SPLIT_RANK`, `RIMMED`, `surfaceUnder`, map colors) | `terrain.js`, `tiles.js`, `breath.js`, `main.js`, `map.js`, `editor.js` | Single source of truth: `GROUND_DEF` and `SURFACE_DEF` tables |
| Frost overwrites `map[i] = T.ICE` and tracks `was` in `iced` Map; ice holes track a second `holes` Map; grass fire uses pixel circles in `marks[]` | [js/dragons/breath.js](file:///Users/will/Projects/hidden-world-rpg/js/dragons/breath.js#L1597), [js/player/fishing.js](file:///Users/will/Projects/hidden-world-rpg/js/player/fishing.js#L216) | All live in `surface` + sparse `tileState`, ticked by one `terrainState` feature |
| `retile()` evicts up to **9 whole 16×16 chunks** per changed tile | [js/player/build.js](file:///Users/will/Projects/hidden-world-rpg/js/player/build.js#L194-L204) | Per-tile dirty queue repaints only changed tiles + 8 neighbors in place on cached chunk canvases |
| Direct `map[y * MAP_W + x]` indexing makes future world growth past 640×480 painful | Across `js/world/`, `js/core/`, `js/ui/` | All new/migrated code reads/writes through `WorldGrid` query/mutation functions |

---

## 2. Data Architecture

Create a new core world module **`js/world/grid.js`** (inserted in `js/game.js` right before `js/world/terrain.js`, followed by `npm run imports`).

### A. Enum IDs (`G` for Ground, `S` for Surface)

```js
// Base geology / medium (stored in ground: Uint8Array)
export const G = {
  WATER: 0,
  SOIL: 1,
  SAND: 2,
  ROCK: 3,
  ASH: 4,
  MUD: 5,
  SPRING: 6,
  LAVA: 7,
  CAVE: 8,
  // Transitional values kept until Phase 3 (elevation & platforms) retires them:
  CLIFF: 9,
  STAIRS: 10,
  FALL: 11,
  WOOD: 12,
  MOUNT: 13,
  // Interior room tiles (until interiors move to separate spaces):
  FLOOR: 14,
  WALL: 15,
  VOID: 16,
  DOOR: 17,
};

// Cover / state sitting on top of ground (stored in surface: Uint8Array)
export const S = {
  NONE: 0,
  GRASS: 1,
  JUNGLE: 2,
  SNOW: 3,
  ICE: 4,
  ICE_HOLE: 5,
  FROST: 6,      // thin frost rime (Phase 2)
  PATH: 7,       // cobblestone
  HAY: 8,
  FIELD: 9,      // garden/farmable turf
  TILLED: 10,    // dug soil plot
  CHARRED: 11,   // burnt ground (regrows back to grass/jungle)
  BASALT_CRUST: 12, // cooled walkable lava crust
  PITFALL: 13,   // dug 1-level hole (Phase 2)
};
```

### B. Exact Lossless Mapping from Legacy `T.*` → `(G, S)`

During Phase 1, `generateMap()` populates `ground` and `surface` cleanly (while keeping a thin compatibility wrapper `tileAt` / `setTile` until all call sites are migrated):

| Legacy `T.*` | `ground` (`G`) | `surface` (`S`) | Notes |
|---|---|---|---|
| `T.WATER` | `G.WATER` | `S.NONE` | `inland`, `reef`, `murk`, `seaDist` unchanged |
| `T.GRASS` | `G.SOIL` | `S.GRASS` | Seasonal palette & flowers belong to `S.GRASS` |
| `T.DIRT` | `G.SOIL` | `S.NONE` | Bare soil |
| `T.PATH` | `G.SOIL` | `S.PATH` | Cobblestone over soil |
| `T.HAY` | `G.SOIL` | `S.HAY` | Flammable surface over soil |
| `T.FIELD` | `G.SOIL` | `S.FIELD` | Garden patch over soil |
| `T.JUNGLE` | `G.SOIL` | `S.JUNGLE` | Dense jungle turf over soil |
| `T.SAND` | `G.SAND` | `S.NONE` | Dunes on Speck isle |
| `T.ROCK` | `G.ROCK` | `S.NONE` | Scree / mountain ledge rock |
| `T.SNOW` | `G.ROCK` *(mountain)* or `G.SOIL` *(frozen isle)* | `S.SNOW` | Melting snow naturally reveals rock or soil underneath! |
| `T.ICE` | `G.WATER` *(lakes/tarn)* or underlying `G` *(frost breath)* | `S.ICE` | Permanent lake ice has no thaw timer; frost breath adds a timer in `tileState` |
| `T.HOLE` | `G.WATER` | `S.ICE_HOLE` | Ice-fishing hole over water; refreezes to `S.ICE` |
| `T.ASH` | `G.ASH` | `S.NONE` | Volcanic ash |
| `T.LAVA` | `G.LAVA` | `S.NONE` | Cooled lava sets `S.BASALT_CRUST` without destroying `G.LAVA` |
| `T.SPRING` | `G.SPRING` | `S.NONE` | Hot spring |
| `T.MUD` | `G.MUD` | `S.NONE` | Swamp / soaked mud |
| `T.CAVE` | `G.CAVE` | `S.NONE` | Cave floor |
| `T.CLIFF / STAIRS / FALL / WOOD / MOUNT / FLOOR / WALL / VOID / DOOR` | matching `G.*` | `S.NONE` | Retired in Phase 3 when `elev` + `edges` + `WalkableSurface` replace them |

### C. Unified Declarative Registries (`GROUND_DEF` & `SURFACE_DEF`)

Every gameplay, audio, rendering, map, and editor property is looked up from one table instead of 10 scattered `Set`s and `switch` statements:

```js
// Example entries — every ground & surface has one complete record
export const GROUND_DEF = {
  [G.WATER]: {
    id: 'water', name: 'Water',
    walkable: false, solid: true, wet: true, fishable: true,
    freezable: true, diggable: false, rimmed: false,
    splitRank: 1, stepSound: 'water', cliffMaterial: 'rock',
    mapColor: '#3a84d8',
  },
  [G.SOIL]: {
    id: 'soil', name: 'Dirt',
    walkable: true, solid: false, wet: false, fishable: false,
    freezable: true, diggable: true, rimmed: false,
    splitRank: 13, stepSound: 'grass', cliffMaterial: 'soil',
    mapColor: '#9c7246',
  },
  // ... all G entries
};

export const SURFACE_DEF = {
  [S.NONE]: { id: 'none', covers: false },
  [S.GRASS]: {
    id: 'grass', name: 'Grass', covers: true,
    walkable: true, solid: false, flammable: true,
    diggable: true, rimmed: true, splitRank: 15,
    stepSound: 'grass', shoreFill: () => PAL.grass,
    regrowsFrom: S.CHARRED,
  },
  [S.ICE]: {
    id: 'ice', name: 'Ice', covers: true,
    walkable: true, solid: false, slippery: true,
    meltable: true, splitRank: 6, stepSound: 'stone',
    lipColors: () => [PAL.snow, PAL.snowLight, PAL.snowDark],
  },
  [S.ICE_HOLE]: {
    id: 'iceHole', name: 'Ice Hole', covers: true,
    walkable: false, solid: true, wet: false, fishable: true,
    splitRank: 0, // square edge
  },
  // ... all S entries
};
```

**Effective tile query resolution:**
A surface with `covers: true` overrides `walkable`, `solid`, `wet`, `fishable`, `slippery`, `stepSound`, `splitRank`, `rimmed`, and `mapColor` where defined; otherwise it inherits from `GROUND_DEF[ground[i]]`.
- Example: `ground = G.WATER, surface = S.ICE` → `isWalkable() === true`, `isSlippery() === true`, `isWet() === false`.
- Example: `ground = G.WATER, surface = S.ICE_HOLE` → `isWalkable() === false`, `isWet() === false`, `isFishable() === true`.
- Example: `ground = G.LAVA, surface = S.BASALT_CRUST` → `isWalkable() === true` until crust timer expires!

### D. Sparse Dynamic State (`tileState`) & Feature Registration

```js
// Sparse map keyed by flat tile index (y * MAP_W + x) — only allocated for actively changing tiles!
// TileState = {
//   surfaceT?: number,       // seconds until surface reverts
//   surfaceMax?: number,     // total duration for revert / thaw
//   revertTo?: number,       // surface S.* to restore (e.g., S.NONE, S.ICE, S.GRASS)
//   waitClear?: boolean,     // e.g., frozen water waits until nobody stands on it
//   burnT?: number,          // active fire timer (migrated from grass marks)
//   wetness?: number,        // 0..1 moisture (for rain/watering/regrowth)
//   permanent?: boolean,     // player-made persistent surface change (saved in saveWorld)
// }
export const tileState = new Map();
```

Register **`terrainState`** with `defineFeature` ([js/core/features.js](file:///Users/will/Projects/hidden-world-rpg/js/core/features.js)):
- **`update(dt)`**: Advances timers only on `tileState.entries()` ($O(\text{active})$):
  - Thaws timed `S.ICE` back to `revertTo` (calling `sinkThrough()` if `ground === G.WATER` and clear).
  - Refreezes `S.ICE_HOLE` back to `S.ICE` (respecting active fishing line).
  - Ticks burning tiles & regrows `S.CHARRED` back to `S.GRASS` / `S.JUNGLE` (faster during rain!).
  - Flushes the dirty-tile repaint queue once per frame.
- **`save()` / `load(data)`**: Serializes only **persistent** surface deltas (and active long-lived timers like ice holes / tilled soil / charred patches) as compact `[idx, ground, surface, state]` tuples in `saveWorld()`—automatically compatible with `test/e2e/save.spec.mjs` and future co-op sync.

### E. Chunk-Ready `WorldGrid` Facade

All gameplay, AI, collision, and UI code queries tiles via functions rather than raw `map[y * MAP_W + x]`:
- `groundAtTile(tx, ty)`, `surfaceAtTile(tx, ty)`, `stateAtTile(tx, ty)`
- `setGround(tx, ty, g, opts)`, `setSurface(tx, ty, s, stateOpts)`
- `isWalkableTile(tx, ty)`, `isSolidAtTile(tx, ty)`, `isWetTile(tx, ty)`, `isFishableTile(tx, ty)`, `isSlipperyTile(tx, ty)`
- `stepSoundAt(px, py)` (replaces `surfaceUnder()` in `js/main.js`)
- `effectiveGroundAt(px, py)` (split-tile-aware point query, replacing `groundAt()`)

Because callers never touch raw array strides directly, swapping the backing store to dynamic chunks (`Map<chunkKey, ChunkArrays>`) in Phase 8 becomes a localized internal change inside `js/world/grid.js`.

---

## 3. Fast In-Place Dirty-Tile Repainting

Today `retile(tiles)` in [js/player/build.js](file:///Users/will/Projects/hidden-world-rpg/js/player/build.js#L194-L204) deletes up to **9 entire 16×16 chunk canvases** for a single tile change (2,304 tiles repainted for 1 tile!).

### New Pipeline in [js/world/chunks.js](file:///Users/will/Projects/hidden-world-rpg/js/world/chunks.js)
1. `markTileDirty(tx, ty)` adds `(tx, ty)` and its **8 neighbors** (needed for diagonal split corners, shoreline rims, grass blends, and cliff edges) into a `Set<number>` (`dirtyTiles`).
2. Once per frame (right before drawing, or at end of `terrainState.update()`), `flushDirtyTiles()` groups dirty tile indices by chunk `(ci, cj)`:
   - If the chunk is not currently cached in `chunks`, skip it (it will paint fresh when scrolled into view).
   - If the chunk was a shared open-sea canvas (`chunkSea[k] >= 0`), detach it into a dedicated canvas first (`chunkSea[k] = -1`) and paint it once.
   - Otherwise, **paint only the dirty tiles** directly onto the existing cached chunk canvas (`clearRect` + `groundTile` + `decorTile` on each `(tx, ty)`).
3. **Result:** Freezing 20 tiles with frost breath or burning a patch of grass repaints ~40 tiles instead of ~9×256 = 2,304 tiles (>50× faster, smooth 60fps on iPhone WebKit).

---

## 4. Visual Rendering Parity (`js/world/tiles.js`)

In Phase 1, `paintGround(g, x, y, X, Y)` renders using `(ground, surface)` while producing **pixel-identical output** for every existing tile on the map:
- If `surface !== S.NONE`, dispatch to the surface painter (`grassTile`, `cobbleTile`, `snowTile`, `iceTile`, `holeTile`, `fieldTile`, `jungleTile`, `hayTile`, plus new `charredTile` & `basaltCrustTile` painters).
- Otherwise dispatch to the base ground painter (`waterTile`, `dirtTile`, `sandTile`, `screeTile`, `ashTile`, `lavaTile`, `springTile`, `mudTile`, etc.).
- `splitAt(x, y)` computes its kind key from `effectiveSplitRank(x, y)` + `tier` + `waterBand`, preserving every diagonal coastline and seam identically so `test/e2e/art.spec.mjs` passes with zero unexpected diffs.
- `borrow(i, j)` in [js/world/tiles.js](file:///Users/will/Projects/hidden-world-rpg/js/world/tiles.js#L782) borrows `[ground, surface, tier, seaDist, elev, reef, murk]` cleanly.

---

## 5. Step-by-Step Commit Plan (Phase 1)

Following `CLAUDE.md` rules (separate pure moves from behavior changes, run `npm run imports` after adding/moving exports, keep `npm test` + Playwright green on every commit):

1. **Commit 1 — Add `js/world/grid.js` with `G`, `S`, `GROUND_DEF`, `SURFACE_DEF`, `ground`, `surface`, `tileState`, and query API.**
   - Wire into `js/game.js` and sync `ground`/`surface` alongside `map` during `generateMap()`.
   - Replace scattered property tables (`WALKABLE`, `isSolidTile`, `isWet`, `isFishable`, `FREEZES`, `GRASSY`, `SHORE_FILL`, `SPLIT_RANK`, `RIMMED`, `surfaceUnder`, `map.js` colors) with `GROUND_DEF` / `SURFACE_DEF` lookups.
   - Verify: `npm test` + `npm run test:e2e`.
2. **Commit 2 — Switch `tiles.js`, `chunks.js`, `collision.js`, `render.js`, and `terrain.js` to read `ground` + `surface` directly.**
   - Remove the legacy `map` array once all readers/writers use `grid.js` (keeping thin editor/test helpers as needed).
   - Verify: `test/e2e/art.spec.mjs` pixel-identical, `test/e2e/world.spec.mjs` & `save.spec.mjs` passing.
3. **Commit 3 — In-place dirty-tile repainting (`markTileDirty` / `flushDirtyTiles`).**
   - Upgrade `retile()` to enqueue dirty tiles instead of deleting 9 chunks; keep full-clear only for season palette swaps (`applySeason`).
   - Verify: `npm test` + e2e reactions & build tests.
4. **Commit 4 — Migrate `iced` (`breath.js`), `holes` (`fishing.js`), and `terrainState` feature.**
   - Register `terrainState` via `defineFeature`, move frost-ground thaw & ice-hole refreeze onto `surface` + `tileState`, and add `S.CHARRED` + `S.BASALT_CRUST` support so fire/lava interactions are immediately backed by real surface state.
   - Verify: `npm test` + `test/e2e/reactions.spec.mjs` + `test/e2e/save.spec.mjs` + new unit/e2e tests verifying freezing water leaves `G.WATER` intact underneath and thawing restores it cleanly.

---

## 6. Exit Criteria for Phase 1

- [ ] No single overloaded `T.*` enum mixing terrain and surface cover.
- [ ] One declarative `GROUND_DEF` + `SURFACE_DEF` registry drives walkability, collision, sound, map colors, split-tile ranks, and editor palette.
- [ ] Freezing water, chopping ice holes, cooling lava, and charring grass modify `surface` + `tileState` without losing underlying `ground`.
- [ ] Dirty tiles repaint in place on cached chunks (no 9-chunk evictions).
- [ ] `npm test`, `test/e2e/art.spec.mjs`, `test/e2e/save.spec.mjs`, and `test/e2e/reactions.spec.mjs` all pass.
