// Tool animation viewer, at index.html?tools (and tools/tool-animations.html): renders the real hero using every tool
// in all four directions simultaneously (live animated + 4-frame filmstrip), with speed, zoom, pause, and scrubbing so
// tool poses and arm/sprite alignments can be inspected and refined side by side.

import {
  DIR_VEC,
  HERO_PRESETS,
  SPR,
  bag,
  buffer,
  ctx,
  drawEntity,
  drawGrapple,
  drawShadow,
  flame,
  heroLook,
  player,
  state,
} from '../game.js';

const DIRS = ['right', 'left', 'down', 'up'];
const CELL = 64;
const FILM_PHASES = [0.12, 0.36, 0.62, 0.86];

// Every tool pose the viewer can demonstrate, using the game's actual player state fields.
const TOOL_DEMOS = [
  {
    id: 'torchThrust',
    name: 'Torch (Extend)',
    icon: 'torch',
    dur: 0.5,
    setup(u) {
      flame.out = true;
      flame.left = 600;
      player.thrust = { t: u * 0.5, act: null };
    },
  },
  {
    id: 'torchIdle',
    name: 'Torch (Held)',
    icon: 'torch',
    dur: 1.0,
    setup() {
      flame.out = true;
      flame.left = 600;
    },
  },
  {
    id: 'wateringCan',
    name: 'Watering Can',
    icon: 'wateringCan',
    dur: 0.85,
    setup(u, dir) {
      const [vx, vy] = DIR_VEC[dir];
      player.pour = {
        t: u * 0.85,
        free: true,
        x: player.x + vx * 16,
        y: player.y + (vy < 0 ? -19 : vy > 0 ? 12 : -1),
        done: false,
      };
    },
  },
  {
    id: 'axe',
    name: 'Axe',
    icon: 'axe',
    dur: 0.36,
    setup(u) {
      player.chop = { tool: 'axe', t: u * 0.36, len: 0.36, hit: false };
    },
  },
  {
    id: 'pickaxe',
    name: 'Pickaxe',
    icon: 'pickaxe',
    dur: 0.36,
    setup(u) {
      player.chop = { tool: 'pickaxe', t: u * 0.36, len: 0.36, hit: false };
    },
  },
  {
    id: 'shovel',
    name: 'Shovel',
    icon: 'shovel',
    dur: 0.54,
    setup(u) {
      player.chop = { tool: 'shovel', t: u * 0.54, len: 0.54, hit: false, till: { tx: 0, ty: 0 } };
    },
  },
  {
    id: 'bow',
    name: 'Bow (Draw)',
    icon: 'bow',
    dur: 0.9,
    setup(u) {
      if (u < 0.78) {
        player.nock = { t: (u / 0.78) * 0.55, full: u > 0.65 };
      } else {
        player.bowT = 0.45 * (1 - (u - 0.78) / 0.22);
      }
    },
  },
  {
    id: 'shield',
    name: 'Shield (Guard)',
    icon: 'shield',
    dur: 1.0,
    setup() {
      player.guard = true;
    },
  },
  {
    id: 'rodWindup',
    name: 'Rod (Windup)',
    icon: 'rod',
    dur: 0.8,
    setup(u) {
      player.windup = { t: u * 0.8 };
    },
  },
  {
    id: 'rodFish',
    name: 'Rod (Fishing)',
    icon: 'rod',
    dur: 1.0,
    setup(u, dir) {
      const [vx, vy] = DIR_VEC[dir];
      player.fishing = {
        x: player.x + vx * 22,
        y: player.y + (vy > 0 ? 20 : vy < 0 ? -24 : 2),
        t: 0.4 + u,
        biting: u > 0.55,
        fight: false,
      };
    },
  },
  {
    id: 'grapple',
    name: 'Grapple',
    icon: 'grapple',
    dur: 0.55,
    setup(u, dir) {
      const [vx, vy] = DIR_VEC[dir];
      player.grapple = {
        t: u * 0.35,
        from: { x: player.x, y: player.y - 12 },
        hook: { x: player.x + vx * 24, y: player.y - 10 + vy * 20 },
        to: { x: player.x + vx * 22, y: player.y + vy * 20 },
        pull: true,
        climbing: false,
      };
    },
    after(cx, cy) {
      drawGrapple(cx, cy);
    },
  },
];

const BGS = {
  grass: { label: 'Grass', fill: '#57a846', alt: '#4e9b3f', grid: 'rgba(255,255,255,0.14)' },
  dark: { label: 'Night / Cave', fill: '#1b202e', alt: '#212738', grid: 'rgba(255,255,255,0.12)' },
  stone: { label: 'Stone', fill: '#7c828c', alt: '#707680', grid: 'rgba(0,0,0,0.12)' },
  plain: { label: 'Neutral', fill: '#2a303c', alt: '#2a303c', grid: 'rgba(255,255,255,0.1)' },
};

function clearToolState() {
  flame.out = false;
  player.chop = null;
  player.pour = null;
  player.thrust = null;
  player.nock = null;
  player.bowT = 0;
  player.guard = false;
  player.windup = null;
  player.fishing = null;
  player.grapple = null;
  player.swimming = false;
  player.seat = null;
  player.downT = 0;
  player.jumpT = -1;
  player.running = false;
  state.hop = null;
  state.flight = null;
  state.sail = null;
  state.indoors = null;
}

function drawBackdrop(bgKey, showGrid) {
  const bg = BGS[bgKey];
  ctx.fillStyle = bg.fill;
  ctx.fillRect(0, 0, CELL, CELL);
  if (bg.alt !== bg.fill) {
    ctx.fillStyle = bg.alt;
    for (let y = 0; y < CELL; y += 16) {
      for (let x = ((y / 16) % 2) * 16; x < CELL; x += 32) ctx.fillRect(x, y, 16, 16);
    }
  }
  if (showGrid) {
    ctx.fillStyle = bg.grid;
    ctx.fillRect(0, CELL / 2 + 8, CELL, 1);
    ctx.fillRect(CELL / 2, 0, 1, CELL);
  }
}

function renderCell(targetCanvas, tool, dir, phase, opts) {
  // Ensure the shared game buffer is large enough for our cell
  if (buffer.width < CELL || buffer.height < CELL) {
    buffer.width = Math.max(buffer.width, CELL);
    buffer.height = Math.max(buffer.height, CELL);
  }
  clearToolState();
  // Grant every tool so bowUp()/torchLit()/has() checks pass
  for (const id of [
    'backpack',
    'axe',
    'pickaxe',
    'shovel',
    'bow',
    'arrow',
    'rod',
    'wateringCan',
    'grapple',
    'shield',
    'torch',
  ])
    bag[id] = 1;
  player.look = heroLook(HERO_PRESETS[opts.preset]);
  player.x = 200;
  player.y = 200;
  player.dir = dir;
  player.frame = opts.walk ? Math.floor(phase * 4) % 4 : 0;

  tool.setup(phase, dir);

  const cx = Math.round(player.x - CELL / 2);
  const cy = Math.round(player.y - (CELL / 2 + 8));

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  drawBackdrop(opts.bg, opts.grid);
  drawShadow(Math.round(player.x) - cx, Math.round(player.y) - cy, 5, 2);
  drawEntity(player, cx, cy, 0);
  if (tool.after) tool.after(cx, cy);
  ctx.restore();

  const out = targetCanvas.getContext('2d');
  out.imageSmoothingEnabled = false;
  out.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  out.drawImage(buffer, 0, 0, CELL, CELL, 0, 0, targetCanvas.width, targetCanvas.height);
}

function showToolsViewer() {
  document.title = 'Numina — Tool Animation Viewer';
  const style = Object.assign(document.createElement('style'), {
    textContent: `
      #tools-viewer {
        position: fixed; inset: 0; z-index: 320; overflow: auto;
        background: #11151d; color: #ece6d8;
        font: 13.5px/1.45 -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        padding: 16px 20px 44px;
      }
      #tools-viewer * { box-sizing: border-box; touch-action: auto; }
      #tools-viewer header {
        display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between;
        gap: 8px; margin-bottom: 12px;
      }
      #tools-viewer h1 { margin: 0; font-size: 19px; }
      #tools-viewer .sub { color: #98a4b8; font-size: 12.5px; }
      #tools-viewer .bar {
        display: flex; flex-wrap: wrap; gap: 8px; align-items: center;
        background: #1a202c; border: 1px solid #2f3a4d; border-radius: 10px;
        padding: 10px 12px; margin-bottom: 14px;
      }
      #tools-viewer .tool-btn {
        display: inline-flex; align-items: center; gap: 6px;
        background: #222a38; color: #ece6d8; border: 1px solid #2f3a4d;
        border-radius: 7px; padding: 5px 10px; cursor: pointer; font: inherit; font-size: 12.5px;
      }
      #tools-viewer .tool-btn:hover { background: #2c3648; border-color: #4a5b78; }
      #tools-viewer .tool-btn.active { background: #3b2c18; border-color: #f0b84a; color: #ffe39b; }
      #tools-viewer .tool-btn canvas { image-rendering: pixelated; }
      #tools-viewer .ctrl { display: inline-flex; align-items: center; gap: 6px; color: #c4cddb; font-size: 12.5px; }
      #tools-viewer select, #tools-viewer button.mini {
        background: #222a38; color: #ece6d8; border: 1px solid #2f3a4d;
        border-radius: 6px; padding: 4px 8px; font: inherit; font-size: 12px; cursor: pointer;
      }
      #tools-viewer button.mini.active { background: #3b2c18; border-color: #f0b84a; color: #ffe39b; }
      #tools-viewer input[type=range] { width: 140px; accent-color: #f0b84a; }
      #tools-viewer .live-grid {
        display: grid; grid-template-columns: repeat(4, minmax(180px, 1fr)); gap: 12px; margin-bottom: 18px;
      }
      @media (max-width: 820px) { #tools-viewer .live-grid { grid-template-columns: repeat(2, 1fr); } }
      #tools-viewer .dir-card {
        background: #1a202c; border: 1px solid #2f3a4d; border-radius: 10px; padding: 10px;
        display: flex; flex-direction: column; align-items: center; gap: 6px;
      }
      #tools-viewer .dir-label {
        font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #f0b84a;
      }
      #tools-viewer canvas.view {
        image-rendering: pixelated; border-radius: 6px; border: 1px solid #2c374b; background: #0e1218;
      }
      #tools-viewer h2 { font-size: 14px; margin: 14px 0 8px; color: #d9e0ec; }
      #tools-viewer .film {
        display: grid; gap: 8px; background: #1a202c; border: 1px solid #2f3a4d; border-radius: 10px; padding: 12px;
      }
      #tools-viewer .film-row {
        display: grid; grid-template-columns: 58px repeat(4, 1fr); gap: 8px; align-items: center;
      }
      #tools-viewer .film-cell { display: flex; flex-direction: column; align-items: center; gap: 3px; }
      #tools-viewer .film-cell span { font: 11px monospace; color: #98a4b8; }
    `,
  });
  document.head.append(style);

  const root = Object.assign(document.createElement('div'), { id: 'tools-viewer' });
  root.innerHTML = `
    <header>
      <div>
        <h1>Tool Animation Viewer</h1>
        <div class="sub">Click any tool to preview the real game renderer in all 4 directions, scrub frames, and compare poses side by side.</div>
      </div>
    </header>
    <div class="bar" id="tv-tools"></div>
    <div class="bar" id="tv-controls">
      <button class="mini" id="tv-play">Pause</button>
      <span class="ctrl">Speed
        <button class="mini" data-spd="0.25">0.25×</button>
        <button class="mini" data-spd="0.5">0.5×</button>
        <button class="mini active" data-spd="1">1×</button>
      </span>
      <span class="ctrl">Phase <input id="tv-phase" type="range" min="0" max="1" step="0.01" value="0" /> <code id="tv-phase-val">0.00</code></span>
      <span class="ctrl">Zoom
        <select id="tv-zoom"><option value="2">2×</option><option value="3">3×</option><option value="4" selected>4×</option><option value="5">5×</option></select>
      </span>
      <span class="ctrl">Bg
        <select id="tv-bg">${Object.entries(BGS)
          .map(([k, v]) => `<option value="${k}">${v.label}</option>`)
          .join('')}</select>
      </span>
      <span class="ctrl">Hero
        <select id="tv-preset">${Object.keys(HERO_PRESETS)
          .map((k) => `<option value="${k}">${k}</option>`)
          .join('')}</select>
      </span>
      <label class="ctrl"><input id="tv-walk" type="checkbox" /> Walk legs</label>
      <label class="ctrl"><input id="tv-grid" type="checkbox" checked /> Crosshair</label>
    </div>
    <div class="live-grid" id="tv-live"></div>
    <h2>Key Frames (All 4 Directions)</h2>
    <div class="film" id="tv-film"></div>
  `;
  document.body.append(root);

  const opts = {
    toolIdx: 0,
    playing: true,
    speed: 1,
    phase: 0,
    zoom: 4,
    bg: 'grass',
    preset: Object.keys(HERO_PRESETS)[0],
    walk: false,
    grid: true,
  };

  const toolsBar = root.querySelector('#tv-tools');
  const toolBtns = TOOL_DEMOS.map((t, i) => {
    const b = Object.assign(document.createElement('button'), { className: `tool-btn${i === 0 ? ' active' : ''}` });
    const icon = SPR.icon[t.icon];
    if (icon) {
      const ic = Object.assign(document.createElement('canvas'), { width: 16, height: 16 });
      const ig = ic.getContext('2d');
      ig.imageSmoothingEnabled = false;
      const sc = Math.min(16 / icon.width, 16 / icon.height);
      const w = Math.round(icon.width * sc);
      const h = Math.round(icon.height * sc);
      ig.drawImage(icon, Math.floor((16 - w) / 2), Math.floor((16 - h) / 2), w, h);
      b.append(ic);
    }
    b.append(document.createTextNode(t.name));
    b.addEventListener('click', () => {
      opts.toolIdx = i;
      opts.phase = 0;
      toolBtns.forEach((x, j) => x.classList.toggle('active', j === i));
      redrawFilm();
    });
    toolsBar.append(b);
    return b;
  });

  const liveHost = root.querySelector('#tv-live');
  const liveCanvases = DIRS.map((dir) => {
    const card = Object.assign(document.createElement('div'), { className: 'dir-card' });
    const lbl = Object.assign(document.createElement('div'), { className: 'dir-label', textContent: dir });
    const cv = Object.assign(document.createElement('canvas'), { className: 'view', width: CELL, height: CELL });
    card.append(lbl, cv);
    liveHost.append(card);
    return { dir, cv };
  });

  const filmHost = root.querySelector('#tv-film');
  const filmCells = [];
  for (const dir of DIRS) {
    const row = Object.assign(document.createElement('div'), { className: 'film-row' });
    row.append(Object.assign(document.createElement('div'), { className: 'dir-label', textContent: dir }));
    for (const ph of FILM_PHASES) {
      const cell = Object.assign(document.createElement('div'), { className: 'film-cell' });
      const cv = Object.assign(document.createElement('canvas'), { className: 'view', width: CELL, height: CELL });
      cv.style.width = `${CELL * 2.5}px`;
      cv.style.height = `${CELL * 2.5}px`;
      cell.append(cv, Object.assign(document.createElement('span'), { textContent: `u=${ph.toFixed(2)}` }));
      row.append(cell);
      filmCells.push({ dir, ph, cv });
    }
    filmHost.append(row);
  }

  const applyZoom = () => {
    for (const { cv } of liveCanvases) {
      cv.style.width = `${CELL * opts.zoom}px`;
      cv.style.height = `${CELL * opts.zoom}px`;
    }
  };
  applyZoom();

  const redrawFilm = () => {
    const tool = TOOL_DEMOS[opts.toolIdx];
    for (const { dir, ph, cv } of filmCells) renderCell(cv, tool, dir, ph, opts);
  };

  const playBtn = root.querySelector('#tv-play');
  const phaseInput = /** @type {HTMLInputElement} */ (root.querySelector('#tv-phase'));
  const phaseVal = root.querySelector('#tv-phase-val');
  playBtn.addEventListener('click', () => {
    opts.playing = !opts.playing;
    playBtn.textContent = opts.playing ? 'Pause' : 'Play';
  });
  const spdBtns = [...root.querySelectorAll('[data-spd]')];
  for (const el of spdBtns) {
    const b = /** @type {HTMLButtonElement} */ (el);
    b.addEventListener('click', () => {
      opts.speed = parseFloat(b.dataset.spd || '1');
      for (const x of spdBtns) x.classList.toggle('active', x === b);
    });
  }
  phaseInput.addEventListener('input', () => {
    opts.playing = false;
    playBtn.textContent = 'Play';
    opts.phase = parseFloat(phaseInput.value);
    phaseVal.textContent = opts.phase.toFixed(2);
  });
  const zoomSel = /** @type {HTMLSelectElement} */ (root.querySelector('#tv-zoom'));
  const bgSel = /** @type {HTMLSelectElement} */ (root.querySelector('#tv-bg'));
  const presetSel = /** @type {HTMLSelectElement} */ (root.querySelector('#tv-preset'));
  const walkChk = /** @type {HTMLInputElement} */ (root.querySelector('#tv-walk'));
  const gridChk = /** @type {HTMLInputElement} */ (root.querySelector('#tv-grid'));
  zoomSel.addEventListener('change', () => {
    opts.zoom = parseInt(zoomSel.value, 10);
    applyZoom();
  });
  bgSel.addEventListener('change', () => {
    opts.bg = bgSel.value;
    redrawFilm();
  });
  presetSel.addEventListener('change', () => {
    opts.preset = presetSel.value;
    redrawFilm();
  });
  walkChk.addEventListener('change', () => {
    opts.walk = walkChk.checked;
    redrawFilm();
  });
  gridChk.addEventListener('change', () => {
    opts.grid = gridChk.checked;
    redrawFilm();
  });

  redrawFilm();

  let last = performance.now();
  let filmT = 0;
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const tool = TOOL_DEMOS[opts.toolIdx];
    if (opts.playing) {
      opts.phase = (opts.phase + (dt * opts.speed) / tool.dur) % 1;
      phaseInput.value = opts.phase.toFixed(2);
      phaseVal.textContent = opts.phase.toFixed(2);
    }
    state.time += dt;
    for (const { dir, cv } of liveCanvases) renderCell(cv, tool, dir, opts.phase, opts);
    // Refresh filmstrip periodically so live torch flames flicker there too
    filmT += dt;
    if (filmT >= 0.12) {
      filmT = 0;
      redrawFilm();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

showToolsViewer();
