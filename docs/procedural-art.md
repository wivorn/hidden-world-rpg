# Procedural art: trade-offs and how to improve it

Written 29 Nov 2026.

Almost all of the game's art is drawn in code. Terrain tiles are painted from seeded noise (`hash()`) in `js/world.js`, and characters, dragons, buildings and items are drawn in `js/art/sprites.js`. Each drawing is baked once into an offscreen canvas and reused: `sprite(w, h, draw)` renders a sprite, `charSprite()` caches each look × direction × frame, and the ground is cached in 16×16-tile chunks (`paintChunk`). So the game already gets sprite-speed drawing (a single `drawImage`) without any image files.

This doc covers when that approach is the right one, where hand-drawn sprites could still help, and how to keep raising the quality of the procedural art over time.

## Procedural vs spritesheets

Procedural art trades runtime work and code complexity for flexibility and a tiny download. Spritesheets trade authoring effort and file size for hand-made quality and predictable cost.

### Procedural (generated in code)

**Strengths**
- **Combinations come free.** One rule covers every case. The slanted terrain borders handle every pair of touching terrains, every water depth band and every ledge tier with a single function. As a tileset, that would have been hundreds of hand-drawn transition tiles.
- **No visible repetition.** Seeded detail makes every tile a little different. Sprite tiles repeat unless you draw several variants of each.
- **Data-driven changes.** Seasons recolour grass through `PAL`, frost turns tiles to ice at runtime, and dyed clothes and gene-tinted dragons all come from data. Spritesheets need palette-swap tricks or pre-baked copies for each.
- **Tiny download and fast iteration.** You change a number instead of re-exporting art, and there's nothing to load.

**Costs**
- **CPU at paint time.** Drawing costs work, so it has to be cached: the ground chunks, an LRU of 140 chunks, shared canvases for open sea, and the character cache. Drawing procedurally every frame without caching gets expensive fast.
- **Quality is capped by what you can express in code.** Faces, anatomy and fine silhouettes are hard to describe as rules. Results can look noisy or "programmer art", and art direction is harder to control.
- **Complexity and coupling.** Painters read their neighbours, tiers and depth, so a change ripples outwards. The slanted borders needed neighbour-state borrowing, seam rules and a wider repaint radius.
- **Everything must be seeded.** Without fixed seeds (as `hash(x, y, salt)` provides), the world would shimmer every time a chunk is repainted.

### Spritesheets (pre-drawn images)

**Strengths**
- **Full artistic control.** An artist places every pixel, which gives the best results for characters, animation and effects.
- **Cheap, predictable runtime.** Drawing is a copy from an image atlas, and it's easy to batch.
- **Separate workflows.** Artists work in Aseprite or similar tools, and the code just plays frames.

**Costs**
- **Combinations multiply.** Terrain transitions need autotile sets (47 tiles per pair of terrains), animations need every frame drawn, and recolours need more sheets.
- **Size and loading.** Images have to be downloaded, cached and versioned, and atlases use memory.
- **Rigidity.** Anything nobody drew doesn't exist, and runtime changes such as frost spreading need art for each state.

### The usual middle ground

Most shipped games mix the two:

| Use | Best fit |
|---|---|
| Characters, hero animations, UI icons | Sprites, since quality matters most |
| Terrain bases and transitions | Sprites with autotiling, or procedural with masks |
| Particles, weather, glows, water shimmer | Procedural |
| Recolours and variants | Sprites plus palette swap or tint |
| Big worlds, endless variety | Procedural, baked into cached images |

A common hybrid is to hand-draw a few base textures and generate the combinations with masks. For the slanted borders, that would mean hand-drawn grass and sand textures and a generated diagonal mask with a seam.

## Should this game use sprites?

Mostly no. The game leans heavily on the flexibility procedural art gives:

- **Dragons.** `drawDragon` combines kind, genes (neck, wings, build), age, palette, saddle, pose, breath, blinking and wagging. As sheets that would be thousands of frames, and breeding new kinds would need new art.
- **Characters.** Looks, coats, dye colours, backpacks and the carrying, running, climbing and petting poses combine freely and are cached on demand.
- **Terrain.** Seasons recolour it, frost and fire change it, and slanted borders cover every pair automatically.
- **Items and buildings.** Shops, goods, fruit and gear share drawing helpers, so they match the world's style.

### Where hand-drawn sprites could be worth it

1. **Player and NPC animation, if it needs more personality.** At 16×24 with about 4 frames, the code-drawn walk cycles work but are stiff. Hand-animated walk, run, swim, climb and idle frames would add life. Draw them as layered "paper doll" sheets (body, clothes and pack on separate layers, tinted at runtime) so outfits and dyes keep working. This is the strongest case.
2. **Inventory and UI icons.** They don't change with game state and are seen up close in the backpack and journal, where hand-placed pixels show most.
3. **Showpiece art.** The title screen, the world map frame and any story illustrations are seen once and need composition more than variety.
4. **One-off set pieces**, such as the great prism, the maelstrom or the tor barrow, if their drawing code grows long relative to how they look.

### Keep procedural

Dragons, terrain, water, weather, particles, breath effects, recolours, seasonal changes, and anything frost or fire can change.

### Watch startup time instead

If building every sprite at load becomes slow, don't switch to hand-drawn art. Pre-render the procedural sprites into a PNG atlas at build time with a small headless-browser script, and load that. The code stays the source of truth.

A cheap experiment: hand-animate the player's walk cycle as a layered sheet and compare it in game with the current one. That shows quickly whether extra art effort is worth it for this style.

## Improving the procedural art over time

Treat the procedural code like an art pipeline: build tools that let you see everything, improve the shared building blocks so every sprite benefits, and add small hand-made pieces where code is weakest. Steps are in order of payoff.

### 1. Make quality visible

You can't improve what you can't see side by side.

- [x] **Gallery page**, at `index.html?gallery` (`js/dev/gallery.js`) rather than in `tools/`, because building the sprites needs the game's other scripts. It shows every character look × direction × frame and pose, every sprite and frame in `SPR` (icons, animals, dragons, buildings), and the ground round each place on the map, with zoom, background and search.
- [ ] Dragons across ages, kinds and genes (`tools/dragon-preview.html` has these for now), and every tile kind and slanted split on its own.
- [x] **Seed grid.** The seeded builders (stalagmite, vine tree, cloud) across 40 seeds. Add others to `GALLERY_SEEDED` as they take a seed.
- [x] **Before/after screenshots.** `test/e2e/art.spec.mjs` keeps one reference picture per gallery group in `test/e2e/art/` and diffs them on every run (and in CI), so a tweak doesn't quietly break something else. `npm run test:art:update` records new ones after a change on purpose.

### 2. Upgrade the shared building blocks

Most drawing goes through a few helpers in `js/core/pixel.js` and `js/world.js`, so improving them improves everything.

- [ ] **Hue-shifted colour ramps instead of `shade()`.** `shade()` blends towards black or white, which looks muddy. Define 4–5-step ramps per material in `PAL` that shift shadows towards cool colours and highlights towards warm ones, and pick from them.
- [ ] **Clusters instead of single-pixel speckle.** `speckle()` scatters lone pixels, which reads as noise. Place clusters of 2–3 pixels with spacing rules (Poisson-disk or blue-noise placement rather than raw `hash`) so texture looks deliberate.
- [ ] **Shaded shapes.** Helpers for a lit sphere, cylinder and cone, with the light from the upper left as the code already assumes, so lighting stays consistent.
- [ ] **Better outlines.** `outline()` uses a single colour. Use selective outlines instead: a darker step of the neighbouring fill, lighter on the lit side and darker at the base.

### 3. Clean up sprites as they're baked

Sprites are baked once, so an extra pass costs nothing at runtime.

- [ ] Remove orphan pixels and fix single-pixel jaggies on lines and curves.
- [ ] Snap colours to the master palette, so stray blends from transparency or `shade()` disappear.
- [ ] Add a little shadow where objects meet the ground, and an optional rim light.

### 4. Mix in small hand-made parts

`pixmap(rows, colors)` already exists. Use it more for tiny hand-drawn pieces written as string grids: flower heads, rocks, leaf clusters, eyes, hands, dragon horns. Code then places, recolours, flips and combines them. Code stays good at variety and layout, and the hand-made pieces cover the small details code draws badly. This is likely the biggest single jump in quality.

### 5. Animation and motion

- [ ] **Hand-tuned key poses with code in between**, building on `DRAGON_POSES`.
- [ ] **Secondary motion.** Tails, capes, hair and wings that lag and follow through, and squash and stretch on hops and landings.
- [ ] **Gentle ambient motion.** Grass and trees swaying in the wind, and water shimmer that depends on depth.

### 6. World-wide layers

These lift everything at once.

- [ ] Light tinted by time of day and season, with soft shadows that follow the sun (`lowSun()` exists).
- [ ] Contact shadows where things meet the ground.
- [ ] Light fog and colour fade with distance, and reflections on calm water.

### 7. Habits that keep it improving

- **One subject at a time.** Pick an area (water, trees, the player), gather a few reference images, improve it in the gallery, then move on.
- **Pin your seeds.** Treat the salts passed to `hash(x, y, salt)` as part of the design, so changing one rule doesn't reshuffle the whole world.
- **Keep painters pure.** A painter should take its inputs and return pixels, which keeps the gallery and caching simple. The `borrow()` workaround in the slanted-border code shows how tangled things get when painters read shared global state.
- **Tune live, then bake the numbers in.** Put key settings (densities, ramp steps, sway amounts) on sliders in the gallery page and hard-code them once they look right.

### Where to start

1. The gallery page and before/after screenshot diffs.
2. Colour ramps and clustered textures.
3. The cleanup pass at bake time.

After those three, every later improvement is easier to judge and spreads through the whole game.
