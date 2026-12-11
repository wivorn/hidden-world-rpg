# Dynamic Water System — Review & Architecture Plan

An audit of the game's current water systems (rivers, lakes, waterfalls, ocean, currents, and puddles) and a phased plan for turning them into a unified, dynamic, player-interactive water simulation aligned with `docs/vision.md` and `docs/collision.md`.

---

## 1. Review of Current Water Systems

`js/world/layers.js` already provides a clean layered tile foundation (`tileGround`, `tileSurface`, `tileWater`, `tilePuddle`, `tileHeight`). However, almost every water behavior today is static, binary, or isolated into one-off scripts:

### Rivers & Lakes
- **Files:** `js/world/terrain.js:549-572`, `js/world/tiles.js:203-283`, `js/render.js:219-226`
- **Current behavior:** Static `T.WATER` tiles flagged with `inland[i] = 1` at map generation.
- **Limitations:** Binary wet/dry with no water volume, depth, or flow velocity. Rivers and streams look identical to still lakes (idle surface glints only), exert zero current, and cannot be dammed, diverted, drained, or flooded.

### Waterfalls
- **Files:** `js/world/terrain.js:516-530` (`castFaces`), `js/render.js:235-246`, `js/world/chunks.js:248-268`
- **Current behavior:** Baked once during `castFaces()` as solid `T.FALL` tiles wherever water drops south in `tileHeight` (plus a hardcoded strip on Hawk Rock's east coast).
- **Limitations:**
  - Completely disconnected from upstream water: freezing the stream above a waterfall leaves the waterfall running indefinitely.
  - Mist particles are hardcoded to a single village coordinate (`FALLS = { x: 53 + OX, y: 45 + OY, w: 3 }` in `js/world/chunks.js:248`), so Hawk Rock's waterfall and any new waterfalls emit no mist.
  - `T.FALL` is purely solid (`solid: true`), unfreezable, and applies no push or wetting to its plunge pool.

### Currents (3 Separate One-Off Implementations)
- **Hawk Rock rapids (`js/player/build.js:582-658`):** Hardcoded `rapids[]` boolean mask that pushes only the swimming player strictly **east** (`move(player, CURRENT * dt, 0)`) and triggers a scripted `overTheFalls()` hop eastward. Ignores NPCs, dropped items, logs, animals, boats, and freezing.
- **Grotto channels & Maelstrom (`js/world/whirlpool.js:73-158`):** Closest thing to a real flow field—builds a `Float32Array` `(vx, vy)` per tile (`grottoFlow`) plus an analytical vortex pull (`seaCurrent`) around `WHIRL`. However, it only affects `shipObj`—swimmers, items, and other ships ignore it.
- **Rivers & Ocean:** No currents at all.

### Ocean / Sea
- **Files:** `js/world/terrain.js:333-403`, `js/player/sailing.js`, `js/world/underwater.js`
- **Current behavior:** Static `seaDist` depth bands and static `reef` rings computed once at map generation.
- **Limitations:** No ocean currents or drift outside the maelstrom; `seaDist` and `murk` never recompute if terrain changes dynamically (e.g., cooling lava into rock).

### Puddles
- **Files:** `js/world/puddles.js`
- **Current behavior:** `tilePuddle` overlay that spreads up to `PUDDLE_MOST = 9` tiles on matching `tileHeight`, blocks fire, splashes underfoot, darkens sand, and dries up when not raining.
- **Limitations:** Does not flow downhill (`tileHeight[j] < tileHeight[i]`), does not merge into streams or rivers, and lives apart from `tileWater`.

---

## 2. Recommended Architecture: Hybrid Cellular + Flow-Field Water

Avoid a full Navier-Stokes grid sim (too expensive and noisy for a large tile RPG, and hard to keep stable across chunk boundaries and saves). Instead, use a **Hybrid Cellular + Unified Flow-Field** design:

### A. Separate Ocean from Dynamic Inland Water
- **Ocean (`tileHeight === 0` connected to the map edge):** Treated as an infinite level-0 reservoir/sink. Never runs cellular flood simulation; instead evaluates **continuous analytical currents** (trade currents, gyres, maelstrom vortex, coastal drift) on demand at `(x, y)`.
- **Inland water (`tileHeight >= 1`):** Simulated via a **sparse active-tile queue** running at a fixed tick (**10 Hz**, `0.1 s` step)—only updating tiles whose level or flow changed plus active sources. Typically ~50–300 active tiles (< 0.2 ms/frame).

### B. Unified Data Model
Extend `js/world/layers.js` with compact typed arrays (fast, zero-GC, straightforward to serialize):

- **`waterLevel: Uint8Array` (`0..8`)** — unifies puddles, shallow streams, and deep inland water into one continuous depth scale:
  - `0` — dry
  - `1` — puddle / wet film (splashes, prevents burning, conducts shock, evaporates when isolated)
  - `2–3` — shallow stream (wadeable at reduced speed, carries light dropped items)
  - `4–8` — deep river / lake (swimmable, fishable, floats logs, rafts, and boats)
- **`flowX: Int8Array`, `flowY: Int8Array`** — unified per-tile current velocity vector (`-127..127` scaled to px/s), smoothed from water transfers and also populated for grotto channels.
- **`waterSources: Map<tileIdx, { rate, maxLevel, kind }>`** — headwater springs, mountain sources, and geysers that sustain rivers unless blocked or frozen.
- **Effective water surface height:** `tileHeight[i] * 8 + waterLevel[i]`.

### C. Fixed-Tick Simulation Rules (10 Hz, Active Tiles Only)
For each active inland tile `i` (skipping frozen `surface === ICE` or solid dam/wall blockers):

1. **Sources & Rain:**
   - Each unblocked, unfrozen source replenishes `waterLevel[i]` toward `maxLevel`.
   - Heavy rain gently nudges low basins from `0 → 1` and pauses evaporation.
2. **Gravity First (Downhill & Live Waterfalls):**
   - Check 4 neighbors `j` with `tileHeight[j] < tileHeight[i]` (and passable to water).
   - Transfer water downhill into `j`.
   - When dropping **south** across a cliff drop (`tileHeight[i] > tileHeight[j]`), keep the cliff column's waterfall active (`T.FALL` + mist + plunge-pool foam). When upstream `waterLevel` drops to `0` (dammed or frozen), the waterfall visibly dries up back to bare cliff rock (`T.CLIFF`).
3. **Same-Level Equalization & Flow Vector:**
   - Among neighbors with lower total surface `tileHeight * 8 + waterLevel`, transfer a damped fraction of the difference.
   - Accumulate net `(dx, dy)` transfer into `(flowX[i], flowY[i])` using exponential smoothing so currents feel fluid rather than jittery.
4. **Sinks & Self-Healing Evaporation:**
   - Water reaching the ocean (`tileHeight === 0`) drains cleanly (prevents infinite flooding).
   - Isolated `waterLevel === 1` tiles with no inflow evaporate over time (preserving puddle self-healing).
   - Cap seepage/evaporation balance so a breached river floods a local valley playfully without permanently drowning the whole island.

### D. Universal Current Query (`currentAt(x, y)`)
Replace `sweptAlong` (`js/player/build.js`), `grottoFlow`, and `seaCurrent` (`js/world/whirlpool.js`) with one shared function:

```js
currentAt(x, y) // -> [vx, vy] in px/s
```

- **Inland / Grotto:** bilinearly samples `(flowX, flowY)`; returns `[0, 0]` if the tile is frozen (`T.ICE`).
- **Open Sea:** evaluates the maelstrom vortex plus authored ocean currents.
- **Universal consumers:**
  - **Swimmers (player, NPCs, animals):** gentle drift in rivers, strong sweep in rapids in *any* direction, and tumbling over any active waterfall.
  - **Ships & rafts:** sailing eases drift toward `currentAt(x, y)`.
  - **Buoyant objects & drops:** logs, wooden crates, apples, seeds, fish, and craftable rafts float downstream, drop over waterfalls, and wash ashore.
  - **Contraptions:** waterwheels spin at speed proportional to `Math.hypot(vx, vy)`.

---

## 3. Emergent Player & Elemental Interactions

With volume, flow, and elevation unified, high-leverage sandbox interactions come from small systemic rules:

- **Digging trenches (Shovel):** Lowering soil/grass by 1 level beside a river or lake immediately pulls water into the trench and redirects flow (directly enabling open-ended quests like *"The Village Has No Water"* in `docs/vision.md`).
- **Damming & surges (Boulders, logs, earth walls, frost):** Blocking a channel halts water transfer → `waterLevel` rises into a pond behind the dam while downstream dries up and waterfalls stop; breaking or melting the dam sends a surge wave downstream.
- **Freezing waterfalls:** Frost breath on an active waterfall freezes it into a **climbable icefall**; fire melts it back to rushing water.
- **Non-destructive bridges (`T.WOOD`):** Bridges live on the surface/platform layer while `waterLevel` and `(flowX, flowY)` keep flowing underneath without severing the river.
- **Lightning × Water:** Lightning striking any tile with `waterLevel >= 1` BFS-chains across connected wet tiles (capped radius), stunning fish or powering copper/crystal devices.
- **Water × Lava:** Flowing water meeting `T.LAVA` bursts into steam and cools it into walkable basalt rock (locally updating `seaDist` when extending coastlines).
- **Flow-driven visuals:** Replace east-only `drawRapids` and hardcoded `FALLS` mist with animated foam streaks aligned to `(flowX, flowY)` (density/speed proportional to magnitude) and automatic mist + plunge ripples at the foot of every active waterfall tile.

---

## 4. Phased Implementation Roadmap

### Phase 1 — Unified Current Field (`currentAt`) & Flow Visuals
- Add `flowX` / `flowY` arrays and `currentAt(x, y)`.
- Migrate Hawk Rock rapids, grotto channels, and the maelstrom onto `currentAt`; populate gentle flow along the village stream and forest river.
- Replace `drawRapids` (`js/player/build.js:634-658`) with directional flow streaks driven by `(flowX, flowY)`.
- Make dropped items and logs float and drift along `currentAt`.

### Phase 2 — Live Waterfalls & Elemental Reactions
- Tie `T.FALL` tiles to upstream water availability so damming or freezing upstream stops the waterfall.
- Emit mist and plunge-pool splashes automatically at the base of any active waterfall tile (removing hardcoded `FALLS` in `js/world/chunks.js:248`).
- Allow frost to freeze waterfalls into climbable icefalls and fire to thaw them.

### Phase 3 — Cellular Inland Water (`waterLevel`, Sources, Digging & Damming)
- Unify `tilePuddle` (`waterLevel = 1`) with shallow streams (`2–3`) and deep inland water (`4–8`).
- Add `waterSources` and the 10 Hz sparse active-tile solver with downhill transfer, same-level equalization, ocean sinks, and evaporation self-healing.
- Hook up shovel trenching to redirect water and boulders/logs/ice plugs to dam it, keeping `T.WOOD` bridges non-destructive over flowing water.
- Persist modified `waterLevel` / source diffs in `js/save.js`.

### Phase 4 — Buoyancy, Ocean Currents & Water Machines
- Add craftable/rideable rafts and buoyant floating props.
- Add authored ocean trade currents and coastal drift for sailing.
- Add lightning conduction across connected `waterLevel >= 1` tiles and waterwheels driven by `currentAt`.
