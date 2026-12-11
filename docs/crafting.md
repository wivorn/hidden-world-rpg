# Explorative Crafting System — Review & Architecture Plan

An audit of the current crafting, cooking, and dyeing systems (`js/player/tinker.js`, `js/player/craft.js`, `js/player/dye.js`) and a design plan for an inventive, tactile, explorative crafting system built around **Physical Tinkering + Dragon Infusion**.

---

## 1. Review of the Current Crafting System

### What Already Works Well (Preserve This DNA)
`js/player/tinker.js` already has strong explorative foundations:
- **Discovery-first:** Recipes aren't dumped upfront; players experiment and unlock `DISCOVERIES` (`js/player/tinker.js:300-328`).
- **Warm, zero-penalty feedback (`judge()`):** Failed combinations never waste materials, and near misses give specific, logical nudges—missing-ingredient hints, `STAND_INS` guidance (`wood` → *"A round log won't lie flat. Boards would do better"*), and superset hints (`js/player/tinker.js:168-191`).
- **World-grounded context:** Recipes can require a carried tool (`keep: ['axe']`), nearby heat (`heatNear()`), and diegetic hints from villagers via `teachHears` (`js/player/tinker.js:381-397`).
- **Early material inheritance:** `js/player/dye.js:109-120` carries dyed string colors into stitched coat trim.

### Current Limitations
1. **Menu-bound HTML form (`#tinker`):** Clicking `ADD` into 4 abstract slots feels disconnected from the physical, tactile world (swinging axes, cooking over campfires, pouring water, dragon breath).
2. **Small, rigid exact-match list (7 recipes):** Every row in `TINKER` (`js/player/tinker.js:50-112`) requires exact item counts (`plank`, `rope`, `torch`, `campfire`, `ladder`, `bridge`, `grapple`). Any other mix hits a dead-end shrug (*"Nothing useful comes of that"*), discouraging playful experimentation.
3. **Dragons & elemental physics don't participate:** The game has 10 dragon breath elements (`fire`, `frost`, `lightning`, `water`, `steam`, `plasma`, `sonic`, `moonbeam`, `rainbow`), yet none of them can smelt, freeze-shape, charge, or infuse items.
4. **Fragmented silos:** Tinkering (`tinker.js`), cooking (`COOKS` in `js/player/craft.js:2409`), dyeing (`dye.js`), NPC smithing (`craft.js`), and house furniture (`docs/interiors.md`) are five separate systems with different rules and UIs.

---

## 2. Best Practices from Great Explorative Crafting Games

- **Trait-driven synthesis (*Breath of the Wild* cooking / *Tears of the Kingdom* Fuse):** Give items lightweight properties/tags (`sweet`, `warm`, `glow`, `buoyant`, `conductive`, `cold`) so almost any sensible mix yields a real, logical result instead of an "invalid recipe" dead end.
- **Modular material inheritance (*Tinkers' Construct* / *Minecraft*):** Separate **Blueprint** (shape/function) from **Material/Modifier** (color + elemental trait). 10 blueprints × 8 materials produces 80 distinct creations from 10 rules.
- **Tactile physicality (*Potion Craft* / *Overcooked*):** Watching materials transform *in the world*—a bubbling pot changing color, anvil sparks, frost crystallizing—turns crafting into a toy rather than inventory math.
- **Station scaffolding (*Terraria* / *Stardew Valley*):** Start simple (hand-tinkering anywhere) and unlock deeper capabilities via physical stations (`Workbench`, `Cauldron`, `Anvil`, `Loom`) that also furnish the player's home.
- **Rumor-driven discovery:** Avoid dumping 50 recipes at once and avoid blind trial-and-error; unlock illustrated **rumor cards** from villagers, signs, books, and ruins.

---

## 3. Recommended Design: Physical Tinkering + Dragon Infusion

### Pillar 1: Three-Tier Synthesis Engine (Exact + Modular + Trait-Based)
Add lightweight metadata (`tags`, `color`, `element`) to `ITEMS`, and resolve combinations across three tiers so curiosity is almost always rewarded:

1. **Exact Blueprints** — Signature gadgets, furniture, and contraptions (`grapple`, `ladder`, `bridge`, `campfire`, `raft`, `waterwheel`, `workbench`, `wallHook`).
2. **Modular Material / Element Variants** — *Blueprint + Modifier* automatically inherits look, tint, and elemental behavior:
   - `Lantern` + `glowcap` → **Mushroom Lantern** (soft green glow, works underwater)
   - `Lantern` + `iceCrystal` → **Frost Lantern** (chills nearby ground / keeps fish fresh)
   - `Arrow` + `ember` / `iceCrystal` / `pearl` / `thunderScale` → **Fire / Frost / Lure / Shock Arrows**
   - `Furniture` (`rug`, `bed`, `tapestry`, `chair`) + any dyed string, wool, or pelt → inherits that exact color & trim (generalizing `js/player/dye.js`)
3. **Open Pot Synthesis (Cooking & Dragon Treats)** — Combine any 2–4 foods, herbs, or fish in a pot over a hearth or campfire to synthesize a named dish (`Spiced Berry Stew`, `Honeyed Fish Pie`, `Frostberry Tart`) whose stamina boost, warmth/cold buff, and dragon-treat affinity are computed from ingredient traits. Even goofy mixes yield a harmless, funny gag (*"Wobbly Mystery Stew"*) instead of an error message.

### Pillar 2: In-World Physical Crafting & Dragon Infusion
Let players craft **either** at a bench **or directly in the world**, reusing the existing `applyEffects` reaction pipeline (`js/world/reactions.js`) and surface slots (`docs/interiors.md`):

- **Direct physical tool actions:**
  - Chop a dropped log on the ground with an axe → splits right into 2 `plank` drops.
  - Toss ingredients directly into a simmering cauldron/hearth pot → broth changes color, steams, and pops out the cooked dish.
- **Dragon Infusion (Numina's signature crafting hook):**
  Place raw materials on an **Anvil**, **Forge**, or **Stone Plinth** (or hold them out) and have a bonded dragon breathe on them:
  - **Fire Dragon:** Smelts iron ore, fires clay into pottery, melts sand into **glass** (windows, lanterns, prisms, bottles), tempers stronger tools.
  - **Frost Dragon:** Shapes **ice sculptures/furniture**, creates frost-tipped arrows, chills sweet treats.
  - **Lightning / Plasma Dragon:** Charges **thunder crystals** to power contraptions and shock gear.
  - **Water / Steam Dragon:** Steams & bends wood (rafts, bows, waterwheels), mixes clay and dye baths.
  - **Rainbow / Moonbeam Dragon:** Enchants glowing starlight lanterns, rainbow dyes, and prism decor.
  - *Progression-friendly:* Village stations (smith's forge, campfires, weaver's dye tub) cover core recipes so dragons feel like an exciting creative superpower rather than a hard gate.

### Pillar 3: Tactile Workbench Mat & Inventor's Sketchbook UI
Upgrade `#tinker` (`C` for hand-tinkering, or `SPACE` at a `Workbench`, `Anvil`, `Cauldron`, or `Loom`):
- **Visual Crafting Mat:** Show items sitting physically on a pixel-art wood bench / stone anvil / simmering pot instead of a plain list of `ADD` buttons.
- **Live Resonance Cues (guidance without spoilers):** As items are placed on the mat, show subtle visual hints when approaching a valid craft—warm sparks, a shadowed silhouette, or pulsing requirement badges (`🔥 needs heat`, `🪓 carry axe`, `🐉 try dragon breath`, `🏠 needs workbench`).
- **Illustrated Inventor's Sketchbook:** Replace the flat `DISCOVERIES` list with categorized tabs (*Gear & Tools*, *Travel & Contraptions*, *Furniture & Decor*, *Cooking & Treats*, *Dragon Infusions*), shadowed **rumor cards** unlocked via `teachHears` or exploration, and one-click **Quick-Make** for already-discovered blueprints.

### Pillar 4: Stations Connect Crafting ↔ Interiors ↔ Exploration
- Stationary tools (`workbench`, `anvil`, `cauldron`, `dyeTub`, `loom`) are placeable furniture items from `docs/interiors.md`. Building and arranging a home workshop physically expands what the player can invent.

---

## 4. Phased Implementation Roadmap

### Phase 1 — Item Traits, Stations & Modular Variants (`js/player/tinker.js`)
- Add `tags`, `color`, and `element` fields to `ITEMS`.
- Extend `TINKER` to support station context (`hand`, `workbench`, `anvil`, `hearth`, `loom`) alongside `fire` and `keep`, plus modular material/dye inheritance.
- Add live resonance hints (`needs heat / tool / station / element`) and villager-unlocked rumor cards via `teachHears`.

### Phase 2 — Open Pot Cooking & Trait Synthesis
- Unify `COOKS` (`js/player/craft.js:2409`) into a 2–4 ingredient pot over any fire/hearth/cauldron that synthesizes named dishes and dragon treats from ingredient traits, complete with broth tinting and playful gag dishes.

### Phase 3 — In-World Physical Crafting & Dragon Infusion
- Support placing raw materials on an anvil, stone plinth, or cauldron in the world and transforming them via tool swings (axe splits dropped log → planks) or dragon breath via `applyEffects` (sand + fire → glass, crystal + lightning → charged crystal, arrow + frost → frost arrow).

### Phase 4 — Visual Workbench Mat & Inventor's Sketchbook UI
- Upgrade `#tinker` into a visual crafting mat with resonance sparks, categorized Sketchbook tabs, shadowed rumors, and one-click Quick-Make.
