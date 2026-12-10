# Numina — Game Vision & Design Pillars

> **North Star:** A warm, deeply interactive open-world RPG for kids ages 6–10 that blends the cozy belonging of *Stardew Valley*, the emergent curiosity and chemistry of *Zelda: Tears of the Kingdom*, the creative building freedom of *Minecraft* and *Dragon Quest Builders 2*, and the slow-grown companion bond of *Pokémon* and *How to Train Your Dragon*.

---

## 1. Who We Are Building For

- **Primary players:** Ages **6–10** broadly.
  - **Younger kids (6–7):** Zero-reading-required visual play on **iPad / touch** — clear icons, emotes, immediate physical reactions, forgiving failure, and optional voice read-aloud (TTS) for dialogue.
  - **Older kids (8–10+):** Deeper contraptions, creative problem-solving, tinkering, experimental cooking, mystery solving, and keyboard/desktop play.
- **Play mode priority:** Focus on **single-player depth first** until the Home Island sandbox feels extraordinary, while keeping data structures co-op-clean (stable IDs, sparse world deltas in `saveWorld()`) so sibling/parent co-op can layer on cleanly later (see [multiplayer-coop.md](multiplayer-coop.md)).
- **Controls:** Keep current keyboard & touch controls for now; revisit control streamlining and visual affordances after core interactivity lands.

---

## 2. Five Pillars & The Curiosity Loop

Every feature should strengthen at least one of five pillars:

1. **Wonder** — *"What is beyond that mountain, across that sea, or inside that cave?"*
2. **Ingenuity** — *"What happens if I try X on Y?"*
3. **Compassion** — *"How can I help this villager or creature?"*
4. **Creativity** — *"What can I build, cook, plant, or invent here?"*
5. **Belonging** — *"This is my home, and what I do here matters."*

### Core Loop (Pure Sandbox-Forward)

```
Explore (discover something)
  → Observe (notice a curious situation or problem)
    → Experiment (try tools, items, physics, and elements freely)
      → Create (build, dig, cook, or combine a solution)
        → Connect (villagers & world react and remember)
```

No mandatory quest checklists, no XP-grinding combat loop, no daily streaks or time pressure. A **Discovery Notebook** records what the child discovers (reactions, recipes, creatures, clues, dragon traits) with opt-in tiered hints when they want a nudge.

---

## 3. Core Design Tenets

### A. Toys Before Puzzles (Minute-1 Delight)
Before a child ever solves a multi-step problem—and long before they earn their first dragon—messing around in the village must be joyful on its own. Every systemic mechanic should be fun as a **toy** first:

- **Toss anything at anything:** Apples feed animals or knock down beehives; stones crack thin ice or trigger switches; torches/flaming sticks ignite things; seeds sprout on wet soil.
- **Beehives & playful chaos:** Shake or bonk a hive → bees chase you → jump in water to escape, smoke them calm with a torch/campfire, or freeze them.
- **Digging holes & pitfalls:** Shovels dig 1-level trenches/holes in open soil—redirect water, plant anywhere, or dig a pitfall that wandering animals can tumble into (and scramble out of or get rescued from).
- **Ice sledding & movement toys:** Slide down sloped ice/snow, roll snowballs, float rafts/logs/paper boats downstream.
- **Planting & nurturing:** Plant flowers and crops freely, feed animals, and watch wildlife respond.
- **Experimental cooking:** Toss different ingredients into a pot or over a campfire to discover dishes and playful effects (including special dragon treats).

### B. Universal Chemistry & Physical Contraptions
Everything in the world—tiles, surfaces, cliff edges, objects, tools, items, weather, and dragon abilities—participates in **one shared rule set**:

- **Elements:** `heat / flame`, `cold / frost`, `wet / water`, `wind`, `lightning / shock`, `earth / dig`, `growth`, `light`, `cut / shatter`, `push / knock`.
- **Contraption primitives:**
  - *Pushable / movable* (boulders, crates, logs, snowballs)
  - *Water & wind machines* (waterwheels, windmills, troughs/channels)
  - *Conductive & optical* (wet mud, water, copper, and crystals conducting lightning; prisms and mirrors reflecting light)
  - *Buoyant physics* (floating rafts, logs, boats drifting with water flow)
- **Playful chaos + graceful self-healing:** Fire spreads across grass and trees, water floods valleys, ice freezes lakes, lightning chains across puddles—yet the world never permanently punishes curiosity. Rain and time gently regrow charred grass and saplings, puddles drain, major buildings and NPCs are fire/dig-safe, and villagers react cheerfully to mishaps.

### C. Earned Dragon Wonder & Slow Emotional Bond
- **Pacing:** Keep dragons as **mid-game discoveries** that grow slowly alongside the player so hatching, naming, feeding, playing fetch, and eventually riding feel earned and deeply emotional.
- **Grounded companions, not just aerial weapons:** Once bonded, dragons have autonomous personality and quirks (chasing butterflies, curling up by the forge in the rain, reacting to water/cold) and can help on foot with scaled-down elemental abilities—not only while flying.
- **Species direction:**
  - Keep the existing 7 species (`nightFury`, `lightFury`, `thunderdrum`, `terribleTerror`, `skrill`, `tideGlider`, `cloudDragon`) and breath fusion system.
  - Add an **Earth Dragon** (raises/lowers terrain, moves boulders, grows plants, opens paths).
  - Add **Earth × Fire fusion → Magma Dragon** (pours molten lava that cools on contact with water into solid basalt/rock, allowing players to **extend land into the sea** and build new causeways/islets!).
  - Add new species later *only* when they genuinely unlock new systemic interactivity.

### D. Cozy Functional Building & Elevated Platforms
- Players freely place **bridges, docks, stairs, ladders, fences, lanterns, furniture, dragon dens, water troughs, and treehouse decks** anywhere open.
- Bridges and decks are **walkable platforms** (`WalkableSurface`) rather than destructive tile replacements, so rivers flow underneath and removing a bridge restores nothing destructively.
- **Creation matters:** NPCs use shared pathfinding (`canTraverse`) to walk across player-built bridges/stairs, sit on benches, gather near lanterns, and dragons nap in player-built dens.

### E. Problems, Not Checklists
World situations are defined by **physical world state**, never one scripted method.

*Signature Example — "The Village Has No Water":*
An upstream rockslide blocks the mountain stream; the village well runs dry and nearby crops wilt.
- Clear the boulders (pickaxe, explosives/tinkering, or later an Earth/Plasma dragon).
- Dig a bypass trench with a shovel so water flows around the blockage.
- Carry/channel water via troughs, watering cans, or a Water dragon.
- Rally villagers to help clear the rocks together.

Every valid physical solution restores water flow to the well and crops, and villagers remember *how* you solved it.

### F. World Scope, Tribes & Living NPC Memory
- **Home Island first, 14 islands alive:** All 14 existing islands stay playable. First we turn the **Home Island** (village, river, forest, mountain, cave, cove) into an extraordinarily dense systemic sandbox.
- **Progressive expansion:** Over time, major outer islands grow to **Home-Island scale**, each with its own unique inhabitants/tribes, mysteries, environmental problems, and dragon lore—built out of the *same* universal terrain, water, chemistry, and contraption rules.
- **NPCs & AI:** Every villager shares a lightweight **world-event memory** (bridges built, rivers restored, fires, gifts, seasons) and reacts via smart offline scripted lines. Live LLM souls (building on `npcs/mom/SOUL.md`) power key characters—**Mom, Village Chief, Island Chiefs, and the lonely Fisherman**—with optional voice read-aloud (TTS) for young readers.

---

## 4. Vertical Slice 1: "The Living Village Sandbox"

Our first major end-to-end milestone proves the full vision in the **Home Island Village**:

1. **Refactored Ground, Surface & Small-Step 2.5D Elevation** (`ELEV_PX = 8` on 16×16 tiles) with fast in-place dirty-tile repainting and chunk-ready storage.
2. **Universal Chemistry & Minute-1 Toys:** Burning/regrowing grass, freezing/melting water & ice, muddy wet soil, item tossing at anything, beehives & bee chases, digging 1-level trenches & animal pitfalls, planting flowers, feeding animals, experimental cooking, and ice sledding.
3. **Hybrid Downhill Water Simulation:** Fixed ocean (`elev = 0`) + flowing inland village stream/springs/waterfall (`elev + waterDepth`) that responds to digging channels and blocking/unblocking dams.
4. **Functional Player Building & Pathfinding:** Placeable bridges, ladders, stairs, lanterns, and water troughs that villagers actually walk across and react to.
5. **First Open-Ended Village Problem:** *"The Village Has No Water"* solvable through multiple emergent methods, tracked in a Discovery Notebook and remembered by villagers + Mom's live dialogue.
