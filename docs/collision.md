# Collision & Elevation Review

An audit of the current collision system (`js/core/collision.js`) against the tile elevation system (`tileHeight`, `tileSlope`, `tier`, and `castFaces`).

## Verdict

Collision **partially works** for the current authored map (the Great Hall terrace, mountain tiers, and Hawk Rock), **but only via workarounds**—and it already has several concrete bugs with `tileHeight`. It will not scale cleanly to general multi-elevation terrain or hybrid 2.5D rendering without targeted fixes.

---

## How Collision + Elevation Work Today

Collision in `js/core/collision.js` (`blocked(x0, y0, x1, y1, self, swim)`) is fundamentally **flat 2D AABB** with height blocking bolted on in two separate places:

1. **South-facing drops** rely on solid `T.CLIFF` / `T.FALL` tiles baked over the lower ground at the drop's foot by `castFaces()` (`js/world/terrain.js:516-530`) or `terraceMountain()` (`js/world/mountain.js:92-149`).
2. **Non-cliff edges** (e.g. east/west ledge ends) rely on `acrossLevels(x0, y0, x1, y1)` (`js/world/mountain.js:247-273`), which blocks any footprint box that spans two `tileHeight` values unless `sloped && hi - lo <= 1` (ignoring water and `T.STAIRS`).

Relevant files:
- `js/core/collision.js` — `blocked`, `solidAt`, `canStand`, `move`, `nudge`, `boxDist`
- `js/world/layers.js` — `tileHeight`, `tileSlope`, `heightAt`, `slopesDown`, `TILE_KINDS`
- `js/world/mountain.js` — `acrossLevels`, `tier`, `sideDrop`, `sideClimb`, `sideStep`
- `js/world/terrain.js` — `castFaces`, `tileHeight` assignment for terrace & Hawk Rock
- `js/world/tiles.js` — `kindAt`, `splitAt`, `tileStops`, `halvesReached`, `seamOf`

---

## Concrete Bugs & Gaps

### 1. Tunneling through height seams (`acrossLevels` ignores starting height)
- `acrossLevels(x0, y0, x1, y1)` (`js/world/mountain.js:247-273`) only inspects whether the **destination box alone** straddles two heights—it never compares `heightAt(from)` against `heightAt(to)`.
- The player's foot box is only **4 px tall** (`y - 4` to `y` in `js/core/collision.js:102`), whereas sprinting/ice-skidding moves **6–8 px per frame** and `nudge()` (`js/core/collision.js:107-121`) steps up to **6 px** vertically (and `wadeIn()` steps **7 px**).
- Anywhere two heights meet without a `T.CLIFF` buffer (e.g., a north-facing drop off the mountain, or a raised plateau), a single frame of movement or a `nudge` can step cleanly over the 0-width seam and teleport straight up or down a level.
- Additionally, the stuck-escape valve in `js/core/collision.js:89` disables `acrossLevels` whenever the entity currently straddles a seam, allowing an entity nudged onto a seam to step *up* onto the higher ledge.

### 2. Dynamic ground changes (`T.MUD` / `T.SAND`) break 1-level ledge walls
- `T.MUD` has `slopes: true` in `TILE_KINDS` (`js/world/layers.js:83`), and `acrossLevels` accumulates `sloped ||= slopesDown(y * MAP_W + x)` (`js/world/mountain.js:262-272`).
- Because **either** side of a height boundary returning `slopesDown === true` disables blocking for `hi - lo <= 1`, wetting `T.DIRT` into `T.MUD` beside a 1-level ledge lets the player walk straight up or down a sheer cliff edge. The same happens anywhere `T.SAND` touches a height-2 tile.

### 3. Projectiles & dropped items use walking collision
- **Arrows** call `blocked(a.x - 1, a.y - 1, a.x + 1, a.y, player)` (`js/player/craft.js:2318`):
  - Shooting **down off a cliff** hits `T.CLIFF` (`isSolidTile === true`) and stops immediately at the brink.
  - Shooting **across an east/west height seam** trips `acrossLevels` on the 2×1 arrow box and sticks the arrow in midair.
- **Dropped items** (`dropItem`, `js/player/craft.js:872`) only test the 6×3 landing spot 12 px ahead, so items can be dropped *up* onto higher ledges and picked back up across the height difference (`canReach`, `js/player/craft.js:883-884`, only checks 2D distance).

### 4. Visual / collision desync off the mountain (`tier` vs `tileHeight`)
- `acrossLevels` reads `tileHeight` (`js/world/mountain.js:260-261`), **but tile splitting and ledge edge rendering still read `tier`**:
  - `kindAt()` (`js/world/tiles.js:721-727`) uses `tier[i]`, not `tileHeight[i]`.
  - `seamOf()` (`js/world/tiles.js:797-820`) uses `tierAt()`, not `heightAt()`.
  - `sideStep()` (`js/world/mountain.js:536-554`) uses `tierAt()`, not `heightAt()`.
- Anywhere `tier === 0` (the Great Hall terrace, Hawk Rock, or any future raised island/plateau), an east/west or north-facing height change draws **no lip and no drop shadow**—the terrain looks flat while `acrossLevels` acts as an invisible wall.

### 5. Stairs, bridges, hops, climbing, and custom levels disagree with `tileHeight`
- **Bridges (`setBridge`)**: `js/player/build.js:336-343` sets `T.WOOD` without updating `tileHeight`. Bridging open sea (`height 0`) from height ≥ 2 leaves `hi - lo >= 2`, so `acrossLevels` blocks walking onto the bridge you just built. (Also, `T.WOOD` omits `walk: true` in `TILE_KINDS`, requiring a special-case `t !== T.WOOD` check in `acrossLevels`.)
- **Stairs (`T.STAIRS`)**: `acrossLevels` unconditionally ignores `T.STAIRS` (`js/world/mountain.js:259`) with no facing/orientation or max step-height check—stairs touching any height jump allow omnidirectional passage across arbitrary height deltas.
- **Climbing (`cliffAhead`)**: `js/player/build.js:120-138` only counts consecutive `T.CLIFF` tiles vertically and ignores `tileHeight`. A flat `T.CLIFF` spur at uniform height (`HAWK.spur`, `js/world/terrain.js:819-820`) is treated as a climbable cliff.
- **Side drops & fence hops**:
  - `sideDrop()` (`js/world/mountain.js:328-336`) checks `heightAt(tx + s, ty) >= heightAt(tx, ty)` with no maximum drop height (unlike south `ledgeDrop`, which caps at `CLIMB_REACH = 3`).
  - `fenceHopSpot()` (`js/player/movement.js:92-109`) checks `canStand` on the far side of a fence without checking the elevation delta.
- **Custom/editor levels**: `js/dev/level.js:568-569` flattens `tileHeight` to `0`/`1` and zeros `tileSlope`, so custom levels cannot author multi-level elevation.

### 6. Entities, colliders, and interactions have no elevation (`z`)
- Entity-to-entity blocking (`js/core/collision.js:90-92`), object colliders (`solidAt`), `boxDist`, and tool/pickup reach all operate in flat 2D `(x, y)`.
- At east/west ledge boundaries (0 px horizontal gap), an entity or object on height 2 can block, push, or be interacted with by someone standing on height 1 right beside it.

---

## Recommended Fixes

### Phase A — Harden the current flat-grid `tileHeight` system
Low-risk fixes that make current elevation collision consistent and bug-free:

1. **Check `fromHeight` in `blocked` / `move`:**
   - Pass the entity's starting elevation (or sweep the bounding box from `from` to `to`) so `acrossLevels` rejects transitions where `destHeight !== fromHeight` unless traversing a valid slope/stair, preventing sprint/skid/`nudge` tunneling.
   - Replace the stuck-escape valve so straddling entities may only step *down* (or back to their own height), never *up*.
2. **Decouple `tileSlope` from surface wetness/sand:**
   - Remove `slopes: true` from `T.MUD` (and keep `T.SAND` shoreline sloping only for land↔water, not land↔raised-ledge).
   - Allow crossing a 1-level height change only when an explicit slope/ramp (`tileSlope === 1`) or properly oriented `T.STAIRS` connects the two adjacent levels (`|h1 - h2| === 1`).
3. **Unify `kindAt`, `seamOf`, and `sideStep` on `tileHeight`:**
   - Drive split-tile boundaries, ledge lips, and drop shadows from `tileHeight` instead of mountain-only `tier`, keeping visual edges 1:1 with collision walls everywhere on the map.
4. **Height-aware projectile & drop collision:**
   - Give arrows and thrown/dropped items a dedicated collision check comparing projectile altitude (`a.h + startHeight * STEP_PX`) against `heightAt(tx, ty) * STEP_PX` and solid object heights instead of calling walking `blocked()`.
   - Gate `canReach` / `boxDist` interactions by elevation delta (`Math.abs(h1 - h2) <= 1`, or same height).
5. **Sync traversal tools with `tileHeight`:**
   - Have `setBridge()` set `tileHeight` on placed `T.WOOD` tiles to match the connected shore (and reject bridging mismatched heights > 1).
   - Validate `tileHeight` deltas in `cliffAhead()`, `sideDrop()` (cap max drop), and `fenceHopSpot()`.

### Phase B — Hybrid 2.5D elevation collision (future)
If moving to hybrid 2.5D rendering (see `docs/phase-1-terrain-grid.md`), where `tileHeight` shifts draw Y and cliff faces are extruded rather than overwriting lower walkable tiles:

1. **Continuous entity `z` (ground altitude + jump/fall lift):**
   - Each entity tracks `z` and `vz`; walking updates target `z` from `heightAt(tx, ty) * STEP_PX` (interpolated smoothly on ramps/stairs).
   - Walking off a drop naturally transitions into a fall (or short hop-down) instead of hitting an invisible wall, while stepping *up* is blocked if `targetZ - entity.z > MAX_STEP_UP`.
2. **Elevation-aware spatial queries:**
   - Tag colliders with `[z0, z1]` (base elevation to top height) so entities/projectiles can pass above low obstacles, stand cleanly behind cliffs, and never collide with entities on a different tier.
3. **Remove baked `T.CLIFF` collision tiles:**
   - Replace `castFaces()` overwriting lower ground tiles with height-delta edge checks (`|hA - hB|`), freeing the walkable tiles at the foot of south-facing cliffs.
