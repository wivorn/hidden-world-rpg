# Dynamic House Interior System — Review & Architecture Plan

An audit of the current house interior system (`js/world/rooms.js`) and a phased plan for making interiors dynamic so players can hang items on walls, place and use stationary tools, decorate, add furniture, and rearrange rooms freely.

---

## 1. Review of the Current Interior System

Rooms live in a horizontal strip of tile rows below `MAP_H` (`ry = ROOM_Y` in `js/world/rooms.js:429-451`), with room-local helpers (`roomSpot`, `inRoom`) and chunk invalidation that already repaints rooms whole (`js/world/chunks.js:148-153`).

The main blocker to dynamic decorating is that **interior content is split across three incompatible storage/render paths**:

### Wall Decor (`r.wall`)
- **Files:** `js/world/rooms.js:36-41`, `js/world/rooms.js:728-773` (`drawWallItem`)
- **Current behavior:** Hardcoded `[kind, x]` tuples painted **directly onto the static chunk canvas** inside `drawRoom()`.
- **Limitations:** Not real `objects`, no hitboxes, only 5 hardcoded shapes (`window`, `shelf`, `shield`, `tapestry`, `rack`). Interactive wall pieces (`mirror`, `wallMap`) had to be worked around by placing them in `r.furniture` at `y = 0`.

### Rugs (`r.rugs`)
- **Files:** `js/world/rooms.js:42`, `js/world/rooms.js:790-797`
- **Current behavior:** Hardcoded `[x, y, w, h, color]` tuples baked statically onto the chunk canvas.
- **Limitations:** Cannot be picked up, moved, swapped, or dyed.

### Floor Furniture (`r.furniture`)
- **Files:** `js/world/rooms.js:43-54`, `js/world/objects.js:728`
- **Current behavior:** Spawned once at startup via `addAbs(k, ...roomSpot(r, x, y))`, with colliders built once.
- **Limitations:**
  - **Cached singletons & hardcoded `o.key` lookups:**
    - `chestObjOf` caches `c.obj ||=` (`js/player/chest.js:65-66`), assuming one fixed chest per room.
    - `stewHearth ||=`, `stewTable ||=` (`js/story/stew.js:47-48`) cache their first match once.
    - `backpack`, `homeBelt` are cached at module load (`js/story/home.js:26-27`).
    - `nearStool` checks `o.key === 'stool'` only (`js/player/seat.js:40`); `nearMirror` checks `ROOMS.home` specifically (`js/ui/customise.js:214`).
  - **No tabletop/shelf surface slots:** `buildTable(w, food)` (`js/art/furniture.js:78-90`) bakes clutter/food permanently into table sprites (forcing `stew.js` to add `bareTable` plus a custom draw hook).
  - **No indoor placement, moving, or persistence:** Only outdoor `placed` items (`campfire`, `tent`, `ladder`, `bridge` in `js/player/build.js:1078-1104`) are saved.

---

## 2. Recommended Architecture: Unified `FURNISH` Catalog + Mount Layers

The codebase already has almost every low-level primitive required:
- `addObject` / `removeObject` + `placeCollider` (already re-buckets colliders across `colGrid` cells in `js/core/collision.js:33-55`)
- `SPR[key].flat` (already drawn *under* walkers, shadows, and furniture in `js/render.js:581`)
- `defineFeature({ id, update, save, load })` for self-contained save/load
- `INTERACTIONS` (`js/interactions.js`) + `G` (`takeBack` in `js/player/build.js:367`)

Build a single **`js/player/decor.js`** module directly on top of `objects`, `SPR`, and `ITEMS`:

### A. Four Mount Layers in One Declarative Registry (`FURNISH`)
Every piece of furniture, wall hanging, rug, small prop, or stationary tool is defined in `FURNISH` with a `mount` type:

| `mount` | Snapping & Validation | Collider | Render Order | Examples |
|---|---|---|---|---|
| `'floor'` | Open `T.FLOOR`, clear of doorway keep-clear box and other floor colliders | `SPR[k].foot` via `placeCollider` | Depth-sorted `objects` | Beds, tables, stools, benches, chests, workbenches, dye tubs, anvils, planters |
| `'rug'` | Any `T.FLOOR` (allowed underneath tables/stools) | None | `SPR[k].flat = true` (under shadows & furniture) | Woven rugs, pelts, mats (supports dye color `o.color`) |
| `'wall'` | Back wall (`ry .. ry + 2`), clear of windows and other wall items (`x` snapped to 4 px) | None (wall tile is already solid) | Back wall (`y = (r.ry + 2) * TILE - 1`, behind all floor furniture) | Shields, tapestries, mirrors, shelves, lanterns, wall hooks |
| `'top'` | Snaps into a `slots: [[dx, dy], ...]` anchor on any `'floor'` or `'wall'` parent | None (moves with parent) | `sortY = parent.y + 0.5` | Candles, lanterns, pots, trophies, food bowls, small trinkets |

- Keep `drawRoom()` strictly for the **room shell** (floorboards, log walls, beams, windows, doorway).
- Adding `r.style = { floor, wall }` allows swapping floorboard/wall finishes and redrawing the room cleanly via `retile` on any tile in the room.

### B. Capability Tags for Stationary Tools & Furniture
Replace hardcoded `o.key` checks and cached singletons with live queries against `FURNISH[o.key]` capability tags:

```js
const FURNISH = {
  workbench: { name: 'Workbench',  mount: 'floor', station: 'craft', slots: [[-6, -12], [6, -12]], movable: true },
  dyeTub:    { name: 'Dye tub',    mount: 'floor', station: 'dye',   movable: true },
  anvil:     { name: 'Anvil',      mount: 'floor', station: 'forge', fire: true, movable: true },
  hearth:    { name: 'Hearth',     mount: 'floor', station: 'cook',  fire: true, movable: false, slots: [[-8, -24], [8, -24]] },
  table:     { name: 'Table',      mount: 'floor', slots: [[-8, -12], [0, -12], [8, -12]], movable: true },
  shelf:     { name: 'Wall shelf', mount: 'wall',  slots: [[-8, -6], [0, -6], [8, -6]], movable: true },
  wallHook:  { name: 'Wall hook',  mount: 'wall',  displaysItem: true, movable: true },
  stool:     { name: 'Stool',      mount: 'floor', seat: true, movable: true },
  bed:       { name: 'Bed',        mount: 'floor', sleep: true, movable: true },
  chest:     { name: 'Chest',      mount: 'floor', storage: true, movable: true },
  mirror:    { name: 'Mirror',     mount: 'wall',  wardrobe: true, movable: true },
  rug:       { name: 'Rug',        mount: 'rug',   dyeable: true, movable: true },
};
```

- **Stationary tools work anywhere placed:**
  - `station: 'craft'` opens tinkering/furniture crafting with workbench recipes (`js/player/tinker.js`).
  - `station: 'dye'` opens the dyeing UI (`js/player/dye.js`) at home.
  - `fire: true` satisfies `fireNear()` for cooking and forging recipes.
  - **`displaysItem: true` (Wall Hooks / Weapon Racks / Display Frames):** lets the player hang **any** `ITEMS` entry (tools, shields, rare fish, pearls, gems) on the wall using `SPR.icon[o.item]`—high personalization with minimal new art.
- **Story & quest safety:**
  - Mark story-critical home fixtures (`hearth`, `backpack`, `toolBelt`) `movable: false`.
  - Query `inRoom(state.indoors, o)` live instead of caching `c.obj ||=` or `stewHearth ||=` so moving a bed, table, or chest never breaks Mom, stew, or storage.

### C. Tactile Controls Fitting Existing Keys
Reuse existing verbs in rooms marked `editable: true` (starting with `ROOMS.home`, and later player-built cabins/dens, while keeping NPC houses non-editable):

- **`SPACE`** — always **use** the furniture or station (`Sleep`, `Sit`, `Open chest`, `Use workbench`, `Hang / take item on hook`).
- **`G`** (existing "take up" key from `js/player/build.js:367`) — **lift & carry** a movable piece with a live green/red placement ghost ahead of the player (`'top'` child items ride along with their parent):
  - Walk to a new spot → **`F`** or **`SPACE`** sets it down.
  - **`R`** flips/rotates pieces with directional variants (`dirs`).
  - **`B`** packs the piece into the backpack (non-empty chests stay carried with contents intact rather than packing).
- **Placing from backpack:** Holding a furniture/decor item shows the same ghost preview—snapping to the back wall when facing north near the wall, onto a free table/shelf slot when facing a surface, or onto the floor—and **`F`** places it.
- **Doorway keep-clear guard:** Reject placement inside a 2×2 tile clearance zone inside `r.door` so neither the player nor Mom can ever be walled in.

### D. Room-Local Save Format (`defineFeature`)
Save only customized rooms using **room-local tile coordinates** so adding rooms or expanding house size later never shifts saved furniture:

```js
// saved under feature 'decor'
{
  home: {
    style: { floor: 'oak', wall: 'log' },
    items: [
      { id: 'f1', key: 'bed', x: 1.0, y: 2.1, dir: 'down', color: '#a8432f' },
      { id: 'f2', key: 'bareTable', x: 7.0, y: 3.9 },
      { id: 'f3', key: 'lantern', parent: 'f2', slot: 0 },
      { id: 'f4', key: 'wallHook', x: 9.5, item: 'axe' },
      { id: 'f5', key: 'rug', x: 2.5, y: 3.0, w: 4, h: 2.4, color: '#a8432f' },
    ],
  },
}
```
Existing saves without `decor.home` automatically fall back to the default `ROOMS.home` layout.

---

## 3. Phased Implementation Roadmap

### Phase 1 — Unify Interior Objects & Persistence
- Convert `ROOMS.home` wall items and rugs from static `drawRoom()` pixels into real `objects` (`SPR` sprites + `flat: true` for rugs).
- Add the `FURNISH` catalog and replace cached `o.key` lookups in `chest.js`, `stew.js`, `seat.js`, and `customise.js` with live capability checks.
- Wire `defineFeature('decor')` save/load with room-local coordinates and zero regressions on existing saves.

### Phase 2 — Pick Up, Ghost Preview & Rearrange (`G` / `F` / `R`)
- Mark `ROOMS.home` as `editable: true`.
- Implement carrying and placing `'floor'`, `'rug'`, and `'wall'` pieces with live green/red ghost previews, doorway keep-clear checks, rotation (`R`), packing (`B`), and dynamic `placeCollider` updates.

### Phase 3 — Tabletop/Shelf Surface Slots & Hang-Anything Wall Hooks
- Add `slots` support to tables, shelves, and mantels so `'top'` decor snaps onto surfaces and moves when the parent is moved.
- Add `wallHook` / `displayFrame` (`displaysItem: true`) rendering any hung `ITEMS` entry via `SPR.icon[item]`.

### Phase 4 — Stationary Tools, Recipes & Room Finishes
- Add functional stations (`workbench`, `dyeTub`, `anvil`, `lamp`, `planter`) wired into `tinker.js`, `dye.js`, and cooking.
- Add furniture tinkering recipes (planks, wool, iron, dye) and shop wares, plus swappable floorboard/wall finishes via `r.style`.
