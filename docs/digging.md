# Interactive Digging & Water Coupling — Design Plan

A design for expanding the shovel (`js/player/farm.js`) from fixed garden patches into an open-world digging system (trenches, pits, earthen dams, irrigation canals, beach moats, and player-made waterfalls) coupled directly to `docs/water-system.md` and `docs/collision.md`.

---

## 1. Current State & Why Naive Elevation Digging Breaks

Today, `useShovel()` in `js/player/farm.js:98-195` only operates on `TILLABLE = new Set([T.FIELD])` to till flat farming `plots`.

Naively subtracting 1 from `tileHeight` (`1 → 0`) when digging on the village island would break two systems:
1. **Collision breaks:** `tileHeight = 0` is open-sea level, so `acrossLevels` (`js/world/mountain.js:247`) would treat every narrow trench as an impassable sheer cliff edge.
2. **Rivers won't flow into trenches:** Most village rivers sit at `tileHeight = 1` (the same `tileHeight` as surrounding grass), leaving no bed-depth gradient to draw water out of a bank into a newly dug ditch.

---

## 2. Core Data Model: Sub-Level `tileCut` + `tileBerm`

Add two lightweight `Uint8Array` layers to `js/world/layers.js` that operate *between* integer `tileHeight` tiers:

- **`tileCut` (`0 | 1 | 2`):**
  - `0` — normal ground
  - `1` — **trench / canal** (shallow recessed channel, walkable, carries flowing water)
  - `2` — **deep pit / river bed** (swimmable when flooded; hoppable pitfall when dry)
- **`tileBerm` (`0 | 1`):** raised **earthen ridge / dam** piled up from soil.

### Bed & Water Surface Coupling Formula
Using `1 tileHeight = 8 water units` (from `docs/water-system.md`):

```js
bedHeight(i)     = tileHeight[i] * 8 - tileCut[i] * 4 + tileBerm[i] * 4;
surfaceHeight(i) = bedHeight(i) + waterLevel[i];
```

Every natural behavior falls out automatically with zero special-case hacks:
- **Normal land (`tileHeight = 1, tileCut = 0`):** `bed = 8`
- **Natural river / lake (`tileHeight = 1, tileCut = 2`):** `bed = 0`, filled to `waterLevel = 6–7` → **`surface = 6–7`** (`< 8`, so rivers naturally stay inside their banks)
- **Player digs a trench (`tileCut = 1`):** `bed = 4` → right beside a river (`surface = 7`), **`7 > 4`**, so water immediately flows out of the river into the trench (`waterLevel = 3`), follows every connected trench tile dug, and generates `(flowX, flowY)` currents along the carved path
- **Player piles an earth dam (`tileBerm = 1`):** `bed = 12` (`> 7`) → blocks flow, backs water up behind the dam into a pond, and diverts it into any bypass trench

---

## 3. Shovel Controls & Interactions

Keep controls immediate using keys the player already uses:

| Input | Target | Action |
|---|---|---|
| **`F`** | `T.FIELD` (garden patch) | Tills a farm plot (preserves existing farming 100%). |
| **`F`** | Open soft ground (`GRASS`, `DIRT`, `SAND`, `MUD`, `JUNGLE`, `SNOW`, `ASH`) | **1st dig:** carves a recessed trench (`tileCut = 1`).<br>**2nd dig:** deepens into a pit / deep channel (`tileCut = 2`). |
| **`SHIFT+F`** | Dug tile (`tileCut > 0`) | **Fills it back in** (`tileCut--`), restoring ground and cutting off water flow. |
| **`SHIFT+F`** | Flat soft ground (`tileCut === 0`) | **Piles an earthen berm / dam** (`tileBerm = 1`) to block or redirect water. |

---

## 4. Emergent Digging ↔ Water Gameplay

1. **Canal & River Redirection:** Dig from any river or lake bank to carve working streams across the island—directly powering open-ended quests like *"The Village Has No Water"* (`docs/vision.md`).
2. **Auto-Irrigated Farms:** Dig a trench beside planted `plots` (`js/player/farm.js`) and connect it to a river or pond → any plot adjacent to a wet trench (`waterLevel >= 2`) stays watered automatically each day.
3. **Damming & Surge Waves:** Pile berms (`SHIFT+F`), roll boulders, or use frost to plug a stream → upstream backs up into a pond while downstream dries up; breaking or digging through the dam sends a surge wave downstream.
4. **Player-Made Waterfalls:** Dig a trench from the Great Hall terrace stream (`tileHeight = 2`) to the southern terrace rim → water spills over the cliff drop and activates a live `T.FALL` waterfall with mist and plunge-pool foam.
5. **Drain Puddles / Fill Mini-Ponds:**
   - Trench a rainwater puddle downhill toward lower ground or the sea (`tileHeight = 0`) to drain it.
   - Pour the watering can or use Water Dragon breath into a dry dug pit (`tileCut = 1–2`) to fill a lasting mini-pond (evaporating much more slowly than flat surface puddles).
6. **Beach Moats (Groundwater Seepage):** Digging `T.SAND` within `seaDist <= 2` automatically seeps shallow tide-water (`waterLevel = 2`) into the hole so kids can dig wet sand moats on the beach.
7. **Playful Dig Finds:** Digging grass, dirt, or sand occasionally unearths small surprises (worms for fishing bait, clay lumps, beach shells, buried coins), making digging rewarding even away from water.

---

## 5. Visuals, Collision & Safety Guardrails

### Rendering
- **Auto-tiled Recessed Banks:** Reuse the 4-bit neighbor bitmask pattern from `SPR.soil[wet][open]` (`js/player/farm.js:566-568`) inside `paintChunk` / `retile`—dark north/west inner shadow banks and lit south/east rim lips so adjacent dug tiles merge into smooth, continuous canals and ponds.
- **In-Trench Water:** Draw depth-tinted water clipped inside the recessed banks (`level 1` translucent shimmer → `level 3` clear shallow turquoise with directional `(flowX, flowY)` streaks → `level 5+` deep swimmable blue).
- **Earthen Berms:** Render `tileBerm = 1` as a raised dirt/sand ridge that auto-connects along neighboring berm tiles.

### Collision
- `tileCut = 1` (trench): walkable (mild wading slowdown + splash particles when wet); does **not** trigger `acrossLevels`.
- `tileCut = 2` (deep pit): swimmable when `waterLevel >= 4`; when dry, entities can hop out via `SPACE`.
- `tileBerm = 1` (dam): walkable/hoppable dirt ridge that blocks surface water transfer.

### Protected Zones & Graceful Self-Healing
- **Protected zones (`canDig`):** Disallow digging on `T.PATH`, `T.STAIRS`, `T.ROCK`, `T.CLIFF`, `T.MOUNT`, `T.WOOD`, indoors, and within a clearance margin of building doorways, bridges, scarecrows, and quest props.
- **Seepage / Flood Cap:** Water traveling through player-dug trenches loses a small head increment to ground seepage over distance, so diverted rivers travel generously (~25–40 tiles) without permanently flooding the entire island.
- **Easy Undo & Tidy Healing:** `SHIFT+F` fills any trench/pit immediately; abandoned dry trenches far from farms can gradually grass back over after several in-game days while water-filled canals stay permanent.

---

## 6. Phased Implementation Roadmap

### Phase 1 — Open Digging, Trenches, Berms & Auto-Tile Art (`js/world/dig.js`)
- Add `tileCut` and `tileBerm` arrays to `js/world/layers.js`, persisted via `defineFeature('dig')`.
- Expand `useShovel()` (`F` = dig trench/pit, `SHIFT+F` = fill / raise berm) while keeping `T.FIELD` farming intact.
- Add protected-zone checks, recessed-bank & berm rendering via `retile`, beach seepage (`seaDist <= 2`), and playful dig finds.

### Phase 2 — Couple to Cellular Water Solver (`docs/water-system.md` Phase 3)
- Wire `bedHeight = tileHeight * 8 - tileCut * 4 + tileBerm * 4` into the 10 Hz active-tile water solver so digging beside rivers, lakes, or puddles immediately draws flowing water and berms dam/redirect it.

### Phase 3 — Irrigation, Mini-Ponds & Breached Waterfalls
- Auto-water `plots` bordering wet trenches (`waterLevel >= 2`).
- Let the watering can and Water Dragon breath fill dry dug pits into lasting mini-ponds.
- Allow breaching raised terrace rims (`tileHeight >= 2`) to spawn live player-made waterfalls.

### Phase 4 — Pitfalls & Creature Reactions
- Teach wildlife and NPCs to navigate around deep pits, splash happily through shallow canals, or occasionally tumble into dry `tileCut = 2` pitfalls and scramble back out.
