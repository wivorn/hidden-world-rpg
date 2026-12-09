// The customiser: the player's look, part by part (js/art/hero.js), one row each with ◀ ▶ to step through the choices
// and a preview that walks and turns. The start screen has one for a new game (js/ui/start.js), and the mirror at home
// opens another over the game, to change the look at any time.

import {
  CLOTH_HATS,
  HERO_COLOURS,
  HERO_PARTS,
  ROOMS,
  Sfx,
  charSprite,
  faceToward,
  heroLook,
  heroParts,
  keys,
  objects,
  player,
  randomHero,
  setLook,
  state,
} from '../game.js';

// The rows, top to bottom: a part's choices by name, or its colours as swatches. EXTRAS is freckles and cheeks.
const PART_ROWS = [
  ['sex', 'HERO'],
  ['build', 'BUILD'],
  ['skin', 'SKIN'],
  ['hairStyle', 'HAIR'],
  ['hair', 'HAIR COLOUR'],
  ['eyes', 'EYES'],
  ['eyeColour', 'EYE COLOUR'],
  ['facial', 'FACIAL HAIR'],
  ['extras', 'EXTRAS'],
  ['mark', 'MARK'],
  ['headwear', 'HEADWEAR'],
  ['hat', 'HAT COLOUR'],
  ['tunic', 'TUNIC'],
  ['pants', 'TROUSERS'],
  ['collar', 'COLLAR'],
];
const TURN = ['down', 'left', 'up', 'right'];
const customisers = new Set();

const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

// Builds a customiser into `root`, showing `parts`. `onChange(parts)` hears each change, `wearing(look)` dresses the
// preview (the mirror shows the backpack and any coat on), and the parts in `hide` get no row and keep their choice
// (the start screen picks male or female a step before).
/**
 * @param {HTMLElement} root
 * @param {object} parts
 * @param {{ onChange?: (parts: any) => void, wearing?: (look: any) => any, hide?: string[] }} [options]
 */
export function makeCustomiser(root, parts, { onChange = () => {}, wearing = (look) => look, hide = [] } = {}) {
  const cz = { parts: heroParts(parts), turn: 0, root };
  const canvas = el('canvas', { width: 16, height: 24, className: 'cz-hero' });
  canvas.setAttribute('aria-hidden', 'true');
  const button = (text, label, fn) => {
    const b = el('button', { type: 'button', textContent: text, onclick: fn });
    if (label) b.setAttribute('aria-label', label);
    return b;
  };
  const turn = (by) => () => {
    cz.turn = (cz.turn + by + TURN.length) % TURN.length;
  };
  const rows = el('div', { className: 'cz-rows' });
  const set = (k, v) => {
    cz.parts = heroParts({ ...cz.parts, [k]: v });
    sync();
    onChange(cz.parts);
  };
  const step = (k, by) => {
    const list = HERO_PARTS[k] ? Object.keys(HERO_PARTS[k]) : HERO_COLOURS[k];
    set(k, list[(list.indexOf(cz.parts[k]) + by + list.length) % list.length]);
  };

  const views = {};
  for (const [k, label] of PART_ROWS) {
    if (hide.includes(k)) continue;
    const row = el('div', { className: 'cz-row' });
    row.dataset.part = k;
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', label);
    let value;
    if (k === 'extras') {
      value = el('span', { className: 'cz-value' });
      for (const [f, name] of [
        ['freckles', 'FRECKLES'],
        ['cheeks', 'CHEEKS'],
      ]) {
        const t = button(name, null, () => set(f, !cz.parts[f]));
        t.className = 'cz-toggle';
        t.dataset.flag = f;
        value.append(t);
      }
      row.append(el('span', { className: 'cz-label', textContent: label }), value);
    } else {
      value = el('span', { className: 'cz-value' });
      if (HERO_COLOURS[k])
        HERO_COLOURS[k].forEach((c, i) => {
          const sw = button('', `${label.toLowerCase()} ${i + 1}`, () => set(k, c));
          sw.className = 'cz-swatch';
          sw.tabIndex = -1;
          sw.style.background = c;
          sw.dataset.colour = c;
          value.append(sw);
        });
      row.append(
        el('span', { className: 'cz-label', textContent: label }),
        button('◀', `${label.toLowerCase()}: previous`, () => step(k, -1)),
        value,
        button('▶', `${label.toLowerCase()}: next`, () => step(k, 1)),
      );
    }
    // left and right step through the choices, up and down move between rows
    row.addEventListener('keydown', (e) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      const move = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (by && k !== 'extras') step(k, by);
      else if (move) {
        const all = [...rows.children].filter((r) => !r.hidden);
        const next = all[all.indexOf(row) + move];
        (next?.querySelector('button:not([tabindex="-1"])') || next)?.focus();
      } else return;
      e.preventDefault();
      e.stopPropagation();
    });
    views[k] = { row, value };
    rows.append(row);
  }

  function sync() {
    for (const [k, { row, value }] of Object.entries(views)) {
      if (k === 'extras') {
        for (const t of value.children) t.setAttribute('aria-pressed', String(!!cz.parts[t.dataset.flag]));
      } else if (HERO_COLOURS[k]) {
        for (const sw of value.children) sw.classList.toggle('on', sw.dataset.colour === cz.parts[k]);
        value.setAttribute('aria-label', `colour ${HERO_COLOURS[k].indexOf(cz.parts[k]) + 1}`);
      } else value.textContent = HERO_PARTS[k][cz.parts[k]].toUpperCase();
      // a hat colour only for a hat made of cloth
      if (k === 'hat') row.hidden = !CLOTH_HATS.includes(cz.parts.headwear);
    }
  }

  // a random look is the screen's own fun, so it's Math.random, not the game's seeded rand()
  const random = button('RANDOM', null, () => {
    cz.parts = randomHero(Math.random, hide.includes('sex') ? cz.parts.sex : undefined);
    sync();
    onChange(cz.parts);
  });
  random.className = 'cz-random';
  root.replaceChildren(
    el(
      'div',
      { className: 'customiser' },
      el(
        'div',
        { className: 'cz-preview' },
        canvas,
        el(
          'div',
          { className: 'cz-turn' },
          button('◀', 'turn left', turn(-1)),
          random,
          button('▶', 'turn right', turn(1)),
        ),
      ),
      rows,
    ),
  );
  cz.draw = (time) => {
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, 16, 24);
    g.drawImage(charSprite(wearing(heroLook(cz.parts)), TURN[cz.turn], Math.floor(time * 6) % 4), 0, 0);
  };
  cz.set = (p) => {
    cz.parts = heroParts(p);
    sync();
  };
  sync();
  customisers.add(cz);
  return cz;
}

// Each frame, while one is showing: its hero walks on the spot.
export function drawCustomisers(time) {
  for (const cz of customisers) if (cz.root.isConnected && cz.root.offsetParent) cz.draw(time);
}

// ---------- the mirror at home ----------

const mirrorEl = document.getElementById('mirror');
export let mirrorOpen = false;
let mirrorWas = null;
const mirrorCz = makeCustomiser(document.getElementById('mirror-customiser'), player.look.parts, {
  onChange: (p) => setLook(p),
  wearing: (look) => ({ ...look, pack: player.look.pack, coat: player.look.coat }),
});
const mirrorObj = () => objects.find((o) => o.key === 'mirror');

export function nearMirror() {
  const m = mirrorObj();
  return state.indoors === ROOMS.home && !!m && Math.abs(player.x - m.x) < 14 && player.y - m.y < 24;
}

export function openMirror() {
  mirrorWas = player.look.parts;
  mirrorCz.set(mirrorWas);
  mirrorOpen = true;
  mirrorEl.hidden = false;
  keys.clear();
  faceToward(player, 0, -1);
  Sfx.pickup();
  /** @type {HTMLElement} */ (mirrorEl.querySelector('.cz-row button'))?.focus();
}

// DONE keeps the new look, which is already on; CANCEL (or ESC) puts the old one back.
function closeMirror(keep) {
  if (!mirrorOpen) return;
  if (!keep) setLook(mirrorWas);
  mirrorOpen = false;
  mirrorEl.hidden = true;
  keys.clear();
  /** @type {HTMLElement} */ (document.activeElement)?.blur?.();
}

document.getElementById('mirror-done').addEventListener('click', () => closeMirror(true));
document.getElementById('mirror-cancel').addEventListener('click', () => closeMirror(false));
mirrorEl.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMirror(false);
  e.stopPropagation();
});
