# Numina — Master Engineering Plan

This plan translates [vision.md](vision.md) into **7 incremental, testable phases** built directly on Numina's existing ES-module architecture (`js/game.js`, `npm run imports`, `defineFeature`, `saveWorld`, `npm test`, and Playwright e2e + art tests).

Each phase leaves the game **100% playable and all tests green**—no big-bang rewrites.

---

## Architecture Principles (Preserved Throughout)

1. **Four orthogonal terrain layers:**
   - **Base Terrain (`ground`)** — underlying geology/medium (`water`, `soil`, `sand`, `rock`, `ash`, `mud`, `spring`, `lava`, `cave`).
   - **Surface (`surface` + sparse `tileState`)** — cover & transient states (`grass`, `snow`, `ice`, `iceHole`, `frost`, `cobble`, `hay`, `tilled`, `charred`, `basaltCrust`, `pitfall`).
   - **Elevation (`elev`) + Edges (`edgeOverrides`)** — integer heightfield where cliffs are *derived from neighbor elevation deltas*, never stored as tiles; special crossings (`stairs`, `ramp`, `beach`, `ladder`, `vines`) are sparse edge overrides.
   - **Platforms & Entities (`WalkableSurface` + `entity.z`)** — bridges, docks, and treehouse decks sit *above* terrain without overwriting it; walking, jumping, climbing, sledding, and flying share one vertical coordinate `z`.
2. **Typed-array speed + sparse deltas:** Dense typed arrays for fast mobile/iPad WebKit performance, behind a **chunk-ready `WorldGrid` API** so the map can grow past 640×480 when major outer islands expand. Only sparse deltas from generated defaults are saved in `saveWorld()`.
3. **One universal effect bus:** Dragon breaths, tools, tossed items, contraptions, fires, and weather all emit the same effect verbs against `{ entity | tile | tileEdge }`.
4. **Derived data stays cached, never authoritative:** Cliff masks, split-tile seams, nav links, and chunk canvases regenerate locally on `terrainChanged` events.

---

## Phase Roadmap to Vertical Slice 1 ("The Living Village Sandbox")

### Phase 1 — Ground & Surface Split + Unified Registry + Fast Repaint
*Detailed spec: [phase-1-terrain-grid.md](phase-1-terrain-grid.md)*

- Introduce `WorldGrid` facade (`getGround`, `getSurface`, `setSurface`, `getElev`, `getState`, `markDirty`) designed for future chunk streaming beyond 640×480.
- Consolidate all scattered tile property tables (`WALKABLE`, `isSolidTile`, `isWet`, `FREEZES`, `GRASSY`, `SHORE_FILL`, `SPLIT_RANK`, `RIMMED`, `surfaceUnder`, map colors, editor labels) into `TERRAIN_DEF` and `SURFACE_DEF`.
- Split `map` into `ground: Uint8Array` + `surface: Uint8Array` + sparse `tileState: Map<idx, TileState>` registered via `defineFeature({ id: 'terrainState', ... })`.
- Migrate `iced` (`breath.js`), `holes` (`fishing.js`), `T.FIELD` / `plots` (`farm.js`), seasonal grass (`season.js`), and grass fires (`marks`) onto `surface` + `tileState`.
- Replace 9-chunk eviction in `retile()` (`build.js`) with **in-place dirty-tile repainting** (repainting only changed tiles + 8 neighbors onto existing chunk canvases).
- **Verification:** Visual parity on `test/e2e/art.spec.mjs`, exact save round-trips on `test/e2e/save.spec.mjs`, all existing reaction tests passing.

---

### Phase 2 — Universal Chemistry Engine & Minute-1 Sandbox Toys
- Upgrade [js/world/reactions.js](file:///Users/will/Projects/hidden-world-rpg/js/world/reactions.js) from 4 hard-coded object kinds to **material-property tags** across tiles, surfaces, objects, items, and cliff edges (`flammable`, `meltable`, `freezable`, `wettable`, `conductive`, `breakable`, `movable`, `lightable`, `growable`, `reflective`, `buoyant`).
- Add `TILES` and `EDGES` reaction tables + **active-tile cellular tick** ($O(\text{active})$):
  - Fire spreads across flammable grass/hay/wood → chars → regrows faster in rain.
  - Water/rain wets soil into mud, puts out fire with steam, cools lava to temporary walkable `basaltCrust`, washes snow.
  - Frost freezes water into ice (`surface: ICE` over `ground: WATER`), frosts grass, cools lava.
  - Lightning chains across connected wet tiles, water, metal, and crystals.
- **Minute-1 Toys & Early-Game Experimentation** (making pre-dragon play awesome):
  - **Item tossing:** Throw any carried/bag item along an arc; on impact it emits material/effect reactions (apples feed animals or knock down beehives, stones crack thin ice or trigger switches, seeds sprout on wet soil, flaming sticks ignite targets).
  - **Beehives & bees:** Hanging hives on trees; shaking/bonking releases chasing bees calmed by water dives, smoke, or frost.
  - **Free digging & animal pitfalls:** Relax `TILLABLE` beyond `T.FIELD`; shovel can till soil, plant flowers/crops anywhere open, or dig a 1-level pitfall hole that small/wandering animals can tumble into (and scramble out of or be rescued from).
  - **Experimental cooking:** Toss multiple ingredients into a campfire/pot to discover recipes & playful effects (including dragon treats).
  - **Animal feeding:** Toss or offer food to wild/farm animals to befriend or lure them.
- **Self-healing guardrails:** Building/NPC safe zones, gentle forest sapling regrowth, puddle draining, Lost & Found recovery.

---

### Phase 3 — True Elevation (`elev`), Derived Cliffs, Edges & Walkable Platforms
- Replace `tier[]` ([mountain.js](file:///Users/will/Projects/hidden-world-rpg/js/world/mountain.js)), `elev[]` ([terrain.js](file:///Users/will/Projects/hidden-world-rpg/js/world/terrain.js)), and `T.CLIFF` / `T.MOUNT` tiles with one unified **`elev: Int8Array`** heightfield (`0` = sea level, `1` = island ground, `2..6` = plateaus/mountain tiers, negative = basins/trenches).
- Compute **4-bit cardinal cliff masks** (`N=1, E=2, S=4, W=8`) and height deltas dynamically from neighbor elevations; expose `cliffMaterial` from `TERRAIN_DEF` so cliff faces can be targeted by effects (`{ type: 'tileEdge', tx, ty, dir }`).
- Introduce sparse **`edgeOverrides: Map<edgeKey, EdgeOverride>`** for `stairs`, `ramp`, `beach` (smooth coast without sea cliff), `ladder`, and climbable `vines`.
- Convert bridges, boardwalks, and docks from destructive `T.WOOD` tiles into **`WalkableSurface` platform overlays** so water remains intact underneath and wooden bridges can interact with fire/water.
- Unify movement and collision (`blocked`, `acrossTiers`, `cliffAhead`, `ledgeDrop`, `faceClimb`) onto **`canTraverse(actor, from, to)`** using `MovementCapabilities` (`canFly`, `canClimb`, `canSwim`, `maxStepHeight`, `maxDropHeight`), and add shared **edge-aware A\* pathfinding** for NPCs and creatures.

---

### Phase 4 — Small-Step 2.5D Renderer (`ELEV_PX = 8`) & Unified Entity `z`
- Introduce `worldToScreen(x, y, z) = { sx: x, sy: y - z * 8 }` across [render.js](file:///Users/will/Projects/hidden-world-rpg/js/render.js) and camera/picking helpers, keeping world `(x, y, z)` strictly authoritative for collision and physics.
- Upgrade chunk rendering ([chunks.js](file:///Users/will/Projects/hidden-world-rpg/js/world/chunks.js)) to **elevation-aware row/tier bands** interleaved with entity Y-sorting so entities naturally pass *behind* tall south-facing cliffs and walk *over* elevated bridges while boats/creatures swim underneath.
- Preserve Numina's signature **diagonal split-tiles (`splitAt`)** on flat same-elevation borders; render modular vertical cliff rims, repeatable material faces (granite, basalt, soil, ice, crystal), corners, and foot shadows for elevation drops.
- Add subtle **silhouette peek-through** when the player walks behind a multi-level cliff, and reverse height-aware picking for touch/mouse and the level editor ([editor.js](file:///Users/will/Projects/hidden-world-rpg/js/dev/editor.js)).
- Unify `entity.z` for walking, jumping, climbing, dragon flight (`f.alt`), and **ice sledding** down sloped snow/ice terrain!
- Update `test/e2e/art/` baselines deliberately after visual review.

---

### Phase 5 — Hybrid Downhill Water Simulation & Guided Terraforming
- Add **`waterDepth: Uint8Array`** (fixed-point units matching elevation) for **inland water only** (ocean stays fixed sea-level `elev = 0`, acting as an infinite drain).
- Run a sparse, volume-conserving downhill fluid tick on active water tiles using `waterSurface = elev + waterDepth`:
  - Springs emit steady flow; rain adds shallow surface water; shallow puddles evaporate over time.
  - Water flows downhill into dug trenches/channels, pools behind dams/boulders, forms **automatic waterfalls** wherever flowing water crosses a cliff drop, and hydrates adjacent soil/crops!
  - Buoyant objects (logs, rafts, paper boats, drops) drift along water flow vectors.
- **Guided Terraforming** (`raiseTerrain`, `lowerTerrain`, `depositMaterial` emitting `terrainChanged`):
  - **Shovel:** Digs 1-level trenches/holes in open soil/sand/snow (blocked under buildings, NPCs, and hard rock; capped max neighbor cliff delta).
  - **Earth Dragon** *(new species)*: Raises/lowers larger terrain areas, moves heavy boulders, grows climbable vines on cliff faces, and sprouts plants.
  - **Magma Dragon** *(Earth × Fire fusion)*: Pours molten lava that reacts with water (including ocean shore!) to solidify into permanent elevated basalt rock—letting players **extend land into the sea**.

---

### Phase 6 — Cozy Functional Building, Contraptions & Grounded Dragon Companions
- **Unified Placeable Builder:** Expand [build.js](file:///Users/will/Projects/hidden-world-rpg/js/player/build.js) so kids can freely place bridges, docks, stairs, ladders, fences, lanterns, benches, furniture, dragon dens, water troughs, and elevated treehouse platforms anywhere physically valid, persisted cleanly in `saveWorld()`.
- **Core Contraption Primitives:**
  - *Pushable boulders/crates/snowballs* (block or unblock flowing water, weigh switches, roll downhill).
  - *Waterwheels & windmills* (spin when placed in flowing water/waterfalls or wind/Cloud Dragon gusts, powering village mills/lifts).
  - *Conductive paths & optical prisms* (extend Sky Isle's prism mechanic into placeable mirrors/prisms + lightning-conducting wet mud/copper/crystals to power ancient mechanisms).
- **Living Dragons:**
  - Add autonomous dragon behaviors & quirks (seeking warmth/forge in rain, chasing butterflies, napping in player-built dens, reacting to favorite foods).
  - Add **grounded companion helper actions** so bonded dragons (even on foot, before flying or in tight spaces) can light lanterns, water crops, freeze streams, push boulders, or power mechanisms alongside the player.

---

### Phase 7 — Vertical Slice 1: Living Village Problems, Discovery Notebook & NPC Memory
- **Reshape Home Island** to showcase every systemic loop seamlessly (mountain spring feeding the village river past a rockslide chokepoint, dryable well & terrace fields, bee-hive orchard, snowy sled slope, cove for land-building, cave with optical/conductive mystery).
- **5 Signature Open-Ended Village Situations** (outcome-based world checks, never one scripted path):
  1. *"The Village Has No Water"* (blocked upstream river / dry well / wilting fields)
  2. *"The Broken Crossing"* (bridge/ice/earth ramp/boat across the swollen stream so villagers reach the east orchard)
  3. *"The Dark Mill / Ancient Lanterns"* (waterwheel, windmill, fire, or conductive lightning puzzle)
  4. *"The Orchard Bees & Lost Honey"* (tossing, smoke, water, or frost experimentation)
  5. *"A Cozy Home & Dragon Den"* (functional building that attracts villagers/birds/dragons)
- **Discovery Notebook:** Replace linear checklist UI in [journal.js](file:///Users/will/Projects/hidden-world-rpg/js/story/journal.js) with an illustrated discovery log (reactions found, recipes cooked, tinkered items, wildlife & dragon notes, active village situations) + opt-in tiered hint button.
- **Shared NPC Memory + Expanded LLM Souls + Optional TTS:**
  - Subscribe an NPC memory module to `terrainChanged`, `objectPlaced`, `situationSolved`, `fireStarted`, and `giftGiven` events so all villagers comment naturally via offline lines.
  - Extend the live LLM soul architecture (`npcs/*/SOUL.md`) to **Mom, Village Chief, and the lonely Fisherman** (and later each major **Island Chief**), plus optional Web Speech / TTS read-aloud for younger kids.

---

## Beyond Vertical Slice 1 (Phases 8+)

Once Vertical Slice 1 feels unforgettable on the Home Island:
- **Phase 8 — Chunked Expanding World & Major Tribe Islands:** Migrate `WorldGrid`'s backing store from fixed 640×480 to dynamically allocated chunks (`Map<chunkKey, ChunkData>`), then expand major outer islands (Frozen, Volcano, Jungle/Swamp, Ruin, Dunes, Stormcrown Tor, Earth Tribe Isle) to Home-Island scale with unique tribes, Island Chiefs, mysteries, and dragon lore.
- **Phase 9 — Sibling & Parent Co-op:** Layer Host-and-Join co-op ([multiplayer-coop.md](multiplayer-coop.md)) on top of our delta-based `saveWorld()`, adding optional drop-in **Dragon Companion mode** for younger siblings.
- **Phase 10 — Controls Polish, Creative Mode & Sketchbook:** Streamlined touch/iPad gestures, optional Creative/Free-Play mode, and in-journal Sketchbook snapshots.
