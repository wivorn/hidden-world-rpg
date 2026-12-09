// The art gallery, at index.html?gallery: every sprite the game has built, the characters in every direction and pose,
// the ground around each place on the map, and seeded sprites across many seeds, on one page to look over side by
// side. It's read from the game's own tables once they're built, so it shows exactly what the game draws.
// test/e2e/art.spec.mjs compares the same pictures (galleryGroups) against saved copies, to show what a change
// to the art changed.

import {
  CHUNK,
  CHUNK_PX,
  HAIR_BY_SEX,
  HERO_PARTS,
  HERO_PRESETS,
  LOOKS,
  METAL_COLOURS,
  PAL,
  POIS,
  SKIN_TONES,
  SPR,
  buildCloud,
  buildStalagmite,
  buildVineTree,
  charSprite,
  heroLook,
  makeCanvas,
  paintChunk,
} from '../game.js';

// Sprites drawn from a seed, shown across GALLERY_SEEDS seeds: procedural art goes wrong in the odd seed, not the
// usual one.
/** @type {[string, (seed: number) => HTMLCanvasElement][]} */
const GALLERY_SEEDED = [
  ['stalagmite', buildStalagmite],
  ['vineTree', buildVineTree],
  ['cloud', buildCloud],
];
const GALLERY_SEEDS = 40;
/** @type {[string, boolean[]][]} */
const GALLERY_POSES = [
  ['carry', [true]],
  ['run', [false, true]],
  ['climb', [false, false, true]],
  ['pat', [false, false, false, true]],
];

// Every canvas under v, each once, named by where it was found ("wild.wolf.right.0").
function galleryCanvases(v, path, out, seen, depth = 0) {
  if (v instanceof HTMLCanvasElement) {
    if (!seen.has(v) && v.width && v.height) out.push({ path, canvas: v });
    seen.add(v);
    return;
  }
  if (!v || typeof v !== 'object' || depth > 6) return;
  for (const [k, w] of Object.entries(v)) galleryCanvases(w, path ? `${path}.${k}` : k, out, seen, depth + 1);
}

function galleryCharacter(look) {
  const items = [];
  for (const dir of ['down', 'up', 'left', 'right']) {
    for (let f = 0; f < 4; f++) items.push({ path: `${dir}.${f}`, canvas: charSprite(look, dir, f) });
  }
  for (const [pose, args] of GALLERY_POSES)
    items.push({ path: `down.${pose}`, canvas: charSprite(look, 'down', 0, ...args) });
  return items;
}

// Every choice of the player's look (js/art/hero.js), each part on the male hero in the views it shows in.
function galleryHero() {
  const views = (name, parts, dirs = ['down', 'up', 'right']) =>
    dirs.map((dir) => ({
      path: `${name}.${dir}`,
      canvas: charSprite(heroLook({ ...HERO_PRESETS.male, ...parts }), dir, 0),
    }));
  const each = (part, extra = {}, dirs) =>
    Object.keys(HERO_PARTS[part]).flatMap((v) => views(v, { ...extra, [part]: v }, dirs));
  const body = (build) => {
    const look = heroLook({ ...HERO_PRESETS.male, build });
    return [
      ...['down', 'up', 'right'].flatMap((dir) =>
        [0, 1].map((f) => ({ path: `${build}.${dir}.${f}`, canvas: charSprite(look, dir, f) })),
      ),
      { path: `${build}.down.run`, canvas: charSprite(look, 'down', 1, false, true) },
      { path: `${build}.down.carry`, canvas: charSprite(look, 'down', 1, true) },
      { path: `${build}.right.run`, canvas: charSprite(look, 'right', 1, false, true) },
    ];
  };
  return [
    ...Object.entries(HAIR_BY_SEX).map(([sex, styles]) => [
      `hero-hair-${sex}`,
      styles.flatMap((hairStyle) => views(hairStyle, { ...HERO_PRESETS[sex], hair: '#c46a2a', hairStyle })),
    ]),
    [
      'hero-headwear',
      [
        ...each('headwear', { hairStyle: 'long', hat: '#3f7a4a' }),
        ...views('afro-under-helmet', { hairStyle: 'afro', headwear: 'helmet' }),
        // each metal a helmet can be, on one with plates and one with mail
        ...METAL_COLOURS.flatMap((metal, i) => [
          ...views(`horned-metal${i}`, { headwear: 'horned', metal }, ['down']),
          ...views(`mail-metal${i}`, { headwear: 'mail', metal }, ['down']),
        ]),
      ],
    ],
    ['hero-face', [...each('eyes', { eyeColour: '#3a6aa8' }, ['down', 'right'])]],
    ['hero-body', ['slim', 'regular', 'broad'].flatMap(body)],
    ['hero-skin', SKIN_TONES.flatMap((skin, i) => views(`skin${i}`, { skin }, ['down']))],
  ];
}

// Every picture, in groups: { section, name, items: [{ path, canvas }] }. Always in the same order.
export function galleryGroups() {
  const groups = [];
  for (const [name, parts] of Object.entries(HERO_PRESETS))
    groups.push({ section: 'characters', name: `player-${name}`, items: galleryCharacter(heroLook(parts)) });
  for (const [name, look] of Object.entries(LOOKS))
    groups.push({ section: 'characters', name, items: galleryCharacter(look) });
  for (const [name, items] of galleryHero()) groups.push({ section: 'characters', name, items });

  const seen = new Set();
  for (const key of Object.keys(SPR)) {
    const items = [];
    galleryCanvases(SPR[key], key, items, seen);
    if (items.length) groups.push({ section: 'sprites', name: key, items });
  }

  // the ground in the chunk round each place on the map, as the game paints it
  const chunksDone = new Set();
  for (const p of POIS) {
    const [ci, cj] = [Math.floor(p.x / CHUNK), Math.floor(p.y / CHUNK)];
    if (chunksDone.has(`${ci},${cj}`)) continue;
    chunksDone.add(`${ci},${cj}`);
    const c = makeCanvas(CHUNK_PX, CHUNK_PX);
    paintChunk(c, ci, cj);
    groups.push({ section: 'terrain', name: p.id, items: [{ path: `${p.id} (chunk ${ci}, ${cj})`, canvas: c }] });
  }

  for (const [name, build] of GALLERY_SEEDED) {
    const items = [];
    for (let s = 1; s <= GALLERY_SEEDS; s++) items.push({ path: `seed ${s}`, canvas: build(s) });
    groups.push({ section: 'seeds', name, items });
  }
  return groups;
}

// A group's pictures packed in rows on one canvas, at their own size: what the art test compares.
export function gallerySheet(items, width = 1024, gap = 2) {
  let [x, y, rowH, wide] = [0, 0, 0, 0];
  const at = items.map(({ canvas: c }) => {
    if (x && x + c.width > width) [x, y, rowH] = [0, y + rowH + gap, 0];
    const spot = [x, y];
    x += c.width + gap;
    rowH = Math.max(rowH, c.height);
    wide = Math.max(wide, x - gap);
    return spot;
  });
  const sheet = makeCanvas(Math.max(1, wide), Math.max(1, y + rowH));
  const g = sheet.getContext('2d');
  items.forEach(({ canvas }, i) => g.drawImage(canvas, at[i][0], at[i][1]));
  return sheet;
}

function showGallery() {
  document.title = 'Numina art gallery';
  const style = document.createElement('style');
  style.textContent = `
    #gallery { position: fixed; inset: 0; z-index: 300; overflow: auto; background: var(--bg); color: #e8e8ee;
      font: 13px/1.4 system-ui, sans-serif; touch-action: auto; }
    #gallery * { touch-action: auto; }
    #gallery header { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; gap: 6px 18px; align-items: center;
      padding: 10px 16px; background: #262933; }
    #gallery h1 { margin: 0 12px 0 0; font-size: 15px; }
    #gallery h2 { margin: 18px 16px 4px; font-size: 15px; text-transform: capitalize; }
    #gallery h3 { margin: 10px 0 4px; font-size: 12px; font-weight: 600; color: #c8cad8; }
    #gallery h3 small { margin-left: 6px; color: #8a8da0; font-weight: normal; }
    #gallery .group { padding: 0 16px; }
    #gallery .items { display: flex; flex-wrap: wrap; gap: 4px; align-items: flex-end; }
    #gallery canvas { image-rendering: pixelated; }
    #gallery canvas:hover { outline: 1px solid #ffd36b; }
  `;
  document.head.append(style);

  const page = Object.assign(document.createElement('div'), { id: 'gallery' });
  page.innerHTML = `<header>
    <h1>Art gallery</h1>
    <label>Zoom <select id="gallery-zoom">${[1, 2, 3, 4, 6].map((z) => `<option${z === 3 ? ' selected' : ''}>${z}</option>`).join('')}</select></label>
    <label>Background <select id="gallery-bg">${[
      ['dark', '#1b1d24'],
      ['grass', PAL.grass],
      ['sand', PAL.sand],
      ['water', '#3f86c8'],
      ['light', '#e8e8ee'],
    ]
      .map(([n, c]) => `<option value="${c}">${n}</option>`)
      .join('')}</select></label>
    <label>Find <input id="gallery-find" type="search" placeholder="wolf, icon.axe, seeds" /></label>
    <span id="gallery-count"></span>
  </header>`;
  const groups = galleryGroups();
  let section = null;
  for (const grp of groups) {
    if (grp.section !== section) {
      section = grp.section;
      page.append(
        Object.assign(document.createElement('h2'), { textContent: section, className: `section-${section}` }),
      );
    }
    const div = Object.assign(document.createElement('div'), { className: 'group' });
    div.dataset.section = grp.section;
    div.dataset.find = `${grp.section} ${grp.name}`.toLowerCase();
    div.innerHTML = `<h3>${grp.name}<small>${grp.items.length}</small></h3>`;
    const items = Object.assign(document.createElement('div'), { className: 'items' });
    for (const { path, canvas } of grp.items) {
      const c = makeCanvas(canvas.width, canvas.height);
      c.getContext('2d').drawImage(canvas, 0, 0);
      c.title = `${path}  ${canvas.width}×${canvas.height}`;
      items.append(c);
    }
    div.append(items);
    page.append(div);
  }
  document.body.append(page);

  const zoomSel = /** @type {HTMLSelectElement} */ (page.querySelector('#gallery-zoom'));
  const bgSel = /** @type {HTMLSelectElement} */ (page.querySelector('#gallery-bg'));
  const find = /** @type {HTMLInputElement} */ (page.querySelector('#gallery-find'));
  const count = page.querySelector('#gallery-count');
  /** @type {NodeListOf<HTMLCanvasElement>} */
  const pictures = page.querySelectorAll('.items canvas');
  /** @type {NodeListOf<HTMLDivElement>} */
  const groupDivs = page.querySelectorAll('.group');
  const apply = () => {
    const z = Number(zoomSel.value);
    page.style.setProperty('--bg', bgSel.value);
    for (const c of pictures) Object.assign(c.style, { width: `${c.width * z}px`, height: `${c.height * z}px` });
    const q = find.value.trim().toLowerCase();
    let shown = 0;
    for (const div of groupDivs) {
      const hit =
        !q ||
        div.dataset.find.includes(q) ||
        [...div.querySelectorAll('canvas')].some((c) => c.title.toLowerCase().includes(q));
      div.hidden = !hit;
      if (hit) shown += div.querySelectorAll('canvas').length;
    }
    for (const h2 of page.querySelectorAll('h2'))
      h2.hidden = !page.querySelector(`.group[data-section="${h2.textContent}"]:not([hidden])`);
    count.textContent = `${shown} pictures`;
  };
  for (const el of [zoomSel, bgSel]) el.addEventListener('change', apply);
  find.addEventListener('input', apply);
  apply();
}

showGallery();
