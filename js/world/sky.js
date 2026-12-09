// Time of day and the weather: night falls with fires, torches and doorways glowing through it,
// and rain, storms, fog and snow drift in and out.

import {
  PAL,
  ROOMS,
  SPR,
  Sfx,
  T,
  TILE,
  TOR_SKY,
  aloft,
  breathLights,
  buildings,
  burnLight,
  burning,
  cam,
  carrying,
  ctx,
  dateLabel,
  dateOf,
  deep,
  deepLights,
  deepShade,
  doorX,
  drawRuinMist,
  drawTorCloud,
  ellipse,
  emitEvent,
  festivalDay,
  festivalLights,
  glowSprite,
  hash,
  inCave,
  inRoom,
  line,
  makeCanvas,
  merchant,
  mom,
  muse,
  npcSay,
  npcs,
  objects,
  onScreen,
  pickLine,
  player,
  playerLights,
  px,
  rand,
  rect,
  restStamina,
  sameSpace,
  saveGame,
  schedule,
  shipObj,
  shrinkLight,
  skyLights,
  smoulder,
  sprite,
  started,
  state,
  tileAt,
  torSky,
  trailLights,
  updateCalendar,
  wintry,
  worldScale,
} from '../game.js';

// ---------- the clock ----------

export const DAY_LENGTH = 600;
// 0 is midnight, 0.25 sunrise, 0.5 noon, 0.75 sunset.
state.clock = 0.3;
state.dayCount = 1;

export const smooth = (u) => u * u * (3 - 2 * u);
const ramp = (c, a, b) => Math.max(0, Math.min(1, (c - a) / (b - a)));

// 0 in daylight and 1 at night, easing through dusk (0.74-0.84) and dawn (0.16-0.26).
export const nightness = (c = state.clock) => smooth(Math.max(ramp(c, 0.74, 0.84), 1 - ramp(c, 0.16, 0.26)));
// The warm glow of a low sun around sunrise and sunset.
const golden = (c = state.clock) => Math.max(0, 1 - Math.abs(c - 0.23) / 0.07, 1 - Math.abs(c - 0.77) / 0.07);
export const isNight = () => nightness() > 0.5;

export function timeOfDay(c = state.clock) {
  if (c < 0.16 || c >= 0.84) return 'Night';
  if (c < 0.3) return 'Dawn';
  if (c < 0.45) return 'Morning';
  if (c < 0.6) return 'Midday';
  if (c < 0.74) return 'Afternoon';
  return 'Evening';
}

export function updateClock(dt) {
  advanceClock(dt / DAY_LENGTH, dt);
}

export function advanceClock(days, dt = 0) {
  const next = state.clock + days;
  state.dayCount += Math.floor(next);
  state.clock = next % 1;
  updateCalendar(dt);
  renderClock();
}

// ---------- the day and time, top middle ----------

export const clockEl = document.getElementById('clock');
const clockIcon = clockEl.querySelector('img');
const clockText = clockEl.querySelector('span');
const clockDate = clockEl.querySelector('small');
const CLOCK_ICONS = {
  sun: sprite(11, 11, (g) => {
    for (const [x, y] of [
      [5, 0],
      [5, 10],
      [0, 5],
      [10, 5],
      [1, 1],
      [9, 1],
      [1, 9],
      [9, 9],
    ])
      px(g, x, y, '#ffd36b');
    ellipse(g, 5, 5, 3, 3, '#ffd36b');
    rect(g, 4, 3, 2, 1, '#fff2b0');
  }).toDataURL(),
  moon: sprite(11, 11, (g) => {
    for (let y = 0; y < 11; y++) {
      for (let x = 0; x < 11; x++) {
        if (Math.hypot(x - 5, y - 5) <= 4.4 && Math.hypot(x - 7.5, y - 3.5) > 3.6) px(g, x, y, '#e8eaf0');
      }
    }
  }).toDataURL(),
};
let clockShown = '';

// Game minutes in steps of ten, so the readout ticks over a few times a real second at most.
export function clockLabel(c = state.clock) {
  const mins = Math.floor((c * 24 * 60) / 10) * 10;
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
}

export function renderClock() {
  const icon = isNight() ? 'moon' : 'sun';
  const text = `DAY ${state.dayCount}  ${clockLabel()}`;
  const date = dateLabel();
  if (text + date + icon === clockShown) return;
  clockShown = text + date + icon;
  clockText.textContent = text;
  clockDate.textContent = date;
  clockIcon.src = CLOCK_ICONS[icon];
  const d = dateOf();
  clockEl.setAttribute(
    'aria-label',
    `Day ${state.dayCount}, ${d.month} ${d.day}, ${d.season.name.toLowerCase()}${festivalDay() ? `, ${d.season.feast}` : ''}, ${clockLabel()}, ${timeOfDay().toLowerCase()}`,
  );
}

// ---------- weather ----------

export const WEATHER = {
  clear: { name: 'Clear', rain: 0, grey: 0, fog: 0, clouds: 0, wind: 0 },
  cloudy: { name: 'Cloudy', rain: 0, grey: 0.08, fog: 0, clouds: 1, wind: 0.2 },
  rain: { name: 'Rain', rain: 0.55, grey: 0.18, fog: 0, clouds: 1, wind: 0.3 },
  storm: { name: 'Storm', rain: 1, grey: 0.32, fog: 0, clouds: 1, wind: 1 },
  fog: { name: 'Fog', rain: 0, grey: 0.04, fog: 1, clouds: 0, wind: 0 },
};
// `level` fades the current weather in and out; when `want` differs it fades out, then the new one fades in.
export const weather = { kind: 'clear', want: 'clear', level: 1, left: 160, flash: 0, boltT: 4 };
const WEATHER_FADE = 7;
// Near Stormcrown Tor its own rain takes over from whatever's falling elsewhere.
export const weatherNow = (k) => {
  const here = WEATHER[weather.kind][k] * smooth(weather.level);
  return here + (Math.max(here, TOR_SKY[k]) - here) * torSky();
};

function pickWeather() {
  const dawn = state.clock > 0.14 && state.clock < 0.32;
  const table = [
    ['clear', 40],
    ['cloudy', 22],
    ['rain', 18],
    ['storm', 7],
    ['fog', dawn ? 30 : 7],
  ];
  let r = rand() * table.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of table) if ((r -= w) < 0) return k;
  return 'clear';
}

export function setWeather(kind, now = false) {
  weather.want = kind;
  weather.left = 100 + rand() * 140;
  if (now) Object.assign(weather, { kind, level: 1 });
}

// Snow falls instead of rain over the frozen isle and snowy peaks, and a little falls there even on clear days.
// In winter it snows over the grass too, though only when the weather brings it.
export let snowy = false;
let snowField = false;
let snowyT = 0;
function updateSnowy(dt) {
  if ((snowyT -= dt) > 0) return;
  snowyT = 0.5;
  let n = 0;
  let grass = 0;
  for (const [dx, dy] of [
    [0, 0],
    [-6, -4],
    [6, -4],
    [-6, 4],
    [6, 4],
  ]) {
    const t = tileAt(
      Math.floor(cam.x / TILE + state.viewW / TILE / 2) + dx,
      Math.floor(cam.y / TILE + state.viewH / TILE / 2) + dy,
    );
    if (t === T.SNOW || t === T.ICE) n++;
    else if (t === T.GRASS) grass++;
  }
  snowField = !state.indoors && n >= 2;
  snowy = snowField || (!state.indoors && wintry() && n + grass >= 2);
}

// How hard it's coming down where the player is: rain, or snow over snowy ground.
export const precipitation = () => (snowField ? Math.max(0.35, weatherNow('rain')) : weatherNow('rain'));

export function updateWeather(dt) {
  if ((weather.left -= dt) <= 0) setWeather(pickWeather());
  if (weather.want !== weather.kind) {
    weather.level -= dt / WEATHER_FADE;
    if (weather.level <= 0) Object.assign(weather, { kind: weather.want, level: 0 });
  } else {
    weather.level = Math.min(1, weather.level + dt / WEATHER_FADE);
  }
  updateSnowy(dt);
  // lightning in a storm, with the thunder a moment behind
  weather.flash = Math.max(0, weather.flash - dt * 3.5);
  if (weather.kind === 'storm' && weather.level > 0.7 && !snowy && (weather.boltT -= dt) <= 0) {
    weather.boltT = 5 + rand() * 12;
    weather.flash = 1;
    Sfx.thunder(state.indoors ? 0.5 : 1, 0.3 + rand() * 1.2);
  }
  const wet = snowy ? 0 : weatherNow('rain');
  Sfx.weather(
    started ? wet * (state.indoors ? 0.4 : aloft() ? 0.2 : 1) : 0,
    started && !state.indoors ? weatherNow('wind') * (weather.kind === 'storm' ? 1 : 0.3) : 0,
  );
  updatePrecip(dt);
  updateFireflies(dt);
}

// ---------- rain and snow ----------

// Falling streaks live in screen space and are shifted against camera moves so they don't slide with the view.
const precip = [];
const splashes = [];
let precipCam = null;

function updatePrecip(dt) {
  const p = started && !state.indoors && !aloft() && !deep.on ? precipitation() : 0;
  const want = Math.round((p * (snowy ? 150 : 240) * (state.viewW * state.viewH)) / (320 * 240));
  const wind = (snowy ? 6 : 30) + weatherNow('wind') * (snowy ? 20 : 70);
  const dcx = precipCam ? cam.x - precipCam.x : 0;
  const dcy = precipCam ? cam.y - precipCam.y : 0;
  precipCam = { x: cam.x, y: cam.y };
  while (precip.length < want) precip.push(newDrop(true));
  if (precip.length > want) precip.length = want;
  for (const d of precip) {
    d.x -= dcx;
    d.y -= dcy;
    if (snowy) {
      d.x += (wind + Math.sin(state.time * 1.3 + d.phase) * 10) * dt;
      d.y += d.v * 0.18 * dt;
    } else {
      d.x += wind * dt;
      d.y += d.v * dt;
    }
    if (d.y > state.viewH + 20 || d.y < -80) Object.assign(d, newDrop(true));
    else if ((d.life -= dt) <= 0) {
      if (!snowy && splashes.length < 80) {
        const wx = d.x + cam.x;
        const wy = d.y + cam.y;
        splashes.push({ x: wx, y: wy, t: 0, water: tileAt(Math.floor(wx / TILE), Math.floor(wy / TILE)) === T.WATER });
      }
      Object.assign(d, newDrop(false));
    }
    d.x = (((d.x % (state.viewW + 40)) + state.viewW + 40) % (state.viewW + 40)) - 20;
  }
  for (let i = splashes.length - 1; i >= 0; i--) if ((splashes[i].t += dt) > 0.35) splashes.splice(i, 1);
}

function newDrop(anywhere) {
  return {
    x: rand() * (state.viewW + 40) - 20,
    y: anywhere ? rand() * state.viewH : -10 - rand() * 30,
    v: 220 + rand() * 110,
    life: 0.3 + rand() * (state.viewH / 260),
    phase: rand() * 9,
    len: 5 + rand() * 4,
  };
}

// ---------- fog banks and cloud shadows ----------

const blobCache = new Map();
export function blob(r, rgb) {
  const key = r + rgb;
  let c = blobCache.get(key);
  if (!c) {
    c = makeCanvas(r * 2, r * 2);
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(r, r, 0, r, r, r);
    grd.addColorStop(0, `rgba(${rgb},1)`);
    grd.addColorStop(0.6, `rgba(${rgb},0.5)`);
    grd.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grd;
    g.fillRect(0, 0, r * 2, r * 2);
    blobCache.set(key, c);
  }
  return c;
}

// Big soft shapes scattered on a grid in world space that wraps round the view, drifting with the wind.
export function drawDrifting(cx, cy, img, n, drift, alpha, seed) {
  const r = img.width / 2;
  const span = { x: state.viewW + r * 2, y: state.viewH + r * 2 };
  ctx.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const wx = hash(i, seed, 3) * 4000 + state.time * drift;
    const wy = hash(i, seed, 4) * 4000 + state.time * drift * 0.25;
    const x = ((((wx - cx) % span.x) + span.x) % span.x) - r;
    const y = ((((wy - cy) % span.y) + span.y) % span.y) - r;
    ctx.drawImage(img, Math.round(x - r), Math.round(y - r));
  }
  ctx.globalAlpha = 1;
}

// Rain, snow, fog and the grey of a cloudy sky, over the world but under the night.
export function drawWeather(cx, cy) {
  if (state.indoors || aloft() || deep.on) return;
  const clouds = weatherNow('clouds');
  if (clouds > 0) drawDrifting(cx, cy, blob(110, '20,28,40'), 5, 9, 0.13 * clouds, 1);
  const grey = weatherNow('grey');
  if (grey > 0) {
    ctx.fillStyle = `rgba(44,52,68,${grey})`;
    ctx.fillRect(0, 0, state.viewW, state.viewH);
  }
  for (const s of splashes) {
    const u = s.t / 0.35;
    ctx.globalAlpha = 0.6 * (1 - u);
    if (s.water) ellipse(ctx, s.x - cx, s.y - cy, 1 + u * 3, 0.5 + u * 1.2, PAL.foam);
    else {
      px(ctx, Math.round(s.x - cx - 1 - u * 2), Math.round(s.y - cy - u * 2), '#d6e4f4');
      px(ctx, Math.round(s.x - cx + 1 + u * 2), Math.round(s.y - cy - u * 2), '#d6e4f4');
    }
  }
  ctx.globalAlpha = 1;
  if (precip.length) {
    if (snowy) {
      for (const d of precip)
        rect(ctx, Math.round(d.x), Math.round(d.y), d.len > 7 ? 2 : 1, d.len > 7 ? 2 : 1, '#ffffff');
    } else {
      const slant = (30 + weatherNow('wind') * 70) / 300;
      ctx.globalAlpha = 0.5;
      for (const d of precip)
        line(
          ctx,
          Math.round(d.x),
          Math.round(d.y),
          Math.round(d.x - slant * d.len),
          Math.round(d.y - d.len),
          '#c4d6ee',
        );
      ctx.globalAlpha = 1;
    }
  }
  const fog = weatherNow('fog');
  if (fog > 0) {
    ctx.fillStyle = `rgba(222,230,238,${0.2 * fog})`;
    ctx.fillRect(0, 0, state.viewW, state.viewH);
    drawDrifting(cx, cy, blob(90, '236,240,244'), 9, 7, 0.4 * fog, 2);
  }
  drawRuinMist(cx, cy);
  drawTorCloud(cx, cy);
}

// ---------- night ----------

const nightLayer = makeCanvas(1, 1);
const cutCache = new Map();
function lightCut(r) {
  let c = cutCache.get(r);
  if (!c) {
    c = makeCanvas(r * 2, r * 2);
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(r, r, 0, r, r, r);
    grd.addColorStop(0, 'rgba(0,0,0,1)');
    grd.addColorStop(0.5, 'rgba(0,0,0,0.7)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, r * 2, r * 2);
    cutCache.set(r, c);
  }
  return c;
}

// Everything that pushes back the dark: `r` is how far, `k` how strongly, and `glow` adds warm light on top.
function nightLights(cx, cy, visible) {
  if (deep.on) return deepLights();
  if (aloft())
    return [...playerLights(state.flight.x, state.flight.y - state.flight.alt - 10), ...skyLights(), ...trailLights()];
  const out = [];
  for (const o of visible) {
    const l = SPR[o.key].light;
    if (l)
      out.push({
        x: o.x + l.dx,
        y: o.y + l.dy,
        r: Math.round(l.r * (1.6 + (o.blaze || 0) * 0.8 + (o.lit ? 1.4 : 0))),
        k: 1,
      });
    if (o === merchant.ship) out.push({ x: o.x, y: o.y - 40, r: 56, k: 0.9, glow: 16 });
  }
  for (const b of buildings) {
    if (ROOMS[b.room].cave || !onScreen(b.x, b.y, cx, cy, 120)) continue;
    out.push({ x: doorX(b), y: b.y - 8, r: 30, k: 0.85, glow: 22 });
  }
  if (state.sail) {
    const d = SPR.ship.dirs[shipObj.facing];
    out.push({ x: shipObj.x + d.seat[0] - d.ox, y: shipObj.y - 34, r: 64, k: 0.95, glow: 22 });
  }
  const x0 = Math.floor(cx / TILE);
  const y0 = Math.floor(cy / TILE);
  for (let y = y0; y <= y0 + Math.ceil(state.viewH / TILE); y++) {
    for (let x = x0; x <= x0 + Math.ceil(state.viewW / TILE); x++) {
      if (tileAt(x, y) === T.LAVA && (x + y) % 2 === 0)
        out.push({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, r: 26, k: 0.8 });
    }
  }
  for (const o of burning) {
    const l = burnLight(o);
    if (l) out.push(l);
  }
  for (const s of smoulder) out.push({ x: s.x, y: s.y - 3, r: 12, k: 0.7 * (1 - s.t / s.max) });
  for (const f of fireflies) out.push({ x: f.x, y: f.y, r: 7, k: 0.8 * fireflyGlow(f) });
  out.push(...festivalLights());
  const [px0, py0] = state.flight
    ? [state.flight.x, state.flight.y - state.flight.alt - 10]
    : [player.x, player.y - 10];
  return [...out.map(shrinkLight), ...playerLights(px0, py0), ...breathLights(), ...trailLights()];
}

// Darkens the world, cuts holes round every light, then lays warm glows, fireflies and lightning on top.
// How strongly the low sun of sunrise or sunset lights things, 0 to 1; cloud cover all but puts it out.
export const lowSun = () => (state.indoors || deep.on ? 0 : Math.max(0, golden() * (1 - weatherNow('grey') * 2)));
// Which way across the view the low sun lies: east, off the right, as it comes up; west, off the left, going down.
export const sunSide = () => (state.clock < 0.5 ? 1 : -1);

// Rosy gold at sunrise and deep orange going to red at sunset: the colour the light comes in on the sun's side,
// the dusky violet it fades to on the far side, and the glow of the sun itself spilling in at the edge.
const SUN_TINTS = {
  rise: { near: [255, 164, 120], far: [140, 116, 204], glow: [255, 214, 168] },
  set: { near: [255, 116, 46], far: [118, 58, 150], glow: [255, 168, 90] },
};
const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;

function drawLowSun() {
  const k = lowSun();
  if (k <= 0) return;
  const t = state.clock < 0.5 ? SUN_TINTS.rise : SUN_TINTS.set;
  const [sunX, farX] = sunSide() > 0 ? [state.viewW, 0] : [0, state.viewW];
  const wash = ctx.createLinearGradient(sunX, 0, farX, 0);
  wash.addColorStop(0, rgba(t.near, 0.38 * k));
  wash.addColorStop(0.5, rgba(t.near, 0.18 * k));
  wash.addColorStop(1, rgba(t.far, 0.26 * k));
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, state.viewW, state.viewH);
  const R = state.viewW * 0.8;
  const glow = ctx.createRadialGradient(sunX, state.viewH * 0.3, 0, sunX, state.viewH * 0.3, R);
  glow.addColorStop(0, rgba(t.glow, 0.28 * k));
  glow.addColorStop(1, rgba(t.glow, 0));
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, state.viewW, state.viewH);
  ctx.globalCompositeOperation = 'source-over';
}

export function drawNight(cx, cy, visible) {
  const cave = inCave();
  const n = cave ? 1 : state.indoors ? 0 : deep.on ? deepShade() : nightness();
  drawLowSun();
  if (n > 0.01) {
    if (nightLayer.width !== state.viewW || nightLayer.height !== state.viewH) {
      nightLayer.width = state.viewW;
      nightLayer.height = state.viewH;
    }
    const g = nightLayer.getContext('2d');
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, state.viewW, state.viewH);
    g.fillStyle = cave
      ? state.indoors.sand
        ? 'rgba(14,7,2,0.9)'
        : state.indoors.fire
          ? 'rgba(18,4,0,0.7)'
          : state.indoors.sea
            ? 'rgba(1,10,20,0.7)'
            : 'rgba(2,4,10,0.96)'
      : deep.on
        ? `rgba(2,12,30,${n})`
        : `rgba(6,10,36,${0.7 * n})`;
    g.fillRect(0, 0, state.viewW, state.viewH);
    g.globalCompositeOperation = 'destination-out';
    const lights = nightLights(cx, cy, visible);
    for (const L of lights) {
      g.globalAlpha = L.k;
      g.drawImage(lightCut(L.r), Math.round(L.x - L.r - cx), Math.round(L.y - L.r - cy));
    }
    g.globalAlpha = 1;
    ctx.drawImage(nightLayer, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    for (const L of lights) {
      if (!L.glow) continue;
      ctx.globalAlpha = 0.7 * n;
      ctx.drawImage(
        glowSprite(L.glow, L.color || '#ffb050'),
        Math.round(L.x - L.glow - cx),
        Math.round(L.y - L.glow - cy),
      );
    }
    const flies = aloft() || deep.on || worldScale() < 1 ? [] : fireflies;
    for (const f of flies) {
      const k = fireflyGlow(f);
      if (k <= 0.05) continue;
      ctx.globalAlpha = k * n;
      ctx.drawImage(glowSprite(5, '#d8ff6a'), Math.round(f.x - 5 - cx), Math.round(f.y - 5 - cy));
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const f of flies) {
      const k = fireflyGlow(f);
      if (k <= 0.2) continue;
      ctx.globalAlpha = k * n;
      px(ctx, Math.round(f.x - cx), Math.round(f.y - cy), '#f2ffb0');
    }
    ctx.globalAlpha = 1;
  }
}

// How bright the warm lights burn: brighter as night falls.
export const lampBoost = () => 1 + (inCave() ? 0.6 : state.indoors ? 0 : nightness() * 0.6);

export function drawLightning() {
  if (weather.flash <= 0 || deep.on) return;
  ctx.fillStyle = `rgba(235,242,255,${weather.flash * (state.indoors ? 0.12 : aloft() ? 0.22 : 0.55)})`;
  ctx.fillRect(0, 0, state.viewW, state.viewH);
}

// ---------- fireflies ----------

// A few drift over grass round the player on dry nights.
const fireflies = [];
const fireflyGlow = (f) =>
  Math.max(0, Math.sin(state.time * 2.2 + f.phase)) * Math.min(1, f.life, (f.max - f.life) * 0.8);

function updateFireflies(dt) {
  const want =
    started && !state.indoors && !state.sail && !aloft() && nightness() > 0.6 && weatherNow('rain') < 0.2 && !snowy
      ? 14
      : 0;
  for (let i = fireflies.length - 1; i >= 0; i--) {
    const f = fireflies[i];
    f.life += dt;
    f.vx += (rand() - 0.5) * 40 * dt;
    f.vy += (rand() - 0.5) * 40 * dt;
    f.vx *= Math.exp(-dt);
    f.vy *= Math.exp(-dt);
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.life >= f.max || (!want && f.life < f.max - 1.2)) {
      if (!want) f.max = Math.min(f.max, f.life + 1.2);
      if (f.life >= f.max) fireflies.splice(i, 1);
    }
  }
  if (fireflies.length >= want || rand() > dt * 4) return;
  const x = cam.x + rand() * state.viewW;
  const y = cam.y + rand() * state.viewH;
  const t = tileAt(Math.floor(x / TILE), Math.floor(y / TILE));
  if (t !== T.GRASS && t !== T.FIELD && t !== T.JUNGLE && t !== T.MUD) return;
  fireflies.push({ x, y, vx: 0, vy: 0, phase: rand() * 9, life: 0, max: 8 + rand() * 8 });
}

// ---------- sleeping ----------

// Beds the player may sleep in: their own at home, or the spare one at the hermit's hut.
const SLEEP_ROOMS = ['home', 'hut'];
const bedHere = () =>
  SLEEP_ROOMS.some((k) => ROOMS[k] === state.indoors) &&
  objects.find((o) => o.key === 'bed' && inRoom(state.indoors, o));
export const sleepy = () => state.clock > 0.7 || state.clock < 0.2;

export function nearBed() {
  const b = bedHere();
  return !!b && !carrying() && Math.hypot(player.x - b.x, player.y - b.y + 10) < 26;
}

// A long fade to black, and it's morning; or by day, a nap till nightfall as in the tent. The game saves.
export function sleep() {
  if (state.fade) return;
  if (!sleepy()) return napInBed();
  Sfx.yawn();
  const hut = state.indoors === ROOMS.hut;
  state.fade = {
    t: 0,
    len: 1.4,
    act: () => {
      if (state.clock > 0.5) state.dayCount++;
      state.clock = 0.27;
      setWeather('clear', true);
      const hermit = npcs.find((n) => n.look.id === 'hermit');
      emitEvent('morning', { atHome: !hut });
      schedule(1.5, () => {
        if (!hut)
          npcSay(
            mom,
            pickLine('morning', [
              "Morning, sleepyhead! There's stew on the table.",
              "Up at last! Your stew's on the table, still hot.",
              "Morning, {name}. Stew's on the table. Eat before you go running off.",
            ]),
          );
        else if (sameSpace(hermit)) npcSay(hermit, 'Morning. The sea kept watch, and so did I.');
        else muse("A good night's sleep at the hermit's. Time to get going.");
      });
      saveGame(true);
    },
  };
}

// A nap in a pitched tent: by day the player wakes at nightfall, by night at dawn, crawling out of the flap.
const NAP_DUSK = 0.86;
const NAP_DAWN = 0.27;
export function napInTent() {
  if (state.fade) return;
  Sfx.yawn();
  const night = isNight();
  state.fade = {
    t: 0,
    len: 1.4,
    act: () => {
      advanceClock(((((night ? NAP_DAWN : NAP_DUSK) - state.clock) % 1) + 1) % 1);
      setWeather(night ? 'clear' : pickWeather(), true);
      restStamina(1);
      player.dir = 'down';
      schedule(1.5, () =>
        muse(night ? "Morning already! Best sleep I've had in ages." : 'Dark already? That was some nap.'),
      );
      saveGame(true);
    },
  };
}

function napInBed() {
  Sfx.yawn();
  const hut = state.indoors === ROOMS.hut;
  state.fade = {
    t: 0,
    len: 1.4,
    act: () => {
      advanceClock((((NAP_DUSK - state.clock) % 1) + 1) % 1);
      setWeather(pickWeather(), true);
      restStamina(1);
      const hermit = npcs.find((n) => n.look.id === 'hermit');
      schedule(1.5, () => {
        if (!hut) npcSay(mom, "Had a nice nap, dear? It's getting dark out.");
        else if (sameSpace(hermit)) npcSay(hermit, 'Slept the day away. The gulls have gone to roost.');
        else muse('Dark already? That was some nap.');
      });
      saveGame(true);
    },
  };
}

export const inHotSpring = () =>
  !state.indoors &&
  player.swimming &&
  tileAt(Math.floor(player.x / TILE), Math.floor((player.y - 1) / TILE)) === T.SPRING;

export function chillInHotSpring() {
  if (state.fade || !inHotSpring()) return;
  Sfx.yawn();
  state.fade = {
    t: 0,
    len: 1.4,
    act: () => {
      advanceClock(2 / 24);
      restStamina(2, 2);
      muse('Two peaceful hours pass in the hot spring. I could run all day!');
      saveGame(true);
    },
  };
}

// ---------- what villagers say about it ----------

const SKY_LINES = {
  night: [
    'Out late, {name}? Mind your step in the dark.',
    'Lovely night. Listen to the sea.',
    'The stars are bright tonight.',
    "Shouldn't you be in bed, {name}?",
  ],
  dawn: ['Up with the sun, {name}? Good for you.'],
  rain: ['Wet enough for you, {name}?', 'Rain, rain. Good for the crops, at least.', "I'd stay near a fire in this."],
  storm: [
    'What a storm! Thor must be angry.',
    'Stay off the sea in this, {name}!',
    "Hear that thunder? Thor's hammer at work.",
  ],
  fog: ['Thick fog today. Easy to get lost at sea.', 'Can hardly see the end of my nose in this.'],
};

// Every third word or so, a villager remarks on the night or the weather.
export function skyLine(n) {
  if ((n.skyTold = (n.skyTold || 0) + 1) % 3 !== 0) return null;
  const k =
    weather.level > 0.5 && SKY_LINES[weather.kind]
      ? weather.kind
      : isNight()
        ? 'night'
        : state.clock > 0.2 && state.clock < 0.3
          ? 'dawn'
          : null;
  const lines = SKY_LINES[k];
  return lines ? lines[Math.floor(rand() * lines.length)] : null;
}
