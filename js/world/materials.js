// What things are made of: one vocabulary for the ground (TILE_KINDS in js/world/layers.js), things (THING_KINDS in
// js/world/things.js) and items (ITEMS in js/player/craft.js). Each row names its `material`, and takes from it
// whatever it doesn't say for itself, so a barrel, a dropped plank and a fallen log all float because they're wood,
// and iron, gold and an ore seam all carry lightning because they're metal.
//
// What a material gives:
//   floats    stays up in water
//   sinks     goes to the bottom of it
//   conducts  carries lightning on (shockWater and arcThroughMetal in js/dragons/breath.js)
//   melts     melts away in the warm (js/world/things.js), and at once in a fire
//   slippery  slides anyone on it (footing in js/world/conditions.js)
//
// Fire is left to each table: ground burns across, things catch, and items burn away, each its own way, and planks
// laid as a boardwalk or a floor mustn't burn as a dropped plank does.

export const MATERIALS = {
  plant: {},
  wood: { floats: true },
  earth: {},
  stone: { sinks: true },
  metal: { sinks: true, conducts: true },
  ice: { melts: true, slippery: true, floats: true },
  water: { conducts: true },
  lava: {},
};

// Gives every row of `table` what its material says that the row doesn't say itself.
export function madeOf(table) {
  for (const row of Object.values(table)) {
    const m = MATERIALS[row.material];
    if (m) for (const [k, v] of Object.entries(m)) if (row[k] === undefined) row[k] = v;
  }
  return table;
}
